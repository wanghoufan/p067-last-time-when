/**
 * CloudBase 认证纯逻辑（无 DOM/网络依赖，可在 node 下直接测）。
 *
 * 契约（与 043 同源，2026-12-01 核对 docs.cloudbase.net）：
 *  · 登录 POST /auth/v1/signin，头 `Authorization: Bearer <Publishable Key>`，
 *    body {username,password} → {access_token, refresh_token, expires_in, sub}；
 *  · 刷新 POST /auth/v1/token，**不带 Authorization**，
 *    body {grant_type:'refresh_token', refresh_token}；原 refresh_token 使用后立即失效；
 *  · 错误体 {error, error_code, error_description}，部分网关包在 {data:{...}} 里；
 *  · 无服务端登出，退出只清本机会话。
 *
 * 本层只做解析、错误分类、会话形态与落盘格式（含旧格式迁移），
 * 状态机与 IO 在 cloudbaseAuth.ts。
 */

export const DEFAULT_EXPIRES_IN_SECONDS = 7200;
/** access_token 提前 5 分钟刷新，避免请求发出瞬间过期。 */
export const REFRESH_AHEAD_MS = 300_000;
/** v2 落盘格式；v1（无 version 字段的整会话 JSON）读到后重写。 */
export const SESSION_STORAGE_VERSION = 2;

export type AuthFailureKind =
  | 'timeout'
  | 'network'
  | 'rate-limited'
  | 'server'
  | 'unknown'
  | 'malformed-response'
  | 'invalid-credentials'
  | 'invalid-refresh'
  | 'unauthorized';

export interface AuthFailure {
  kind: AuthFailureKind;
  /** 可退避重试（网络/超时/429/5xx/未知）。 */
  retryable: boolean;
  /** 可确证刷新凭证失效/撤销：只有这类才允许清本地会话。 */
  clearsSession: boolean;
  httpStatus: number | null;
  errorCode: number | null;
  retryAfterMs: number | null;
}

export interface TokenPayload {
  accessToken: string;
  /** 未返回新 refresh_token 时为 null，由调用方用旧值兜底。 */
  refreshToken: string | null;
  expiresIn: number;
  sub: string | null;
}

export interface CloudSession {
  userId: string;
  username: string;
  accessToken: string;
  refreshToken: string;
  /** 绝对过期时间（epoch ms）。 */
  expiresAt: number;
}

export interface PreviousSession {
  userId: string;
  username: string;
  refreshToken: string;
}

const SAFE_BODY_LIMIT = 512;

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

function readNumber(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export interface AuthErrorBody {
  error: string;
  errorCode: number | null;
  description: string;
}

/** 只取错误体里的三个短字段，不整体留存响应正文。 */
export function parseAuthErrorBody(bodyText: string): AuthErrorBody {
  const text = typeof bodyText === 'string' ? bodyText.slice(0, SAFE_BODY_LIMIT) : '';
  if (!text) return { error: '', errorCode: null, description: '' };
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return { error: '', errorCode: null, description: '' };
    }
    const root = parsed as Record<string, unknown>;
    const nested =
      root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;
    const source = readString(root, 'error') ? root : (nested ?? root);
    return {
      error: readString(source, 'error').toLowerCase(),
      errorCode: readNumber(source, 'error_code'),
      description: readString(source, 'error_description').slice(0, 120),
    };
  } catch {
    return { error: '', errorCode: null, description: '' };
  }
}

function failure(
  kind: AuthFailureKind,
  options: {
    retryable?: boolean;
    clearsSession?: boolean;
    httpStatus?: number | null;
    errorCode?: number | null;
    retryAfterMs?: number | null;
  } = {},
): AuthFailure {
  return {
    kind,
    retryable: options.retryable ?? false,
    clearsSession: options.clearsSession ?? false,
    httpStatus: options.httpStatus ?? null,
    errorCode: options.errorCode ?? null,
    retryAfterMs: options.retryAfterMs ?? null,
  };
}

/**
 * 把 HTTP 结果分类成「可重试 / 明确失败 / 凭证失效」。
 * 关键纪律：只有 invalid_grant（4001）与 401+error_code 16 才清会话；
 * 429、5xx、408、网络异常、业务 401/403 一律保留刷新凭证。
 */
export function classifyAuthResponse(
  status: number,
  bodyText: string,
  retryAfterMs: number | null = null,
): AuthFailure {
  if (status === 0) return failure('network', { retryable: true });
  if (status === 408) return failure('timeout', { retryable: true });
  if (status === 429) {
    return failure('rate-limited', { retryable: true, httpStatus: status, retryAfterMs });
  }
  if (status >= 500) return failure('server', { retryable: true, httpStatus: status, retryAfterMs });

  const body = parseAuthErrorBody(bodyText);
  const code = body.errorCode;
  const error = body.error;

  if (
    code === 4001 ||
    error === 'invalid_grant' ||
    error === 'refresh_token_invalid' ||
    error === 'refresh_token_disabled'
  ) {
    return failure('invalid-refresh', { clearsSession: true, httpStatus: status, errorCode: code });
  }
  // CloudBase 实测：刷新 token 与库中记录不匹配时返回 401 / error_code 16「token hash not match」。
  if (status === 401 && code === 16) {
    return failure('invalid-refresh', { clearsSession: true, httpStatus: status, errorCode: code });
  }
  if (error === 'invalid_username_or_password' || code === 4043 || error === 'invalid_credentials') {
    return failure('invalid-credentials', { httpStatus: status, errorCode: code });
  }
  if (status === 401 || status === 403) {
    return failure('unauthorized', { httpStatus: status, errorCode: code });
  }
  if (status >= 400 && status < 500) {
    return failure('unknown', { retryable: false, httpStatus: status, errorCode: code });
  }
  return failure('unknown', { retryable: true, httpStatus: status, errorCode: code });
}

/** 网络层异常：超时/断网可重试，其它按未知处理（先不清凭证）。 */
export function classifyThrownError(error: unknown): AuthFailure {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/timeout|timed out|abort/i.test(message)) return failure('timeout', { retryable: true });
  if (/network|failed to fetch|internet|socket|ECONN|ENOTFOUND|DNS/i.test(message)) {
    return failure('network', { retryable: true });
  }
  return failure('unknown', { retryable: true });
}

/** 兼容 {data:{...}} 嵌套；缺 access_token 返回 null。 */
export function readTokenPayload(bodyText: string): TokenPayload | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const root = parsed as Record<string, unknown>;
  const nested =
    root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;
  const source = readString(root, 'access_token') ? root : nested ?? root;
  const accessToken = readString(source, 'access_token');
  if (!accessToken) return null;
  const expiresIn = readNumber(source, 'expires_in');
  const sub = readString(source, 'sub') || (nested ? readString(nested, 'sub') : '');
  return {
    accessToken,
    refreshToken: readString(source, 'refresh_token') || null,
    expiresIn: expiresIn && expiresIn > 0 ? expiresIn : DEFAULT_EXPIRES_IN_SECONDS,
    sub: sub || null,
  };
}

/**
 * 组装内存会话。
 * refresh_token 缺省时沿用旧值（RFC 6749 允许），userId 缺 `sub` 时用旧 userId 兜底。
 */
export function buildSession(
  payload: TokenPayload,
  options: { nowMs: number; previous?: PreviousSession | null },
): CloudSession | null {
  const previous = options.previous ?? null;
  const refreshToken = payload.refreshToken ?? previous?.refreshToken ?? '';
  const userId = payload.sub ?? previous?.userId ?? '';
  if (!payload.accessToken || !refreshToken || !userId) return null;
  return {
    userId,
    username: previous?.username ?? '',
    accessToken: payload.accessToken,
    refreshToken,
    expiresAt: options.nowMs + payload.expiresIn * 1000,
  };
}

export interface SessionParseResult {
  session: CloudSession | null;
  /** 结构非法：应删除这条记录。 */
  clearNeeded: boolean;
  /** 旧版整会话 JSON（无 version）：读到后应重写 v2。 */
  migrated: boolean;
}

/**
 * 读取落盘会话，兼容 v1（无 version 的整会话 JSON）。
 * 只要 userId/accessToken/refreshToken/expiresAt 可用就保留，升级后不会掉登录；
 * username 缺失时用 userId 兜底。
 */
export function parseStoredSession(raw: string | null): SessionParseResult {
  if (!raw) return { session: null, clearNeeded: false, migrated: false };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { session: null, clearNeeded: true, migrated: false };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { session: null, clearNeeded: true, migrated: false };
  }
  const record = parsed as Record<string, unknown>;
  const userId = readString(record, 'userId');
  const accessToken = readString(record, 'accessToken');
  const refreshToken = readString(record, 'refreshToken');
  const expiresAt = readNumber(record, 'expiresAt');
  if (!userId || !accessToken || !refreshToken || expiresAt === null) {
    return { session: null, clearNeeded: true, migrated: false };
  }
  const username = readString(record, 'username') || userId;
  const version = readNumber(record, 'version') ?? 0;
  return {
    session: { userId, username, accessToken, refreshToken, expiresAt },
    clearNeeded: false,
    migrated: version < SESSION_STORAGE_VERSION,
  };
}

export function serializeStoredSession(session: CloudSession): string {
  return JSON.stringify({
    version: SESSION_STORAGE_VERSION,
    userId: session.userId,
    username: session.username,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    expiresAt: session.expiresAt,
  });
}

export function needsRefresh(session: { expiresAt: number }, nowMs: number): boolean {
  return session.expiresAt - nowMs <= REFRESH_AHEAD_MS;
}

export function accessTokenUsable(session: { expiresAt: number }, nowMs: number): boolean {
  return session.expiresAt - nowMs > 0;
}

/** 指数退避 + 抖动；尊重 Retry-After（上限 5 分钟）。 */
export function computeBackoffMs(
  attempt: number,
  options: { retryAfterMs?: number | null; random?: () => number; baseMs?: number; maxMs?: number } = {},
): number {
  const base = options.baseMs ?? 1_000;
  const max = options.maxMs ?? 60_000;
  if (options.retryAfterMs && options.retryAfterMs > 0) {
    return Math.min(options.retryAfterMs, 300_000);
  }
  const rand = options.random ? options.random() : Math.random();
  const exp = Math.min(attempt, 6);
  const raw = base * 2 ** exp * (0.8 + 0.4 * rand);
  return Math.max(base, Math.min(max, Math.round(raw)));
}

/** 解析 Retry-After 头（秒数或 HTTP 日期），统一转毫秒。 */
export function parseRetryAfter(value: string | null, nowMs: number): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000);
  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.max(0, date - nowMs);
  return null;
}

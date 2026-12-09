/**
 * CloudBase 本地账号认证（E-01 共享环境，用户名+密码）。
 *
 * 口径与 043/068 一致：
 *  · 登录：POST /auth/v1/signin，头 Authorization: Bearer <Publishable Key>，body {username,password}；
 *  · 刷新：POST /auth/v1/token，**不带 Authorization**（带 Publishable Key 会 401 / error_code 16），
 *    body {grant_type:'refresh_token', refresh_token}；
 *  · 无服务端登出：signOut 只清本机会话。
 *
 * 失败分类：
 *  · 断网/超时/429/5xx/未知 → 保留 refresh_token，按指数退避，有可用 access_token 时继续用；
 *  · 仅 invalid_grant（4001）或 401+error_code 16 → 判定凭证失效，清会话；
 *  · 退出/换号会推进 generation，在途刷新的旧结果一律丢弃，不得写回。
 *
 * 落盘为 v2（带 version 字段），读到旧版整会话 JSON 自动迁移重写，升级不掉登录。
 */
import { AppError } from '../domain/types';
import {
  accessTokenUsable,
  buildSession,
  classifyAuthResponse,
  classifyThrownError,
  computeBackoffMs,
  needsRefresh,
  parseRetryAfter,
  parseStoredSession,
  readTokenPayload,
  serializeStoredSession,
  type AuthFailure,
  type CloudSession,
} from './cloudbaseAuthCore';

export type { CloudSession } from './cloudbaseAuthCore';

const SESSION_KEY = 'whenlast.cloud.session';
const REQUEST_TIMEOUT_MS = 20_000;

export function cloudBaseUrl(): string {
  const envId = (import.meta.env.VITE_CLOUDBASE_ENV_ID ?? '').trim();
  return envId ? `https://${envId}.api.tcloudbasegateway.com` : '';
}

export function cloudPublishableKey(): string {
  return (import.meta.env.VITE_CLOUDBASE_PUBLISHABLE_KEY ?? '').trim();
}

export function isCloudConfigured(): boolean {
  return Boolean(cloudBaseUrl() && cloudPublishableKey());
}

export interface CloudAuthHttpResult {
  status: number;
  bodyText: string;
  retryAfterMs: number | null;
}

export interface CloudAuthStoragePort {
  read(): string | null;
  write(value: string): void;
  clear(): void;
}

export interface CloudAuthDeps {
  baseUrl(): string;
  publishableKey(): string;
  storage: CloudAuthStoragePort;
  http(path: string, headers: Record<string, string>, body: unknown): Promise<CloudAuthHttpResult>;
  now(): number;
  random(): number;
  log?(event: string, detail?: Record<string, unknown>): void;
}

export interface CloudAuthManager {
  signIn(username: string, password: string): Promise<CloudSession>;
  getSession(): Promise<CloudSession | null>;
  getAccessToken(): Promise<string | null>;
  /** 强制刷新一次（业务 401 后调用）；暂态失败不清会话。 */
  refreshNow(): Promise<CloudSession | null>;
  signOut(): Promise<void>;
  /** 冷启动恢复：读盘并按需续期。 */
  restore(): Promise<void>;
  /** 会话是否真的写进了本机存储；false 表示仅本次有效。 */
  isPersistent(): boolean;
}

/** 认证状态机：纯注入依赖，便于单测并发/竞态/存储失败。 */
export function createCloudAuthManager(deps: CloudAuthDeps): CloudAuthManager {
  /** undefined＝还没读盘；null＝已读盘且无会话。 */
  let session: CloudSession | null | undefined;
  let persistent = false;
  /** 退出/换号即 +1；在途请求据此判断结果是否过期。 */
  let generation = 0;
  let refreshPromise: Promise<CloudSession | null> | null = null;
  let attempt = 0;
  let nextRetryAt = 0;

  const log = (event: string, detail?: Record<string, unknown>): void => {
    deps.log?.(event, detail);
  };

  const persist = (next: CloudSession | null): boolean => {
    session = next;
    if (!next) {
      persistent = false;
      try {
        deps.storage.clear();
        return true;
      } catch {
        log('auth_clear_failed');
        return false;
      }
    }
    try {
      deps.storage.write(serializeStoredSession(next));
      persistent = true;
      return true;
    } catch {
      // 内存仍可用，但重启后不会恢复：必须让调用方看到 persistent=false。
      persistent = false;
      log('auth_persist_failed');
      return false;
    }
  };

  const clearSession = (): void => {
    session = null;
    persistent = false;
    attempt = 0;
    nextRetryAt = 0;
    try {
      deps.storage.clear();
    } catch {
      log('auth_clear_failed');
    }
  };

  /** 读盘 + 旧格式迁移；同步 localStorage 下不存在与登录/退出交错的窗口。 */
  const load = (): CloudSession | null => {
    if (session !== undefined) return session;
    let raw: string | null = null;
    try {
      raw = deps.storage.read();
    } catch {
      log('auth_storage_read_failed');
    }
    const parsed = parseStoredSession(raw);
    if (parsed.clearNeeded) {
      try {
        deps.storage.clear();
      } catch {
        log('auth_clear_failed');
      }
    }
    session = parsed.session;
    persistent = Boolean(parsed.session);
    if (parsed.session && parsed.migrated) {
      persist(parsed.session);
      log('auth_session_migrated');
    }
    return session;
  };

  const markTransient = (failure: AuthFailure): void => {
    attempt += 1;
    nextRetryAt =
      deps.now() + computeBackoffMs(attempt, { retryAfterMs: failure.retryAfterMs, random: deps.random });
    log('auth_transient_failure', { kind: failure.kind, attempt });
  };

  const refreshInternal = async (): Promise<CloudSession | null> => {
    const current = session;
    if (!current) return null;
    if (deps.now() < nextRetryAt) {
      log('auth_refresh_backoff');
      return accessTokenUsable(current, deps.now()) ? current : null;
    }

    const gen = generation;
    let result: CloudAuthHttpResult;
    try {
      // 刷新不带 Authorization：CloudBase 会把 Publishable Key 当 access token 校验，必返 401/16。
      result = await deps.http(
        '/auth/v1/token',
        {},
        { grant_type: 'refresh_token', refresh_token: current.refreshToken },
      );
    } catch (error) {
      if (gen !== generation) {
        log('auth_refresh_discarded_stale');
        return null;
      }
      const failure = classifyThrownError(error);
      markTransient(failure);
      log('auth_refresh_threw', { kind: failure.kind });
      return accessTokenUsable(current, deps.now()) ? current : null;
    }

    if (gen !== generation) {
      log('auth_refresh_discarded_stale');
      return null;
    }
    // 会话已被别的动作换掉（登录/另一轮刷新）：这次结果不再代表当前账号。
    if (!session || session.refreshToken !== current.refreshToken) {
      log('auth_refresh_superseded');
      return null;
    }

    if (result.status >= 200 && result.status < 300) {
      const payload = readTokenPayload(result.bodyText);
      const built = payload
        ? buildSession(payload, { nowMs: deps.now(), previous: current })
        : null;
      if (!built) {
        markTransient({
          kind: 'malformed-response',
          retryable: true,
          clearsSession: false,
          httpStatus: result.status,
          errorCode: null,
          retryAfterMs: null,
        });
        return accessTokenUsable(current, deps.now()) ? current : null;
      }
      session = built;
      attempt = 0;
      nextRetryAt = 0;
      const written = persist(built);
      log('auth_refresh_ok', { persisted: written });
      return built;
    }

    const failure = classifyAuthResponse(result.status, result.bodyText, result.retryAfterMs);
    if (failure.clearsSession) {
      log('auth_refresh_revoked', { kind: failure.kind });
      clearSession();
      return null;
    }
    markTransient(failure);
    log('auth_refresh_failed', { kind: failure.kind, status: result.status });
    return accessTokenUsable(current, deps.now()) ? current : null;
  };

  const refreshOnce = (): Promise<CloudSession | null> => {
    if (!refreshPromise) {
      refreshPromise = refreshInternal().finally(() => {
        refreshPromise = null;
      });
    }
    return refreshPromise;
  };

  const getSession = async (): Promise<CloudSession | null> => {
    const current = load();
    if (!current) return null;
    if (!needsRefresh(current, deps.now())) return current;
    return refreshOnce();
  };

  const signIn = async (username: string, password: string): Promise<CloudSession> => {
    if (!deps.baseUrl() || !deps.publishableKey()) {
      throw new AppError('CLOUD_NOT_CONFIGURED', '未配置云端环境');
    }
    const name = username.trim();
    if (!name || !password) throw new AppError('CLOUD_AUTH', '请填写账号和密码');

    // 新登录让所有在途刷新结果作废。
    generation += 1;
    const gen = generation;

    let result: CloudAuthHttpResult;
    try {
      result = await deps.http(
        '/auth/v1/signin',
        { Authorization: `Bearer ${deps.publishableKey()}` },
        { username: name, password },
      );
    } catch (error) {
      if (gen !== generation) throw new AppError('CLOUD_AUTH', '登录已取消');
      if (error instanceof AppError) throw error;
      throw new AppError('CLOUD_NETWORK', '网络不可用');
    }
    if (gen !== generation) throw new AppError('CLOUD_AUTH', '登录已取消');
    if (result.status < 200 || result.status >= 300) {
      throw new AppError('CLOUD_AUTH', `登录失败：HTTP ${result.status}`);
    }

    const payload = readTokenPayload(result.bodyText);
    const built = payload ? buildSession(payload, { nowMs: deps.now() }) : null;
    if (!built) throw new AppError('CLOUD_FAILED', '登录响应缺少令牌');

    session = built;
    attempt = 0;
    nextRetryAt = 0;
    persist(built);
    return built;
  };

  const signOut = async (): Promise<void> => {
    generation += 1;
    clearSession();
    log('auth_signout');
  };

  const restore = async (): Promise<void> => {
    await getSession();
  };

  return {
    signIn,
    getSession,
    async getAccessToken() {
      return (await getSession())?.accessToken ?? null;
    },
    async refreshNow() {
      load();
      if (!session) return null;
      return refreshOnce();
    },
    signOut,
    restore,
    isPersistent() {
      return Boolean(session) && persistent;
    },
  };
}

function localStorageStorage(): CloudAuthStoragePort {
  return {
    read() {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(SESSION_KEY);
    },
    write(value) {
      if (typeof localStorage === 'undefined') throw new Error('localStorage unavailable');
      localStorage.setItem(SESSION_KEY, value);
    },
    clear() {
      if (typeof localStorage === 'undefined') throw new Error('localStorage unavailable');
      localStorage.removeItem(SESSION_KEY);
    },
  };
}

async function defaultHttp(
  path: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<CloudAuthHttpResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${cloudBaseUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return {
      status: response.status,
      bodyText: await response.text(),
      retryAfterMs: parseRetryAfter(response.headers.get('retry-after'), Date.now()),
    };
  } catch {
    throw new AppError('CLOUD_NETWORK', controller.signal.aborted ? '请求超时' : '网络不可用');
  } finally {
    clearTimeout(timer);
  }
}

const manager = createCloudAuthManager({
  baseUrl: cloudBaseUrl,
  publishableKey: cloudPublishableKey,
  storage: localStorageStorage(),
  http: defaultHttp,
  now: () => Date.now(),
  random: () => Math.random(),
});

export async function signIn(username: string, password: string): Promise<CloudSession> {
  return manager.signIn(username, password);
}

/** 取当前会话；临近过期自动刷新。暂态失败保留 refresh_token，只有确证失效才清会话。 */
export async function getCloudSession(): Promise<CloudSession | null> {
  return manager.getSession();
}

export async function getAccessToken(): Promise<string | null> {
  return manager.getAccessToken();
}

/** 业务 401 后强制刷新一次；并发调用共享同一请求。 */
export async function refreshCloudSession(): Promise<CloudSession | null> {
  return manager.refreshNow();
}

export async function signOut(): Promise<void> {
  await manager.signOut();
}

/** 冷启动恢复：读盘并按需续期，不阻塞本地功能。 */
export async function restoreCloudSession(): Promise<void> {
  if (!isCloudConfigured()) return;
  await manager.restore();
}

/** 会话是否真的写进本机存储；false 表示关闭页面后需要重新登录。 */
export function isCloudSessionPersistent(): boolean {
  return manager.isPersistent();
}

/**
 * 网络恢复 / 回到前台时补一次续期；内部走单飞与退避，不会连发。
 * 返回解绑函数，便于测试或页面销毁时清理；重复调用复用同一份监听。
 */
let resilienceTeardown: (() => void) | null = null;

export function installCloudAuthResilience(): () => void {
  if (resilienceTeardown) return resilienceTeardown;
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  const kick = (): void => {
    if (!isCloudConfigured()) return;
    void manager.getSession();
  };
  const onVisibility = (): void => {
    if (document.visibilityState === 'visible') kick();
  };
  window.addEventListener('online', kick);
  document.addEventListener('visibilitychange', onVisibility);
  resilienceTeardown = () => {
    window.removeEventListener('online', kick);
    document.removeEventListener('visibilitychange', onVisibility);
    resilienceTeardown = null;
  };
  return resilienceTeardown;
}

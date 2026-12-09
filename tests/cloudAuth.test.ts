import { describe, expect, it } from 'vitest';
import { AppError } from '../src/domain/types';
import {
  createCloudAuthManager,
  type CloudAuthDeps,
  type CloudAuthHttpResult,
  type CloudAuthStoragePort,
} from '../src/data/cloudbaseAuth';
import {
  SESSION_STORAGE_VERSION,
  parseStoredSession,
} from '../src/data/cloudbaseAuthCore';

const NOW = Date.UTC(2026, 11, 8, 0, 0, 0);
const FAR = NOW + 3_600_000;
const EXPIRED = NOW - 1_000;
const NEAR = NOW + 60_000;

function ok(payload: Record<string, unknown>): CloudAuthHttpResult {
  return { status: 200, bodyText: JSON.stringify(payload), retryAfterMs: null };
}

function result(status: number, body: unknown = ''): CloudAuthHttpResult {
  return {
    status,
    bodyText: typeof body === 'string' ? body : JSON.stringify(body),
    retryAfterMs: null,
  };
}

/** v1 落盘格式（无 version）：模拟升级前已登录用户。 */
function sessionRecord(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    userId: 'u1',
    username: 'alice',
    accessToken: 'old-access',
    refreshToken: 'old-refresh',
    expiresAt: EXPIRED,
    ...overrides,
  });
}

interface FakeStorage {
  port: CloudAuthStoragePort;
  value: string | null;
  writeFails: boolean;
  writes: number;
  clears: number;
}

function memoryStorage(initial: string | null): FakeStorage {
  const state: FakeStorage = {
    value: initial,
    writeFails: false,
    writes: 0,
    clears: 0,
    port: {
      read: () => state.value,
      write: (value) => {
        if (state.writeFails) throw new Error('QuotaExceededError');
        state.writes += 1;
        state.value = value;
      },
      clear: () => {
        state.clears += 1;
        state.value = null;
      },
    },
  };
  return state;
}

interface HttpCall {
  path: string;
  headers: Record<string, string>;
  body: unknown;
}

function makeManager(
  initial: string | null,
  handler: (call: HttpCall) => CloudAuthHttpResult | Promise<CloudAuthHttpResult>,
) {
  const storage = memoryStorage(initial);
  const calls: HttpCall[] = [];
  const clock = { now: NOW };
  const events: string[] = [];
  const deps: CloudAuthDeps = {
    baseUrl: () => 'https://env-test.api.tcloudbasegateway.com',
    publishableKey: () => 'pk-test',
    storage: storage.port,
    http: async (path, headers, body) => {
      const call: HttpCall = { path, headers, body };
      calls.push(call);
      return handler(call);
    },
    now: () => clock.now,
    random: () => 0.5,
    log: (event) => {
      events.push(event);
    },
  };
  return { manager: createCloudAuthManager(deps), storage, calls, clock, events };
}

describe('cloudbaseAuth 刷新契约', () => {
  it('刷新请求不带 Authorization，登录请求仍带 Publishable Key', async () => {
    const { manager, calls } = makeManager(sessionRecord(), () =>
      ok({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 7200, sub: 'u1' }),
    );

    const session = await manager.getSession();
    expect(session?.accessToken).toBe('new-access');
    expect(calls).toHaveLength(1);
    expect(calls[0].path).toBe('/auth/v1/token');
    expect(calls[0].headers.Authorization).toBeUndefined();
    expect(calls[0].body).toEqual({ grant_type: 'refresh_token', refresh_token: 'old-refresh' });

    const fresh = makeManager(null, () =>
      ok({ access_token: 'a', refresh_token: 'r', expires_in: 7200, sub: 'u1' }),
    );
    await fresh.manager.signIn('alice', 'pw');
    expect(fresh.calls[0].path).toBe('/auth/v1/signin');
    expect(fresh.calls[0].headers.Authorization).toBe('Bearer pk-test');
  });
});

describe('cloudbaseAuth 失败分类', () => {
  it('断网/超时保留 refresh_token，不清会话', async () => {
    const { manager, storage } = makeManager(sessionRecord(), () => {
      throw new AppError('CLOUD_NETWORK', '网络不可用');
    });

    const session = await manager.getSession();
    expect(session).toBeNull(); // access_token 已过期，不能冒充可用
    const stored = parseStoredSession(storage.value);
    expect(stored.session?.refreshToken).toBe('old-refresh');
    expect(storage.value).not.toBeNull();
  });

  it('429 与 5xx 保留会话，并进入退避', async () => {
    for (const status of [429, 500, 503]) {
      const { manager, storage, calls, clock } = makeManager(sessionRecord(), () => result(status, {}));
      await manager.getSession();
      expect(parseStoredSession(storage.value).session?.refreshToken).toBe('old-refresh');

      // 退避期内不重复发请求。
      await manager.getSession();
      expect(calls).toHaveLength(1);

      // 退避到期后允许再试。
      clock.now += 3_000;
      await manager.getSession();
      expect(calls).toHaveLength(2);
    }
  });

  it('仅 invalid_grant 与 401+error_code 16 清会话', async () => {
    const invalidGrant = makeManager(sessionRecord(), () =>
      result(400, { error: 'invalid_grant', error_code: 4001 }),
    );
    expect(await invalidGrant.manager.getSession()).toBeNull();
    expect(invalidGrant.storage.value).toBeNull();

    const tokenHash = makeManager(sessionRecord(), () =>
      result(401, { error_code: 16, error_description: 'token hash not match' }),
    );
    expect(await tokenHash.manager.getSession()).toBeNull();
    expect(tokenHash.storage.value).toBeNull();
  });

  it('401 无 16 / 403 不当作凭证失效', async () => {
    for (const response of [result(401, { error: 'unauthorized' }), result(403, {})]) {
      const { manager, storage } = makeManager(sessionRecord(), () => response);
      expect(await manager.getSession()).toBeNull();
      expect(parseStoredSession(storage.value).session?.refreshToken).toBe('old-refresh');
    }
  });

  it('暂态失败但 access_token 仍可用时继续返回该会话', async () => {
    const { manager, storage } = makeManager(sessionRecord({ expiresAt: NEAR }), () =>
      result(500, {}),
    );
    const session = await manager.getSession();
    expect(session?.accessToken).toBe('old-access');
    expect(parseStoredSession(storage.value).session?.accessToken).toBe('old-access');
  });
});

describe('cloudbaseAuth 并发与代际', () => {
  it('并发读取只发一次刷新请求', async () => {
    let release!: (value: CloudAuthHttpResult) => void;
    const gate = new Promise<CloudAuthHttpResult>((resolve) => {
      release = resolve;
    });
    const { manager, calls } = makeManager(sessionRecord(), () => gate);

    const first = manager.getSession();
    const second = manager.getSession();
    expect(calls).toHaveLength(1);

    release(ok({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 7200, sub: 'u1' }));
    const [a, b] = await Promise.all([first, second]);
    expect(a?.accessToken).toBe('new-access');
    expect(b?.accessToken).toBe('new-access');
    expect(calls).toHaveLength(1);
  });

  it('退出后在途刷新结果不得写回会话', async () => {
    let release!: (value: CloudAuthHttpResult) => void;
    const gate = new Promise<CloudAuthHttpResult>((resolve) => {
      release = resolve;
    });
    const { manager, calls, storage } = makeManager(sessionRecord(), () => gate);

    const pending = manager.getSession();
    expect(calls).toHaveLength(1);
    await manager.signOut();
    expect(storage.value).toBeNull();

    release(ok({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 7200, sub: 'u1' }));
    expect(await pending).toBeNull();
    expect(storage.value).toBeNull();
    expect(manager.isPersistent()).toBe(false);
  });
});

describe('cloudbaseAuth 存储与迁移', () => {
  it('写入失败时返回会话但标记未持久化', async () => {
    const { manager, storage } = makeManager(null, () =>
      ok({ access_token: 'a', refresh_token: 'r', expires_in: 7200, sub: 'u1' }),
    );
    storage.writeFails = true;

    const session = await manager.signIn('alice', 'pw');
    expect(session.userId).toBe('u1');
    expect(manager.isPersistent()).toBe(false);
    expect(storage.value).toBeNull();
  });

  it('写入成功时标记已持久化', async () => {
    const { manager, storage } = makeManager(null, () =>
      ok({ access_token: 'a', refresh_token: 'r', expires_in: 7200, sub: 'u1' }),
    );
    await manager.signIn('alice', 'pw');
    expect(manager.isPersistent()).toBe(true);
    expect(parseStoredSession(storage.value).session?.refreshToken).toBe('r');
  });

  it('旧格式会话直接可用，并重写为 v2（不掉登录）', async () => {
    const legacy = JSON.stringify({
      userId: 'u1',
      username: '',
      accessToken: 'legacy-access',
      refreshToken: 'legacy-refresh',
      expiresAt: FAR,
    });
    const { manager, storage, calls } = makeManager(legacy, () => {
      throw new Error('不应发请求');
    });

    const session = await manager.getSession();
    expect(session?.accessToken).toBe('legacy-access');
    expect(session?.username).toBe('u1');
    expect(calls).toHaveLength(0);

    const stored = JSON.parse(storage.value ?? '{}') as Record<string, unknown>;
    expect(stored.version).toBe(SESSION_STORAGE_VERSION);
    expect(stored.refreshToken).toBe('legacy-refresh');
  });

  it('刷新响应缺 sub 时用旧 userId 兜底', async () => {
    const { manager, storage } = makeManager(sessionRecord(), () =>
      ok({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 7200 }),
    );

    const session = await manager.getSession();
    expect(session?.userId).toBe('u1');
    expect(session?.accessToken).toBe('new-access');
    expect(parseStoredSession(storage.value).session?.userId).toBe('u1');
  });

  it('restore 冷启动读盘：未临期不请求，临期才续期', async () => {
    const fresh = makeManager(sessionRecord({ expiresAt: FAR }), () => {
      throw new Error('不应刷新');
    });
    await fresh.manager.restore();
    expect(fresh.calls).toHaveLength(0);

    const near = makeManager(sessionRecord({ expiresAt: NEAR }), () =>
      ok({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 7200, sub: 'u1' }),
    );
    await near.manager.restore();
    expect(near.calls).toHaveLength(1);
    expect(near.calls[0].path).toBe('/auth/v1/token');
  });
});

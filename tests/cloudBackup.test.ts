import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface Call {
  url: string;
  headers: Record<string, string>;
  body?: string;
}

const SESSION_KEY = 'whenlast.cloud.session';

function fakeResponse(status: number, body: unknown): Response {
  return {
    status,
    headers: { get: () => null },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  } as unknown as Response;
}

function memoryLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    get length() {
      return map.size;
    },
  } as Storage;
}

let calls: Call[] = [];
let restResponses: Response[] = [];

function installFetch(tokenResponse?: () => Response): void {
  calls = [];
  restResponses = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({
        url,
        headers,
        body: typeof init?.body === 'string' ? init.body : undefined,
      });
      if (url.endsWith('/auth/v1/signin')) {
        return fakeResponse(200, {
          access_token: 'access-1',
          refresh_token: 'refresh-1',
          expires_in: 7200,
          sub: 'u1',
        });
      }
      if (url.endsWith('/auth/v1/token')) {
        return tokenResponse
          ? tokenResponse()
          : fakeResponse(200, {
              access_token: 'access-2',
              refresh_token: 'refresh-2',
              expires_in: 7200,
              sub: 'u1',
            });
      }
      if (url.includes('/v1/rdb/rest/')) {
        const next = restResponses.shift();
        if (!next) throw new Error('没有预置的 REST 响应');
        return next;
      }
      throw new Error(`未预期的请求：${url}`);
    }),
  );
}

describe('cloudBackup 401 刷新重试', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_CLOUDBASE_ENV_ID', 'env-test');
    vi.stubEnv('VITE_CLOUDBASE_PUBLISHABLE_KEY', 'pk-test');
    vi.stubGlobal('localStorage', memoryLocalStorage());
    installFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('业务 401 刷新一次后重试成功，刷新仍不带 Authorization', async () => {
    restResponses = [fakeResponse(401, { error: 'unauthorized' }), fakeResponse(200, [])];
    const auth = await import('../src/data/cloudbaseAuth');
    const backup = await import('../src/data/cloudBackup');

    await auth.signIn('alice', 'pw');
    const list = await backup.listSnapshots();

    expect(list).toEqual([]);
    const restCalls = calls.filter((call) => call.url.includes('/v1/rdb/rest/'));
    expect(restCalls).toHaveLength(2);
    expect(restCalls[0].headers.Authorization).toBe('Bearer access-1');
    expect(restCalls[1].headers.Authorization).toBe('Bearer access-2');

    const tokenCall = calls.find((call) => call.url.endsWith('/auth/v1/token'));
    expect(tokenCall).toBeDefined();
    expect(tokenCall?.headers.Authorization).toBeUndefined();
    expect(tokenCall?.body).toContain('refresh_token');

    const signInCall = calls.find((call) => call.url.endsWith('/auth/v1/signin'));
    expect(signInCall?.headers.Authorization).toBe('Bearer pk-test');
  });

  it('刷新仍失败才抛 CLOUD_AUTH，且不清本机 refresh_token', async () => {
    installFetch(() => fakeResponse(500, {}));
    restResponses = [fakeResponse(401, { error: 'unauthorized' })];
    const auth = await import('../src/data/cloudbaseAuth');
    const backup = await import('../src/data/cloudBackup');

    await auth.signIn('alice', 'pw');
    await expect(backup.listSnapshots()).rejects.toMatchObject({ code: 'CLOUD_AUTH' });
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
  });
});

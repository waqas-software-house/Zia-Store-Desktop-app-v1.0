import { afterEach, describe, expect, it, vi } from 'vitest';
import { appApi } from '../shared/api';

describe('desktop authentication without a native IPC bridge', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('does not invent login users', async () => {
    vi.stubGlobal('window', { api: undefined });
    expect(await appApi.auth.getLoginUsers()).toMatchObject({ ok: false });
  });

  it('rejects PIN and password attempts instead of accepting built-in demo credentials', async () => {
    vi.stubGlobal('window', { api: undefined });
    expect((await appApi.auth.loginPin('1234', 1)).success).toBe(false);
    expect((await appApi.auth.loginPassword('admin', 'admin')).success).toBe(false);
  });

  it('rejects manager approval without the backend', async () => {
    vi.stubGlobal('window', { api: undefined });
    expect((await appApi.auth.verifyManagerPin('1234')).verified).toBe(false);
  });
});

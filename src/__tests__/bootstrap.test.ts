import { describe, expect, it } from 'vitest';
import { loadBootUsers } from '../shared/lib/bootstrap';

describe('boot data', () => {
  it('uses actual login users and only completes after the loader resolves', async () => {
    let resolve!: (value: { ok: true; data: Array<{ id: number; name: string; roleName: string }> }) => void;
    const pending = new Promise<{ ok: true; data: Array<{ id: number; name: string; roleName: string }> }>(r => { resolve = r; });
    const result = loadBootUsers(() => pending);
    let complete = false;
    void result.then(() => { complete = true; });
    await Promise.resolve();
    expect(complete).toBe(false);
    resolve({ ok: true, data: [{ id: 42, name: 'Store Owner', roleName: 'Admin' }] });
    expect(await result).toEqual([{ id: 42, name: 'Store Owner', roleName: 'Admin' }]);
  });

  it('does not substitute demo users when the database cannot be read', async () => {
    await expect(loadBootUsers(async () => ({ ok: false, error: 'DB unavailable' }))).rejects.toThrow('DB unavailable');
  });
});

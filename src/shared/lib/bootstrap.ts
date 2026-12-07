export interface BootUser { id: number; name: string; roleName: string; username?: string; photoPath?: string }

export async function loadBootUsers(
  fetchUsers: () => Promise<{ ok: boolean; data?: BootUser[]; error?: string }>,
): Promise<BootUser[]> {
  const result = await fetchUsers();
  if (!result.ok || !result.data) throw new Error(result.error || 'Unable to load store users');
  return result.data;
}

import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock('../../../src/integrations/supabase/client', () => ({ supabase: { auth: { getUser: mocks.getUser }, rpc: mocks.rpc } }));
import { readAccount } from './account';
beforeEach(() => vi.resetAllMocks());
it('recognizes a validated Cloud account without a legacy token', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'user-123', email: 'member@example.org', user_metadata: { full_name: 'Member' }, app_metadata: { provider: 'google' }, created_at: '2026-11-11' } }, error: null });
  mocks.rpc.mockResolvedValue({ data: false });
  expect(await readAccount()).toMatchObject({ id: 'user-123', name: 'Member', role: 'user' });
});
it('does not infer administrator access from the account email or editable role', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'user-123', email: 'kcaiqueo@gmail.com', user_metadata: { role: 'admin' }, app_metadata: {}, created_at: '2026-11-11' } }, error: null });
  mocks.rpc.mockResolvedValue({ data: false });
  expect((await readAccount())?.role).toBe('user');
});
it('recognizes administrator access only when the role function confirms it', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'user-123', user_metadata: {}, app_metadata: {} } }, error: null });
  mocks.rpc.mockResolvedValue({ data: true });
  expect((await readAccount())?.role).toBe('admin');
});
it('returns no account when the session is invalid', async () => {
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: 'Expired' } });
  expect(await readAccount()).toBeNull();
  expect(mocks.rpc).not.toHaveBeenCalled();
});
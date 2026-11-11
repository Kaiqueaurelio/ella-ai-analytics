import { beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getUser: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('../../../src/integrations/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: mocks.getSession,
      getUser: mocks.getUser,
    },
    rpc: mocks.rpc,
  },
}));

import { readAccount } from './account';

beforeEach(() => {
  vi.resetAllMocks();
  // Default mock for getSession returning session with user
  mocks.getSession.mockResolvedValue({
    data: {
      session: {
        user: {
          id: 'user-123',
          email: 'member@example.org',
          user_metadata: { full_name: 'Member' },
          app_metadata: { provider: 'google' },
          created_at: '2026-11-11',
        },
      },
    },
    error: null,
  });
});

it('recognizes a validated Cloud account without a legacy token', async () => {
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: 'user-123',
        email: 'member@example.org',
        user_metadata: { full_name: 'Member' },
        app_metadata: { provider: 'google' },
        created_at: '2026-11-11',
      },
    },
    error: null,
  });
  mocks.rpc.mockResolvedValue({ data: false, error: null });
  expect(await readAccount()).toMatchObject({ id: 'user-123', name: 'Member', role: 'user' });
});

it('does not infer administrator access from the account email or editable role', async () => {
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: 'user-123',
        email: 'kcaiqueo@gmail.com',
        user_metadata: { role: 'admin' },
        app_metadata: {},
        created_at: '2026-11-11',
      },
    },
    error: null,
  });
  mocks.rpc.mockResolvedValue({ data: false, error: null });
  expect((await readAccount())?.role).toBe('user');
});

it('recognizes administrator access only when the role function confirms it', async () => {
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: 'user-123',
        user_metadata: {},
        app_metadata: {},
      },
    },
    error: null,
  });
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  expect((await readAccount())?.role).toBe('admin');
});

it('returns no account when the session is invalid', async () => {
  mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: 'Expired' } });
  expect(await readAccount()).toBeNull();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

// oxlint-disable react/only-export-components -- test helper, Fast Refresh does not apply
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { vi } from 'vitest'
import { AuthContext, type AuthValue } from '../auth/context'

export const fakeSession = { user: { id: 'u1', email: 'a@test.local' } } as unknown as Session

export function makeAuth(overrides: Partial<AuthValue> = {}): AuthValue {
  return {
    session: null,
    loading: false,
    signIn: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ error: null }),
    signOut: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

export function WithAuth({ value, children }: { value: AuthValue; children: ReactNode }) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

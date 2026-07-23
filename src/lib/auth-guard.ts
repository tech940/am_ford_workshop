import { createClient } from '@/lib/supabase/server'
import type { UserCredential } from '@/types/vehicle'

/**
 * Server-side authorization helpers for Server Actions.
 *
 * Next.js Server Actions are public POST endpoints — they run even for
 * unauthenticated callers and regardless of the client-side page guard. Every
 * action that reads or writes data MUST call one of these at the very top so a
 * caller without a valid, Active session is rejected before any DB work.
 *
 * These use the cookie-bound anon client (RLS-enforced), so they reflect the
 * real signed-in session, not the service-role key.
 */

/** Returns the signed-in, Active user, or null. Never throws. */
export async function getSessionUser(): Promise<UserCredential | null> {
  try {
    const supabase = await createClient()
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (!authUser) return null

    const { data } = await supabase
      .from('credentials')
      .select('*')
      .eq('id', authUser.id)
      .single()

    const cred = data as UserCredential | null
    if (!cred || cred.status !== 'Active') return null
    return cred
  } catch {
    return null
  }
}

/** Require ANY authenticated, Active user. Throws if not signed in. */
export async function requireUser(): Promise<UserCredential> {
  const user = await getSessionUser()
  if (!user) throw new Error('Unauthorized: you must be signed in')
  return user
}

/** Require an authenticated user whose role is in `roles` (e.g. [0] = Admin). */
export async function requireRole(roles: number[]): Promise<UserCredential> {
  const user = await requireUser()
  if (!roles.includes(user.role)) {
    throw new Error('Forbidden: you do not have permission for this action')
  }
  return user
}

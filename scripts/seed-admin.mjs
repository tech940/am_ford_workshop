// ============================================================================
// Seed a dummy admin login so you can access the dashboard.
// ----------------------------------------------------------------------------
// Prereq: run docs/setup_database.sql in the Supabase SQL Editor first.
//
// Run:   node scripts/seed-admin.mjs
//
// Reads NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from .env.
// Creates (or repairs) a Supabase Auth user via the admin API and promotes the
// matching public.credentials row to role 0 (Admin) / status Active.
//
// Override the defaults with env vars if you like:
//   SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_ADMIN_NAME
// ============================================================================

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

const EMAIL = (process.env.SEED_ADMIN_EMAIL || 'admin@amford.com').toLowerCase()
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'FordAdmin123!'
const NAME = process.env.SEED_ADMIN_NAME || 'Dashboard Admin'

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('\n❌ Missing env vars. Ensure .env contains:')
  console.error('   NEXT_PUBLIC_SUPABASE_URL')
  console.error('   SUPABASE_SERVICE_ROLE_KEY\n')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// Page through auth users to find one by email (listUsers is paginated).
async function findUserByEmail(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const match = data.users.find((u) => u.email?.toLowerCase() === email)
    if (match) return match
    if (data.users.length < 200) break // last page
  }
  return null
}

async function main() {
  console.log(`\n>> Seeding admin login: ${EMAIL}`)

  // 1. Create the auth user (or find + reset it if it already exists).
  let userId
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: NAME },
  })

  if (createErr) {
    const alreadyExists = /already|registered|exists|duplicate/i.test(createErr.message)
    if (!alreadyExists) throw createErr

    console.log('   ↳ user already exists — resetting password & confirming email')
    const existing = await findUserByEmail(EMAIL)
    if (!existing) throw new Error(`User ${EMAIL} reported as existing but not found via listUsers`)
    userId = existing.id
    const { error: updErr } = await supabase.auth.admin.updateUserById(userId, {
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: NAME },
    })
    if (updErr) throw updErr
  } else {
    userId = created.user.id
    console.log('   ↳ auth user created')
  }

  // 2. Promote the credentials row to Admin / Active.
  //    (The on_auth_user_created trigger inserts the row; we upsert to be safe
  //     in case the trigger has not been installed yet.)
  const { error: credErr } = await supabase
    .from('credentials')
    .upsert(
      { id: userId, email: EMAIL, name: NAME, role: 0, status: 'Active' },
      { onConflict: 'id' }
    )
  if (credErr) {
    console.error('\n❌ Failed to write credentials row:', credErr.message)
    console.error('   Did you run docs/setup_database.sql first?\n')
    process.exit(1)
  }

  console.log('\n✅ Done. Log in at /login with:')
  console.log(`   Email:    ${EMAIL}`)
  console.log(`   Password: ${PASSWORD}`)
  console.log(`   Role:     Admin (0)\n`)
}

main().catch((err) => {
  console.error('\n❌ Seed failed:', err.message || err, '\n')
  process.exit(1)
})

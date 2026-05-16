
import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'

// Manual .env parsing
const envFile = fs.readFileSync('.env', 'utf8')
const env: Record<string, string> = {}
envFile.split('\n').forEach(line => {
  const parts = line.split('=')
  if (parts.length >= 2) {
    env[parts[0].trim()] = parts.slice(1).join('=').trim()
  }
})

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL']
const supabaseKey = env['SUPABASE_SERVICE_ROLE_KEY']

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase env vars in .env')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function createFirstAdmin() {
  try {
    console.log('Checking for existing users...')
    const { data: { users }, error: authError } = await supabase.auth.admin.listUsers()
    
    if (authError) {
      console.error('Auth error:', authError)
      return
    }

    let adminUser = users.find(u => u.email === 'admin@test.com')

    if (!adminUser) {
      console.log('Creating admin@test.com in Auth...')
      const { data, error: createError } = await supabase.auth.admin.createUser({
        email: 'admin@test.com',
        password: 'password123',
        email_confirm: true,
        user_metadata: { full_name: 'System Admin' }
      })

      if (createError) {
        console.error('Error creating auth user:', createError)
        return
      }
      adminUser = data.user
      console.log('Auth user created successfully.')
    } else {
      console.log('admin@test.com already exists in Auth.')
    }

    if (adminUser) {
      console.log('Ensuring credentials record exists...')
      const { data: existing, error: fetchError } = await supabase
        .from('credentials')
        .select('*')
        .eq('id', adminUser.id)
        .maybeSingle()

      if (!existing) {
        console.log('Inserting credentials for admin...')
        const { error: insertError } = await supabase
          .from('credentials')
          .insert({
            id: adminUser.id,
            email: adminUser.email,
            name: 'System Admin',
            role: 0,
            status: 'Active'
          })
        if (insertError) console.error('Insert error:', insertError)
        else console.log('Credentials inserted successfully.')
      } else {
        console.log('Updating existing credentials to Admin role...')
        await supabase
          .from('credentials')
          .update({ role: 0 })
          .eq('id', adminUser.id)
        console.log('Role updated successfully.')
      }
    }

    console.log('Verification Complete. Please login with admin@test.com / password123')
  } catch (err) {
    console.error('Fatal error:', err)
  }
}

createFirstAdmin()

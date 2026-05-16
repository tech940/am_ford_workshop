
import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase env vars')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkUsers() {
  const { data, error } = await supabase
    .from('credentials')
    .select('*')
  
  if (error) {
    console.error('Error fetching users:', error)
  } else {
    console.log('Current Users in Credentials table:')
    console.table(data)
  }
}

checkUsers()

'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { UserCredential } from '@/types/vehicle'

/**
 * ROLES:
 * 0 = Admin
 * 1 = Sales
 * 2 = Service
 * 3 = Detailer
 */

/**
 * Admin creates a new user with credentials
 * NO SIGNUP - Only admin can create users
 */
export async function createUser(
  email: string,
  password: string,
  name: string,
  role: number
): Promise<{ success: boolean; message: string; user?: UserCredential }> {
  try {
    const supabase = await createClient()
    const adminClient = createAdminClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    
    // Fallback: If currentUser is null, check if there are ANY users in the database
    // If the database is empty, we must allow creating the first admin
    const { count } = await supabase.from('credentials').select('*', { count: 'exact', head: true })
    if (count === 0) {
      console.log('First user creation allowed.')
    } else {
      if (!currentUser) {
        return { success: false, message: 'Unauthorized. Not authenticated.' }
      }

      if (currentUser.role !== 0) {
        console.log('Unauthorized creation attempt by:', currentUser.email, 'with role:', currentUser.role);
        return { success: false, message: 'Unauthorized. Only admins can create users.' }
      }
    }

    // Create auth user using ADMIN client
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: email.toLowerCase(),
      password: password,
      email_confirm: true,
      user_metadata: {
        full_name: name
      }
    })

    if (authError || !authData.user) {
      console.error('Admin Auth creation error:', authError)
      return { success: false, message: authError?.message || 'Failed to create user' }
    }

    // Update the credentials record with correct role using ADMIN client
    const { error: updateError } = await adminClient
      .from('credentials')
      .update({ 
        role: role,
        status: 'Active',
        name: name,
        email: email.toLowerCase()
      })
      .eq('id', authData.user.id)

    if (updateError) {
      return { success: false, message: 'User created but role assignment failed' }
    }

    // Fetch the created user
    const { data: newUser } = await supabase
      .from('credentials')
      .select('*')
      .eq('id', authData.user.id)
      .single()

    revalidatePath('/users')
    return {
      success: true,
      message: 'User created successfully',
      user: newUser as UserCredential
    }
  } catch (error) {
    console.error('Create user error:', error)
    return { success: false, message: 'Failed to create user' }
  }
}

/**
 * User login with email and password
 */
export async function login(
  email: string,
  password: string
): Promise<{ success: boolean; message: string; user?: UserCredential }> {
  try {
    const supabase = await createClient()
    
    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase(),
      password: password
    })

    if (authError || !authData.user) {
      return { success: false, message: 'Invalid email or password' }
    }

    // Get user credentials
    const { data: userData, error: userError } = await supabase
      .from('credentials')
      .select('*')
      .eq('id', authData.user.id)
      .single()

    if (userError || !userData) {
      return { success: false, message: 'User not found' }
    }

    // Check if user is active
    if (userData.status === 'Inactive') {
      await supabase.auth.signOut()
      return { success: false, message: 'Your account is inactive. Please contact admin.' }
    }

  } catch (error) {
    console.error('Login error:', error)
    return { success: false, message: 'Login failed' }
  }

  // Redirect after successful login (outside try-catch to avoid catching redirect error)
  redirect('/dashboard')
}

/**
 * Get current logged-in user
 */
export async function getCurrentUser(): Promise<{ user: UserCredential | null; error?: string }> {
  try {
    const supabase = await createClient()
    
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !authUser) {
      return { user: null, error: 'Not authenticated' }
    }

    const { data: userData, error: userError } = await supabase
      .from('credentials')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (userError || !userData) {
      return { user: null, error: 'User not found' }
    }

    return { user: userData as UserCredential }
  } catch (error) {
    console.error('Get current user error:', error)
    return { user: null, error: 'Failed to get user' }
  }
}

/**
 * Logout user
 */
export async function logout(): Promise<{ success: boolean; message: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      return { success: false, message: 'Logout failed' }
    }

  } catch (error) {
    console.error('Logout error:', error)
    return { success: false, message: 'Logout failed' }
  }

  redirect('/login')
}

/**
 * Get all users (Admin only)
 */
export async function getAllUsers(): Promise<{ users: UserCredential[]; error?: string }> {
  try {
    const supabase = await createClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    if (!currentUser || currentUser.role !== 0) {
      return { users: [], error: 'Unauthorized' }
    }

    const { data, error } = await supabase
      .from('credentials')
      .select('*')
      .order('joined', { ascending: false })

    if (error) {
      return { users: [], error: error.message }
    }

    return { users: data as UserCredential[] }
  } catch (error) {
    console.error('Get all users error:', error)
    return { users: [], error: 'Failed to fetch users' }
  }
}

/**
 * Update user (Admin only)
 */
export async function updateUser(
  userId: string,
  data: { name?: string; email?: string; role?: number }
): Promise<{ success: boolean; message: string }> {
  try {
    const adminClient = createAdminClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    if (!currentUser || currentUser.role !== 0) {
      return { success: false, message: 'Unauthorized' }
    }

    // Update Auth (if email changed)
    if (data.email) {
      const { error: authError } = await adminClient.auth.admin.updateUserById(
        userId,
        { email: data.email.toLowerCase() }
      )
      if (authError) {
        console.error('Auth update error:', authError)
        return { success: false, message: authError.message }
      }
    }

    // Update Metadata (if name changed)
    if (data.name) {
      const { error: metaError } = await adminClient.auth.admin.updateUserById(
        userId,
        { user_metadata: { full_name: data.name } }
      )
      if (metaError) {
        console.error('Meta update error:', metaError)
        return { success: false, message: metaError.message }
      }
    }

    // Update Credentials table
    const { error: dbError } = await adminClient
      .from('credentials')
      .update({
        ...(data.name && { name: data.name }),
        ...(data.email && { email: data.email.toLowerCase() }),
        ...(data.role !== undefined && { role: data.role })
      })
      .eq('id', userId)

    if (dbError) {
      console.error('DB update error:', dbError)
      return { success: false, message: dbError.message }
    }

    revalidatePath('/users')
    return { success: true, message: 'User profile updated successfully' }
  } catch (error) {
    console.error('Update user error:', error)
    return { success: false, message: 'Failed to update user' }
  }
}

/**
 * Update user role (Admin only)
 */
export async function updateUserRole(userId: string, newRole: number): Promise<{ success: boolean; message: string }> {
  try {
    const supabase = await createAdminClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    if (!currentUser || currentUser.role !== 0) {
      return { success: false, message: 'Unauthorized' }
    }

    const { error } = await supabase
      .from('credentials')
      .update({ role: newRole })
      .eq('id', userId)

    if (error) {
      console.error('Update role error:', error)
      return { success: false, message: 'Failed to update role' }
    }

    revalidatePath('/users')
    const roleNames = ['Admin', 'Sales', 'Service', 'Detailer']
    return { success: true, message: `User role updated to ${roleNames[newRole] || 'New Role'}` }
  } catch (error) {
    console.error('Update role error:', error)
    return { success: false, message: 'Failed to update role' }
  }
}

/**
 * Update user status (Admin only)
 */
export async function updateUserStatus(
  userId: string, 
  status: 'Active' | 'Inactive'
): Promise<{ success: boolean; message: string }> {
  try {
    const supabase = await createClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    if (!currentUser || currentUser.role !== 0) {
      return { success: false, message: 'Unauthorized' }
    }

    const { error } = await supabase
      .from('credentials')
      .update({ status })
      .eq('id', userId)

    if (error) {
      return { success: false, message: 'Failed to update status' }
    }

    revalidatePath('/users')
    return { success: true, message: `User ${status === 'Active' ? 'activated' : 'deactivated'} successfully` }
  } catch (error) {
    console.error('Update user status error:', error)
    return { success: false, message: 'Failed to update status' }
  }
}


/**
 * Update user password (Admin only)
 */
export async function updateUserPassword(
  userId: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  try {
    const adminClient = createAdminClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    if (!currentUser || currentUser.role !== 0) {
      return { success: false, message: 'Unauthorized' }
    }

    const { error } = await adminClient.auth.admin.updateUserById(
      userId,
      { password: newPassword }
    )

    if (error) {
      console.error('Auth admin password update error:', error)
      return { success: false, message: error.message || 'Failed to update password' }
    }

    return { success: true, message: 'Password updated successfully' }
  } catch (error) {
    console.error('Update user password error:', error)
    return { success: false, message: 'Failed to update password' }
  }
}

/**
 * Delete user (Admin only)
 */
export async function deleteUser(
  userId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const supabase = await createClient()
    
    // Check if current user is admin
    const { user: currentUser } = await getCurrentUser()
    if (!currentUser || currentUser.role !== 0) {
      return { success: false, message: 'Unauthorized' }
    }

    // Don't allow deleting yourself
    if (currentUser.id === userId) {
      return { success: false, message: 'Cannot delete your own account' }
    }

    // Delete from auth (will cascade to credentials table) using ADMIN client
    const adminClient = createAdminClient()
    const { error } = await adminClient.auth.admin.deleteUser(userId)

    if (error) {
      return { success: false, message: 'Failed to delete user' }
    }

    revalidatePath('/users')
    return { success: true, message: 'User deleted successfully' }
  } catch (error) {
    console.error('Delete user error:', error)
    return { success: false, message: 'Failed to delete user' }
  }
}

/**
 * Get basic info of all team members for chat sync
 */
export async function getTeamMembers(): Promise<{ id: string; name: string; email: string }[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('credentials')
      .select('id, name, email')
    
    if (error) return []
    return data || []
  } catch (error) {
    console.error('Get team members error:', error)
    return []
  }
}

// Made with Bob

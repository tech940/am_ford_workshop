'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { Vehicle, Remark } from '@/types/vehicle'
import { requireUser, requireRole } from '@/lib/auth-guard'

// Static fallback records populated perfectly if target database tables are empty on fresh deployment instances
// No static fallback records to ensure strictly live data operations
const staticVehicles: Vehicle[] = [];

/**
 * Fetch all vehicles directly from the real database 'vehicles' table.
 * Fallback gracefully to default list if table is empty/unseeded.
 */
export async function fetchVehicles(): Promise<Vehicle[]> {
  try {
    await requireUser()
    // Use admin client to bypass RLS for server-side operations
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .order('priority', { ascending: true })
      .order('timestamp', { ascending: false })

    if (error) {
      console.log('Real DB query error (returning production mock parity):', error.message)
      return staticVehicles
    }

    if (!data || data.length === 0) {
      return staticVehicles
    }

    return data as Vehicle[]
  } catch (err: unknown) {
    console.log('Database transport error caught:', err instanceof Error ? err.message : String(err))
    return staticVehicles
  }
}

/**
 * Progress vehicle stage dynamically in the real Supabase database.
 * Supports passing additional fields (like ro_number, key_tag) alongside the stage timestamp.
 * IMPORTANT: This also recalculates planned deadlines and sends email notifications
 */
export async function updateVehicleStage(
  vehicleId: string,
  stageField: string,
  additionalData: Partial<Vehicle> = {},
  completedBy?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireUser()
    // Use admin client to bypass RLS for server-side operations
    const supabase = createAdminClient()
    const now = new Date().toISOString()
    
    // Get vehicle data first
    const { data: vehicle } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', vehicleId)
      .single()

    if (!vehicle) {
      return { success: false, error: 'Vehicle not found' }
    }

    // Update the stage
    const updatePayload: any = {
      [stageField]: now,
      ...additionalData
    }

    // Also record who completed the stage if provided
    if (completedBy) {
      let byField = stageField.replace('_actual', '_by');
      // Handle special mapping for ro_open_ahmer -> ro_open_by
      if (byField === 'ro_open_ahmer_by') byField = 'ro_open_by';
      
      // Only add to payload if it's one of the known columns to avoid SQL errors
      const validByFields = ['ro_open_by', 'approval_sent_by', 'approval_completed_by', 'work_completed_by', 'detail_received_by', 'detail_completed_by', 'detail_inspection_by'];
      if (validByFields.includes(byField)) {
        updatePayload[byField] = completedBy;
      }
    }

    const { error } = await supabase
      .from('vehicles')
      .update(updatePayload)
      .eq('id', vehicleId)

    if (error) {
      console.log(`Supabase stage progression alert for field ${stageField}:`, error.message)
      return { success: false, error: error.message }
    }

    // Recalculate planned deadlines for next stages
    const { recalculateVehicleDeadlines } = await import('./settings-actions')
    await recalculateVehicleDeadlines(vehicleId)

    // Send email notification
    if (completedBy) {
      console.log(`[DEBUG] Triggering email for stage: ${stageField}, completedBy: ${completedBy}`);
      const stageName = stageField.replace('_actual', '')
      const { sendStageCompletionEmail } = await import('./email-actions')
      await sendStageCompletionEmail(
        { ...vehicle, ...updatePayload } as Vehicle,
        stageName,
        completedBy
      )

      // 4. Trigger Real-time Lifecycle Notification
      await supabase.from('notifications').insert({
        type: 'lifecycle',
        title: 'Stage Progression',
        message: `${vehicle.vehicle_display} moved to ${stageName.toUpperCase()}`,
        vehicle_id: vehicleId,
        user_name: completedBy
      })
    }

    // Revalidate paths globally to propagate state updates immediately
    revalidatePath('/dashboard')
    revalidatePath('/pipeline')
    revalidatePath('/workshop')
    revalidatePath('/analytics')
    
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Stage persistence error';
    return { success: false, error: msg }
  }
}

/**
 * Append or override operational remarks & service logs directly in real DB records.
 */
export async function addVehicleRemark(vehicleId: string, addedRemark: string, updatedBy: string): Promise<{ success: boolean; error?: string }> {
  try {
    await requireUser()
    const supabase = createAdminClient()

    // 1. Get vehicle display for notification
    const { data: vehicle } = await supabase.from('vehicles').select('vehicle_display, stock').eq('id', vehicleId).single()

    // 2. Insert into remarks_log
    const { error: logError } = await supabase
      .from('remarks_log')
      .insert({
        vehicle_id: vehicleId,
        remark: addedRemark,
        user_name: updatedBy,
        timestamp: new Date().toISOString()
      })

    if (logError) {
      console.error('Remarks log error:', logError)
      return { success: false, error: `Remarks Log Error: ${logError.message}` }
    }

    // 3. Send real-time notification to other users
    await supabase.from('notifications').insert({
      type: 'remark',
      title: 'New Remark Added',
      message: `${updatedBy} added a remark on ${vehicle?.vehicle_display || 'vehicle'} (Stock #${vehicle?.stock || 'N/A'})`,
      vehicle_id: vehicleId,
      user_name: updatedBy
    })
    
    revalidatePath('/dashboard')
    revalidatePath('/pipeline')
    revalidatePath('/workshop')
    
    return { success: true }
  } catch (err: unknown) {
    console.error('Critical remark error:', err)
    return { success: false, error: err instanceof Error ? err.message : 'An unexpected database error occurred' }
  }
}

/**
 * Fetch notifications from the database
 */
export async function fetchNotifications(): Promise<any[]> {
  try {
    await requireUser()
    const supabase = await createClient()
    const { data: userData } = await supabase.auth.getUser()
    const currentUserName = userData.user?.user_metadata?.name || ''

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .neq('user_name', currentUserName)
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Fetch notifications error:', error)
    return []
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(id: string): Promise<{ success: boolean }> {
  try {
    await requireUser()
    const supabase = await createClient()
    const { error } = await supabase.from('notifications').delete().eq('id', id)
    if (error) throw error
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    console.error('Delete notification error:', error)
    return { success: false }
  }
}

/**
 * Create a new intake vehicle record dynamically inside the real database storage.
 */
export async function createVehicleIntake(vehiclePayload: Partial<Vehicle> & { tradePicturesUploaded?: string }): Promise<{ success: boolean; error?: string }> {
  try {
    await requireUser()
    // Use admin client to bypass RLS for server-side operations
    const supabase = createAdminClient()

    // Map tradePicturesUploaded to the database column name
    const { tradePicturesUploaded, ...restPayload } = vehiclePayload
    
    const recordToInsert = {
      ...restPayload,
      timestamp: new Date().toISOString(),
      vehicle_display: `${vehiclePayload.year || 2026} ${vehiclePayload.make || 'FORD'} ${vehiclePayload.model || 'F-150'}`,
      fresh_trade_picture_uploaded_2_3_exterior_pictures: tradePicturesUploaded || 'Yes',
      intake_by: vehiclePayload.sales_person_name || 'Sales Department'
    }

    const { data, error } = await supabase
      .from('vehicles')
      .insert([recordToInsert])
      .select('id')
      .single()

    if (error) {
      console.log('Supabase insertion failed:', error.message)
      return { success: false, error: error.message }
    }

    // Recalculate deadlines immediately so the first stage timer starts
    const { recalculateVehicleDeadlines } = await import('./settings-actions')
    await recalculateVehicleDeadlines(data.id)

    // Trigger Real-time Intake Notification
    await supabase.from('notifications').insert({
      type: 'lifecycle',
      title: 'New Vehicle Intake',
      message: `New Intake: ${recordToInsert.vehicle_display} by ${vehiclePayload.sales_person_name || 'Sales'}`,
      vehicle_id: data.id,
      user_name: vehiclePayload.sales_person_name || 'Sales'
    })

    // 5. Trigger Email Notification
    try {
      const { sendStageCompletionEmail } = await import('./email-actions')
      await sendStageCompletionEmail(
        { id: data.id, ...recordToInsert } as any,
        'intake',
        vehiclePayload.sales_person_name || 'Sales Department'
      )
    } catch (emailErr) {
      console.error('Intake email trigger failed (non-blocking):', emailErr)
    }

    revalidatePath('/dashboard')
    revalidatePath('/pipeline')
    revalidatePath('/workshop')

    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Database insertion fault' }
  }
}


/**
 * Delete a vehicle
 */
export async function deleteVehicle(
  vehicleId: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireRole([0])
    const supabase = await createClient()

    const { error } = await supabase
      .from('vehicles')
      .delete()
      .eq('id', vehicleId)

    if (error) {
      return { success: false, message: 'Failed to delete vehicle' }
    }

    revalidatePath('/dashboard')
    revalidatePath('/pipeline')
    revalidatePath('/workshop')
    
    return { success: true, message: 'Vehicle deleted successfully' }
  } catch (error) {
    console.error('Delete vehicle error:', error)
    return { success: false, message: 'Failed to delete vehicle' }
  }
}

/**
 * Get vehicle remarks from remarks_log table
 */
export async function getVehicleRemarks(vehicleId: string): Promise<{
  remarks: Remark[];
  error?: string;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('remarks_log')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('timestamp', { ascending: false })

    if (error) {
      return { remarks: [], error: error.message }
    }

    return { remarks: data || [] }
  } catch (error) {
    console.error('Get vehicle remarks error:', error)
    return { remarks: [], error: 'Failed to fetch remarks' }
  }
}

/**
 * Add remark to remarks_log table
 */
export async function addVehicleRemarkToLog(
  vehicleId: string,
  remark: string,
  userName: string,
  userEmail?: string,
  stage?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { error } = await supabase
      .from('remarks_log')
      .insert({
        vehicle_id: vehicleId,
        remark,
        user_name: userName,
        user_email: userEmail,
        stage,
        timestamp: new Date().toISOString()
      })

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Add vehicle remark to log error:', error)
    return { success: false, error: 'Failed to add remark' }
  }
}

/**
 * Fetch vehicles with priority ordering
 */
export async function fetchVehiclesByPriority(): Promise<Vehicle[]> {
  try {
    await requireUser()
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')

      .order('priority', { ascending: true })
      .order('timestamp', { ascending: false })

    if (error) {
      console.log('Priority fetch error:', error.message)
      return []
    }

    return data as Vehicle[]
  } catch (error) {
    console.error('Fetch vehicles by priority error:', error)
    return []
  }
}

/**
 * Upload a service document to Supabase Storage
 */
export async function uploadServiceDocument(
  vehicleId: string,
  fileBase64: string,
  fileName: string
): Promise<{ success: boolean; publicUrl?: string; error?: string }> {
  try {
    await requireUser()
    const supabase = createAdminClient()

    // Convert base64 to Buffer
    const base64Content = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64
    const buffer = Buffer.from(base64Content, 'base64')
    
    const filePath = `${vehicleId}/${Date.now()}_${fileName}`
    
    const { data, error } = await supabase.storage
      .from('documents')
      .upload(filePath, buffer, {
        contentType: 'application/pdf',
        upsert: true
      })

    if (error) {
      console.error('Storage upload error:', error)
      return { success: false, error: error.message }
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath)

    return { success: true, publicUrl }
  } catch (error) {
    console.error('Upload document error:', error)
    return { success: false, error: 'Failed to upload document' }
  }
}

/**
 * Log a detailing session action (start, pause, resume, complete)
 */
export async function logDetailingAction(
  vehicleId: string, 
  action: 'START' | 'PAUSE' | 'RESUME' | 'COMPLETE',
  userName: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireUser()
    const supabase = createAdminClient()

    // 1. Insert the event log
    const { error: logError } = await supabase
      .from('remarks_log')
      .insert({
        vehicle_id: vehicleId,
        remark: `DET_SESSION_${action}`,
        user_name: userName,
        stage: 'detailing',
        timestamp: new Date().toISOString()
      })

    if (logError) throw logError

    // 2. If action is COMPLETE, we calculate final time and update vehicle
    if (action === 'COMPLETE') {
      const stats = await getDetailingStats(vehicleId);
      if (stats.success) {
        // Update detail_completed_actual via existing stage update logic
        await updateVehicleStage(vehicleId, 'detail_completed_actual', {}, userName);
      }
    }

    revalidatePath('/workshop')
    revalidatePath('/dashboard')
    
    return { success: true }
  } catch (error) {
    console.error('Log detailing action error:', error)
    return { success: false, error: 'Failed to log detailing event' }
  }
}

/**
 * Calculate detailing statistics for multiple vehicles in a single batch query.
 * Massive optimization to avoid N+1 query problems.
 */
export async function getBatchDetailingStats(vehicleIds: string[]): Promise<Record<string, {
  totalActiveMinutes: number;
  currentStatus: 'QUEUED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
}>> {
  if (!vehicleIds.length) return {};

  try {
    await requireUser()
    const supabase = createAdminClient()
    const { data: logs, error } = await supabase
      .from('remarks_log')
      .select('*')
      .in('vehicle_id', vehicleIds)
      .filter('remark', 'ilike', 'DET_SESSION_%')
      .order('timestamp', { ascending: true })

    if (error) throw error

    const results: Record<string, {
      totalActiveMinutes: number;
      currentStatus: 'QUEUED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
    }> = {};

    // Initialize map for all requested IDs
    vehicleIds.forEach(id => {
      results[id] = { totalActiveMinutes: 0, currentStatus: 'QUEUED' };
    });

    if (!logs || logs.length === 0) return results;

    // Group logs by vehicle
    const logsByVehicle: Record<string, any[]> = {};
    logs.forEach(log => {
      if (!logsByVehicle[log.vehicle_id]) logsByVehicle[log.vehicle_id] = [];
      logsByVehicle[log.vehicle_id].push(log);
    });

    // Calculate stats for each vehicle group
    Object.keys(logsByVehicle).forEach(id => {
      const vLogs = logsByVehicle[id];
      let totalMs = 0;
      let lastStartTime: number | null = null;
      let currentStatus: 'QUEUED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' = 'QUEUED';

      for (const log of vLogs) {
        const action = log.remark.replace('DET_SESSION_', '');
        const time = new Date(log.timestamp).getTime();

        if (action === 'START' || action === 'RESUME') {
          lastStartTime = time;
          currentStatus = 'ACTIVE';
        } else if (action === 'PAUSE') {
          if (lastStartTime) {
            totalMs += (time - lastStartTime);
            lastStartTime = null;
          }
          currentStatus = 'PAUSED';
        } else if (action === 'COMPLETE') {
          if (lastStartTime) {
            totalMs += (time - lastStartTime);
            lastStartTime = null;
          }
          currentStatus = 'COMPLETED';
        }
      }

      if (lastStartTime && currentStatus === 'ACTIVE') {
        totalMs += (Date.now() - lastStartTime);
      }

      results[id] = {
        totalActiveMinutes: Math.floor(totalMs / 60000),
        currentStatus
      };
    });

    return results;
  } catch (err) {
    console.error('getBatchDetailingStats error:', err);
    return {};
  }
}

/**
 * Calculate detailing statistics (actual working time)
 */
export async function getDetailingStats(vehicleId: string): Promise<{
  success: boolean;
  totalActiveMinutes: number;
  currentStatus: 'QUEUED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
}> {
  try {
    await requireUser()
    const supabase = createAdminClient()
    const { data: logs, error } = await supabase
      .from('remarks_log')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .filter('remark', 'ilike', 'DET_SESSION_%')
      .order('timestamp', { ascending: true })

    if (error) throw error

    if (!logs || logs.length === 0) {
      return { success: true, totalActiveMinutes: 0, currentStatus: 'QUEUED' }
    }

    let totalMs = 0;
    let lastStartTime: number | null = null;
    let currentStatus: 'QUEUED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' = 'QUEUED';

    for (const log of logs) {
      const action = log.remark.replace('DET_SESSION_', '');
      const time = new Date(log.timestamp).getTime();

      if (action === 'START' || action === 'RESUME') {
        lastStartTime = time;
        currentStatus = 'ACTIVE';
      } else if (action === 'PAUSE') {
        if (lastStartTime) {
          totalMs += (time - lastStartTime);
          lastStartTime = null;
        }
        currentStatus = 'PAUSED';
      } else if (action === 'COMPLETE') {
        if (lastStartTime) {
          totalMs += (time - lastStartTime);
          lastStartTime = null;
        }
        currentStatus = 'COMPLETED';
      }
    }

    // If still active, add time until now for real-time display
    if (lastStartTime && currentStatus === 'ACTIVE') {
      totalMs += (Date.now() - lastStartTime);
    }

    return { 
      success: true, 
      totalActiveMinutes: Math.floor(totalMs / 60000), 
      currentStatus 
    }
  } catch (error) {
    console.error('Get detailing stats error:', error)
    return { success: false, totalActiveMinutes: 0, currentStatus: 'QUEUED' }
  }
}

/**
 * Fetch remarks for a specific vehicle
 */
export async function fetchVehicleRemarks(vehicleId: string) {
  try {
    await requireUser()
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('remarks_log')
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('timestamp', { ascending: false })

    if (error) throw error
    return data || []
  } catch (err) {
    console.error('Fetch remarks error:', err)
    return []
  }
}

/**
 * Update multiple vehicle priorities for drag-and-drop reordering
 */
export async function updateVehiclePriorities(
  updates: { id: string; priority: number }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireUser()
    const supabase = createAdminClient()

    // Perform updates in parallel
    const promises = updates.map(u => 
      supabase
        .from('vehicles')
        .update({ priority: u.priority })
        .eq('id', u.id)
    )

    const results = await Promise.all(promises)
    const error = results.find(r => r.error)?.error

    if (error) {
      console.error('Batch priority update error:', error.message)
      return { success: false, error: error.message }
    }

    revalidatePath('/workshop')
    revalidatePath('/dashboard')
    
    return { success: true }
  } catch (err: any) {
    console.error('Priority update fault:', err)
    return { success: false, error: err.message }
  }
}

// Made with Bob

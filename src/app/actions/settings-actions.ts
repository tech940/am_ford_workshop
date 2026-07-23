'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { WorkflowSetting } from '@/types/vehicle'
import { getDurationMs, addBusinessTime, calculateDelay } from '@/lib/helpers'
import { requireUser, requireRole } from '@/lib/auth-guard'

/**
 * Get all workflow settings
 */
export async function getWorkflowSettings(): Promise<{ 
  settings: WorkflowSetting[]; 
  error?: string 
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('workflow_settings')
      .select('*')
      .eq('is_active', true)
      .order('stage_name', { ascending: true })

    if (error) {
      return { settings: [], error: error.message }
    }

    return { settings: data as WorkflowSetting[] }
  } catch (error) {
    console.error('Get workflow settings error:', error)
    return { settings: [], error: 'Failed to fetch settings' }
  }
}

/**
 * Update workflow setting
 */
export async function updateWorkflowSetting(
  stageName: string,
  durationValue: number,
  durationUnit: string,
  description?: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireRole([0])
    const supabase = await createClient()

    const { error } = await supabase
      .from('workflow_settings')
      .update({
        duration_value: durationValue,
        duration_unit: durationUnit,
        description: description,
        updated_at: new Date().toISOString()
      })
      .eq('stage_name', stageName)

    if (error) {
      return { success: false, message: 'Failed to update setting' }
    }

    // Recalculate all vehicle deadlines with the new setting
    await recalculateAllDeadlines()

    revalidatePath('/settings')
    return { success: true, message: 'Setting updated successfully' }
  } catch (error) {
    console.error('Update workflow setting error:', error)
    return { success: false, message: 'Failed to update setting' }
  }
}

/**
 * Calculate planned deadline for a stage based on when vehicle ENTERS that stage
 * IMPORTANT: Planned time is calculated from the PREVIOUS stage's actual completion time
 * NOT from intake time. This ensures delays are stage-specific.
 */
export async function calculatePlannedDeadline(
  previousStageActual: string | null,
  stageName: string
): Promise<Date | null> {
  if (!previousStageActual) return null

  try {
    await requireUser()
    const { settings } = await getWorkflowSettings()
    const setting = settings.find(s => s.stage_name === stageName)
    
    if (!setting) return null

    const durationMs = getDurationMs(setting.duration_value, setting.duration_unit)
    const startDate = new Date(previousStageActual)
    
    return addBusinessTime(startDate, durationMs)
  } catch (error) {
    console.error('Calculate planned deadline error:', error)
    return null
  }
}

/**
 * Recalculate planned deadlines for a vehicle based on its current progress
 * This should be called whenever a stage is completed to update the next stage's planned time
 */
export async function recalculateVehicleDeadlines(
  vehicleId: string
): Promise<{ success: boolean; message: string }> {
  try {
    await requireUser()
    const supabase = await createClient()

    // Get vehicle data
    const { data: vehicle, error: fetchError } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', vehicleId)
      .single()

    if (fetchError || !vehicle) {
      return { success: false, message: 'Vehicle not found' }
    }

    // Get workflow settings
    const { settings } = await getWorkflowSettings()
    
    const stageOrder = [
      'ro_open_ahmer',
      'approval_sent',
      'approval_completed',
      'work_completed',
      'detail_received',
      'detail_completed',
      'detail_inspection'
    ]

    const updates: Record<string, string | null> = {}
    let previousActual: string | null = vehicle.timestamp // Start from intake time

    for (const stage of stageOrder) {
      const actualField = `${stage}_actual`
      const plannedField = `${stage}_planned`
      
      const actual = vehicle[actualField]
      
      if (actual) {
        // Stage is completed, use its actual time as base for next stage
        previousActual = actual
      } else if (previousActual) {
        // Stage not yet completed, calculate planned time from previous stage
        const setting = settings.find(s => s.stage_name === stage)
        if (setting) {
          const durationMs = getDurationMs(setting.duration_value, setting.duration_unit)
          const planned = addBusinessTime(new Date(previousActual), durationMs)
          updates[plannedField] = planned.toISOString()
        }
        // Don't update previousActual since this stage isn't completed yet
        // This ensures subsequent stages don't get planned times until this one is done
        break
      }
    }

    // Update vehicle if there are changes
    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase
        .from('vehicles')
        .update(updates)
        .eq('id', vehicleId)

      if (updateError) {
        return { success: false, message: 'Failed to update deadlines' }
      }
    }

    revalidatePath('/dashboard')
    revalidatePath('/pipeline')
    revalidatePath('/analytics')

    return { success: true, message: 'Deadlines recalculated successfully' }
  } catch (error) {
    console.error('Recalculate vehicle deadlines error:', error)
    return { success: false, message: 'Failed to recalculate deadlines' }
  }
}

/**
 * Recalculate all vehicle deadlines based on current workflow settings
 */
export async function recalculateAllDeadlines(): Promise<{ 
  success: boolean; 
  message: string;
  updatedCount: number;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    // Get all active vehicles
    const { data: vehicles, error: fetchError } = await supabase
      .from('vehicles')
      .select('*')
      .is('detail_inspection_actual', null)

    if (fetchError || !vehicles) {
      return { success: false, message: 'Failed to fetch vehicles', updatedCount: 0 }
    }

    let updatedCount = 0

    // Update each vehicle
    for (const vehicle of vehicles) {
      const result = await recalculateVehicleDeadlines(vehicle.id)
      if (result.success) {
        updatedCount++
      }
    }

    return { 
      success: true, 
      message: `Successfully recalculated deadlines for ${updatedCount} vehicle(s)`,
      updatedCount
    }
  } catch (error) {
    console.error('Recalculate all deadlines error:', error)
    return { success: false, message: 'Failed to recalculate deadlines', updatedCount: 0 }
  }
}

/**
 * Get delay statistics for all vehicles
 */
export async function getDelayStatistics(): Promise<{
  totalVehicles: number;
  delayedVehicles: number;
  onTimeVehicles: number;
  averageDelayHours: number;
  stageDelays: Record<string, { count: number; avgHours: number }>;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data: vehicles, error } = await supabase
      .from('vehicles')
      .select('*')
      .is('detail_inspection_actual', null)

    if (error || !vehicles) {
      return {
        totalVehicles: 0,
        delayedVehicles: 0,
        onTimeVehicles: 0,
        averageDelayHours: 0,
        stageDelays: {}
      }
    }

    const stages = [
      'ro_open_ahmer',
      'approval_sent',
      'approval_completed',
      'work_completed',
      'detail_received',
      'detail_completed',
      'detail_inspection'
    ]

    let totalDelayHours = 0
    let delayedCount = 0
    const stageDelays: Record<string, { count: number; totalHours: number }> = {}

    for (const vehicle of vehicles) {
      let vehicleHasDelay = false

      for (const stage of stages) {
        const plannedField = `${stage}_planned`
        const actualField = `${stage}_actual`
        
        const planned = vehicle[plannedField]
        const actual = vehicle[actualField]
        
        // Only calculate delay if stage has been entered (has planned time)
        if (planned) {
          const delay = calculateDelay(planned, actual)
          
          if (delay.isDelayed) {
            vehicleHasDelay = true
            totalDelayHours += delay.delayHours
            
            if (!stageDelays[stage]) {
              stageDelays[stage] = { count: 0, totalHours: 0 }
            }
            stageDelays[stage].count++
            stageDelays[stage].totalHours += delay.delayHours
          }
        }
      }

      if (vehicleHasDelay) delayedCount++
    }

    // Calculate averages
    const stageDelaysWithAvg: Record<string, { count: number; avgHours: number }> = {}
    for (const [stage, data] of Object.entries(stageDelays)) {
      stageDelaysWithAvg[stage] = {
        count: data.count,
        avgHours: Math.round((data.totalHours / data.count) * 10) / 10
      }
    }

    return {
      totalVehicles: vehicles.length,
      delayedVehicles: delayedCount,
      onTimeVehicles: vehicles.length - delayedCount,
      averageDelayHours: delayedCount > 0 
        ? Math.round((totalDelayHours / delayedCount) * 10) / 10 
        : 0,
      stageDelays: stageDelaysWithAvg
    }
  } catch (error) {
    console.error('Get delay statistics error:', error)
    return {
      totalVehicles: 0,
      delayedVehicles: 0,
      onTimeVehicles: 0,
      averageDelayHours: 0,
      stageDelays: {}
    }
  }
}

/**
 * Reset workflow settings to defaults
 */
export async function resetWorkflowSettings(): Promise<{ 
  success: boolean; 
  message: string 
}> {
  try {
    await requireRole([0])
    const supabase = await createClient()

    const defaultSettings = [
      { stage_name: 'ro_open_ahmer', duration_value: 30, duration_unit: 'minutes' },
      { stage_name: 'approval_sent', duration_value: 24, duration_unit: 'hours' },
      { stage_name: 'approval_completed', duration_value: 45, duration_unit: 'minutes' },
      { stage_name: 'work_completed', duration_value: 24, duration_unit: 'hours' },
      { stage_name: 'detail_received', duration_value: 1, duration_unit: 'hours' },
      { stage_name: 'detail_completed', duration_value: 48, duration_unit: 'hours' },
      { stage_name: 'detail_inspection', duration_value: 15, duration_unit: 'minutes' }
    ]

    for (const setting of defaultSettings) {
      await supabase
        .from('workflow_settings')
        .update({
          duration_value: setting.duration_value,
          duration_unit: setting.duration_unit,
          updated_at: new Date().toISOString()
        })
        .eq('stage_name', setting.stage_name)
    }

    revalidatePath('/settings')
    return { success: true, message: 'Settings reset to defaults successfully' }
  } catch (error) {
    console.error('Reset workflow settings error:', error)
    return { success: false, message: 'Failed to reset settings' }
  }
}

// Made with Bob

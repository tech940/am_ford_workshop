'use server'

import { createClient } from '@/lib/supabase/server'
import { Vehicle, VehicleAnalytics, StageDelay } from '@/types/vehicle'
import { calculateDelay } from '@/lib/helpers'
import { requireUser } from '@/lib/auth-guard'

/**
 * Get detailed delay analytics for all vehicles
 */
export async function getDetailedDelayAnalytics(): Promise<{
  success: boolean;
  data: VehicleAnalytics[];
  message?: string;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data: vehicles, error } = await supabase
      .from('vehicles')
      .select('*')
      .order('timestamp', { ascending: false })

    if (error || !vehicles) {
      return { success: false, data: [], message: 'Failed to fetch vehicles' }
    }

    const stages = [
      { key: 'ro_open_ahmer', label: 'RO Open' },
      { key: 'approval_sent', label: 'Approval Sent' },
      { key: 'approval_completed', label: 'Approval Completed' },
      { key: 'work_completed', label: 'Work Completed' },
      { key: 'detail_received', label: 'Detail Received' },
      { key: 'detail_completed', label: 'Detail Completed' },
      { key: 'detail_inspection', label: 'Detail Inspection' }
    ]

    const analytics: VehicleAnalytics[] = vehicles.map((vehicle: Vehicle) => {
      const delays: StageDelay[] = []
      let isCompleted = !!vehicle.detail_inspection_actual

      for (const stage of stages) {
        const plannedField = `${stage.key}_planned`
        const actualField = `${stage.key}_actual`
        
        const planned = vehicle[plannedField as keyof Vehicle] as string | null
        const actual = vehicle[actualField as keyof Vehicle] as string | null
        
        if (planned) {
          const delay = calculateDelay(planned, actual)
          delays.push({
            stage: stage.label,
            planned,
            actual,
            h: delay.delayHours,
            m: delay.delayMinutes,
            s: delay.delaySeconds,
            isDelayed: delay.isDelayed,
            isOngoing: !actual
          })
        }
      }

      return {
        vehicle: {
          id: vehicle.id,
          stock: vehicle.stock,
          year: vehicle.year,
          make: vehicle.make,
          model: vehicle.model,
          source: vehicle.source
        },
        delays,
        isCompleted,
        status: isCompleted ? 'Completed' : 'In Progress'
      }
    })

    return { success: true, data: analytics }
  } catch (error) {
    console.error('Get detailed delay analytics error:', error)
    return { success: false, data: [], message: 'Analytics failed' }
  }
}

/**
 * Get bottleneck data - stages with most delays
 */
export async function getBottleneckData(): Promise<{
  bottlenecks: Array<{
    stage: string;
    delayedCount: number;
    avgDelayHours: number;
    severity: 'critical' | 'high' | 'medium' | 'low';
    vehicles: Array<{
      id: string;
      stock: string;
      vehicle_display: string;
      delayHours: number;
      delayMinutes: number;
    }>;
  }>;
  error?: string;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data: vehicles, error } = await supabase
      .from('vehicles')
      .select('*')
      .is('detail_inspection_actual', null)

    if (error || !vehicles) {
      return { bottlenecks: [], error: 'Failed to fetch data' }
    }

    const stages = [
      { key: 'ro_open_ahmer', label: 'RO Open' },
      { key: 'approval_sent', label: 'Approval Sent' },
      { key: 'approval_completed', label: 'Approval Completed' },
      { key: 'work_completed', label: 'Work Completed' },
      { key: 'detail_received', label: 'Detail Received' },
      { key: 'detail_completed', label: 'Detail Completed' },
      { key: 'detail_inspection', label: 'Detail Inspection' }
    ]

    const stageStats: Record<string, { 
      count: number; 
      totalHours: number; 
      vehicles: Array<{
        id: string;
        stock: string;
        vehicle_display: string;
        delayHours: number;
        delayMinutes: number;
      }> 
    }> = {}

    for (const vehicle of vehicles) {
      for (const stage of stages) {
        const plannedField = `${stage.key}_planned`
        const actualField = `${stage.key}_actual`
        
        const planned = vehicle[plannedField as keyof Vehicle] as string | null
        const actual = vehicle[actualField as keyof Vehicle] as string | null
        
        if (planned) {
          const delay = calculateDelay(planned, actual)
          
          if (delay.isDelayed) {
            if (!stageStats[stage.label]) {
              stageStats[stage.label] = { count: 0, totalHours: 0, vehicles: [] }
            }
            stageStats[stage.label].count++
            stageStats[stage.label].totalHours += delay.delayHours
            stageStats[stage.label].vehicles.push({
              id: vehicle.id,
              stock: vehicle.stock,
              vehicle_display: vehicle.vehicle_display || `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
              delayHours: delay.delayHours,
              delayMinutes: delay.delayMinutes
            })
          }
        }
      }
    }

    const bottlenecks = Object.entries(stageStats).map(([stage, stats]) => {
      const avgDelayHours = stats.totalHours / stats.count
      let severity: 'critical' | 'high' | 'medium' | 'low' = 'low'
      
      if (avgDelayHours > 48) severity = 'critical'
      else if (avgDelayHours > 24) severity = 'high'
      else if (avgDelayHours > 12) severity = 'medium'
      
      return {
        stage,
        delayedCount: stats.count,
        avgDelayHours: Math.round(avgDelayHours * 10) / 10,
        severity,
        vehicles: stats.vehicles
      }
    }).sort((a, b) => b.delayedCount - a.delayedCount)

    return { bottlenecks }
  } catch (error) {
    console.error('Get bottleneck data error:', error)
    return { bottlenecks: [], error: 'Failed to analyze bottlenecks' }
  }
}

/**
 * Get dashboard statistics
 */
export async function getDashboardStats(): Promise<{
  total: number;
  active: number;
  completed: number;
  delayed: number;
  pending: number;
  recent: Vehicle[];
  settings: any;
}> {
  try {
    await requireUser()
    const supabase = await createClient()

    const { data: vehicles, error } = await supabase
      .from('vehicles')
      .select('*')
      .order('timestamp', { ascending: false })

    if (error || !vehicles) {
      return {
        total: 0,
        active: 0,
        completed: 0,
        delayed: 0,
        pending: 0,
        recent: [],
        settings: {}
      }
    }

    const completed = vehicles.filter(v => v.detail_inspection_actual).length
    const active = vehicles.filter(v => v.ro_open_ahmer_actual && !v.detail_inspection_actual).length
    const pending = vehicles.filter(v => !v.ro_open_ahmer_actual).length
    
    let delayed = 0
    for (const vehicle of vehicles) {
      if (vehicle.detail_inspection_actual) continue

      const stages = ['ro_open_ahmer', 'approval_sent', 'approval_completed', 'work_completed',
                      'detail_received', 'detail_completed', 'detail_inspection']
      
      for (const stage of stages) {
        const plannedField = `${stage}_planned`
        const actualField = `${stage}_actual`
        const planned = vehicle[plannedField as keyof Vehicle] as string | null
        const actual = vehicle[actualField as keyof Vehicle] as string | null
        
        if (planned) {
          const delay = calculateDelay(planned, actual)
          if (delay.isDelayed) {
            delayed++
            break
          }
        }
      }
    }

    return {
      total: vehicles.length,
      active,
      completed,
      delayed,
      pending,
      recent: vehicles.slice(0, 10) as Vehicle[],
      settings: {}
    }
  } catch (error) {
    console.error('Get dashboard stats error:', error)
    return {
      total: 0,
      active: 0,
      completed: 0,
      delayed: 0,
      pending: 0,
      recent: [],
      settings: {}
    }
  }
}

/**
 * Get performance insights
 */
export async function getPerformanceInsights(): Promise<{
  insights: Array<{
    category: string;
    metric: string;
    value: number;
    trend: 'up' | 'down' | 'stable';
    status: 'good' | 'warning' | 'critical';
  }>;
  error?: string;
}> {
  try {
    await requireUser()
    const stats = await getDashboardStats()
    const { bottlenecks } = await getBottleneckData()
    
    const insights = [
      {
        category: 'Throughput',
        metric: 'Completion Rate',
        value: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0,
        trend: 'stable' as const,
        status: stats.completed / stats.total > 0.7 ? 'good' as const : 'warning' as const
      },
      {
        category: 'Efficiency',
        metric: 'Active Vehicles',
        value: stats.active,
        trend: 'stable' as const,
        status: stats.active < 10 ? 'good' as const : 'warning' as const
      },
      {
        category: 'Quality',
        metric: 'Delayed Vehicles',
        value: stats.delayed,
        trend: 'down' as const,
        status: stats.delayed === 0 ? 'good' as const : stats.delayed < 5 ? 'warning' as const : 'critical' as const
      },
      {
        category: 'Bottlenecks',
        metric: 'Critical Stages',
        value: bottlenecks.filter(b => b.severity === 'critical').length,
        trend: 'stable' as const,
        status: bottlenecks.filter(b => b.severity === 'critical').length === 0 ? 'good' as const : 'critical' as const
      }
    ]

    return { insights }
  } catch (error) {
    console.error('Get performance insights error:', error)
    return { insights: [], error: 'Failed to generate insights' }
  }
}

// Made with Bob

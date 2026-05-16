/**
 * Utility helper functions
 * These are pure functions that don't need to be server actions
 */

/**
 * Get role name from role number
 */
export function getRoleName(role: number): string {
  const roleNames = ['Admin', 'Sales', 'Service', 'Detailer']
  return roleNames[role] || 'Unknown'
}

/**
 * Convert duration to milliseconds
 */
export function getDurationMs(value: number, unit: string): number {
  const conversions: Record<string, number> = {
    'minutes': 60 * 1000,
    'hours': 60 * 60 * 1000,
    'days': 24 * 60 * 60 * 1000,
    'weeks': 7 * 24 * 60 * 60 * 1000,
    'months': 30 * 24 * 60 * 60 * 1000,
    'years': 365 * 24 * 60 * 60 * 1000
  }
  
  return value * (conversions[unit] || 0)
}

/**
 * Check if a date is a business day (not weekend)
 */
export function isBusinessDay(date: Date): boolean {
  const day = date.getDay()
  return day !== 0 && day !== 6 // Not Sunday or Saturday
}

/**
 * Add business time to a date (skipping weekends)
 * For durations less than 24 hours, simply add the time without day logic
 */
export function addBusinessTime(startDate: Date, durationMs: number): Date {
  let resultDate = new Date(startDate.getTime())
  
  // For short durations (less than 24 hours), just add the time directly
  if (durationMs < 24 * 60 * 60 * 1000) {
    resultDate.setTime(resultDate.getTime() + durationMs)
    return resultDate
  }
  
  // For longer durations, use business day logic
  let remainingMs = durationMs

  // Skip to next business day if starting on weekend
  while (!isBusinessDay(resultDate)) {
    resultDate.setDate(resultDate.getDate() + 1)
  }

  while (remainingMs > 0) {
    const dayEnd = new Date(resultDate)
    dayEnd.setHours(23, 59, 59, 999)
    
    const msToDayEnd = dayEnd.getTime() - resultDate.getTime()
    
    if (remainingMs <= msToDayEnd) {
      resultDate.setTime(resultDate.getTime() + remainingMs)
      remainingMs = 0
    } else {
      remainingMs -= msToDayEnd + 1
      resultDate.setDate(resultDate.getDate() + 1)
      resultDate.setHours(0, 0, 0, 0)
      
      // Skip weekends
      while (!isBusinessDay(resultDate)) {
        resultDate.setDate(resultDate.getDate() + 1)
      }
    }
  }
  
  return resultDate
}

/**
 * Calculate delay between planned and actual times
 */
export function calculateDelay(
  planned: string | null,
  actual: string | null
): { delayMs: number; delayHours: number; delayMinutes: number; delaySeconds: number; isDelayed: boolean } {
  if (!planned) {
    return { delayMs: 0, delayHours: 0, delayMinutes: 0, delaySeconds: 0, isDelayed: false }
  }

  const plannedTime = new Date(planned).getTime()
  const actualTime = actual ? new Date(actual).getTime() : Date.now()
  
  if (isNaN(plannedTime) || isNaN(actualTime)) {
    return {
      delayMs: 0,
      delayHours: 0,
      delayMinutes: 0,
      delaySeconds: 0,
      isDelayed: false
    }
  }

  const delayMs = Math.max(0, actualTime - plannedTime)
  const delayHours = Math.floor(delayMs / (1000 * 60 * 60))
  const delayMinutes = Math.floor((delayMs % (1000 * 60 * 60)) / (1000 * 60))
  const delaySeconds = Math.floor((delayMs % (1000 * 60)) / 1000)
  
  return {
    delayMs,
    delayHours,
    delayMinutes,
    delaySeconds,
    isDelayed: delayMs > 0
  }
}

// Made with Bob

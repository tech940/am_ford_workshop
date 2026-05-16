import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Checks if a given date is a working business day (Mon-Fri).
 */
export function isBusinessDay(date: Date): boolean {
  const day = date.getDay(); // 0 = Sunday, 6 = Saturday
  return day !== 0 && day !== 6;
}

/**
 * Adds duration to a start date while skipping weekends.
 * Ensures SLAs only count 'working time'.
 */
export function addBusinessTime(startDate: Date, durationMs: number): Date {
  const resultDate = new Date(startDate.getTime());
  let remainingMs = durationMs;

  // If we start on a non-business day, push to the next business day start
  while (!isBusinessDay(resultDate)) {
    resultDate.setDate(resultDate.getDate() + 1);
    resultDate.setHours(0, 0, 0, 0);
  }

  while (remainingMs > 0) {
    const dayEnd = new Date(resultDate);
    dayEnd.setHours(23, 59, 59, 999);

    const msToDayEnd = dayEnd.getTime() - resultDate.getTime();

    if (remainingMs <= msToDayEnd) {
      resultDate.setTime(resultDate.getTime() + remainingMs);
      remainingMs = 0;
    } else {
      remainingMs -= msToDayEnd + 1; // Move to start of next day
      resultDate.setDate(resultDate.getDate() + 1);
      resultDate.setHours(0, 0, 0, 0);

      // Skip non-business days until we hit a business day
      while (!isBusinessDay(resultDate)) {
        resultDate.setDate(resultDate.getDate() + 1);
        resultDate.setHours(0, 0, 0, 0);
      }
    }
  }
  return resultDate;
}

/**
 * Calculates human-readable delay between planned and actual dates.
 */
export function calculateDelay(planned: Date, actual: Date): string {
  const diffMs = actual.getTime() - planned.getTime();
  if (diffMs <= 0) return "On-Time";

  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffHrs > 24) {
    const days = Math.floor(diffHrs / 24);
    return `${days}d ${diffHrs % 24}h ${diffMins}m`;
  }
  return `${diffHrs}h ${diffMins}m`;
}

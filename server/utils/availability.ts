/**
 * Availability Engine Utilities
 * 
 * This module provides robust time slot generation and conflict detection
 * for the booking system, supporting both single and multi-treatment bookings.
 */

import { addMinutes, parseISO, format, startOfDay, endOfDay, isAfter, isBefore, addDays } from 'date-fns';

/**
 * Time slot representing an available appointment time
 */
export interface TimeSlot {
  startTime: Date;
  endTime: Date;
  staffMemberId?: string;
  available: boolean;
}

/**
 * Represents a booked time period that blocks availability
 */
export interface BookedPeriod {
  startTime: Date;
  endTime: Date;
  staffMemberId: string;
}

/**
 * Business hours for a specific day
 */
export interface DayHours {
  isOpen: boolean;
  openTime: string; // HH:mm format
  closeTime: string; // HH:mm format
}

/**
 * Staff working hours for a specific day
 */
export interface StaffDayHours {
  enabled: boolean;
  slots?: Array<{ start: string; end: string }>; // HH:mm format
}

/**
 * Parse time string (HH:mm) and combine with date
 */
export function parseTimeOnDate(date: Date, timeStr: string): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const result = new Date(date);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

/**
 * Check if two time periods overlap
 */
export function timesOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 < end2 && start2 < end1;
}

/**
 * Generate time slots for a given period
 * 
 * @param startTime - Start of the period
 * @param endTime - End of the period
 * @param slotDuration - Duration of each slot in minutes
 * @param slotInterval - Interval between slot start times in minutes (default: 15)
 * @returns Array of time slots
 */
export function generateTimeSlots(
  startTime: Date,
  endTime: Date,
  slotDuration: number,
  slotInterval: number = 15
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  let currentTime = new Date(startTime);

  while (currentTime < endTime) {
    const slotEnd = addMinutes(currentTime, slotDuration);
    
    // Only add slot if it fits completely within the available period
    if (slotEnd <= endTime) {
      slots.push({
        startTime: new Date(currentTime),
        endTime: slotEnd,
        available: true,
      });
    }
    
    currentTime = addMinutes(currentTime, slotInterval);
  }

  return slots;
}

/**
 * Get staff working periods for a specific date
 * 
 * @param date - The date to check
 * @param staffWorkingHours - Staff's working hours configuration
 * @param dayName - Day name (lowercase, e.g., 'monday')
 * @returns Array of working periods for that day
 */
export function getStaffWorkingPeriods(
  date: Date,
  staffWorkingHours: Record<string, any> | null,
  dayName: string
): Array<{ start: Date; end: Date }> {
  if (!staffWorkingHours) {
    return [];
  }

  // Try day name first (e.g., 'monday', 'tuesday')
  let dayHours = staffWorkingHours[dayName];
  
  // If not found, try numeric key (schema format: '0' = Sunday, '1' = Monday, etc.)
  if (!dayHours) {
    const dayNameToNumber: Record<string, string> = {
      'sunday': '0',
      'monday': '1',
      'tuesday': '2',
      'wednesday': '3',
      'thursday': '4',
      'friday': '5',
      'saturday': '6',
    };
    const dayNumber = dayNameToNumber[dayName];
    if (dayNumber) {
      dayHours = staffWorkingHours[dayNumber];
    }
  }
  
  if (!dayHours) {
    return [];
  }

  // Handle different working hours formats:
  
  // Format 1: { enabled: boolean, slots: [{ start, end }] }
  if (dayHours.enabled !== undefined) {
    if (!dayHours.enabled || !dayHours.slots?.length) {
      return [];
    }
    return dayHours.slots.map((slot: any) => ({
      start: parseTimeOnDate(date, slot.start),
      end: parseTimeOnDate(date, slot.end),
    }));
  }
  
  // Format 2: { available: boolean, start: string, end: string }
  if (dayHours.available !== undefined) {
    if (!dayHours.available || !dayHours.start || !dayHours.end) {
      return [];
    }
    return [{
      start: parseTimeOnDate(date, dayHours.start),
      end: parseTimeOnDate(date, dayHours.end),
    }];
  }

  // Format 3: Array of { open: string, close: string } (schema format)
  if (Array.isArray(dayHours)) {
    if (dayHours.length === 0) {
      return [];
    }
    return dayHours.map((slot: any) => ({
      start: parseTimeOnDate(date, slot.open || slot.start),
      end: parseTimeOnDate(date, slot.close || slot.end),
    }));
  }

  return [];
}

/**
 * Get business hours periods for a specific date
 * 
 * @param date - The date to check
 * @param businessHours - Salon business hours configuration
 * @param dayName - Day name (lowercase, e.g., 'monday')
 * @returns Array of business hours periods for that day
 */
export function getBusinessHoursPeriods(
  date: Date,
  businessHours: Record<string, DayHours>,
  dayName: string
): Array<{ start: Date; end: Date }> {
  const dayHours = businessHours[dayName];
  if (!dayHours?.isOpen) {
    return [];
  }

  return [{
    start: parseTimeOnDate(date, dayHours.openTime),
    end: parseTimeOnDate(date, dayHours.closeTime),
  }];
}

/**
 * Find intersection of two time period arrays
 * Returns periods where both arrays have availability
 */
export function intersectPeriods(
  periods1: Array<{ start: Date; end: Date }>,
  periods2: Array<{ start: Date; end: Date }>
): Array<{ start: Date; end: Date }> {
  const intersections: Array<{ start: Date; end: Date }> = [];

  for (const p1 of periods1) {
    for (const p2 of periods2) {
      const start = p1.start > p2.start ? p1.start : p2.start;
      const end = p1.end < p2.end ? p1.end : p2.end;
      
      if (start < end) {
        intersections.push({ start, end });
      }
    }
  }

  return intersections;
}

/**
 * Remove booked periods from available periods
 * 
 * @param availablePeriods - Periods that are potentially available
 * @param bookedPeriods - Periods that are already booked
 * @param bufferMinutes - Buffer time to add before/after bookings
 * @returns Periods that are actually available
 */
export function subtractBookedPeriods(
  availablePeriods: Array<{ start: Date; end: Date }>,
  bookedPeriods: BookedPeriod[],
  bufferMinutes: { before: number; after: number } = { before: 0, after: 0 }
): Array<{ start: Date; end: Date }> {
  let result = [...availablePeriods];

  for (const booked of bookedPeriods) {
    const bookedStart = addMinutes(booked.startTime, -bufferMinutes.before);
    const bookedEnd = addMinutes(booked.endTime, bufferMinutes.after);
    const newResult: Array<{ start: Date; end: Date }> = [];

    for (const period of result) {
      // No overlap - keep the period
      if (!timesOverlap(period.start, period.end, bookedStart, bookedEnd)) {
        newResult.push(period);
        continue;
      }

      // Booking overlaps - split the period if needed
      if (period.start < bookedStart) {
        newResult.push({ start: period.start, end: bookedStart });
      }
      if (period.end > bookedEnd) {
        newResult.push({ start: bookedEnd, end: period.end });
      }
    }

    result = newResult;
  }

  return result;
}

/**
 * Filter slots by lead time and booking window
 * 
 * @param slots - Time slots to filter
 * @param leadTimeMinutes - Minimum minutes from now that can be booked
 * @param bookingWindowDays - Maximum days from now that can be booked
 * @param timezone - Timezone for calculations
 * @returns Filtered slots
 */
export function filterSlotsByTimeConstraints(
  slots: TimeSlot[],
  leadTimeMinutes: number,
  bookingWindowDays: number,
  timezone: string = 'Europe/London'
): TimeSlot[] {
  const now = new Date();
  const earliestBookable = addMinutes(now, leadTimeMinutes);

  return slots.filter(slot => {
    // Check lead time (minimum advance booking requirement)
    if (!isAfter(slot.startTime, earliestBookable)) {
      return false;
    }

    // Check booking window (maximum advance booking limit)
    // bookingWindowDays === 0 means unlimited, so skip this check
    if (bookingWindowDays > 0) {
      const latestBookable = addDays(now, bookingWindowDays);
      if (!isBefore(slot.startTime, latestBookable)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Check if a time slot conflicts with existing bookings
 * 
 * @param slotStart - Start time of the slot to check
 * @param slotEnd - End time of the slot to check
 * @param staffMemberId - Staff member ID (if specific staff required)
 * @param bookedPeriods - Array of already booked periods
 * @returns true if there's a conflict, false otherwise
 */
export function hasConflict(
  slotStart: Date,
  slotEnd: Date,
  staffMemberId: string | undefined,
  bookedPeriods: BookedPeriod[]
): boolean {
  return bookedPeriods.some(booked => {
    // If staff member is specified, only check conflicts for that staff
    if (staffMemberId && booked.staffMemberId !== staffMemberId) {
      return false;
    }
    
    return timesOverlap(slotStart, slotEnd, booked.startTime, booked.endTime);
  });
}

/**
 * Validate multi-treatment booking sequence
 * Ensures all treatments can be scheduled sequentially without conflicts
 * 
 * @param treatments - Array of treatments with staff, service, and duration
 * @param startTime - Proposed start time for first treatment
 * @param bookedPeriods - Existing bookings
 * @returns Validation result with details
 */
export function validateMultiTreatmentSequence(
  treatments: Array<{
    serviceId: string;
    staffMemberId: string;
    duration: number;
  }>,
  startTime: Date,
  bookedPeriods: BookedPeriod[]
): {
  valid: boolean;
  conflicts?: Array<{ treatmentIndex: number; reason: string }>;
  schedule?: Array<{ treatmentIndex: number; startTime: Date; endTime: Date }>;
} {
  const conflicts: Array<{ treatmentIndex: number; reason: string }> = [];
  const schedule: Array<{ treatmentIndex: number; startTime: Date; endTime: Date }> = [];
  
  let currentTime = new Date(startTime);

  for (let i = 0; i < treatments.length; i++) {
    const treatment = treatments[i];
    const treatmentEnd = addMinutes(currentTime, treatment.duration);

    // Check for conflicts with existing bookings
    const conflict = hasConflict(
      currentTime,
      treatmentEnd,
      treatment.staffMemberId,
      bookedPeriods
    );

    if (conflict) {
      conflicts.push({
        treatmentIndex: i,
        reason: `Treatment ${i + 1} conflicts with existing booking for this staff member`,
      });
    }

    schedule.push({
      treatmentIndex: i,
      startTime: new Date(currentTime),
      endTime: treatmentEnd,
    });

    // Next treatment starts when current one ends
    currentTime = treatmentEnd;
  }

  return {
    valid: conflicts.length === 0,
    conflicts: conflicts.length > 0 ? conflicts : undefined,
    schedule,
  };
}

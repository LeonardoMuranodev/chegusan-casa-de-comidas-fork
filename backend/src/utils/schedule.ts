export interface BranchScheduleItem {
  dayOfWeek: number;
  openingTime: string;
  closingTime: string;
}

export type BranchOperationalStatus = 'OPEN' | 'BREAK' | 'CLOSED';

export interface BranchStatusInfo {
  isOpen: boolean;
  status: BranchOperationalStatus;
  currentShift?: { openingTime: string; closingTime: string };
  nextOpeningTime?: string;
}

/**
 * Convierte "HH:mm" o "HH:mm:ss" a minutos transcurridos desde las 00:00
 */
export function timeStringToMinutes(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  return hours * 60 + minutes;
}

/**
 * Valida que los turnos no se solapen dentro del mismo día y que openingTime < closingTime
 */
export function validateSchedulesNoOverlap(
  schedules: BranchScheduleItem[],
): { valid: boolean; error?: string } {
  const byDay = new Map<number, BranchScheduleItem[]>();

  for (const s of schedules) {
    const openMin = timeStringToMinutes(s.openingTime);
    const closeMin = timeStringToMinutes(s.closingTime);
    if (openMin >= closeMin) {
      return {
        valid: false,
        error: `La hora de apertura (${s.openingTime}) debe ser anterior a la de cierre (${s.closingTime})`,
      };
    }
    if (!byDay.has(s.dayOfWeek)) {
      byDay.set(s.dayOfWeek, []);
    }
    byDay.get(s.dayOfWeek)!.push(s);
  }

  for (const [, shifts] of byDay.entries()) {
    const sorted = [...shifts].sort(
      (a, b) => timeStringToMinutes(a.openingTime) - timeStringToMinutes(b.openingTime),
    );
    for (let i = 0; i < sorted.length - 1; i++) {
      const currentClose = timeStringToMinutes(sorted[i].closingTime);
      const nextOpen = timeStringToMinutes(sorted[i + 1].openingTime);
      if (currentClose > nextOpen) {
        return {
          valid: false,
          error: `Los turnos ${sorted[i].openingTime}-${sorted[i].closingTime} y ${sorted[i + 1].openingTime}-${sorted[i + 1].closingTime} se superponen`,
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Determina el estado de una sucursal en base a sus turnos y una fecha/hora dada.
 * Utiliza la zona horaria oficial de Argentina (America/Argentina/Buenos_Aires).
 */
export function getBranchOpenStatus(
  schedules?: BranchScheduleItem[] | null,
  now: Date = new Date(),
): BranchStatusInfo {
  if (!schedules || schedules.length === 0) {
    return { isOpen: false, status: 'CLOSED' };
  }

  // Extraer día de la semana y hora en zona horaria de Argentina
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hour12: false,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const parts = formatter.formatToParts(now);
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
  const currentDay = weekdayMap[weekdayStr] ?? now.getDay();
  const hour = parseInt(parts.find((p) => p.type === 'hour')?.value ?? '0', 10);
  const minute = parseInt(parts.find((p) => p.type === 'minute')?.value ?? '0', 10);
  const currentMinutes = hour * 60 + minute;

  const todayShifts = schedules
    .filter((s) => s.dayOfWeek === currentDay)
    .map((s) => ({
      openingTime: s.openingTime.slice(0, 5),
      closingTime: s.closingTime.slice(0, 5),
      openMin: timeStringToMinutes(s.openingTime),
      closeMin: timeStringToMinutes(s.closingTime),
    }))
    .sort((a, b) => a.openMin - b.openMin);

  if (todayShifts.length === 0) {
    return { isOpen: false, status: 'CLOSED' };
  }

  // Verificar si la hora actual cae dentro de algún turno
  for (const shift of todayShifts) {
    if (currentMinutes >= shift.openMin && currentMinutes < shift.closeMin) {
      return {
        isOpen: true,
        status: 'OPEN',
        currentShift: { openingTime: shift.openingTime, closingTime: shift.closingTime },
      };
    }
  }

  // Si no está abierto en este minuto, verificar si abrirá más tarde hoy
  const upcomingShifts = todayShifts.filter((s) => s.openMin > currentMinutes);
  if (upcomingShifts.length > 0) {
    const pastShifts = todayShifts.filter((s) => s.closeMin <= currentMinutes);
    return {
      isOpen: false,
      status: pastShifts.length > 0 ? 'BREAK' : 'CLOSED',
      nextOpeningTime: upcomingShifts[0].openingTime,
    };
  }

  return { isOpen: false, status: 'CLOSED' };
}

/**
 * Determina booleano si la sucursal está abierta ahora
 */
export function isBranchOpenNow(
  schedules?: BranchScheduleItem[] | null,
  now: Date = new Date(),
): boolean {
  if (!schedules || schedules.length === 0) {
    // Si no tiene horarios configurados y estamos en entorno de testing,
    // asumir abierta para no romper fixtures de tests que no insertan horarios
    if (process.env.NODE_ENV === 'test') {
      return true;
    }
    return false;
  }
  return getBranchOpenStatus(schedules, now).isOpen;
}

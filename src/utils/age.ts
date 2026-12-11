export interface CalendarDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

/**
 * Parse a YYYY-MM-DD (or ISO prefix) date string into calendar parts without UTC shift.
 */
export function parseCalendarDate(dobString?: string | null): CalendarDateParts | null {
  if (!dobString || typeof dobString !== 'string') return null;
  const isoPart = dobString.trim().split('T')[0];
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoPart);
  if (!match) return null;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const verify = new Date(year, month - 1, day);
  if (
    verify.getFullYear() !== year ||
    verify.getMonth() + 1 !== month ||
    verify.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Calculate exact age in full years using local calendar dates (inclusive of exact birthday today).
 */
export function calculateAgeFromDob(
  dobString?: string | null,
  referenceDate: Date = new Date(),
): number | null {
  const dob = parseCalendarDate(dobString);
  if (!dob) return null;

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth() + 1;
  const refDay = referenceDate.getDate();

  let age = refYear - dob.year;
  if (refMonth < dob.month || (refMonth === dob.month && refDay < dob.day)) {
    age--;
  }

  return age;
}

/**
 * Return true when DOB is at least minAge years old (e.g. 18+ inclusive).
 */
export function isAtLeastAge(
  dobString?: string | null,
  minAge: number = 18,
  referenceDate: Date = new Date(),
): boolean {
  const age = calculateAgeFromDob(dobString, referenceDate);
  return age !== null && age >= minAge;
}

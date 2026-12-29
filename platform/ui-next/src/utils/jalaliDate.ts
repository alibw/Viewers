import { isValid, parse } from 'date-fns';
import { faIR, getDateLib } from 'react-day-picker/persian';

// The default DateLib locale has Gregorian month names even with Jalali arithmetic.
// Use the Jalali locale for both table text and the calendar's month dropdown.
export const jalaliDateLib = getDateLib({ locale: faIR });

/** Read a complete Jalali input as a Gregorian Date, rejecting rolled-over dates. */
export function parseJalaliInput(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = jalaliDateLib.newDate(year, month - 1, day);
  return isValid(date) && jalaliDateLib.format(date, 'yyyy-MM-dd') === value ? date : undefined;
}

/** Format a Gregorian DICOM date for display without modifying the stored value. */
export function formatJalaliDicomDate(value: string, pattern = 'yyyy-MM-dd'): string {
  if (!/^(?:\d{8}|\d{4}[.-]\d{2}[.-]\d{2})$/.test(value)) {
    return '';
  }

  const date = parse(value.replace(/[.-]/g, ''), 'yyyyMMdd', new Date(2000, 0, 1));
  return isValid(date) ? jalaliDateLib.format(date, pattern) : '';
}

/** Format a Gregorian DICOM date using the Umm al-Qura Hijri calendar. */
export function formatHijriDicomDate(value: string): string {
  if (!/^(?:\d{8}|\d{4}[.-]\d{2}[.-]\d{2})$/.test(value)) {
    return '';
  }

  const digits = value.replace(/[.-]/g, '');
  const gregorianYear = Number(digits.slice(0, 4));
  const gregorianMonth = Number(digits.slice(4, 6));
  const gregorianDay = Number(digits.slice(6, 8));
  const date = new Date(
    `${String(gregorianYear).padStart(4, '0')}-${String(gregorianMonth).padStart(2, '0')}-${String(gregorianDay).padStart(2, '0')}T12:00:00Z`
  );
  if (
    !isValid(date) ||
    date.getUTCFullYear() !== gregorianYear ||
    date.getUTCMonth() + 1 !== gregorianMonth ||
    date.getUTCDate() !== gregorianDay
  ) {
    return '';
  }

  const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', {
    calendar: 'islamic-umalqura',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatToParts(date);
  const getPart = (type: 'year' | 'month' | 'day') => parts.find(part => part.type === type)?.value;
  const hijriYear = getPart('year');
  const hijriMonth = getPart('month');
  const hijriDay = getPart('day');
  return hijriYear && hijriMonth && hijriDay
    ? `${hijriYear}-${hijriMonth.padStart(2, '0')}-${hijriDay.padStart(2, '0')}`
    : '';
}

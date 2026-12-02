/**
 * ตัวกรองเวลาบนหน้าหานัด (LSN-0052)
 *
 * แกนใหม่คือ "ว่างช่วงนี้ มีนัดไหนขาดคนบ้าง" — คนเริ่มจากเวลาว่างของตัวเอง
 * ไม่ได้เริ่มจากรายชื่อนัด ทุกการคำนวณยึดเวลาไทย เพราะ `starts_at` เก็บเป็น UTC
 * และนัด 06:00 ของไทยคือ 23:00 ของเมื่อวานใน UTC
 */

// shortcut: ไทยไม่มี DST จึงใช้ offset คงที่ ถ้าวันหนึ่งรองรับเขตเวลาอื่นต้องเปลี่ยนไปใช้ Intl
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** ช่วง peak ของคอร์ต 19:00–23:00 ตามที่ทีมสำรวจมา */
const PEAK_START_HOUR = 19;
const PEAK_END_HOUR = 23;

export type DayFilter = 'today' | 'tomorrow' | 'week';
export type PeriodFilter = 'morning' | 'afternoon' | 'offpeak';

export const DAY_FILTERS: ReadonlyArray<{ value: DayFilter; label: string }> = [
  { value: 'today', label: 'วันนี้' },
  { value: 'tomorrow', label: 'พรุ่งนี้' },
  { value: 'week', label: '7 วันนี้' },
];

export const PERIOD_FILTERS: ReadonlyArray<{ value: PeriodFilter; label: string }> = [
  { value: 'morning', label: 'เช้า' },
  { value: 'afternoon', label: 'บ่าย' },
  { value: 'offpeak', label: 'ไม่ชน peak' },
];

/** ค่าที่ไม่รู้จักได้ `undefined` = ไม่กรอง แทนที่จะได้หน้าว่าง */
export function parseDayFilter(value: string | undefined): DayFilter | undefined {
  return DAY_FILTERS.find((x) => x.value === value)?.value;
}

export function parsePeriodFilter(value: string | undefined): PeriodFilter | undefined {
  return PERIOD_FILTERS.find((x) => x.value === value)?.value;
}

/** เที่ยงคืนตามเวลาไทยของวันที่ `at` ตกอยู่ เป็น epoch ms */
function bangkokMidnight(at: number): number {
  const local = at + BANGKOK_OFFSET_MS;
  return local - (local % DAY_MS) - BANGKOK_OFFSET_MS;
}

/** ช่วง `starts_at` ที่ตัวกรองวันครอบ — ไม่ย้อนไปก่อน `now` เพราะนัดที่เริ่มไปแล้วลงชื่อไม่ทัน */
export function dayRange(day: DayFilter, now: Date): { from: string; to: string } {
  const midnight = bangkokMidnight(now.getTime());
  const start = day === 'tomorrow' ? midnight + DAY_MS : midnight;
  const days = day === 'week' ? 7 : 1;
  return {
    from: new Date(Math.max(start, now.getTime())).toISOString(),
    to: new Date(start + days * DAY_MS).toISOString(),
  };
}

export function matchesPeriod(
  startsAt: string | Date,
  endsAt: string | Date,
  period: PeriodFilter,
): boolean {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  const midnight = bangkokMidnight(start);
  const startHour = (start - midnight) / HOUR_MS;

  if (period === 'morning') return startHour < 12;
  if (period === 'afternoon') return startHour >= 12 && startHour < 17;

  const peakStart = midnight + PEAK_START_HOUR * HOUR_MS;
  const peakEnd = midnight + PEAK_END_HOUR * HOUR_MS;
  return !(start < peakEnd && end > peakStart);
}

/** "วันนี้" / "พรุ่งนี้" อ่านเร็วกว่า "พ. 3 ธ.ค." — วันอื่นคืน `null` ให้ผู้เรียกใช้รูปแบบวันที่เดิม */
export function relativeDayWord(startsAt: string | Date, now: Date): string | null {
  const diff = bangkokMidnight(new Date(startsAt).getTime()) - bangkokMidnight(now.getTime());
  if (diff === 0) return 'วันนี้';
  if (diff === DAY_MS) return 'พรุ่งนี้';
  return null;
}

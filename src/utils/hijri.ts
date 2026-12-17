/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface HijriDateComponents {
  day: number;
  month: number; // 1-12
  year: number; // e.g. 1448
  monthName: string; // e.g. "Jumada al-Akhirah"
  monthNameShort: string; // e.g. "Jumada II"
  monthNameArabic: string; // e.g. "جُمَادَى الآخِرَة"
  dayName: string; // e.g. "Saturday"
  dayNameArabic: string; // e.g. "السبت"
  formatted: string; // "18 Jumada al-Akhirah 1448 AH"
  formattedShort: string; // "18 Jumada II 1448"
  formattedArabic: string; // "١٨ جمادى الآخرة ١٤٤٨ هـ"
  isSacred: boolean;
  isBlessed: boolean;
  adjustmentDays: number;
  gregorianDate: Date;
}

export interface HijriMonthInfo {
  number: number;
  name: string;
  nameShort: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  sacred: boolean;
  blessed?: boolean;
}

export const HIJRI_MONTHS_INFO: HijriMonthInfo[] = [
  {
    number: 1,
    name: 'Muharram',
    nameShort: 'Muharram',
    arabic: 'المُحَرَّم',
    transliteration: 'Al-Muḥarram',
    meaning: 'Sacred First Month • Fasting of Ashura',
    sacred: true,
  },
  {
    number: 2,
    name: 'Safar',
    nameShort: 'Safar',
    arabic: 'صَفَر',
    transliteration: 'Ṣafar',
    meaning: 'Month of travel & expeditions',
    sacred: false,
  },
  {
    number: 3,
    name: "Rabi' al-Awwal",
    nameShort: "Rabi' I",
    arabic: 'رَبِيع الأَوَّل',
    transliteration: 'Rabīʿ al-Awwal',
    meaning: 'First Spring • Birth of Prophet Muhammad ﷺ',
    sacred: false,
  },
  {
    number: 4,
    name: "Rabi' al-Thani",
    nameShort: "Rabi' II",
    arabic: 'رَبِيع الآخِر',
    transliteration: 'Rabīʿ al-Thānī',
    meaning: 'Second Spring',
    sacred: false,
  },
  {
    number: 5,
    name: 'Jumada al-Ula',
    nameShort: 'Jumada I',
    arabic: 'جُمَادَى الأُولَى',
    transliteration: 'Jumādā al-Ūlā',
    meaning: 'First Parched Land',
    sacred: false,
  },
  {
    number: 6,
    name: 'Jumada al-Akhirah',
    nameShort: 'Jumada II',
    arabic: 'جُمَادَى الآخِرَة',
    transliteration: 'Jumādā al-Ākhirah',
    meaning: 'Second Parched Land',
    sacred: false,
  },
  {
    number: 7,
    name: 'Rajab',
    nameShort: 'Rajab',
    arabic: 'رَجَب',
    transliteration: 'Rajab',
    meaning: 'Sacred Month of Respect • Al-Isra’ wal-Mi’raj',
    sacred: true,
  },
  {
    number: 8,
    name: "Sha'ban",
    nameShort: "Sha'ban",
    arabic: 'شَعْبَان',
    transliteration: 'Shaʿbān',
    meaning: 'Preparation for Ramadan • Laylat al-Bara’ah',
    sacred: false,
  },
  {
    number: 9,
    name: 'Ramadan',
    nameShort: 'Ramadan',
    arabic: 'رَمَضَان',
    transliteration: 'Ramaḍān',
    meaning: 'Holy Month of Obligatory Fasting & Al-Quran',
    sacred: false,
    blessed: true,
  },
  {
    number: 10,
    name: 'Shawwal',
    nameShort: 'Shawwal',
    arabic: 'شَوَّال',
    transliteration: 'Shawwāl',
    meaning: 'Celebration of Eid al-Fitr & 6 Sunnah fasts',
    sacred: false,
  },
  {
    number: 11,
    name: "Dhu al-Qi'dah",
    nameShort: "Dhu al-Qi'dah",
    arabic: 'ذُو القَعْدَة',
    transliteration: 'Dhū al-Qaʿdah',
    meaning: 'Sacred Month of Truce & Pre-Hajj travel',
    sacred: true,
  },
  {
    number: 12,
    name: 'Dhu al-Hijjah',
    nameShort: 'Dhu al-Hijjah',
    arabic: 'ذُو الحِجَّة',
    transliteration: 'Dhū al-Ḥijjah',
    meaning: 'Sacred Month of Hajj, Day of Arafah & Eid al-Adha',
    sacred: true,
  },
];

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicNumerals(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => ARABIC_DIGITS[parseInt(d, 10)]);
}

const ARABIC_WEEKDAYS = [
  'الأحد', // Sunday
  'الإثنين', // Monday
  'الثلاثاء', // Tuesday
  'الأربعاء', // Wednesday
  'الخميس', // Thursday
  'الجمعة', // Friday
  'السبت', // Saturday
];

const ENGLISH_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * High-precision Kuwaiti / astronomical Julian Day algorithm fallback.
 */
export function algorithmicGregorianToHijri(
  date: Date,
  adjustmentDays = 0
): { day: number; month: number; year: number } {
  const d = new Date(date.getTime());
  if (adjustmentDays !== 0) {
    d.setDate(d.getDate() + adjustmentDays);
  }

  let day = d.getDate();
  let month = d.getMonth();
  let year = d.getFullYear();

  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10) b = -10;
    if (m === 10 && day > 4) b = -10;
  }

  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;

  const iyear = 10631.0 / 30.0;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60.0;

  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631.0);
  z = z - 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const iy = 30 * cyc + j;
  z = z - Math.floor(j * iyear + shift1);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  const id = z - Math.floor(29.5001 * im - 29);

  return {
    day: Math.min(30, Math.max(1, Math.round(id))),
    month: Math.min(12, Math.max(1, Math.round(im))),
    year: Math.round(iy),
  };
}

/**
 * Calculates and returns detailed components of the Hijri date for any Gregorian date.
 */
export function gregorianToHijri(date: Date = new Date(), adjustmentDays = 0): HijriDateComponents {
  const adjustedDate = new Date(date.getTime());
  if (adjustmentDays !== 0) {
    adjustedDate.setDate(adjustedDate.getDate() + adjustmentDays);
  }

  let day = 1;
  let month = 1;
  let year = 1448;

  let usedIntl = false;

  try {
    const formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(adjustedDate);

    for (const part of parts) {
      if (part.type === 'day') day = parseInt(part.value, 10);
      else if (part.type === 'month') month = parseInt(part.value, 10);
      else if (part.type === 'year') year = parseInt(part.value, 10);
    }
    if (day > 0 && month > 0 && year > 1000) {
      usedIntl = true;
    }
  } catch (err) {
    // Intl fallback to algorithmic conversion
  }

  if (!usedIntl) {
    const algo = algorithmicGregorianToHijri(date, adjustmentDays);
    day = algo.day;
    month = algo.month;
    year = algo.year;
  }

  // Clamping to valid Hijri calendar bounds
  month = Math.min(12, Math.max(1, month));
  day = Math.min(30, Math.max(1, day));

  const monthInfo = HIJRI_MONTHS_INFO[month - 1] || HIJRI_MONTHS_INFO[0];
  const dayOfWeekIndex = adjustedDate.getDay();
  const dayName = ENGLISH_WEEKDAYS[dayOfWeekIndex] || 'Today';
  const dayNameArabic = ARABIC_WEEKDAYS[dayOfWeekIndex] || 'اليوم';

  const formatted = `${day} ${monthInfo.name} ${year} AH`;
  const formattedShort = `${day} ${monthInfo.nameShort} ${year}`;
  const formattedArabic = `${toArabicNumerals(day)} ${monthInfo.arabic} ${toArabicNumerals(year)} هـ`;

  return {
    day,
    month,
    year,
    monthName: monthInfo.name,
    monthNameShort: monthInfo.nameShort,
    monthNameArabic: monthInfo.arabic,
    dayName,
    dayNameArabic,
    formatted,
    formattedShort,
    formattedArabic,
    isSacred: monthInfo.sacred,
    isBlessed: Boolean(monthInfo.blessed),
    adjustmentDays,
    gregorianDate: adjustedDate,
  };
}

/**
 * Backward-compatible helper that returns a formatted string.
 */
export function getHijriDate(date: Date = new Date(), adjustmentDays = 0): string {
  const result = gregorianToHijri(date, adjustmentDays);
  return result.formatted;
}

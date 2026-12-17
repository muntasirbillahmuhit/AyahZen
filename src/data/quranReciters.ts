/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface QuranReciter {
  id: string;
  name: string;
  arabicName: string;
  folder: string;
  style: string;
}

const QURANIC_AUDIO_BASE_URL = 'https://download.quranicaudio.com/quran';

/**
 * Verified live reciter folders on download.quranicaudio.com/quran/{folder}/{001..114}.mp3
 */
export const QURAN_RECITERS: readonly QuranReciter[] = [
  {
    id: 'alafasy',
    name: 'Mishary Rashid Al Afasy',
    arabicName: 'مشاري راشد العفاسي',
    folder: 'mishaari_raashid_al_3afaasee',
    style: 'Murattal',
  },
  {
    id: 'shatri',
    name: 'Abu Bakr Al Shatri',
    arabicName: 'أبو بكر الشاطري',
    folder: 'abu_bakr_ash-shaatree',
    style: 'Murattal',
  },
  {
    id: 'qatami',
    name: 'Nasser Al Qatami',
    arabicName: 'ناصر القطامي',
    folder: 'nasser_bin_ali_alqatami',
    style: 'Murattal',
  },
  {
    id: 'yasser',
    name: 'Yasser Al Dosari',
    arabicName: 'ياسر الدوسري',
    folder: 'yasser_ad-dussary',
    style: 'Murattal',
  },
  {
    id: 'rifai',
    name: 'Hani Ar Rifai',
    arabicName: 'هاني الرفاعي',
    folder: 'rifai',
    style: 'Murattal',
  },
  {
    id: 'sudais',
    name: 'Abdur-Rahman as-Sudais',
    arabicName: 'عبدالرحمن السديس',
    folder: 'abdurrahmaan_as-sudays',
    style: 'Murattal',
  },
  {
    id: 'shuraym',
    name: "Sa'ud ash-Shuraym",
    arabicName: 'سعود الشريم',
    folder: 'sa3ood_al-shuraym',
    style: 'Murattal',
  },
  {
    id: 'maher',
    name: 'Maher al-Muaiqly',
    arabicName: 'ماهر المعيقلي',
    folder: 'maher_256',
    style: 'Murattal • High Quality',
  },
  {
    id: 'abdulbasit',
    name: 'AbdulBaset AbdulSamad',
    arabicName: 'عبد الباسط عبد الصمد',
    folder: 'abdul_basit_murattal',
    style: 'Murattal',
  },
  {
    id: 'husary',
    name: 'Mahmoud Khaleel Al-Husary',
    arabicName: 'محمود خليل الحصري',
    folder: 'mahmood_khaleel_al-husaree',
    style: 'Murattal',
  },
  {
    id: 'minshawi',
    name: 'Muhammad Siddiq al-Minshawi',
    arabicName: 'محمد صديق المنشاوي',
    folder: 'muhammad_siddeeq_al-minshaawee',
    style: 'Murattal',
  },
  {
    id: 'ghamdi',
    name: 'Saad al-Ghamdi',
    arabicName: 'سعد الغامدي',
    folder: 'sa3d_al-ghaamidi/complete',
    style: 'Murattal',
  },
  {
    id: 'ajmy',
    name: 'Ahmed ibn Ali al-Ajmy',
    arabicName: 'أحمد بن علي العجمي',
    folder: 'ahmed_ibn_3ali_al-3ajamy',
    style: 'Murattal',
  },
  {
    id: 'huthaify',
    name: 'Ali Abdur-Rahman al-Huthaify',
    arabicName: 'علي عبدالرحمن الحذيفي',
    folder: 'huthayfi',
    style: 'Murattal',
  },
];

export const SETTINGS_RECITER_IDS = [
  'alafasy',
  'shatri',
  'qatami',
  'yasser',
  'rifai',
] as const;

export const DEFAULT_RECITER_ID = QURAN_RECITERS[0].id;

export function getReciterById(reciterId?: string | null): QuranReciter {
  if (!reciterId) return QURAN_RECITERS[0];
  return QURAN_RECITERS.find((r) => r.id === reciterId) || QURAN_RECITERS[0];
}

export function formatSurahAudioNumber(surahNumber: number): string {
  const safeNum = Number.isFinite(surahNumber)
    ? Math.max(1, Math.min(114, Math.trunc(surahNumber)))
    : 1;
  return String(safeNum).padStart(3, '0');
}

export function getQuranicAudioUrl(reciterFolder: string, surahNumber: number): string {
  const cleanFolder = reciterFolder.replace(/^\/+|\/+$/g, '');
  const paddedSurah = formatSurahAudioNumber(surahNumber);
  return `${QURANIC_AUDIO_BASE_URL}/${cleanFolder}/${paddedSurah}.mp3`;
}

export function getSurahAudioKey(reciterId: string, surahNumber: number): string {
  return `${reciterId}:${formatSurahAudioNumber(surahNumber)}`;
}

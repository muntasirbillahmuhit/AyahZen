export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  juzStart: number;
}

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  ayahs: Ayah[];
  isPartial?: boolean;
}

export interface Ayah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil?: number;
  page?: number;
  ruku?: number;
  hizbQuarter?: number;
  sajda?: boolean | { id: number; recommended: boolean; obligatory: boolean };
  translation: string;
  transliteration?: string;
  tafsir?: string;
}

export interface LastReadProgress {
  surahNum: number;
  surahName: string;
  englishName: string;
  englishNameTranslation?: string;
  ayahNum: number;
  totalAyahs?: number;
  updatedAt?: number;
}

export interface QuranReadingPrefs {
  showTranslation: boolean;
  showTransliteration: boolean;
  layoutMode: 'cards' | 'compact';
}

export interface PrayerTimeData {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  imsak?: string;
  midnight?: string;
  date: string;
  hijriDate: string;
  timezone?: string;
}

export interface Hadith {
  id: string;
  collection: 'bukhari' | 'muslim' | 'riyadh' | 'abudawud' | 'tirmidhi' | 'nawawi40';
  collectionName: string;
  hadithNumber: string;
  chapter: string;
  arabic: string;
  bengali: string;
  explanation?: string;
  english?: string;
  grade: string;
  narrator: string;
  bookReference: string;
}

export interface Dua {
  id: string;
  title: string;
  category: 'Morning/Evening' | 'Protection' | 'Forgiveness' | 'Rizq' | 'Patience' | 'Daily' | 'Travel' | 'Food' | 'Distress' | 'Ramadan';
  arabic: string;
  transliteration: string;
  translation: string;
  reference: string;
  virtue?: string;
}

export interface IslamicEvent {
  date: string; // Hijri e.g., "1 Ramadan 1447"
  gregorianDate: string;
  title: string;
  description: string;
  type: 'holiday' | 'special' | 'historical';
}

export interface UserSettings {
  userName: string;
  location: string;
  latitude: number;
  longitude: number;
  locationAccessEnabled?: boolean;
  calculationMethod: string; // 'MWL' | 'ISNA' | 'Egypt' | 'Karachi' | 'UmmAlQura'
  madhab: 'shafi' | 'hanafi';
  language: 'en' | 'bn' | 'ar' | 'id' | 'ur' | 'tr';
  fontSize: number; // 16 to 34
}

export interface PrayerTrackerState {
  [dateStr: string]: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
  };
}

export type TabType =
  | 'home'
  | 'quran'
  | 'tools'
  | 'qibla'
  | 'hadith'
  | 'youtube'
  | 'tasbeeh'
  | 'calendar'
  | 'dua'
  | 'tracker'
  | 'names'
  | 'calculator'
  | 'settings';

export type HeaderDateMode = 'gregorian' | 'hijri';

export type YouTubeScholarId = 'ahmadullah' | 'azhari';

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  channelTitle: string;
}

export interface YouTubeChannelInfo {
  id: string;
  title: string;
  handle: string;
  customUrl: string;
  avatarUrl: string;
  bannerUrl?: string;
  description: string;
  verified: boolean;
  apiMode: 'official_rss_feed';
  statusMessage?: string;
}

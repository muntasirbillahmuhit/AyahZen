import { Surah, IslamicEvent } from '../types';
import { HIJRI_MONTHS_INFO } from '../utils/hijri';

export const SAMPLE_SURAHS: Surah[] = [
  {
    number: 1,
    name: "سُورَةُ ٱلْفَاتِحَةِ",
    englishName: "Al-Fatihah",
    englishNameTranslation: "The Opening",
    numberOfAyahs: 7,
    revelationType: "Meccan",
    isPartial: true,
    ayahs: [
      {
        number: 1,
        text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
        numberInSurah: 1,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "শুরু করছি আল্লাহর নামে যিনি পরম করুণাময়, অতি দয়ালু।",
        transliteration: "Bismillahi ar-rahmani ar-raheem",
        tafsir: "অনন্ত করুণাময় পরম দয়ালু আল্লাহর নামে (আরম্ভ করছি)। অর্থাৎ আল্লাহর নাম নিয়ে পড়ছি অথবা শুরু করছি কিংবা তেলাওয়াত আরম্ভ করছি। প্রত্যেক গুরুত্বপূর্ণ কাজ আরম্ভ করার পূর্বে 'বিসমিল্লাহ' পড়ার তাকীদ করা হয়েছে।"
      },
      {
        number: 2,
        text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
        numberInSurah: 2,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "যাবতীয় প্রশংসা আল্লাহ তাআলার যিনি সকল সৃষ্টি জগতের পালনকর্তা।",
        transliteration: "Alhamdu lillahi rabbi al-alameen",
        tafsir: "সমস্ত প্রশংসা সারা জাহানের প্রতিপালক আল্লাহর জন্য। প্রশংসার প্রকৃত অধিকারী একমাত্র মহান আল্লাহই; তিনিই সকল সৃষ্টিকুলের স্রষ্টা, মালিক ও লালন-পালনকারী।"
      },
      {
        number: 3,
        text: "الرَّحْمَٰنِ الرَّحِيمِ",
        numberInSurah: 3,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "যিনি নিতান্ত মেহেরবান ও দয়ালু।",
        transliteration: "Ar-rahmani ar-raheem",
        tafsir: "যিনি অনন্ত করুণাময়, পরম দয়ালু। আর-রাহমান ও আর-রাহীম উভয়ই আল্লাহর অসীম দয়া ও স্থায়ী অনুগ্রহের গুণবাচক নাম।"
      },
      {
        number: 4,
        text: "مَالِكِ يَوْمِ الدِّينِ",
        numberInSurah: 4,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "যিনি বিচার দিনের মালিক।",
        transliteration: "Maliki yawmi ad-deen",
        tafsir: "তিনি বিচার দিনের একচ্ছত্র মালিক। আখেরাতে আল্লাহ তাআলা প্রত্যেককে তার ভালো ও মন্দ কর্ম অনুযায়ী পরিপূর্ণ প্রতিদান দান করবেন।"
      },
      {
        number: 5,
        text: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
        numberInSurah: 5,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "আমরা একমাত্র তোমারই ইবাদত করি এবং শুধুমাত্র তোমারই সাহায্য প্রার্থনা করি।",
        transliteration: "Iyyaka na'budu wa iyyaka nasta'een",
        tafsir: "আমরা কেবল তোমারই ইবাদত করি এবং তোমারই কাছে সাহায্য চাই। পূর্ণ ভালোবাসা, বিনয় ও ভীতির সাথে একমাত্র আল্লাহরই দাসত্ব ও সাহায্য কামনা করা হয়।"
      },
      {
        number: 6,
        text: "اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ",
        numberInSurah: 6,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "আমাদেরকে সরল পথ দেখাও,",
        transliteration: "Ihdina al-sirata al-mustaqeem",
        tafsir: "আমাদেরকে সরল ও সঠিক পথের দিকে নির্দেশনা দাও, এ পথে চলার তাওফীক দান করো এবং গন্তব্যে পৌঁছিয়ে দাও।"
      },
      {
        number: 7,
        text: "صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ",
        numberInSurah: 7,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "সে সমস্ত লোকের পথ, যাদেরকে তুমি নেয়ামত দান করেছ। তাদের পথ নয়, যাদের প্রতি তোমার গজব নাযিল হয়েছে এবং যারা পথভ্রষ্ট হয়েছে।",
        transliteration: "Sirata allatheena an'amta 'alayhim ghayri al-maghdoobi 'alayhim wala al-dalleen",
        tafsir: "সেই সরল পথ হলো নবী, সিদ্দীক, শহীদ ও নেককার বান্দাদের পথ—যাঁদের ওপর তুমি অনুগ্রহ দান করেছ; অভিশপ্ত ও পথভ্রষ্টদের পথ নয়।"
      }
    ]
  },
  {
    number: 2,
    name: "سُورَةُ الْبَقَرَةِ",
    englishName: "Al-Baqarah",
    englishNameTranslation: "The Cow",
    numberOfAyahs: 286,
    revelationType: "Medinan",
    isPartial: true,
    ayahs: [
      {
        number: 8,
        text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ الم",
        numberInSurah: 1,
        juz: 1,
        manzil: 1,
        page: 2,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "আলিফ লাম মীম।",
        transliteration: "Alif-Lam-Meem",
        tafsir: "আলিফ লা-ম মী-ম। এগুলোকে 'হুরূফে মুকাত্তায়াত' বা বিচ্ছিন্ন বর্ণমালা বলা হয়, যার প্রকৃত অর্থ আল্লাহই সর্বাধিক জ্ঞাত।"
      },
      {
        number: 9,
        text: "ذَلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ هُدًى لِلْمُتَّقِينَ",
        numberInSurah: 2,
        juz: 1,
        manzil: 1,
        page: 2,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "এ সেই কিতাব যাতে কোনই সন্দেহ নেই। পথ প্রদর্শনকারী পরহেযগারদের জন্য,",
        transliteration: "Thalika alkitabu la rayba feehi hudan lilmuttaqeen",
        tafsir: "এ কিতাব (কুরআন) আল্লাহর পক্ষ থেকে অবতীর্ণ হওয়ার ব্যাপারে কোনো সন্দেহের অবকাশ নেই এবং এটি মুত্তাকী ও আল্লাহভীরুদের জন্য পথনির্দেশক।"
      },
      {
        number: 10,
        text: "الَّذِينَ يُؤْمِنُونَ بِالْغَيْبِ وَيُقِيمُونَ الصَّلَاةَ وَمِمَّا رَزَقْنَاهُمْ يُنْفِقُونَ",
        numberInSurah: 3,
        juz: 1,
        manzil: 1,
        page: 2,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false,
        translation: "যারা অদেখা বিষয়ের উপর বিশ্বাস স্থাপন করে এবং নামায প্রতিষ্ঠা করে। আর আমি তাদেরকে যে রুযী দান করেছি তা থেকে ব্যয় করে",
        transliteration: "Allatheena yuminoona bil-ghaybi wa yuqimoona al-salata wa mimma razaqnahum yunfiqoon",
        tafsir: "মুত্তাকীদের বৈশিষ্ট্য: তারা অদৃশ্য বিষয়ে ঈমান আনে, যথাযথভাবে সালাত প্রতিষ্ঠা করে এবং আল্লাহর দানকৃত রিযিক থেকে ব্যয় করে।"
      }
    ]
  },
  {
    number: 36,
    name: "سُورَةُ يس",
    englishName: "Ya-Sin",
    englishNameTranslation: "Ya-Sin",
    numberOfAyahs: 83,
    revelationType: "Meccan",
    isPartial: true,
    ayahs: [
      {
        number: 3706,
        text: "يس",
        numberInSurah: 1,
        juz: 22,
        manzil: 5,
        page: 440,
        ruku: 1,
        hizbQuarter: 176,
        sajda: false,
        translation: "ইয়া-সীন",
        transliteration: "Ya-Seen",
        tafsir: "ইয়া-সীন। এটিও 'হুরূফে মুকাত্তায়াত' বা বিচ্ছিন্ন অক্ষরমালা, যার প্রকৃত অর্থ আল্লাহ তাআলাই অবগত।"
      },
      {
        number: 3707,
        text: "وَالْقُرْآنِ الْحَكِيمِ",
        numberInSurah: 2,
        juz: 22,
        manzil: 5,
        page: 440,
        ruku: 1,
        hizbQuarter: 176,
        sajda: false,
        translation: "প্রজ্ঞাময় কোরআনের কসম।",
        transliteration: "Wal-qurani al-hakeem",
        tafsir: "জ্ঞানগর্ভ ও সুবিন্যস্ত কুরআনের শপথ—যা শব্দ ও অর্থের দিক থেকে প্রজ্ঞাময় ও সুদৃঢ়।"
      }
    ]
  },
  {
    number: 67,
    name: "سُورَةُ الْمُلْكِ",
    englishName: "Al-Mulk",
    englishNameTranslation: "The Sovereignty",
    numberOfAyahs: 30,
    revelationType: "Meccan",
    isPartial: true,
    ayahs: [
      {
        number: 5242,
        text: "تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
        numberInSurah: 1,
        juz: 29,
        manzil: 7,
        page: 562,
        ruku: 1,
        hizbQuarter: 225,
        sajda: false,
        translation: "পূণ্যময় তিনি, যাঁর হাতে রাজত্ব। তিনি সবকিছুর উপর সর্বশক্তিমান।",
        transliteration: "Tabaraka allathee biyadihi al-mulku wahuwa 'ala kulli shay-in qadeer",
        tafsir: "মহামহিমান্বিত তিনি, সর্বময় কর্তৃত্ব ও রাজত্ব যাঁর হাতে এবং তিনি সর্ববিষয়ে সর্বশক্তিমান।"
      }
    ]
  },
  {
    number: 112,
    name: "سُورَةُ الْإِخْلَاصِ",
    englishName: "Al-Ikhlas",
    englishNameTranslation: "The Sincerity",
    numberOfAyahs: 4,
    revelationType: "Meccan",
    isPartial: false,
    ayahs: [
      {
        number: 6222,
        text: "قُلْ هُوَ اللَّهُ أَحَدٌ",
        numberInSurah: 1,
        juz: 30,
        manzil: 7,
        page: 604,
        ruku: 1,
        hizbQuarter: 240,
        sajda: false,
        translation: "বলুন, তিনি আল্লাহ, এক,",
        transliteration: "Qul huwa Allahu ahad",
        tafsir: "বলুন, তিনিই আল্লাহ—একক ও অদ্বিতীয়; তাঁর কোনো অংশীদার বা সমকক্ষ নেই।"
      },
      {
        number: 6223,
        text: "اللَّهُ الصَّمَدُ",
        numberInSurah: 2,
        juz: 30,
        manzil: 7,
        page: 604,
        ruku: 1,
        hizbQuarter: 240,
        sajda: false,
        translation: "আল্লাহ অমুখাপেক্ষী,",
        transliteration: "Allahu al-samad",
        tafsir: "আল্লাহ অমুখাপেক্ষী—সমগ্র সৃষ্টি তাঁর মুখাপেক্ষী, আর তিনি কারো মুখাপেক্ষী নন।"
      },
      {
        number: 6224,
        text: "لَمْ يَلِدْ وَلَمْ يُولَدْ",
        numberInSurah: 3,
        juz: 30,
        manzil: 7,
        page: 604,
        ruku: 1,
        hizbQuarter: 240,
        sajda: false,
        translation: "তিনি কাউকে জন্ম দেননি এবং কেউ তাকে জন্ম দেয়নি",
        transliteration: "Lam yalid walam yulad",
        tafsir: "তাঁর কোনো সন্তান নেই এবং তিনিও কারো সন্তান নন; তাঁর থেকে কিছু উদ্ভূত নয়।"
      },
      {
        number: 6225,
        text: "وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
        numberInSurah: 4,
        juz: 30,
        manzil: 7,
        page: 604,
        ruku: 1,
        hizbQuarter: 240,
        sajda: false,
        translation: "এবং তার সমতুল্য কেউ নেই।",
        transliteration: "Walam yakun lahu kufuwan ahad",
        tafsir: "এবং তাঁর সমতুল্য বা সমকক্ষ কেউ নেই—না তাঁর সত্তায়, না তাঁর গুণাবলীতে ও কর্মাবলীতে।"
      }
    ]
  }
];

interface BaseIslamicEvent {
  hijriMonth: number;
  hijriDay: number;
  title: string;
  description: string;
  type: "holiday" | "special";
}

const BASE_ISLAMIC_EVENTS: BaseIslamicEvent[] = [
  { hijriMonth: 1, hijriDay: 1, title: "Islamic New Year", description: "Beginning of the Islamic calendar year and holy month of Muharram.", type: "special" },
  { hijriMonth: 1, hijriDay: 10, title: "Day of Ashura", description: "Day Allah saved Prophet Musa (A.S.) and the Children of Israel; day of voluntary fasting.", type: "holiday" },
  { hijriMonth: 3, hijriDay: 12, title: "Mawlid an-Nabi", description: "Commemoration of the birth of the beloved Messenger of Allah (ﷺ).", type: "special" },
  { hijriMonth: 7, hijriDay: 27, title: "Al-Isra' wal-Mi'raj", description: "The miraculous night journey and heavenly ascension of Prophet Muhammad (ﷺ).", type: "special" },
  { hijriMonth: 8, hijriDay: 15, title: "Nisf Sha'ban (Night of Forgiveness)", description: "The middle night of Sha'ban, marked by extra prayers and seeking forgiveness.", type: "special" },
  { hijriMonth: 9, hijriDay: 1, title: "First Day of Ramadan", description: "The blessed month of fasting, Quran revelation, and nightly Taraweeh begins.", type: "holiday" },
  { hijriMonth: 9, hijriDay: 27, title: "Laylat al-Qadr (Night of Decree)", description: "Better than a thousand months; night of immense divine mercy, angels, and destiny.", type: "special" },
  { hijriMonth: 10, hijriDay: 1, title: "Eid al-Fitr", description: "Celebration of breaking the fast following the completion of holy Ramadan.", type: "holiday" },
  { hijriMonth: 12, hijriDay: 9, title: "Day of Arafah", description: "The pinnacle of Hajj on Mount Arafat; fasting expiates two years of sins.", type: "special" },
  { hijriMonth: 12, hijriDay: 10, title: "Eid al-Adha", description: "Festival of Sacrifice commemorating Prophet Ibrahim's (A.S.) steadfast devotion.", type: "holiday" }
];

function calculateIslamicEvents(referenceDate: Date = new Date()): IslamicEvent[] {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });

    const getParts = (d: Date) => {
      const parts = formatter.formatToParts(d);
      let y = 1448, m = 1, day = 1;
      for (const p of parts) {
        if (p.type === 'year') y = parseInt(p.value, 10);
        if (p.type === 'month') m = parseInt(p.value, 10);
        if (p.type === 'day') day = parseInt(p.value, 10);
      }
      return { y, m, day };
    };

    const cur = getParts(referenceDate);
    const years = [cur.y, cur.y + 1];
    const hijriToGreg = new Map<string, Date>();

    const start = new Date(referenceDate.getTime() - 365 * 24 * 3600 * 1000);
    // Scan ~850 days around current date
    for (let i = 0; i < 850; i++) {
      const d = new Date(start.getTime() + i * 24 * 3600 * 1000);
      const h = getParts(d);
      const key = `${h.y}-${h.m}-${h.day}`;
      if (!hijriToGreg.has(key)) {
        hijriToGreg.set(key, d);
      }
    }

    const events: IslamicEvent[] = [];
    for (const y of years) {
      for (const be of BASE_ISLAMIC_EVENTS) {
        const key = `${y}-${be.hijriMonth}-${be.hijriDay}`;
        const gDate = hijriToGreg.get(key);
        if (gDate) {
          const gregStr = gDate.toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          });
          const monthName = HIJRI_MONTHS_INFO[be.hijriMonth - 1]?.name || 'Month';
          events.push({
            date: `${be.hijriDay} ${monthName} ${y}`,
            gregorianDate: gregStr,
            title: y === cur.y ? be.title : `${be.title} (${y})`,
            description: be.description,
            type: be.type
          });
        }
      }
    }
    if (events.length > 0) return events;
  } catch (err) {
    console.warn("Dynamic Hijri event computation fallback:", err);
  }

  // Static fallback if Intl calendar fails
  return [
    { date: "27 Rajab 1448", gregorianDate: "January 5, 2027", title: "Al-Isra' wal-Mi'raj", description: "The miraculous night journey and heavenly ascension of Prophet Muhammad (ﷺ).", type: "special" },
    { date: "15 Sha'ban 1448", gregorianDate: "January 23, 2027", title: "Nisf Sha'ban (Night of Forgiveness)", description: "The middle night of Sha'ban, marked by extra prayers and seeking forgiveness.", type: "special" },
    { date: "1 Ramadan 1448", gregorianDate: "February 8, 2027", title: "First Day of Ramadan", description: "The blessed month of fasting, Quran, and nightly Taraweeh prayers begins.", type: "holiday" },
    { date: "27 Ramadan 1448", gregorianDate: "March 6, 2027", title: "Laylat al-Qadr (Night of Decree)", description: "Better than a thousand months; night of immense divine mercy.", type: "special" },
    { date: "1 Shawwal 1448", gregorianDate: "March 9, 2027", title: "Eid al-Fitr", description: "Celebration of breaking the fast following the completion of Ramadan.", type: "holiday" },
    { date: "9 Dhu al-Hijjah 1448", gregorianDate: "May 15, 2027", title: "Day of Arafah", description: "The pinnacle of the Hajj pilgrimage on Mount Arafat.", type: "special" },
    { date: "10 Dhu al-Hijjah 1448", gregorianDate: "May 16, 2027", title: "Eid al-Adha", description: "The Festival of Sacrifice commemorating Prophet Ibrahim's (A.S.) devotion.", type: "holiday" }
  ];
}

let cachedEventsDateStr: string | null = null;
let cachedIslamicEvents: IslamicEvent[] | null = null;

export function getIslamicEvents(referenceDate: Date = new Date()): IslamicEvent[] {
  const dateStr = referenceDate.toDateString();
  if (cachedIslamicEvents && cachedEventsDateStr === dateStr) {
    return cachedIslamicEvents;
  }
  const computed = calculateIslamicEvents(referenceDate);
  cachedEventsDateStr = dateStr;
  cachedIslamicEvents = computed;
  return computed;
}

export const CITIES_LIST: Array<{ name: string; lat: number; lng: number; tz: string }> = [
  { name: "Mecca, Saudi Arabia", lat: 21.4225, lng: 39.8262, tz: "Asia/Riyadh" },
  { name: "Medina, Saudi Arabia", lat: 24.4539, lng: 39.6139, tz: "Asia/Riyadh" },
  { name: "Riyadh, Saudi Arabia", lat: 24.7136, lng: 46.6753, tz: "Asia/Riyadh" },
  { name: "Jerusalem, Palestine", lat: 31.7683, lng: 35.2137, tz: "Asia/Jerusalem" },
  { name: "Cairo, Egypt", lat: 30.0444, lng: 31.2357, tz: "Africa/Cairo" },
  { name: "Istanbul, Turkey", lat: 41.0082, lng: 28.9784, tz: "Europe/Istanbul" },
  { name: "Dubai, UAE", lat: 25.2048, lng: 55.2708, tz: "Asia/Dubai" },
  { name: "Abu Dhabi, UAE", lat: 24.4539, lng: 54.3773, tz: "Asia/Dubai" },
  { name: "Doha, Qatar", lat: 25.2854, lng: 51.5310, tz: "Asia/Qatar" },
  { name: "Kuwait City, Kuwait", lat: 29.3759, lng: 47.9774, tz: "Asia/Kuwait" },
  { name: "Amman, Jordan", lat: 31.9454, lng: 35.9284, tz: "Asia/Amman" },
  { name: "Muscat, Oman", lat: 23.5880, lng: 58.3829, tz: "Asia/Muscat" },
  { name: "Karachi, Pakistan", lat: 24.8607, lng: 67.0011, tz: "Asia/Karachi" },
  { name: "Lahore, Pakistan", lat: 31.5204, lng: 74.3587, tz: "Asia/Karachi" },
  { name: "Islamabad, Pakistan", lat: 33.6844, lng: 73.0479, tz: "Asia/Karachi" },
  { name: "Dhaka, Bangladesh", lat: 23.8103, lng: 90.4125, tz: "Asia/Dhaka" },
  { name: "Chittagong, Bangladesh", lat: 22.3569, lng: 91.7832, tz: "Asia/Dhaka" },
  { name: "Sylhet, Bangladesh", lat: 24.8949, lng: 91.8687, tz: "Asia/Dhaka" },
  { name: "Jakarta, Indonesia", lat: -6.2088, lng: 106.8456, tz: "Asia/Jakarta" },
  { name: "Kuala Lumpur, Malaysia", lat: 3.1390, lng: 101.6869, tz: "Asia/Kuala_Lumpur" },
  { name: "Singapore", lat: 1.3521, lng: 103.8198, tz: "Asia/Singapore" },
  { name: "London, United Kingdom", lat: 51.5074, lng: -0.1278, tz: "Europe/London" },
  { name: "Manchester, United Kingdom", lat: 53.4808, lng: -2.2426, tz: "Europe/London" },
  { name: "Birmingham, United Kingdom", lat: 52.4862, lng: -1.8904, tz: "Europe/London" },
  { name: "Paris, France", lat: 48.8566, lng: 2.3522, tz: "Europe/Paris" },
  { name: "Berlin, Germany", lat: 52.5200, lng: 13.4050, tz: "Europe/Berlin" },
  { name: "Toronto, Canada", lat: 43.6532, lng: -79.3832, tz: "America/Toronto" },
  { name: "New York, USA", lat: 40.7128, lng: -74.0060, tz: "America/New_York" },
  { name: "Chicago, USA", lat: 41.8781, lng: -87.6298, tz: "America/Chicago" },
  { name: "Houston, USA", lat: 29.7604, lng: -95.3698, tz: "America/Chicago" },
  { name: "Los Angeles, USA", lat: 34.0522, lng: -118.2437, tz: "America/Los_Angeles" },
  { name: "Sydney, Australia", lat: -33.8688, lng: 151.2093, tz: "Australia/Sydney" },
  { name: "Melbourne, Australia", lat: -37.8136, lng: 144.9631, tz: "Australia/Melbourne" },
  { name: "Casablanca, Morocco", lat: 33.5731, lng: -7.5898, tz: "Africa/Casablanca" },
  { name: "Tunis, Tunisia", lat: 36.8065, lng: 10.1815, tz: "Africa/Tunis" },
  { name: "Algiers, Algeria", lat: 36.7538, lng: 3.0588, tz: "Africa/Algiers" },
  { name: "Lagos, Nigeria", lat: 6.5244, lng: 3.3792, tz: "Africa/Lagos" },
  { name: "Nairobi, Kenya", lat: -1.2921, lng: 36.8219, tz: "Africa/Nairobi" },
  { name: "Johannesburg, South Africa", lat: -26.2041, lng: 28.0473, tz: "Africa/Johannesburg" },
  { name: "Mumbai, India", lat: 19.0760, lng: 72.8777, tz: "Asia/Kolkata" },
  { name: "New Delhi, India", lat: 28.6139, lng: 77.2090, tz: "Asia/Kolkata" },
  { name: "Hyderabad, India", lat: 17.3850, lng: 78.4867, tz: "Asia/Kolkata" },
  { name: "Tokyo, Japan", lat: 35.6762, lng: 139.6503, tz: "Asia/Tokyo" }
];

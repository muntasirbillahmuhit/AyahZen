/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Hadith } from '../types';
import { safeStorage } from '../utils/storage';

export const AUTHENTIC_HADITHS: Hadith[] = [
  {
    id: "bukhari-1",
    collection: "bukhari",
    collectionName: "Sahih al-Bukhari",
    hadithNumber: "1",
    chapter: "ওহীর সূচনা • নিয়্যাতের গুরুত্ব",
    arabic: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ فَهِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ",
    bengali: "‘আলক্বামাহ ইবনু ওয়াক্কাস আল-লায়সী (রহ.) হতে বর্ণিত। আমি ‘উমার ইবনুল খাত্তাব (রাঃ)-কে মিম্বারের উপর দাঁড়িয়ে বলতে শুনেছি: আমি আল্লাহর রাসূল সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম-কে বলতে শুনেছি: কাজ (এর প্রাপ্য হবে) নিয়্যাত অনুযায়ী। আর মানুষ তার নিয়্যাত অনুযায়ী প্রতিফল পাবে। তাই যার হিজরাত হবে ইহকাল লাভের অথবা কোন মহিলাকে বিবাহ করার উদ্দেশে- তবে তার হিজরাত সে উদ্দেশেই হবে, যে জন্যে সে হিজরাত করেছে।",
    explanation: "ইমাম বুখারী (রহ.) গ্রন্থের সূচনায় এ হাদীসটি এনেছেন এই শিক্ষা দিতে যে, যেকোনো সৎকাজ আল্লাহর সন্তুষ্টির নিয়্যাতে হলে তবেই তা কবুল হয়।",
    grade: "সহিহ (মুত্তাফাকুন আলাইহি)",
    narrator: "উমর ইবনুল খাত্তাব (রাঃ)",
    bookReference: "Sahih al-Bukhari 1 (Book 1, Hadith 1)"
  },
  {
    id: "bukhari-8",
    collection: "bukhari",
    collectionName: "Sahih al-Bukhari",
    hadithNumber: "8",
    chapter: "ঈমান অধ্যায় • ইসলামের পাঁচটি স্তম্ভ",
    arabic: "بُنِيَ الإِسْلاَمُ عَلَى خَمْسٍ شَهَادَةِ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَأَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، وَإِقَامِ الصَّلاَةِ، وَإِيتَاءِ الزَّكَاةِ، وَالحَجِّ، وَصَوْمِ رَمَضَانَ",
    bengali: "ইবন ‘উমার (রাঃ) হতে বর্ণিত। তিনি বলেন, আল্লাহর রাসূল সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম ইরশাদ করেন, ইসলামের স্তম্ভ হচ্ছে পাঁচটি। ১. আল্লাহ্ ব্যতীত প্রকৃত কোন উপাস্য নেই এবং নিশ্চয়ই মুহাম্মাদ সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম আল্লাহর রাসূল-এ কথার সাক্ষ্য প্রদান করা। ২. সালাত কায়িম করা। ৩. যাকাত আদায় করা। ৪. হাজ্জ সম্পাদন করা এবং ৫. রমাযানের সিয়ামব্রত পালন করা।",
    explanation: "এ পাঁচটি মৌলিক ইবাদতের ওপর ইসলামের মূল কাঠামো প্রতিষ্ঠিত, যা ঈমানের বাস্তব প্রকাশ ঘটায়।",
    grade: "সহিহ",
    narrator: "আবদুল্লাহ ইবন উমর (রাঃ)",
    bookReference: "Sahih al-Bukhari 8 (Book 2, Hadith 1)"
  },
  {
    id: "bukhari-13",
    collection: "bukhari",
    collectionName: "Sahih al-Bukhari",
    hadithNumber: "13",
    chapter: "ঈমান অধ্যায় • মুসলিম ভাইয়ের প্রতি ভালোবাসা",
    arabic: "لاَ يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ",
    bengali: "আনাস (রাযি.) হতে বর্ণিত। নবী সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেন: তোমাদের কেউ প্রকৃত মু‘মিন হতে পারবে না, যতক্ষণ না সে তার ভাইয়ের জন্য সেটাই পছন্দ করবে, যা তার নিজের জন্য পছন্দ করে।",
    explanation: "অপর মুসলিমের কল্যাণ কামনা করা এবং হিংসা-বিদ্বেষ পরিহার করা পরিপূর্ণ ঈমানের অন্যতম নিদর্শন।",
    grade: "সহিহ",
    narrator: "আনাস ইবনু মালিক (রাঃ)",
    bookReference: "Sahih al-Bukhari 13 (Book 2, Hadith 6)"
  },
  {
    id: "bukhari-5027",
    collection: "bukhari",
    collectionName: "Sahih al-Bukhari",
    hadithNumber: "5027",
    chapter: "কুরআনের ফজিলত • কুরআন শিক্ষা করা ও শেখানো",
    arabic: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
    bengali: "‘উসমান (রাঃ) সূত্রে নবী সাল্লাল্লাহু ‘আলাইহি ওয়াসাল্লাম হতে বর্ণিত। তিনি বলেন, তোমাদের মধ্যে ঐ ব্যক্তি সবচেয়ে উত্তম যে কুরআন শিখে এবং অন্যকে শিখায়।",
    explanation: "আল্লাহর কিতাব বিশুদ্ধভাবে অধ্যয়ন করা এবং অন্যদের মাঝে কুরআনের আলো ছড়িয়ে দেওয়া সর্বোত্তম আমল।",
    grade: "সহিহ",
    narrator: "উসমান ইবনু আফফান (রাঃ)",
    bookReference: "Sahih al-Bukhari 5027 (Book 66, Hadith 49)"
  },
  {
    id: "bukhari-12",
    collection: "bukhari",
    collectionName: "Sahih al-Bukhari",
    hadithNumber: "12",
    chapter: "ঈমান ও সদাচার • খাদ্য দান ও সালামের প্রসার",
    arabic: "تُطْعِمُ الطَّعَامَ، وَتَقْرَأُ السَّلاَمَ عَلَى مَنْ عَرَفْتَ وَمَنْ لَمْ تَعْرِفْ",
    bengali: "‘আবদুল্লাহ্ ইবনু ‘আমর (রাঃ) হতে বর্ণিত। জনৈক ব্যক্তি আল্লাহর রাসূল সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম-কে জিজ্ঞেস করল, ইসলামের কোন্ জিনিসটি উত্তম? তিনি বললেন, তুমি খাদ্য খাওয়াবে ও চেনা অচেনা সকলকে সালাম দিবে।",
    explanation: "অসহায়-মেহমানদের খাদ্য দান এবং পরিচিত-অপরিচিত সবার সাথে সালামের প্রসার সমাজে ভ্রাতৃত্ব ও শান্তি প্রতিষ্ঠা করে।",
    grade: "সহিহ",
    narrator: "আবদুল্লাহ ইবনু আমর (রাঃ)",
    bookReference: "Sahih al-Bukhari 12 (Book 2, Hadith 5)"
  },
  {
    id: "muslim-8",
    collection: "muslim",
    collectionName: "Sahih Muslim",
    hadithNumber: "8",
    chapter: "ঈমান অধ্যায় • হাদীসে জিবরীল ও ইহসান",
    arabic: "قَالَ: فَأَخْبِرْنِي عَنِ الإِحْسَانِ. قَالَ: أَنْ تَعْبُدَ اللَّهَ كَأَنَّكَ تَرَاهُ، فَإِنْ لَمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ",
    bengali: "তিনি (আগন্তুক) বললেন: “আমাকে ইহসান সম্পর্কে বলুন”। তিনি (রাসূল) বললেন: “তা হচ্ছে এই- তুমি এমনভাবে আল্লাহর ইবাদাত কর যেন তুমি আল্লাহকে দেখতে পাচ্ছ, আর তুমি যদি তাঁকে দেখতে নাও পাও তবে তিনি তোমাকে দেখছেন”।",
    explanation: "ইহসান হলো সর্বদা আল্লাহর পর্যবেক্ষণের অনুভূতি নিয়ে একনিষ্ঠভাবে ইবাদত ও সৎকর্ম সম্পাদন করা।",
    grade: "সহিহ",
    narrator: "উমর ইবনুল খাত্তাব (রাঃ)",
    bookReference: "Sahih Muslim 8 (Book 1, Hadith 1)"
  },
  {
    id: "muslim-223",
    collection: "muslim",
    collectionName: "Sahih Muslim",
    hadithNumber: "223",
    chapter: "পবিত্রতা অধ্যায় • পবিত্রতা ঈমানের অর্ধেক",
    arabic: "الطُّهُورُ شَطْرُ الإِيمَانِ، وَالْحَمْدُ لِلَّهِ تَمْلأُ الْمِيزَانَ، وَسُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ تَمْلآنِ مَا بَيْنَ السَّمَاوَاتِ وَالأَرْضِ، وَالصَّلاَةُ نُورٌ",
    bengali: "আবূ মালিক আল আশ'আরী (রাযিঃ) থেকে বর্ণিত। তিনি বলেন, রাসূলুল্লাহ সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেছেন: পবিত্রতা হল ঈমানের অর্ধেক অংশ। আলহামদু লিল্লাহ মিযানের পরিমাপকে পরিপূর্ণ করে দিবে এবং \"সুবহানাল্লাহ ওয়াল হামদুলিল্লাহ\" আসমান ও জমিনের মধ্যবর্তী স্থানকে পরিপূর্ণ করে দিবে। সালাত হচ্ছে একটি উজ্জ্বল জ্যোতি।",
    explanation: "শারীরিক ও আত্মিক পবিত্রতা এবং আল্লাহর তাসবীহ-তাহমীদ মুমিনের মর্যাদা ও আমলনামা ভারী করে।",
    grade: "সহিহ",
    narrator: "আবূ মালিক আল-আশআরী (রাযিঃ)",
    bookReference: "Sahih Muslim 223 (Book 2, Hadith 1)"
  },
  {
    id: "muslim-2699",
    collection: "muslim",
    collectionName: "Sahih Muslim",
    hadithNumber: "2699",
    chapter: "জ্ঞানার্জনের ফজিলত • জান্নাতের পথ সহজ হওয়া",
    arabic: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
    bengali: "আবু হুরাইরাহ (রাযিঃ) থেকে বর্ণিত। তিনি বলেন, রসূলুল্লাহ সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেছেন: যে লোক জ্ঞানার্জনের জন্য রাস্তায় বের হয়, আল্লাহ এর বিনিময়ে তার জন্য জান্নাতের পথ সহজ করে দেন।",
    explanation: "দ্বীনি ইলম অন্বেষণ ও আল্লাহর সন্তুষ্টির উদ্দেশ্যে জ্ঞানার্জন জান্নাত লাভের অন্যতম সহজ মাধ্যম।",
    grade: "সহিহ",
    narrator: "আবূ হুরাইরাহ (রাযিঃ)",
    bookReference: "Sahih Muslim 2699 (Book 48, Hadith 48)"
  },
  {
    id: "muslim-2564",
    collection: "muslim",
    collectionName: "Sahih Muslim",
    hadithNumber: "2564",
    chapter: "অন্তরের বিশুদ্ধতা • আল্লাহর দৃষ্টি অন্তর ও আমলের প্রতি",
    arabic: "إِنَّ اللَّهَ لاَ يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ، وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ",
    bengali: "আবু হুরাইরাহ (রাযিঃ) থেকে বর্ণিত। তিনি বলেন, রসূলুল্লাহ সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেছেন: নিশ্চয়ই আল্লাহ তোমাদের বাহ্যিক চাল-চলন ও বিত্ত-বৈভবের প্রতি দৃষ্টিপাত করেন না; বরং তিনি দৃষ্টি দিয়ে থাকেন তোমাদের অন্তর ও আমলের প্রতি।",
    explanation: "মানুষের মর্যাদা বাহ্যিক সৌন্দর্য বা সম্পদে নয়, বরং অন্তরের ইখলাস (আন্তরিকতা) ও নেক আমলের ওপর নির্ভরশীল।",
    grade: "সহিহ",
    narrator: "আবূ হুরাইরাহ (রাযিঃ)",
    bookReference: "Sahih Muslim 2564 (Book 45, Hadith 42)"
  },
  {
    id: "riyadh-27",
    collection: "riyadh",
    collectionName: "Riyad as-Salihin",
    hadithNumber: "27",
    chapter: "ধৈর্য (সবর) ও কৃতজ্ঞতা • মুমিনের অবস্থা",
    arabic: "عَجَبًا لِأَمْرِ الْمُؤْمِنِ، إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ، وَلَيْسَ ذَاكَ لِأَحَدٍ إِلَّا لِلْمُؤْمِنِ",
    bengali: "সুহায়ব (রাযিঃ) থেকে বর্ণিত। রসূলুল্লাহ সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেন: মুমিনের অবস্থা বিস্ময়কর। সকল কাজই তার জন্য কল্যাণকর। মু‘মিন ছাড়া অন্য কেউ এ বৈশিষ্ট্য লাভ করতে পারে না। তারা সুখ-শান্তি লাভ করলে শুকর-গুজার করে আর অস্বচ্ছলতা বা দুঃখ-মুসীবাতে আক্রান্ত হলে সবর করে, প্রত্যেকটাই তার জন্য কল্যাণকর।",
    explanation: "শুকরিয়া ও সবর—এই দুই গুণ মুমিনের জীবনের প্রতিটি পরিস্থিতিকে কল্যাণ ও সওয়াবের উৎসে পরিণত করে।",
    grade: "সহিহ (মুসলিম ২৯৯৯)",
    narrator: "সুহায়ব ইবনু সিনান (রাযিঃ)",
    bookReference: "Riyad as-Salihin 27 (Sahih Muslim 2999)"
  },
  {
    id: "riyadh-37",
    collection: "riyadh",
    collectionName: "Riyad as-Salihin",
    hadithNumber: "37",
    chapter: "ধৈর্য (সবর) • বিপদ-আপদে গুনাহ মাফ",
    arabic: "مَا يُصِيبُ الْمُسْلِمَ مِنْ نَصَبٍ وَلاَ وَصَبٍ وَلاَ هَمٍّ وَلاَ حَزَنٍ وَلاَ أَذًى وَلاَ غَمٍّ، حَتَّى الشَّوْكَةِ يُشَاكُهَا، إِلاَّ كَفَّرَ اللَّهُ بِهَا مِنْ خَطَايَاهُ",
    bengali: "আবূ সা‘ঈদ খুদরী ও আবূ হুরাইরাহ (রাঃ) হতে বর্ণিত যে, নবী সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেছেন: মুসলিম ব্যক্তির উপর যে কষ্ট ক্লেশ, রোগ-ব্যাধি, উদ্বেগ-উৎকণ্ঠা, দুশ্চিন্তা, কষ্ট ও পেরেশানী আসে, এমনকি যে কাঁটা তার দেহে ফুটে, এ সবের মাধ্যমে আল্লাহ তার গুনাহসমূহ ক্ষমা করে দেন।",
    explanation: "জীবনের ক্ষুদ্রতম কষ্টেও মুমিন যদি ধৈর্য ধরে, আল্লাহ তাআলা তার বিনিময়ে গুনাহ মোচন করে দেন।",
    grade: "সহিহ (বুখারী ৫৬৪১)",
    narrator: "আবূ সাঈদ আল-খুদরী ও আবূ হুরাইরাহ (রাঃ)",
    bookReference: "Riyad as-Salihin 37 (Sahih al-Bukhari 5641)"
  },
  {
    id: "nawawi-18",
    collection: "nawawi40",
    collectionName: "An-Nawawi's 40 Hadith",
    hadithNumber: "18",
    chapter: "তাকওয়া ও উত্তম চরিত্র",
    arabic: "اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ",
    bengali: "আবূ যার জুনদুব ইবন জুনাদাহ্ এবং আবূ আব্দুর রহমান মু'আয ইবন জাবাল (রাঃ) বলেন, রাসূলুল্লাহ্ (সাল্লাল্লাহু ‘আলাইহি ওয়া সাল্লাম) বলেছেন: তুমি যেখানে যে অবস্থায় থাক না কেন আল্লাহকে ভয় কর এবং প্রত্যেক মন্দ কাজের পর ভাল কাজ কর, যা তাকে মুছে দেবে; আর মানুষের সঙ্গে ভাল ব্যবহার কর।",
    explanation: "আল্লাহভীতি, গুনাহর পর সৎকাজ ও তাওবা এবং মানুষের প্রতি উত্তম আচরণ—এই তিনটি গুণ সফল জীবনের মূল চাবিকাঠি।",
    grade: "হাসান সহিহ (তিরমিযী ১৯৮৭)",
    narrator: "আবূ যার ও মুআয ইবন জাবাল (রাঃ)",
    bookReference: "40 Hadith Nawawi 18 (Jami` at-Tirmidhi 1987)"
  },
  {
    id: "nawawi-15",
    collection: "nawawi40",
    collectionName: "An-Nawawi's 40 Hadith",
    hadithNumber: "15",
    chapter: "উত্তম কথা বলা ও প্রতিবেশী-অতিথির সম্মান",
    arabic: "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ، وَمَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيُكْرِمْ جَارَهُ",
    bengali: "আবু হুরায়রা (রাঃ) থেকে বর্ণিত। রাসূলুল্লাহ্ (সাল্লাল্লাহু ‘আলাইহি ওয়া সাল্লাম) বলেছেন: \"যে ব্যক্তি আল্লাহকে ও আখেরাতে ঈমান রাখে, তার উচিত হয় উত্তম কথা বলা অথবা চুপ থাকা। আর যে ব্যক্তি আল্লাহকে ও আখেরাতে ঈমান রাখে, তার উচিত আপন প্রতিবেশীর প্রতি সদয় হওয়া। আর যে ব্যক্তি আল্লাহকে ও আখেরাতের উপর ঈমান রাখে, তার উচিত আপন অতিথির সম্মান করা।\"",
    explanation: "জিহ্বার সংযম, প্রতিবেশীর সাথে সদাচরণ ও অতিথিসেবা প্রকৃত ঈমানদারের চরিত্রের অবিচ্ছেদ্য অংশ।",
    grade: "সহিহ (বুখারী ৬০১৮, মুসলিম ৪৭)",
    narrator: "আবূ হুরাইরাহ (রাঃ)",
    bookReference: "40 Hadith Nawawi 15 (Sahih al-Bukhari 6018, Muslim 47)"
  },
  {
    id: "abudawud-4941",
    collection: "abudawud",
    collectionName: "Sunan Abu Dawud",
    hadithNumber: "4941",
    chapter: "সদাচার • সৃষ্টির প্রতি দয়া প্রদর্শন",
    arabic: "الرَّاحِمُونَ يَرْحَمُهُمُ الرَّحْمَنُ، ارْحَمُوا مَنْ فِي الأَرْضِ يَرْحَمْكُمْ مَنْ فِي السَّمَاءِ",
    bengali: "আব্দুল্লাহ ইবনু আমর (রাঃ) সূত্রে বর্ণিত। নবী সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বলেন: দয়াশীলদের উপর করুণাময় আল্লাহ দয়া করেন। তোমরা দুনিয়াবাসীকে দয়া করো, তাহলে যিনি আসমানে আছেন তিনি তোমাদেরকে দয়া করবেন।",
    explanation: "পৃথিবীর সকল সৃষ্টির প্রতি দয়া ও সহানুভূতি দেখালে মহান আল্লাহর বিশেষ রহমত লাভ করা যায়।",
    grade: "সহিহ (আলবানী)",
    narrator: "আবদুল্লাহ ইবনু আমর (রাঃ)",
    bookReference: "Sunan Abi Dawud 4941 (Book 43, Hadith 169)"
  },
  {
    id: "tirmidhi-2516",
    collection: "tirmidhi",
    collectionName: "Jami' at-Tirmidhi",
    hadithNumber: "2516",
    chapter: "কিয়ামতের বর্ণনা • আল্লাহর ওপর পূর্ণ তাওয়াক্কুল",
    arabic: "احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ، إِذَا سَأَلْتَ فَاسْأَلِ اللَّهَ، وَإِذَا اسْتَعَنْتَ فَاسْتَعِنْ بِاللَّهِ",
    bengali: "ইবনু আব্বাস (রাঃ) হতে বর্ণিত, তিনি বলেন, কোন এক সময় আমি রাসূলুল্লাহ সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম-এর পিছনে ছিলাম। তিনি বললেন: হে তরুণ! আমি তোমাকে কয়েকটি কথা শিখিয়ে দিচ্ছি- তুমি আল্লাহ্ তা'আলার (বিধি-নিষেধের) রক্ষা করবে, আল্লাহ তা'আলা তোমাকে রক্ষা করবেন। তুমি আল্লাহ্ তা'আলার সন্তুষ্টির প্রতি লক্ষ্য রাখবে, আল্লাহ তা'আলাকে তুমি কাছে পাবে। তোমার কোন কিছু চাওয়ার প্রয়োজন হলে আল্লাহ তা'আলার নিকট চাও, আর সাহায্য প্রার্থনা করতে হলে আল্লাহ্ তা'আলার নিকটেই কর।",
    explanation: "মুমিন বিপদ-আপদ ও প্রয়োজনে একমাত্র আল্লাহর কাছেই সাহায্য চায় এবং তাঁর বিধান রক্ষার মাধ্যমে তাঁর হেফাজতে থাকে।",
    grade: "হাসান সহিহ (তিরমিযী)",
    narrator: "আবদুল্লাহ ইবনু আব্বাস (রাঃ)",
    bookReference: "Jami` at-Tirmidhi 2516 (Book 37, Hadith 102)"
  }
];

interface OnlineHadithSource {
  bengali: string;
  arabic: string;
  chapterBn: string;
  collectionName: string;
  defaultGradeBn: string;
}

export const ONLINE_HADITH_ENDPOINTS: Record<string, OnlineHadithSource> = {
  bukhari: {
    bengali: 'ben-bukhari/sections/2.json',
    arabic: 'ara-bukhari/sections/2.json',
    chapterBn: 'সহিহ বুখারী • ঈমান অধ্যায়',
    collectionName: 'Sahih al-Bukhari',
    defaultGradeBn: 'সহিহ'
  },
  muslim: {
    bengali: 'ben-muslim/sections/1.json',
    arabic: 'ara-muslim/sections/1.json',
    chapterBn: 'সহিহ মুসলিম • কিতাবুল ঈমান',
    collectionName: 'Sahih Muslim',
    defaultGradeBn: 'সহিহ'
  },
  nawawi40: {
    bengali: 'ben-nawawi/sections/1.json',
    arabic: 'ara-nawawi/sections/1.json',
    chapterBn: 'ইমাম নববীর ৪০ হাদীস',
    collectionName: "An-Nawawi's 40 Hadith",
    defaultGradeBn: 'নির্বাচিত হাদীস'
  },
  abudawud: {
    bengali: 'ben-abudawud/sections/1.json',
    arabic: 'ara-abudawud/sections/1.json',
    chapterBn: 'সুনান আবু দাউদ • পবিত্রতা অধ্যায়',
    collectionName: 'Sunan Abu Dawud',
    defaultGradeBn: 'সুনান আবূ দাউদ'
  },
  tirmidhi: {
    bengali: 'ben-tirmidhi/sections/1.json',
    arabic: 'ara-tirmidhi/sections/1.json',
    chapterBn: 'জামে আত-তিরমিযী • পবিত্রতা অধ্যায়',
    collectionName: "Jami' at-Tirmidhi",
    defaultGradeBn: 'জামে তিরমিযী'
  }
};

const inFlightHadiths = new Map<string, Promise<Hadith[]>>();

interface RawHadithGrade {
  grade?: unknown;
}

interface RawHadithReference {
  book?: number | string | null;
  hadith?: number | string | null;
}

interface RawHadithItem {
  hadithnumber?: number | string;
  text?: unknown;
  grades?: unknown;
  reference?: RawHadithReference | null;
}

function cleanHadithText(raw: unknown): string {
  return String(raw ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatGradesBn(grades: unknown, fallbackGrade: string): string {
  if (!Array.isArray(grades) || grades.length === 0) return fallbackGrade;
  const firstGrade = (grades as RawHadithGrade[]).find(
    (g) => typeof g?.grade === 'string' && g.grade.trim().length > 0
  );
  if (!firstGrade || typeof firstGrade.grade !== 'string') return fallbackGrade;
  const gLower = firstGrade.grade.toLowerCase();
  if (gLower.includes('sahih')) return 'সহিহ';
  if (gLower.includes('hasan')) return 'হাসান';
  if (gLower.includes('daif') || gLower.includes('weak')) return 'যঈফ';
  return firstGrade.grade;
}

export async function fetchOnlineHadiths(collection: string, limit = 12): Promise<Hadith[]> {
  const source = ONLINE_HADITH_ENDPOINTS[collection];
  if (!source) return [];

  const cacheKey = `ayahpulse_hadiths_bn_${collection}`;
  const rawCached = safeStorage.getJSON<unknown>(cacheKey, null);
  if (Array.isArray(rawCached) && rawCached.length > 0) {
    const validCached = rawCached.filter(
      (h): h is Hadith =>
        Boolean(h) &&
        typeof h === 'object' &&
        typeof (h as Hadith).id === 'string' &&
        typeof (h as Hadith).bengali === 'string'
    );
    if (validCached.length > 0) return validCached;
  }

  const existing = inFlightHadiths.get(collection);
  if (existing) return existing;

  const promise = (async (): Promise<Hadith[]> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 9000) : null;

    try {
      const [bnRes, arRes] = await Promise.allSettled([
        fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${source.bengali}`, {
          signal: controller?.signal
        }),
        fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${source.arabic}`, {
          signal: controller?.signal
        })
      ]);

      if (bnRes.status !== 'fulfilled' || !bnRes.value.ok) {
        const status = bnRes.status === 'fulfilled' ? bnRes.value.status : 'network';
        throw new Error(`Hadith API error: ${status}`);
      }

      const bnJson = (await bnRes.value.json()) as { hadiths?: RawHadithItem[] };
      const arabicByNum = new Map<string, string>();
      if (arRes.status === 'fulfilled' && arRes.value.ok) {
        try {
          const arJson = (await arRes.value.json()) as { hadiths?: RawHadithItem[] };
          if (Array.isArray(arJson?.hadiths)) {
            for (const item of arJson.hadiths) {
              const numKey = String(item?.hadithnumber ?? '').trim();
              const arText = cleanHadithText(item?.text);
              if (numKey && arText) {
                arabicByNum.set(numKey, arText);
              }
            }
          }
        } catch (err) {
          console.debug('Skipped optional Arabic Hadith mapping:', err);
        }
      }

      if (Array.isArray(bnJson?.hadiths)) {
        const fetched: Hadith[] = bnJson.hadiths
          .filter(
            (h): h is RawHadithItem & { text: string } =>
              typeof h?.text === 'string' && h.text.trim().length > 20
          )
          .slice(0, limit)
          .map((h, idx) => {
            const numStr = String(h.hadithnumber ?? idx + 1);
            const matchedArabic = arabicByNum.get(numStr) || '';
            const bookRef =
              h?.reference?.book != null && h?.reference?.hadith != null
                ? `${source.collectionName} ${numStr} (Book ${h.reference.book}, Hadith ${h.reference.hadith})`
                : `${source.collectionName} #${numStr}`;

            return {
              id: `${collection}-online-${numStr}`,
              collection: collection as Hadith['collection'],
              collectionName: source.collectionName,
              hadithNumber: numStr,
              chapter: source.chapterBn,
              arabic: matchedArabic,
              bengali: cleanHadithText(h.text),
              grade: formatGradesBn(h.grades, source.defaultGradeBn),
              narrator: '',
              bookReference: bookRef
            };
          });

        if (fetched.length > 0) {
          safeStorage.setJSON(cacheKey, fetched);
        }
        return fetched;
      }
      return [];
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      inFlightHadiths.delete(collection);
    }
  })();

  inFlightHadiths.set(collection, promise);
  return promise;
}

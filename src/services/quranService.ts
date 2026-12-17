/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Surah, SurahMeta, Ayah } from '../types';
import { safeStorage } from '../utils/storage';

// All 114 Surahs authentic canonical catalog with metadata
export const ALL_SURAHS_META: SurahMeta[] = [
  { number: 1, name: "سُورَةُ ٱلْفَاتِحَةِ", englishName: "Al-Fatihah", englishNameTranslation: "The Opening", numberOfAyahs: 7, revelationType: "Meccan", juzStart: 1 },
  { number: 2, name: "سُورَةُ البَقَرَةِ", englishName: "Al-Baqarah", englishNameTranslation: "The Cow", numberOfAyahs: 286, revelationType: "Medinan", juzStart: 1 },
  { number: 3, name: "سُورَةُ آلِ عِمْرَانَ", englishName: "Ali 'Imran", englishNameTranslation: "Family of Imran", numberOfAyahs: 200, revelationType: "Medinan", juzStart: 3 },
  { number: 4, name: "سُورَةُ النِّسَاءِ", englishName: "An-Nisa", englishNameTranslation: "The Women", numberOfAyahs: 176, revelationType: "Medinan", juzStart: 4 },
  { number: 5, name: "سُورَةُ المَائِدَةِ", englishName: "Al-Ma'idah", englishNameTranslation: "The Table Spread", numberOfAyahs: 120, revelationType: "Medinan", juzStart: 6 },
  { number: 6, name: "سُورَةُ الأَنْعَامِ", englishName: "Al-An'am", englishNameTranslation: "The Cattle", numberOfAyahs: 165, revelationType: "Meccan", juzStart: 7 },
  { number: 7, name: "سُورَةُ الأَعْرَافِ", englishName: "Al-A'raf", englishNameTranslation: "The Heights", numberOfAyahs: 206, revelationType: "Meccan", juzStart: 8 },
  { number: 8, name: "سُورَةُ الأَنْفَالِ", englishName: "Al-Anfal", englishNameTranslation: "The Spoils of War", numberOfAyahs: 75, revelationType: "Medinan", juzStart: 9 },
  { number: 9, name: "سُورَةُ التَّوْبَةِ", englishName: "At-Tawbah", englishNameTranslation: "The Repentance", numberOfAyahs: 129, revelationType: "Medinan", juzStart: 10 },
  { number: 10, name: "سُورَةُ يُونُسَ", englishName: "Yunus", englishNameTranslation: "Jonah", numberOfAyahs: 109, revelationType: "Meccan", juzStart: 11 },
  { number: 11, name: "سُورَةُ هُودٍ", englishName: "Hud", englishNameTranslation: "Hud", numberOfAyahs: 123, revelationType: "Meccan", juzStart: 11 },
  { number: 12, name: "سُورَةُ يُوسُفَ", englishName: "Yusuf", englishNameTranslation: "Joseph", numberOfAyahs: 111, revelationType: "Meccan", juzStart: 12 },
  { number: 13, name: "سُورَةُ الرَّعْدِ", englishName: "Ar-Ra'd", englishNameTranslation: "The Thunder", numberOfAyahs: 43, revelationType: "Medinan", juzStart: 13 },
  { number: 14, name: "سُورَةُ إِبْرَاهِيمَ", englishName: "Ibrahim", englishNameTranslation: "Abraham", numberOfAyahs: 52, revelationType: "Meccan", juzStart: 13 },
  { number: 15, name: "سُورَةُ الحِجْرِ", englishName: "Al-Hijr", englishNameTranslation: "The Rocky Tract", numberOfAyahs: 99, revelationType: "Meccan", juzStart: 14 },
  { number: 16, name: "سُورَةُ النَّحْلِ", englishName: "An-Nahl", englishNameTranslation: "The Bee", numberOfAyahs: 128, revelationType: "Meccan", juzStart: 14 },
  { number: 17, name: "سُورَةُ الإِسْرَاءِ", englishName: "Al-Isra", englishNameTranslation: "The Night Journey", numberOfAyahs: 111, revelationType: "Meccan", juzStart: 15 },
  { number: 18, name: "سُورَةُ الكَهْفِ", englishName: "Al-Kahf", englishNameTranslation: "The Cave", numberOfAyahs: 110, revelationType: "Meccan", juzStart: 15 },
  { number: 19, name: "سُورَةُ مَرْيَمَ", englishName: "Maryam", englishNameTranslation: "Mary", numberOfAyahs: 98, revelationType: "Meccan", juzStart: 16 },
  { number: 20, name: "سُورَةُ طٰهٰ", englishName: "Taha", englishNameTranslation: "Ta-Ha", numberOfAyahs: 135, revelationType: "Meccan", juzStart: 16 },
  { number: 21, name: "سُورَةُ الأَنْبِيَاءِ", englishName: "Al-Anbiya", englishNameTranslation: "The Prophets", numberOfAyahs: 112, revelationType: "Meccan", juzStart: 17 },
  { number: 22, name: "سُورَةُ الحَجِّ", englishName: "Al-Hajj", englishNameTranslation: "The Pilgrimage", numberOfAyahs: 78, revelationType: "Medinan", juzStart: 17 },
  { number: 23, name: "سُورَةُ المُؤْمِنُونَ", englishName: "Al-Mu'minun", englishNameTranslation: "The Believers", numberOfAyahs: 118, revelationType: "Meccan", juzStart: 18 },
  { number: 24, name: "سُورَةُ النُّورِ", englishName: "An-Nur", englishNameTranslation: "The Light", numberOfAyahs: 64, revelationType: "Medinan", juzStart: 18 },
  { number: 25, name: "سُورَةُ الفُرْقَانِ", englishName: "Al-Furqan", englishNameTranslation: "The Criterion", numberOfAyahs: 77, revelationType: "Meccan", juzStart: 18 },
  { number: 26, name: "سُورَةُ الشُّعَرَاءِ", englishName: "Ash-Shu'ara", englishNameTranslation: "The Poets", numberOfAyahs: 227, revelationType: "Meccan", juzStart: 19 },
  { number: 27, name: "سُورَةُ النَّمْلِ", englishName: "An-Naml", englishNameTranslation: "The Ant", numberOfAyahs: 93, revelationType: "Meccan", juzStart: 19 },
  { number: 28, name: "سُورَةُ القَصَصِ", englishName: "Al-Qasas", englishNameTranslation: "The Stories", numberOfAyahs: 88, revelationType: "Meccan", juzStart: 20 },
  { number: 29, name: "سُورَةُ العَنْكَبُوتِ", englishName: "Al-'Ankabut", englishNameTranslation: "The Spider", numberOfAyahs: 69, revelationType: "Meccan", juzStart: 20 },
  { number: 30, name: "سُورَةُ الرُّومِ", englishName: "Ar-Rum", englishNameTranslation: "The Romans", numberOfAyahs: 60, revelationType: "Meccan", juzStart: 21 },
  { number: 31, name: "سُورَةُ لُقْمَانَ", englishName: "Luqman", englishNameTranslation: "Luqman", numberOfAyahs: 34, revelationType: "Meccan", juzStart: 21 },
  { number: 32, name: "سُورَةُ السَّجْدَةِ", englishName: "As-Sajdah", englishNameTranslation: "The Prostration", numberOfAyahs: 30, revelationType: "Meccan", juzStart: 21 },
  { number: 33, name: "سُورَةُ الأَحْزَابِ", englishName: "Al-Ahzab", englishNameTranslation: "The Combined Forces", numberOfAyahs: 73, revelationType: "Medinan", juzStart: 21 },
  { number: 34, name: "سُورَةُ سَبَإٍ", englishName: "Saba", englishNameTranslation: "Sheba", numberOfAyahs: 54, revelationType: "Meccan", juzStart: 22 },
  { number: 35, name: "سُورَةُ فَاطِرٍ", englishName: "Fatir", englishNameTranslation: "Originator", numberOfAyahs: 45, revelationType: "Meccan", juzStart: 22 },
  { number: 36, name: "سُورَةُ يٰسٓ", englishName: "Ya-Sin", englishNameTranslation: "Ya-Sin", numberOfAyahs: 83, revelationType: "Meccan", juzStart: 22 },
  { number: 37, name: "سُورَةُ الصَّافَّاتِ", englishName: "As-Saffat", englishNameTranslation: "Those who set the Ranks", numberOfAyahs: 182, revelationType: "Meccan", juzStart: 23 },
  { number: 38, name: "سُورَةُ صٓ", englishName: "Sad", englishNameTranslation: "The Letter Sad", numberOfAyahs: 88, revelationType: "Meccan", juzStart: 23 },
  { number: 39, name: "سُورَةُ الزُّمَرِ", englishName: "Az-Zumar", englishNameTranslation: "The Troops", numberOfAyahs: 75, revelationType: "Meccan", juzStart: 23 },
  { number: 40, name: "سُورَةُ غَافِرٍ", englishName: "Ghafir", englishNameTranslation: "The Forgiver", numberOfAyahs: 85, revelationType: "Meccan", juzStart: 24 },
  { number: 41, name: "سُورَةُ فُصِّلَتْ", englishName: "Fussilat", englishNameTranslation: "Explained in Detail", numberOfAyahs: 54, revelationType: "Meccan", juzStart: 24 },
  { number: 42, name: "سُورَةُ الشُّورَىٰ", englishName: "Ash-Shura", englishNameTranslation: "The Consultation", numberOfAyahs: 53, revelationType: "Meccan", juzStart: 25 },
  { number: 43, name: "سُورَةُ الزُّخْرُفِ", englishName: "Az-Zukhruf", englishNameTranslation: "The Ornaments of Gold", numberOfAyahs: 89, revelationType: "Meccan", juzStart: 25 },
  { number: 44, name: "سُورَةُ الدُّخَانِ", englishName: "Ad-Dukhan", englishNameTranslation: "The Smoke", numberOfAyahs: 59, revelationType: "Meccan", juzStart: 25 },
  { number: 45, name: "سُورَةُ الجَاثِيَةِ", englishName: "Al-Jathiyah", englishNameTranslation: "The Crouching", numberOfAyahs: 37, revelationType: "Meccan", juzStart: 25 },
  { number: 46, name: "سُورَةُ الأَحْقَافِ", englishName: "Al-Ahqaf", englishNameTranslation: "The Wind-Curved Sandhills", numberOfAyahs: 35, revelationType: "Meccan", juzStart: 26 },
  { number: 47, name: "سُورَةُ مُحَمَّدٍ", englishName: "Muhammad", englishNameTranslation: "Muhammad", numberOfAyahs: 38, revelationType: "Medinan", juzStart: 26 },
  { number: 48, name: "سُورَةُ الفَتْحِ", englishName: "Al-Fath", englishNameTranslation: "The Victory", numberOfAyahs: 29, revelationType: "Medinan", juzStart: 26 },
  { number: 49, name: "سُورَةُ الحُجُرَاتِ", englishName: "Al-Hujurat", englishNameTranslation: "The Rooms", numberOfAyahs: 18, revelationType: "Medinan", juzStart: 26 },
  { number: 50, name: "سُورَةُ قٓ", englishName: "Qaf", englishNameTranslation: "The Letter Qaf", numberOfAyahs: 45, revelationType: "Meccan", juzStart: 26 },
  { number: 51, name: "سُورَةُ الذَّارِيَاتِ", englishName: "Adh-Dhariyat", englishNameTranslation: "The Winnowing Winds", numberOfAyahs: 60, revelationType: "Meccan", juzStart: 26 },
  { number: 52, name: "سُورَةُ الطُّورِ", englishName: "At-Tur", englishNameTranslation: "The Mount", numberOfAyahs: 49, revelationType: "Meccan", juzStart: 27 },
  { number: 53, name: "سُورَةُ النَّجْمِ", englishName: "An-Najm", englishNameTranslation: "The Star", numberOfAyahs: 62, revelationType: "Meccan", juzStart: 27 },
  { number: 54, name: "سُورَةُ القَمَرِ", englishName: "Al-Qamar", englishNameTranslation: "The Moon", numberOfAyahs: 55, revelationType: "Meccan", juzStart: 27 },
  { number: 55, name: "سُورَةُ الرَّحْمٰن", englishName: "Ar-Rahman", englishNameTranslation: "The Beneficent", numberOfAyahs: 78, revelationType: "Medinan", juzStart: 27 },
  { number: 56, name: "سُورَةُ الوَاقِعَةِ", englishName: "Al-Waqi'ah", englishNameTranslation: "The Inevitable", numberOfAyahs: 96, revelationType: "Meccan", juzStart: 27 },
  { number: 57, name: "سُورَةُ الحَدِيدِ", englishName: "Al-Hadid", englishNameTranslation: "The Iron", numberOfAyahs: 29, revelationType: "Medinan", juzStart: 27 },
  { number: 58, name: "سُورَةُ المُجَادَلَةِ", englishName: "Al-Mujadila", englishNameTranslation: "The Pleading Woman", numberOfAyahs: 22, revelationType: "Medinan", juzStart: 28 },
  { number: 59, name: "سُورَةُ الحَشْرِ", englishName: "Al-Hashr", englishNameTranslation: "The Exile", numberOfAyahs: 24, revelationType: "Medinan", juzStart: 28 },
  { number: 60, name: "سُورَةُ المُمْتَحَنَةِ", englishName: "Al-Mumtahanah", englishNameTranslation: "She that is to be examined", numberOfAyahs: 13, revelationType: "Medinan", juzStart: 28 },
  { number: 61, name: "سُورَةُ الصَّفِّ", englishName: "As-Saff", englishNameTranslation: "The Ranks", numberOfAyahs: 14, revelationType: "Medinan", juzStart: 28 },
  { number: 62, name: "سُورَةُ الجُمُعَةِ", englishName: "Al-Jumu'ah", englishNameTranslation: "Friday", numberOfAyahs: 11, revelationType: "Medinan", juzStart: 28 },
  { number: 63, name: "سُورَةُ المُنَافِقُونَ", englishName: "Al-Munafiqun", englishNameTranslation: "The Hypocrites", numberOfAyahs: 11, revelationType: "Medinan", juzStart: 28 },
  { number: 64, name: "سُورَةُ التَّغَابُنِ", englishName: "At-Taghabun", englishNameTranslation: "Mutual Disillusion", numberOfAyahs: 18, revelationType: "Medinan", juzStart: 28 },
  { number: 65, name: "سُورَةُ الطَّلَاقِ", englishName: "At-Talaq", englishNameTranslation: "The Divorce", numberOfAyahs: 12, revelationType: "Medinan", juzStart: 28 },
  { number: 66, name: "سُورَةُ التَّحْرِيمِ", englishName: "At-Tahrim", englishNameTranslation: "The Prohibition", numberOfAyahs: 12, revelationType: "Medinan", juzStart: 28 },
  { number: 67, name: "سُورَةُ المُلْكِ", englishName: "Al-Mulk", englishNameTranslation: "The Sovereignty", numberOfAyahs: 30, revelationType: "Meccan", juzStart: 29 },
  { number: 68, name: "سُورَةُ القَلَمِ", englishName: "Al-Qalam", englishNameTranslation: "The Pen", numberOfAyahs: 52, revelationType: "Meccan", juzStart: 29 },
  { number: 69, name: "سُورَةُ الحَاقَّةِ", englishName: "Al-Haqqah", englishNameTranslation: "The Reality", numberOfAyahs: 52, revelationType: "Meccan", juzStart: 29 },
  { number: 70, name: "سُورَةُ المَعَارِجِ", englishName: "Al-Ma'arij", englishNameTranslation: "The Ascending Stairways", numberOfAyahs: 44, revelationType: "Meccan", juzStart: 29 },
  { number: 71, name: "سُورَةُ نُوحٍ", englishName: "Nuh", englishNameTranslation: "Noah", numberOfAyahs: 28, revelationType: "Meccan", juzStart: 29 },
  { number: 72, name: "سُورَةُ الجِنِّ", englishName: "Al-Jinn", englishNameTranslation: "The Jinn", numberOfAyahs: 28, revelationType: "Meccan", juzStart: 29 },
  { number: 73, name: "سُورَةُ المُزَّمِّلِ", englishName: "Al-Muzzammil", englishNameTranslation: "The Enshrouded One", numberOfAyahs: 20, revelationType: "Meccan", juzStart: 29 },
  { number: 74, name: "سُورَةُ المُدَّثِّرِ", englishName: "Al-Muddaththir", englishNameTranslation: "The Cloaked One", numberOfAyahs: 56, revelationType: "Meccan", juzStart: 29 },
  { number: 75, name: "سُورَةُ القِيَامَةِ", englishName: "Al-Qiyamah", englishNameTranslation: "The Resurrection", numberOfAyahs: 40, revelationType: "Meccan", juzStart: 29 },
  { number: 76, name: "سُورَةُ الإِنْسَانِ", englishName: "Al-Insan", englishNameTranslation: "Man", numberOfAyahs: 31, revelationType: "Medinan", juzStart: 29 },
  { number: 77, name: "سُورَةُ المُرْسَلَاتِ", englishName: "Al-Mursalat", englishNameTranslation: "The Emissaries", numberOfAyahs: 50, revelationType: "Meccan", juzStart: 29 },
  { number: 78, name: "سُورَةُ النَّبَإِ", englishName: "An-Naba", englishNameTranslation: "The Tidings", numberOfAyahs: 40, revelationType: "Meccan", juzStart: 30 },
  { number: 79, name: "سُورَةُ النَّازِعَاتِ", englishName: "An-Nazi'at", englishNameTranslation: "Those who drag forth", numberOfAyahs: 46, revelationType: "Meccan", juzStart: 30 },
  { number: 80, name: "سُورَةُ عَبَسَ", englishName: "'Abasa", englishNameTranslation: "He Frowned", numberOfAyahs: 42, revelationType: "Meccan", juzStart: 30 },
  { number: 81, name: "سُورَةُ التَّكْوِيرِ", englishName: "At-Takwir", englishNameTranslation: "The Overthrowing", numberOfAyahs: 29, revelationType: "Meccan", juzStart: 30 },
  { number: 82, name: "سُورَةُ الإِنْفِطَارِ", englishName: "Al-Infitar", englishNameTranslation: "The Cleaving", numberOfAyahs: 19, revelationType: "Meccan", juzStart: 30 },
  { number: 83, name: "سُورَةُ المُطَفِّفِينَ", englishName: "Al-Mutaffifin", englishNameTranslation: "The Defrauding", numberOfAyahs: 36, revelationType: "Meccan", juzStart: 30 },
  { number: 84, name: "سُورَةُ الإِنْشِقَاقِ", englishName: "Al-Inshiqaq", englishNameTranslation: "The Splitting Open", numberOfAyahs: 25, revelationType: "Meccan", juzStart: 30 },
  { number: 85, name: "سُورَةُ البُرُوجِ", englishName: "Al-Buruj", englishNameTranslation: "The Mansions of the Stars", numberOfAyahs: 22, revelationType: "Meccan", juzStart: 30 },
  { number: 86, name: "سُورَةُ الطَّارِقِ", englishName: "At-Tariq", englishNameTranslation: "The Morning Star", numberOfAyahs: 17, revelationType: "Meccan", juzStart: 30 },
  { number: 87, name: "سُورَةُ الأَعْلَىٰ", englishName: "Al-A'la", englishNameTranslation: "The Most High", numberOfAyahs: 19, revelationType: "Meccan", juzStart: 30 },
  { number: 88, name: "سُورَةُ الغَاشِيَةِ", englishName: "Al-Ghashiyah", englishNameTranslation: "The Overwhelming", numberOfAyahs: 26, revelationType: "Meccan", juzStart: 30 },
  { number: 89, name: "سُورَةُ الفَجْرِ", englishName: "Al-Fajr", englishNameTranslation: "The Dawn", numberOfAyahs: 30, revelationType: "Meccan", juzStart: 30 },
  { number: 90, name: "سُورَةُ البَلَدِ", englishName: "Al-Balad", englishNameTranslation: "The City", numberOfAyahs: 20, revelationType: "Meccan", juzStart: 30 },
  { number: 91, name: "سُورَةُ الشَّمْسِ", englishName: "Ash-Shams", englishNameTranslation: "The Sun", numberOfAyahs: 15, revelationType: "Meccan", juzStart: 30 },
  { number: 92, name: "سُورَةُ اللَّيْلِ", englishName: "Al-Layl", englishNameTranslation: "The Night", numberOfAyahs: 21, revelationType: "Meccan", juzStart: 30 },
  { number: 93, name: "سُورَةُ الضُّحَىٰ", englishName: "Ad-Duhaa", englishNameTranslation: "The Morning Hours", numberOfAyahs: 11, revelationType: "Meccan", juzStart: 30 },
  { number: 94, name: "سُورَةُ الشَّرْحِ", englishName: "Ash-Sharh", englishNameTranslation: "The Relief", numberOfAyahs: 8, revelationType: "Meccan", juzStart: 30 },
  { number: 95, name: "سُورَةُ التِّينِ", englishName: "At-Tin", englishNameTranslation: "The Fig", numberOfAyahs: 8, revelationType: "Meccan", juzStart: 30 },
  { number: 96, name: "سُورَةُ العَلَقِ", englishName: "Al-'Alaq", englishNameTranslation: "The Clot", numberOfAyahs: 19, revelationType: "Meccan", juzStart: 30 },
  { number: 97, name: "سُورَةُ القَدْرِ", englishName: "Al-Qadr", englishNameTranslation: "The Power", numberOfAyahs: 5, revelationType: "Meccan", juzStart: 30 },
  { number: 98, name: "سُورَةُ البَيِّنَةِ", englishName: "Al-Bayyinah", englishNameTranslation: "The Clear Proof", numberOfAyahs: 8, revelationType: "Medinan", juzStart: 30 },
  { number: 99, name: "سُورَةُ الزَّلْزَلَةِ", englishName: "Az-Zalzalah", englishNameTranslation: "The Earthquake", numberOfAyahs: 8, revelationType: "Medinan", juzStart: 30 },
  { number: 100, name: "سُورَةُ العَادِيَاتِ", englishName: "Al-'Adiyat", englishNameTranslation: "The Courser", numberOfAyahs: 11, revelationType: "Meccan", juzStart: 30 },
  { number: 101, name: "سُورَةُ القَارِعَةِ", englishName: "Al-Qari'ah", englishNameTranslation: "The Calamity", numberOfAyahs: 11, revelationType: "Meccan", juzStart: 30 },
  { number: 102, name: "سُورَةُ التَّكَاثُرِ", englishName: "At-Takathur", englishNameTranslation: "The Rivalry in World Increase", numberOfAyahs: 8, revelationType: "Meccan", juzStart: 30 },
  { number: 103, name: "سُورَةُ العَصْرِ", englishName: "Al-'Asr", englishNameTranslation: "The Declining Day", numberOfAyahs: 3, revelationType: "Meccan", juzStart: 30 },
  { number: 104, name: "سُورَةُ الهُمَزَةِ", englishName: "Al-Humazah", englishNameTranslation: "The Traducer", numberOfAyahs: 9, revelationType: "Meccan", juzStart: 30 },
  { number: 105, name: "سُورَةُ الفِيلِ", englishName: "Al-Fil", englishNameTranslation: "The Elephant", numberOfAyahs: 5, revelationType: "Meccan", juzStart: 30 },
  { number: 106, name: "سُورَةُ قُرَيْشٍ", englishName: "Quraysh", englishNameTranslation: "Quraysh", numberOfAyahs: 4, revelationType: "Meccan", juzStart: 30 },
  { number: 107, name: "سُورَةُ المَاعُونِ", englishName: "Al-Ma'un", englishNameTranslation: "The Small Kindnesses", numberOfAyahs: 7, revelationType: "Meccan", juzStart: 30 },
  { number: 108, name: "سُورَةُ الكَوْثَرِ", englishName: "Al-Kawthar", englishNameTranslation: "The Abundance", numberOfAyahs: 3, revelationType: "Meccan", juzStart: 30 },
  { number: 109, name: "سُورَةُ الكَافِرُونَ", englishName: "Al-Kafirun", englishNameTranslation: "The Disbelievers", numberOfAyahs: 6, revelationType: "Meccan", juzStart: 30 },
  { number: 110, name: "سُورَةُ النَّصْرِ", englishName: "An-Nasr", englishNameTranslation: "The Divine Support", numberOfAyahs: 3, revelationType: "Medinan", juzStart: 30 },
  { number: 111, name: "سُورَةُ المَسَدِ", englishName: "Al-Masad", englishNameTranslation: "The Palm Fiber", numberOfAyahs: 5, revelationType: "Meccan", juzStart: 30 },
  { number: 112, name: "سُورَةُ الإِخْلَاصِ", englishName: "Al-Ikhlas", englishNameTranslation: "The Sincerity", numberOfAyahs: 4, revelationType: "Meccan", juzStart: 30 },
  { number: 113, name: "سُورَةُ الفَلَقِ", englishName: "Al-Falaq", englishNameTranslation: "The Daybreak", numberOfAyahs: 5, revelationType: "Meccan", juzStart: 30 },
  { number: 114, name: "سُورَةُ النَّاسِ", englishName: "An-Nas", englishNameTranslation: "Mankind", numberOfAyahs: 6, revelationType: "Meccan", juzStart: 30 }
];

const MAX_CACHED_SURAHS = 10;
const SURAH_CACHE_PREFIX = 'ayahpulse_surah_bn_';
const SURAH_LRU_KEY = 'ayahpulse_surah_bn_lru';

function getValidatedSurahLru(): number[] {
  const raw = safeStorage.getJSON<unknown>(SURAH_LRU_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 114
  );
}

function updateSurahLru(surahNumber: number) {
  try {
    let lru = getValidatedSurahLru();
    lru = [surahNumber, ...lru.filter(n => n !== surahNumber)];
    while (lru.length > MAX_CACHED_SURAHS) {
      const evicted = lru.pop();
      if (evicted !== undefined) {
        safeStorage.removeItem(`${SURAH_CACHE_PREFIX}${evicted}`);
      }
    }
    safeStorage.setJSON(SURAH_LRU_KEY, lru);
  } catch (err) {
    console.debug('Surah LRU update failed:', err);
  }
}

function saveSurahToCache(surahNumber: number, surahData: Surah) {
  try {
    safeStorage.setJSON(`${SURAH_CACHE_PREFIX}${surahNumber}`, surahData);
    updateSurahLru(surahNumber);
  } catch (err) {
    console.debug('Surah cache write retrying after eviction:', err);
    try {
      const lru = getValidatedSurahLru();
      const toEvict = lru.splice(-3);
      toEvict.forEach(n => safeStorage.removeItem(`${SURAH_CACHE_PREFIX}${n}`));
      safeStorage.setJSON(SURAH_LRU_KEY, lru);
      safeStorage.setJSON(`${SURAH_CACHE_PREFIX}${surahNumber}`, surahData);
      updateSurahLru(surahNumber);
    } catch (retryErr) {
      console.debug('Surah cache eviction retry failed:', retryErr);
    }
  }
}

const memorySurahCache = new Map<number, Surah>();
const inFlightSurahs = new Map<number, Promise<Surah>>();

export function getCachedSurahSnapshot(surahNumber: number): Surah | null {
  const safeNum = Number.isInteger(surahNumber) && surahNumber >= 1 && surahNumber <= 114 ? surahNumber : 1;
  const inMem = memorySurahCache.get(safeNum);
  if (inMem && !inMem.isPartial) {
    return inMem;
  }

  const cacheKey = `${SURAH_CACHE_PREFIX}${safeNum}`;
  const cached = safeStorage.getJSON<Surah | null>(cacheKey, null);
  if (
    cached &&
    typeof cached === 'object' &&
    !Array.isArray(cached) &&
    Array.isArray(cached.ayahs) &&
    cached.ayahs.length > 0 &&
    !cached.isPartial
  ) {
    memorySurahCache.set(safeNum, cached);
    return cached;
  }

  return null;
}

export function getCachedSurahNumbers(): number[] {
  try {
    const lru = safeStorage.getJSON<number[]>(SURAH_LRU_KEY, []);
    if (!Array.isArray(lru)) return [];
    return lru.filter((n) => {
      if (typeof n !== 'number' || n < 1 || n > 114) return false;
      if (memorySurahCache.has(n)) return true;
      return Boolean(safeStorage.getItem(`${SURAH_CACHE_PREFIX}${n}`));
    });
  } catch {
    return [];
  }
}

interface RawApiAyah {
  number?: unknown;
  text?: unknown;
  numberInSurah?: unknown;
  juz?: unknown;
  manzil?: number;
  page?: number;
  ruku?: number;
  hizbQuarter?: number;
  sajda?: boolean | { id: number; recommended: boolean; obligatory: boolean };
}

interface RawApiSurahEdition {
  number?: unknown;
  name?: unknown;
  englishName?: unknown;
  englishNameTranslation?: unknown;
  numberOfAyahs?: unknown;
  revelationType?: unknown;
  ayahs?: RawApiAyah[];
}

interface RawSurahApiResponse {
  code?: unknown;
  data?: RawApiSurahEdition[];
}

function parseSurahApiJson(json: unknown): Surah | null {
  if (!json || typeof json !== 'object') return null;
  const payload = json as RawSurahApiResponse;

  if (payload.code === 200 && Array.isArray(payload.data) && payload.data.length >= 2) {
    const arabicEdition = payload.data[0];
    const bengaliEdition = payload.data[1];
    const transliterationEdition = payload.data[2] || null;

    if (Array.isArray(arabicEdition?.ayahs) && arabicEdition.ayahs.length > 0) {
      const ayahs: Ayah[] = arabicEdition.ayahs.map((a, idx) => {
        const bn = bengaliEdition?.ayahs?.[idx];
        const trans = transliterationEdition?.ayahs?.[idx];

        return {
          number: Number(a.number),
          text: String(a.text || ''),
          numberInSurah: Number(a.numberInSurah),
          juz: Number(a.juz || 1),
          manzil: a.manzil,
          page: a.page,
          ruku: a.ruku,
          hizbQuarter: a.hizbQuarter,
          sajda: a.sajda,
          translation: String(bn?.text || ''),
          transliteration: trans ? String(trans.text || '') : undefined,
        };
      });

      return {
        number: Number(arabicEdition.number),
        name: String(arabicEdition.name),
        englishName: String(arabicEdition.englishName),
        englishNameTranslation: String(arabicEdition.englishNameTranslation),
        numberOfAyahs: Number(arabicEdition.numberOfAyahs),
        revelationType: arabicEdition.revelationType === 'Medinan' ? 'Medinan' : 'Meccan',
        ayahs
      };
    }
  }
  return null;
}

// Fetch complete Surah with authentic Arabic text (Uthmani), Muhiuddin Khan Bengali translation (bn.bengali), and transliteration
export async function fetchCompleteSurah(surahNumber: number): Promise<Surah> {
  const safeNum = Number.isInteger(surahNumber) && surahNumber >= 1 && surahNumber <= 114 ? surahNumber : 1;

  const snapshot = getCachedSurahSnapshot(safeNum);
  if (snapshot) {
    updateSurahLru(safeNum);
    return snapshot;
  }

  const existingRequest = inFlightSurahs.get(safeNum);
  if (existingRequest) {
    return existingRequest;
  }

  const apiUrl = `https://api.alquran.cloud/v1/surah/${safeNum}/editions/quran-uthmani,bn.bengali,en.transliteration`;

  const requestPromise = (async (): Promise<Surah> => {
    // Check pre-warmed Cache Storage before hitting the network
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cachedResp = await caches.match(apiUrl);
        if (cachedResp && cachedResp.ok) {
          const cachedJson = await cachedResp.json();
          const parsed = parseSurahApiJson(cachedJson);
          if (parsed) {
            memorySurahCache.set(safeNum, parsed);
            saveSurahToCache(safeNum, parsed);
            return parsed;
          }
        }
      } catch {
        // Ignore Cache Storage read failures
      }
    }

    // If device is offline, immediately return local fallback without network timeout delay
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      try {
        const { SAMPLE_SURAHS } = await import('../data/islamicData');
        const localMatch = SAMPLE_SURAHS.find(s => s.number === safeNum);
        if (localMatch) {
          return { ...localMatch, isPartial: true };
        }
      } catch (err) {
        console.debug('Offline sample Surah lookup failed:', err);
      }
      const meta = ALL_SURAHS_META.find(s => s.number === safeNum) || ALL_SURAHS_META[0];
      return {
        number: meta.number,
        name: meta.name,
        englishName: meta.englishName,
        englishNameTranslation: meta.englishNameTranslation,
        numberOfAyahs: meta.numberOfAyahs,
        revelationType: meta.revelationType,
        isPartial: true,
        ayahs: [
          {
            number: 1,
            numberInSurah: 1,
            text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
            juz: meta.juzStart,
            translation: "শুরু করছি আল্লাহর নামে যিনি পরম করুণাময়, অতি দয়ালু।",
            transliteration: "Bismillahi ar-rahmani ar-raheem"
          }
        ]
      };
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 7500) : null;

    try {
      const response = await fetch(apiUrl, { cache: 'default', signal: controller?.signal });

      if (!response.ok) {
        throw new Error(`Quran API HTTP error: ${response.status}`);
      }

      if (typeof window !== 'undefined' && 'caches' in window) {
        const cloneForCache = response.clone();
        caches
          .open('ayahpulse-critical-v2')
          .then((c) => c.put(apiUrl, cloneForCache))
          .catch((err) => {
            console.debug('Cache Storage put skipped for Surah:', err);
          });
      }

      const json = await response.json();
      const surahData = parseSurahApiJson(json);
      if (surahData) {
        memorySurahCache.set(safeNum, surahData);
        saveSurahToCache(safeNum, surahData);
        return surahData;
      }
    } catch (err) {
      console.warn(`Failed to fetch Surah ${safeNum} from API:`, err);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      inFlightSurahs.delete(safeNum);
    }

    try {
      const { SAMPLE_SURAHS } = await import('../data/islamicData');
      const localMatch = SAMPLE_SURAHS.find(s => s.number === safeNum);
      if (localMatch) {
        return { ...localMatch, isPartial: true };
      }
    } catch (err) {
      console.debug('Sample Surah fallback lookup failed:', err);
    }

    const meta = ALL_SURAHS_META.find(s => s.number === safeNum) || ALL_SURAHS_META[0];
    return {
      number: meta.number,
      name: meta.name,
      englishName: meta.englishName,
      englishNameTranslation: meta.englishNameTranslation,
      numberOfAyahs: meta.numberOfAyahs,
      revelationType: meta.revelationType,
      isPartial: true,
      ayahs: [
        {
          number: 1,
          numberInSurah: 1,
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
          juz: meta.juzStart,
          translation: "শুরু করছি আল্লাহর নামে যিনি পরম করুণাময়, অতি দয়ালু।",
          transliteration: "Bismillahi ar-rahmani ar-raheem"
        }
      ]
    };
  })();

  inFlightSurahs.set(safeNum, requestPromise);
  return requestPromise;
}

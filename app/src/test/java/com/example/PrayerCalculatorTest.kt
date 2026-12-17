package com.example

import com.example.data.AladhanDateDto
import com.example.data.AladhanHijriDto
import com.example.data.AladhanHijriMonthDto
import com.example.data.AladhanLocalizedLabelDto
import com.example.data.AladhanMapper
import com.example.data.AladhanMetaDto
import com.example.data.AladhanMethodMetaDto
import com.example.data.AladhanTimingsData
import com.example.data.AladhanTimingsDto
import com.example.data.AladhanTimingsResponse
import com.example.data.AsmaData
import com.example.data.CompassMath
import com.example.data.DuaHadithData
import com.example.data.HighLatitudeRule
import com.example.data.IslamicData
import com.example.data.PrayerCalculator
import com.example.data.PrayerTimeData
import com.example.data.PrayerTimeSource
import com.example.data.UserSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar
import java.util.Date

class PrayerCalculatorTest {

    @Test
    fun `compass math unwraps across north boundary without 360 degree jump`() {
        val unwrapped = CompassMath.unwrapAngle(previousContinuous = 355f, newTarget0To360 = 5f)
        assertEquals(365f, unwrapped, 0.01f)

        val smoothed = CompassMath.smoothHeadingDegrees(currentDeg = 358f, targetDeg = 2f, alpha = 0.5f)
        assertTrue("Expected smoothed heading near 0/360, got $smoothed", smoothed >= 358f || smoothed <= 2f)

        val deltaRight = CompassMath.relativeQiblaDelta(qiblaBearing = 10f, trueHeading = 350f)
        assertEquals(20f, deltaRight, 0.01f)
    }

    @Test
    fun `qibla alignment hysteresis triggers once on alignment and resets only after moving away`() {
        // Without a live sensor reading, alignment must never trigger
        assertFalse(CompassMath.updateAlignmentState(currentlyAligned = false, relativeDeltaDeg = 0f, hasSensorReading = false))

        // Outside entry threshold (> 3 deg) stays unaligned
        assertFalse(CompassMath.updateAlignmentState(currentlyAligned = false, relativeDeltaDeg = 5.0f, hasSensorReading = true))

        // Entering within +-3 deg transitions to aligned
        assertTrue(CompassMath.updateAlignmentState(currentlyAligned = false, relativeDeltaDeg = 2.5f, hasSensorReading = true))

        // Small jitter up to +-8 deg stays aligned (prevents continuous re-triggering)
        assertTrue(CompassMath.updateAlignmentState(currentlyAligned = true, relativeDeltaDeg = -6.0f, hasSensorReading = true))

        // Moving away beyond +-8 deg resets alignment
        assertFalse(CompassMath.updateAlignmentState(currentlyAligned = true, relativeDeltaDeg = 10.0f, hasSensorReading = true))

        // Moving back within +-3 deg triggers alignment again
        assertTrue(CompassMath.updateAlignmentState(currentlyAligned = false, relativeDeltaDeg = -1.5f, hasSensorReading = true))
    }

    @Test
    fun `all 99 names of Allah are present and numbered 1 to 99`() {
        assertEquals(99, AsmaData.all99Names.size)
        assertEquals(1, AsmaData.all99Names.first().number)
        assertEquals(99, AsmaData.all99Names.last().number)
    }

    @Test
    fun `hadith and dua collections are populated`() {
        assertTrue(DuaHadithData.allDuas.size >= 15)
        assertTrue(DuaHadithData.allHadiths.size >= 10)
        assertTrue(IslamicData.sampleSurahs.size >= 5)
    }

    @Test
    fun `qibla bearing and distance for New York are accurate`() {
        // New York: 40.7128 N, -74.0060 W -> Qibla is ~58 deg ENE, distance ~10,300 km
        val bearing = PrayerCalculator.calculateQiblaDirection(40.7128, -74.0060)
        val distance = PrayerCalculator.calculateDistanceToKaaba(40.7128, -74.0060)
        assertTrue("Expected bearing near 58°, got $bearing", bearing in 55.0..62.0)
        assertTrue("Expected distance ~10,300 km, got $distance", distance in 9900..10700)
    }

    @Test
    fun `prayer times and next prayer countdown compute valid strings`() {
        val settings = UserSettings(
            location = "Mecca, Saudi Arabia",
            latitude = 21.4225,
            longitude = 39.8262,
            timezone = "Asia/Riyadh"
        )
        val cal = Calendar.getInstance().apply {
            set(2026, Calendar.DECEMBER, 15, 10, 0, 0)
        }
        val times = PrayerCalculator.getPrayerTimes(settings, cal.time)
        assertTrue(times.fajr.contains(":"))
        assertTrue(times.dhuhr.contains(":"))
        assertTrue(times.asr.contains(":"))
        assertTrue(times.maghrib.contains(":"))
        assertTrue(times.isha.contains(":"))

        val next = PrayerCalculator.getNextPrayer(times, cal.time)
        assertTrue(next.countdown.matches(Regex("\\d{2}:\\d{2}:\\d{2}")))
    }

    @Test
    fun `hijri date conversion produces valid month and year`() {
        val hijri = PrayerCalculator.gregorianToHijri(Date())
        assertTrue(hijri.day in 1..30)
        assertTrue(hijri.month in 1..12)
        assertTrue(hijri.year >= 1445)
        assertTrue(hijri.formatted.endsWith("AH"))
    }

    @Test
    fun `24 hour format and high latitude rules apply to prayer times`() {
        val settings24h = UserSettings(
            location = "London, UK",
            latitude = 51.5074,
            longitude = -0.1278,
            timezone = "Europe/London",
            highLatitudeRule = com.example.data.HighLatitudeRule.ANGLE_BASED,
            use24HourFormat = true
        )
        val times = PrayerCalculator.getPrayerTimes(settings24h, Date())
        assertTrue(times.fajr.matches(Regex("\\d{2}:\\d{2}")))
        assertTrue(times.isha.matches(Regex("\\d{2}:\\d{2}")))
    }

    @Test
    fun `default user settings never hardcode Mecca location or timezone`() {
        val originalTz = java.util.TimeZone.getDefault()
        try {
            java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("Asia/Dhaka"))
            val defaults = UserSettings()
            assertFalse(defaults.hasCoordinates)
            assertEquals("", defaults.location)
            assertEquals("", defaults.timezone)
            assertEquals(0.0, defaults.latitude, 0.0)
            assertEquals(0.0, defaults.longitude, 0.0)

            val fallbackTimes = PrayerCalculator.getPrayerTimes(defaults, Date())
            assertEquals("Asia/Dhaka", fallbackTimes.timezone)
            assertFalse(fallbackTimes.isLocationAvailable)
        } finally {
            java.util.TimeZone.setDefault(originalTz)
        }
    }

    @Test
    fun `dhaka bangladesh prayer times use Asia Dhaka timezone and coordinates instead of Mecca`() {
        val dhakaSettings = UserSettings(
            location = "Dhaka, Bangladesh",
            latitude = 23.8103,
            longitude = 90.4125,
            timezone = "Asia/Dhaka",
            use24HourFormat = true
        )
        val meccaSettings = UserSettings(
            location = "Mecca, Saudi Arabia",
            latitude = 21.4225,
            longitude = 39.8262,
            timezone = "Asia/Riyadh",
            use24HourFormat = true
        )

        val cal = Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC")).apply {
            set(2026, Calendar.DECEMBER, 15, 6, 0, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val dhakaTimes = PrayerCalculator.getPrayerTimes(dhakaSettings, cal.time)
        val meccaTimes = PrayerCalculator.getPrayerTimes(meccaSettings, cal.time)

        assertEquals("Asia/Dhaka", dhakaTimes.timezone)
        assertTrue(dhakaTimes.isLocationAvailable)
        assertTrue("Dhaka Dhuhr should be ~11:50-12:10, was ${dhakaTimes.dhuhr}", dhakaTimes.dhuhr.startsWith("11:") || dhakaTimes.dhuhr.startsWith("12:"))
        // Dhaka (~90.4E, UTC+6) and Mecca (~39.8E, UTC+3) have noticeably different solar Dhuhr/Fajr offsets
        assertTrue(dhakaTimes.fajr != meccaTimes.fajr || dhakaTimes.maghrib != meccaTimes.maghrib)
    }

    @Test
    fun `reciter catalog builds accurate audio URLs for famous Qaris`() {
        val reciters = com.example.data.ReciterCatalog.reciters
        assertTrue(reciters.size >= 6)

        val alafasy = com.example.data.ReciterCatalog.findById("ar.alafasy")
        assertEquals(
            "https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3",
            alafasy.audioUrl(surahNumber = 1, ayahInSurah = 1, globalAyahNumber = 1)
        )
        assertEquals(
            "https://cdn.islamic.network/quran/audio/128/ar.alafasy/6236.mp3",
            alafasy.audioUrl(surahNumber = 114, ayahInSurah = 6, globalAyahNumber = 6236)
        )

        val ghamadi = com.example.data.ReciterCatalog.findById("ar.ghamadi")
        assertEquals(
            "https://everyayah.com/data/Ghamadi_40kbps/001001.mp3",
            ghamadi.audioUrl(surahNumber = 1, ayahInSurah = 1, globalAyahNumber = 1)
        )
        assertEquals(
            "https://everyayah.com/data/Ghamadi_40kbps/114006.mp3",
            ghamadi.audioUrl(surahNumber = 114, ayahInSurah = 6, globalAyahNumber = 6236)
        )
    }

    @Test
    fun `recitation navigator advances to next surah only when repeat mode is off`() {
        assertEquals(
            2,
            com.example.audio.RecitationNavigator.nextSurahOnCompletion(
                currentSurahNumber = 1,
                repeatMode = com.example.data.RecitationRepeatMode.OFF,
                autoPlayNextSurah = true
            )
        )
        assertEquals(
            null,
            com.example.audio.RecitationNavigator.nextSurahOnCompletion(
                currentSurahNumber = 114,
                repeatMode = com.example.data.RecitationRepeatMode.OFF,
                autoPlayNextSurah = true
            )
        )
        assertEquals(
            null,
            com.example.audio.RecitationNavigator.nextSurahOnCompletion(
                currentSurahNumber = 1,
                repeatMode = com.example.data.RecitationRepeatMode.REPEAT_AYAH,
                autoPlayNextSurah = true
            )
        )
        assertEquals(
            null,
            com.example.audio.RecitationNavigator.nextSurahOnCompletion(
                currentSurahNumber = 1,
                repeatMode = com.example.data.RecitationRepeatMode.REPEAT_SURAH,
                autoPlayNextSurah = true
            )
        )
    }

    @Test
    fun `tafsir formatter cleans html tags and entities accurately`() {
        val html = "<p>সকল &lsquo;হাম্‌দ&rsquo; [১] <b>আল্লাহ্‌র</b> [২] &amp; &quot;রব&quot;<sup foot_note=1>1</sup></p><p>দ্বিতীয় অনুচ্ছেদ</p>"
        val cleaned = com.example.data.TafsirFormatter.cleanHtml(html)
        assertTrue(cleaned.contains("সকল"))
        assertTrue(cleaned.contains("আল্লাহ্‌র"))
        assertTrue(cleaned.contains("& \"রব\""))
        assertFalse(cleaned.contains("<p>"))
        assertFalse(cleaned.contains("<b>"))
        assertFalse(cleaned.contains("<sup"))
    }

    @Test
    fun `tafsir catalog provides authentic Bengali and English commentary books`() {
        val sources = com.example.data.TafsirCatalog.sources
        assertTrue(sources.size >= 5)

        val bengaliSources = sources.filter { it.language == "bn" }
        val englishSources = sources.filter { it.language == "en" }
        assertTrue(bengaliSources.any { it.id == 166 }) // Abu Bakr Zakaria
        assertTrue(bengaliSources.any { it.id == 164 }) // Ibn Kathir Bengali
        assertTrue(englishSources.any { it.id == 169 }) // Ibn Kathir English
        assertTrue(englishSources.any { it.id == 168 }) // Ma'arif al-Qur'an
    }

    private fun utcDate(year: Int, monthZeroBased: Int, day: Int, hour: Int = 12, minute: Int = 0): Date {
        return Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC")).apply {
            clear()
            set(year, monthZeroBased, day, hour, minute, 0)
        }.time
    }

    private fun localDate(tzId: String, year: Int, monthZeroBased: Int, day: Int, hour: Int, minute: Int): Date {
        return Calendar.getInstance(java.util.TimeZone.getTimeZone(tzId)).apply {
            clear()
            set(year, monthZeroBased, day, hour, minute, 0)
        }.time
    }

    private fun toMinutes(time24: String): Int {
        return (PrayerCalculator.parseTimeToSeconds(time24) ?: error("Bad time $time24")) / 60
    }

    @Test
    fun `qibla bearings and distances match reference geodesics globally and at Kaaba`() {
        val cases = listOf(
            Triple(51.5074, -0.1278, 118.0..120.0 to 4700..4900),     // London
            Triple(35.6762, 139.6503, 292.0..294.0 to 9400..9600),    // Tokyo
            Triple(23.8103, 90.4125, 276.5..279.0 to 5100..5260),     // Dhaka
            Triple(-33.8688, 151.2093, 276.5..278.5 to 13100..13400)  // Sydney
        )
        for ((lat, lng, expected) in cases) {
            val bearing = PrayerCalculator.calculateQiblaDirection(lat, lng)
            val dist = PrayerCalculator.calculateDistanceToKaaba(lat, lng)
            assertTrue("Bearing for ($lat,$lng) was $bearing, expected ${expected.first}", bearing in expected.first)
            assertTrue("Distance for ($lat,$lng) was $dist, expected ${expected.second}", dist in expected.second)
        }

        assertEquals(0.0, PrayerCalculator.calculateQiblaDirection(21.422487, 39.826206), 0.001)
        assertEquals(0, PrayerCalculator.calculateDistanceToKaaba(21.422487, 39.826206))
    }

    @Test
    fun `mecca prayer times handle Umm al-Qura 90m standard 120m ramadan and madhab delta`() {
        val base = UserSettings(
            location = "Mecca",
            latitude = 21.422487,
            longitude = 39.826206,
            timezone = "Asia/Riyadh",
            calculationMethod = "Umm al-Qura",
            madhab = "Shafi'i",
            use24HourFormat = true
        )
        val decDate = utcDate(2026, Calendar.DECEMBER, 15, 9, 0)
        val shafi = PrayerCalculator.getPrayerTimes(base, decDate)
        val hanafi = PrayerCalculator.getPrayerTimes(base.copy(madhab = "Hanafi"), decDate)

        // Check reference winter times in Mecca (within tight +-4 min tolerance)
        assertTrue("Mecca Fajr ${shafi.fajr}", toMinutes(shafi.fajr) in (5 * 60 + 27)..(5 * 60 + 36))
        assertTrue("Mecca Sunrise ${shafi.sunrise}", toMinutes(shafi.sunrise) in (6 * 60 + 47)..(6 * 60 + 56))
        assertTrue("Mecca Dhuhr ${shafi.dhuhr}", toMinutes(shafi.dhuhr) in (12 * 60 + 12)..(12 * 60 + 20))
        assertTrue("Mecca Maghrib ${shafi.maghrib}", toMinutes(shafi.maghrib) in (17 * 60 + 36)..(17 * 60 + 46))
        assertEquals(90, toMinutes(shafi.isha) - toMinutes(shafi.maghrib))
        assertEquals(10, toMinutes(shafi.fajr) - toMinutes(shafi.imsak))
        assertTrue(shafi.midnight.matches(Regex("\\d{2}:\\d{2}")))
        assertTrue(shafi.lastThird.matches(Regex("\\d{2}:\\d{2}")))
        assertFalse(shafi.isHighLatitudeAdjusted)

        // Hanafi Asr is later than Shafi'i Asr (typically ~35-55 min in Mecca in winter)
        val asrDelta = toMinutes(hanafi.asr) - toMinutes(shafi.asr)
        assertTrue("Expected Hanafi Asr 30..60m later, got $asrDelta", asrDelta in 30..60)

        // Ramadan 1447 AH (March 2026): Umm al-Qura uses 120 minutes after Maghrib
        val ramadanDate = utcDate(2026, Calendar.MARCH, 5, 9, 0)
        val hijri = PrayerCalculator.gregorianToHijri(ramadanDate, timeZone = java.util.TimeZone.getTimeZone("Asia/Riyadh"))
        assertEquals(9, hijri.month)
        val ramadanTimes = PrayerCalculator.getPrayerTimes(base, ramadanDate)
        assertEquals(120, toMinutes(ramadanTimes.isha) - toMinutes(ramadanTimes.maghrib))
    }

    @Test
    fun `calculation methods produce expected angle ordering and Tehran Maghrib offset`() {
        val base = UserSettings(
            location = "Dhaka",
            latitude = 23.8103,
            longitude = 90.4125,
            timezone = "Asia/Dhaka",
            use24HourFormat = true
        )
        val date = utcDate(2026, Calendar.OCTOBER, 15, 6, 0)
        val isna = PrayerCalculator.getPrayerTimes(base.copy(calculationMethod = "ISNA"), date)
        val mwl = PrayerCalculator.getPrayerTimes(base.copy(calculationMethod = "Muslim World League"), date)
        val karachi = PrayerCalculator.getPrayerTimes(base.copy(calculationMethod = "Karachi"), date)
        val muis = PrayerCalculator.getPrayerTimes(base.copy(calculationMethod = "MUIS (Singapore)"), date)
        val tehran = PrayerCalculator.getPrayerTimes(base.copy(calculationMethod = "Tehran"), date)

        // Deeper Fajr depression angle -> earlier Fajr
        assertTrue("MUIS 20° < MWL 18° < ISNA 15°", toMinutes(muis.fajr) < toMinutes(mwl.fajr) && toMinutes(mwl.fajr) < toMinutes(isna.fajr))
        // Deeper Isha depression angle -> later Isha
        assertTrue("ISNA 15° < MWL 17° < Karachi 18°", toMinutes(isna.isha) < toMinutes(mwl.isha) && toMinutes(mwl.isha) < toMinutes(karachi.isha))
        // Tehran Maghrib (4.5° depression) is ~15-25 min after sunset-based MWL Maghrib
        val maghribDiff = toMinutes(tehran.maghrib) - toMinutes(mwl.maghrib)
        assertTrue("Expected Tehran Maghrib 12..25m after sunset, got $maghribDiff", maghribDiff in 12..25)
        // Legacy alias still resolves
        assertEquals("Umm al-Qura", PrayerCalculator.resolveCalculationMethod("UmmAlQura").displayName)
    }

    @Test
    fun `london winter uses exact astronomical twilight while summer applies high-latitude rules`() {
        val base = UserSettings(
            location = "London",
            latitude = 51.5074,
            longitude = -0.1278,
            timezone = "Europe/London",
            calculationMethod = "Muslim World League",
            highLatitudeRule = com.example.data.HighLatitudeRule.SEVENTH_OF_NIGHT,
            use24HourFormat = true
        )
        val winter = PrayerCalculator.getPrayerTimes(base, utcDate(2026, Calendar.DECEMBER, 21, 12, 0))
        assertFalse("London winter should not force high-latitude override", winter.isHighLatitudeAdjusted)
        assertTrue("London Dec 21 Fajr ~06:00, was ${winter.fajr}", toMinutes(winter.fajr) in (5 * 60 + 52)..(6 * 60 + 10))
        assertTrue("London Dec 21 Isha ~17:51, was ${winter.isha}", toMinutes(winter.isha) in (17 * 60 + 42)..(18 * 60 + 2))

        val summerDate = utcDate(2026, Calendar.JUNE, 21, 12, 0)
        val summerSeventh = PrayerCalculator.getPrayerTimes(base, summerDate)
        val summerAngle = PrayerCalculator.getPrayerTimes(
            base.copy(highLatitudeRule = com.example.data.HighLatitudeRule.ANGLE_BASED),
            summerDate
        )
        val summerMidnight = PrayerCalculator.getPrayerTimes(
            base.copy(highLatitudeRule = com.example.data.HighLatitudeRule.MIDNIGHT),
            summerDate
        )
        assertTrue(summerSeventh.isHighLatitudeAdjusted)
        assertTrue(summerAngle.isHighLatitudeAdjusted)
        assertTrue(summerMidnight.isHighLatitudeAdjusted)
        // Seventh-of-night Fajr is later (closer to sunrise) than angle-based (18/60), which is later than midnight (1/2)
        assertTrue(toMinutes(summerSeventh.fajr) > toMinutes(summerAngle.fajr))
        assertTrue(toMinutes(summerAngle.fajr) > toMinutes(summerMidnight.fajr))
    }

    @Test
    fun `dst spring-forward day uses noon offset consistently and elevation widens daylight`() {
        val nyc = UserSettings(
            location = "New York",
            latitude = 40.7128,
            longitude = -74.0060,
            timezone = "America/New_York",
            calculationMethod = "ISNA",
            use24HourFormat = true
        )
        val beforeDst = localDate("America/New_York", 2026, Calendar.MARCH, 8, 0, 30)
        val afterDst = localDate("America/New_York", 2026, Calendar.MARCH, 8, 14, 0)
        val t1 = PrayerCalculator.getPrayerTimes(nyc, beforeDst)
        val t2 = PrayerCalculator.getPrayerTimes(nyc, afterDst)
        assertEquals(t1.dhuhr, t2.dhuhr)
        assertEquals(t1.maghrib, t2.maghrib)
        assertTrue("NYC EDT Dhuhr ~13:07, was ${t1.dhuhr}", toMinutes(t1.dhuhr) in (13 * 60 + 2)..(13 * 60 + 12))

        val seaLevel = PrayerCalculator.getPrayerTimes(nyc, afterDst, elevationMeters = 0.0)
        val mountain = PrayerCalculator.getPrayerTimes(nyc, afterDst, elevationMeters = 2500.0)
        assertTrue(toMinutes(mountain.sunrise) < toMinutes(seaLevel.sunrise))
        assertTrue(toMinutes(mountain.maghrib) > toMinutes(seaLevel.maghrib))
    }

    @Test
    fun `next prayer uses tomorrow Fajr after Isha with exact countdown`() {
        val settings = UserSettings(
            location = "Dhaka",
            latitude = 23.8103,
            longitude = 90.4125,
            timezone = "Asia/Dhaka",
            use24HourFormat = true
        )
        val lateNight = localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 23, 0)
        val times = PrayerCalculator.getPrayerTimes(settings, lateNight)
        val next = PrayerCalculator.getNextPrayer(times, lateNight, tomorrowFajr = "05:19")
        assertEquals("Fajr", next.name)
        assertEquals("05:19", next.time)
        assertEquals("06:19:00", next.countdown)
    }

    @Test
    fun `compass orientation remaps display rotations and upright tilt accurately`() {
        // Flat device facing North in portrait: col0(X)=E(1,0,0), col1(Y)=N(0,1,0), col2(Z)=U(0,0,1)
        val portraitNorth = floatArrayOf(
            1f, 0f, 0f,
            0f, 1f, 0f,
            0f, 0f, 1f
        )
        val r0 = CompassMath.extractOrientation(portraitNorth, 0)
        assertEquals(0f, r0.azimuthDegrees, 0.1f)
        assertFalse(r0.isTiltedSteeply)

        // Rotated 90° CCW (landscape), so natural +X is screen-top pointing East in identity matrix
        val r90 = CompassMath.extractOrientation(portraitNorth, 1)
        assertEquals(90f, r90.azimuthDegrees, 0.1f)

        // Upside down (180°): natural -Y points South (180°)
        val r180 = CompassMath.extractOrientation(portraitNorth, 2)
        assertEquals(180f, r180.azimuthDegrees, 0.1f)

        // Rotated 90° CW (270°): natural -X points West (270°)
        val r270 = CompassMath.extractOrientation(portraitNorth, 3)
        assertEquals(270f, r270.azimuthDegrees, 0.1f)

        // Held vertically upright facing East: screen-up(+Y)=Up(0,0,1), rear(-Z)=East(1,0,0) -> +Z=(-1,0,0), +X=South(0,-1,0)
        val uprightEast = floatArrayOf(
            0f, 0f, -1f,
            -1f, 0f, 0f,
            0f, 1f, 0f
        )
        val upright = CompassMath.extractOrientation(uprightEast, 0)
        assertEquals(90f, upright.azimuthDegrees, 0.5f)
        assertTrue(upright.isTiltedSteeply)
    }

    @Test
    fun `timezone offset formatting and longitude suggestion handle global offsets`() {
        val sampleTs = utcDate(2026, Calendar.JANUARY, 15, 12, 0).time
        assertEquals("UTC+06:00", com.example.data.LocationHelper.formatUtcOffset("Asia/Dhaka", sampleTs))
        assertEquals("UTC+05:30", com.example.data.LocationHelper.formatUtcOffset("Asia/Kolkata", sampleTs))
        assertEquals("UTC-05:00", com.example.data.LocationHelper.formatUtcOffset("America/New_York", sampleTs))

        val suggestedTokyo = com.example.data.LocationHelper.suggestTimeZone(
            longitude = 139.6917,
            countryCode = null,
            preferredId = "America/New_York"
        )
        assertEquals(9 * 3_600_000, java.util.TimeZone.getTimeZone(suggestedTokyo).rawOffset)
    }

    @Test
    fun `aladhan mapper maps all calculation methods schools high latitude rules and midnight modes`() {
        val expected = mapOf(
            "Karachi" to 1,
            "ISNA" to 2,
            "Muslim World League" to 3,
            "Umm al-Qura" to 4,
            "Egypt" to 5,
            "Tehran" to 7,
            "Gulf" to 8,
            "Kuwait" to 9,
            "Qatar" to 10,
            "MUIS (Singapore)" to 11,
            "Turkey (Diyanet)" to 13,
            "Dubai" to 16
        )
        assertEquals(IslamicData.calculationMethods.toSet(), expected.keys)
        expected.forEach { (name, id) ->
            assertEquals("Method ID mismatch for $name", id, AladhanMapper.methodIdFor(name))
        }

        assertEquals(0, AladhanMapper.schoolFor("Shafi'i"))
        assertEquals(1, AladhanMapper.schoolFor("Hanafi"))
        assertEquals(1, AladhanMapper.latitudeAdjustmentFor(HighLatitudeRule.MIDNIGHT))
        assertEquals(2, AladhanMapper.latitudeAdjustmentFor(HighLatitudeRule.SEVENTH_OF_NIGHT))
        assertEquals(3, AladhanMapper.latitudeAdjustmentFor(HighLatitudeRule.ANGLE_BASED))
        assertEquals(0, AladhanMapper.midnightModeFor("Muslim World League"))
        assertEquals(1, AladhanMapper.midnightModeFor("Tehran"))
    }

    @Test
    fun `aladhan mapper strips timezone suffixes rejects invalid times and parses response`() {
        assertEquals("05:14", AladhanMapper.extractHHmm("05:14 (+06)"))
        assertEquals("05:04", AladhanMapper.extractHHmm("5:04 (EDT)"))
        assertEquals("23:59", AladhanMapper.extractHHmm("23:59"))
        assertNull(AladhanMapper.extractHHmm("25:99"))
        assertNull(AladhanMapper.extractHHmm(""))
        assertNull(AladhanMapper.extractHHmm(null))

        val spec = PrayerCalculator.resolveCalculationMethod("Karachi")
        val response = AladhanTimingsResponse(
            code = 200,
            status = "OK",
            data = AladhanTimingsData(
                timings = AladhanTimingsDto(
                    fajr = "05:12 (+06)",
                    sunrise = "06:34 (+06)",
                    dhuhr = "11:55 (+06)",
                    asr = "15:39 (+06)",
                    maghrib = "17:15 (+06)",
                    isha = "18:37 (+06)",
                    imsak = "05:02 (+06)",
                    firstThird = "21:41 (+06)",
                    midnight = "23:54 (+06)",
                    lastThird = "02:08 (+06)"
                ),
                date = AladhanDateDto(
                    hijri = AladhanHijriDto(
                        day = "15",
                        year = "1448",
                        weekday = AladhanLocalizedLabelDto(en = "Al Thalaata"),
                        month = AladhanHijriMonthDto(number = 9, en = "Ramaḍān", ar = "رَمَضان")
                    )
                ),
                meta = AladhanMetaDto(
                    timezone = "Asia/Dacca",
                    method = AladhanMethodMetaDto(id = 1, name = "University of Islamic Sciences, Karachi")
                )
            )
        )

        val cached = AladhanMapper.toCachedDay(
            response = response,
            dateKey = "15-12-2026",
            fallbackSpec = spec,
            fallbackTimezone = "Asia/Dhaka",
            nowMillis = 1_700_000_000_000L,
            isFromLiveSession = true
        )
        assertNotNull(cached)
        assertEquals("Asia/Dhaka", cached!!.timezone)
        assertEquals("05:12", cached.fajr24)
        assertEquals("21:41", cached.firstThird24)

        val date = localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 12, 0)
        val settings12 = UserSettings(
            location = "Dhaka, Bangladesh",
            latitude = 23.8103,
            longitude = 90.4125,
            timezone = "Asia/Dhaka",
            calculationMethod = "Karachi",
            madhab = "Hanafi",
            use24HourFormat = false
        )
        val mapped12 = AladhanMapper.toPrayerTimeData(cached, settings12, date)!!
        assertEquals("05:12 AM", mapped12.first.fajr)
        assertEquals("05:15 PM", mapped12.first.maghrib)
        assertEquals("09:41 PM", mapped12.first.firstThird)
        assertEquals(PrayerTimeSource.API_LIVE, mapped12.first.source)
        assertTrue(mapped12.second.isBlessed)
        assertEquals("15 Ramadan 1448 AH", mapped12.second.formatted)

        val mapped24 = AladhanMapper.toPrayerTimeData(cached.copy(isFromLiveSession = false), settings12.copy(use24HourFormat = true), date)!!
        assertEquals("05:12", mapped24.first.fajr)
        assertEquals("17:15", mapped24.first.maghrib)
        assertEquals(PrayerTimeSource.API_CACHED, mapped24.first.source)

        assertNull(AladhanMapper.toCachedDay(response.copy(code = 500), "15-12-2026", spec, "Asia/Dhaka", 0L))
        assertNull(
            AladhanMapper.toCachedDay(
                response.copy(data = response.data!!.copy(timings = response.data!!.timings!!.copy(maghrib = null))),
                "15-12-2026",
                spec,
                "Asia/Dhaka",
                0L
            )
        )
    }

    @Test
    fun `aladhan cache key coalesces minor gps jitter and separates distinct settings`() {
        val k1 = AladhanMapper.cacheKey("15-12-2026", 23.8101, 90.4124, 1, 1, 2, 0, "Asia/Dhaka")
        val k2 = AladhanMapper.cacheKey("15-12-2026", 23.8104, 90.4121, 1, 1, 2, 0, "Asia/Dacca")
        val kDifferentMethod = AladhanMapper.cacheKey("15-12-2026", 23.8101, 90.4124, 3, 1, 2, 0, "Asia/Dhaka")
        val kDifferentMadhab = AladhanMapper.cacheKey("15-12-2026", 23.8101, 90.4124, 1, 0, 2, 0, "Asia/Dhaka")
        val kDifferentDate = AladhanMapper.cacheKey("16-12-2026", 23.8101, 90.4124, 1, 1, 2, 0, "Asia/Dhaka")

        assertEquals(k1, k2)
        assertNotEquals(k1, kDifferentMethod)
        assertNotEquals(k1, kDifferentMadhab)
        assertNotEquals(k1, kDifferentDate)
    }

    @Test
    fun `current prayer name identifies active window and returns blank after sunrise`() {
        val times = PrayerTimeData(
            fajr = "05:10",
            sunrise = "06:30",
            dhuhr = "12:00",
            asr = "15:30",
            maghrib = "17:15",
            isha = "18:40",
            date = "Tue, Dec 15, 2026",
            hijriDate = "5 Rajab 1448 AH",
            location = "Dhaka",
            timezone = "Asia/Dhaka"
        )
        assertEquals("Isha", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 3, 0)))
        assertEquals("Fajr", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 5, 30)))
        assertEquals("", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 9, 0)))
        assertEquals("Dhuhr", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 13, 0)))
        assertEquals("Asr", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 16, 0)))
        assertEquals("Maghrib", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 18, 0)))
        assertEquals("Isha", PrayerCalculator.getCurrentPrayerName(times, localDate("Asia/Dhaka", 2026, Calendar.DECEMBER, 15, 21, 0)))
    }

    @Test
    fun `relative qibla delta wraps multi-turn headings into minus 180 to 180 range`() {
        assertEquals(-10f, CompassMath.relativeQiblaDelta(qiblaBearing = 0f, trueHeading = 730f), 0.01f)
        assertEquals(10f, CompassMath.relativeQiblaDelta(qiblaBearing = 0f, trueHeading = -730f), 0.01f)
        assertEquals(20f, CompassMath.relativeQiblaDelta(qiblaBearing = 10f, trueHeading = 710f), 0.01f)
        for (heading in -1080..1080 step 17) {
            val delta = CompassMath.relativeQiblaDelta(qiblaBearing = 135f, trueHeading = heading.toFloat())
            assertTrue("Delta $delta out of bounds for heading $heading", delta in -180f..180f)
        }
    }
}

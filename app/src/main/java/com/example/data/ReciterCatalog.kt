package com.example.data

object ReciterCatalog {
    val reciters: List<Reciter> = listOf(
        Reciter(
            id = "ar.alafasy",
            name = "Mishary Rashid Alafasy",
            arabicName = "مشاري راشد العفاسي",
            style = "Murattal • Kuwait",
            bitrateLabel = "128 kbps",
            audioSourceType = Reciter.AudioSourceType.ISLAMIC_NETWORK,
            pathKey = "128/ar.alafasy"
        ),
        Reciter(
            id = "ar.abdulbasitmurattal",
            name = "Abdul Basit 'Abd us-Samad",
            arabicName = "عبد الباسط عبد الصمد",
            style = "Murattal • Egypt",
            bitrateLabel = "192 kbps",
            audioSourceType = Reciter.AudioSourceType.ISLAMIC_NETWORK,
            pathKey = "192/ar.abdulbasitmurattal"
        ),
        Reciter(
            id = "ar.abdurrahmaansudais",
            name = "Abdur-Rahman as-Sudais",
            arabicName = "عبد الرحمن السديس",
            style = "Haramain • Makkah",
            bitrateLabel = "192 kbps",
            audioSourceType = Reciter.AudioSourceType.ISLAMIC_NETWORK,
            pathKey = "192/ar.abdurrahmaansudais"
        ),
        Reciter(
            id = "ar.husary",
            name = "Mahmoud Khalil Al-Husary",
            arabicName = "محمود خليل الحصري",
            style = "Classic Tajweed • Egypt",
            bitrateLabel = "128 kbps",
            audioSourceType = Reciter.AudioSourceType.ISLAMIC_NETWORK,
            pathKey = "128/ar.husary"
        ),
        Reciter(
            id = "ar.mahermuaiqly",
            name = "Maher Al-Muaiqly",
            arabicName = "ماهر المعيقلي",
            style = "Haramain • Makkah",
            bitrateLabel = "128 kbps",
            audioSourceType = Reciter.AudioSourceType.ISLAMIC_NETWORK,
            pathKey = "128/ar.mahermuaiqly"
        ),
        Reciter(
            id = "ar.saoodshuraym",
            name = "Saud Al-Shuraim",
            arabicName = "سعود الشريم",
            style = "Haramain • Makkah",
            bitrateLabel = "64 kbps",
            audioSourceType = Reciter.AudioSourceType.ISLAMIC_NETWORK,
            pathKey = "64/ar.saoodshuraym"
        ),
        Reciter(
            id = "ar.ghamadi",
            name = "Saad Al-Ghamdi",
            arabicName = "سعد الغامدي",
            style = "Murattal • Madinah",
            bitrateLabel = "40 kbps",
            audioSourceType = Reciter.AudioSourceType.EVERY_AYAH,
            pathKey = "Ghamadi_40kbps"
        )
    )

    fun findById(id: String): Reciter =
        reciters.firstOrNull { it.id == id } ?: reciters.first()
}

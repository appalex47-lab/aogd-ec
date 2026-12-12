package app.stylemate.core.model

/** Códigos estables: el `name` de cada enum es el valor guardado en la base de datos (Modelo de datos §3). */
enum class GarmentCategory(val labelEs: String) {
    TOP("Superiores"), BOTTOM("Inferiores"), FULL_BODY("Completas"), OUTERWEAR("Capas exteriores"), FOOTWEAR("Calzado")
}

enum class AccessoryCategory(val labelEs: String) {
    WATCH("Relojes"), BELT("Cinturones"), BAG("Bolsas"), BACKPACK("Mochilas"), GLASSES("Lentes"),
    JEWELRY("Joyería"), SCARF("Bufandas"), CAP("Gorras"), HAT("Sombreros")
}

enum class Availability(val labelEs: String) {
    AVAILABLE("Disponible"), LAUNDRY("En lavandería"), OUT_OF_SEASON("Fuera de temporada"),
    LENT("Prestada"), UNAVAILABLE("No disponible")
}

enum class Source { USER, AI, UNKNOWN }

enum class Pattern(val labelEs: String) {
    SOLID("Liso"), STRIPES("Rayas"), CHECK("Cuadros"), PLAID("Escocés"), DOTS("Lunares"),
    FLORAL("Floral"), GRAPHIC("Gráfico"), PRINT_OTHER("Otro estampado")
}

enum class Material(val labelEs: String) {
    COTTON("Algodón"), LINEN("Lino"), WOOL("Lana"), POLYESTER("Poliéster"), VISCOSE("Viscosa"),
    DENIM("Mezclilla"), LEATHER("Cuero"), SYNTHETIC_LEATHER("Piel sintética"), KNIT("Punto"),
    SILK("Seda"), NYLON("Nailon"), BLEND("Mezcla"), OTHER("Otro")
}

enum class Texture(val labelEs: String) {
    SMOOTH("Lisa"), RIBBED("Acanalada"), KNITTED("Tejida"), ROUGH("Rugosa"), TEXTURED("Texturizada"), SHINY("Brillante")
}

enum class Fit(val labelEs: String) {
    SLIM("Ajustado"), REGULAR("Regular"), RELAXED("Holgado"), OVERSIZE("Oversize")
}

enum class Season(val labelEs: String) { WARM("Calor"), MILD("Entretiempo"), COLD("Frío") }

enum class ClothingProfile(val labelEs: String) {
    TRADITIONAL_MASCULINE("Prendas tradicionalmente masculinas"),
    TRADITIONAL_FEMININE("Prendas tradicionalmente femeninas"),
    MIXED("Mezcla de ambas"),
    NO_PREFERENCE("Sin preferencia"),
    PREFER_NOT_TO_SAY("Prefiero no decir")
}

enum class StyleCode(val labelEs: String) {
    CASUAL("Casual"), SMART_CASUAL("Smart casual"), BUSINESS_CASUAL("Business casual"), EXECUTIVE("Ejecutivo"),
    FORMAL("Formal"), ELEGANT("Elegante"), MINIMALIST("Minimalista"), STREETWEAR("Streetwear"),
    SPORTY("Deportivo"), CLASSIC("Clásico"), CREATIVE("Creativo"), ROMANTIC("Romántico"),
    URBAN("Urbano"), BOHEMIAN("Bohemio"), CONTEMPORARY("Contemporáneo")
}

enum class PhotoKind { ORIGINAL, CATALOG, THUMBNAIL }

enum class HairLength(val labelEs: String) {
    VERY_SHORT("Muy corto"), SHORT("Corto"), MEDIUM("Medio"), LONG("Largo"), VERY_LONG("Muy largo")
}

enum class HairTexture(val labelEs: String) { STRAIGHT("Lacio"), WAVY("Ondulado"), CURLY("Rizado"), COILY("Afro / muy rizado") }

enum class HairHabit(val labelEs: String) {
    LOOSE("Suelto"), TIED("Recogido"), BRAIDED("Trenzado"), SLICKED("Peinado hacia atrás"), TEXTURED("Natural / texturizado")
}

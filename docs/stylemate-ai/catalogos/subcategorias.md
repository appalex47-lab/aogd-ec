# Catálogo de subcategorías v1.0

Catálogo estático versionado (`catalog_version = 1.0.0`, Modelo de datos §7). Fuente de verdad legible por máquina: [`subcategorias.json`](subcategorias.json). Este archivo se genera a partir de él.

Cada subcategoría aporta **valores por defecto** que el motor usa **solo cuando el usuario no confirmó el dato** (Reglas §5.1); si la prenda trae un valor propio (usuario o IA), éste manda. Se marcan como *inferidos* en el desglose.

| Campo | Uso |
| --- | --- |
| `default_formality` | Formalidad inferida (1–5) cuando la prenda no la tiene (Reglas §5.1) |
| `warmth` | Abrigo 0–3 para el criterio de clima (Reglas §7.4) |
| `volume` | Volumen por defecto si la prenda no tiene `fit`; `fit` del usuario lo sustituye (Reglas §8) |
| `length` | Longitud para reglas de proporción (Reglas §8) |
| `tags` | Banderas que activan reglas: `denim`, `dark_denim`, `shorts`, `skirt`, `dress`, `suit`, `pair_set`, `closed`, `open`, `heel`, `boot`, `rain_ok`, `sporty`, `sporty_casual`, `minimal_sneaker` (excepción smart casual, Reglas §5.4), `dress_shoe`, `leather`, `metal`, `knit`, `heavy`, `layer_light`, `light_fabric`, `wind_sensitive`, `sun`, `graphic`, `tailored`, `utility`, `sleeveless` |

Notas de uso:
- El material (p. ej. ante) y el clima (lluvia) se evalúan con los atributos de la prenda, no solo con la subcategoría; `rain_ok` indica que la subcategoría soporta lluvia por diseño.
- `pair_set` marca prendas completas que se tratan como una sola pieza; el motor no las separa.
- Fuera del MVP: corbatas, pajaritas y cinturones ocasionales no están en la lista de accesorios del PRD §10.2; se evaluarán como ampliación del catálogo.
- Agregar o cambiar una subcategoría incrementa `catalog_version`; los códigos publicados son estables y nunca se reutilizan.

## Prendas superiores  (`TOP`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `DRESS_SHIRT` | Camisa de vestir | 4 | 0 | REGULAR | MEDIA | — |
| `OXFORD_SHIRT` | Camisa Oxford | 3 | 0 | REGULAR | MEDIA | — |
| `CASUAL_SHIRT` | Camisa casual | 2 | 0 | REGULAR | MEDIA | — |
| `LINEN_SHIRT` | Camisa de lino | 3 | 0 | REGULAR | MEDIA | light_fabric |
| `DENIM_SHIRT` | Camisa de mezclilla | 2 | 1 | REGULAR | MEDIA | — |
| `POLO` | Polo | 2 | 0 | REGULAR | MEDIA | — |
| `HENLEY` | Henley | 2 | 0 | REGULAR | MEDIA | — |
| `TSHIRT` | Playera | 2 | 0 | REGULAR | MEDIA | — |
| `GRAPHIC_TSHIRT` | Playera gráfica | 1 | 0 | REGULAR | MEDIA | graphic |
| `SPORT_TSHIRT` | Playera deportiva | 1 | 0 | REGULAR | MEDIA | sporty |
| `TANK` | Camiseta sin mangas | 1 | 0 | REGULAR | MEDIA | sleeveless |
| `BLOUSE` | Blusa | 3 | 0 | REGULAR | MEDIA | — |
| `DRESSY_BLOUSE` | Blusa elegante | 4 | 0 | REGULAR | MEDIA | — |
| `TOP_CROP` | Top | 2 | 0 | AJUSTADO | CORTA | — |
| `BODYSUIT` | Body | 3 | 0 | AJUSTADO | MEDIA | — |
| `SWEATER_CREW` | Suéter cuello redondo | 3 | 2 | REGULAR | MEDIA | knit |
| `SWEATER_TURTLE` | Suéter cuello alto | 3 | 2 | AJUSTADO | MEDIA | knit |
| `SWEATER_THIN` | Suéter ligero | 3 | 1 | REGULAR | MEDIA | knit |
| `CARDIGAN` | Cárdigan | 3 | 1 | REGULAR | MEDIA | knit, layer_light |
| `HOODIE` | Sudadera con capucha | 1 | 2 | AMPLIO | MEDIA | sporty_casual |
| `SWEATSHIRT` | Sudadera sin capucha | 2 | 2 | AMPLIO | MEDIA | sporty_casual |
| `VEST_DRESS` | Chaleco de vestir | 4 | 0 | AJUSTADO | MEDIA | layer_light |
| `VEST_KNIT` | Chaleco de punto | 3 | 1 | REGULAR | MEDIA | knit, layer_light |

## Prendas inferiores  (`BOTTOM`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `JEANS` | Jeans | 2 | 1 | REGULAR | LARGA | denim |
| `JEANS_DARK` | Jeans oscuros | 3 | 1 | REGULAR | LARGA | denim, dark_denim |
| `JEANS_SLIM` | Jeans slim | 2 | 1 | AJUSTADO | LARGA | denim |
| `DRESS_PANTS` | Pantalón de vestir | 4 | 1 | REGULAR | LARGA | — |
| `CHINOS` | Chinos | 3 | 1 | REGULAR | LARGA | — |
| `CASUAL_PANTS` | Pantalón casual | 2 | 1 | REGULAR | LARGA | — |
| `LINEN_PANTS` | Pantalón de lino | 3 | 0 | REGULAR | LARGA | light_fabric |
| `PALAZZO` | Pantalón palazzo | 3 | 0 | AMPLIO | LARGA | — |
| `CARGO` | Pantalón cargo | 1 | 1 | AMPLIO | LARGA | utility |
| `JOGGER` | Jogger | 1 | 1 | REGULAR | LARGA | sporty_casual |
| `SPORT_PANTS` | Pantalón deportivo | 1 | 1 | REGULAR | LARGA | sporty |
| `LEGGINGS` | Leggings | 1 | 0 | AJUSTADO | LARGA | sporty_casual |
| `SHORTS` | Shorts | 1 | 0 | REGULAR | CORTA | shorts |
| `BERMUDA` | Bermudas | 2 | 0 | REGULAR | CORTA | shorts |
| `SPORT_SHORTS` | Shorts deportivos | 1 | 0 | REGULAR | CORTA | shorts, sporty |
| `SKIRT_MINI` | Falda mini | 2 | 0 | AJUSTADO | CORTA | skirt |
| `SKIRT_MIDI` | Falda midi | 3 | 0 | REGULAR | MEDIA | skirt |
| `SKIRT_LONG` | Falda larga | 3 | 0 | AMPLIO | LARGA | skirt, wind_sensitive |
| `SKIRT_PENCIL` | Falda lápiz | 4 | 0 | AJUSTADO | MEDIA | skirt |

## Prendas completas  (`FULL_BODY`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `DRESS_CASUAL` | Vestido casual | 2 | 0 | REGULAR | MEDIA | dress |
| `DRESS_DAY` | Vestido de día | 3 | 0 | REGULAR | MEDIA | dress |
| `DRESS_SHIRT_STYLE` | Vestido camisero | 3 | 0 | REGULAR | MEDIA | dress |
| `DRESS_COCKTAIL` | Vestido de coctel | 4 | 0 | AJUSTADO | MEDIA | dress |
| `DRESS_GALA` | Vestido de gala | 5 | 0 | REGULAR | LARGA | dress, wind_sensitive |
| `JUMPSUIT` | Mono | 3 | 0 | REGULAR | LARGA | — |
| `OVERALL` | Overol | 2 | 1 | AMPLIO | LARGA | — |
| `SUIT` | Traje (dos piezas) | 4 | 1 | REGULAR | LARGA | suit, pair_set |
| `TUXEDO` | Esmoquin | 5 | 1 | REGULAR | LARGA | suit, pair_set |
| `DRESS_SET` | Conjunto de vestir | 4 | 1 | REGULAR | MEDIA | pair_set |
| `CASUAL_SET` | Conjunto casual | 2 | 1 | REGULAR | MEDIA | pair_set |
| `SPORT_SET` | Conjunto deportivo | 1 | 1 | REGULAR | MEDIA | pair_set, sporty |

## Capas exteriores  (`OUTERWEAR`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `BLAZER` | Blazer | 4 | 1 | REGULAR | MEDIA | tailored, layer_light |
| `SUIT_JACKET` | Saco de vestir | 4 | 1 | REGULAR | MEDIA | tailored, layer_light |
| `DENIM_JACKET` | Chamarra de mezclilla | 2 | 1 | REGULAR | CORTA | denim, layer_light |
| `LEATHER_JACKET` | Chamarra de cuero | 3 | 2 | REGULAR | CORTA | — |
| `BOMBER` | Chamarra bomber | 2 | 2 | REGULAR | CORTA | — |
| `PUFFER` | Chamarra acolchada | 2 | 3 | AMPLIO | MEDIA | heavy |
| `PUFFER_VEST` | Chaleco acolchado | 2 | 2 | REGULAR | MEDIA | layer_light |
| `WOOL_COAT` | Abrigo de lana | 4 | 3 | REGULAR | LARGA | heavy, tailored |
| `TRENCH` | Gabardina | 4 | 2 | REGULAR | LARGA | rain_ok |
| `RAINCOAT` | Impermeable | 2 | 1 | REGULAR | MEDIA | rain_ok |
| `WINDBREAKER` | Cortavientos | 1 | 1 | REGULAR | MEDIA | sporty, rain_ok |
| `PARKA` | Parka | 2 | 3 | AMPLIO | LARGA | heavy, rain_ok |
| `LONG_CARDIGAN` | Cárdigan largo | 3 | 1 | AMPLIO | LARGA | knit, layer_light |
| `LIGHT_KIMONO` | Kimono ligero | 2 | 0 | AMPLIO | LARGA | layer_light, light_fabric |

## Calzado  (`FOOTWEAR`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `SNEAKERS_SPORT` | Tenis deportivos | 1 | 0 | — | — | sporty, closed |
| `SNEAKERS_CASUAL` | Tenis casuales | 2 | 0 | — | — | closed |
| `SNEAKERS_MINIMAL` | Tenis minimalistas | 3 | 0 | — | — | closed, minimal_sneaker |
| `OXFORD` | Zapatos Oxford | 5 | 0 | — | — | closed, dress_shoe, leather |
| `DERBY` | Zapatos derby | 4 | 0 | — | — | closed, dress_shoe, leather |
| `LOAFERS` | Mocasines | 3 | 0 | — | — | closed, dress_shoe |
| `PUMPS` | Zapatos de salón | 4 | 0 | — | — | closed, heel |
| `HEELS_GALA` | Tacones de gala | 5 | 0 | — | — | heel |
| `FLATS` | Balerinas | 3 | 0 | — | — | closed |
| `ANKLE_BOOTS` | Botines | 3 | 1 | — | — | closed, boot |
| `CASUAL_BOOTS` | Botas casuales | 2 | 2 | — | — | closed, boot |
| `DRESS_BOOTS` | Botas de vestir | 4 | 2 | — | — | closed, boot, dress_shoe |
| `RAIN_BOOTS` | Botas de lluvia | 1 | 1 | — | — | closed, boot, rain_ok |
| `HIKING_BOOTS` | Botas de montaña | 1 | 2 | — | — | closed, boot, sporty, rain_ok |
| `SANDALS_CASUAL` | Sandalias casuales | 1 | 0 | — | — | open |
| `SANDALS_DRESS` | Sandalias de vestir | 4 | 0 | — | — | open, heel |
| `MULES` | Mules | 3 | 0 | — | — | open |
| `ESPADRILLES` | Alpargatas | 2 | 0 | — | — | closed, light_fabric |
| `BOAT_SHOES` | Zapatos náuticos | 2 | 0 | — | — | closed |
| `RUNNING` | Calzado de entrenamiento | 1 | 0 | — | — | closed, sporty |

## Accesorios — Relojes  (`WATCH`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `WATCH_DRESS` | Reloj de vestir | 4 | 0 | — | — | metal |
| `WATCH_CASUAL` | Reloj casual | 2 | 0 | — | — | — |
| `WATCH_SPORT` | Reloj deportivo | 1 | 0 | — | — | sporty |

## Accesorios — Cinturones  (`BELT`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `BELT_DRESS` | Cinturón de vestir | 4 | 0 | — | — | leather, metal |
| `BELT_CASUAL` | Cinturón casual | 2 | 0 | — | — | leather |

## Accesorios — Bolsas  (`BAG`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `CLUTCH` | Clutch | 4 | 0 | — | — | — |
| `HANDBAG` | Bolsa de mano | 3 | 0 | — | — | — |
| `TOTE` | Tote | 2 | 0 | — | — | — |
| `CROSSBODY` | Bolso bandolera | 2 | 0 | — | — | — |
| `BRIEFCASE` | Portafolio | 4 | 0 | — | — | leather |

## Accesorios — Mochilas  (`BACKPACK`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `BACKPACK_URBAN` | Mochila urbana | 2 | 0 | — | — | — |
| `BACKPACK_SPORT` | Mochila deportiva | 1 | 0 | — | — | sporty |

## Accesorios — Lentes  (`GLASSES`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `SUNGLASSES` | Lentes de sol | 2 | 0 | — | — | — |
| `EYEGLASSES` | Lentes de vista | 3 | 0 | — | — | — |

## Accesorios — Joyería  (`JEWELRY`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `NECKLACE` | Collar | 3 | 0 | — | — | metal |
| `EARRINGS` | Aretes | 3 | 0 | — | — | metal |
| `BRACELET` | Pulsera | 2 | 0 | — | — | metal |
| `RING` | Anillo | 3 | 0 | — | — | metal |

## Accesorios — Bufandas  (`SCARF`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `SCARF_WOOL` | Bufanda de lana | 3 | 2 | — | — | — |
| `SCARF_LIGHT` | Bufanda ligera / pañuelo | 2 | 0 | — | — | — |

## Accesorios — Gorras y gorros  (`CAP`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `CAP_CASUAL` | Gorra casual | 2 | 0 | — | — | sun |
| `CAP_SPORT` | Gorra deportiva | 1 | 0 | — | — | sporty, sun |
| `BEANIE` | Gorro de lana | 1 | 2 | — | — | — |

## Accesorios — Sombreros  (`HAT`)

| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| `HAT_DRESS` | Sombrero de vestir | 4 | 0 | — | — | sun |
| `HAT_STRAW` | Sombrero de paja | 2 | 0 | — | — | sun, wind_sensitive |

# StyleMate AI — Android (Fase 1)

Asesor de imagen personal y guardarropa digital. Local y offline-first: la Fase 1 no envía nada fuera del teléfono.

## Módulos
- `core/model`: Kotlin puro (JVM). Enums, `Attr<T>` (procedencia USER/AI/UNKNOWN), color CIELAB, catálogo de subcategorías, validadores y editor de prendas. **32 pruebas JVM.**
- `core/data`: Room (v1), triggers de integridad (`SchemaTriggers`), `PhotoStore` (fotos privadas, EXIF fuera), repositorios.
- `app`: Compose + Hilt + CameraX. Onboarding, armario, alta/edición/detalle de prenda, papelera de 7 días, perfil.

## Estado de verificación
| Módulo | Estado |
|---|---|
| `core:model` | Compilado y probado (32 pruebas, 0 fallos) |
| `core:data` | Compila (APK debug generado); sin pruebas ejecutadas |
| `app` | Compila; **nunca ejecutada en un teléfono ni emulador** |

Las versiones de `gradle/libs.versions.toml` no se han probado contra una compilación real; pueden requerir ajustes.

## Cómo abrirlo
1. Android Studio (Ladybug o más reciente), JDK 17.
2. Abrir la carpeta `stylemate-android/`.
3. `./gradlew :core:model:test` y luego `./gradlew :app:assembleDebug`.
4. Pruebas instrumentadas de BD: `./gradlew :core:data:connectedAndroidTest`.

## Fase 2 (motor de outfits)
- `core/model/.../engine`: motor local y determinista (filtros duros + 8 criterios con los pesos del PRD, modulador de ánimo ±0.10, atrevimiento, selección diversa, sustitución de pieza, explicación por plantilla). **61 pruebas JVM**, incluidos los casos de referencia G-01…G-16 y G-20 (ver `docs/stylemate-ai/REGLAS_ESTILISMO_v1.0.md`, «Hallazgos de la implementación»).
- `core/data`: migración 1→2 (tablas `outfit` y `outfit_item`), verificada contra el esquema exportado por Room y aplicada sobre un SQLite real; `OutfitRepository`.
- `app`: pestaña **Crear** (ocasión, ánimo, atrevimiento, clima manual, propuestas, «¿Por qué?», cambiar una pieza, guardar / «lo usaré hoy», regenerar) y pestaña **Outfits**.
- Sin verificar en dispositivo: pantallas, guardado de outfits y la migración en Room real. Pendiente: calendario.

## Fase 3 (clima, aprendizaje, peinados, panel de estilistas)
- **Clima automático** (Crear → clima): consentimiento + ubicación aproximada → Open-Meteo. Es lo único que sale del teléfono; se puede desactivar en Perfil.
- **Aprendizaje:** califica outfits guardados (Me encanta / Me gusta / Cambiaría algo / No me gusta, con motivo). Pesa poco, decae con el tiempo y nunca excluye prendas.
- **Peinados:** datos de cabello opcionales en Perfil; cada propuesta sugiere peinados viables.
- **Panel de revisión** (Perfil → Para estilistas): califica propuestas, ve la correlación con el motor y exporta CSV.
- Base de datos v3 (migración 2→3). Sin verificar en dispositivo; el clima no se probó contra el servicio real. `SaveGarmentTest` (Robolectric) sigue sin correr: el entorno no puede bajar el JAR de Android que necesita.

## Módulo fotográfico (recorte automático) — primera entrega
- Cámara o galería → **procesamiento local** (orientación, calidad, segmentación, refinado, recorte, lienzo 1024 con transparencia) → pantalla de revisión (original vs. preparada, avisos en lenguaje claro) → formulario de prenda.
- La original se conserva siempre; la procesada se guarda como foto "catálogo" y la miniatura sale de ella. Sin migración de base de datos.
- Proveedores intercambiables (`GarmentSegmentationProvider`): ML Kit Subject Segmentation (beta, Play services) y uno clásico por color de fondo como respaldo. Si ninguno da un resultado fiable, se conserva solo la foto y se dice.
- **Falta:** pantalla "Agregar prendas" y captura por lotes con WorkManager, corrección manual del recorte, selección entre varias prendas, accesorios, y todas las pruebas con fotos reales (ver `docs/stylemate-ai/PRUEBAS_FOTOS_v1.0.md`). Los umbrales de calidad son iniciales. No probado en teléfono.

## Pendiente de la Fase 1
_(nada pendiente de la Fase 1 salvo probar todo en dispositivo)_

Hecho (sin probar en dispositivo): recuperación de borrador de prenda (aviso en Armario), accesorios (pestaña Accesorios dentro de Armario: alta con foto, edición, papelera de 7 días), respaldo `.stylemate` (ZIP con manifiesto, base y fotos), restauración que se aplica al reabrir la app, y verificador de integridad, todo en Perfil → Mis datos.

Documentos de referencia: `../docs/stylemate-ai/`.

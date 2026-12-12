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

## Pendiente de la Fase 1
_(nada pendiente de la Fase 1 salvo probar todo en dispositivo)_

Hecho (sin probar en dispositivo): recuperación de borrador de prenda (aviso en Armario), accesorios (pestaña Accesorios dentro de Armario: alta con foto, edición, papelera de 7 días), respaldo `.stylemate` (ZIP con manifiesto, base y fotos), restauración que se aplica al reabrir la app, y verificador de integridad, todo en Perfil → Mis datos.

Documentos de referencia: `../docs/stylemate-ai/`.

# STYLEMATE AI — Documento maestro de producto, requerimientos y arquitectura funcional

- **Versión:** 1.0
- **Estado:** Propuesta base para aprobación
- **Plataforma inicial:** Android
- **Nombre provisional:** StyleMate AI
- **Tipo de producto:** Asesor de imagen personal y armario digital inteligente
- **Público objetivo:** Hombres y mujeres
- **Modelo de almacenamiento:** Local, offline-first
- **Idioma inicial:** Español
- **Región inicial de referencia:** México
- **Resguardado:** 2026-12-12 (texto íntegro del PRD recibido del usuario). Antecedente: [concepto-producto.md](concepto-producto.md)

> **Decisiones de arquitectura que enmarcan el documento (aclaración del autor):**
> - El armario, las fotografías, los perfiles y las combinaciones guardadas son **locales al teléfono**.
> - La IA puede reconocer prendas, pero el envío de fotografías a servicios externos es **opcional, transparente y autorizado** por el usuario.
> - Se distingue el **motor de estilismo** (reglas verificables de compatibilidad y disponibilidad) de la **IA** (reconoce, interpreta y explica). La IA no puede inventar prendas ni modificar las decisiones del usuario.
> - Resumen de portada: Plataforma Android · Almacenamiento local / offline-first · Público hombres y mujeres · Visualización con fotografías reales. Subtítulo: *Personal Image & Digital Wardrobe Assistant*.
> - Versión de resguardo actualizada: 2026-12-12 (segunda entrega del texto, con las secciones 26 y 27).

---

## 1. VISIÓN DEL PRODUCTO

StyleMate AI será una aplicación móvil de asesoría de imagen personal que permitirá a las personas digitalizar su guardarropa, conocer sus prendas y recibir propuestas de outfits completos a partir de sus propias prendas.

La aplicación combinará visión artificial, reglas profesionales de estilismo, análisis de color, información contextual y preferencias personales.

Su propósito es resolver una pregunta cotidiana:

> ¿Qué me pongo hoy y cómo puedo combinar lo que ya tengo para verme bien de acuerdo con lo que voy a hacer, cómo me siento y las condiciones del día?

La aplicación deberá comportarse como un asesor de imagen personal que conoce el guardarropa del usuario, comprende sus preferencias y aprende progresivamente de sus decisiones.

### 1.1 Propuesta de valor

- Digitalizar el guardarropa sin tener que catalogar manualmente todas las prendas.
- Identificar prendas, colores, patrones y características.
- Generar combinaciones coherentes y utilizables.
- Recomendar outfits según ocasión, clima, actividad y estado de ánimo.
- Sugerir calzado, accesorios y peinados.
- Aprender de las preferencias y elecciones del usuario.
- Aprovechar mejor la ropa disponible.
- Reducir el tiempo que una persona dedica diariamente a decidir qué vestir.

### 1.2 Principios de producto

1. El armario real es la fuente de verdad.
2. Ningún outfit debe recomendar prendas que el usuario no tenga, salvo que solicite inspiración o compras.
3. La compatibilidad debe evaluarse mediante reglas de estilismo, no únicamente mediante generación de IA.
4. El usuario siempre podrá modificar, sustituir o rechazar una recomendación.
5. La aplicación debe funcionar sin conexión para consultar el armario y los outfits guardados.
6. Las fotografías y los datos personales se almacenarán localmente.
7. El usuario controla su estilo; la aplicación recomienda, no impone.
8. La experiencia debe funcionar para diferentes identidades, expresiones y preferencias de vestimenta.
9. Las recomendaciones deben ser explicables.
10. La aplicación debe aprender de las elecciones sin convertir preferencias temporales en reglas permanentes.

---

## 2. OBJETIVOS Y RESULTADOS ESPERADOS

### 2.1 Objetivos principales

- Construir un armario digital estructurado.
- Reducir el esfuerzo de registro de prendas mediante reconocimiento automático.
- Generar propuestas de outfits completas y coherentes.
- Adaptar las recomendaciones al contexto del usuario.
- Ofrecer una experiencia visual atractiva y fácil de utilizar.
- Crear un perfil de estilo que mejore con el uso.

### 2.2 Indicadores de producto

| Indicador | Qué mide |
| --- | --- |
| Prendas registradas | Tamaño del armario digital |
| Tiempo de registro | Facilidad para digitalizar ropa |
| Precisión de identificación | Calidad del reconocimiento |
| Outfits generados | Utilización del motor |
| Outfits guardados | Aceptación de propuestas |
| Outfits utilizados | Utilidad en la vida real |
| Tasa de modificación | Qué tanto debe ajustar el usuario |
| Tasa de rechazo | Relevancia de las recomendaciones |
| Tiempo para obtener un outfit | Rapidez de la experiencia |
| Uso recurrente | Valor continuo de la aplicación |

Los objetivos numéricos de estos indicadores deberán establecerse después de probar el MVP con usuarios reales. No se deben presentar objetivos de precisión como resultados ya demostrados.

---

## 3. ALCANCE DEL PRODUCTO

### 3.1 Alcance del MVP

El MVP deberá permitir que una persona pueda:

1. Crear un perfil personal.
2. Registrar sus preferencias básicas.
3. Fotografiar prendas.
4. Identificar automáticamente sus características cuando el servicio de reconocimiento esté disponible.
5. Corregir o completar los datos manualmente.
6. Consultar y administrar su armario.
7. Registrar zapatos y accesorios.
8. Indicar el estado de ánimo y la ocasión.
9. Incorporar información meteorológica.
10. Generar entre tres y cinco propuestas de outfits.
11. Consultar las prendas que forman cada propuesta.
12. Recibir sugerencias de accesorios, calzado y peinados.
13. Cambiar prendas individuales.
14. Guardar favoritos.
15. Calificar las propuestas.
16. Consultar outfits guardados sin conexión.

### 3.2 Funcionalidades posteriores al MVP

- Sincronización entre dispositivos.
- Cuentas y perfiles familiares.
- Probador virtual con modelos humanos.
- Análisis avanzado de colorimetría.
- Análisis de proporciones corporales.
- Modo maleta y planificación de viajes.
- Calendario inteligente de outfits.
- Recomendaciones de compra.
- Análisis de tendencias.
- Integración con tiendas.
- Reconocimiento avanzado de etiquetas de composición.
- Recomendaciones de cuidado de prendas.

### 3.3 Funcionalidades excluidas del MVP

- Red social de outfits.
- Publicación pública de fotografías.
- Marketplace.
- Compras integradas.
- Suscripciones obligatorias.
- Generación de prendas ficticias como si pertenecieran al usuario.
- Probador virtual fotorrealista.
- Diagnóstico corporal o de imagen.
- Sincronización obligatoria con servicios en la nube.

---

## 4. ARQUITECTURA DE NAVEGACIÓN

La aplicación tendrá cinco secciones principales.

### 4.1 Navegación principal

**Inicio**
- Recomendación del día.
- Clima.
- Acceso rápido a generar outfit.
- Últimos outfits guardados.

**Armario**
- Todas las prendas.
- Categorías.
- Calzado.
- Accesorios.
- Filtros.
- Registro y edición.

**Crear outfit**
- Estado de ánimo.
- Ocasión.
- Actividad.
- Formalidad.
- Clima.
- Preferencias.
- Generación de propuestas.

**Mis outfits**
- Favoritos.
- Historial.
- Outfits guardados.
- Combinaciones utilizadas.

**Mi perfil**
- Preferencias de estilo.
- Perfil de vestimenta.
- Preferencias de color.
- Características de cabello.
- Configuración.
- Privacidad y almacenamiento.

---

## 5. MÓDULO 1: PERFIL PERSONAL

### 5.1 Objetivo

Crear un perfil que permita personalizar las recomendaciones sin obligar al usuario a proporcionar información innecesaria.

### 5.2 Datos del perfil

| Campo | Tipo | Obligatorio |
| --- | --- | --- |
| Nombre o alias | Texto | No |
| Perfil de vestimenta | Selección adaptable | Sí |
| Edad o rango de edad | Opcional | No |
| Preferencias de estilo | Selección múltiple | Sí |
| Colores favoritos | Selección múltiple | No |
| Colores que evita | Selección múltiple | No |
| Ajuste preferido | Selección | No |
| Nivel de comodidad | Selección | No |
| Tipo de cabello | Selección | No |
| Largo del cabello | Selección | No |
| Preferencia de peinados | Selección | No |

El perfil de vestimenta no debe limitar la selección de prendas. Las categorías de ropa serán accesibles independientemente de la opción elegida.

### 5.3 Estilos disponibles

Casual, Smart casual, Business casual, Ejecutivo, Formal, Elegante, Minimalista, Streetwear, Deportivo, Clásico, Creativo, Romántico, Urbano, Bohemio, Contemporáneo.

El usuario podrá seleccionar varios estilos y asignar preferencias.

### 5.4 Criterios de aceptación

- El usuario puede completar el perfil sin proporcionar datos opcionales.
- Puede editar todas sus preferencias.
- Puede seleccionar múltiples estilos.
- El perfil no restringe las prendas que puede registrar.
- Los cambios deben reflejarse en las siguientes recomendaciones.

---

## 6. MÓDULO 2: ARMARIO DIGITAL

### 6.1 Objetivo

Digitalizar y organizar las prendas disponibles del usuario. Este módulo constituye la base de información de toda la aplicación.

### 6.2 Categorías

- **Prendas superiores:** camisas, playeras, polos, blusas, suéteres, sudaderas, chalecos, tops.
- **Prendas inferiores:** jeans, pantalones, shorts, faldas, leggings.
- **Prendas completas:** vestidos, monos, trajes, conjuntos.
- **Capas exteriores:** chamarras, sacos, blazers, abrigos, gabardinas, chalecos exteriores.
- **Calzado:** tenis, zapatos formales, mocasines, botas, sandalias, calzado deportivo.
- **Accesorios:** relojes, cinturones, bolsas, mochilas, lentes, joyería, bufandas, gorras, sombreros.

### 6.3 Flujo de registro de prendas

1. El usuario selecciona agregar prenda.
2. Abre la cámara o galería.
3. Fotografía o selecciona una imagen.
4. La aplicación analiza la imagen.
5. Presenta una clasificación sugerida.
6. El usuario confirma o corrige.
7. Completa los datos que falten.
8. Guarda la prenda.
9. La prenda aparece en el armario.

### 6.4 Datos de cada prenda

| Campo | Descripción |
| --- | --- |
| ID | Identificador único |
| Fotografía | Imagen original |
| Fotografía de catálogo | Imagen recortada opcional |
| Categoría | Tipo general |
| Subcategoría | Tipo específico |
| Color principal | Color dominante |
| Colores secundarios | Colores adicionales |
| Patrón | Liso, rayas, cuadros, estampado |
| Material | Algodón, lino, lana, poliéster, etc. |
| Composición | Porcentaje de fibras, si se conoce |
| Textura | Lisa, tejida, rugosa, etc. |
| Corte | Slim, regular, oversize, etc. |
| Formalidad | Casual a formal |
| Temporada | Calor, frío, entretiempo |
| Estado | Disponible, lavandería, guardada |
| Favorita | Sí / No |
| Frecuencia de uso | Registro progresivo |
| Notas | Texto libre |

Cada atributo deberá manejar tres estados de procedencia:

- Confirmado por el usuario.
- Identificado por IA.
- Estimado o desconocido.

La aplicación nunca deberá presentar una composición textil estimada visualmente como un dato confirmado.

### 6.5 Identificación automática

La IA podrá identificar: tipo de prenda, categoría, color, colores secundarios, patrón, textura visual, corte aproximado y nivel de formalidad estimado.

La composición del material deberá obtenerse preferentemente mediante información del usuario o lectura de etiqueta.

### 6.6 Corrección manual

El usuario podrá cambiar la categoría, modificar el color, cambiar el material, añadir detalles, editar el nombre, eliminar la prenda y sustituir la fotografía.

La corrección manual siempre tendrá prioridad sobre la identificación automática.

### 6.7 Disponibilidad

Estados: Disponible, En lavandería, Fuera de temporada, Prestada, No disponible.

El motor de outfits únicamente utilizará prendas disponibles, salvo que el usuario cambie expresamente el filtro.

### 6.8 Criterios de aceptación

- Se pueden registrar prendas mediante cámara y galería.
- La clasificación se puede corregir.
- Los campos desconocidos no bloquean el registro.
- Cada prenda tiene identificador único.
- La fotografía permanece asociada a su registro.
- Se puede editar y eliminar una prenda.
- Las prendas no disponibles se excluyen de las recomendaciones.
- Los datos permanecen después de cerrar y abrir la aplicación.
- El usuario puede navegar por el armario sin conexión.

---

## 7. MÓDULO 3: GENERADOR INTELIGENTE DE OUTFITS

### 7.1 Objetivo

Construir combinaciones completas y visualmente coherentes utilizando las prendas disponibles. Este módulo es el núcleo funcional de StyleMate AI.

### 7.2 Variables de entrada

**Contextuales:** estado de ánimo, ocasión, actividad, horario, formalidad, clima, temperatura, lluvia, viento.

**Personales:** estilos favoritos, colores preferidos, colores evitados, preferencia de ajuste, comodidad, nivel de experimentación.

**Del armario:** prendas disponibles, calzado disponible, accesorios disponibles, materiales, colores, cortes, historial de uso.

### 7.3 Selección de estado de ánimo

Opciones iniciales: Seguro, Relajado, Elegante, Energético, Creativo, Atrevido, Profesional, Romántico, Minimalista.

El usuario podrá seleccionar también cómo desea proyectarse. Ejemplo: estado de ánimo *relajado* + imagen deseada *elegante* → el sistema debe buscar un outfit cómodo, pero con una apariencia sofisticada.

### 7.4 Selección de ocasión

Trabajo, Oficina, Reunión, Entrevista, Cita, Salida casual, Cena, Fiesta, Boda, Evento formal, Viaje, Actividad deportiva, Actividad al aire libre, Uso cotidiano, Personalizada.

### 7.5 Nivel de experimentación

- **Conservador:** prioriza combinaciones conocidas, reduce contrastes arriesgados, prioriza prendas favoritas.
- **Equilibrado:** introduce nuevas combinaciones, mantiene coherencia estética, experimenta moderadamente.
- **Atrevido:** propone combinaciones menos habituales, explora contrastes, introduce accesorios y colores distintos.

### 7.6 Composición del outfit

Un outfit podrá contener: prenda superior, prenda inferior, prenda completa (cuando corresponda), capa exterior, calzado, accesorios y peinado recomendado.

Las categorías deberán ser flexibles para contemplar diferentes tipos de vestimenta. No se debe obligar a todas las propuestas a incluir una prenda superior e inferior separadas.

### 7.7 Motor de compatibilidad

**Primera etapa: filtros obligatorios**
- Disponibilidad de prendas.
- Compatibilidad básica de categorías.
- Restricciones de ocasión.
- Condiciones climáticas.
- Exclusiones personales.
- Combinaciones físicamente imposibles.

**Segunda etapa: puntuación de estilismo** (ponderaciones iniciales)

| Criterio | Peso |
| --- | --- |
| Coherencia de colores | 20% |
| Adecuación a la ocasión | 20% |
| Coherencia de estilo | 15% |
| Compatibilidad de materiales y texturas | 10% |
| Proporciones y cortes | 10% |
| Adaptación al clima | 10% |
| Preferencias personales | 10% |
| Variedad respecto al historial | 5% |
| **Total** | **100%** |

Estas ponderaciones son parámetros iniciales configurables, no verdades universales. Deberán calibrarse con pruebas de estilismo y usuarios.

Los filtros obligatorios no podrán compensarse mediante una puntuación elevada.

### 7.8 Generación de propuestas

Entre tres y cinco alternativas cuando exista suficiente variedad en el armario. Cada propuesta tendrá: nombre del estilo, imagen compuesta, prendas utilizadas, combinación de colores, calzado, accesorios, peinado sugerido, nivel de formalidad, adecuación climática y explicación de la recomendación.

Si el armario no tiene suficientes prendas compatibles, deberá explicar la limitación y ofrecer las alternativas válidas disponibles. No deberá generar combinaciones ficticias para completar artificialmente el número de propuestas.

### 7.9 Sustitución individual

El usuario podrá seleccionar una prenda y solicitar otra camisa, otro pantalón, otro calzado, otro accesorio u otra capa exterior. La aplicación deberá conservar el resto del outfit siempre que la nueva prenda sea compatible.

### 7.10 Criterios de aceptación

- Los outfits se generan con prendas registradas.
- No se utilizan prendas no disponibles.
- Se respetan las restricciones obligatorias.
- Se pueden generar varias propuestas diferentes.
- Cada propuesta muestra sus prendas reales.
- Se puede sustituir una sola prenda.
- Se puede guardar o descartar una combinación.
- Las propuestas tienen explicación.
- La aplicación informa cuando no existe suficiente variedad.
- El usuario puede modificar cualquier combinación.

---

## 8. MÓDULO 4: CLIMA Y CONTEXTO

### 8.1 Objetivo

Adaptar las propuestas a las condiciones ambientales reales.

### 8.2 Información meteorológica

Temperatura actual, máxima y mínima, sensación térmica, probabilidad de lluvia, humedad, velocidad del viento, condiciones generales.

### 8.3 Reglas de adaptación

- Temperaturas elevadas: priorizar prendas ligeras.
- Temperaturas bajas: considerar capas.
- Lluvia: evitar calzado y materiales poco adecuados.
- Viento: considerar prendas exteriores.
- Cambios de temperatura: recomendar capas removibles.

La aplicación deberá distinguir entre información meteorológica disponible y estimaciones.

### 8.4 Ubicación

El usuario podrá compartir ubicación, introducir una ciudad manualmente o consultar el clima sin activar permisos de ubicación. La ubicación no deberá almacenarse permanentemente sin necesidad.

### 8.5 Funcionamiento sin conexión

El armario y las recomendaciones guardadas estarán disponibles offline. El clima se mostrará como información no actualizada cuando no exista conexión, indicando la hora de la última consulta.

---

## 9. MÓDULO 5: COLORIMETRÍA Y ESTILISMO

### 9.1 Objetivo

Aplicar principios de asesoría de imagen para mejorar las combinaciones.

### 9.2 Armonías cromáticas

Monocromática, Análoga, Complementaria, Complementaria dividida, Triádica, Neutros con acentos, Tonal.

### 9.3 Atributos de color

Temperatura, saturación, luminosidad, contraste, intensidad.

### 9.4 Análisis de prendas

El sistema deberá detectar los colores dominantes y secundarios. Los colores deberán almacenarse como valores normalizados para permitir comparaciones consistentes.

### 9.5 Colorimetría personal

La colorimetría personal avanzada será posterior al MVP. Podrá incorporar subtono de piel, contraste natural, colores que favorecen y preferencias de paleta.

No se deberán inferir características personales sensibles ni presentar análisis de color como diagnóstico objetivo.

### 9.6 Reglas de estilismo

El motor deberá considerar: equilibrio de volúmenes, proporciones, contraste entre prendas, texturas, formalidad, siluetas, coherencia de accesorios y adecuación del calzado.

El usuario podrá desactivar recomendaciones basadas en preferencias de proporciones o silueta.

---

## 10. MÓDULO 6: ACCESORIOS, CALZADO Y PEINADOS

### 10.1 Objetivo

Completar cada outfit con elementos que mejoren su coherencia.

### 10.2 Accesorios

Relojes, cinturones, bolsas, mochilas, lentes, joyería, bufandas, sombreros, gorras.

### 10.3 Calzado

Las recomendaciones deberán considerar: ocasión, formalidad, clima, color, material, comodidad y compatibilidad estética.

### 10.4 Peinados

El perfil podrá contener: largo del cabello, textura, tipo de peinado habitual, preferencias y fotografías de referencia opcionales.

Las propuestas podrán incluir: natural, texturizado, pulido, recogido, ondulado, liso, formal, casual.

La recomendación deberá respetar las características y preferencias proporcionadas. No deberá inventar un tipo de cabello ni asumir características que no se hayan indicado.

Los peinados serán sugerencias descriptivas en el MVP, no simulaciones de cambio de apariencia.

### 10.5 Criterios de aceptación

- Los accesorios se seleccionan del inventario disponible.
- Las sugerencias respetan la ocasión.
- El calzado es compatible con el contexto.
- Los peinados consideran las preferencias registradas.
- Los accesorios son opcionales.
- El usuario puede eliminar cualquier complemento.

---

## 11. MÓDULO 7: APRENDIZAJE Y PREFERENCIAS

### 11.1 Objetivo

Mejorar progresivamente las recomendaciones utilizando las decisiones del usuario.

### 11.2 Retroalimentación

Cada outfit podrá recibir: Me encanta, Me gusta, Cambiaría algo, No me gusta, Ya lo utilicé.

### 11.3 Aprendizaje

El sistema deberá registrar: colores frecuentemente seleccionados, prendas favoritas, estilos aceptados, combinaciones rechazadas, tipos de calzado preferidos, accesorios recurrentes y combinaciones utilizadas.

### 11.4 Reglas

- Un rechazo no deberá eliminar una prenda del armario.
- Una preferencia temporal no debe convertirse en una regla permanente.
- El usuario podrá modificar su perfil.
- El historial no deberá penalizar automáticamente las prendas favoritas.
- El usuario podrá eliminar su historial.

### 11.5 Historial de uso

La aplicación permitirá marcar una combinación como utilizada y registrar su fecha. El sistema podrá utilizar esta información para reducir repeticiones recientes.

---

## 12. MÓDULO 8: MIS OUTFITS

### 12.1 Objetivo

Conservar las combinaciones preferidas y permitir su consulta posterior.

### 12.2 Funcionalidades

Guardar outfits, eliminar favoritos, consultar historial, duplicar una combinación, editar una combinación guardada, marcar como utilizada, consultar los detalles de cada prenda.

### 12.3 Clasificación

Favoritos, Trabajo, Casual, Formal, Eventos, Viajes, Otros.

### 12.4 Criterios de aceptación

- Los outfits guardados persisten.
- Cada outfit conserva referencias a las prendas originales.
- La eliminación de una prenda no debe generar errores al consultar el historial.
- Las referencias a prendas eliminadas deberán mostrarse como elementos no disponibles, sin reconstruirlas artificialmente.

---

## 13. EXPERIENCIA DE USUARIO Y PANTALLAS

### 13.1 Onboarding

1. Bienvenida. 2. Explicación de la aplicación. 3. Perfil básico. 4. Preferencias de estilo. 5. Preferencias de vestimenta. 6. Permisos opcionales. 7. Primer registro de prendas.

El usuario podrá saltar los datos opcionales y completar el perfil posteriormente.

### 13.2 Inicio

Saludo personalizado, fecha, clima, acceso a crear outfit, recomendación destacada, últimos outfits, acceso al armario.

### 13.3 Armario

Buscador, filtros, categorías, rejilla de fotografías, botón de agregar, contador de prendas.

### 13.4 Registro de prenda

Cámara, galería, vista previa, resultado de identificación, formulario editable, confirmación.

### 13.5 Crear outfit

Estado de ánimo, imagen deseada, ocasión, actividad, formalidad, clima, experimentación, preferencias adicionales.

### 13.6 Resultados

Cada propuesta deberá mostrar: fotografía o composición de las prendas, nombre, detalle de las piezas, paleta cromática, accesorios, calzado, peinado, explicación, botón guardar, botón modificar.

### 13.7 Detalle de outfit

Consultar cada prenda, cambiar prendas, ver alternativas, calificar, guardar, marcar como utilizado.

### 13.8 Perfil y configuración

Datos personales, estilos, preferencias, peinados, privacidad, almacenamiento, exportación y respaldo, eliminación de datos.

---

## 14. ARQUITECTURA TÉCNICA

### 14.1 Tecnología base

| Capa | Tecnología |
| --- | --- |
| Lenguaje | Kotlin |
| Interfaz | Jetpack Compose |
| Arquitectura Android | MVVM |
| Persistencia | Room / SQLite |
| Preferencias | DataStore |
| Imágenes | Almacenamiento privado local |
| Cámara | CameraX |
| Selección de imágenes | Android Photo Picker |
| Procesamiento | Kotlin Coroutines |
| Tareas en segundo plano | WorkManager |
| Inyección de dependencias | Hilt |
| Clima | API externa configurable |
| Reconocimiento IA | Servicio multimodal opcional |
| Pruebas | JUnit, Compose UI Tests e instrumentadas |

Se utilizarán versiones estables compatibles entre sí al iniciar el desarrollo.

### 14.2 Arquitectura por capas

- **Presentación:** pantallas, componentes visuales, navegación, estados, ViewModels.
- **Dominio:** casos de uso, reglas de negocio, compatibilidad de prendas, motor de outfits, evaluación de recomendaciones.
- **Datos:** repositorios, base de datos, almacenamiento de fotografías, preferencias, servicios externos.

### 14.3 Módulos de software

app, core, core-ui, core-database, core-image, core-design, feature-onboarding, feature-profile, feature-wardrobe, feature-garments, feature-outfit-builder, feature-outfit-results, feature-favorites, feature-history, feature-settings, domain-styling, domain-recommendations, data-weather, data-ai.

Los módulos podrán agruparse durante la primera implementación para evitar complejidad innecesaria, pero sus responsabilidades deberán mantenerse separadas.

### 14.4 Persistencia local

Room será la fuente principal de información estructurada. Las fotografías se almacenarán en el almacenamiento privado de la aplicación, no como archivos binarios dentro de la base de datos. Room conservará sus rutas internas y metadatos. DataStore guardará preferencias de aplicación y configuración.

### 14.5 Funcionamiento offline-first

Sin internet: abrir el armario, consultar/editar/eliminar prendas, consultar outfits guardados, consultar preferencias, generar outfits con el motor local (si el conjunto de reglas y datos está disponible).

Requerirán conexión (salvo alternativa local): reconocimiento avanzado de imágenes mediante servicio externo, consulta meteorológica actualizada, procesamiento generativo remoto.

Si falla la conexión, la aplicación no deberá perder datos ni bloquear las funciones locales.

---

## 15. ARQUITECTURA DE INTELIGENCIA ARTIFICIAL

### 15.1 Principio fundamental

La IA no será responsable de decidir libremente qué prendas existen o cuáles puede utilizar el usuario. La base de datos del armario será la fuente de verdad.

### 15.2 Reconocimiento visual

Entrada: fotografía y contexto opcional.

Salida estructurada: categoría, subcategoría, color, colores secundarios, patrón, textura visual, corte aproximado, confianza por atributo.

El resultado deberá incluir campos desconocidos cuando no haya evidencia suficiente.

### 15.3 Validación

La respuesta de IA deberá: validarse contra un esquema de datos; rechazar categorías inválidas; permitir campos incompletos; conservar los valores confirmados por el usuario; no escribir directamente en la base de datos sin confirmación cuando se trate de datos inciertos.

### 15.4 Privacidad del reconocimiento

El reconocimiento podrá realizarse mediante servicio remoto con consentimiento explícito. Condiciones:

- Avisar que la imagen será transmitida.
- Enviar únicamente las imágenes necesarias.
- No almacenar fotografías en el proveedor por defecto cuando exista una opción contractual y técnica de no retención.
- No incluir datos personales innecesarios.
- Permitir continuar manualmente si el usuario no autoriza el envío.

Las credenciales de servicios externos nunca se incluirán directamente en el APK. Un servicio remoto que requiera credenciales secretas necesitará una capa de servidor segura; no se debe simular seguridad almacenando claves privadas en el dispositivo.

### 15.5 Motor de recomendaciones (híbrido)

- **Reglas deterministas:** categorías compatibles, disponibilidad, restricciones, ocasión, clima, preferencias explícitas.
- **Puntuación:** color, estilo, proporciones, materiales, formalidad, historial.
- **IA generativa:** explicaciones, interpretación de preferencias en lenguaje natural, sugerencias descriptivas de peinados, variaciones de estilo.

La IA no podrá modificar la composición final sin pasar nuevamente por las reglas de validación.

### 15.6 Generación visual

En el MVP se utilizarán fotografías reales de las prendas registradas. La aplicación construirá composiciones visuales mediante recorte, organización por capas y presentación en tarjetas.

No se utilizarán imágenes generadas artificialmente como sustituto de fotografías reales de prendas. No se prometerá una simulación de cómo se verá físicamente una persona usando las prendas.

---

## 16. MODELO DE DATOS

- **UserProfile:** id, displayName, clothingPreferences, preferredStyles, preferredColors, excludedColors, fitPreferences, comfortPreferences, hairPreferences, createdAt, updatedAt.
- **Garment:** id, name, category, subcategory, primaryColor, secondaryColors, pattern, material, composition, texture, fit, formality, season, availability, isFavorite, imagePath, createdAt, updatedAt.
- **GarmentAttribute:** id, garmentId, attributeName, value, confidence, source, isUserConfirmed.
- **Accessory:** id, name, category, color, material, availability, imagePath.
- **Outfit:** id, name, occasion, mood, desiredImage, formality, experimentationLevel, compatibilityScore, explanation, createdAt, isFavorite, usedAt.
- **OutfitItem:** id, outfitId, garmentId, role, displayOrder.
- **StyleFeedback:** id, outfitId, rating, feedbackType, createdAt.
- **WeatherSnapshot:** id, locationLabel, temperature, feelsLike, precipitationProbability, windSpeed, fetchedAt.
- **HairRecommendation:** id, outfitId, hairstyle, description, suitabilityReason.
- **AppPreferences:** id, theme, language, privacySettings, weatherSettings, aiSettings.

Las relaciones deberán utilizar identificadores estables y claves foráneas donde corresponda. Las fotografías no deberán duplicarse innecesariamente. Los outfits conservarán referencias a las prendas originales.

---

## 17. DISEÑO VISUAL Y SISTEMA DE DISEÑO

### 17.1 Dirección visual

Editorial, minimalista, moderna, elegante, neutral, centrada en fotografía. Debe parecer una herramienta de moda y asesoría personal, no un sistema administrativo de inventario.

### 17.2 Paleta inicial

Marfil `#F6F3EE` · Blanco `#FFFFFF` · Negro carbón `#242424` · Gris cálido `#8C8984` · Arena `#D9CBB8` · Taupe `#A99A88`.

Propuesta inicial; deberá validarse con prototipos.

### 17.3 Componentes

Tarjetas de outfit, tarjetas de prendas, selectores visuales de color, chips de ocasión, selectores de estado de ánimo, galerías, filtros, botones de acción, indicadores de compatibilidad, vistas de detalle.

### 17.4 Accesibilidad

Contraste suficiente, texto escalable, descripciones para lectores de pantalla, áreas táctiles adecuadas, no depender exclusivamente del color para comunicar estados, compatibilidad con tamaños de pantalla Android.

---

## 18. SEGURIDAD, PRIVACIDAD Y CONTROL DE DATOS

1. Los datos del armario se guardarán en almacenamiento privado de la aplicación.
2. No se enviarán fotografías sin autorización.
3. El usuario podrá eliminar imágenes y registros.
4. Se ofrecerá exportación y respaldo local.
5. Los archivos de respaldo podrán cifrarse.
6. No se recopilarán datos personales innecesarios.
7. No se compartirán fotografías con otros usuarios.
8. Se documentarán los servicios externos utilizados.
9. Los permisos se solicitarán cuando se necesiten, no durante el primer arranque indiscriminadamente.
10. Se contemplará el ciclo de vida de las fotografías cuando el usuario desinstale la aplicación.

La exportación y recuperación de respaldos deberá incluir validación de integridad y control de versiones del formato.

---

## 19. RENDIMIENTO Y CALIDAD

- Inicio fluido en dispositivos Android compatibles.
- Navegación local sin esperas de red.
- Carga progresiva de fotografías.
- Miniaturas para evitar cargar imágenes originales continuamente.
- Procesamiento de imágenes fuera del hilo principal.
- Paginación del armario cuando crezca.
- Manejo de errores de almacenamiento.
- Recuperación ante cierres inesperados.
- Validación de permisos.
- Manejo de falta de espacio.

Los objetivos concretos de rendimiento se medirán en dispositivos de prueba de gama baja, media y alta antes de fijar compromisos de publicación.

---

## 20. PLAN DE DESARROLLO

**Fase 0. Definición y diseño** — arquitectura definitiva, diseño de navegación, wireframes, modelo de datos, sistema de diseño, prototipo navegable, reglas iniciales de estilismo. *Resultado: especificación y prototipo aprobados.*

**Fase 1. Armario digital** — proyecto Android, navegación, perfil, cámara, galería, registro de prendas, edición, clasificación, base de datos local, gestión de fotografías. *Resultado: armario funcional y persistente.*

**Fase 2. Motor de outfits** — compatibilidad, reglas de color, clasificación de ocasiones, puntuación, generación de alternativas, composición visual, sustitución de prendas. *Resultado: propuestas funcionales basadas en el armario.*

**Fase 3. Inteligencia contextual** — estado de ánimo, actividad, clima, formalidad, accesorios, calzado, peinados. *Resultado: asesoría contextual completa.*

**Fase 4. Reconocimiento y aprendizaje** — integración de visión artificial, corrección de atributos, perfil de preferencias, retroalimentación, historial, mejora de recomendaciones. *Resultado: experiencia personalizada.*

**Fase 5. Validación y publicación** — pruebas funcionales, de rendimiento, de privacidad y de compatibilidad, corrección de errores, preparación de publicación Android. *Resultado: versión candidata a lanzamiento.*

Las fases podrán desarrollarse parcialmente en paralelo cuando las dependencias estén resueltas, sin adelantar funcionalidades no aprobadas.

---

## 21. MATRIZ DE ACEPTACIÓN DEL MVP

| ID | Requerimiento | Condición de aceptación |
| --- | --- | --- |
| AC-01 | Perfil | Se crea y edita sin datos opcionales |
| AC-02 | Registro | Se agrega una prenda desde cámara |
| AC-03 | Galería | Se agrega una prenda desde una imagen existente |
| AC-04 | Clasificación | Se pueden corregir atributos |
| AC-05 | Material | Se puede marcar como desconocido |
| AC-06 | Persistencia | Los registros sobreviven al reinicio |
| AC-07 | Disponibilidad | Se excluyen prendas no disponibles |
| AC-08 | Armario | Se pueden filtrar categorías |
| AC-09 | Generación | Se crean outfits válidos |
| AC-10 | Compatibilidad | Se respetan restricciones obligatorias |
| AC-11 | Visualización | Se muestran las fotografías reales |
| AC-12 | Sustitución | Se cambia una prenda sin rehacer todo |
| AC-13 | Accesorios | Se recomiendan elementos registrados |
| AC-14 | Peinados | Se ofrecen sugerencias descriptivas |
| AC-15 | Clima | Se muestra información y antigüedad |
| AC-16 | Favoritos | Se guardan y consultan outfits |
| AC-17 | Feedback | Se registra la evaluación |
| AC-18 | Offline | El armario funciona sin internet |
| AC-19 | Privacidad | No se transmiten fotografías sin consentimiento |
| AC-20 | Eliminación | Se eliminan los datos solicitados |

Ninguna fase se considerará terminada únicamente porque la pantalla exista. Cada requisito debe funcionar y contar con pruebas reproducibles.

---

## 22. RIESGOS Y CONTROLES

| Riesgo | Control |
| --- | --- |
| Identificación incorrecta | Corrección manual y confianza por atributo |
| Material mal identificado | Confirmación del usuario |
| Outfits incoherentes | Reglas obligatorias y validación |
| Combinaciones repetitivas | Historial y diversificación |
| Fotografías deficientes | Guías de captura |
| Poco espacio | Miniaturas y compresión |
| Dependencia de internet | Motor local y funcionamiento offline |
| Exposición de fotografías | Almacenamiento privado y consentimiento |
| IA inventa prendas | Validación contra IDs del armario |
| Pocas prendas registradas | Mensajes claros y propuestas parciales |
| Recomendaciones sesgadas | Preferencias configurables y pruebas diversas |

---

## 23. DEFINICIÓN DE PRODUCTO TERMINADO

El MVP estará listo para evaluación cuando una persona pueda:

1. Instalar la aplicación Android.
2. Crear un perfil.
3. Registrar un conjunto inicial de prendas.
4. Corregir sus características.
5. Consultar su armario.
6. Elegir una ocasión.
7. Seleccionar cómo se siente y cómo desea proyectarse.
8. Generar outfits.
9. Revisar propuestas visuales con sus prendas reales.
10. Consultar accesorios, calzado y peinados.
11. Cambiar prendas.
12. Guardar sus favoritos.
13. Calificar propuestas.
14. Cerrar y abrir la aplicación sin perder sus datos.
15. Utilizar las funciones locales sin conexión.

La aceptación deberá sustentarse en pruebas funcionales, de integración y de experiencia de usuario.

---

## 24. DECISIONES ARQUITECTÓNICAS QUE NO DEBEN CAMBIARSE SIN APROBACIÓN

- Android es la plataforma inicial.
- El almacenamiento principal es local.
- La experiencia se basa en fotografías reales de prendas.
- El público comprende hombres y mujeres.
- El armario del usuario es la fuente de verdad.
- La generación de outfits debe tener reglas verificables.
- La IA no debe inventar prendas disponibles.
- El reconocimiento remoto requiere consentimiento.
- La aplicación debe conservar funcionalidad offline.
- No se incorpora backend obligatorio en el MVP.
- No se incorpora sincronización multidispositivo en el MVP.
- El probador virtual no forma parte del MVP.
- Las funcionalidades posteriores deberán mantener compatibilidad con los datos existentes.

---

## 25. RESULTADO ESPERADO

StyleMate AI debe convertirse en un asesor de imagen personal digital que permita transformar un guardarropa convencional en un armario inteligente.

El valor principal no estará en tener inteligencia artificial por sí misma, sino en combinar: conocimiento de las prendas reales, criterios profesionales de estilismo, adaptación al contexto, personalización, experiencia visual y aprendizaje progresivo.

La medida del éxito será que el usuario pueda vestirse mejor, aprovechar más su ropa y decidir qué ponerse en menos tiempo.

---

## 26. DOS DECISIONES TÉCNICAS A PROTEGER DURANTE EL DESARROLLO

**1. No confundir una composición visual con un probador virtual.**
En el MVP, StyleMate AI organizará las fotografías reales de las prendas en una presentación visual de outfit. Es viable sin inventar cómo se vería una persona usando la ropa. Posteriormente podrá desarrollarse una visualización sobre modelos virtuales, pero debe ser otra funcionalidad.

**2. El almacenamiento local no significa depender completamente de internet.**
La aplicación tendrá dos niveles:
- **Inteligencia local:** reglas de compatibilidad, consultas, organización del armario y outfits guardados.
- **Inteligencia remota opcional:** reconocimiento avanzado de prendas y asistencia generativa.

Así una caída de internet no inutiliza la aplicación.

---

## 27. QUÉ CONSTRUIR PRIMERO

No empezar directamente por integrar modelos de IA ni por desarrollar todas las pantallas. Primero, un prototipo funcional con esta secuencia:

1. **Diseño UX/UI:** definir todas las pantallas, navegación, componentes y experiencia visual.
2. **Base del armario:** cámara, fotografías, categorías, atributos y almacenamiento local.
3. **Motor de combinaciones:** reglas profesionales de estilismo y generación de propuestas.
4. **Experiencia completa:** estado de ánimo, ocasión, clima, accesorios, calzado y peinados.
5. **Inteligencia artificial:** reconocimiento automático y personalización.

**Criterio de cierre del primer MVP:** no darlo por terminado hasta poder fotografiar unas prendas, registrarlas, generar combinaciones coherentes con ellas y guardar el outfit seleccionado en un **teléfono Android real**.

**Siguiente entregable recomendado:** documento UX/UI completo, con mapa de navegación, wireframes de todas las pantallas, estados vacíos, errores y flujos de interacción, antes de comenzar a programar.

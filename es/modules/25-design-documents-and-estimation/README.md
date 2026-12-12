# Módulo 25: Documentos de diseño y estimación

> **Diapositivas:** [presentación de la clase](../../slides/25-design-documents-and-estimation/index.html), con visualizaciones animadas y demos
> **Reemplaza / condensa:** la parte de «requisitos y diseño» de un curso de ingeniería de software, la redacción técnica para ingenieros y la preparación para entrevistas de diseño de sistemas que el estudiantado suele hacer por su cuenta.
> **Duración:** media semana, compartida con el Módulo 26 en la semana 13 (1 clase, medio laboratorio, 4 horas de trabajo independiente)
> **Prerrequisitos:** 02 Especificaciones, 16 Diseño de APIs y contratos, 23 Fundamentos de diseño de sistemas, 24 Patrones de sistemas distribuidos

## Por qué importa

Cuando la IA puede producir código en minutos, el artefacto más valioso que una persona ingeniera produce antes de programar es el **documento de diseño**. Es donde decides *qué* construir y *cómo*, detectas los errores caros mientras todavía son baratos y consigues el acuerdo de quienes revisarán el sistema, lo operarán o dependerán de él. También es el mejor prompt que escribirás jamás: un buen documento de diseño, dividido en tareas, es casi exactamente el contexto que necesita un agente de programación con IA.

La estimación es la habilidad complementaria. «¿Una sola instancia de Postgres aguantará esto?» «¿Cuánto almacenamiento necesitamos para un año?» «¿Podemos permitirnos llamar a un LLM en cada solicitud?» Preguntas como estas (Postgres es una base de datos muy usada; un LLM es un modelo de lenguaje grande, el tipo de IA que hay detrás de los asistentes de chat) se responden en cinco minutos con aritmética, o en cinco semanas construyendo lo equivocado. Los sistemas de IA se equivocan con aplomo en los números, así que necesitas poder comprobarlos de cabeza.

En el nivel de recién egresado se espera que escribas documentos de diseño para funcionalidades y servicios pequeños, que revises los documentos de tus compañeros y que hagas una entrevista de diseño con la profundidad del ejemplo resuelto de más abajo.

## Objetivos de aprendizaje

Después de este módulo, podrás:

- **Escribir** un documento de diseño con objetivos, no objetivos, requisitos, un diseño propuesto, alternativas, riesgos y un plan de despliegue claros.
- **Distinguir** los requisitos funcionales de los no funcionales y expresar estos últimos con números.
- **Estimar** tasas de solicitudes, almacenamiento, ancho de banda y número de servidores a partir de supuestos de producto, con un margen de un orden de magnitud.
- **Recordar** las cifras de latencia y rendimiento necesarias para verificar la sensatez de un diseño.
- **Presentar** los compromisos entre alternativas y justificar una decisión.
- **Realizar** un recorrido al estilo de una entrevista de diseño de sistemas con la profundidad de un recién egresado.
- **Convertir** un documento de diseño en una secuencia de tareas bien acotadas para un agente de programación con IA.
- **Revisar** un documento de diseño generado por IA en busca de componentes injustificados y números incorrectos.

## Conceptos clave

**Términos clave usados en este módulo:**

- **RPS:** solicitudes por segundo, es decir, cuántas veces por segundo los usuarios o los programas le piden algo a tu servicio.
- **Latencia / p99:** la latencia es cuánto tarda una solicitud. «p99» (percentil 99) significa que el 99% de las solicitudes son más rápidas que ese número, así que captura la cola lenta, no el promedio.
- **Disponibilidad:** la fracción del tiempo en que el servicio funciona (99.9% = unas 8.8 horas caído por año).
- **Durabilidad:** los datos almacenados no se pierden. **Consistencia:** todos ven los mismos datos, actualizados.
- **Rendimiento (throughput):** cuánto trabajo por segundo completa el sistema (solicitudes, megabytes).
- **SLO (objetivo de nivel de servicio):** una meta numérica de fiabilidad, como «el 99.9% de las solicitudes tienen éxito».
- **Caché / CDN / TTL:** una caché guarda una copia de los datos populares en un lugar más rápido. Una CDN (red de entrega de contenido) es un conjunto mundial de servidores que guardan contenido en caché cerca de los usuarios. El TTL (tiempo de vida) es cuánto tiempo puede reutilizarse una copia en caché antes de refrescarse.
- **Balanceador de carga (LB):** un servidor que reparte las solicitudes entrantes entre varias copias de la aplicación.
- **Sin estado (stateless):** un servidor que no guarda nada entre solicitudes, de modo que cualquier copia puede atender cualquier solicitud.
- **Orden de magnitud:** la potencia de 10 más cercana. Acertar dentro de un factor de 10 es suficiente aquí.

### 1. ¿Por qué ponerlo por escrito?

- **Pensar:** escribir expone vacíos que las conversaciones esconden.
- **Alineación:** quienes revisan detectan problemas que tú no ves. Un comentario de revisión en un documento ahorra semanas de retrabajo.
- **Memoria:** dentro de seis meses, alguien (a menudo tú) preguntará *por qué* se construyó así.
- **Contexto para la IA:** el documento es la especificación que entregarás a los agentes, una sección a la vez.

No todo necesita un documento. Una regla aproximada: escribe uno si el trabajo lleva más de una semana, toca varios equipos o servicios, cambia un modelo de datos (cómo se organizan los datos) o una API pública (la interfaz que otros programas usan para llamar a tu servicio), o es difícil de revertir. Los cambios más pequeños reciben un párrafo en la descripción de la solicitud de extracción (pull request; el texto que acompaña a un cambio de código propuesto; Herramientas T2).

### 2. Estructura de un documento de diseño

Usa esta plantilla (la versión para completar es [`resources/design-doc-template.md`](../../resources/design-doc-template.md)):

1. **Título, autor, revisores, estado, fecha.**
2. **Contexto / antecedentes:** qué existe hoy y qué problema tenemos. Enlaza datos.
3. **Objetivos:** cómo se ve el éxito, de forma medible.
4. **No objetivos:** lo que explícitamente no harás. Esto evita que el alcance crezca sin control y es la sección que más a menudo falta.
5. **Requisitos**
   - *Funcionales:* lo que hace el sistema (historias de usuario, que son descripciones de una frase de lo que quiere un usuario, y operaciones de la API).
   - *No funcionales:* carga, percentiles de latencia, disponibilidad, durabilidad, consistencia, seguridad, privacidad, costo. **Usa números.**
6. **Estimaciones:** tráfico, almacenamiento, ancho de banda y capacidad, mostrando la aritmética.
7. **Diseño propuesto**
   - Diagrama de arquitectura de alto nivel.
   - Modelo de datos (tablas o esquemas, claves, índices: una clave identifica de forma única una fila, un índice es una estructura de búsqueda que hace rápidas las consultas).
   - API (endpoints, es decir, las direcciones a las que llaman los clientes; formas de solicitud y respuesta; errores; idempotencia, es decir, que sea seguro repetir la operación).
   - Flujos clave (diagramas de secuencia, que muestran los mensajes entre componentes en orden temporal, para los caminos principales y los caminos de fallo importantes).
   - Cómo se cumplen los requisitos no funcionales (escalado, caché, decisiones de consistencia).
8. **Alternativas consideradas:** al menos dos, con el motivo por el que se descartaron. Si no hay alternativas, no has pensado lo suficiente.
9. **Riesgos, modos de fallo y mitigaciones:** ¿qué pasa cuando falla cada dependencia? ¿Cuáles son las preocupaciones de seguridad y abuso (enlaza el modelo de amenazas del Módulo 18)?
10. **Plan de pruebas y verificación:** unitarias, de integración, de carga, inyección de fallos, y cómo sabrás que funciona en producción.
11. **Operaciones:** métricas, alertas, paneles, SLOs, runbooks (instrucciones paso a paso para manejar un problema conocido), impacto en la guardia (on-call; a quién se avisa, es decir, a quién se alerta, cuando algo se rompe).
12. **Plan de despliegue:** feature flags (interruptores que activan o desactivan una funcionalidad sin volver a desplegar), migraciones (cambiar la estructura de la base de datos), backfill (rellenar datos antiguos para una funcionalidad nueva), canario (liberar primero a una pequeña parte de los usuarios), rollback (deshacer un lanzamiento).
13. **Preguntas abiertas.**

**Estilo de redacción:** empieza por la decisión, sé breve (2–6 páginas para la mayoría de las funcionalidades), usa diagramas y tablas, y haz afirmaciones comprobables. «Rápido» no es comprobable; «p99 < 200 ms a 2,000 RPS» sí.

### 3. Números que toda persona ingeniera debería conocer

Memorízalos con precisión de un orden de magnitud. Son aproximados y cambian despacio a medida que mejora el hardware.

| Operación | Tiempo aprox. |
|---|---|
| Referencia a la caché L1 (la memoria más pequeña y rápida de la CPU; ns = nanosegundo, una milmillonésima de segundo) | ~1 ns |
| Referencia a la memoria principal | ~100 ns |
| Leer 1 MB secuencialmente desde memoria (µs = microsegundo, una millonésima de segundo) | ~10 µs (decenas de GB/s) |
| Lectura aleatoria en SSD (unidad de estado sólido) | ~10–100 µs |
| Leer 1 MB secuencialmente desde SSD | ~0.2–1 ms (1–5 GB/s) |
| Viaje de ida y vuelta (solicitud de ida, respuesta de vuelta) dentro de un centro de datos (un edificio lleno de servidores) | ~0.5 ms |
| GET a Redis/Memcached (cachés rápidas de clave-valor en memoria) por la red | ~0.5–1 ms |
| Consulta simple indexada a la BD (una búsqueda que usa un índice) | ~1–5 ms |
| Ida y vuelta costa este de EE. UU. ↔ costa oeste de EE. UU. | ~60–70 ms |
| Ida y vuelta EE. UU. ↔ Europa | ~80–100 ms |
| Ida y vuelta EE. UU. ↔ Asia | ~150–200 ms |
| LLM local: generar 100 tokens (un token es un fragmento de palabra, aproximadamente 3/4 de una palabra) en una laptop (modelo de 7B) | ~2–10 s |

**Heurísticas aproximadas de capacidad** (un solo nodo, cargas simples, solo orden de magnitud; mide siempre con una prueba de rendimiento):

| Componente | Orden de magnitud |
|---|---|
| Servidor de aplicación sin estado (API JSON simple, es decir, una que devuelve datos en el formato de texto JSON) | 1,000–10,000 RPS por instancia, según el lenguaje y el trabajo por solicitud |
| Postgres/MySQL, lecturas simples indexadas en una buena máquina | más de 10,000 consultas/s; las escrituras, menos, en los miles por segundo |
| Redis | ~100,000 operaciones simples/s por instancia |
| Partición de Kafka (un carril de un sistema de log de mensajes; Módulo 24) | decenas de MB/s |

**Conversiones útiles**

- 1 día ≈ 86,400 s ≈ **10⁵ s** (redondea hacia arriba para facilitar las cuentas).
- 1 millón de solicitudes/día ≈ **12 RPS** en promedio.
- 1,000 millones de solicitudes/mes ≈ **400 RPS** en promedio.
- Pico ≈ **2–10× el promedio** en la mayoría de los productos de consumo, y **100×+** en eventos relámpago como las ventas de boletos.
- Disponibilidad: 99.9% ≈ 8.8 h/año ≈ 43 min/mes; 99.99% ≈ 53 min/año.

### 4. Método de estimación «en el reverso de un sobre»

1. **Escribe tus supuestos** de forma explícita (usuarios, acciones por usuario, tamaños de los objetos).
2. **Redondea sin miedo** a potencias de 10 o a números simples. Lo que buscas es el orden de magnitud correcto.
3. **Calcula promedios y luego picos.**
4. **Deriva cada recurso:** RPS → servidores; datos por elemento × cantidad × retención → almacenamiento; RPS × tamaño de respuesta → ancho de banda.
5. **Comprueba la sensatez** contra las heurísticas anteriores. ¿Esto necesita una máquina o 1,000?
6. **Encuentra el cuello de botella.** Normalmente un recurso domina.

**Estimación resuelta: un sistema de venta de boletos a escala de campus**

Supuestos: 50,000 usuarios. Cada usuario ve 20 páginas de eventos al mes y reserva 2 boletos al mes. La respuesta de una página de evento pesa 50 KB (con las imágenes servidas desde una CDN). Hay 500 eventos al mes, cada uno con hasta 5,000 asientos. La mayor venta tiene 20,000 usuarios que llegan en 1 minuto, cada uno refrescando más o menos cada 5 s.

- Vistas de página promedio: 50,000 × 20 = 10⁶/mes ≈ 10⁶ / (30 × 10⁵ s) ≈ **0.3 RPS**. Trivial.
- Reservas: 10⁵/mes ≈ **0.04 RPS** en promedio.
- **Pico de la venta:** 20,000 usuarios / 5 s = **4,000 RPS** de lecturas, con reservas de quizás 5,000 asientos en unos 2 minutos ≈ **40 reservas/s**, todas compitiendo por los asientos de un mismo evento.
- Almacenamiento: los asientos son 500 × 5,000 = 2.5 × 10⁶ filas/mes × ~200 bytes ≈ **500 MB/mes** ≈ 6 GB/año. Cabe sin problema en una sola base de datos.
- Ancho de banda en el pico: 4,000 × 50 KB = **200 MB/s** desde el origen, lo cual es demasiado para un servidor pequeño. Por eso hay que poner en caché la página del evento (es idéntica para todos salvo una pequeña parte personalizada) o servirla desde la CDN con un TTL corto.

**Conclusión:** la carga promedio es minúscula, así que este es un problema de *picos*, no de escala (la carga llega en ráfagas cortas en lugar de crecer de forma sostenida). Una sola base de datos es más que suficiente. Todo el trabajo de diseño gira en torno a la venta: poner las lecturas en caché, proteger el camino de reserva con una sala de espera o una cola, y lograr que las retenciones de asientos sean correctas bajo contención. Un diseño que proponga sharding está sobreingeniado. Un diseño sin ningún manejo de picos se vendrá abajo en el primer evento grande.

### 5. Ejemplo de diseño resuelto: acortador de URL (profundidad de entrevista)

Este problema clásico es lo bastante pequeño para terminarse en 45 minutos y cubre la mayoría de los fundamentos. Practícalo en voz alta.

**Paso 1: aclarar los requisitos (5 min).** Pregunta antes de diseñar.
- Funcionales: crear un enlace corto para una URL larga; redirigir un enlace corto a su URL larga; alias personalizado opcional; caducidad opcional. Fuera de alcance: paneles de analítica y cuentas de usuario (no objetivos, dichos en voz alta).
- No funcionales: 100 millones de enlaces nuevos/mes; una proporción lectura:escritura de 100:1; p99 de la redirección < 50 ms; disponibilidad muy alta para las redirecciones (un enlace roto es un fallo visible); enlaces conservados 5 años; los códigos cortos no deben poder adivinarse en secuencia (para evitar la enumeración, en la que un atacante prueba código tras código para descubrir los enlaces de otras personas).

**Paso 2: estimar (5 min).**
- Escrituras: 10⁸ / (30 × 10⁵) ≈ **~40 escrituras/s** en promedio, quizás 400 en el pico.
- Lecturas: 100× → **~4,000 RPS** en promedio, quizás 40,000 en el pico.
- Almacenamiento: 10⁸ × 12 meses × 5 años = 6 × 10⁹ enlaces × ~500 bytes ≈ **3 TB**.
- Longitud del código: base62 (dígitos más letras mayúsculas y minúsculas, 62 símbolos) con 7 caracteres da 62⁷ ≈ 3.5 × 10¹², que supera con holgura 6 × 10⁹.

**Paso 3: API (3 min).**
```
POST /links   {long_url, custom_alias?, expires_at?}  → 201 {code, short_url}
              Idempotency-Key header supported
GET  /{code}  → 301/302 Location: long_url   |  404  |  410 if expired
```
Discute 301 frente a 302 (códigos de estado HTTP para «movido permanentemente» y «movido temporalmente»; 404 significa no encontrado y 410 significa desaparecido para siempre; `201` significa creado): un 301 permite que los navegadores guarden la redirección en caché, lo que reduce la carga pero implica perder la posibilidad de cambiar el destino o de contar los clics.

**Paso 4: modelo de datos (3 min).** `links(code PK, long_url, created_at, expires_at, owner_id)` (PK = clave primaria, la columna de ID único). El acceso es casi siempre por clave primaria, así que sirven tanto un almacén clave-valor (una base de datos que asocia claves con valores) como una BD relacional (tablas y SQL).

**Paso 5: diseño de alto nivel (10 min).**
```
client → CDN/edge (cache popular redirects) → LB → stateless app servers
                                                 ├─► cache (code → url)
                                                 └─► DB (primary + replicas)
         ID generation service (or DB sequence ranges per app server)
```

**Paso 6: inmersiones en detalle (15 min).** El entrevistador elige una o dos.
- *Generación de códigos:* (a) Aplica un hash a la URL larga (calcula una huella de tamaño fijo) y toma 7 caracteres. Hay que manejar las colisiones, y las URL idénticas se asignan al mismo código, lo que puede ser deseable o no. (b) Un contador codificado en base62 no tiene colisiones, pero produce códigos secuenciales y adivinables. Se arregla barajándolo con una permutación biyectiva o añadiendo un componente aleatorio. (c) Códigos aleatorios de 7 caracteres con una comprobación de unicidad al insertar. Por la cota del cumpleaños (la matemática de cuánto tardan en empezar a repetirse las elecciones aleatorias), las colisiones son raras con un espacio de 3.5 × 10¹² y 6 × 10⁹ elementos: la probabilidad de que una inserción cualquiera colisione es de alrededor del 0.2%, así que un solo reintento la resuelve. Elige una opción y explica el compromiso.
- *Escalado de lecturas:* 40,000 RPS de lecturas en el pico, muy sesgadas hacia unos pocos enlaces, así que cache-aside (consultar primero la caché y, si falla, leer la base de datos y rellenar la caché) con TTL largos da tasas de acierto muy altas, además de la caché de la CDN para los enlaces populares. La BD solo ve los fallos de caché.
- *Escalado del almacenamiento:* 3 TB en 5 años. Cabe en un nodo grande con réplicas, o se particiona (se divide el dato entre máquinas) por el hash de `code` si el crecimiento lo supera.
- *Disponibilidad:* las redirecciones son lecturas, así que se sirven desde réplicas (copias de solo lectura de la base de datos) y la caché. La caída del primario solo bloquea la creación de enlaces.
- *Abuso:* URL maliciosas (analizarlas al crearlas), limitación de tasa (poner un tope a cuántas solicitudes puede hacer un cliente) en la creación por cliente, y enumeración (códigos no secuenciales).

**Paso 7: cierre (2 min).** Resume, nombra el cuello de botella y qué monitorearías (latencia de redirección, tasa de aciertos de la caché, tasa de 404), y di qué harías con más tiempo.

**Qué buscan quienes entrevistan en el nivel inicial:** que hagas preguntas aclaratorias, estimaciones razonables, un diseño completo que funcione de extremo a extremo, conciencia de los compromisos y que notes los modos de fallo. Nadie espera una respuesta perfecta. Quieren ver un pensamiento estructurado.

### 6. Del documento de diseño a las tareas para la IA

Un documento de diseño se convierte en un plan de trabajo para agentes:

1. Divide el diseño propuesto en **rebanadas verticales** (piezas delgadas que atraviesan todas las capas, de la API a la base de datos, de modo que cada una funcione de extremo a extremo) que se puedan probar cada una (por ejemplo: «endpoint de crear enlace con persistencia en BD y pruebas»; «endpoint de redirección con cache-aside»; «límite de tasa en la creación»).
2. Para cada rebanada, dale al agente las secciones relevantes del documento (API, modelo de datos, restricciones no funcionales), los criterios de aceptación y las pruebas que deben pasar.
3. Ordena las rebanadas de modo que cada una se apoye en trabajo ya verificado.
4. Mantén el documento actualizado cuando la implementación te enseñe algo. El documento es un artefacto vivo hasta el lanzamiento.

## Lo que omitimos (y por qué)

- **Métodos formales pesados** (suites de UML, plantillas de requisitos IEEE). Rara vez se usan en la industria. Lo normal es un documento conciso con diagramas.
- **Modelado formal de costos y herramientas de planificación de capacidad.** Las estimaciones en el reverso de un sobre seguidas de pruebas de carga (Módulo 21) cubren las necesidades del nivel inicial.
- **Marcos de arquitectura** (TOGAF y similares). Son asuntos de arquitectura empresarial, no de ingeniería.
- **Memorizar decenas de diseños de entrevista.** Aprende el método y unos pocos ejemplos canónicos. Los patrones se transfieren.

## Cómo se equivoca la IA en esto

| Modo de fallo | Ejemplo | Detección |
|---|---|---|
| Sobreingeniería | Microservicios (muchos servicios pequeños que cooperan), Kafka (log de mensajes) y Kubernetes (un sistema que ejecuta y administra contenedores) para 0.3 RPS | Exige primero la estimación; tacha todo componente que no esté justificado por un número. |
| Errores aritméticos | Cuenta mal los segundos por día o los ceros, o confunde bits y bytes (1 byte = 8 bits; las velocidades de red se expresan en bits) | Rehaz tú cada estimación con números redondeados. |
| Benchmarks inventados | «Postgres maneja 1M de escrituras/s en un solo nodo» | Pide la fuente; compáralo con la tabla de heurísticas; mídelo con una prueba de rendimiento. |
| Faltan no objetivos y modos de fallo | El documento solo describe el camino feliz | Contrasta las secciones con la plantilla; pregunta «¿qué pasa cuando falla X?» para cada dependencia. |
| Alternativas falsas | Alternativas de paja que nunca fueron opciones serias | Pregunta «¿en qué condiciones sería mejor la alternativa?». |
| Texto genérico de relleno | Secciones que podrían aparecer en cualquier documento («garantizar las mejores prácticas de seguridad») | Cada frase debe ser específica de *este* sistema. Borra el resto. |
| Deriva de requisitos | El diseño asume en silencio requisitos que nadie declaró | Rastrea cada elemento del diseño hasta un requisito. |

## Laboratorios (LLM de código abierto)

### Laboratorio 25.1: Duelo de estimaciones

- **Objetivo:** afinar la estimación y aprender a desconfiar de los números de la IA.
- **Preparación:** cualquier modelo local en modo chat.
- **Pasos:**
  1. Para tres escenarios (una aplicación de fotos para una universidad; una aplicación de chat para una empresa de 10,000 empleados; tu sistema de P3 con 100 veces su carga objetivo), primero produce tus *propias* estimaciones en papel: RPS (promedio y pico), almacenamiento por año, ancho de banda y número de servidores de aplicación.
  2. Pide al modelo local las mismas estimaciones. Pídele que muestre su procedimiento.
  3. Compara. Para cada desacuerdo, averigua quién se equivoca y por qué (un mal supuesto o una mala aritmética). Anota cada error aritmético del modelo.
  4. Ejecuta el mismo prompt tres veces (los modelos responden con aleatoriedad, así que los resultados varían) y anota cuánto varían los números del modelo.
- **Entregable:** una tabla que compare tus estimaciones con las del modelo, una lista de los errores del modelo y una reflexión sobre qué implica esto para confiar en la planificación de capacidad hecha por IA.

### Laboratorio 25.2: Documento de diseño de P3, revisado

- **Objetivo:** escribir y revisar el documento de diseño de tu proyecto final.
- **Pasos:**
  1. Redacta un borrador del documento de diseño de P3 con la [plantilla de documento de diseño](../../resources/design-doc-template.md). Escribe **tú mismo** los objetivos, los no objetivos, los requisitos y las estimaciones. Puedes usar la IA para ayudarte con los diagramas y la prosa de las secciones de diseño.
  2. Pide a un modelo local que lo revise como un ingeniero sénior escéptico: *"List the five biggest risks in this design and any requirement that isn't met."* Prueba también el prompt de [`lab/review-prompt.md`](lab/review-prompt.md).
  3. Intercambia documentos con otro equipo y revisa el suyo con la lista de verificación de revisión de más abajo. Deja al menos 8 comentarios específicos.
  4. Revisa el documento. Lleva un registro de cambios con lo que cambió por la revisión de la IA y lo que cambió por la revisión humana.
- **Entregable:** el documento de diseño final (es el hito del documento de diseño de P3), los comentarios de revisión recibidos y el registro de cambios. Anota qué tipo de revisor encontró qué tipo de problema.

### Laboratorio 25.3: Entrevista de diseño simulada

- **Objetivo:** practicar el formato de 45 minutos.
- **Pasos:** en parejas, una persona entrevista usando una tarjeta de prompt (servicio de limitación de tasa, feed de noticias para 10,000 usuarios, servicio de notificaciones, sistema de estacionamiento). Intercambien los roles. Opcionalmente, pide a un modelo local que haga de entrevistador planteando preguntas de seguimiento. Notarás que se le da mal contradecir, lo cual es otra razón para practicar con personas.
- **Entregable:** la foto de tu pizarra o tu diagrama, más una autoevaluación frente a la lista de «qué buscan quienes entrevistan».

## Lista de verificación para revisión

Al revisar un documento de diseño (el tuyo, el de un compañero o uno generado por IA):

- [ ] ¿El problema está claro para alguien ajeno al equipo?
- [ ] ¿Hay no objetivos explícitos?
- [ ] ¿Los requisitos no funcionales se expresan con números (carga, percentil de latencia, disponibilidad, durabilidad)?
- [ ] ¿Las estimaciones muestran sus supuestos y la aritmética es correcta?
- [ ] ¿Cada componente está justificado por un requisito o una estimación?
- [ ] ¿El modelo de datos y la API son lo bastante concretos para implementarse?
- [ ] ¿Se cubren los caminos de fallo (diagramas de secuencia para los importantes)?
- [ ] ¿Se consideran al menos dos alternativas reales, con compromisos honestos?
- [ ] ¿Se abordan de forma específica la seguridad, la privacidad y el abuso?
- [ ] ¿Hay un plan de pruebas que incluya pruebas de carga (tráfico intenso simulado) e inyección de fallos (romper partes a propósito)?
- [ ] ¿Se cubren el monitoreo, las alertas, los SLOs y el rollback?
- [ ] ¿Se puede dividir esto en tareas que una persona ingeniera o un agente pueda ejecutar y verificar?

## Ejercicios

1. Convierte: (a) 50 millones de solicitudes/día a RPS promedio; (b) 2,000 RPS sostenidos a solicitudes por mes; (c) 99.95% de disponibilidad a minutos de caída por mes.
2. Una aplicación de mensajería tiene 1 millón de usuarios activos diarios, y cada uno envía 40 mensajes/día de unos 200 bytes. Estima los RPS de escritura promedio y pico (5×), y el almacenamiento por año con replicación 3×.
3. Un servicio de alojamiento de imágenes sirve 500 RPS de imágenes de 300 KB. ¿Cuál es el ancho de banda de salida (egress) en Gbit/s? ¿Deberían las imágenes estar en una CDN? (El egress son los datos que salen de tus servidores.)
4. Escribe los objetivos y los no objetivos de «añadir listas de espera al servicio de venta de boletos de P2».
5. **Crítica:** un documento generado por IA dice: «Para garantizar la escalabilidad, usaremos una arquitectura de microservicios con Kafka para toda la comunicación entre servicios y haremos sharding de la base de datos por ID de usuario». (Hacer sharding es dividir una base de datos entre máquinas según alguna clave.) El sistema tiene 2,000 usuarios. Escribe tres comentarios de revisión.
6. Con el diseño del acortador de URL, ¿qué cambia si los requisitos añaden «mostrar al propietario un conteo de clics, actualizado en menos de 1 minuto»? Esboza el cambio.
7. Estima cuánto cuesta al mes llamar a un LLM en cada vista de página de evento en el ejemplo de venta de boletos del campus, si cada llamada usa 1,500 tokens de entrada y 200 de salida, a un precio de un servicio alojado de $0.50 por millón de tokens de entrada y $1.50 por millón de tokens de salida. ¿Lo harías en el pico?
8. ★ Escribe un documento de diseño completo (3–5 páginas) para un «servicio de sincronización de listas de lectura personales» que sincronice los artículos guardados entre los dispositivos de un usuario, con capacidad de funcionar sin conexión, para 100,000 usuarios. Incluye estimaciones, un modelo de datos, una API, manejo de conflictos y un plan de despliegue.

## Ideas clave

- Un documento de diseño es el lugar más barato para encontrar errores caros, y el mejor contexto que puedes dar a un agente de IA.
- Los no objetivos y los requisitos no funcionales con números son lo que distingue un documento útil de una lista de deseos.
- Las cuentas en el reverso de un sobre, hechas con honestidad, te dicen si necesitas una máquina o cien. Muestra tus supuestos.
- Conoce las cifras de latencia y las heurísticas de capacidad con un orden de magnitud de precisión, para poder detectar disparates.
- Las alternativas reales y los modos de fallo son señal de pensamiento real. El texto genérico de relleno es señal de un borrador de IA sin revisar.
- Las entrevistas de diseño de sistemas premian un proceso estructurado (aclarar, estimar, API, datos, diseño, inmersión en detalle, cierre) más que cualquier respuesta correcta única.

## Lecturas adicionales

- Prácticas de documentos de diseño de Google: Malte Ubl, ["Design Docs at Google"](https://www.industrialempathy.com/posts/design-docs-at-google/).
- Jeff Dean, «Numbers Everyone Should Know», y versiones interactivas actualizadas como la de Colin Scott, ["Latency Numbers Every Programmer Should Know"](https://colin-scott.github.io/personal_website/research/interactive_latency.html).
- Alex Xu, *System Design Interview: An Insider's Guide*, vol. 1, capítulos 2–3 (estimación, marco de trabajo) y 8 (acortador de URL).
- Will Larson, *Staff Engineer*, el capítulo sobre cómo escribir estrategia de ingeniería.
- Gergely Orosz, ["Software Architecture is Overrated, Clear and Simple Design is Underrated"](https://blog.pragmaticengineer.com/software-architecture-is-overrated/).

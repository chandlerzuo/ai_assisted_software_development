# P3 Proyecto final: un sistema de nivel de producción

> **Equipos de 3–4** · Se publica: semestre 2, semana 9 · Documento de diseño: semestre 2, semana 10 · Entrega: semestre 2, semana 14 (demostración + análisis posincidente) · Peso: 15 %
> **Se apoya en:** todo, en especial [17 Revisión de código](../../modules/17-code-review/), [18 Seguridad](../../modules/18-security/), [19 Fiabilidad y observabilidad](../../modules/19-reliability-and-observability/), [20 Entrega: CI/CD y despliegue](../../modules/20-delivery-ci-cd-and-deployment/), [21 Estrategia de pruebas a gran escala](../../modules/21-test-strategy-at-scale/), [22 Depuración y código heredado](../../modules/22-debugging-and-legacy-code/), [23 Fundamentos del diseño de sistemas](../../modules/23-system-design-fundamentals/), [24 Patrones de sistemas distribuidos](../../modules/24-distributed-systems-patterns/), [25 Documentos de diseño y estimación](../../modules/25-design-documents-and-estimation/), [26 Componentes de IA dentro del software](../../modules/26-ai-components-inside-software/), [27 Práctica profesional](../../modules/27-professional-practice/)

## Descripción general

Tu equipo diseña, construye, prueba, opera y rompe un pequeño sistema de varios componentes (varios programas que trabajan juntos) como lo haría un equipo de ingeniería real. Las funcionalidades son secundarias. Lo que se califica es si puedes **demostrar** que el sistema cumple los objetivos de fiabilidad, rendimiento y seguridad que se planteó, y si reaccionas bien cuando no los cumple.

Todo se ejecuta en una laptop con `docker compose` (una herramienta que inicia varios contenedores, es decir, programas empaquetados y aislados, a la vez a partir de un único archivo de configuración). «Escala» significa que tu diseño razona sobre la escala de producción (el sistema en vivo del que dependen los usuarios reales, a su tamaño real) con estimaciones explícitas, y que tus pruebas de carga (pruebas que envían mucho tráfico) demuestran los *mecanismos* (caché: conservar copias rápidas de los datos; colas: dejar que el trabajo espere en fila; workers horizontales: añadir más copias de un programa; contrapresión (backpressure): frenar a quien envía cuando quien recibe está sobrecargado) a escala de laptop.

## Objetivos de aprendizaje

- Redactar un documento de diseño (un plan escrito que se acuerda antes de construir) con requisitos, estimaciones «de servilleta» (aritmética aproximada sobre la escala esperada), alternativas y compromisos (trade-offs) (25).
- Definir SLO (objetivos de nivel de servicio: metas de fiabilidad medibles), y luego instrumentar (añadir código de medición) y alertar (enviar una notificación) con respecto a ellos (19).
- Usar procesamiento asíncrono (trabajo que se hace en segundo plano en lugar de mientras quien llama espera) con colas (almacenes intermedios de mensajes en espera), consumidores idempotentes (workers que pueden ejecutarse dos veces sobre el mismo mensaje sin problema), reintentos y manejo de mensajes fallidos (dead-letter: apartar los mensajes que siguen fallando) (24).
- Usar correctamente la caché y el escalado horizontal (añadir más máquinas o copias), incluida la invalidación (eliminar los datos obsoletos de la caché) y los problemas de claves calientes (hot keys: un elemento que recibe mucho más tráfico que el resto) (23).
- Ejecutar CI/CD (integración y entrega continuas: compilación, pruebas y publicación automáticas) con pruebas automatizadas, una compilación de contenedor y un despliegue por etapas con reversión (volver a la versión anterior) (20).
- Planificar y ejecutar pruebas de integración (varios componentes juntos), de contrato (interfaz acordada entre servicios), de carga y de inyección de fallos (romper cosas a propósito) (21).
- Realizar un simulacro de incidente (una caída de práctica) y escribir un análisis posincidente (postmortem) sin culpas (una revisión escrita de una caída que examina el sistema, no a las personas) (19, 27).
- Repartir el trabajo en un equipo, revisar los cambios asistidos por IA de los demás y mantener un estándar compartido (17, 27).

## Elige un proyecto

Elige una opción, o propón la tuya. Cada opción enumera una **arquitectura mínima** (las partes que tu diseño debe incluir y cómo se conectan). Puedes añadir componentes, pero no quitar estos.

### Opción A: plataforma de notificaciones y procesamiento de trabajos

Otros servicios envían trabajos (enviar un correo, redimensionar una imagen, generar un informe) mediante una API HTTP (un menú de peticiones web que el servicio acepta). Los workers (programas en segundo plano que toman trabajos de una cola) los procesan de forma asíncrona. Los clientes consultan periódicamente (preguntan una y otra vez) el estado o reciben un webhook (el servicio envía al cliente una petición web cuando el trabajo termina).

- **Arquitectura mínima:** servicio de API → cola durable (una cola que conserva los mensajes aunque se reinicie; Redis Streams, RabbitMQ o una cola respaldada por PostgreSQL son tres opciones) → workers escalables horizontalmente (puedes añadir más copias) → PostgreSQL (un programa de base de datos) para el estado de los trabajos; un despachador de webhooks con reintentos.
- **Problemas interesantes:** entrega al menos una vez (un mensaje puede llegar más de una vez, nunca cero veces) y manejadores idempotentes; reintento con retroceso exponencial (esperar más tiempo tras cada fallo) y jitter (variación aleatoria de la espera); mensajes venenosos (mensajes que fallan siempre) y una cola de mensajes fallidos (dead-letter queue: donde se apartan); equidad entre inquilinos (un cliente no puede acaparar la capacidad) y límites de frecuencia (topes de la frecuencia de peticiones); firma de webhooks (HMAC, un código que demuestra que el mensaje no fue falsificado) y protección contra repetición (rechazar copias de mensajes antiguos).
- **Simula el mundo exterior:** usa un sumidero SMTP local (SMTP es el protocolo de envío de correo; un sumidero como Mailpit captura los correos en lugar de entregarlos) y un contenedor de «servicio externo inestable» que escribas tú y que se ralentice o falle al azar.

### Opción B: acortador de URL con analíticas a gran escala

Crear enlaces cortos, redirigir con una latencia muy baja y mostrar analíticas de clics por enlace.

- **Arquitectura mínima:** servicio de API (crear y redirigir) con una caché (Redis, un almacén de datos en memoria muy rápido) delante de PostgreSQL; eventos de clic publicados en una cola; un worker de analíticas que agrega (suma totales) en tablas de resumen (tablas de resúmenes precalculados); una API de lectura para paneles (páginas web con gráficos en vivo).
- **Problemas interesantes:** generación de ID sin colisiones (dos instancias que crean el mismo ID) entre varias instancias de la API; caché aparte (cache-aside: consultar primero la caché y recurrir a la base de datos) con invalidación al editar o eliminar un enlace; claves calientes (un enlace viral); caminos con predominio de lecturas frente a escrituras; mantener la recopilación de clics fuera del camino de latencia de la redirección (para que contar los clics no ralentice las redirecciones); abuso (URL de destino maliciosas y enumeración de ID, es decir, adivinar ID secuenciales).
- **Objetivos de diseño:** proporción lectura:escritura de 100:1 (100 lecturas por cada escritura); latencia p99 de redirección (el 99 % de las redirecciones se completan más rápido que este valor) por debajo de 20 ms (milisegundos) a escala de laptop con una caché caliente (una que ya está llena de datos).

### Opción C: servicio colaborativo de feed y documentos

Los usuarios se siguen entre sí y publican documentos breves. Cada usuario ve una línea de tiempo. Las ediciones de un documento compartido se combinan sin pérdida de actualizaciones.

- **Arquitectura mínima:** servicio de API; PostgreSQL; una caché para las líneas de tiempo; un worker de difusión (fan-out: copia cada publicación nueva en los feeds de los seguidores) alimentado por una cola; concurrencia optimista (números de versión que permiten que una escritura falle si otra persona cambió antes el documento) para las ediciones de documentos.
- **Problemas interesantes:** difusión en la escritura (fan-out-on-write: copiar las publicaciones a los seguidores cuando se publican) frente a difusión en la lectura (fan-out-on-read: reunir las publicaciones cuando un seguidor abre su feed), y un enfoque híbrido para usuarios con muchos seguidores; paginación por cursor (devolver los resultados por páginas usando un marcador) sobre un feed que cambia; prevención de actualizaciones perdidas (dos ediciones simultáneas que se sobrescriben entre sí); estampidas de caché (muchas peticiones que fallan en la caché a la vez); garantías de consistencia que los usuarios pueden percibir (lectura de tus propias escrituras, read-your-writes: siempre ves tu último cambio).

### Opción D: preguntas y respuestas con recuperación aumentada sobre los materiales del curso

Indexar el repositorio del curso y responder preguntas de los estudiantes con citas, usando un **modelo local de pesos abiertos** (un modelo de lenguaje de IA que descargas y ejecutas tú mismo) servido por Ollama (un programa que ejecuta esos modelos).

- **Arquitectura mínima:** worker de ingesta (divide los documentos en fragmentos y convierte cada uno en un embedding, una lista de números que captura su significado) alimentado por una cola; un almacén de vectores (una base de datos que encuentra los embeddings más parecidos a una pregunta; pgvector es una extensión que da esta capacidad a PostgreSQL); una API de consultas con una caché de respuestas; una llamada al LLM (una petición al modelo de lenguaje) con tiempo de espera máximo, alternativa de respaldo (fallback: un comportamiento de reserva) y límite de concurrencia; un arnés de evaluación (un programa que puntúa automáticamente la calidad de las respuestas).
- **Problemas interesantes:** evaluación (un conjunto de preguntas de referencia con las citas esperadas, y una comprobación de fundamentación, es decir, de que la respuesta se apoya en el texto recuperado); inyección de prompts (texto que engaña al modelo) a través de los documentos indexados; presupuestos de latencia (cuánto del tiempo límite puede usar cada paso) con un modelo lento; planificación de costo y capacidad para inferencia limitada por la GPU (limitada por el procesador gráfico que ejecuta el modelo); degradación gradual (seguir ofreciendo algo útil) cuando el modelo no está disponible (módulo 26).

### Opción E: propón la tuya

Entrega una propuesta de una página antes del final de la **semana 9 del semestre 2**. Debe incluir como mínimo: dos servicios que se puedan desplegar de forma independiente (partes que se pueden publicar por separado), una cola con workers asíncronos, un almacén de datos persistente (almacenamiento que conserva los datos tras los reinicios), una caché y al menos un problema real de consistencia (que todos vean los mismos datos) o de concurrencia (acciones simultáneas que interfieren entre sí). El equipo docente aprueba, rechaza o ajusta las propuestas en dos días.

## Obligatorio en todas las opciones

### 1. Documento de diseño (semestre 2, semana 10)

Usa la [plantilla de documento de diseño](../../resources/design-doc-template.md). Debe incluir:

- **Requisitos:** funcionales (lo que hace el sistema), y no funcionales (qué tan bien debe hacerlo: velocidad, fiabilidad, seguridad) con números.
- **Estimaciones «de servilleta»** para un escenario de *producción* declarado (por ejemplo, 10 millones de usuarios y 1k escrituras/s en el pico): QPS (consultas por segundo), almacenamiento a lo largo de un año, ancho de banda (datos movidos por segundo), tamaño de la caché y número de instancias de workers. Muestra la aritmética.
- **Diagrama de arquitectura** y flujo de datos de las dos peticiones más importantes.
- **Modelo de datos** y la garantía de consistencia de cada dato.
- **Al menos dos alternativas consideradas**, con el motivo por el que se descartó cada una.
- **SLO** (más abajo), además de un análisis de modos de fallo: qué ocurre cuando cada componente es lento, está caído o devuelve errores.
- **Modelo de amenazas** (una lista de lo que podría salir mal en materia de seguridad, usando la lista de verificación STRIDE, en versión breve).
- **Plan de pruebas y plan de despliegue.**
- **Reparto del trabajo** entre los miembros del equipo.

La revisión del diseño es una sesión de 20 minutos con el equipo docente y otro equipo que actúa como revisor.

> **Nota sobre la secuencia:** los módulos 23–24 (diseño de sistemas y patrones distribuidos) se imparten en las semanas 11–12, después de la entrega del documento de diseño. Lee previamente esos módulos, y las secciones sobre documentos de diseño y estimación del [módulo 25](../../modules/25-design-documents-and-estimation/), antes de la semana 10. Revisarás el documento después de que se impartan; mantén una sección «Revisiones».

### 2. SLO y observabilidad

- Define **al menos tres SLO** (metas como «la mayoría de las peticiones son rápidas y tienen éxito»), por ejemplo: «el 99.5 % de las redirecciones tienen éxito en menos de 50 ms en una ventana móvil de 1 hora» y «el 99 % de los trabajos se completan en 60 s desde su envío».
- Instrumenta (añade mediciones) con **registros estructurados** (registros de eventos legibles por máquinas; el ID de petición, una etiqueta única para cada petición, se transmite entre servicios y dentro de los mensajes de la cola), **métricas** (números medidos a lo largo del tiempo, en formato Prometheus, un estándar común) y **trazas** (un registro del recorrido de una petición por varios servicios; OpenTelemetry es el conjunto de herramientas, y un contenedor local de Jaeger o Tempo las almacena y muestra).
- Proporciona un **panel** (Grafana, una herramienta de gráficos, configurada a partir de archivos del repositorio) que muestre las cuatro señales doradas de cada servicio (latencia, tráfico, errores y saturación, es decir, qué tan llenos están sus recursos), la profundidad y la antigüedad de la cola, y cada SLO con su presupuesto de errores (la cantidad de fallos que el SLO todavía permite).
- Configura **al menos dos alertas** ligadas a la tasa de consumo (burn rate) del SLO (qué tan rápido gastas el presupuesto de errores) y muéstralas disparándose durante el simulacro de incidente.

### 3. CI/CD

- CI (integración continua) en cada solicitud de extracción (pull request: un cambio propuesto que otros revisan): lint (comprobaciones automáticas de estilo y errores), comprobación de tipos (verificar que los valores se usan como el tipo correcto), pruebas unitarias y de integración, compilación del contenedor, un análisis de vulnerabilidades de las dependencias (una comprobación de fallos conocidos en las bibliotecas que usas) y un análisis de secretos (una comprobación de contraseñas incluidas por accidente en un commit). Usa GitHub Actions (la automatización integrada de GitHub) o un ejecutor local.
- Protección de ramas (un ajuste que bloquea los cambios a la rama principal salvo que se cumplan las reglas): nada se integra sin una compilación exitosa y la revisión de al menos un compañero.
- Un script de despliegue que realice una **actualización gradual o canaria** (reemplazar poco a poco las copias en ejecución, o publicar primero a una pequeña parte del tráfico) de un servicio en docker compose, compruebe la salud y las métricas de los SLO, y **revierta automáticamente** (vuelva a la versión anterior) cuando se degraden. Demuestra una reversión.

### 4. Pruebas

- Pruebas unitarias (una pieza pequeña por sí sola) y de integración (piezas juntas) con un almacén de datos y una cola reales en contenedores.
- **Pruebas de contrato** (comprobaciones de que un servicio mantiene la interfaz en la que otros confían) entre tus servicios (o entre la API y su especificación OpenAPI, una descripción legible por máquinas de sus peticiones y respuestas).
- **Prueba de carga** (con k6 o Locust, herramientas que simulan muchos usuarios) con un plan escrito: carga objetivo, perfil de aumento gradual, criterios de éxito ligados a los SLO. Informa del rendimiento (peticiones por segundo), los percentiles de latencia (como p95: el 95 % de las peticiones son más rápidas), la tasa de errores y el uso de recursos, con 1 y con N instancias de workers o de la API, mostrando cómo escala el sistema y dónde se satura. Identifica el cuello de botella con evidencia.
- **Inyección de fallos:** como mínimo, mata un worker a mitad de un trabajo, haz lenta la base de datos (p. ej., con Toxiproxy, una herramienta que añade retraso o fallos a las conexiones de red, o con `tc`, un comando de Linux que añade retraso de red), tira la caché y llena la cola más rápido de lo que los workers la vacían. Para cada caso, indica primero el comportamiento esperado y luego informa de lo que ocurrió realmente.

### 5. Simulacro de incidente y análisis posincidente (semana 13)

El equipo docente inyecta un fallo en tu sistema en ejecución sin decirte cuál es (una publicación de configuración defectuosa, es decir, un cambio erróneo de ajustes; una dependencia lenta, es decir, un servicio lento del que dependes; un mensaje venenoso; un disco lleno; o algo similar). Tu equipo lo detecta con sus alertas, lo mitiga, encuentra la causa raíz y luego escribe un **análisis posincidente sin culpas** con la [plantilla de análisis posincidente](../../resources/postmortem-template.md): cronología, impacto frente a tus SLO, causa raíz y factores contribuyentes, qué salió bien y qué no, y acciones de seguimiento con responsables.

### 6. Demostración final (semana 14)

Una demostración de 15 minutos más 10 minutos de preguntas y respuestas: recorrido por la arquitectura, flujo de una petición en vivo con trazas, una prueba de carga con el panel visible, una inyección de fallo en vivo y la recuperación, y las lecciones clave del análisis posincidente. Todos los miembros del equipo deben poder responder preguntas sobre cualquier parte del sistema.

## Restricciones

- `docker compose up` desde una copia limpia del repositorio levanta todo el sistema, observabilidad incluida, con comandos documentados.
- Todos los puertos publicados (puertas de red que un contenedor abre hacia el exterior) se enlazan a `127.0.0.1` (la dirección que significa «solo esta computadora»). Ningún servicio queda expuesto a otras máquinas.
- Solo modelos locales de pesos abiertos (Ollama) para cualquier funcionalidad de IA; sin APIs de pago. Las herramientas de desarrollo siguen la [guía de configuración](../../setup/).
- Sin datos personales reales. Usa datos de prueba generados.
- Los secretos (contraseñas y claves) viven en un archivo `.env` excluido de git (git nunca lo guarda); se incluye en el commit `.env.example`, con valores falsos; la CI usa los secretos del repositorio (valores almacenados de forma segura en la configuración de GitHub).

## Flujo de trabajo obligatorio con IA (en equipo)

1. **Convenciones de IA del equipo.** En la primera semana, escribe `CONTRIBUTING.md` (un archivo que indica cómo trabaja tu equipo) con las reglas de tu equipo: qué herramientas y modelos usan, los pasos de revisión obligatorios, qué no se puede delegar nunca (por ejemplo, los oráculos de las pruebas, las fuentes independientes de respuestas esperadas correctas; las decisiones del modelo de amenazas; las definiciones de los SLO) y cómo se comparten los prompts y los archivos de contexto (p. ej., un `CONVENTIONS.md` incluido en el repositorio que leen los agentes).
2. **La descripción de cada PR (solicitud de extracción)** indica qué fue generado por IA, cómo se verificó y qué riesgos debería examinar con atención quien revisa.
3. **Revisión cruzada:** cada PR la revisa un compañero que no la escribió ni la pidió a la IA.
4. **`AI_LOG.md` compartido:** al menos **dos defectos detectados y documentados por cada miembro del equipo**, con al menos uno de concurrencia (errores de tareas simultáneas), uno de seguridad y uno de fiabilidad entre todo el equipo.

## Hitos

| Fecha | Hito | Qué entregas |
|---|---|---|
| Sem. 2, semana 9 | **M0: Equipo y propuesta** | Equipo, opción elegida (o propuesta de la opción E), `CONTRIBUTING.md` |
| Sem. 2, semana 10 | **M1: Documento de diseño y revisión** | Documento de diseño; notas de la revisión y respuestas |
| Sem. 2, semana 11 | **M2: Esqueleto andante (walking skeleton)** | Todos los componentes funcionando de extremo a extremo con una petición sencilla; CI en verde; registros, métricas y trazas fluyendo |
| Sem. 2, semana 12 | **M3: Funcionalidades completas** | Funcionalidades centrales terminadas; pruebas de integración y de contrato; panel y alertas; documento de diseño revisado |
| Sem. 2, semana 13 | **M4: Endurecimiento** | Informes de prueba de carga y de inyección de fallos; simulacro de incidente (dirigido por el equipo docente); borrador del análisis posincidente |
| Sem. 2, semana 14 | **M5: Entrega final** | Demostración; análisis posincidente final; reflexión (una por persona); evaluación entre pares |

## Entregables

```
README.md                quick start, architecture summary, how to run tests/load/chaos
CONTRIBUTING.md          team conventions, including AI usage
docs/design.md           (with Revisions section)
docs/slo.md              SLOs, SLIs (the measured quantities), alerting rules, error budget policy
docs/load-test.md        plan and results
docs/failure-injection.md
docs/postmortem.md
docs/threat-model.md
AI_LOG.md
reflections/<name>.md    one per team member
docker-compose.yml  .github/workflows/ (CI configuration)  services/  tests/  load/  chaos/ (failure injection)  observability/
```

## Rúbrica de calificación (100 puntos)

| Categoría | Puntos | Excelente | Débil |
|---|---|---|---|
| **Documento de diseño y revisión** | 15 | Estimaciones sólidas y mostradas; alternativas reales; modos de fallo analizados; las revisiones reflejan lo que el equipo aprendió | Solo diagrama; sin números; sin alternativas |
| **Corrección y funcionalidades centrales** | 10 | Los flujos centrales funcionan, incluidos los casos límite de concurrencia y consistencia; superan las pruebas ocultas del equipo docente | Solo el camino feliz |
| **Mecanismos de fiabilidad** | 15 | Consumidores idempotentes; reintentos con retroceso y jitter; tiempos de espera en todas partes; DLQ; contrapresión; degradación gradual, cada uno demostrado | Reintentos sin idempotencia; colas sin límite; tiempos de espera ausentes |
| **Observabilidad y SLO** | 15 | SLO significativos; trazas de extremo a extremo a través de la cola; panel y alertas de tasa de consumo que se dispararon en el simulacro | Métricas sin SLO; alertas a las que nadie respondería |
| **Pruebas (incluidas las de carga y de inyección de fallos)** | 15 | Planes escritos antes de los resultados; cuello de botella identificado con evidencia; escalado demostrado; expectativas de fallo declaradas y luego comparadas con la realidad | Prueba de carga sin plan ni análisis; caos como teatro |
| **CI/CD y entrega** | 10 | Pipeline completo con análisis; protección de ramas; reversión automática demostrada | Despliegue manual; sin reversión |
| **Seguridad** | 5 | Modelo de amenazas con mitigaciones verificadas; sin secretos; enlace a localhost; dependencias analizadas | Secretos incluidos en commits; puertos expuestos |
| **Simulacro de incidente y análisis posincidente** | 10 | Detectado mediante alertas; mitigación serena; análisis posincidente genuinamente sin culpas; acciones de seguimiento concretas | Descubierto por casualidad; orientado a culpar o vago |
| **Proceso, colaboración y registro de IA** | 5 | PR con revisión cruzada; `main` protegida; cada agente de IA trabaja en su propia rama o worktree ([T3](../../toolkit/T3-git-recovery-and-power-tools/)); incidencias vinculadas a las PR ([T7](../../toolkit/T7-team-and-operations-tools/)); contribuciones equilibradas; defectos detectados bien documentados | Una persona hizo la mayor parte del trabajo; revisiones de trámite; pushes directos a `main` |

Las calificaciones individuales pueden ajustarse ±15 % según la evaluación entre pares, el historial de commits y revisiones, y el desempeño en las preguntas y respuestas de la demostración.

## Errores frecuentes y modos de fallo de la IA

- **Afirmaciones de «exactamente una vez».** La IA escribe «esto garantiza el procesamiento exactamente una vez». No lo garantiza. Diseña para una entrega al menos una vez (los mensajes pueden repetirse) con manejadores idempotentes (que se pueden ejecutar dos veces sin problema) y prueba con duplicados deliberados.
- **Tormentas de reintentos.** Los reintentos sin retroceso (esperas crecientes), jitter (variación aleatoria) ni tope, apilados en cada nivel (cada capa del sistema), multiplican la carga durante una caída. Cuenta el total de intentos en el peor caso.
- **Tiempos de espera ausentes.** Los clientes HTTP, las llamadas a la base de datos y las llamadas a un LLM esperan por defecto para siempre (o minutos). Toda llamada remota necesita un tiempo de espera explícito, menor que el de quien la llama.
- **Colas y búferes en memoria sin límite** (sin tamaño máximo) que ocultan la sobrecarga hasta que el proceso se queda sin memoria. Ponles un límite y decide qué pasa cuando se llenan.
- **Inconsistencia de la caché.** Actualizar la base de datos y la caché en el orden equivocado, no invalidar nunca, o guardar en la caché errores y resultados negativos para siempre.
- **Métricas con cardinalidad de etiquetas sin límite** (una etiqueta, como el ID de usuario o la URL, que puede tomar millones de valores, cada uno de los cuales crea una serie aparte que almacenar), lo que hace caer el backend de métricas (el sistema que las almacena).
- **Contexto de la traza perdido en el límite de la cola** (los identificadores que enlazan los pasos de una misma traza). La IA instrumenta HTTP pero no propaga el contexto a los mensajes, así que las trazas se detienen en el productor.
- **Health checks que mienten.** `/healthz` devuelve 200 sin comprobar las dependencias, o comprueba *todas* las dependencias, de modo que una sola caché lenta marca como no saludables todas las instancias y tumba toda la flota. Distingue la vitalidad (liveness: «¿el programa está en ejecución?») de la disponibilidad para atender (readiness: «¿puede atender peticiones ahora mismo?»).
- **Probar la carga del generador de carga.** Ejecutar k6 y el sistema en la misma laptop sin comprobar si el propio generador es el cuello de botella.
- **Valores predeterminados de Docker.** Puertos publicados en `0.0.0.0` (todas las interfaces de red), contenedores que se ejecutan como root (con todos los derechos de administrador), etiquetas de imagen `latest` (una versión sin fijar de una imagen de contenedor, la plantilla empaquetada de la que parte un contenedor) y secretos incrustados en las imágenes.
- **Mega-PR de los agentes** (los agentes son herramientas de IA que actúan por su cuenta). Un agente reescribe diez archivos a la vez y quien revisa lo aprueba por trámite. Haz cumplir PR pequeñas en `CONTRIBUTING.md`.
- **Específicamente en la opción D:** ningún conjunto de evaluación («parece correcto»), texto de documentos concatenado en el prompt sin tratarlo como entrada no confiable, y ninguna alternativa de respaldo cuando el modelo agota su tiempo de espera.

## Objetivos adicionales (hasta +10, con tope de 100)

- Pensamiento multirregión: un diseño escrito (no una implementación) para operar en dos regiones (centros de datos geográficamente separados), con los compromisos de consistencia.
- Escalado automático (añadir o quitar copias automáticamente) de los workers según la antigüedad de la cola, demostrado bajo carga.
- Feature flags (interruptores que activan o desactivan un comportamiento sin una nueva publicación) con un interruptor de emergencia (kill switch) para una funcionalidad arriesgada.
- Modelo formal de capacidad: predecir la saturación (la carga a la que el sistema agota su capacidad) a partir del costo de recursos por petición y luego validarla con la prueba de carga.
- Un game day (un simulacro de caída planificado) ejecutado *por tu equipo* contra el sistema de otro equipo, con un análisis posincidente conjunto.

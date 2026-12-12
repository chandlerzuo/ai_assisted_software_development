# Herramientas T7: Herramientas de equipo y de operaciones

> **Presentación:** [presentación de la clase](../../slides/T7-team-and-operations-tools/index.html), con un ciclo de vida de ticket animado, línea de tiempo de un incidente, panel de control, búsqueda de registros y cascada de trazas
> **Sustituye / condensa:** lo que los ingenieros nuevos aprenden de otro modo observando a los demás durante sus primeros meses en un equipo: rastreadores de incidencias, documentos de diseño y runbooks, paneles de CI, interfaces de registros/métricas/trazas, alertas por guardia (paging) y canales de incidentes.
> **Duración:** taller de 90 minutos (semestre 2, semana 8) + 2–3 horas de práctica
> **Requisitos previos:** [T5 Herramientas de línea de comandos](../T5-command-line-power-tools/) (`jq`, `sort | uniq -c`), [19 Fiabilidad y observabilidad](../../modules/19-reliability-and-observability/) (SLO, registros, métricas y trazas como conceptos), [20 Entrega, CI/CD y despliegue](../../modules/20-delivery-ci-cd-and-deployment/)

## Por qué importa

Escribir código es una parte pequeña de la semana de un ingeniero. El resto sucede en las herramientas que rodean al código: un ticket explica qué construir y por qué; un documento de diseño registra lo que se decidió; CI te dice si el cambio funciona; un panel te dice si producción está sana; una alerta te despierta cuando no lo está; un canal de incidentes es donde un equipo resuelve una caída en conjunto.

En estas herramientas es donde ocurre la **comunicación del equipo**, y la calidad de lo que escribes en ellas decide la rapidez con que se resuelven los problemas. Un reporte de error vago le cuesta una hora a un compañero. Un panel que no sabes leer te cuesta diez minutos en mitad de una caída. Una actualización de estado que se equivoca le cuesta a los clientes su confianza.

La IA cambia este trabajo en dos direcciones. Es excelente en las partes tediosas: resumir un canal de incidentes de 300 mensajes, redactar un ticket a partir de un stack trace, convertir notas en una actualización de estado. También se equivoca con total seguridad justo donde más importa: escribirá un resumen que culpa al sistema equivocado, inventará una cifra de impacto o convertirá «¿quizá fue el despliegue?» en «causa raíz: el despliegue». Y cada vez que pegas algo en una herramienta de IA existe la posibilidad de filtrar un token o los datos de un cliente. Este módulo enseña las herramientas y cómo usar la IA con ellas sin empeorar las cosas.

### Términos clave (en lenguaje sencillo)

- **Producción:** el sistema en vivo que usan los clientes reales, en contraste con una copia de prueba en tu laptop.
- **Despliegue (deploy):** copiar una nueva versión del código en los servidores en vivo para que los clientes la reciban. Una **reversión (rollback)** vuelve a desplegar la versión anterior.
- **Servicio / pod:** un *servicio* es un programa que se ejecuta de forma continua en un servidor y responde a las solicitudes de otros programas (aquí, `checkout-api`). Un *pod* es una copia en ejecución de él; los servicios con mucha carga ejecutan varias copias.
- **Registro (log):** un archivo de texto en el que un programa escribe una línea por evento («llegó una solicitud, tardó 80 ms, falló»). Los **registros estructurados** ponen cada línea en JSON (un formato de texto de pares `clave: valor`, que se lee con `jq` de T5), de modo que las herramientas pueden filtrar por campo.
- **Métrica:** un número medido a lo largo del tiempo (solicitudes por segundo, errores por minuto), almacenado para poder graficarlo.
- **Traza (trace):** el registro del recorrido de una solicitud por los pasos del programa, con el tiempo que tomó cada paso.
- **Solicitud de extracción (pull request, PR):** una propuesta para fusionar tus cambios de código en el código compartido, que tus compañeros leen primero (ver T2). La **revisión de código** es esa lectura y esos comentarios.
- **CI (integración continua):** un robot que compila tu código y ejecuta sus pruebas automáticamente con cada cambio. **CD (entrega/despliegue continuo)** lo extiende para llevar el cambio que pasó las pruebas hasta los usuarios. Un **pipeline de CI** es la lista ordenada de pasos automatizados (jobs) que ejecuta.
- **Latencia / timeout:** la latencia es cuánto tarda una solicitud; un timeout (tiempo de espera agotado) es el límite tras el cual quien llama se rinde y reporta un error.
- **Códigos de estado HTTP:** el número que un servidor devuelve con cada respuesta: 200 significa éxito, 4xx significa que quien llama cometió un error, 5xx (500, 504) significa que falló el servidor. 504 significa «esperé demasiado a otra cosa».
- **Endpoint:** una dirección a la que responde un servicio, como `POST /v1/holds/{id}/confirm`.
- **Base de datos (BD) y pool de conexiones:** un programa que almacena datos de forma duradera. Abrir una conexión con él es lento, así que un servicio mantiene un *pool* fijo de conexiones abiertas y las presta; si todas están en uso, las nuevas solicitudes esperan.
- **SLO (objetivo de nivel de servicio):** una meta de fiabilidad, como «el 99.9 % de las solicitudes tienen éxito». El Módulo 19 lo cubre en profundidad.
- **Guardia (on-call):** ser la persona responsable de atender los problemas fuera del horario laboral durante esta semana.
- **Feature flag:** un ajuste que activa o desactiva una funcionalidad sin volver a desplegar.
- **Token / secreto:** una cadena que prueba una identidad (como una contraseña). Cualquiera que la vea puede actuar en tu nombre.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Escribir** un reporte de error que otra persona pueda reproducir y una tarea lo bastante pequeña y específica como para terminarla; usar etiquetas, prioridad y vínculos entre incidencias y solicitudes de extracción.
- **Elegir** el documento adecuado (README, runbook, ADR, documento de diseño), mantenerlo al día y encontrar lo que necesitas en los de otras personas.
- **Leer** una ejecución fallida de CI: encontrar el primer error real, decidir entre volver a ejecutar y corregir, y poner en cuarentena una prueba inestable de forma responsable.
- **Buscar en los registros** acotando (ventana de tiempo, servicio, estado, campo), y **leer un gráfico de métricas**: ejes, unidades, percentiles, tasas y marcadores de despliegue.
- **Leer la cascada de una traza** para encontrar dónde pasa su tiempo una solicitud lenta.
- **Responder a una alerta de guardia**: confirmarla (acknowledge), abrir un canal de incidente, asumir un rol (comandante del incidente, comunicaciones), seguir el runbook, mitigar antes de diagnosticar.
- **Redactar actualizaciones de estado** que los clientes entiendan, y hacer preguntas en el chat del equipo que obtengan respuesta.
- **Usar la IA** para resumir y redactar borradores, y luego **verificar** cada afirmación contra la evidencia y **censurar los datos sensibles (redact)** antes de pegar.

## Conceptos fundamentales

### 1. Rastreadores de incidencias

Un **rastreador de incidencias (issue tracker)** es una lista de pendientes compartida de un equipo donde cada trabajo o error tiene un registro. GitHub Issues, GitLab, Jira, Linear: las herramientas difieren, pero los objetos son los mismos. Una **incidencia (issue)** o ticket tiene un título, una descripción, un **estado** (abierta, en curso, en revisión, terminada, cerrada), una **persona asignada**, **etiquetas** (`bug`, `area:checkout`, `good first issue`) y una **prioridad**.

**Un buen reporte de error** responde cinco preguntas, y un compañero puede reproducirlo sin preguntarte nada:

| Sección | Mal | Bien |
|---|---|---|
| Título | «Checkout roto» | «Confirm devuelve 504 en aproximadamente 1 de cada 4 solicitudes desde el despliegue de v2.31.0» |
| Pasos para reproducir | (falta) | `POST /v1/holds/{id}/confirm` contra un pod que ejecuta v2.31.0, con tráfico normal |
| Esperado frente a real | «no funciona» | Se esperaba 200 en < 300 ms; real: 504 tras 3000 ms en el 26 % de las confirmaciones, y latencia de varios segundos en el resto |
| Evidencia | «mira los registros» | La consulta que ejecutaste y su resultado; un ID de traza; el panel del dashboard |
| Alcance e impacto | (falta) | 182 confirmaciones fallidas en 31 min; todos los pods con v2.31.0; v2.30.4 sin afectar |

**Una tarea bien acotada** tiene un solo resultado, una definición de terminado y cabe en unos pocos días: no «mejorar el rendimiento del checkout», sino «Reemplazar el SELECT por asiento en `confirm_hold` con una sola consulta `WHERE id IN (...)`; añadir una prueba que verifique que hay como máximo 2 consultas por confirmación».

**Prioridad frente a severidad.** La severidad es cuán grave es el impacto (S1: caída para todos … S4: cosmético). La prioridad es cuán pronto trabajarás en ello (P0: ahora … P3: algún día). Suelen ir juntas, pero un error grave en una funcionalidad que nadie usa puede tener baja prioridad.

**Vincula todo.** Las PR hacen referencia a la incidencia (`Fixes #1490` la cierra automáticamente al fusionarse en GitHub y GitLab; una *fusión (merge)* combina los cambios del PR con el código principal). Los seguimientos de un incidente se vinculan al incidente. Los documentos de diseño se vinculan a los tickets que los implementan. Quien lea dentro de seis meses debería poder seguir el rastro desde una línea de código hasta el motivo por el que existe.

### 2. Documentos del equipo

| Documento | Responde | Vigencia | Ejemplo |
|---|---|---|---|
| **README** | ¿Qué es esto y cómo lo ejecuto? | Mientras exista el código | Configuración, `make test`, dónde vive la configuración |
| **Runbook** (guía operativa) | Saltó una alerta. ¿Qué hago, paso a paso? | Se actualiza tras cada incidente en el que se usó | «Latencia alta en checkout» |
| **ADR** (registro de decisión de arquitectura: una nota breve que registra una decisión de diseño y sus razones) | ¿Por qué elegimos X en lugar de Y? | Permanente; se reemplaza, nunca se edita | «ADR-012: Usar bloqueos consultivos de Postgres para las reservas de asientos» |
| **Documento de diseño** | ¿Qué vamos a construir, cuáles son las alternativas y cuáles son los riesgos? | Se escribe antes de construir; se congela después | El Módulo 25 los cubre en profundidad |
| **Análisis posincidente (postmortem)** | Qué pasó, por qué y qué vamos a cambiar | Permanente | *Sin culpas* (se centra en cómo el sistema permitió el fallo, no en quién se equivocó); cronología, impacto, causa raíz, seguimientos |

**Mantener los documentos al día.** Pon los documentos junto al código (`docs/`, `README.md`) para que una PR pueda actualizar ambos a la vez. Añade «¿documentación actualizada?» a tu plantilla de PR. Pon una fecha de «última revisión» en los runbooks. Elimina lo que está mal: un runbook desactualizado es peor que ninguno, porque la gente confía en él a las 3 de la madrugada.

### 3. Paneles de CI

Cuando falla una ejecución de CI (una ejecución del pipeline, compuesta de *jobs*, cada uno un grupo de pasos en una máquina limpia; GitHub Actions, GitLab CI, Jenkins y Buildkite son productos de CI), léela en este orden:

1. **Qué job falló**, y si fue el primer fallo. Los jobs posteriores suelen fallar *porque* uno anterior falló.
2. **Desplázate hasta el primer error**, no hasta la última línea. Las últimas líneas suelen ser de limpieza o «exit code 1».
3. **¿Es por tu cambio?** ¿`main` pasa? ¿Falló hoy la misma prueba en las PR de otras personas?
4. **¿Volver a ejecutar o corregir?** Vuelve a ejecutar solo si tienes evidencia de que es inestable (también falló en `main`, pasa en local, el error es un timeout o un fallo momentáneo de red). Volver a ejecutar un fallo real hasta que pase publica el error.

Las **pruebas inestables (flaky tests)** (pruebas cuyo resultado cambia entre ejecuciones sin cambios en el código) pasan y fallan con el mismo código. Acostumbran a todos a ignorar las compilaciones en rojo. La respuesta responsable: **poner en cuarentena** (marcarla como omitida o moverla a un job que no bloquea) **y** abrir un ticket con el registro del fallo y una persona responsable, y luego corregirla en pocos días. Una cuarentena sin ticket es borrar la prueba con pasos adicionales.

### 4. Interfaces de observabilidad: registros, métricas y trazas

En conjunto se llaman **observabilidad** (poder saber qué hace un sistema en ejecución a partir de sus salidas). Las tres señales del Módulo 19 y las interfaces de código abierto que encontrarás:

| Señal | Responde | Herramientas de código abierto | Estilo de consulta |
|---|---|---|---|
| **Métricas** | ¿Cuánto, con qué rapidez, con qué frecuencia, a lo largo del tiempo? | Prometheus (almacenamiento y consultas), Grafana (paneles) | PromQL (el lenguaje de consulta de Prometheus; `rate(...[5m])` significa el cambio por segundo a lo largo de 5 minutos): `histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))` |
| **Registros** | ¿Qué ocurrió exactamente con *esta* solicitud? | Loki, OpenSearch/Elasticsearch, con Grafana o Kibana | LogQL (el lenguaje de consulta de Loki; `\| json` analiza cada línea y luego el filtro conserva las que coinciden): `{service="checkout-api"} \| json \| status >= 500` |
| **Trazas** | ¿Dónde se fue el tiempo entre los servicios? | Jaeger, Grafana Tempo, Zipkin (OpenTelemetry es el conjunto de herramientas estándar que usan las aplicaciones para emitir trazas) | Por ID de traza, o búsqueda por servicio, operación y duración |

**Leer un gráfico de métricas.** Antes de interpretar una línea, lee el **título, las unidades, el rango del eje y y el rango de tiempo**. Luego pregunta:

- **¿Percentil o promedio?** Un *percentil* es el valor por debajo del cual cae esa proporción de las solicitudes: p50 (la mediana) es la solicitud típica; p99 es el 1 % más lento. Si p99 sube pero p50 no, unas pocas solicitudes son muy lentas. Si suben ambos, todos van lentos.
- **¿Tasa o conteo?** ¿Errores por segundo, o *tasa* de errores (errores ÷ solicitudes)? Un pico de tráfico eleva el conteo sin cambiar la tasa.
- **¿Qué pasó en el punto de inflexión?** Busca un **marcador de despliegue** (anotación), un cambio de configuración o un cambio de tráfico en el momento en que la línea se curva.
- **¿Está mintiendo el eje?** Un eje y con escala automática hace que el ruido parezca un pico. Una línea plana exactamente en 3000 ms es un techo de timeout, no una medición.

**Buscar en los registros: acota, no te desplaces.** Empieza con la ventana de tiempo y el servicio de la alerta, luego añade un filtro a la vez y observa cómo baja el conteo: estado ≥ 500 → endpoint → versión → mensaje. Cada paso debe ser una consulta que puedas pegar en el ticket. En el laboratorio, 10,921 líneas se reducen a 255 fallos, 182 de ellos en un solo endpoint, todos en una sola versión.

**Leer la cascada de una traza.** (Una *cascada (waterfall)* es el gráfico de una traza: una barra horizontal por paso.) Cada barra es un **span** (una unidad de trabajo), con sangría bajo su padre, ubicada según su hora de inicio y con un ancho igual a su duración. Busca la **barra más ancha**, los **huecos** (tiempo que nadie justificó) y las **escaleras** (muchos spans secuenciales que hacen lo mismo, a menudo un bucle que hace una consulta por elemento, el patrón «N+1»).

### 5. Alertas, paging y guardias

- Una **alerta** es una regla sobre una métrica (`p99 > 1500 ms durante 5 min`, donde p99 es la latencia que el 99 % de las solicitudes mejora). Las buenas alertas se activan por **síntomas que los usuarios sienten** (latencia, errores), no por causas (CPU), y cada una enlaza a un **runbook**.
- Un **aviso (page)** es una alerta enviada al teléfono de una persona por una herramienta de guardias (PagerDuty, Opsgenie, Grafana OnCall). La persona de guardia la **confirma (acknowledge)**, lo que detiene los avisos e informa a todos de que un humano la está atendiendo.
- **Escalamiento** (pasar el problema hacia arriba en la cadena): si nadie confirma en N minutos, la herramienta avisa a la persona secundaria y luego a la jefatura. En el laboratorio, la persona primaria no atendió el aviso y este escaló tras 5 minutos: es un hallazgo para el análisis posincidente, no un motivo de culpa.
- La **fatiga de alertas** es el principal modo de fallo: si los avisos suelen ser falsos o no accionables, la gente deja de responderlos. Todo aviso debe ser urgente, real y accionable. Todo lo demás es un ticket o un panel.

### 6. Canales de incidentes y actualizaciones de estado

Un **incidente** es un problema no planificado en producción que perjudica a los usuarios y requiere una respuesta coordinada. Cuando empieza uno:

1. **Confirma** el aviso (acknowledge).
2. **Abre un canal** (`#inc-checkout-latency`) y publica la alerta y el enlace al panel.
3. **Asigna roles**: un **comandante del incidente** (IC) coordina y decide; **comunicaciones** redacta las actualizaciones de estado; los demás investigan. En un equipo pequeño una persona puede tener dos roles, pero dilo explícitamente.
4. **Mitiga primero** (reduce el daño a los clientes, aunque no entiendas la causa). Revierte, conmuta a un sistema de respaldo (failover) o apaga un feature flag. Busca la causa raíz después de que los clientes estén bien.
5. **Publica actualizaciones de estado** con un calendario (cada 15–30 minutos), cada una con lo que se sabe, lo que se está haciendo y cuándo llegará la siguiente actualización.
6. **Déjalo por escrito sobre la marcha.** Las marcas de tiempo de las decisiones («14:27 se decidió revertir») hacen posible el análisis posincidente.

**Las actualizaciones de estado para clientes** usan un lenguaje sencillo y solo hechos confirmados, no contienen nombres internos ni culpas, y siempre indican cuándo será la siguiente actualización. «Estamos investigando un aumento de errores en el checkout. Algunos pagos pueden fallar; no se te cobrará dos veces. Próxima actualización antes de las 14:45 UTC.» es mejor que «los pods de checkout-api están agotando el pool, posiblemente por el simulacro de la BD».

### 7. Etiqueta en el chat y cómo hacer buenas preguntas

- **No pidas permiso para preguntar.** No «¿Alguien sabe de checkout?», sino la pregunta misma, con contexto.
- **Una buena pregunta** dice qué intentas hacer, qué probaste, qué ocurrió (el error exacto, un enlace a los registros o a la ejecución de CI) y qué esperabas.
- **Hilos (threads)** (respuestas agrupadas bajo un mensaje) para las conversaciones; **canales** para lo que muchas personas necesitan. Durante un incidente, reserva el canal del incidente para el incidente.
- **Nunca pegues secretos ni datos de clientes** en el chat, ni siquiera «solo esta vez». Los canales se archivan, se pueden buscar y a menudo se exportan a otras herramientas. Si ocurre, dilo, borra el mensaje y rota el secreto: ya fue visto.

### 8. Usar la IA con las herramientas del equipo

| Buenos usos | Riesgos | Mitigación |
|---|---|---|
| Resumir un canal de incidentes o un hilo largo | **Resúmenes alucinados o demasiado seguros**: culpar a la teoría que más suena, inventar cifras, convertir «quizá» en «causa raíz» | Pídele que cite las fuentes y marque la incertidumbre; comprueba cada afirmación contra la evidencia |
| Redactar un ticket a partir de un stack trace o un chat | Faltan pasos para reproducir; alcance verosímil pero equivocado | Usa una plantilla; tú eres responsable del texto final |
| Redactar actualizaciones de estado | Filtrar detalles internos; sonar seguro demasiado pronto | Reglas en el prompt; una persona aprueba cada publicación pública |
| Explicar un panel o un lenguaje de consulta desconocido | Nombres de métricas o funciones de consulta inventados | Ejecuta la consulta; consulta la documentación |
| Escribir consultas de registros/métricas | Filtros sutilmente incorrectos (zonas horarias, `>=` frente a `>`) | Comprueba que el conteo tenga sentido; prueba con un caso conocido |
| Cualquiera de los anteriores | **Pegar datos sensibles**: tokens, correos de clientes, nombres de host internos, planes no publicados | Usa solo herramientas aprobadas; **censura primero (redact)**; escanea antes de pegar |

## Lo que omitimos (y por qué)

- **Administrar estas herramientas** (configurar flujos de trabajo de Jira, el almacenamiento de Prometheus, los calendarios de PagerDuty). Serás usuario mucho antes de ser administrador.
- **Escribir PromQL/LogQL en profundidad.** Leemos consultas y escribimos algunas sencillas. El hábito de acotar se traslada a cualquier lenguaje de consulta.
- **Ceremonias ágiles** (puntos de historia, planificación de sprints, gráficos de velocidad). Los equipos varían mucho; la habilidad duradera es escribir un ticket claro y acotado.
- **Facilitación de análisis posincidente.** El [Módulo 19](../../modules/19-reliability-and-observability/) y el [Módulo 27](../../modules/27-professional-practice/) cubren con más profundidad los análisis posincidente sin culpas y el liderazgo de incidentes.

## Cómo se equivoca la IA

| Fallo | Ejemplo | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Causa raíz alucinada** | «El incidente fue causado por el simulacro de failover de la base de datos» (la teoría que más sonaba en el canal) | Comprueba cada afirmación contra registros, métricas y trazas; pide citas |
| **Cifras inventadas** | «Unos 500 clientes se vieron afectados» cuando nadie los contó | Calcúlalo tú; el modelo debería decir «no se indica» |
| **Horas equivocadas** | Usa la hora en que alguien *dijo* «mitigado» (14:36), no cuando las métricas se recuperaron (14:33) | Las horas salen de los datos, no del chat |
| **Hilos omitidos** | El resumen omite la filtración del token descubierta a las 14:41 | Compara el resumen con la lista de seguimientos |
| **Filtración de datos sensibles** | Pegas el canal sin procesar, con token y correo incluidos, en una herramienta no aprobada | Censura; escanea; usa solo herramientas aprobadas |
| **Actualizaciones de estado demasiado seguras** | «Causa raíz identificada: base de datos» publicado a las 14:22 | Solo los hechos confirmados se hacen públicos |
| **Tickets generados vagos** | «Investigar la lentitud del checkout» sin pasos para reproducir ni evidencia | Plantilla de ticket; tú eres responsable de la versión final |
| **Consultas verosímiles pero erróneas** | Filtra por un campo que no existe, lo que no coincide con nada sin avisar | Comprueba que el conteo no sea cero y tenga sentido |

## Laboratorios (LLM de código abierto)

### Laboratorio T7.1: Atender un incidente simulado

- **Objetivo:** Hacer el triaje de un incidente realista (sintético) a partir de artefactos sin procesar, y luego redactar el ticket y las actualizaciones de estado.
- **Preparación:** [`lab/make_incident.py`](lab/make_incident.py) genera `incident/`: una alerta con eventos de aviso, un panel (HTML/SVG autocontenido), unos 11,000 registros estructurados, métricas por minuto, dos trazas, el runbook y un canal de incidente exportado. [`lab/check_incident.py`](lab/check_incident.py) comprueba 12 hechos contra los datos y escanea lo que escribas en busca de tokens y correos electrónicos.
- **Pasos:** sigue [`lab/TASKS.md`](lab/TASKS.md). Parte 1: haz el triaje con el panel, consultas de registros y trazas, y anota 12 hechos. Parte 2: escribe el ticket del error, un ticket de seguridad aparte y tres actualizaciones de estado; escanéalos. Parte 3: censura el canal, haz que el modelo lo resuma y redacte un ticket, y verifica cada afirmación.
- **Qué buscar:** una pista falsa (el simulacro de la BD), una diferencia entre «dijo mitigado» y «las métricas se recuperaron», una confirmación lenta y un segundo problema, más discreto, en los registros.
- **Entregable:** `my_facts.txt` (12/12), consultas, tickets, actualizaciones de estado, salida del escaneo y la verificación de la IA.

### Laboratorio T7.2: Tickets y documentos para tu proyecto

- **Objetivo:** Practicar la escritura sobre una base de código real.
- **Pasos:** en tu repositorio de P2, (1) abre tres incidencias a partir de problemas reales que conozcas: un reporte de error con pasos para reproducir, una tarea bien acotada y una «good first issue» para un compañero; (2) escribe un ADR para una decisión que ya tomaste (base de datos, framework, enfoque de autenticación), con las alternativas que descartaste; (3) escribe un runbook para el fallo más probable de tu servicio. Pide también a tu modelo que redacte el runbook y compáralos.
- **Entregable:** enlaces a las incidencias, el ADR, ambos runbooks y una lista de lo que el runbook de la IA hizo mal o dejó fuera.

### Laboratorio T7.3: Leer una ejecución de CI en rojo

- **Objetivo:** Diagnosticar fallos de CI sin adivinar.
- **Pasos:** tu docente te da tres registros de CI fallidos (un fallo de prueba real, un timeout inestable y un fallo causado por un job anterior). En cada uno, encuentra el primer error real, decide con evidencia entre volver a ejecutar y corregir, y escribe el comentario de PR o el ticket de prueba inestable que publicarías. Luego pide al modelo que diagnostique cada uno a partir del registro sin procesar y compara.
- **Entregable:** tres diagnósticos, tres comentarios o tickets y la comparación.

## Lista de comprobación de revisión

- [ ] ¿Puede reproducir el error, solo con el ticket, alguien que no estuvo presente?
- [ ] ¿El ticket tiene evidencia (consultas, ID de traza, paneles) en lugar de «mira los registros»?
- [ ] ¿Cada cifra y cada hora del ticket o del resumen se calculó a partir de datos y no se tomó del chat?
- [ ] ¿La tarea está acotada a un solo resultado, con una definición de terminado?
- [ ] ¿La PR, la incidencia y el incidente están vinculados entre sí?
- [ ] ¿Las actualizaciones de estado usan lenguaje sencillo, solo hechos confirmados, sin nombres internos y con la hora de la siguiente actualización?
- [ ] ¿La cuarentena de una prueba inestable va acompañada de un ticket y una persona responsable?
- [ ] ¿Todo lo que se pegó en el chat o en una herramienta de IA fue **censurado**, y en una herramienta **aprobada**?
- [ ] ¿Cada afirmación de un resumen escrito por IA se remonta a un mensaje, una línea de registro o una métrica?
- [ ] ¿Se actualizó el runbook después de este incidente?

## Ejercicios

1. Reescribe este reporte de error para que sea accionable: «La búsqueda es lenta a veces. Por favor, arréglenlo».
2. Un gráfico de latencia p99 salta de 200 ms a 3000 ms y se queda perfectamente plano en 3000. ¿Qué significa muy probablemente esa línea plana?
3. p99 se duplicó, pero p50 no cambió. ¿Qué te dice eso sobre quiénes se ven afectados? ¿Y si ambos se duplicaran?
4. El *conteo* de errores se triplicó durante una campaña de marketing, pero la *tasa* de errores no cambió. ¿Hay algo roto?
5. Una traza muestra 40 spans `SELECT` casi idénticos de 15 ms seguidos. ¿Cuál es el error probable y cuál es la solución?
6. CI falló en tu PR en `test_payment_timeout`, que también falló dos veces en `main` esta semana. ¿Qué haces y qué abres?
7. Escribe la primera actualización de estado para un incidente en el que la subida de imágenes lleva 10 minutos fallando y aún no sabes por qué.
8. Un compañero pega en el canal del equipo una línea de registro que contiene `Authorization: Bearer …`. Enumera lo que haces, en orden.
9. ★ El resumen de incidente de tu modelo dice «Causa raíz: failover de la base de datos. Impacto: ~500 usuarios». Enumera las preguntas que harías antes de aceptar cualquiera de las dos afirmaciones, y dónde buscarías cada respuesta.
10. ★ Diseña una alerta para el checkout que se hubiera activado antes que `p99 > 1500 ms durante 5 min` sin avisar a la gente por ruido. ¿Cuáles son los compromisos?

## Ideas clave

- Las herramientas que rodean al código son donde se comunica un equipo. Tickets claros, documentos al día y buenas preguntas ahorran horas.
- Un reporte de error que otra persona pueda reproducir, con evidencia, vale más que una descripción larga.
- Lee los gráficos con cuidado: unidades, percentiles, tasa frente a conteo, marcadores de despliegue, techos.
- Busca en los registros acotando un filtro a la vez; en las trazas, busca la barra más ancha y la escalera.
- En un incidente: confirma, abre un canal, asigna roles, mitiga primero, actualiza según un calendario, deja por escrito las decisiones.
- La IA es una redactora rápida y una testigo poco fiable. Verifica cada afirmación, calcula cada cifra y censura antes de pegar.

## Lecturas adicionales

- [Google SRE Book: Managing Incidents](https://sre.google/sre-book/managing-incidents/) y [Postmortem Culture](https://sre.google/sre-book/postmortem-culture/)
- [Documentación de PagerDuty Incident Response](https://response.pagerduty.com/) (guía de procesos de código abierto)
- [Documentación de Grafana: dashboards y anotaciones](https://grafana.com/docs/grafana/latest/dashboards/)
- [Prometheus: Querying basics](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Documentación de Jaeger](https://www.jaegertracing.io/docs/) y [conceptos de OpenTelemetry](https://opentelemetry.io/docs/concepts/)
- Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (la publicación original sobre los ADR)
- Simon Tatham, [How to Report Bugs Effectively](https://www.chiark.greenend.org.uk/~sgtatham/bugs.html)

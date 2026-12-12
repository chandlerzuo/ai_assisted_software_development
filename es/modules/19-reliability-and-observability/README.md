# Módulo 19: Fiabilidad y observabilidad

> **Diapositivas:** [presentación de la clase](../../slides/19-reliability-and-observability/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** Material de la práctica de Ingeniería de Fiabilidad de Sitios (SRE) que la mayoría de las carreras de informática no enseña en absoluto, además de las partes de manejo de errores y tolerancia a fallos de los cursos de Sistemas distribuidos e Ingeniería de software.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 10 Sistemas operativos, 11 Concurrencia, 12 Redes y la web, 16 Diseño de APIs y contratos. Un servicio P2 funcionando.

## Por qué importa

Tu servicio de venta de entradas (ticketing) P2 funciona en tu computadora portátil. Ahora imagínalo en producción (funcionando en vivo para usuarios reales, a diferencia de en tu propia computadora) la mañana en que sale a la venta un concierto popular. El proveedor de pagos pasa de 200 ms a 20 segundos por llamada. Cada hilo de solicitud (una línea de ejecución independiente que atiende una solicitud; Módulo 11) termina esperándolo. Las solicitudes nuevas se encolan (esperan en fila) detrás de ellos, el balanceador de carga (una máquina que reparte las solicitudes entrantes entre varias copias del servicio) marca el servicio como no saludable, y los usuarios pulsan «reintentar», lo que duplica el tráfico. Nada en tu código es *incorrecto* en el sentido habitual, pero el sistema está caído. Cuando tu jefe te pregunta «¿qué pasó y cuándo empezó?», no tienes registros (logs: un historial escrito de lo que hizo el programa) con IDs de solicitud, ni gráficas de latencia (la latencia es lo que tarda una solicitud), ni alertas (notificaciones automáticas cuando algo parece ir mal). Te enteras por las redes sociales.

La fiabilidad trata de cómo se comporta el software cuando el mundo se porta mal: dependencias lentas, máquinas que se caen, discos llenos, despliegues defectuosos, picos de tráfico. La observabilidad es tu capacidad de *ver* desde fuera lo que está haciendo el sistema, para poder darte cuenta de que está roto y averiguar por qué. Son de las habilidades más importantes para quien se inicia como ingeniero, porque las personas recién graduadas suelen incorporarse a una rotación de guardia (on-call: un calendario en el que los ingenieros se turnan para ser quienes responden cuando el servicio falla) en cuestión de meses.

Las herramientas de IA son especialmente débiles en este terreno. El código generado suele llamar a dependencias (otros servicios o sistemas de los que depende tu código) sin timeout (un límite de cuánto esperar una respuesta), reintenta en un bucle apretado (de inmediato y repetidamente, sin pausa), se traga las excepciones (errores) con `except: pass` (Python para «ignora cualquier error») y registra con `print` (salida de texto simple). Estas decisiones parecen correctas en una demostración y causan caídas en producción. Necesitas conocer los patrones correctos lo bastante bien como para exigirlos.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado podrá:

- **Definir** SLI, SLO y presupuestos de error (todos definidos en la sección 1) para un servicio, y **calcular** el tiempo de inactividad permitido a partir de un objetivo de disponibilidad.
- **Explicar** los modos de fallo habituales (caída, bloqueo, lentitud, sobrecarga, fallo parcial, fallo en cascada) y los patrones que los contienen.
- **Especificar** timeouts correctos, reintentos con espera exponencial y jitter, e idempotencia para las llamadas a dependencias.
- **Instrumentar** (añadir código de medición a) un servicio con registros estructurados, métricas (RED/USE) y trazas distribuidas (todos definidos en la sección 5), y **elegir** qué señal responde a una pregunta dada.
- **Diseñar** alertas accionables basadas en síntomas y en la tasa de consumo (burn rate) del SLO en lugar de en causas.
- **Ejecutar** una respuesta básica a un incidente (el esfuerzo organizado para detener y arreglar un problema en vivo) y **redactar** un análisis posincidente (postmortem) sin culpas (una revisión escrita de lo que salió mal, sin culpar a individuos).
- **Revisar** código generado por IA en busca de timeouts ausentes, reintentos inseguros, errores silenciados y registros poco útiles.

## Conceptos fundamentales

### 1. Qué significa «fiable»: SLI, SLO, presupuestos de error

«El servicio debería ser fiable» no es un requisito. Hazlo medible:

- **SLI (Service Level Indicator, indicador de nivel de servicio):** una cantidad medida que refleja la experiencia del usuario. Normalmente es una proporción entre eventos buenos y eventos totales.
  - *SLI de disponibilidad* (la fracción de tiempo en que el servicio funciona): fracción de solicitudes que tienen éxito (que no son 5xx: un código de estado HTTP que empieza por 5 significa que falló el servidor; Módulo 12).
  - *SLI de latencia:* fracción de solicitudes atendidas más rápido que un umbral (p. ej., < 300 ms).
- **SLO (Service Level Objective, objetivo de nivel de servicio):** una meta para un SLI durante una ventana de tiempo. «El 99.9% de las solicitudes de reserva tienen éxito, medido durante 28 días.»
- **SLA (Service Level Agreement, acuerdo de nivel de servicio):** un *contrato* con consecuencias (reembolsos) si no se cumple. Los SLA son más laxos que los SLO internos. («Servicio» aquí es simplemente un programa en ejecución del que otros dependen.)
- **Presupuesto de error:** `1 − SLO`. Con un SLO del 99.9%, puede fallar el 0.1% de las solicitudes. El presupuesto es una herramienta para tomar decisiones: si lo has gastado, frena el lanzamiento de funcionalidades y arregla la fiabilidad; si te sobra mucho, puedes asumir más riesgo.

La tabla de los «nueves» (99.9% son «tres nueves») usa solo multiplicaciones, pero todo ingeniero debería poder reproducirla de memoria:

| Disponibilidad | Inactividad por cada 30 días | Por año |
|---|---|---|
| 99% | 7.2 horas | 3.65 días |
| 99.9% | 43.2 minutos | 8.8 horas |
| 99.99% | 4.3 minutos | 53 minutos |
| 99.999% | 26 segundos | 5.3 minutos |

Dos datos matemáticos importan en el diseño:

- **Las dependencias en serie se multiplican.** Si tu servicio necesita la base de datos (99.95%) *y* la API de pagos (99.9%) *y* a sí mismo (99.95%) para cada solicitud, lo mejor que puedes lograr es aproximadamente 0.9995 × 0.999 × 0.9995 ≈ 99.8%. Añadir una dependencia obligatoria solo puede reducir la disponibilidad.
- **La redundancia ayuda cuando los fallos son independientes.** Dos réplicas (copias idénticas en ejecución) que están activas el 99% del tiempo cada una dan 1 − 0.01² = 99.99% *si* sus fallos son independientes. Las causas de fallo compartidas (el mismo rack de servidores, el mismo despliegue defectuoso (publicación de código nuevo), la misma configuración (archivo de ajustes)) rompen ese supuesto, y por eso los fallos correlacionados importan más que la fiabilidad de cada componente.

**Latencia: usa percentiles, no promedios.** Si 99 solicitudes tardan 50 ms y una tarda 5 s, la media es ~100 ms, que no describe la experiencia de nadie. Reporta p50 (la mediana: la mitad de las solicitudes son más rápidas), p95 (el 95% son más rápidas), p99 y p99.9 (percentiles). A gran escala, la latencia de cola *es* la experiencia del usuario: una página que hace 50 llamadas al backend tocará el p98 de al menos una llamada en la mayoría de las cargas (1 − 0.98⁵⁰ ≈ 64%).

### 2. Cómo fallan los sistemas

| Fallo | Descripción | Ejemplo |
|---|---|---|
| Caída (crash) | El proceso (un programa en ejecución; Módulo 10) muere | Terminación por falta de memoria (el sistema operativo detiene un programa que usa demasiada memoria), excepción no controlada |
| Bloqueo (hang) | El proceso sigue vivo pero no avanza | Interbloqueo (deadlock: dos tareas esperándose mutuamente; Módulo 11); espera en un socket (una conexión de red) sin timeout |
| Lentitud (fallo gris) | Funciona, pero demasiado despacio | Dependencia degradada; pausas del GC (el recolector de memoria congela brevemente el programa; Módulo 09); un disco que se va llenando |
| Sobrecarga | Más trabajo que capacidad | Pico de tráfico por la venta de entradas |
| Fallo parcial | Algunas operaciones tienen éxito y otras fallan | Una de las tres réplicas de la base de datos (copias mantenidas sincronizadas) tiene un disco defectuoso |
| Fallo en cascada | Un fallo causa otros | Pagos lentos → agotamiento de hilos → fallan las comprobaciones de salud (health checks; ver sección 3) → la carga pasa a otros nodos (máquinas) → también se sobrecargan |
| Cambio defectuoso | Un despliegue o un cambio de configuración rompe cosas | La mayoría de los incidentes en producción empiezan con un cambio |

La lentitud suele ser más peligrosa que una caída. Un servidor caído se detecta rápido y se retira; uno lento sigue aceptando trabajo y acapara recursos en todo el sistema.

### 3. Patrones que contienen los fallos

**Timeouts: toda llamada de red necesita uno.** Sin timeout, una dependencia lenta hace que *tu* servicio se bloquee. Muchos clientes populares (bibliotecas que llaman a otros servicios) no tienen *ningún* timeout por defecto (la biblioteca `requests` de Python, por ejemplo). Elige el timeout a partir de la latencia medida de la dependencia (algo por encima de su p99.9) y de tu propio presupuesto de latencia: si tu endpoint promete 1 s, no puedes gastar 5 s esperando una sola llamada.

En los ejemplos, `timeout=(1.0, 3.0)` significa: abandonar la conexión tras 1 segundo y abandonar la espera de la respuesta tras 3 segundos más.

```python
# AI default: no timeout. Hangs forever if the server stops responding.
resp = requests.post(PAYMENT_URL, json=payload)

# Better: connect timeout and read timeout
resp = requests.post(PAYMENT_URL, json=payload, timeout=(1.0, 3.0))
```

**Reintentos: solo para errores transitorios, con espera creciente y jitter, y solo cuando sea seguro.**

- Reintenta solo los errores que podrían tener éxito la próxima vez: errores de conexión, timeouts, 429, 503. Nunca reintentes un 400 (tu solicitud es incorrecta) ni un 401 (no has iniciado sesión). (429 significa «demasiadas solicitudes»; 503 significa «temporalmente no disponible».)
- Reintenta solo operaciones **idempotentes**, o hazlas idempotentes con una clave de idempotencia (Módulo 16). Reintentar una llamada no idempotente de «cobrar tarjeta» tras un timeout puede cobrar dos veces, porque el timeout no te dice si la primera llamada tuvo éxito.
- Usa **espera exponencial** (esperar 100 ms, 200 ms, 400 ms, …) para no machacar a un servicio que está en apuros, y **jitter** (aleatorizar la espera) para que mil clientes no reintenten todos en el mismo instante (la «estampida», o *thundering herd*). Espera exponencial (backoff) significa esperar más tras cada fallo.
- **Limita** los intentos (p. ej., 3) y el tiempo total.
- Reintenta en **una sola** capa. Si el navegador, el gateway de la API (la puerta de entrada que dirige las solicitudes a los servicios), tu servicio y tu biblioteca cliente reintentan 3 veces cada uno, un solo fallo puede convertirse en 3⁴ = 81 llamadas aguas abajo.

En el código siguiente, `2 ** attempt` es 2 elevado a la potencia `attempt` (1, 2, 4, ...), y `random.uniform(0, x)` elige un número aleatorio entre 0 y x.

```python
import random, time

def call_with_retries(fn, attempts=3, base=0.1, cap=2.0):
    for attempt in range(attempts):
        try:
            return fn()
        except TransientError:
            if attempt == attempts - 1:
                raise
            # "full jitter": sleep a random amount up to the exponential bound
            time.sleep(random.uniform(0, min(cap, base * 2 ** attempt)))
```

**Cortacircuitos (circuit breakers).** Si una dependencia sigue fallando, deja de llamarla durante un tiempo (el circuito está «abierto»), falla rápido y deja pasar periódicamente una solicitud de prueba («semiabierto»). Esto te protege a ti y a la dependencia en apuros.

**Mamparos (bulkheads)** (llamados así por los compartimentos estancos de un barco). Aísla los recursos para que una dependencia lenta no pueda consumirlos todos; por ejemplo, un pool de conexiones (un conjunto fijo de conexiones reutilizables) separado y acotado para el proveedor de pagos.

**Descarte de carga (load shedding) y contrapresión (backpressure)** (hacer retroceder a quienes envían cuando estás lleno). Ante una sobrecarga, es mejor rechazar rápidamente algunas solicitudes (HTTP 503 o 429) que aceptarlas todas y no atender ninguna a tiempo. Las colas acotadas (filas de espera con una longitud máxima) son la herramienta básica. Una cola sin límite solo convierte la sobrecarga en latencia ilimitada y, al final, en quedarse sin memoria (el programa se cae).

**Degradación elegante.** Decide de antemano qué apagar bajo presión. Si el servicio de recomendaciones está caído, muestra la página del evento sin recomendaciones en lugar de una página de error.

**Comprobaciones de salud (health checks)** (una URL o un comando que la plataforma invoca con regularidad para preguntar «¿estás bien?»). Distingue la *liveness* (vitalidad: «el proceso está en ejecución; reiníciame si no») de la *readiness* (disponibilidad para atender: «puedo atender tráfico ahora mismo; envíame solicitudes»). Una comprobación de readiness que llama a todas las dependencias puede sacar de rotación (retirar del conjunto que recibe tráfico) a toda tu flota (todas las copias en ejecución) cuando una dependencia no crítica tiene un contratiempo.

### 4. Manejo de errores en el código

- **Falla de forma ruidosa en la frontera de lo que entiendes.** Captura las excepciones que realmente puedes manejar; deja que las demás se propaguen (suban) hasta un manejador de nivel superior que las registre y devuelva un 500 (el código HTTP de error del servidor).
- **Nunca te tragues los errores.** `except Exception: pass` convierte un fallo visible en corrupción silenciosa de datos.
- **Conserva el contexto.** Vuelve a lanzar con la causa (`raise BookingError(...) from e`) para que la traza de pila (la lista de llamadas a funciones que llevaron al error) muestre el problema original.
- **Distingue los errores del llamante (4xx) de los errores del servidor (5xx).** Solo los 5xx deben contar en contra de tu SLI de disponibilidad.

### 5. Observabilidad: registros, métricas, trazas

El monitoreo (vigilar indicadores conocidos) te dice *si* algo va mal; la observabilidad te permite preguntar *por qué* sin tener que lanzar (publicar) código nuevo. Las tres señales principales:

| Señal | Qué es | Sirve para | Costo |
|---|---|---|---|
| **Registros (logs)** | Registros con marca de tiempo de eventos discretos | Detalles de una solicitud o un error concretos | Gran volumen; caros de almacenar y de buscar |
| **Métricas** | Series temporales numéricas (números registrados a lo largo del tiempo: los contadores solo suben, los medidores suben y bajan, los histogramas cuentan valores por rangos) | Paneles, alertas, tendencias, SLO | Baratas; están agregadas, así que se pierde detalle |
| **Trazas** | El recorrido de una solicitud a través de los servicios, como un árbol de *spans* con tiempos (un span por paso, como una llamada a la base de datos) | Encontrar *dónde* se va el tiempo en una solicitud distribuida | Moderado; normalmente con muestreo (solo se registra una fracción de las solicitudes) |

**Registro estructurado.** Registra pares clave-valor legibles por máquinas (normalmente JSON, un formato de texto con campos con nombre), no frases libres. Incluye siempre un **ID de solicitud / de correlación** para poder encontrar todas las líneas de una misma solicitud a través de los servicios.

```python
# Hard to search, missing context
print("booking failed")

# Structured: searchable, aggregatable, correlatable
log.error("booking_failed", extra={
    "request_id": req_id, "event_id": event_id, "user_id": user_id,
    "seats": len(seat_ids), "reason": "payment_timeout", "duration_ms": 3012,
})
```

Usa los niveles con criterio (DEBUG, INFO, WARNING, ERROR: las etiquetas de gravedad de cada línea de registro, de la más habladora a la más grave). Nunca registres secretos, contraseñas, tokens ni datos personales completos (Módulo 18).

**Métricas.** Dos conjuntos estándar:

- **RED** para servicios dirigidos por solicitudes: **R**ate (tasa, solicitudes/s), **E**rrors (errores, solicitudes fallidas/s), **D**uration (duración, distribución de la latencia).
- **USE** para recursos: **U**tilization (utilización), **S**aturation (saturación, longitud de la cola), **E**rrors (errores).

Registra la latencia como un **histograma** (recuentos de cuántas solicitudes cayeron en cada rango de tiempo) para poder calcular percentiles. No se pueden promediar percentiles entre servidores, pero sí se pueden combinar histogramas. Cuidado con la **cardinalidad**: el número de valores distintos de las etiquetas; una métrica etiquetada por `user_id` crea una serie temporal por usuario y puede tumbar un sistema de métricas. Etiqueta con dimensiones de baja cardinalidad, como el endpoint y el código de estado.

**Trazado (tracing).** Un ID de traza se crea en el borde (donde la solicitud entra por primera vez en tu sistema) y se propaga (se transmite) en las cabeceras (líneas de metadatos etiquetadas de una solicitud; el estándar `traceparent` del W3C) a cada llamada aguas abajo. Cada servicio registra spans. La cascada resultante muestra que, por ejemplo, 2.8 s de una solicitud de 3 s se fueron esperando al proveedor de pagos. **OpenTelemetry** es el estándar independiente de proveedor (funciona con cualquier producto de monitoreo) para emitir las tres señales.

### 6. Alertas

Una **alerta** es una notificación automática (una «página», enviada al teléfono de la persona de guardia) cuando una señal medida cruza un umbral. Toda alerta debe ser **urgente, accionable y con impacto en el usuario**. Si la persona de guardia no puede hacer nada al respecto, no debería recibir una página.

- **Alerta sobre síntomas, no sobre causas.** Avisa (notifica con urgencia) por «tasa de errores por encima del SLO» o «latencia p99 por encima del umbral», no por «CPU al 80%». Una CPU alta que no perjudica a los usuarios no es una emergencia. Las causas son para los paneles (pantallas con gráficas en vivo) y la depuración.
- **Alertas por tasa de consumo (burn rate).** En lugar de alertar por cualquier error, alerta cuando estás consumiendo el presupuesto de error demasiado rápido. Una tasa de consumo de 14.4 sostenida durante una hora gasta el 2% de un presupuesto de 30 días, lo bastante rápido como para despertar a alguien. Un consumo más lento puede abrir un ticket en lugar de enviar una página.
- **Evita la fatiga de alertas.** Las alertas ruidosas enseñan a la gente a ignorar las páginas. Elimina o arregla cualquier alerta que se dispare sin requerir una acción.
- **Cada página tiene un runbook** (una guía paso a paso para responder a una alerta concreta): qué significa esta alerta, cómo comprobar el impacto y los primeros pasos de mitigación.

### 7. Incidentes y análisis posincidente

Cuando las cosas se rompen, la prioridad es **mitigar primero, diagnosticar después.** Revierte el despliegue (vuelve a la versión anterior), haz una conmutación por error (failover: cambiar a un respaldo) o descarta carga (rechaza algunas solicitudes) para detener el impacto en los usuarios, y luego busca la causa raíz.

Roles básicos en un incidente (incluso en un equipo pequeño): una **persona al mando del incidente** que coordina y toma decisiones, alguien que **comunica** el estado, y personas que **hacen el trabajo**. Mantén un registro con marcas de tiempo en un canal compartido.

Tras cada incidente significativo se hace un **análisis posincidente (postmortem) sin culpas**:

1. Resumen e impacto (a quién afectó, durante cuánto tiempo, con qué gravedad, cuánto presupuesto de error se consumió)
2. Cronología (detección, escalamiento, mitigación, resolución)
3. Causa raíz y factores contribuyentes (usa los «cinco porqués»: pregunta «¿por qué?» repetidamente para ir más allá de la causa superficial, y espera más de una causa)
4. Qué salió bien, qué salió mal, dónde tuvimos suerte
5. Acciones de seguimiento, cada una con responsable y fecha límite, centradas en los *sistemas* (mejores alertas, despliegues más seguros, barreras de protección) y no en «ten más cuidado»

«Sin culpas» no significa que nadie sea responsable. Significa asumir que las personas actuaron de forma razonable con lo que sabían, y arreglar el sistema que permitió que una acción razonable causara una caída.

## Qué omitimos (y por qué)

- **Matemáticas formales de ingeniería de fiabilidad** (modelos de disponibilidad de Markov, distribuciones de MTBF: tiempo medio entre fallos). Las reglas de multiplicación anteriores cubren la mayor parte del razonamiento práctico.
- **Productos de monitoreo de proveedores concretos** en profundidad. Las herramientas cambian; los conceptos de RED/USE, SLO y OpenTelemetry se transfieren.
- **Plataformas de ingeniería del caos a gran escala** (herramientas que rompen producción a propósito para probar la resiliencia). Aquí y en P3 hacemos inyección sencilla de fallos (romper cosas deliberadamente para ver qué pasa); los conceptos escalan.
- **Modelos detallados de planificación de capacidad.** El Módulo 25 cubre la estimación aproximada («de servilleta»), que es lo que necesitan quienes se inician como ingenieros.

## Cómo se equivoca la IA

| Modo de fallo | Cómo se ve | Por qué ocurre | Detectar / prevenir |
|---|---|---|---|
| Sin timeouts | `requests.get(url)`, clientes de BD (base de datos) con esperas infinitas por defecto | Valores por defecto en los ejemplos | Lista de verificación para revisión; reglas de lint; la especificación dice «toda llamada saliente tiene un timeout de X» |
| Reintentos ingenuos | `while True: try ... except: continue` (bucle infinito que ignora todos los errores); reintenta los 400; sin espera exponencial ni jitter | El código más simple que «maneja» los errores | Exigir una función auxiliar de reintentos compartida con límite, espera exponencial, jitter y una lista de errores reintentables |
| Reintentar llamadas no idempotentes | Reintento alrededor de «cobrar tarjeta» | No razona sobre los efectos secundarios | Preguntar «¿y si la primera llamada tuvo éxito?»; exigir claves de idempotencia |
| Excepciones silenciadas | `except Exception: pass` o `return None` | Hace que la demostración deje de fallar | Tratarlo como un comentario de revisión bloqueante |
| Registro con sentencias print | `print(f"error {e}")` sin contexto ni ID de solicitud | Tutoriales | Exigir un logger estructurado con ID de solicitud |
| Registrar datos sensibles | Registrar cuerpos completos de solicitudes, incluidas contraseñas o tokens | Depuración «útil» | Redacción (ocultar valores sensibles); revisar las líneas de registro |
| Métricas de alta cardinalidad | Etiquetas con IDs de usuario o URL sin procesar | No conoce los costos del sistema de métricas | Revisar los conjuntos de etiquetas |
| Alertas basadas en causas | «Alertar si CPU > 70%» | Habitual en blogs antiguos | Preguntar «¿qué impacto en el usuario indica esto?» |
| Comprobaciones de salud profundas | La sonda de readiness (la comprobación que pregunta «¿puedes recibir tráfico?») llama a todas las dependencias | Parece exhaustivo | Separar liveness y readiness; incluir solo las dependencias críticas |
| Colas y pools sin límite | `queue.Queue()` (una fila de espera de Python) sin maxsize; creación ilimitada de hilos | Funciona con la carga de las pruebas | Pruebas de carga (simular tráfico intenso; Módulo 21); exigir límites explícitos |

## Laboratorios (LLM de código abierto)

### Laboratorio 19.1: Instrumenta P2

- **Objetivo:** Añadir registro estructurado, métricas RED y trazado a tu servicio P2, y construir un panel que responda «¿está saludable?».
- **Preparación:** Aider con un modelo de 14B o más si es posible. Tu repositorio de P2. Opcionalmente, ejecuta Prometheus (recopila y almacena métricas) y Grafana (dibuja paneles) (o Jaeger para las trazas) en local mediante Docker Compose (una herramienta que inicia varios contenedores a partir de un archivo de configuración; Herramientas T6), con todos los puertos enlazados a `127.0.0.1` (solo esta computadora puede conectarse; `"127.0.0.1:9090:9090"`).
- **Pasos:**
  1. Escribe tú primero la especificación. Ejemplo: *"Every request gets a request ID (accept an incoming `X-Request-ID` header (a custom metadata line) if present, otherwise generate one) and returns it in the response. All logs are JSON with fields `ts, level, msg, request_id, route, status, duration_ms`. Never log request bodies or the `Authorization` header. Expose Prometheus metrics at `/metrics` (a URL that Prometheus reads regularly): a counter `http_requests_total{route,method,status}` and a histogram `http_request_duration_seconds{route,method}`. Route labels use the route template (`/events/{id}`, with a placeholder), never the raw path (`/events/123`)."*
  2. Dale esa especificación al agente y deja que la implemente. Revisa el diff contra la especificación línea por línea.
  3. Genera tráfico (un bucle sencillo de solicitudes `curl`, donde `curl` es un comando de terminal que envía una solicitud web, incluyendo algunas incorrectas que devuelvan 4xx). Comprueba que el ID de solicitud aparece tanto en la respuesta como en los registros, y que las etiquetas de las métricas usan plantillas.
  4. Pide al agente (el asistente de programación con IA) que añada trazado con OpenTelemetry para las solicitudes entrantes y las llamadas a la base de datos. Examina una traza.
  5. Construye (o describe, si no ejecutas Grafana) tres paneles: tasa de solicitudes, proporción de errores y latencia p50/p95/p99 por ruta.
- **Qué buscar:** Los agentes suelen etiquetar las métricas con la ruta sin procesar (`/events/123`, con lo que la cardinalidad se dispara), registrar toda la solicitud incluidas las cabeceras de autenticación, u olvidarse de propagar el ID de solicitud a las tareas en segundo plano.
- **Entregable:** Especificación, notas de la revisión del diff, líneas de registro de ejemplo, una captura de pantalla o descripción del panel, y una lista de las violaciones de la especificación que detectaste.

### Laboratorio 19.2: Timeouts, reintentos y una dependencia que se porta mal

- **Objetivo:** Ver cómo una dependencia lenta tumba tu servicio y luego arreglarlo con timeouts, reintentos acotados con jitter y una alternativa de respaldo (fallback).
- **Preparación:** Un pequeño servidor falso de «proveedor de pagos» (pídele a la IA que lo escriba, unas 30 líneas) en `127.0.0.1:9100` (esta computadora, puerto 9100), con retraso y tasa de errores configurables. La especificación de P2 trata la confirmación como pagada al instante, así que para este laboratorio amplías `POST /v1/holds/{id}/confirm` (el endpoint, es decir, la URL, que finaliza la reserva de un asiento retenido) para que llame al proveedor falso antes de crear la reserva. Los laboratorios 21.2 y 21.3 reutilizan este proveedor.
- **Pasos:**
  1. Pide al agente que integre el proveedor falso en el proceso de pago *sin darle más indicaciones*. Inspecciona lo que produjo: ¿timeouts? ¿reintentos? ¿idempotencia?
  2. Pon el retraso del proveedor en 30 s. Lanza 50 solicitudes de pago concurrentes (p. ej., con `xargs -P`, un comando de terminal que ejecuta muchas copias de un comando en paralelo, o con un script pequeño). ¿Qué les pasa a *otros* endpoints, como `GET /events`? Registra las latencias.
  3. Escribe una especificación precisa de la corrección: timeouts de conexión y de lectura; como máximo 2 reintentos solo ante errores de conexión, timeouts y 503; espera exponencial con jitter completo; una clave de idempotencia en cada llamada de pago; un 503 claro al cliente cuando el pago no esté disponible.
  4. Haz que el agente la implemente. Escribe pruebas con el proveedor falso configurado para (a) siempre lento, (b) fallar una vez y luego tener éxito, (c) devolver 400. Verifica con aserciones el número de llamadas que recibió el proveedor en cada caso.
  5. Repite el paso 2. Compara.
  6. ★ Añade un cortacircuitos sencillo y demuestra que, una vez abierto, las solicitudes fallan rápido sin tocar al proveedor.
- **Qué buscar:** La primera versión de la IA normalmente no tiene timeout. Cuando se le piden reintentos, los modelos suelen reintentar ante todas las excepciones (incluidos los 400), olvidar el jitter o reintentar sin clave de idempotencia.
- **Entregable:** Mediciones de latencia antes y después, tu especificación, las pruebas y un párrafo sobre lo que mostraron los recuentos de llamadas al proveedor.

### Laboratorio 19.3: SLO, alertas y un incidente simulado

- **Objetivo:** Definir SLO para P2, escribir alertas, realizar un simulacro de incidente cronometrado y redactar un análisis posincidente.
- **Preparación:** Cualquier modelo de chat; tu P2 instrumentado del Laboratorio 19.1. Trabajen en parejas.
- **Pasos:**
  1. Define dos SLO para P2 (disponibilidad y latencia del endpoint de reservas). Calcula el presupuesto de error mensual (el número de solicitudes a las que se permite fallar) en solicitudes, suponiendo 1 millón de solicitudes de reserva al mes.
  2. Escribe reglas de alerta: una página de consumo rápido y un ticket de consumo lento. Pide al modelo que las critique y luego contrasta sus sugerencias con la §6.
  3. **Simulacro:** tu pareja rompe en secreto tu servicio en ejecución de una de varias maneras (introduce una consulta lenta (un comando de base de datos que tarda demasiado), inyecta errores en el 10% de las solicitudes, llena el disco del contenedor de la base de datos (un entorno de ejecución aislado; Herramientas T6), despliega una configuración con una contraseña de BD incorrecta). Tienes 20 minutos, usando solo tus paneles, registros y trazas, para detectar, mitigar y diagnosticar. Tu pareja lleva la cronología.
  4. Redacta un análisis posincidente sin culpas con la plantilla de la §7. Pide al modelo que lo revise en busca de lenguaje culpabilizador y de acciones de seguimiento vagas («ten más cuidado»).
- **Qué buscar:** Cuánto tarda la detección, qué señal te llevó realmente a la causa y qué señal te habría gustado tener.
- **Entregable:** Documento de SLO, reglas de alerta, la cronología del simulacro y el análisis posincidente.

## Lista de verificación para revisión

- [ ] Toda llamada de red saliente (HTTP, BD, caché, cola) tiene un timeout explícito, y los timeouts caben dentro del presupuesto de latencia del propio llamante.
- [ ] Reintentos: solo ante errores transitorios, con límite, espera exponencial con jitter, en una sola capa y solo para operaciones idempotentes o con claves de idempotencia.
- [ ] Sin excepciones silenciadas; los errores conservan su causa; los 4xx y los 5xx se distinguen correctamente.
- [ ] Las colas, los pools y los límites de concurrencia están acotados, y hay un comportamiento definido cuando se llenan.
- [ ] Los registros son estructurados, incluyen un ID de solicitud, usan niveles apropiados y no contienen secretos ni datos personales innecesarios.
- [ ] Las métricas cubren RED para cada endpoint; la latencia usa histogramas; las etiquetas tienen baja cardinalidad.
- [ ] El contexto de la traza se propaga a las llamadas aguas abajo y al trabajo en segundo plano.
- [ ] Liveness y readiness están separadas; la readiness solo comprueba las dependencias críticas.
- [ ] Las alertas nuevas se basan en síntomas, son accionables y están enlazadas a un runbook.
- [ ] Para una dependencia nueva: ¿qué les pasa a *nuestros* usuarios cuando está lenta o caída?

## Ejercicios

1. **Nueves.** Tu SLO es 99.95% durante 30 días. ¿Cuántos minutos de caída total permite? Si atiendes 2,000 solicitudes/s a un ritmo constante, ¿cuántas solicitudes fallidas permite?
2. **Matemáticas de dependencias.** Una ruta de solicitud requiere un servicio de autenticación (99.95%), la API (99.9%) y la base de datos (99.99%), todos independientes. ¿Cuál es la mejor disponibilidad posible? ¿Qué componente mejorarías primero y por qué?
3. **Percentiles.** Dada esta lista de 20 latencias (ms) — 12, 15, 11, 14, 13, 900, 16, 12, 14, 13, 15, 11, 1200, 14, 12, 13, 15, 14, 12, 13 — calcula la media, el p50 y el p95 (por rango más cercano, *nearest-rank*). ¿Qué número pondrías en un panel y por qué?
4. **Encuentra los errores.** Identifica al menos cuatro problemas de fiabilidad:
   ```python
   def checkout(order):
       while True:
           try:
               r = requests.post(PAY_URL, json={"amount": order.total})
               return r.json()
           except Exception as e:
               print("retrying", e)
   ```
5. **Amplificación de reintentos.** Una solicitud pasa por un gateway, el servicio A y el servicio B hasta llegar a una base de datos. Cada capa reintenta hasta 3 veces (4 intentos en total). Si la base de datos está caída, ¿cuántas llamadas a la base de datos genera una solicitud de usuario? Propón una solución.
6. **Elige la señal.** Para cada pregunta, indica si recurrirías primero a registros, métricas o trazas: (a) ¿La tasa de errores es mayor que ayer? (b) ¿Por qué falló la solicitud `abc123`? (c) ¿Qué llamada aguas abajo hace lento el pago? (d) ¿Ha cambiado la latencia p99 desde el despliegue?
7. **¿Buena o mala alerta?** Clasifica y corrige: (a) «CPU > 80% durante 5 min»; (b) «Proporción de reservas exitosas < 99% en 5 min y en 1 h»; (c) «Cualquier línea de registro ERROR»; (d) «Disco al 95% en el host de la base de datos».
8. ★ **Tasa de consumo.** Con un SLO del 99.9% a 30 días, ¿qué tasa de errores corresponde a una tasa de consumo de 14.4? ¿Cuánto presupuesto se gasta si dura 1 hora? ¿Y 6 horas?
9. ★ **Crítica de un análisis posincidente.** Reescribe esta lista de acciones de seguimiento para que sea sin culpas y sistémica: «1. Alex debería probar con más cuidado. 2. No desplegar los viernes. 3. Tener cuidado con el archivo de configuración.»

## Ideas clave

- La fiabilidad hay que medirla: los SLI y los SLO la definen; los presupuestos de error la convierten en decisiones.
- Lento es peor que caído. Los timeouts en cada llamada de red no son negociables.
- Los reintentos pueden curar errores transitorios o causar caídas. Usa espera exponencial, jitter, límites, una sola capa e idempotencia.
- Acota todo: colas, pools, concurrencia. Es preferible rechazar trabajo rápidamente que aceptar trabajo que no puedes terminar.
- Los registros estructurados con IDs de solicitud, las métricas RED con histogramas y las trazas hacen que los problemas se puedan diagnosticar.
- Avisa por síntomas visibles para el usuario; cada página necesita una acción y un runbook.
- En los incidentes, mitiga primero. Después, redacta un análisis posincidente sin culpas que arregle los sistemas, no a las personas.

## Lecturas adicionales

- Beyer, Jones, Petoff, Murphy (eds.), *Site Reliability Engineering* (Google, 2016), gratuito en <https://sre.google/books/>, especialmente los capítulos sobre SLO, monitoreo de sistemas distribuidos y manejo de la sobrecarga. También *The Site Reliability Workbook*, el capítulo «Alerting on SLOs».
- Marc Brooker, «Timeouts, retries, and backoff with jitter», Amazon Builders' Library: <https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/>
- Michael Nygard, *Release It!*, 2.ª ed. (Pragmatic Bookshelf, 2018): patrones y antipatrones de estabilidad.
- Documentación de OpenTelemetry: <https://opentelemetry.io/docs/>
- Charity Majors, Liz Fong-Jones, George Miranda, *Observability Engineering* (O'Reilly, 2022).
- Dean y Barroso, «The Tail at Scale», *Communications of the ACM*, 2013.

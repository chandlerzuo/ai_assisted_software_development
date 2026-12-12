# Módulo 24: Patrones de sistemas distribuidos

> **Diapositivas:** [presentación de la clase](../../slides/24-distributed-systems-patterns/index.html), con visualizaciones animadas y demos
> **Reemplaza / condensa:** la segunda mitad de un curso de sistemas distribuidos (mensajería, manejo de fallos, coordinación), más el material de patrones de integración que normalmente solo se aprende en el trabajo.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Prerrequisitos:** 11 Concurrencia, 15 Modelado de datos y bases de datos, 16 Diseño de APIs y contratos, 19 Fiabilidad y observabilidad, 23 Fundamentos de diseño de sistemas

## Por qué importa

En cuanto el trabajo cruza una red, desaparecen tres cosas que en una sola máquina dabas por sentadas. Una llamada puede **fallar**. Puede **tener éxito sin que te enteres** (la respuesta se perdió). Y puede **ocurrir dos veces** (reintentaste). Un servicio de reservas que cobra una tarjeta de crédito, envía un correo de confirmación y actualiza un mapa de asientos son en realidad tres sistemas que pueden fallar de forma independiente y en cualquier orden.

Imagina que un worker de P3 (el tercer proyecto del curso) cobra la tarjeta y luego se cae antes de marcar el trabajo como terminado. La cola vuelve a entregar el trabajo, el worker cobra la tarjeta otra vez y al cliente se le factura dos veces. Cada línea del worker podría pasar una revisión de código por separado. El error está en el *patrón*: el sistema asumió entrega exactamente una vez, algo que ninguna cola ofrece en realidad.

Este módulo enseña el pequeño conjunto de patrones que hacen que los sistemas distribuidos sean correctos a pesar de los fallos: mensajería asíncrona, idempotencia, el outbox, sagas, contrapresión, limitación de tasa y elección de líder. Son justamente los lugares donde el código generado por IA parece terminado y no lo está. El camino feliz funciona en una demo, y los caminos de fallo solo aparecen en producción.

## Objetivos de aprendizaje

Después de este módulo, podrás:

- **Explicar** por qué la *entrega* exactamente una vez es imposible en general, y cómo la entrega al menos una vez más un procesamiento idempotente logra *efectos* exactamente una vez.
- **Elegir** entre llamadas síncronas, colas punto a punto y temas de publicación/suscripción (pub/sub) para una interacción dada.
- **Diseñar** un consumidor idempotente con claves de idempotencia o tablas de deduplicación, y revisar código de IA en busca de errores de idempotencia.
- **Aplicar** el patrón de outbox transaccional para evitar el problema de la doble escritura.
- **Diseñar** una saga con acciones compensatorias para un flujo de negocio de varios pasos.
- **Diseñar** contrapresión y limitación de tasa (token bucket) para que la sobrecarga degrade el servicio de forma controlada.
- **Explicar** por qué los candados distribuidos y la elección de líder necesitan arrendamientos (leases) y tokens de cercado (fencing tokens).
- **Inyectar** fallos (caídas, duplicados, retrasos) para comprobar que estos patrones realmente se sostienen.

## Conceptos clave

**Términos clave usados a lo largo del módulo** (versiones en lenguaje sencillo; cada uno se desarrolla más abajo):

- **Mensaje / cola / consumidor / productor:** un mensaje es un paquete pequeño de datos que describe un trabajo o un evento. Una cola es una fila de espera que guarda mensajes. Un productor mete mensajes; un consumidor los saca y hace el trabajo. Un **worker** es un programa consumidor que se ejecuta de forma continua.
- **Ack (acuse de recibo):** la señal del consumidor a la cola que dice «terminé con este mensaje, puedes borrarlo».
- **Broker:** el programa servidor que ejecuta las colas y los temas (Kafka, RabbitMQ, SQS).
- **Transacción (ACID):** un grupo de cambios en una base de datos que o se aplican todos o no se aplica ninguno. «ACID» es el conjunto de garantías que las bases de datos ofrecen para esto (Módulo 15).
- **RPS:** solicitudes por segundo. **Latencia:** cuánto tarda una solicitud.
- **Idempotente:** seguro de hacer dos veces (se define en la sección 4).

### 1. Las ocho falacias, en breve

Quienes empiezan con sistemas distribuidos suelen asumir que: la red es fiable, la latencia es cero, el ancho de banda es infinito, la red es segura, la topología no cambia, hay un solo administrador, el costo de transporte es cero y la red es homogénea. Las ocho son falsas, y cada una ha causado caídas reales. La consecuencia más importante: **un timeout (rendirse tras esperar demasiado una respuesta) no dice nada sobre si la operación ocurrió o no.**

```
client ──request──► server   (server processes it, commits)
client ◄──response── ✗       (response lost)
client: "timeout. Did it work?"   ← you cannot know
```

Por eso, toda operación que reintentes debe ser segura de repetir. Eso es la **idempotencia**, y aparece en todas las secciones siguientes.

### 2. Comunicación síncrona vs. asíncrona

| | Síncrona (HTTP/RPC: una solicitud que espera la respuesta; RPC significa llamar a una función que se ejecuta en otra máquina) | Asíncrona (cola/tema) |
|---|---|---|
| ¿El llamador espera? | Sí | No. Encola y sigue adelante. |
| Acoplamiento | El llamador falla si el llamado está caído | El productor sigue funcionando; la cola amortigua |
| Latencia | Menor para una sola llamada | Mayor de extremo a extremo, pero suaviza los picos |
| Buena para | Lecturas, solicitudes de cara al usuario que necesitan una respuesta inmediata | Correos, procesamiento de pagos, redimensionar imágenes, difusión (fan-out), todo lo que sea lento o reintentable |

**Regla general:** mantén corto y síncrono el camino de la solicitud de cara al usuario, y manda a una cola todo lo que no necesite terminar antes de responder.

### 3. Colas y pub/sub

- **Cola punto a punto** (por ejemplo SQS, colas de RabbitMQ, listas o streams de Redis; Redis es un almacén de datos rápido en memoria que también puede actuar como cola): cada mensaje lo procesa **un** consumidor de un grupo. Úsala para repartir trabajo.
- **Tema de publicación/suscripción** (por ejemplo temas de Kafka, SNS, pub/sub de Redis): cada mensaje llega a **todos** los grupos de suscriptores (un conjunto de consumidores que se reparten el trabajo de una suscripción). Úsalo para difundir eventos («BookingConfirmed») a muchos servicios independientes: correo, analítica, invalidación de caché.
- **Brokers basados en log** (Kafka, Redis Streams) guardan los mensajes en un log ordenado y reproducible, particionado por clave (el log se divide en carriles independientes, y los mensajes con la misma clave caen en el mismo carril). El orden solo se garantiza **dentro de una partición**, así que todos los eventos de una misma reserva deben usar la misma clave.

**Semántica de entrega**

| Semántica | Cómo | Riesgo |
|---|---|---|
| A lo sumo una vez | Ack antes de procesar | Se pierden mensajes si hay una caída |
| Al menos una vez | Procesar, *y luego* ack | **Duplicados** ante una caída o una reentrega. Es el valor por defecto realista. |
| Efectos exactamente una vez | Al menos una vez + procesamiento idempotente (o procesamiento transaccional dentro de un mismo sistema) | Requiere un diseño deliberado |

**Tiempo de visibilidad / plazo de ack:** cuando un consumidor toma un mensaje, este queda oculto para los demás consumidores durante *T* segundos. Si el consumidor no hace ack dentro de *T* (porque se cayó, o simplemente va lento), el mensaje se vuelve a entregar, posiblemente *mientras el primer consumidor todavía trabaja en él*. Así que los duplicados pueden ser **concurrentes**, no solo secuenciales.

**Mensajes venenosos y colas de mensajes fallidos (DLQ, dead-letter queues):** un mensaje que siempre falla (mal formado, o que dispara un error) se reintenta eternamente y bloquea el avance. Limita los reintentos, luego muévelo a una DLQ, genera alertas según la profundidad de la DLQ y da a quienes operan el sistema una forma de inspeccionar y reproducir los mensajes.

**Reintentos:** usa retroceso exponencial (esperar más tras cada fallo: 1 s, 2 s, 4 s, ...) con **jitter** (una cantidad aleatoria añadida para que los clientes no reintenten todos en el mismo instante) (`sleep(random(0, base * 2**attempt))`). Sin jitter, los clientes que fallan reintentan en oleadas sincronizadas. Reintenta solo los errores que puedan ser transitorios (timeouts, 503, limitación de tasa), nunca los errores de validación de la familia 400. (Códigos de estado HTTP: 503 significa «servidor temporalmente no disponible», 429 significa «estás enviando demasiadas solicitudes», y los códigos 4xx como 400 significan «tu solicitud en sí es incorrecta», así que reintentar no puede ayudar.)

### 4. Idempotencia

Una operación es **idempotente** si hacerla dos veces tiene el mismo efecto que hacerla una. `SET seat_status = 'booked'` es idempotente (ejecutarla diez veces deja el asiento reservado). `balance = balance - 50` no lo es.

**Consumidores idempotentes.** Dale a cada mensaje un ID único y registra los IDs procesados **en la misma transacción que el efecto**:

```python
def handle(msg):
    with db.transaction():
        inserted = db.execute(
            "INSERT INTO processed_messages (id) VALUES (%s) ON CONFLICT DO NOTHING",   # insert; silently skip if this id already exists
            msg.id,
        ).rowcount
        if inserted == 0:
            return                     # already processed; just ack
        db.execute("UPDATE seats SET status='booked', booking_id=%s WHERE id=%s",
                   msg.booking_id, msg.seat_id)
    queue.ack(msg)
```

¿Por qué en la misma transacción? Si registras el ID y aplicas el efecto en pasos separados, una caída entre ambos te deja con un duplicado o con un mensaje perdido.

**Claves de idempotencia para APIs.** Para una API no idempotente como «cobrar tarjeta» o «crear reserva», el cliente genera una clave (un UUID, un identificador único aleatorio) y la envía en un encabezado (header; información adicional etiquetada que se adjunta a una solicitud HTTP). El servidor guarda `(clave → resultado)`. Si la misma clave llega de nuevo, devuelve el resultado guardado en lugar de repetir la acción. Las APIs de pagos funcionan así. La clave debe tener alcance por cliente y almacenarse de forma durable, y hay que manejar las solicitudes concurrentes con la misma clave (una restricción de unicidad (una regla de la base de datos que rechaza valores duplicados) más un estado «procesando»).

**Efectos secundarios externos** como enviar un correo o llamar a un tercero no pueden formar parte de tu transacción de base de datos. O bien el tercero acepta una clave de idempotencia, o aceptas una pequeña probabilidad de duplicado (para correos, normalmente es aceptable), o registras primero «a punto de enviar» y concilias después.

### 5. El problema de la doble escritura y el outbox transaccional

Este es un error común, que las herramientas de IA generan todo el tiempo:

```python
def book(seat_id, user_id):
    db.execute("UPDATE seats SET status='booked' ...")   # 1. write DB
    db.commit()
    queue.publish("BookingConfirmed", {...})             # 2. publish event
```

«Doble escritura» (dual write) significa escribir en dos sistemas separados (aquí una base de datos y una cola) como si fuera un solo paso lógico. Una caída entre los pasos 1 y 2 significa que el asiento queda reservado pero nunca se envía la confirmación. Invertir el orden produce el error opuesto: sale un evento de una reserva que nunca se confirmó en la base de datos. **No se puede** escribir de forma atómica en dos sistemas distintos.

**Patrón outbox:** escribe el evento en una tabla `outbox` **en la misma transacción de base de datos** que el cambio de negocio. Un proceso relay aparte lee las filas del outbox sin enviar, las publica y las marca como enviadas.

```
┌──────────── one DB transaction ───────────┐
│ UPDATE seats ...                          │
│ INSERT INTO outbox (id, type, payload)    │
└───────────────────────────────────────────┘
        relay: SELECT unsent FROM outbox → publish → mark sent
```

El relay puede caerse después de publicar pero antes de marcar la fila como enviada, así que puede publicar dos veces. Eso es de nuevo entrega al menos una vez, lo que significa que **los consumidores deben ser idempotentes** (usa el ID de la fila del outbox como ID del mensaje). Las herramientas de captura de cambios de datos (CDC) como Debezium implementan el relay leyendo el log de la base de datos (el archivo donde la base de datos registra cada cambio que hace).

### 6. Sagas: transacciones entre servicios

Una operación de negocio como «reservar un boleto» puede abarcar varios servicios: reservar un asiento → cobrar el pago → emitir el boleto. No existe una transacción ACID distribuida práctica (existe el commit en dos fases, un protocolo donde todos los servicios votan «listo» y luego todos confirman a la vez, pero es lento, frágil y rara vez se usa entre servicios). Una **saga** divide la operación en transacciones locales, cada una con una **acción compensatoria** que la deshace en sentido semántico:

| Paso | Acción | Compensación |
|---|---|---|
| 1 | Reservar asiento (estado = retenido, expira en 10 min) | Liberar asiento |
| 2 | Cobrar la tarjeta | Reembolsar |
| 3 | Emitir el boleto | Anular el boleto |

Si el paso 2 falla, se ejecuta la compensación del paso 1. Si el paso 3 falla, se ejecutan las compensaciones del 2 y luego del 1.

- **Orquestación:** un coordinador central (una máquina de estados, es decir, un registro de en qué paso va el flujo, guardado en la base de datos) conduce los pasos. Es más fácil de entender, probar y monitorear. Es la opción recomendada por defecto.
- **Coreografía:** cada servicio reacciona a los eventos del servicio anterior. Está menos centralizada, pero es más difícil de seguir cuando hay más de unos pocos pasos.

Propiedades clave: cada paso y cada compensación deben ser **idempotentes** (se reintentarán). Las compensaciones son *semánticas*, no reversiones reales: un reembolso no es lo mismo que no haber cobrado, y el cliente puede ver ambos movimientos. Y los estados intermedios son visibles para otros, así que diseña estados como `held` de forma explícita.

### 7. Contrapresión y descarte de carga

Cuando los productores superan a los consumidores, *algo* tiene que ceder. Las colas sin límite solo convierten una sobrecarga en agotamiento de memoria (quedarse sin RAM) o en un atraso de varias horas. Opciones:

- **Colas acotadas:** cuando se llenan, bloquean al productor o rechazan la solicitud (HTTP 429/503). Rechazar rápido es mejor que fallar lento.
- **Descarte de carga (load shedding):** bajo sobrecarga, descarta primero el trabajo de baja prioridad (la analítica antes que el pago).
- **Límites de concurrencia:** limita las solicitudes en curso por instancia, por ejemplo con el tamaño del pool de conexiones a la base de datos (un conjunto fijo de conexiones reutilizables). La ley de Little da la relación: **L = λ · W** (solicitudes en curso = tasa de llegada × tiempo en el sistema). Con 500 RPS y 0.2 s por solicitud, necesitas unas 100 plazas concurrentes. Si la latencia sube a 2 s, necesitas 1,000. Por eso las dependencias lentas agotan los pools de hilos (el número fijo de tareas que un programa puede ejecutar a la vez).
- **Timeouts en todas partes,** con cada timeout descendente más corto que el ascendente, para que los llamadores no esperen un trabajo que ya nadie quiere.
- **Cortacircuitos (circuit breakers):** tras fallos repetidos hacia una dependencia, falla rápido durante un periodo de enfriamiento en lugar de seguir sobrecargándola.

Las **salas de espera virtuales** para las ventas de boletos son un patrón de contrapresión. Admiten usuarios a un ritmo que el camino de reserva pueda manejar, y dan a todos los demás un lugar en la fila.

### 8. Limitación de tasa

La limitación de tasa protege tu servicio de clientes abusivos o con errores y garantiza equidad.

**Token bucket** (el algoritmo más común): un cubo guarda hasta *B* tokens y se rellena a *r* tokens/segundo, y cada solicitud consume uno. Esto permite ráfagas de hasta *B* y a la vez impone un promedio a largo plazo de *r*.

```python
def allow(bucket, now):
    elapsed = now - bucket.last
    bucket.tokens = min(bucket.capacity, bucket.tokens + elapsed * bucket.rate)
    bucket.last = now
    if bucket.tokens >= 1:
        bucket.tokens -= 1
        return True
    return False
```

Otros algoritmos: **ventana fija** (simple, pero permite ráfagas de 2× en los bordes de la ventana), **log/contador de ventana deslizante** (más preciso) y **cubo con fuga** (leaky bucket; suaviza la salida a una tasa constante).

**Limitación de tasa distribuida:** con varias instancias de la aplicación, los contadores por proceso permiten que un cliente obtenga N× el límite. Usa un almacén compartido (Redis con un script Lua atómico, un programa pequeño que Redis ejecuta como un paso indivisible, o `INCR` + `EXPIRE`, comandos que suman 1 a un contador y lo hacen desaparecer tras un tiempo), o acepta límites aproximados por instancia de `limit / N`. Decide qué ocurre si el almacén del limitador está caído: **fallar abierto** (permitir las solicitudes, con riesgo de sobrecarga) o **fallar cerrado** (denegarlas, con riesgo de una caída del servicio). Para la mayoría de las APIs, lo correcto es fallar abierto. Para los límites de intentos de inicio de sesión, fallar cerrado.

Devuelve `429 Too Many Requests` con un encabezado `Retry-After` (que le dice al cliente cuántos segundos esperar).

### 9. Coordinación: candados, arrendamientos, elección de líder

A veces exactamente un nodo debe hacer algo: ejecutar el trabajo nocturno, ser dueño de una partición o actuar como primario de la base de datos.

- **La elección de líder** se apoya en un sistema de consenso (etcd, ZooKeeper, Consul o una base de datos con consistencia fuerte; consenso significa que varias máquinas se ponen de acuerdo de forma fiable en una sola respuesta aunque algunas fallen) para acordar un líder. **No construyas el tuyo.**
- **Arrendamientos (leases):** el liderazgo o un candado se concede por un tiempo limitado (digamos 10 s) y hay que renovarlo. Si quien lo tiene muere, el arrendamiento expira y otro toma el relevo.
- **El problema de la pausa:** un líder puede pausarse (una pausa del GC, en la que el recolector de basura del lenguaje congela el programa para recuperar memoria; una migración de VM, en la que una máquina virtual se mueve entre hosts; una laptop con la tapa cerrada) por más tiempo que su arrendamiento, despertar y seguir actuando mientras un nuevo líder ya está activo. Eso es el split brain (dos nodos que creen que mandan).
- **Tokens de cercado (fencing tokens):** cada vez que se concede el candado, viene con un número creciente (33, luego 34, ...). El recurso protegido rechaza las escrituras con un token menor que el más alto que haya visto. Eso convierte «dos líderes» de corrupción de datos en una escritura rechazada.

```
Leader A (token 33) ── GC pause ──────────────► write(token=33) ✗ rejected
Leader B (token 34) ──────► write(token=34) ✓
```

Un comando de Redis `SET key value NX PX 10000` (establecer la clave solo si no existe, con expiración a los 10,000 ms) usado como candado sirve para la **eficiencia** (evitar trabajo duplicado que es inofensivo si ocurre). No basta para la **corrección** (cuando el trabajo duplicado corrompe datos) a menos que el recurso también compruebe tokens de cercado. A menudo el diseño correcto más simple evita por completo los candados: usa una restricción de unicidad de la base de datos o una actualización condicional (`UPDATE seats SET status='held' WHERE id=? AND status='available'`) y revisa el número de filas afectadas.

### 10. Probar estos patrones: inyección de fallos

Nada de esto se puede verificar leyendo el camino feliz. Pruébalo **provocando los fallos**:

- Mata workers a mitad del procesamiento (`docker kill <container>` detiene de golpe un contenedor, un programa empaquetado y aislado; `kill -9 <PID>` detiene a la fuerza el proceso con ese número de ID de proceso, sin darle oportunidad de limpiar).
- Entrega cada mensaje dos veces (un arnés de pruebas que duplica mensajes).
- Añade latencia y corta conexiones (Toxiproxy, un proxy que simula una mala red; `tc netem`, un comando de Linux que añade retraso artificial o pérdida de paquetes).
- Detén el broker o la base de datos durante 30 s y luego vuelve a levantarlos.
- Verifica después las **invariantes** (afirmaciones que siempre deben cumplirse): ningún asiento reservado dos veces, cada reserva confirmada tiene exactamente un cobro, cada fila del outbox se envía tarde o temprano, DLQ vacía o explicada.

Esto es **ingeniería del caos** (romper cosas a propósito para ver si el sistema sobrevive) a pequeña escala. P3 la exige.

## Lo que omitimos (y por qué)

- **Los detalles internos de los protocolos de consenso** (Paxos, Raft). Usa implementaciones existentes. Lo importante a este nivel es saber *que* la elección de líder necesita consenso y cercado.
- **El commit en dos fases en profundidad.** Rara vez se usa entre servicios en los sistemas modernos. Basta saber que existe y por qué las sagas suelen ganar.
- **Relojes vectoriales, CRDT y teoría formal del orden.** Son importantes para quienes construyen bases de datos, no para quienes desarrollan aplicaciones típicas.
- **Ajuste específico de cada broker** (rebalanceo de particiones de Kafka, configuración de transacciones exactamente una vez). Es trabajo de documentación, que se hace cuando se necesita.
- **Service mesh y descomposición en microservicios a gran escala.** La mayoría de los sistemas en los que trabajarás al principio tienen un puñado de servicios. Los microservicios prematuros son un costo, no un beneficio.

## Cómo se equivoca la IA en esto

| Modo de fallo | Cómo se ve | Detección |
|---|---|---|
| Asume entrega exactamente una vez | El consumidor no deduplica; incrementa contadores o cobra tarjetas directamente | Pregunta «¿qué pasa si este mensaje se entrega dos veces? ¿Y de forma concurrente?». Ejecuta una prueba de entrega duplicada. |
| Ack antes de procesar | `msg.ack()` al principio del manejador «para evitar la reentrega» | Mira dónde ocurre el ack respecto de los efectos secundarios. |
| Dobles escrituras | Un commit a la base de datos seguido de `publish()`, o al revés | Busca publicaciones o llamadas HTTP junto a los commits; exige un outbox. |
| Deduplicación fuera de la transacción | Comprueba `if id in processed` y luego procesa en un paso aparte | Verifica que el registro de deduplicación y el efecto se confirmen de forma atómica. |
| Reintentos sin retroceso ni jitter, o que reintentan errores no reintentables | `while True: try ... except: continue` (reintenta para siempre, al instante, ante cualquier error) | Busca los bucles de reintento con grep; revisa la clasificación de errores y el límite. |
| Colas sin límite y sin DLQ | `queue.Queue()` sin maxsize; reentrega infinita | Pregunta qué pasa con una carga 10× mayor y con un mensaje mal formado. |
| Candados distribuidos ingenuos | Candado de Redis sin expiración, o sin cercado en una sección crítica para la corrección | Pregunta qué pasa si quien lo tiene se pausa 30 s. |
| Limitación de tasa en proceso presentada como global | Un diccionario de contadores en la memoria de la aplicación | Ejecuta 3 instancias y prueba el límite. |
| Sagas sin idempotencia en la compensación | Un reembolso emitido dos veces en un reintento | Ejecuta las compensaciones dos veces en las pruebas. |

Los modelos locales pequeños cometen estos errores casi siempre, lo que los hace buenos contrincantes de práctica para este módulo.

## Laboratorios (LLM de código abierto)

### Laboratorio 24.1: Rompe el worker

- **Objetivo:** ver cómo la entrega al menos una vez crea duplicados y luego corregirlo con idempotencia.
- **Preparación:** un modelo de 7B o más con Aider; Docker Compose (una herramienta que inicia varios contenedores desde un archivo de configuración) con Postgres (una base de datos) y Redis (Redis Streams como cola), o RabbitMQ. Usa tu worker de P3 si ya existe.
- **Pasos:**
  1. Prompt: *"Write a worker that consumes `charge` jobs from a Redis Stream consumer group and inserts a row into a `charges` table, then acks."* Revisa el código: ¿dónde está el ack? ¿Hay alguna deduplicación?
  2. Escribe un script de verificación de invariantes: `SELECT job_id, COUNT(*) FROM charges GROUP BY job_id HAVING COUNT(*) > 1` no debe devolver filas (lista cualquier job_id que aparezca más de una vez, es decir, un cobro duplicado).
  3. Encola 1,000 trabajos. Mientras se procesan, ejecuta `docker kill` sobre el worker varias veces y reinícialo. Luego ejecuta la verificación de invariantes. Cuenta los duplicados.
  4. Escribe tú mismo la especificación de la corrección (tabla de deduplicación, misma transacción) y luego pide a la IA que la implemente. Repite el paso 3 hasta que la invariante se cumpla en varias ejecuciones.
  5. Bonus: haz que el procesamiento sea más lento que el timeout de visibilidad/reclamación y demuestra que los duplicados pueden ser *concurrentes*. ¿Tu corrección sigue funcionando? (Debería, si usa una restricción de unicidad.)
- **Entregable:** un informe de laboratorio con el conteo de duplicados antes y después, el código final del manejador anotado con *por qué* importa cada línea, y el script de invariantes.

### Laboratorio 24.2: Outbox

- **Objetivo:** corregir un error de doble escritura.
- **Pasos:**
  1. Pide a la IA un endpoint de reservas que actualice la base de datos y publique un evento `BookingConfirmed`. Probablemente producirá una doble escritura.
  2. Inyecta una caída entre el commit y la publicación (`os._exit(1)`, que mata el proceso de Python al instante, detrás de una bandera de entorno, una variable de entorno que activa la caída). Muestra el evento perdido.
  3. Especifica e implementa una tabla outbox y un relay. Inyecta caídas en el relay entre la publicación y el marcado como enviado. Demuestra que ocurren duplicados y que tu consumidor idempotente los absorbe.
- **Entregable:** un diagrama de secuencia del diseño final y los resultados de las pruebas.

### Laboratorio 24.3: Limitador de tasa y contrapresión

- **Objetivo:** comparar algoritmos de limitación de tasa y ver el comportamiento ante sobrecarga.
- **Pasos:**
  1. Pide a la IA que implemente un token bucket y un limitador de ventana fija. Escribe tú mismo pruebas de estilo propiedad: en cualquier ventana de 1 segundo, las solicitudes permitidas ≤ capacidad + tasa. Encuentra la ráfaga en el borde de la ventana fija.
  2. Mueve el token bucket a Redis con un script atómico. Ejecuta 3 instancias de la aplicación y verifica que el límite es global.
  3. Haz una prueba de carga (inunda con tráfico simulado) de tu servicio de P3 más allá de su capacidad, con y sin una cola acotada y un límite de concurrencia. Grafica la latencia y la tasa de errores. ¿Qué configuración falla de forma controlada?
- **Entregable:** las gráficas, más un párrafo que argumente a favor de fallar abierto o fallar cerrado para el limitador de *tu* P3.

## Lista de verificación para revisión

- [ ] Para cada consumidor de mensajes: ¿qué ocurre ante una entrega duplicada? ¿Y ante una entrega duplicada concurrente?
- [ ] ¿El ack va después del efecto secundario? ¿La deduplicación se registra de forma atómica con el efecto?
- [ ] ¿Hay alguna escritura en dos sistemas (BD + cola, BD + llamada HTTP) sin un outbox o una clave de idempotencia?
- [ ] ¿Los reintentos usan retroceso exponencial acotado con jitter, y solo para errores reintentables?
- [ ] ¿Las colas están acotadas? ¿Hay una DLQ con alertas y una vía de reproducción?
- [ ] ¿Toda llamada de red tiene un timeout? ¿Los timeouts descendentes son más cortos que los ascendentes?
- [ ] Para cada flujo de varios pasos: ¿cuáles son los estados intermedios y cuáles las compensaciones? ¿Las compensaciones son idempotentes?
- [ ] ¿Se usa algún «candado» para la corrección? Si es así, ¿tiene arrendamiento y cercado, o una actualización condicional o una restricción de unicidad puede reemplazarlo?
- [ ] ¿La limitación de tasa es global o por instancia? ¿Qué pasa si el almacén del limitador está caído?
- [ ] ¿Son válidos los supuestos sobre el orden de los mensajes (misma clave de partición para eventos relacionados)?
- [ ] ¿Hay una prueba de inyección de fallos que demuestre cada uno de los puntos anteriores?

## Ejercicios

1. Explica en tres frases por qué un cliente que recibe un timeout de una API de pagos no puede saber si el cobro ocurrió, y qué debería ofrecer la API para que los reintentos sean seguros.
2. Clasifica cada caso como idempotente o no, y haz idempotentes los que no lo sean: (a) `DELETE /bookings/42`, (b) `POST /bookings`, (c) `UPDATE accounts SET balance = balance + 10`, (d) «enviar correo de bienvenida», (e) `PUT /users/7/email`.
3. **Encuentra los errores:**
   ```python
   def worker():
       while True:
           msg = queue.receive()
           queue.ack(msg)
           if msg.id in processed_ids:   # processed_ids is a Python set
               continue
           charge_card(msg.user, msg.amount)
           processed_ids.add(msg.id)
   ```
4. Diseña una saga para «transferir un boleto del usuario A al usuario B por un precio»: los pasos, las compensaciones y los estados intermedios visibles para los usuarios.
5. Un servicio recibe 800 RPS y la latencia promedio es de 50 ms. ¿Cuántas solicitudes hay en curso en promedio? Una dependencia se ralentiza y la latencia pasa a 1.5 s. ¿Cuántas ahora? Si cada instancia tiene un pool de 100 workers en 4 instancias, ¿qué ocurre?
6. Un token bucket tiene capacidad 10 y se rellena a 2 tokens/s. Empezando lleno, un cliente envía 15 solicitudes en t = 0 y luego una solicitud cada 0.25 s. ¿Qué solicitudes se permiten durante los primeros 3 segundos?
7. ★ Un compañero propone un candado de Redis (con expiración de 30 s) alrededor de «asignar el siguiente asiento disponible». Describe una línea de tiempo concreta que asigne un asiento dos veces y luego propón un diseño sin candado que siga siendo correcto.
8. ★ Tu relay publica los eventos del outbox por lotes. Los eventos de una misma reserva deben procesarse en orden (creada → pagada → cancelada). ¿Qué necesitas del broker y del relay para garantizarlo? ¿Qué pasa si un evento del lote no se puede publicar?

## Ideas clave

- A través de una red, un timeout significa «desconocido». Todo lo que reintentes debe ser idempotente.
- Asume entrega al menos una vez. Los efectos exactamente una vez vienen de consumidores idempotentes que deduplican en la misma transacción que el efecto.
- Nunca escribas en dos sistemas y esperes lo mejor. Usa el outbox transaccional.
- Las sagas reemplazan las transacciones distribuidas con pasos locales más compensaciones idempotentes.
- Las colas acotadas, los timeouts, los límites de concurrencia y el descarte de carga hacen que la sobrecarga sea una degradación controlada en lugar de un colapso.
- Los candados para la corrección necesitan arrendamientos y tokens de cercado. Prefiere las actualizaciones condicionales y las restricciones de unicidad cuando puedas.
- Nada de esto está verificado hasta que inyectas el fallo y compruebas la invariante.

## Lecturas adicionales

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulos 8 (los problemas de los sistemas distribuidos), 11 (procesamiento de flujos) y 12.
- Chris Richardson, *Microservices Patterns* (Manning). Sagas, outbox y consumidores idempotentes.
- Martin Kleppmann, ["How to do distributed locking"](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html), 2016.
- Marc Brooker, ["Exponential Backoff and Jitter"](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), AWS Architecture Blog.
- Amazon Builders' Library: ["Making retries safe with idempotent APIs"](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) y ["Using load shedding to avoid overload"](https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/).
- Peter Deutsch et al., "The Eight Fallacies of Distributed Computing."

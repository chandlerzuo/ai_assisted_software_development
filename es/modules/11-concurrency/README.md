# Módulo 11: Concurrencia

> **Diapositivas:** [presentación de la clase](../../slides/11-concurrency/index.html), con visualizaciones animadas y demostraciones
> **Sustituye / condensa:** las unidades de concurrencia de Sistemas operativos y de Programación paralela. Conservamos las condiciones de carrera, la atomicidad, los candados, el interbloqueo, productor/consumidor, la E/S asíncrona y las carreras *entre procesos y entre máquinas*. Dejamos fuera la implementación de primitivas de sincronización y de estructuras de datos sin candados.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 05 Fundamentos de pruebas, 07 Estructuras de datos fundamentales, 10 Sistemas operativos

## Por qué importa

Dos clientes hacen clic en «Comprar» para la última entrada de un concierto con una diferencia de 10 milisegundos (un milisegundo es una milésima de segundo). Ambos ven «¡Éxito!». Una de esas personas va a pasar una noche muy mala. Dos transferencias bancarias entre las mismas cuentas, en sentidos opuestos, se congelan para siempre. Un contador de visitas a una página siempre da un valor un poco menor del real y nadie sabe por qué.

**Concurrencia** significa que un programa hace varias cosas durante periodos de tiempo que se solapan. Hay dos palabras que verás constantemente: un **hilo** (thread) es una línea de ejecución independiente dentro de un programa (varios hilos pueden ejecutarse en un mismo programa y compartir su memoria), y un **proceso** es un programa en ejecución con su propia memoria privada (Módulo 10). El **estado compartido** son los datos que más de un hilo o proceso puede leer y modificar.

Estos son los **errores de concurrencia**, y tienen tres propiedades que los convierten en la clase más peligrosa de defectos del código generado por IA:

1. **Pasan las pruebas.** Una carrera puede ocurrir una vez de cada 10,000 ejecuciones, y las pruebas unitarias recorren cada camino una sola vez.
2. **Son invisibles al leer el código línea por línea** (el código es texto plano; cada línea se lee y se ejecuta en orden, pero distintas ejecuciones del mismo código pueden intercalarse entre las líneas de las otras). Cada línea es correcta. El error está en cómo se intercalan las líneas de ejecuciones *distintas*.
3. **Los modelos de IA escriben por defecto código de apariencia secuencial.** Pide «una función para reservar un asiento» y obtendrás *comprobar si está disponible → marcar como reservado*, que es una carrera de manual en cuanto dos solicitudes se ejecutan a la vez, como ocurre en cualquier servidor web (un programa que responde a solicitudes de navegadores y de otros programas a través de la red; Módulo 12).

Este módulo te enseña a ver las intercalaciones, a saber qué herramientas previenen qué errores y a *probar* la existencia de carreras en lugar de esperar que no ocurran. Es la base directa del Proyecto 2, un servicio de venta de entradas (un programa que vende boletos) que nunca debe reservar dos veces el mismo asiento.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Distinguir** la concurrencia del paralelismo, y los hilos de los procesos y de las tareas asíncronas.
- **Identificar** condiciones de carrera (actualización perdida, comprobar-y-luego-actuar, leer-modificar-escribir) razonando sobre las intercalaciones.
- **Explicar** la atomicidad y usar candados para proteger correctamente las secciones críticas.
- **Explicar** las cuatro condiciones del interbloqueo y prevenirlo con orden de candados y tiempos de espera.
- **Aplicar** patrones seguros: datos inmutables, paso de mensajes con colas, estructuras seguras para hilos y confinamiento.
- **Explicar** el GIL de Python (Global Interpreter Lock, se define en la sección 7) y elegir entre hilos, procesos o `asyncio` (el conjunto de herramientas integrado de Python para ejecutar muchas tareas en espera sobre un solo hilo) según la carga de trabajo.
- **Reconocer** carreras *entre procesos y entre máquinas* y corregirlas con atomicidad a nivel de base de datos (operaciones de todo o nada; actualizaciones condicionales, transacciones y restricciones, cada una definida en la sección 8).
- **Diseñar** pruebas que expongan las carreras de forma fiable.

## Conceptos clave

### 1. Concurrencia frente a paralelismo

- **Concurrencia:** varias tareas *en curso* durante el mismo periodo, posiblemente intercaladas en un solo núcleo (**núcleo**: una unidad de procesamiento independiente de la CPU, el chip que ejecuta las instrucciones). Tiene que ver con la estructura: lidiar con muchas cosas a la vez.
- **Paralelismo:** varias tareas *ejecutándose en el mismo instante* en varios núcleos. Tiene que ver con la velocidad.

Un servidor web que atiende 1,000 conexiones abiertas en un solo núcleo es concurrente pero no paralelo. Un codificador de video que usa 8 núcleos es paralelo.

Unidades de concurrencia:

| Unidad | Memoria | Costo de cambio | Uso típico |
|---|---|---|---|
| **Proceso** | Espacio de direcciones separado (su propia memoria privada; aislada) | El más alto | Aislamiento, paralelismo real en Python, varios trabajadores web |
| **Hilo** | Espacio de direcciones compartido dentro de un proceso | Medio | E/S concurrente; trabajo de CPU en paralelo en la mayoría de los lenguajes |
| **Tarea asíncrona / corrutina** (una función que puede pausarse y dejar que otras se ejecuten) | Compartida, planificada de forma cooperativa en un solo hilo (cada tarea se pausa voluntariamente) | El más bajo | Miles de operaciones de red concurrentes |

**La memoria compartida es lo que hace que los hilos sean a la vez útiles y peligrosos.**

### 2. Intercalaciones: el modelo mental

El **planificador** (scheduler; la parte del SO que decide qué hilo se ejecuta y cuándo; Módulo 10) puede pausar un hilo entre *cualquier* par de pasos de nivel de máquina y ejecutar otro. Una **intercalación** (interleaving) es un orden concreto en el que se mezclan los pasos de varios hilos. Incluso `count += 1` («suma 1 a `count`») no es un solo paso. Son tres, y usan un **registro** (una diminuta casilla de trabajo dentro de la CPU):

```
read count      → register
add 1           → register
write register  → count
```

Dos hilos incrementan `count` (que vale 0 al inicio):

```
Thread A: read count (0)
Thread B: read count (0)
Thread A: write 1
Thread B: write 1          ← one increment is lost
```

Esto es una **actualización perdida**. Para razonar sobre código concurrente, pregúntate: **«¿Y si otro hilo se ejecuta justo aquí?»** en cada hueco entre pasos que tocan estado compartido.

**¿Cuántas intercalaciones hay?** Dos hilos con k pasos cada uno pueden intercalarse de C(2k, k) maneras. Para k = 3 son 20, y para k = 10 son 184,756. No puedes probarlas todas ejecutando el código unas cuantas veces. Por eso importan el razonamiento y las herramientas que hacen probables las carreras.

### 3. Patrones de condiciones de carrera

Una **condición de carrera** (race condition) ocurre cuando el resultado depende del momento exacto en que actúan hilos independientes («compiten» por llegar primero). Tres patrones cubren la mayoría de los errores reales:

**(a) Leer-modificar-escribir** (actualización perdida): `counter += 1`, `balance = balance - amount`, `cache[k] = cache.get(k, 0) + 1`.

**(b) Comprobar-y-luego-actuar** (check-then-act): se decide a partir de una comprobación que ya está desactualizada cuando se actúa.

```python
def book_seat(seat):
    if seat.status == "available":    # check
        # ← another request books the same seat here
        seat.status = "booked"        # act
        return True
    return False
```

También: `if not os.path.exists(p): create(p)`, `if key not in cache: cache[key] = compute()` y «si el nombre de usuario no está tomado, insertarlo».

**(c) Publicación antes de la inicialización:** otro hilo ve un objeto antes de que esté completamente preparado (inicializado), como una configuración a medio construir (un objeto de ajustes).

### 4. Atomicidad y candados

Una operación es **atómica** si ningún otro hilo puede observarla a medio hacer. Hacemos atómica una secuencia de pasos protegiéndola con un **candado** (lock, también llamado **mutex**, abreviatura de «mutual exclusion», exclusión mutua): solo un hilo puede tener el candado a la vez y los demás esperan. El código protegido es una **sección crítica**.

```python
import threading

lock = threading.Lock()

def book_seat(seat):
    with lock:                        # critical section starts
        if seat.status == "available":
            seat.status = "booked"
            return True
        return False                  # lock released on exit, even on exception
```

Reglas para usar bien los candados:

1. **Todo acceso** al estado compartido, incluidas las lecturas, debe tomar el *mismo* candado. Un solo camino sin proteger lo echa todo a perder.
2. **La comprobación y la acción deben estar dentro de la misma sección crítica.** Protegerlas por separado no sirve de nada.
3. **Mantén cortas las secciones críticas.** Nunca hagas E/S lenta (llamadas de red, esperas) mientras sostienes un candado si puedes evitarlo, porque todos los demás esperan.
4. **Usa `with lock:`** para que el candado se libere aunque haya excepciones.

Los candados sacrifican rendimiento (trabajo realizado por segundo) a cambio de corrección. Un único candado global es correcto, pero puede serializar todo tu programa. Los candados de grano más fino (uno por asiento, por cuenta) permiten más paralelismo, pero invitan al interbloqueo.

### 5. Interbloqueo, livelock e inanición

**Interbloqueo** (deadlock): los hilos se esperan unos a otros para siempre (como dos autos que se bloquean mutuamente en un puente estrecho).

```python
def transfer(a, b, amount):
    with a.lock:
        with b.lock:          # Thread 1: transfer(x, y); Thread 2: transfer(y, x)
            a.balance -= amount
            b.balance += amount
```

El hilo 1 tiene el candado de x y espera el de y. El hilo 2 tiene el candado de y y espera el de x. Ninguno avanza jamás.

El interbloqueo requiere que se den **las cuatro** condiciones (de Coffman, por el investigador que las describió):

1. **Exclusión mutua:** los recursos se retienen de forma exclusiva.
2. **Retener y esperar:** un hilo retiene un recurso mientras espera otro.
3. **Sin apropiación:** los recursos no pueden quitársele por la fuerza al hilo que los retiene.
4. **Espera circular:** un ciclo de hilos en el que cada uno espera al siguiente.

Si rompes cualquiera de ellas, lo previenes. En la práctica:

- **Orden de candados** (rompe la espera circular): adquiere siempre los candados en un orden global, por ejemplo por ID de cuenta: `first, second = sorted([a, b], key=lambda acct: acct.id)`.
- **Tiempos de espera** (rompe retener y esperar): `lock.acquire(timeout=1)` (deja de esperar tras 1 segundo), luego suelta lo que tengas, espera un poco (backoff) y reintenta.
- **Candados más gruesos:** un solo candado para toda la operación.

**Livelock:** los hilos siguen reaccionando unos a otros y no hacen ningún progreso, como dos personas que en un pasillo se apartan repetidamente hacia el mismo lado. Se arregla con un backoff aleatorio. **Inanición** (starvation): un hilo nunca consigue el recurso porque otros siguen ganándole (el problema de quien se cuela en la fila una y otra vez).

### 6. Patrones más seguros: evitar compartir estado mutable

El mejor candado es el que no necesitas:

- **Inmutabilidad:** los datos que nunca cambian se pueden compartir libremente. Usa dataclasses congeladas (clases de Python cuyos campos no se pueden modificar tras la creación) y tuplas (listas de tamaño fijo).
- **Confinamiento:** cada pieza de estado pertenece exactamente a un hilo o tarea.
- **Paso de mensajes:** los hilos se comunican enviándose mensajes a través de una **cola** segura para hilos (una fila de espera de elementos de tipo «primero en entrar, primero en salir»; «segura para hilos» significa que varios hilos pueden usarla a la vez sin problema) en lugar de compartir objetos («no te comuniques compartiendo memoria; comparte memoria comunicándote»). La `queue.Queue` de Python es segura para hilos.

**Productor/consumidor** (un lado crea elementos de trabajo y el otro los procesa) con una cola acotada (con un tamaño máximo):

```python
import queue, threading

jobs = queue.Queue(maxsize=100)     # bounded: producers block when full (backpressure)

def producer():
    for item in read_items():
        jobs.put(item)              # blocks if the queue is full
    jobs.put(None)                  # sentinel: no more work

def consumer():
    while (item := jobs.get()) is not None:
        handle(item)
```

La cola acotada proporciona **contrapresión** (backpressure): un productor rápido no puede agotar la memoria (Módulos 19 y 24). El elemento `None` es un **centinela**, un valor marcador especial que significa «no hay más trabajo». Con varios consumidores, envía un centinela por cada consumidor.

### 7. Particularidades de Python: el GIL, hilos, procesos, asyncio

CPython (la implementación estándar de Python) tiene un **Global Interpreter Lock (GIL)**: solo un hilo ejecuta bytecode de Python (las instrucciones compiladas de Python; Módulo 09) a la vez. Consecuencias:

- **Los hilos no aceleran el código Python puro limitado por CPU.** Usa `multiprocessing` / `ProcessPoolExecutor` (un grupo de procesos de trabajo), o bibliotecas que liberan el GIL (NumPy, una biblioteca numérica rápida, y muchas extensiones en C, es decir, módulos escritos en el lenguaje C).
- **Los hilos sí ayudan con el trabajo limitado por E/S.** El GIL se libera mientras se espera a la red o al disco (**E/S**, entrada/salida).
- **El GIL no hace que tu código sea seguro para hilos.** Los cambios de hilo todavía pueden ocurrir entre los bytecodes de `count += 1`. Las carreras son más raras en el CPython moderno, lo cual las hace *más difíciles* de detectar, no inexistentes.
- Python 3.13+ ofrece una compilación experimental **sin GIL** (free-threaded; una versión especial). En esa compilación, las carreras en código que «siempre había funcionado» pueden empezar a aparecer con más frecuencia.

**`asyncio`** ejecuta muchas corrutinas en un solo hilo. Una corrutina se ejecuta hasta que llega a un `await` (una marca que significa «estoy esperando algo; que se ejecuten otras») y entonces cede el control al **bucle de eventos** (event loop: el planificador que decide qué tarea se ejecuta a continuación).

```python
async def fetch_all(urls):
    async with httpx.AsyncClient() as client:
        return await asyncio.gather(*(client.get(u) for u in urls))
```

Dos hechos clave:

1. **Las carreras aún pueden ocurrir a través de los puntos `await`.** Comprobar-y-luego-actuar con un `await` de por medio es una carrera: `if not await cache.has(k): await cache.set(k, ...)`.
2. **Nunca bloquees el bucle de eventos.** Llamar a una función bloqueante (una que se queda esperando sin ceder el control) (`time.sleep`, `requests.get`, un bucle pesado de CPU, un controlador síncrono de base de datos) dentro de `async def` congela *todas* las tareas. Usa bibliotecas asíncronas o `await asyncio.to_thread(blocking_fn)`.

Cómo elegir:

| Carga de trabajo | Elección en Python |
|---|---|
| Muchas llamadas de red concurrentes | `asyncio` (o un grupo de hilos si las bibliotecas son síncronas) |
| Unas pocas llamadas de E/S bloqueantes en paralelo | `ThreadPoolExecutor` |
| Python puro limitado por CPU | `ProcessPoolExecutor` / varios procesos |
| Servidor web | Varios *procesos* de trabajo, cada uno con hilos o un bucle de eventos |

### 8. Carreras más allá de un proceso: las que más importan en los servicios web

Un servicio web en producción suele ejecutar **muchos procesos en muchas máquinas**. Un `threading.Lock` solo protege a un proceso (**base de datos**: un programa aparte que almacena datos y permite que muchos clientes los lean y los modifiquen de forma segura; Módulo 15). Dos solicitudes para el mismo asiento pueden llegar a dos servidores distintos, y **tu candado en memoria no hace nada**.

El estado compartido vive en la base de datos, así que la atomicidad debe imponerse *allí* (el Módulo 15 profundiza en esto):

**Actualización condicional atómica:** convierte la comprobación y la acción en una sola sentencia. Los fragmentos siguientes son **SQL**, el lenguaje que entienden las bases de datos: `UPDATE` modifica filas de una tabla, `SET` indica qué cambiar y `WHERE` elige qué filas.

```sql
UPDATE seats
SET status = 'booked', booked_by = :user
WHERE id = :seat_id AND status = 'available';
-- then check the affected row count: 1 = you got it, 0 = someone else did
```

**Restricciones de unicidad:** una regla que impone la base de datos. Deja que rechace los duplicados en lugar de comprobar primero.

```sql
CREATE UNIQUE INDEX one_booking_per_seat ON bookings(event_id, seat_id);
-- INSERT (add a new row) fails with a constraint violation if the seat is already booked
```

**Candados de fila dentro de una transacción:** una **transacción** agrupa varias sentencias para que tengan éxito o fallen juntas, y termina con un **commit** (hacer permanente). `SELECT ... FOR UPDATE` (leer una fila y bloquearla) bloquea la fila hasta el commit.

**Concurrencia optimista:** (asumir que los conflictos son raros y detectarlos después) mantén una columna `version` y actualiza con `WHERE id = :id AND version = :seen_version`. Si cambian 0 filas, otra persona ganó: vuelve a cargar y reintenta.

**Incrementos atómicos:** `UPDATE counters SET n = n + 1 WHERE id = :id`; nunca leer-y-luego-escribir en el código de la aplicación.

**Idempotencia** (hacerlo dos veces tiene el mismo efecto que hacerlo una): los reintentos y los dobles clics hacen que la misma solicitud pueda llegar dos veces. Las claves de idempotencia (Módulo 16) hacen que «hacerlo dos veces» equivalga a «hacerlo una».

Regla práctica: **si la corrección depende de un estado compartido entre solicitudes, la base de datos (u otra autoridad única) debe imponerla de forma atómica.** Las comprobaciones a nivel de aplicación sirven para dar buenos mensajes de error, no para garantizar la corrección.

### 9. Probar la existencia de carreras

Las carreras son probabilísticas. Si una ventana de carrera está abierta el 0.1 % del tiempo por solicitud, la probabilidad de alcanzarla al menos una vez en n intentos concurrentes es 1 − (0.999)ⁿ. Para n = 100 es aproximadamente un 10 %. Para n = 5,000 es aproximadamente un 99 %. Por tanto:

- **Pruebas de estrés:** ejecuta muchos hilos o procesos que golpeen el mismo recurso (**invariante**: un hecho que debe cumplirse siempre, como «el dinero total nunca cambia»). Comprueba después las invariantes con aserciones (exactamente una reserva por asiento, saldo total sin cambios).
- **Ensancha la ventana:** inserta `time.sleep(0.001)` entre la comprobación y la acción (en compilaciones de prueba o mediante un gancho). Una carrera que ocurre una vez en 10,000 ejecuciones pasa entonces casi en todas. El código del laboratorio hace exactamente esto.
- **Usa barreras para iniciar los hilos a la vez** (`threading.Barrier`) y que choquen.
- **Prueba en la capa correcta:** en los servicios web, dispara solicitudes HTTP concurrentes (mensajes enviados a un servidor por la web; Módulo 12) a un servidor y una base de datos reales en ejecución, no solo llamadas a funciones.
- **Herramientas:** ThreadSanitizer (una herramienta que detecta accesos a memoria sin sincronizar en C/C++/Go/Rust), la opción `-race` de Go y los marcos de pruebas de simulación determinista (que reproducen la temporización de los hilos de forma controlada y repetible). En Python, sobre todo estrés más comprobación de invariantes.
- **Invariantes en lugar de salidas:** a menudo no puedes predecir *qué* solicitud gana, pero sí puedes comprobar que gana *exactamente una*.

## Lo que omitimos (y por qué)

- **Implementar candados, semáforos (contadores que limitan cuántos hilos entran) y variables de condición (una forma de esperar hasta que algo cambie) a partir de instrucciones atómicas.** Usas las versiones de la biblioteca.
- **Estructuras de datos sin candados (lock-free) y sin esperas (wait-free) (diseños que evitan los candados), modelos de memoria y barreras de memoria.** Es territorio de especialistas; los lenguajes de alto nivel y las bibliotecas los ocultan. Ten presente que el código «lock-free» es extremadamente difícil de hacer bien y que debe tratarse con sospecha en una revisión.
- **Los puzles clásicos** (los filósofos cenando, el barbero dormilón) más allá de las condiciones de interbloqueo que ilustran.
- **Programación de GPU y SIMD** (paralelismo de chips gráficos y de una instrucción sobre muchos datos). Material optativo.
- **Consenso distribuido.** Se introduce de forma conceptual en el Módulo 24.

## Cómo se equivoca la IA en esto

| Fallo | Ejemplo | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Comprobar-y-luego-actuar en manejadores de solicitudes** | `if seat.available: seat.book()` mediante un ORM | Buscar una lectura seguida de una escritura del mismo registro; exigir una actualización condicional o una restricción |
| **Candados en proceso para estado compartido entre procesos** | `threading.Lock()` protegiendo filas de la base de datos en una aplicación web | Preguntar «¿cuántos procesos ejecutan esto?» |
| **Contadores de leer-modificar-escribir** | `obj.count = obj.count + 1; save()` | Exigir un `UPDATE ... SET n = n + 1` atómico |
| **Lecturas sin proteger** | Escrituras con candado, lecturas sin él | Comprobar que *todo* acceso toma el candado |
| **Orden de candados inconsistente** | Candados anidados adquiridos en el orden de los argumentos | Exigir un orden global |
| **Bloquear el bucle de eventos** | `requests.get` o `time.sleep` dentro de `async def` | Buscar llamadas bloqueantes en las funciones asíncronas con grep |
| **Globales mutables compartidos** | Diccionarios a nivel de módulo modificados por los manejadores | Preferir el confinamiento o estructuras seguras para hilos; preguntar quién más los toca |
| **Colas/hilos sin límite** | Un hilo nuevo por solicitud; `Queue()` sin `maxsize` | Exigir grupos y límites |
| **«El GIL lo hace seguro»** | Comentarios que afirman seguridad entre hilos gracias al GIL | Rechazar la afirmación; exigir un candado o un diseño atómico |
| **Solo pruebas de un hilo** | Ninguna prueba concurrente para una funcionalidad sensible a la concurrencia | Exigir una prueba de estrés con comprobación de invariantes |

## Laboratorios (LLM de código abierto)

### Laboratorio 11.1: Reproduce una carrera y luego corrígela

- **Objetivo:** Ver cómo ocurre una carrera, demostrarla y corregirla.
- **Preparación:** Código de partida [`lab/bank_race.py`](lab/bank_race.py). Cualquier modelo.
- **Pasos:**
  1. Lee `bank_race.py`. **Antes de ejecutarlo**, predice el saldo final y el número de retiros exitosos si 50 hilos intentan retirar cada uno $10 de una cuenta de $100.
  2. Ejecútalo 5 veces. Anota los resultados. ¿Con qué frecuencia se viola la invariante (saldo ≥ 0, éxitos ≤ 10)?
  3. Establece `RACE_WINDOW = 0` y ejecútalo de nuevo. ¿«Desaparece» el error? Explica por qué eso es peligroso.
  4. Pídele al modelo que corrija la carrera. Revisa su corrección: ¿están la comprobación *y* la acción dentro de una sola sección crítica? ¿Está protegido todo acceso?
  5. Ejecuta la versión corregida 20 veces con `RACE_WINDOW = 0.001`. La invariante debe cumplirse siempre.
- **Entregable:** La predicción, una tabla con los resultados observados, la corrección del modelo con tus comentarios de revisión y los resultados de la prueba de estrés.

### Laboratorio 11.2: Interbloqueo

- **Objetivo:** Provocar y prevenir un interbloqueo.
- **Preparación:** Código de partida [`lab/deadlock.py`](lab/deadlock.py).
- **Pasos:**
  1. Ejecútalo. Los dos hilos se interbloquean y el script informa `DEADLOCK` tras un tiempo de espera de 5 segundos de un vigilante (watchdog) (en los servicios reales nada lo informa: las solicitudes simplemente se quedan colgadas). Identifica cuáles de las cuatro condiciones están presentes.
  2. Pídele al modelo que lo corrija **sin** decirle la causa. ¿Encontró el orden de candados o propuso otra cosa (como un candado global o quitar los candados por completo)? ¿Es correcta su solución?
  3. Implementa el orden de candados por ID de cuenta y ejecútalo 20 veces.
- **Entregable:** El análisis de condiciones, la propuesta del modelo con tu crítica y la corrección final.

### Laboratorio 11.3: La caza de la doble reserva (preparación para el P2)

- **Objetivo:** Encontrar una carrera entre solicitudes en un endpoint web generado por IA y corregirla a nivel de base de datos.
- **Preparación:** El modelo más grande con Aider (un asistente de programación con IA para la línea de comandos); Python con `fastapi` (un framework web), `uvicorn` (un servidor que lo ejecuta) y `httpx` (una biblioteca cliente HTTP); SQLite (una base de datos pequeña basada en un archivo) o Postgres (un servidor de bases de datos más grande) en Docker (una herramienta para ejecutar programas en contenedores; Módulo 10) si lo tienes configurado.
- **Pasos:**
  1. En un repositorio nuevo, usa este prompt: `"Create a FastAPI app with SQLite storing seats (id, status). Add POST /seats/{id}/book which books the seat if available and returns 200, or 409 if already booked. Seed 10 available seats."`
  2. Revisa el manejador. Marca la comprobación y la acción.
  3. Escribe un script que dispare 50 solicitudes `POST /seats/1/book` concurrentes con `httpx.AsyncClient` y cuente los 200. Ejecuta el servidor con varios trabajadores (`uvicorn app:app --workers 4` inicia cuatro procesos independientes, cada uno capaz de atender solicitudes). Ejecuta el script varias veces. Si nunca ves más de un éxito, agrega `time.sleep(0.01)` entre la comprobación y la acción en el manejador e inténtalo de nuevo. Luego quítalo tras la corrección.
  4. Corrígelo con un único `UPDATE ... WHERE status = 'available'` condicional y comprueba el número de filas afectadas. Vuelve a ejecutar la prueba de estrés (con la espera artificial puesta de nuevo para demostrar que está corregido).
  5. Explica por qué un `threading.Lock` en el manejador *no* arreglaría el error con `--workers 4`.
- **Qué buscar:** código de ORM (mapeador objeto-relacional, una biblioteca que te permite tratar las filas de la base de datos como objetos de Python) que carga el objeto, comprueba un campo y lo guarda; errores «database is locked» de SQLite bajo concurrencia (un problema aparte: anótalo y registra cómo lo manejaste).
- **Entregable:** El manejador original, los resultados de la prueba de estrés antes y después, la corrección y la explicación del paso 5.

## Lista de verificación para revisión

- [ ] ¿Qué estado se comparte y entre qué: hilos, tareas, procesos, máquinas?
- [ ] Para cada lectura-y-luego-escritura de estado compartido, ¿qué pasa si otra ejecución se intercala en medio?
- [ ] ¿La comprobación y la acción están en la misma sección crítica, o en una sola sentencia atómica de la base de datos?
- [ ] ¿Todo acceso (incluidas las lecturas) al estado protegido por candado se hace con el candado tomado?
- [ ] Si se sostienen varios candados: ¿hay un orden global de adquisición? ¿Tiempos de espera?
- [ ] ¿No hay E/S lenta mientras se sostiene un candado?
- [ ] En servicios con varios procesos: ¿la corrección la impone la base de datos (actualización condicional, restricción de unicidad, transacción) y no candados en memoria?
- [ ] Código asíncrono: ¿sin llamadas bloqueantes dentro de `async def` y sin comprobar-y-luego-actuar a través de `await`?
- [ ] ¿Colas y grupos acotados?
- [ ] ¿Existe una prueba de estrés concurrente que compruebe invariantes?

## Ejercicios

1. Dos hilos ejecutan cada uno `x = x + 1` 1,000 veces sobre un `x = 0` compartido. ¿Cuáles son los valores finales mínimo y máximo posibles? (★ para el mínimo.)
2. Muestra una intercalación de dos llamadas al `book_seat` sin candado (sección 3) que resulte en una reserva doble.
3. **Encuentra el error:**
   ```python
   lock = threading.Lock()
   def withdraw(acct, amt):
       with lock:
           ok = acct.balance >= amt
       if ok:
           with lock:
               acct.balance -= amt
       return ok
   ```
4. ¿Qué condición de Coffman rompe cada técnica: (a) adquirir candados en orden de ID; (b) `acquire(timeout=1)` con soltar y reintentar; (c) adquirir todos los candados necesarios a la vez, de forma atómica?
5. Necesitas descargar 2,000 páginas web y luego calcular una suma de verificación costosa, en Python puro, de cada una. ¿Qué herramientas de concurrencia usarías en cada fase y por qué?
6. **Encuentra el error:**
   ```python
   async def handler(request):
       data = requests.get("https://api.example.com/data").json()
       return data
   ```
   ¿Qué le pasa al servidor bajo carga? Corrígelo.
7. Una ventana de carrera está abierta el 0.05 % del tiempo por solicitud. Tu prueba de estrés envía 2,000 solicitudes concurrentes. ¿Cuál es la probabilidad de que la prueba detecte la carrera al menos una vez? ¿Cuántas solicitudes hacen falta para llegar al 99 %?
8. Reescribe esto como una sentencia SQL sin carreras y explica cómo sabe quien la llama si tuvo éxito:
   ```python
   row = db.query("SELECT stock FROM items WHERE id = ?", item_id)
   if row.stock > 0:
       db.execute("UPDATE items SET stock = ? WHERE id = ?", row.stock - 1, item_id)
   ```
9. ★ Un endpoint de registro comprueba si existe un nombre de usuario y luego lo inserta. Dos personas envían el mismo nombre de usuario a la vez. Propón una solución que funcione con muchos servidores y di qué respuesta HTTP debería recibir quien pierde.
10. ★ Diseña una prueba de estrés para «transferir dinero entre dos cuentas» que detecte actualizaciones perdidas e interbloqueos. ¿Qué invariantes compruebas? ¿Cómo detectas un interbloqueo en una prueba?

## Ideas clave

- Los errores de concurrencia vienen de las **intercalaciones**. En cada paso que toque estado compartido, pregúntate «¿y si otra ejecución se intercala justo aquí?».
- Los tres grandes: **leer-modificar-escribir**, **comprobar-y-luego-actuar** y la publicación antes de la inicialización.
- Los candados hacen atómicas las secuencias solo si *todo* acceso usa el *mismo* candado y la comprobación y la acción están dentro de él.
- Previene el interbloqueo con **orden de candados** y tiempos de espera.
- Prefiere la inmutabilidad, el confinamiento y las **colas acotadas** al estado mutable compartido.
- El GIL no hace que el código de Python sea seguro para hilos. No bloquees el bucle de eventos.
- En los servicios web, las carreras son **entre procesos**, así que impón la atomicidad en la **base de datos**.
- Prueba las carreras con **estrés + invariantes + ventanas ensanchadas**. Pasar una vez no demuestra nada.

## Lecturas adicionales

- Remzi y Andrea Arpaci-Dusseau, [*Operating Systems: Three Easy Pieces*](https://pages.cs.wisc.edu/~remzi/OSTEP/), capítulos de «Concurrency» (hilos, candados, problemas comunes de concurrencia).
- Allen Downey, [*The Little Book of Semaphores*](https://greenteapress.com/wp/semaphores/) (gratuito): para desarrollar intuición, no para memorizar.
- Documentación de Python: [`threading`](https://docs.python.org/3/library/threading.html), [`queue`](https://docs.python.org/3/library/queue.html), [`asyncio` «Developing with asyncio»](https://docs.python.org/3/library/asyncio-dev.html).
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 7 (Transactions): las carreras entre procesos y cómo las previenen las bases de datos.
- Brian Goetz et al., *Java Concurrency in Practice*, capítulos 2–3: ideas sobre la seguridad entre hilos que son independientes del lenguaje.

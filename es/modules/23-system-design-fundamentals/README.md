# Módulo 23: Fundamentos del diseño de sistemas

> **Diapositivas:** [presentación de la clase](../../slides/23-system-design-fundamentals/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** la primera mitad de un curso de sistemas distribuidos, más las clases sobre «escalabilidad» que suelen faltar en la ingeniería de software de pregrado. La mayor parte de este conocimiento se adquiere normalmente en el trabajo o con libros de preparación de entrevistas.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 10 Sistemas operativos, 11 Concurrencia, 12 Redes y la web, 15 Modelado de datos y bases de datos, 19 Fiabilidad y observabilidad

## Por qué importa

Tu servicio de venta de entradas del P2 se ejecutaba en un solo proceso con una sola base de datos en tu laptop. Ahora imagina que sale a la venta un concierto muy popular: 200,000 personas pulsan «actualizar» a las 10:00:00. El proceso único satura su CPU, el pool de conexiones a la base de datos (un conjunto limitado de conexiones reutilizables con la base de datos) se agota, los tiempos de respuesta suben de 50 ms a 30 s, los clientes agotan el tiempo de espera y reintentan, lo que *duplica* la carga, y todo se viene abajo. Nada en el código estaba «mal». El *sistema* no se había diseñado para la carga que recibió.

El diseño de sistemas es la disciplina de elegir los componentes (servidores, balanceadores de carga, cachés, bases de datos, colas) y las formas de conectarlos, de modo que el sistema cumpla sus requisitos de carga (cuánto tráfico), latencia (cuánto tarda una solicitud), disponibilidad (la fracción de tiempo en que funciona) y costo. Un *balanceador de carga* reparte las solicitudes entre los servidores, una *caché* guarda copias de respuestas para reutilizarlas con rapidez y una *cola* retiene el trabajo que espera ser procesado; cada uno se explica más adelante. También es el terreno donde la ayuda de la IA es más débil. Una IA puede generar un manejador de solicitudes perfectamente correcto, pero no puede conocer tu tráfico, tu presupuesto de fallos ni qué inconsistencia tolerarán tus usuarios. Son decisiones de criterio, y te corresponden a ti.

También se te pedirá hacer esto en todas las rondas de entrevistas de ingeniería de software, desde el nivel de recién egresado en adelante. Las entrevistas para recién egresados esperan que razones con claridad sobre un sistema pequeño, no que hayas diseñado uno global. Esa es la profundidad a la que apunta este módulo.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado puede:

- **Explicar** la diferencia entre escalado vertical y horizontal (una máquina más grande frente a más máquinas) y por qué la ausencia de estado (servidores que no recuerdan nada entre solicitudes) permite el segundo.
- **Elegir** una estrategia de balanceo de carga (round robin, menos conexiones, hashing consistente) y explicar cómo interactúan con ella las comprobaciones de salud.
- **Diseñar** una capa de caché: elegir un patrón (cache-aside, read-through, write-through, write-behind), una política de expulsión, un TTL y una estrategia de invalidación, y predecir los modos de fallo de cada uno.
- **Explicar** cómo las CDN (redes de distribución de contenido: servidores repartidos por el mundo que guardan copias de tu contenido cerca de los usuarios) reducen la latencia y la carga sobre el origen, y qué contenido es seguro poner en una.
- **Comparar** la replicación líder-seguidor, multilíder y sin líder, y predecir lo que ve un usuario durante el retraso de replicación.
- **Diseñar** un esquema de particionamiento (sharding), incluida la elección de la clave, y explicar por qué el hashing consistente reduce el movimiento de datos.
- **Enunciar** CAP y PACELC con precisión y aplicarlos a una decisión de diseño concreta, sin las interpretaciones erróneas habituales.
- **Clasificar** las garantías de consistencia (fuerte/linealizable, leer tus propias escrituras, lecturas monótonas, eventual; cada una se define en el apartado 8) y relacionarlas con los requisitos del producto.

## Conceptos clave

### 1. Qué significa «escala»

«Escalable» no significa nada sin números. Define siempre:

| Dimensión | Pregunta | Ejemplo |
|---|---|---|
| Carga | Solicitudes por segundo (RPS), proporción lectura/escritura (cuántas lecturas frente a cambios), pico frente a promedio | 2,000 RPS de promedio, 50,000 RPS de pico en la salida a la venta, 95% lecturas |
| Datos | Tamaño total, tasa de crecimiento, tamaño de los objetos | 10M de eventos × 2 KB = 20 GB, creciendo 1 GB/mes |
| Latencia | Percentil objetivo, no el promedio (p99 significa que el 99% de las solicitudes son más rápidas que ese valor) | p99 < 300 ms para «ver evento»; p99 < 1 s para «reservar asiento» |
| Disponibilidad | Tiempo de inactividad permitido («99.9%» es la proporción del tiempo en que el sistema debe funcionar) | 99.9% ≈ 43 min/mes; 99.99% ≈ 4.3 min/mes |
| Consistencia | Qué grado de datos desactualizados es aceptable | El mapa de asientos puede ir 5 s retrasado; un asiento reservado *nunca* puede venderse dos veces |

Los percentiles importan porque los usuarios viven la cola de la distribución. Si una página hace 10 llamadas al backend en paralelo y cada una tiene un 1% de probabilidad de ser lenta, la probabilidad de que al menos una sea lenta es 1 − 0.99¹⁰ ≈ 9.6%. Tu latencia p99 del backend se convierte aproximadamente en la latencia p90 de la página.

### 2. Escalado vertical frente a horizontal

- **Escalado vertical** (scale up): una máquina más grande. Es simple y no requiere cambios de código, pero tiene un techo, y la máquina sigue siendo un punto único de fallo (un componente cuya avería lo detiene todo). No lo descartes: un servidor moderno con 64 núcleos (unidades de procesamiento) y 512 GB de RAM (memoria de trabajo) soporta una cantidad sorprendente de tráfico, y «simplemente compra una base de datos más grande» suele ser la respuesta correcta durante años.
- **Escalado horizontal** (scale out): más máquinas detrás de un balanceador de carga. No hay un techo rígido y obtienes tolerancia a fallos, pero la aplicación debe ser **sin estado** (stateless): cualquier servidor puede atender cualquier solicitud.

**Ausencia de estado** significa que los servidores que atienden solicitudes no guardan datos que deban sobrevivir entre una solicitud y otra. Los datos de sesión (quién ha iniciado sesión), los archivos subidos y los contadores en memoria se trasladan a almacenes compartidos (una base de datos, una caché, almacenamiento de objetos, que guarda archivos como blobs con nombre, como Amazon S3). La aplicación web en Flask (Python) o Express (JavaScript) generada por IA que guarda `sessions = {}` en una variable a nivel de módulo funciona perfectamente en un servidor y se rompe sin avisar con dos.

```
             ┌──────────┐
 clientes ─► │ Balanc.  │──► app-1 ─┐
             │ de carga │──► app-2 ─┼──► base de datos (primaria) ──► réplicas
             └──────────┘──► app-3 ─┘         ▲
                                  └──► caché ─┘
```

### 3. Balanceo de carga

Un balanceador de carga (LB) distribuye las solicitudes entre los servidores y deja de enviar tráfico a los que no están sanos.

- **L4 frente a L7** (capa 4 frente a capa 7 de la pila de red del Módulo 12). Un balanceador L4 enruta conexiones TCP (flujos de datos fiables) por dirección IP y puerto; es rápido e indiferente al protocolo. Un balanceador L7 entiende HTTP, así que puede enrutar por ruta o por cabecera, terminar TLS (descifrar HTTPS para que no tengan que hacerlo los servidores que están detrás) y reintentar.
- **Algoritmos:**
  - *Round robin*: simple; supone que las solicitudes cuestan más o menos lo mismo.
  - *Menos conexiones / menos solicitudes pendientes*: mejor cuando el costo de las solicitudes varía.
  - *Basado en hash (hashing consistente sobre una clave)*: envía al mismo usuario o clave siempre al mismo servidor (el hash es una función que convierte una clave en un número). Útil para la localidad de la caché, pero desigual si las claves están sesgadas.
- **Comprobaciones de salud (health checks).** Una comprobación de salud es una pequeña solicitud que el LB envía periódicamente para preguntar «¿estás funcionando?». El LB consulta `/health` y retira las instancias que fallan. La trampa clásica es una comprobación de salud que revisa las dependencias (la base de datos): cuando la base de datos tiene un fallo breve, *todos* los servidores fallan la comprobación, el LB los retira a todos y una interrupción parcial se convierte en total. Mantén separadas la **vitalidad** (liveness: «el proceso está en marcha») y la **disponibilidad para atender** (readiness: «puedo atender tráfico ahora mismo»).
- El propio LB no debe ser un punto único de fallo. Los LB gestionados de la nube se encargan de esto por ti; los autoalojados se ejecutan como pares redundantes.

### 4. Caché

Una caché almacena los resultados de operaciones costosas más cerca de donde se necesitan. Existen cachés en todas las capas: navegador, CDN, proxy inverso (un servidor situado delante de tus servidores), memoria de la aplicación, caché distribuida (una caché compartida por muchos servidores; Redis y Memcached son de las más comunes) y el propio buffer pool de la base de datos (la memoria que usa para conservar los datos leídos recientemente).

**Por qué funciona:** los patrones de acceso están sesgados. En muchos sistemas, una pequeña fracción de las claves recibe la mayor parte del tráfico (aproximadamente con distribución de Zipf: el n-ésimo elemento más popular recibe un tráfico proporcional a 1/n, de modo que unos pocos elementos dominan). Con una tasa de aciertos *h*, una latencia de caché *c* y una latencia de backend *b*, la latencia promedio es `h·c + (1−h)·b`. (La *tasa de aciertos* es la proporción de consultas que responde la caché; un *fallo* (miss) significa que el dato no estaba y hay que preguntar al backend, más lento.) Con c = 1 ms, b = 50 ms y h = 0.95, obtienes 0.95 + 2.5 = 3.45 ms. Pasar del 95% al 99% de aciertos vuelve a reducir la carga del backend más o menos a la mitad (del 5% al 1% de las solicitudes lo alcanzan, una reducción de 5 veces).

**Patrones**

| Patrón | Cómo funciona | Bueno para | Riesgo |
|---|---|---|---|
| Cache-aside (carga perezosa) | La aplicación consulta la caché; si falla, lee la BD y rellena la caché | La mayoría de las cargas con muchas lecturas; la opción por defecto | Datos obsoletos (desactualizados) hasta el TTL (time to live, el tiempo de expiración) o la invalidación; la primera solicitud es lenta |
| Read-through | La biblioteca de caché carga desde la BD cuando hay un fallo | Igual que el anterior, con código más limpio | Igual |
| Write-through | Las escrituras van a la caché y a la BD de forma síncrona (quien llama espera a ambas) | Datos que se leen justo después de escribirse | Escrituras más lentas; guarda en caché datos que nunca se leen |
| Write-behind (write-back) | Se escribe en la caché; se vuelca a la BD de forma asíncrona (más tarde, en segundo plano) | Tasas de escritura muy altas (contadores) | **Pérdida de datos** si la caché muere antes de volcar |

**Expulsión** (qué descartar cuando la caché está llena): LRU (menos recientemente usado) es la opción habitual por defecto. LFU (menos frecuentemente usado) conviene a conjuntos calientes estables. El TTL acota la obsolescencia independientemente de la expulsión.

La **invalidación** es la parte difícil. Opciones, aproximadamente de la más simple a la más precisa:

1. **Solo TTL.** Aceptas hasta *T* segundos de datos obsoletos. Simple y robusto. Elige *T* según el requisito del producto («los conteos de asientos pueden tener 10 s de retraso»).
2. **Borrar al escribir.** Tras actualizar la BD, borra la clave de la caché para que la siguiente lectura la recargue. Borra en lugar de actualizar: las actualizaciones concurrentes pueden escribir valores en la caché en desorden.
3. **Invalidación por eventos.** Los servicios publican eventos de cambio (mensajes que anuncian que algo cambió; Módulo 24) y las cachés se suscriben.
4. **Claves con versión.** Incluye una versión en la clave (`event:42:v7`), de modo que las entradas obsoletas nunca se leen y simplemente caducan con el tiempo.

La condición de carrera que debes conocer: en cache-aside con borrado al escribir, el lector A tiene un fallo y lee el valor *antiguo* de la BD, el escritor B actualiza la BD y borra la clave, y luego A escribe el valor antiguo en la caché. El valor obsoleto vive ahora hasta que expira su TTL. Por eso **siempre se define un TTL**, incluso cuando también se invalida de forma explícita.

**Modos de fallo de la caché**

- **Estampida (thundering herd / cache stampede):** una clave caliente expira y 10,000 solicitudes fallan a la vez y golpean la BD. Soluciones: coalescencia de solicitudes (un solo cargador por clave), TTL con jitter (una pequeña variación aleatoria para que las claves no expiren todas juntas) y servir datos obsoletos mientras una solicitud los actualiza.
- **Arranque en frío (cold start):** tras un despliegue o un vaciado de la caché (dejarla vacía), la tasa de aciertos es 0%. ¿Puede tu BD sobrevivir al 100% del tráfico? Si no, precalienta la caché o aumenta el tráfico gradualmente.
- **La caché como dependencia oculta:** si el sistema *no puede* funcionar sin la caché, ya no es una caché. Es una base de datos sin replicar (una sola copia sin respaldo).
- **Guardar datos por usuario o dependientes de la autorización bajo una clave compartida** filtra los datos de un usuario a otro (una *clave compartida* significa que todos los usuarios consultan la misma entrada de caché). Es un incidente de seguridad real y recurrente.

### 5. CDN

Una **red de distribución de contenido** (CDN) es una caché distribuida globalmente situada delante de tu origen (tu propio servidor, que guarda el contenido original). Los servidores de borde (edge), las máquinas de la CDN, están cerca de los usuarios: una solicitud desde Tokio se atiende desde Tokio en lugar de cruzar el Pacífico (un viaje de ida y vuelta por el Pacífico tarda más de 100 ms a la velocidad de la luz en fibra, antes de cualquier procesamiento).

- Pon en la CDN los **recursos estáticos** (JS, CSS, imágenes, video) y las **respuestas públicas almacenables en caché**.
- Controla el almacenamiento en caché con cabeceras HTTP (líneas adicionales con etiqueta que se envían junto con una respuesta): `Cache-Control: public, max-age=31536000, immutable` para los nombres de archivo de recursos con hash de contenido, y `Cache-Control: private, no-store` para todo lo específico de un usuario.
- **Patrón de despliegue:** los nombres de archivo que incluyen un hash de contenido (`app.3f9a1c.js`; un *hash de contenido* es una huella corta calculada a partir de los bytes del archivo) pueden guardarse en caché para siempre, porque una versión nueva recibe un nombre nuevo. Así nunca necesitas purgar.
- Las CDN también absorben picos de tráfico y parte del tráfico de DDoS (denegación de servicio distribuida: oleadas de tráfico falso pensadas para tumbar un sitio), y terminan TLS (gestionan el cifrado HTTPS) cerca de los usuarios.

### 6. Replicación

La replicación mantiene copias de los mismos datos en varias máquinas, para la **disponibilidad** (sobrevivir al fallo de una máquina), el **escalado de lecturas** (repartir las lecturas entre las copias) y la **latencia** (copias cerca de los usuarios).

**Líder-seguidor (primario-réplica).** Todas las escrituras van al líder, que transmite los cambios a los seguidores. Las lecturas pueden ir a los seguidores. Es la opción por defecto de las bases de datos relacionales (las que almacenan los datos en tablas, como en el Módulo 15).

- Replicación *síncrona*: el líder espera la confirmación de un seguidor antes de dar por aceptada la escritura. Duradera, pero más lenta, y las escrituras se detienen si el seguidor está caído.
- Replicación *asíncrona*: el líder confirma de inmediato (le dice al cliente «hecho»). Rápida, pero si el líder muere, sus escrituras más recientes pueden perderse, y los seguidores se retrasan (van por detrás del líder).
- **Anomalías por retraso de replicación** (que los usuarios *sí* notarán):
  - *Violación de leer tus propias escrituras:* un usuario reserva un asiento, la página se recarga desde una réplica retrasada y la reserva «desapareció». Solución: enruta las lecturas de un usuario al líder durante unos segundos después de que escriba, o lee del líder lo que el propio usuario escribió.
  - *Violación de lecturas monótonas:* lecturas sucesivas llegan a réplicas distintas y el tiempo parece ir hacia atrás. Solución: fija a cada usuario a una réplica.
- **Conmutación por error (failover):** cambiar automáticamente a un respaldo; se promueve a un seguidor cuando el líder muere. Peligros: perder escrituras no replicadas y el **cerebro dividido** (split brain: dos nodos creen que son el líder; un *nodo* es una máquina del sistema). Consulta la elección de líder en el Módulo 24.

**Multilíder.** Varios nodos aceptan escrituras (por ejemplo, uno por región). Las escrituras son rápidas en local, pero hay que resolver las escrituras concurrentes en conflicto (el último que escribe gana, que conserva la escritura con la marca de tiempo más reciente, descarta datos). Úsalo solo cuando de verdad lo necesites.

**Sin líder (estilo Dynamo, por la base de datos Dynamo de Amazon).** Un cliente escribe en *N* réplicas y espera *W* confirmaciones, y lee de *R* réplicas. Si **R + W > N**, todo conjunto de lectura se solapa con todo conjunto de escritura, así que una lectura ve al menos una copia de la última escritura confirmada. Con N = 3, W = 2, R = 2, toleras un nodo caído tanto para lecturas como para escrituras.

### 7. Particionamiento (sharding)

Cuando los datos o la carga de escritura superan a una máquina, se reparten los datos entre máquinas. Cada registro pertenece exactamente a una partición (y cada partición suele estar replicada).

- **Particionamiento por rangos:** las claves `a–f` en el fragmento 1, `g–m` en el fragmento 2, y así sucesivamente. Los escaneos de rango (leer todas las claves entre dos valores) son eficientes, pero las claves secuenciales (marcas de tiempo) envían todas las escrituras nuevas a un único fragmento «caliente».
- **Particionamiento por hash:** `shard = hash(key) mod N` (`mod` es el resto de la división; N es el número de fragmentos). La distribución es uniforme, pero se pierden las consultas por rango. Y cuando *N* cambia, casi todas las claves se mueven: pasar de 4 a 5 fragmentos mueve alrededor del 80% de las claves.
- **Hashing consistente:** coloca tanto los fragmentos como las claves en un anillo de hash, y cada clave va al siguiente fragmento en el sentido de las agujas del reloj. (Un *anillo de hash* es el rango de valores de hash doblado en círculo.) Añadir un fragmento mueve solo alrededor de **1/N** de las claves. Los **nodos virtuales** (cada fragmento físico posee muchos puntos del anillo) suavizan la distribución.

```
          0
     S3 ●   ● k1 → S1
   k4 ●       ● S1
      ●  anillo ●
   S2 ●       ● k2 → S2
        ● k3 → S3
```

**Elegir la clave de partición** es la decisión de mayor consecuencia:

- Las consultas que tocan una sola clave deben llegar a un solo fragmento. Para las entradas, particionar por `event_id` mantiene juntos los asientos de cada evento, de modo que reservar un asiento es una transacción de un solo fragmento (un grupo de cambios en la base de datos que se completan todos o fallan todos).
- Cuidado con las **claves calientes.** Un único evento enorme en venta cae en un fragmento sin importar cuántos fragmentos tengas. Mitigaciones: dar capacidad dedicada a la entidad caliente, dividirla por sección o poner una cola delante (Módulo 24).
- Las **operaciones entre fragmentos** (joins, que combinan filas de dos tablas, y transacciones que abarcan varios fragmentos) se vuelven costosas o imposibles. Diseña para que sean raras.

### 8. CAP, PACELC y modelos de consistencia

**CAP**, enunciado con precisión: cuando ocurre una **partición de red** (un fallo de red que aísla a algunos nodos de otros; no está relacionada con el particionamiento de datos del apartado 7), un sistema debe elegir entre **consistencia** (aquí significa *linealizabilidad*: toda lectura ve la última escritura) y **disponibilidad** (toda solicitud a un nodo que no ha fallado recibe una respuesta sin error). No se puede «elegir CA» en un sistema distribuido, porque las particiones no son opcionales. Así que CAP es en realidad una pregunta sobre qué haces *durante* una partición.

Interpretaciones erróneas habituales que debes evitar:

- «Elige dos de tres.» Las particiones no son opcionales.
- «NoSQL es AP, SQL es CP.» Depende de la configuración y de la operación.
- La «consistencia» de CAP no es la «C» de ACID (el conjunto de garantías que las bases de datos dan a las transacciones, Módulo 15).

**PACELC** extiende CAP: si hay una **P**artición, elige **A** (disponibilidad) o **C** (consistencia); **E**lse (en funcionamiento normal), elige entre **L**atencia y **C**onsistencia. Es el marco más útil en el día a día, porque la coordinación síncrona cuesta latencia incluso cuando nada está roto.

**Modelos de consistencia**, del más fuerte al más débil (simplificado):

| Modelo | Garantía | Necesidad de ejemplo |
|---|---|---|
| Linealizable (fuerte) | Se comporta como una sola copia; las lecturas ven la última escritura completada | Asignación de asientos, saldos de cuentas, restricciones de unicidad, candados |
| Secuencial / causal | Todos ven las operaciones relacionadas causalmente (una causó a otra o depende de ella) en el mismo orden | Las respuestas a un comentario aparecen después del comentario al que responden |
| Leer tus propias escrituras | Siempre ves tus propias escrituras | Ediciones de perfil, página «mis reservas» |
| Lecturas monótonas | Nunca ves el tiempo ir hacia atrás | Feeds, paneles |
| Eventual | Las réplicas convergen (acaban idénticas) si las escrituras se detienen | Conteos de «me gusta», conteos de visualizaciones, índices de búsqueda, recomendaciones |

**Heurística de diseño:** usa consistencia fuerte para el pequeño conjunto de invariantes (reglas que deben cumplirse siempre) que nunca deben romperse (nunca vender un asiento dos veces) y consistencia más débil en todo lo demás, por velocidad y disponibilidad. La mayoría de los sistemas reales son una mezcla.

### 9. Todo junto: la arquitectura web estándar

```mermaid
flowchart LR
  U[Usuarios] --> CDN
  CDN --> LB[Balanceador de carga]
  LB --> A1[Servidor de aplicación]
  LB --> A2[Servidor de aplicación]
  A1 --> C[(Caché distribuida)]
  A2 --> C
  A1 --> DB[(BD primaria)]
  A2 --> DB
  DB --> R1[(Réplica de lectura)]
  A1 -.lecturas.-> R1
  A1 --> Q[[Cola]] --> W[Workers]
  A1 --> OS[(Almacenamiento de objetos)]
```

Aprende a dibujar esto de memoria y a explicar por qué está cada caja. (Una *réplica de lectura* es una copia seguidora de la base de datos que se usa para lecturas; los *workers* son programas en segundo plano que procesan los trabajos en cola.) El Módulo 24 cubre la cola y los workers; el Módulo 25 cubre cómo convertir esto en un diseño escrito.

## Lo que omitimos (y por qué)

- **Los detalles internos de los algoritmos de consenso** (Paxos/Raft, los algoritmos estándar que permiten que las máquinas se pongan de acuerdo en un único valor, y sus demostraciones). Necesitas saber *qué* proporciona el consenso y cuándo dependes de él (Módulo 24), no cómo implementarlo. Usa etcd, ZooKeeper (servicios que proporcionan el acuerdo por ti) o una base de datos gestionada.
- **Definiciones formales de consistencia y demostraciones.** La tabla práctica anterior cubre las decisiones que realmente toman los ingenieros de nivel inicial.
- **Productos concretos de proveedores en profundidad.** Los conceptos se transfieren entre Redis y Memcached, o entre Postgres y MySQL. Los detalles de cada producto se consultan en la documentación.
- **Arquitecturas exóticas** (CRDT, tipos de datos que combinan automáticamente ediciones concurrentes; detalles internos de SQL distribuido geográficamente). Vale la pena saber que existen; quedan fuera del alcance de las decisiones de este curso.

## Cómo se equivoca la IA en esto

| Modo de fallo | Qué aspecto tiene | Por qué ocurre | Cómo detectarlo |
|---|---|---|---|
| Arquitecturas de palabras de moda | Si le pides un diseño para 100 usuarios, propone Kubernetes (orquestación de contenedores), Kafka (un sistema de transmisión de mensajes), microservicios (muchos servicios pequeños desplegados por separado) y tres bases de datos | Los datos de entrenamiento están llenos de blogs de las grandes tecnológicas | Pregunta «¿qué carga justifica cada componente?». Exige números y luego elimina todo lo que no esté justificado. |
| Estado oculto en aplicaciones «sin estado» | Diccionarios de sesión en memoria, archivos subidos en local, contadores de límite de frecuencia por proceso | Los ejemplos de un solo proceso dominan los tutoriales | Pregunta de revisión: «¿Qué se rompe si ejecutamos 3 copias detrás de un balanceador de carga?» |
| Cachés sin invalidación ni TTL | `cache.set(key, value)` sin expiración; las actualizaciones nunca tocan la caché | La generación a nivel de fragmento de código ignora las rutas de escritura | Revisa los efectos en la caché de cada ruta de escritura; exige un TTL en cada set. |
| Caché con clave compartida de datos privados | Guardar `/api/me` solo bajo la ruta de la URL | No modela la autorización como parte de la clave | Comprueba qué incluye la clave de caché en las respuestas autenticadas. |
| Errores al enunciar CAP | «Elegimos CA» o «MongoDB es AP» | Repite interpretaciones erróneas comunes de los blogs | Pregunta qué ocurre *durante una partición* para esta operación concreta. |
| Errores de lectura tras escritura por las réplicas | Una lectura enrutada a una réplica justo después de una escritura | Se añade el enrutamiento a réplicas para «escalar» sin considerar el flujo del usuario | Sigue los recorridos de usuario de extremo a extremo frente al retraso de replicación. |
| Malas claves de fragmento | Particionar por marca de tiempo o por un campo de baja cardinalidad (con pocos valores distintos) | Elige el campo más obvio | Pregunta «¿cuál es la clave más caliente?» y «¿qué consultas pasan a ser entre fragmentos?» |
| Números poco realistas | Afirma que Redis hace «millones de operaciones por segundo» para cualquier carga, o que una BD «soporta cualquier escala» | Repite cifras de marketing | Pídele que enuncie sus supuestos; contrástalos con benchmarks (Módulo 25). |

## Laboratorios (LLM de código abierto)

### Laboratorio 23.1: La caché, medida

- **Objetivo:** ver cómo ocurren las tasas de aciertos, las estampidas y los datos obsoletos, y medirlos.
- **Preparación:** un modelo de programación de 7B–14B con Aider; Docker para Redis (una base de datos en memoria que se usa a menudo como caché); tu servicio del P2 o el `lab/slow_service.py` proporcionado (un pequeño servicio HTTP con una consulta a una «base de datos» deliberadamente lenta de 50 ms).
- **Pasos:**
  1. Haz una prueba de carga del servicio sin caché con un patrón de claves de distribución de Zipf (unas pocas claves muy calientes, como en el apartado 4; usa `lab/zipf_load.py` o pide al agente que escriba uno con `locust` o `k6`). Registra p50 (latencia mediana), p99 y rendimiento (throughput: solicitudes atendidas por segundo).
  2. Prompt: *"Add cache-aside caching with Redis to the GET endpoint."* Revisa el diff antes de ejecutarlo. ¿Define un TTL? ¿Cuál es la clave de caché? ¿Qué ocurre en una escritura?
  3. Vuelve a ejecutar la prueba de carga. Calcula la tasa de aciertos a partir de las estadísticas de Redis (el comando de Redis `INFO stats` imprime contadores, entre ellos `keyspace_hits` y `keyspace_misses`). Compara la latencia medida con la fórmula `h·c + (1−h)·b`.
  4. Añade un endpoint de escritura. Muestra que puede servirse un valor obsoleto después de una actualización. Luego implementa el borrado al escribir y muestra que la ventana se reduce pero no desaparece (reproduce la condición de carrera añadiendo un sleep, una pausa artificial que amplía el hueco temporal).
  5. Haz que una clave sea muy caliente con un TTL de 1 s y grafica la carga de la BD alrededor de cada expiración (la estampida). Pide a la IA que lo arregle. Evalúa si su solución (bloqueo, jitter o stale-while-revalidate: servir el valor antiguo mientras una solicitud lo actualiza) realmente funciona con tu prueba de carga.
- **Qué observar:** TTL ausentes, claves de caché que ignoran los parámetros de consulta o la identidad del usuario, y «soluciones» que solo funcionan en un único proceso (un `threading.Lock` de Python, que deja entrar un hilo a la vez en una sección de código, no coordina entre servidores).
- **Entregable:** un informe de laboratorio con tablas de latencia antes y después, el cálculo de la tasa de aciertos y la reproducción de la lectura obsoleta.

### Laboratorio 23.2: Escalar horizontalmente y ver qué se rompe

- **Objetivo:** ejecutar varias instancias detrás de un balanceador de carga y encontrar el estado oculto.
- **Preparación:** Docker Compose (arranca varios contenedores a partir de un archivo) con nginx (un servidor web que puede actuar como balanceador de carga) como LB y 3 réplicas de tu servicio del P2/P3.
- **Pasos:**
  1. Pide al agente que escriba un `docker-compose.yml` con nginx haciendo round robin entre 3 contenedores de la aplicación. Comprueba que los puertos estén enlazados solo a `127.0.0.1`.
  2. Ejercita el inicio de sesión, la reserva y cualquier límite de frecuencia. Encuentra todo lo que se comporta de forma distinta con 3 instancias: sesiones, límites de frecuencia, cachés en memoria, archivos locales, tareas programadas que ahora se ejecutan 3 veces.
  3. Para cada hallazgo, escribe un plan de corrección de una línea (pasarlo a la BD, a la caché o al almacenamiento de objetos, o elegir un único ejecutor, es decir, escoger una sola instancia que haga el trabajo) antes de dejar que la IA lo arregle.
  4. Mata un contenedor en mitad de la carga (`docker kill` lo detiene abruptamente, simulando una caída). Mide la tasa de errores. Añade comprobaciones de salud y reintentos (reenviar las solicitudes fallidas) a nginx y vuelve a medir.
- **Entregable:** una tabla de «auditoría de ausencia de estado» (componente, estado oculto, síntoma, solución) más las mediciones de la tasa de errores.

### Laboratorio 23.3: Crítica de un diseño (laboratorio en papel)

- **Objetivo:** practicar el criterio sobre diseños generados por IA.
- **Pasos:**
  1. Dale a un modelo local este prompt: *"Design a system for a campus event ticketing site, 20,000 students, on-sales of up to 5,000 seats."* Guarda el resultado.
  2. Anótalo: marca cada componente como **justificado** (por un número), **injustificado** o **faltante** (lo que está ausente: ¿invalidación, conmutación por error, el problema del evento caliente?).
  3. Vuelve a darle el prompt con los números y las restricciones explícitos de la plantilla del Módulo 25. Compara los dos diseños.
- **Entregable:** el diseño anotado y una crítica de 1 página.

## Lista de verificación para revisión

Al revisar un diseño o un cambio de infraestructura generado por IA:

- [ ] ¿Están enunciados con números la carga, el tamaño de los datos, el percentil de latencia y los objetivos de disponibilidad?
- [ ] ¿Está cada componente justificado por un requisito? ¿Podría funcionar algo más simple?
- [ ] ¿Son los servidores de aplicación sin estado? ¿Dónde viven las sesiones, los archivos y los contadores?
- [ ] ¿Las comprobaciones de salud separan la vitalidad de la disponibilidad para atender y evitan hacer fallar todas las instancias a la vez?
- [ ] ¿Tiene cada entrada de caché un TTL? ¿Hay una vía de invalidación para cada escritura? ¿Incluye la clave de caché todo aquello de lo que depende la respuesta (usuario, configuración regional, parámetros de consulta)?
- [ ] ¿Qué ocurre con una caché fría? ¿Y con la expiración de una clave caliente?
- [ ] ¿Pueden acabar las respuestas específicas de un usuario en una caché o una CDN compartidas?
- [ ] ¿Qué lecturas van a las réplicas? ¿Hay flujos de usuario que lean sus propias escrituras desde una réplica?
- [ ] ¿Cuál es la clave de partición? ¿Cuál es la clave más caliente? ¿Qué operaciones cruzan particiones?
- [ ] Para cada invariante crítica: ¿qué consistencia necesita y se proporciona realmente esa consistencia?
- [ ] ¿Cuál es el punto único de fallo y qué ocurre cuando falla?

## Ejercicios

1. Un servicio tiene una latencia p99 de 200 ms por llamada al backend. Una página hace 5 llamadas al backend *en paralelo* y espera a todas. ¿Aproximadamente qué fracción de las cargas de página incluye al menos una llamada más lenta que 200 ms?
2. La latencia de la caché es de 2 ms y la de la BD es de 40 ms. ¿Qué tasa de aciertos necesitas para una latencia promedio inferior a 6 ms? ¿Cuánta carga de BD se elimina al pasar del 90% al 98% de aciertos?
3. **Encuentra el error:** el fragmento siguiente guarda en caché perfiles de usuario. Enumera todos los problemas que veas.
   ```python
   def get_profile(request):
       key = "profile"
       cached = redis.get(key)
       if cached:
           return json.loads(cached)
       profile = db.query("SELECT * FROM users WHERE id = %s", request.user_id)
       redis.set(key, json.dumps(profile))
       return profile
   ```
4. Con `hash(key) mod N` sobre 10 fragmentos, ¿aproximadamente qué fracción de las claves se mueve al añadir un fragmento número 11? ¿Y con hashing consistente?
5. Para cada función, elige el modelo de consistencia más débil aceptable y justifícalo: (a) asignación de asientos, (b) la página «mis entradas», (c) el número de personas que están viendo un evento, (d) los resultados de búsqueda de eventos, (e) el cambio de contraseña de un usuario.
6. Un almacén sin líder tiene N = 5. Da dos configuraciones (R, W) que garanticen el solapamiento entre lectura y escritura, y explica el compromiso entre ellas.
7. Tu equipo propone particionar las reservas por el mes de `created_at`. Critica esta elección y propón una clave mejor.
8. ★ Alguien del equipo dice «Usamos un único primario de Postgres con réplicas asíncronas, así que somos un sistema CP». Evalúa esta afirmación con cuidado. ¿Qué ocurre con las escrituras y las lecturas durante una partición de red entre el primario y las réplicas? ¿Y durante la conmutación por error del primario?
9. ★ Diseña la estrategia de caché para una página de evento que muestra detalles estáticos del evento, un conteo de disponibilidad de asientos en vivo y un banner personalizado «tienes 2 entradas». Especifica qué se guarda en caché y dónde (CDN, caché de la aplicación, ninguna), las claves, los TTL y la invalidación.

## Ideas clave

- Toda afirmación de diseño necesita números. «Escalable» significa «cumple estos objetivos con esta carga».
- Los servidores de aplicación sin estado más almacenes con estado compartidos son la base del escalado horizontal.
- La caché da las mayores mejoras de rendimiento y causa la mayoría de los errores de datos obsoletos y filtraciones. Define siempre un TTL e invalida borrando.
- La replicación compra disponibilidad y escalado de lecturas a costa de anomalías por retraso. Diseña los flujos de usuario en torno a leer tus propias escrituras.
- La clave de partición decide tu escalabilidad, tus puntos calientes y qué operaciones se vuelven difíciles.
- CAP trata de lo que ocurre *durante* las particiones. PACELC recuerda que la consistencia cuesta latencia todo el tiempo.
- Gasta la consistencia fuerte en las invariantes que nunca deben romperse y usa modelos más débiles en el resto.

## Lecturas adicionales

- Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly), capítulos 5–6 (replicación, particionamiento) y 9 (consistencia). El mejor libro para esta unidad.
- Alex Xu, *System Design Interview: An Insider's Guide*, vol. 1. Diseños resueltos orientados a entrevistas.
- Werner Vogels, «Eventually Consistent», *Communications of the ACM*, 2009.
- Daniel Abadi, «Consistency Tradeoffs in Modern Distributed Database System Design» (el artículo de PACELC), *IEEE Computer*, 2012.
- DeCandia et al., «Dynamo: Amazon's Highly Available Key-value Store», SOSP 2007.
- MDN Web Docs: [Caché HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching).

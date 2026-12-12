# Glosario

Términos usados a lo largo del curso, con el módulo donde se introduce cada uno o donde se trata en profundidad. Los números de módulo remiten al [mapa del curso](../README.md#mapa-del-curso); `T1`–`T7` son los módulos de herramientas, `P1`–`P3` son los proyectos y `setup` es la [guía de configuración](../setup/). No necesitas saber nada de informática para leerlo: cada entrada está escrita con palabras de todos los días, y cuando una entrada usa otro término técnico, ese término tiene su propia entrada aquí. Las palabras en *cursiva* dentro de una entrada están definidas en otro lugar del glosario.

## A–C

- **Ruta absoluta / ruta relativa (absolute path / relative path)** (04): la ubicación completa de un archivo a partir de la raíz del sistema de archivos (`/Users/ana/notes.txt`), frente a una ubicación descrita a partir del lugar donde estás en ese momento (`notes.txt`).
- **Criterios de aceptación (acceptance criteria)** (02): condiciones concretas y comprobables que debe cumplir una funcionalidad para considerarse terminada.
- **ACID** (15): cuatro garantías de una *transacción* de base de datos: atomicidad (Atomicity: todos los pasos ocurren o ninguno), consistencia (Consistency: nunca se rompen las reglas de los datos), aislamiento (Isolation: las transacciones simultáneas no se estorban entre sí) y durabilidad (Durability: una vez guardados, los datos sobreviven a una caída).
- **Agente (agent, agente de programación)** (00, 03): un sistema de IA que puede realizar acciones como leer archivos, editar código y ejecutar comandos, repitiéndolas hasta alcanzar un objetivo.
- **Algoritmo (algorithm)** (08): un procedimiento finito, paso a paso, para resolver un problema.
- **Costo amortizado (amortized cost)** (06): el costo medio por operación a lo largo de una secuencia larga de operaciones, aunque alguna operación aislada sea cara (por ejemplo, una lista que a veces tiene que copiarse a un espacio mayor).
- **API (Application Programming Interface, interfaz de programación de aplicaciones)** (16): un menú definido de solicitudes que un software ofrece para que otro software pueda pedirle trabajo, sin saber cómo funciona por dentro.
- **Argumento / parámetro (argument / parameter)** (01): el valor que le entregas a una *función* cuando la usas (el argumento) y el espacio con nombre dentro de la función que lo recibe (el parámetro).
- **Aserción (assertion)** (05): una sentencia en una prueba (o en el código) que debe ser verdadera; si es falsa, la prueba falla.
- **Procesamiento asíncrono (asynchronous, async)** (11, 24): trabajo que se hace más tarde o a la vez que otro trabajo, en lugar de hacer que quien lo pide espere a que termine.
- **Operación atómica (atomic operation)** (11): una operación que las demás tareas ven como no iniciada o totalmente terminada, nunca a medias.
- **Autenticación (authentication)** (18): verificar *quién* es alguien (por ejemplo, con una contraseña).
- **Autorización (authorization)** (18): decidir *qué* puede hacer una persona ya autenticada.
- **Disponibilidad (availability)** (19): la fracción de tiempo en que un sistema funciona para sus usuarios.
- **Contrapresión (backpressure)** (24): una forma en que una parte lenta de un sistema les dice a las partes que la alimentan que reduzcan el ritmo, en lugar de verse desbordada.
- **Backoff exponencial (exponential backoff)** (19, 24): esperar cada vez más tiempo entre reintentos (por ejemplo, 100 ms, 200 ms, 400 ms).
- **Benchmark** (06): una medición repetible de lo rápido (o de lo mucha memoria que consume) un fragmento de código.
- **Notación O grande (Big-O notation)** (06): una descripción de cómo crece el costo de un programa al aumentar su entrada, ignorando los factores constantes pequeños. O(n) significa que el costo crece en proporción a n.
- **Binario (sistema numérico) (binary, number system)** (09): escribir los números usando solo 0 y 1, que es como el hardware de la computadora lo almacena todo.
- **Binario (archivo) (binary, file)** (09): un archivo de programa ya traducido a los números que el procesador de la computadora ejecuta directamente, en contraste con el *código fuente*, legible para las personas.
- **Búsqueda binaria (binary search)** (08): encontrar un elemento en datos ordenados dividiendo a la mitad, una y otra vez, el rango de búsqueda. Costo: O(log n).
- **Bit / byte** (09): un bit es un único 0 o 1; un byte son 8 bits, suficientes para almacenar un número pequeño o un carácter básico.
- **BM25** (P1): una fórmula muy usada para puntuar qué tan bien un documento coincide con una consulta de palabras clave.
- **Análisis de valores límite (boundary value analysis)** (05): probar en los bordes de los rangos de entrada válidos y justo a su lado, donde se concentran los errores.
- **Rama (branch, git)** (04, T1): una línea de trabajo independiente dentro de un *repositorio*, que permite probar cambios sin alterar la versión principal.
- **Punto de interrupción (breakpoint)** (04, T4): una marca que detiene un programa en ejecución en una línea elegida para que puedas inspeccionarlo.
- **Error (bug)** (00): una equivocación en un programa que hace que se comporte de forma distinta a la prevista.
- **Compilación / sistema de compilación (build / build system)** (04): el proceso (y la herramienta que lo ejecuta) de convertir archivos fuente en algo ejecutable, a menudo *compilando*, instalando *dependencias* y ejecutando comprobaciones.
- **Bytecode** (09): un conjunto compacto y simplificado de instrucciones al que algunos lenguajes (como Python) traducen tu código y que luego ejecuta una *máquina virtual*.
- **Caché (cache)** (23): un almacén rápido que guarda copias de datos para no tener que recalcularlos ni volver a obtenerlos.
- **Cardinalidad (métricas) (cardinality, metrics)** (19): el número de valores distintos que puede tomar una etiqueta; etiquetas como el ID de usuario crean millones de series temporales separadas y pueden saturar un sistema de métricas.

- **Cache-aside** (23): un patrón en el que la aplicación consulta primero la caché y, si no está el dato (fallo de caché), lo lee de la *base de datos* y guarda el resultado en la caché.
- **Avalancha de caché (cache stampede)** (23): muchas solicitudes que no encuentran el dato en la caché al mismo tiempo y llegan todas a la vez al servidor de respaldo, más lento.
- **Teorema CAP (CAP theorem)** (23): cuando la red divide un sistema distribuido en partes que no pueden comunicarse entre sí, el sistema debe elegir entre seguir siendo consistente y seguir disponible.
- **Despliegue canario (canary deployment)** (20): lanzar un cambio primero a una pequeña fracción de usuarios y vigilar si aparecen problemas antes de extenderlo a todos.
- **Ingeniería del caos / inyección de fallos (chaos engineering / failure injection)** (21, 24): romper deliberadamente partes de un sistema (matar un proceso, ralentizar la red) para comprobar que lo resiste.
- **Clase (class)** (14): un plano que describe qué datos contiene un *objeto* y qué puede hacer.
- **CI/CD** (20): integración continua (Continuous Integration: compilar y probar automáticamente cada cambio) y entrega o despliegue continuos (Continuous Delivery o Deployment: publicar automáticamente los cambios que pasan las pruebas).
- **CLI (command-line interface, interfaz de línea de comandos)** (04): un programa que se usa escribiendo un comando y opciones en una *terminal*, en lugar de hacer clic.
- **Cliente / servidor (client / server)** (12): un servidor es un programa que espera solicitudes y las responde; un cliente es el programa que las envía (un navegador web es un cliente).
- **Cohesión (cohesion)** (13): qué tan estrechamente relacionadas están las responsabilidades dentro de un *módulo*. Una cohesión alta es buena.
- **Línea de comandos / terminal (command line / terminal)** (04): véase *Terminal*.
- **Commit (git)** (04, T1): una instantánea guardada de los archivos de tu proyecto, con un mensaje que describe el cambio, registrada en el historial del proyecto.
- **Compilar / compilador (compile / compiler)** (09): traducir *código fuente* a una forma de más bajo nivel que la computadora puede ejecutar; la herramienta que lo hace es el compilador.
- **Composición (composition)** (14): construir objetos combinando otros objetos, como alternativa a la *herencia*.
- **Concurrencia (concurrency)** (11): varias tareas que avanzan durante periodos de tiempo que se solapan.
- **Consistencia (en sistemas distribuidos) (consistency)** (23): garantías sobre si quienes leen los datos ven la última escritura y cuándo; va desde la consistencia fuerte hasta la eventual.
- **Contenedor (container)** (20, T6): un programa en ejecución empaquetado y aislado, junto con todo lo que necesita (archivos, *bibliotecas*, configuración), de modo que se comporta igual en cualquier máquina. Docker es la herramienta más conocida.
- **Ventana de contexto (context window)** (03): la cantidad máxima de texto (medida en *tokens*) que un modelo de lenguaje puede considerar a la vez.
- **Prueba de contrato (contract test)** (21): una prueba que comprueba que un servicio realmente ofrece la interfaz en la que se apoya otro servicio.
- **Acoplamiento (coupling)** (13): cuánto depende un *módulo* del funcionamiento interno de otro. Un acoplamiento bajo es bueno.
- **Cobertura (coverage, cobertura de código)** (05): la fracción del código que se ejecuta mientras corren las pruebas. Necesaria, pero no suficiente, para tener buenas pruebas.
- **CORS** (12): una regla del navegador que decide si una página web cargada desde un sitio puede enviar solicitudes a otro sitio distinto.
- **Limitado por CPU frente a limitado por E/S (CPU-bound vs. I/O-bound)** (09, 11): si una tarea está limitada por el cálculo (la CPU, el procesador de la computadora) o por la espera de entrada/salida, como el disco o la red.

## D–H

- **Carrera de datos (data race)** (11): dos *hilos* que usan la misma porción de memoria a la vez, al menos uno de ellos escribiendo, sin ninguna coordinación.
- **Estructura de datos (data structure)** (07): una forma concreta de organizar datos en memoria (una lista, una tabla de pares clave-valor, un árbol) que hace rápidas algunas operaciones.
- **Base de datos (database)** (15): software que almacena datos de forma duradera y permite a los programas añadirlos, encontrarlos y modificarlos de manera eficiente y segura.
- **Cola de mensajes fallidos (dead-letter queue, DLQ)** (24): un lugar donde se guardan los mensajes cuyo procesamiento falló repetidamente, para que no bloqueen el resto de la *cola*.
- **Interbloqueo (deadlock)** (11): dos o más tareas que esperan, cada una, algo que tiene otra, de modo que ninguna puede avanzar jamás.
- **Depurador (debugger)** (04, T4): una herramienta que ejecuta un programa paso a paso para que puedas detenerlo y mirar sus valores.
- **Dependencia (paquete) (dependency, package)** (04): código externo del que depende tu proyecto.
- **Inyección de dependencias (dependency injection)** (14): entregar a un componente, desde fuera, los otros componentes que necesita, lo que facilita probarlo y cambiarlo.
- **Despliegue (deployment)** (20): poner una nueva versión de un software donde sus usuarios puedan usarla (por ejemplo, en un servidor).
- **Documento de diseño (design doc)** (25): una propuesta escrita que describe los requisitos, el diseño, las alternativas y los compromisos (trade-offs) de un sistema.
- **DNS** (12): el Sistema de Nombres de Dominio (Domain Name System), que busca la dirección numérica de un nombre como `example.com`.
- **Docker / Docker Compose** (T6, 20): Docker ejecuta *contenedores*; Compose inicia varios contenedores (por ejemplo, un servicio y su *base de datos*) juntos a partir de un único archivo de configuración.
- **Panel (dashboard)** (19, T7): una página web con gráficas en vivo que muestran cómo está funcionando un sistema.

- **Programación dinámica (dynamic programming)** (08): resolver un problema combinando las respuestas a subproblemas más pequeños que se solapan, guardando cada respuesta para calcularla una sola vez.
- **Embedding** (26): una lista de números que representa el significado de un fragmento de texto, de modo que los textos con significados parecidos reciben números parecidos.

- **Encapsulamiento (encapsulation)** (14): ocultar los datos internos de un objeto tras una *interfaz* definida.
- **Codificación (de texto) (encoding)** (09): la regla que asigna caracteres a bytes cuando el texto se almacena o se envía. *UTF-8* es la estándar.
- **Variable de entorno (environment variable)** (04, 10): un ajuste con nombre (como una contraseña o la dirección de un servidor) que se suministra a un programa desde fuera de su código.
- **Particiones de equivalencia (equivalence partitioning)** (05): agrupar las entradas que deberían comportarse igual y probar un representante de cada grupo.
- **Presupuesto de errores (error budget)** (19): la cantidad de falta de fiabilidad que permite un objetivo de fiabilidad (por ejemplo, el 0.1 % de las solicitudes puede fallar en 30 días).
- **Evaluación (eval)** (26): una prueba sistemática de la calidad de un componente de IA sobre un conjunto definido de ejemplos.
- **Consistencia eventual (eventual consistency)** (23): la garantía de que, si no llegan nuevas escrituras, todas las copias de los datos acabarán coincidiendo.
- **Excepción (exception)** (01): una señal de error que un programa lanza cuando algo sale mal; el código puede «capturarla» y responder, o el programa se detiene.
- **Código de salida (exit code)** (10): un número que un programa devuelve al terminar; por convención, 0 significa éxito y cualquier otro valor indica algún tipo de fallo.
- **Migración de expandir y contraer (expand–contract migration)** (15, 20): cambiar el *esquema* de una base de datos en pasos compatibles hacia atrás (añadir lo nuevo, migrar y quitar lo antiguo) para que el código y el esquema puedan publicarse por separado.
- **Expresión (expression)** (01): un fragmento de código que produce un valor, como `2 + 3` o `len(name)`.
- **Inyección de fallos (failure injection)** (21, 24): véase *Ingeniería del caos*.
- **Fan-out** (23, 24): un evento que desencadena trabajo para muchos destinatarios, como copiar una publicación nueva en el feed de cada seguidor.

- **Feature flag (indicador de funcionalidad)** (20): un interruptor que activa o desactiva una funcionalidad mientras el programa se ejecuta, sin publicar código nuevo.
- **Descriptor de archivo (file descriptor)** (10): un número pequeño que el sistema operativo entrega a un programa como identificador de un archivo abierto, una conexión de red o un recurso similar.
- **Prueba inestable (flaky test)** (21): una prueba que a veces pasa y a veces falla sin que haya cambiado el código.
- **Punto flotante (floating point)** (09): la forma en que las computadoras almacenan números decimales aproximados; como son aproximados, `0.1 + 0.2` no es exactamente igual a `0.3`.
- **Framework** (13, 16): una *biblioteca* que además fija la estructura general de tu programa y llama a tu código en los momentos adecuados (por ejemplo, un framework web como FastAPI).
- **Función (function)** (01): un bloque de código con nombre y reutilizable que recibe entradas (*argumentos*) y puede devolver un resultado.
- **Recolección de basura (garbage collection)** (09): el lenguaje libera automáticamente la memoria que el programa ya no usa.
- **Git** (04, T1): la herramienta estándar de *control de versiones*; guarda el historial de un proyecto como una serie de *commits*.
- **GitHub** (T2): un sitio web que aloja *repositorios* de git y añade funciones de colaboración y revisión, como las *solicitudes de extracción (pull requests)*.
- **Señales doradas (golden signals)** (19): las cuatro mediciones clave de un servicio: latencia, tráfico, errores y saturación (qué tan llenos están sus recursos).
- **Grafo (graph)** (07): un conjunto de elementos (nodos) conectados por enlaces (aristas); modela redes, dependencias y relaciones.
- **Alucinación (hallucination)** (03): cuando un modelo de lenguaje produce contenido falso dicho con seguridad, como una función que no existe.

- **Función hash / tabla hash (hash function / hash map)** (07): una función hash convierte una clave (como una palabra) en un número; una tabla hash lo usa para guardar y encontrar valores en un tiempo aproximadamente constante, en promedio.
- **Heap (estructura de datos) (heap, data structure)** (07): una estructura basada en un árbol que da acceso rápido siempre al elemento menor (o mayor); se usa para colas de prioridad y top-k.
- **Montículo (memoria) (heap, memory)** (09): la región de memoria para datos cuyo tamaño o tiempo de vida no se conoce de antemano.
- **HMAC** (18): un código calculado a partir de un mensaje y una clave secreta compartida, que sirve para demostrar que un mensaje no fue falsificado ni alterado.
- **Clave caliente (hot key)** (23): un único elemento (por ejemplo, un enlace viral) que recibe mucho más tráfico que el resto y sobrecarga la máquina que lo guarda.
- **HTTP** (12): el lenguaje de solicitud y respuesta que usan los navegadores y los servidores web; las solicitudes llevan un método (GET, POST, …) y las respuestas llevan un código de estado (200 OK, 404 no encontrado, …).

## I–O

- **Idempotencia (idempotency)** (16, 24): una operación es idempotente si hacerla dos veces tiene el mismo efecto que hacerla una.
- **Clave de idempotencia (idempotency key)** (16): una etiqueta única que un cliente adjunta a una solicitud para que el servidor pueda reconocer un reintento y no repita el trabajo.
- **IDOR (Insecure Direct Object Reference, referencia directa insegura a objetos)** (18): leer los datos de otro usuario con solo cambiar un ID en la solicitud, porque el servidor no comprueba a quién pertenecen.
- **Incidente (incident)** (19): una interrupción o degradación no planificada de un servicio.
- **Índice (base de datos) (index, database)** (15): una estructura adicional que hace rápida la búsqueda de filas por una columna, a costa de espacio y de escrituras más lentas.
- **Herencia (inheritance)** (14): definir una *clase* como una versión especializada de otra clase, de la que reutiliza el comportamiento.
- **Inyección (injection)** (18): entrada no confiable que se trata como código o como comandos (inyección de SQL, inyección de comandos).
- **Prueba de integración (integration test)** (21): una prueba que comprueba varios componentes funcionando juntos, a menudo con *dependencias* reales.
- **Interfaz (interface)** (14, 16): el conjunto de operaciones que ofrece un componente, separado de cómo se llevan a cabo.
- **Intérprete frente a compilador (interpreter vs. compiler)** (09): un intérprete ejecuta el código directamente, paso a paso; un compilador lo traduce a otra forma (a menudo código máquina) antes de ejecutarlo.
- **Invariante (invariant)** (08, 15): una propiedad que siempre debe ser verdadera, como «la lista está ordenada» o «un asiento se reserva como máximo una vez».
- **Índice invertido (inverted index)** (P1, 07): una tabla de búsqueda que va de cada palabra a la lista de documentos que la contienen, como el índice al final de un libro.
- **Dirección IP (IP address)** (12): el número que identifica a una máquina en una red.
- **ISO 8601** (09): la forma estándar de escribir fechas y horas como texto, como `2026-03-01T18:30:00Z`.
- **Nivel de aislamiento (isolation level)** (15): cuánto pueden ver las *transacciones* simultáneas de los cambios no terminados de las demás.
- **Jitter** (19, 24): variación aleatoria que se añade a los retrasos de los reintentos para que muchos clientes no reintenten todos en el mismo instante.
- **JSON** (12): un formato de texto habitual para datos estructurados, como `{"name": "Ana", "age": 30}`.
- **Kernel (núcleo)** (10): la parte central del sistema operativo; gestiona la memoria, los archivos y los dispositivos, y es el único código autorizado a comunicarse directamente con el hardware.
- **Modelo de lenguaje / LLM (large language model, modelo de lenguaje grande)** (03): un sistema de IA entrenado con enormes cantidades de texto para predecir qué texto viene a continuación, lo que le permite escribir prosa y código.
- **Servidor de lenguaje (language server)** (T4): un programa auxiliar que permite a un editor de código ofrecer funciones como ir a la definición y subrayar errores para un lenguaje determinado.
- **Comprobación de vivacidad / de disponibilidad (liveness / readiness check)** (19, 23): dos tipos de comprobación de salud: la de vivacidad pregunta «¿este programa está en ejecución?», la de disponibilidad pregunta «¿está listo para atender solicitudes ahora mismo?».

- **Latencia (latency)** (12, 19): el tiempo que tarda una operación; suele expresarse en percentiles (p50, p95, p99).
- **Biblioteca (library)** (04): un conjunto de código ya existente que llamas desde tu programa para no tener que escribir tú mismo funcionalidad común.
- **Lista enlazada (linked list)** (07): una secuencia de elementos en la que cada uno apunta al siguiente; rápida para insertar en un punto conocido, lenta para buscar.
- **Linter** (04, 13): una herramienta que señala problemas de estilo y probables errores sin ejecutar el código.
- **Balanceador de carga (load balancer)** (23): un componente que reparte las solicitudes entrantes entre varios servidores.
- **Prueba de carga (load test)** (21): medir el comportamiento del sistema bajo una cantidad de tráfico determinada.
- **Localhost / 127.0.0.1** (12): la dirección que significa «esta misma computadora»; un servidor enlazado solo a ella no es accesible desde otras máquinas.
- **Candado (mutex) (lock, mutex)** (11): un mecanismo que permite que solo una tarea a la vez use un recurso.
- **Lockfile (archivo de bloqueo de versiones)** (04): un archivo que registra las versiones exactas de cada *dependencia* instalada, para que todos obtengan las mismas.
- **Registro (log)** (19): un registro de texto ordenado en el tiempo de lo que hizo un programa y de lo que salió mal.
- **Código máquina (machine code)** (09): las instrucciones numéricas en bruto que ejecuta un procesador.
- **Cola de mensajes (message queue)** (24): un búfer donde una parte de un sistema deja mensajes y otra los toma, de modo que ambas no tienen que trabajar al mismo ritmo.
- **Métrica (metric)** (19): un número medido a lo largo del tiempo, como las solicitudes por segundo o el número de errores.
- **Migración (de esquema) (migration, schema)** (15): un cambio versionado y definido mediante un script en la estructura de una base de datos.
- **Mock / doble de prueba (test double)** (05): un sustituto que se usa en una prueba en lugar de una *dependencia* real.
- **Módulo (código) (module, code)** (13): un archivo o grupo de código relacionado con un propósito claro y una *interfaz* limitada con el resto del programa.
- **Pruebas de mutación (mutation testing)** (05): introducir deliberadamente pequeños errores (mutantes) para ver si las pruebas los detectan.
- **Problema de consultas N+1 (N+1 query problem)** (15): hacer una solicitud a la base de datos para obtener una lista y luego una más por cada elemento de ella, en lugar de una única solicitud combinada.
- **Normalización (base de datos) (normalization, database)** (15): organizar las tablas de modo que cada dato se almacene una sola vez, reduciendo los datos duplicados.
- **Normalización (Unicode) (normalization, Unicode)** (09, P1): convertir texto visualmente equivalente (como una letra con acento escrita de dos formas distintas) a una única forma estándar antes de compararlo.
- **Objeto (object)** (14): un conjunto de datos junto con las operaciones que trabajan sobre esos datos.
- **Observabilidad (observability)** (19): poder entender lo que ocurre dentro de un sistema a partir de sus salidas: registros (logs), métricas y trazas.
- **Error por uno (off-by-one error)** (01, 08): un error en el que un bucle o un rango se ejecuta un paso de más o de menos.
- **OpenTelemetry / Prometheus / Grafana / Jaeger** (19, T7): herramientas de código abierto habituales para la observabilidad: OpenTelemetry produce *trazas* y *métricas*, Prometheus almacena métricas, Grafana dibuja *paneles* y Jaeger muestra trazas.

- **OpenAPI** (16): un formato de archivo estándar para describir exactamente qué solicitudes acepta una *API* y qué devuelve.
- **Modelo de pesos abiertos (open-weight model)** (setup, 03): un modelo de lenguaje cuyos números entrenados («pesos») están publicados para que cualquiera pueda ejecutarlo en su propia computadora.
- **Sistema operativo (operating system, OS)** (10): el software (Windows, macOS, Linux) que ejecuta tus programas y gestiona en su nombre la memoria, los archivos y los dispositivos.
- **Oráculo (de pruebas) (oracle, test oracle)** (05): una fuente independiente de la respuesta esperada correcta para una prueba.
- **ORM (object-relational mapper, mapeador objeto-relacional)** (15): una *biblioteca* que permite al código leer y escribir filas de una *base de datos* como objetos corrientes, generando ella misma el *SQL*.
- **OWASP Top 10** (18): una lista muy usada de los riesgos de seguridad más graves de las aplicaciones web.

## P–S

- **p99 (percentil 99)** (19): el valor por debajo del cual queda el 99 % de las mediciones; una forma habitual de describir las solicitudes típicas más lentas.
- **Paquete (package)** (04): un conjunto de código que alguien publicó para que otros lo instalen y usen (desde un registro como PyPI o npm).
- **Paginación (pagination)** (16): devolver una lista larga por páginas; la paginación basada en cursor usa un marcador que sigue siendo correcto aunque los datos cambien.
- **Particionado / sharding (partitioning / sharding)** (23): dividir los datos entre varias máquinas según una clave.
- **Pickle** (18): un formato de Python para guardar objetos que puede ejecutar código arbitrario al cargarse, por lo que nunca debe usarse con archivos no confiables.
- **Fijar versiones (dependencias) (pinning)** (04): fijar la versión exacta de cada *dependencia* para que las compilaciones no cambien inesperadamente.
- **PostgreSQL** (15): un programa de *base de datos relacional* muy utilizado.
- **Mensaje venenoso (poison message)** (24): un mensaje que falla cada vez que se procesa y que, por tanto, se reintenta una y otra vez a menos que se aparte (véase *Cola de mensajes fallidos*).

- **Análisis posincidente (postmortem)** (19, 27): un análisis escrito, sin culpas, de un *incidente* y de sus lecciones.
- **Hook de pre-commit (pre-commit hook)** (04, T3): un script que git ejecuta automáticamente antes de cada *commit* y que puede bloquearlo (por ejemplo, para detectar secretos).
- **Proceso (process)** (10): un programa en ejecución, con su propia memoria privada.
- **Producción (production)** (20): el sistema en vivo del que dependen los usuarios reales, en contraste con la computadora de una persona desarrolladora o un entorno de pruebas.
- **Prompt** (03): el texto que le das a un modelo de lenguaje para indicarle qué debe hacer.
- **Inyección de prompts (prompt injection)** (18, 26): texto no confiable que engaña a una IA para que ignore sus instrucciones o realice acciones no previstas.
- **Pruebas basadas en propiedades (property-based testing)** (05): generar muchas entradas aleatorias y comprobar que se cumplen reglas generales («ordenar dos veces da el mismo resultado que ordenar una») para todas ellas.
- **Protocolo (protocol)** (12): un conjunto acordado de reglas que dos programas siguen para comunicarse (HTTP, TCP, etc.).
- **Solicitud de extracción (pull request, PR)** (17, T2): un cambio propuesto que se envía para que otros lo revisen antes de fusionarlo (merge) en la versión principal.
- **Python** (01): el lenguaje de programación que este curso lee principalmente.
- **Cuantización (quantization)** (setup, 03): almacenar los números de un modelo con menor precisión (por ejemplo, 4 bits) para que use menos memoria, a cambio de algo de calidad.
- **Cola (estructura de datos) (queue, data structure)** (07): elementos que esperan en orden de primero en entrar, primero en salir. No debe confundirse con una *cola de mensajes*.
- **Condición de carrera (race condition)** (11): un error en el que el resultado depende de la sincronización de tareas que se ejecutan al mismo tiempo.
- **Limitación de frecuencia (rate limiting)** (16, 18): restringir cuántas solicitudes puede hacer un cliente en un periodo de tiempo.
- **Recursión (recursion)** (08): una *función* que se llama a sí misma con una versión más pequeña del problema.
- **Redis** (23): un almacén de datos en memoria muy rápido que se usa a menudo como *caché* o *cola de mensajes*.
- **Refactorización (refactoring)** (13): cambiar cómo está organizado el código sin cambiar lo que hace.
- **Regresión (regression)** (21): un error que reaparece, o algo que antes funcionaba y que deja de hacerlo tras un cambio.
- **Expresión regular (regular expression, regex)** (04): un lenguaje compacto de patrones para encontrar texto, como «tres dígitos y luego un guion».
- **Base de datos relacional (relational database)** (15): una *base de datos* que guarda los datos en tablas de filas y columnas vinculadas por valores compartidos, y que se consulta con *SQL*.
- **Remoto (git) (remote)** (T2): una copia de un *repositorio* alojada en otro lugar (por ejemplo, en GitHub) a la que envías cambios o de la que los descargas.
- **Replicación (replication)** (23): mantener copias de los datos en varias máquinas para lograr disponibilidad y repartir las lecturas.
- **Repositorio (repository, repo)** (04, T1): una carpeta de proyecto gestionada por *git*, con todo su historial.
- **REST** (16): un estilo para diseñar *APIs* web en torno a recursos con nombre y los métodos estándar de *HTTP*.

- **Generación aumentada por recuperación (retrieval-augmented generation, RAG)** (26): buscar documentos relevantes y dárselos a un LLM junto con la pregunta, para que su respuesta se base en ellos.
- **Reversión (rollback)** (20): volver a la versión anterior tras un mal lanzamiento.
- **Runbook (guía operativa)** (19): instrucciones paso a paso para responder a una alerta o tarea concretas.
- **Tiempo de ejecución (runtime)** (09): el periodo en que un programa se está ejecutando (en contraste con cuando se escribe o se compila), o el software de soporte que lo ejecuta.

- **Escalabilidad (scalability)** (23): la capacidad de un sistema para manejar más carga añadiendo recursos.
- **Esquema (schema)** (15): la estructura de los datos: tablas, columnas, tipos y reglas.
- **Secreto (secret)** (18): una credencial, como una contraseña, una clave de API o un *token*, que no debe divulgarse.
- **Versionado semántico (semantic versioning)** (04, 16): números de versión con la forma `MAJOR.MINOR.PATCH`, en los que subir el número mayor (major) indica cambios que pueden romper a quienes lo usan.
- **Servidor (server)** (12): véase *Cliente / servidor*.
- **Shell** (04): el programa dentro de una *terminal* que lee los comandos que escribes y los ejecuta (bash y zsh son shells).
- **SLI / SLO / SLA** (19): indicador de nivel de servicio (Service Level Indicator: una magnitud medida, como la proporción de respuestas rápidas), objetivo (Objective: la meta para esa magnitud) y acuerdo (Agreement: una promesa contractual, normalmente con penalizaciones).
- **Tasa de consumo del SLO (SLO burn rate)** (19): la rapidez con que un servicio agota su *presupuesto de errores*; una tasa de consumo alta dispara una alerta.
- **SOLID** (14): cinco principios de diseño orientado a objetos: responsabilidad única (Single responsibility), abierto/cerrado (Open/closed), sustitución de Liskov (Liskov substitution), segregación de interfaces (Interface segregation) e inversión de dependencias (Dependency inversion).
- **Código fuente (source code)** (00): el texto legible por personas de un programa, escrito en un lenguaje de programación.

- **Especificación (specification, spec)** (02): una descripción precisa de lo que debe hacer un software.
- **SQL** (15): el lenguaje estándar para pedir datos a una *base de datos relacional*.
- **SQLite** (15): una *base de datos* pequeña que vive en un único archivo; práctica para pruebas, pero que se comporta de forma distinta a las bases de datos más grandes en algunos aspectos.
- **Pila (estructura de datos) (stack, data structure)** (07): elementos que se añaden y se quitan por el mismo extremo, el último en entrar es el primero en salir.
- **Pila (memoria) (stack, memory)** (09): la región de memoria que registra las *funciones* que se están ejecutando y sus valores locales.
- **Traza de pila (stack trace)** (22): la lista de llamadas a funciones que estaban activas cuando ocurrió un error.
- **Salida estándar / error estándar (standard output / standard error, stdout/stderr)** (10): los dos canales que usa un programa para imprimir: los resultados normales van a stdout y las advertencias y los errores van a stderr.
- **Servicio sin estado (stateless service)** (23): un servicio que no recuerda nada de un cliente entre solicitudes, lo que facilita ejecutar muchas copias.
- **Código de estado (HTTP) (status code)** (12): el número de tres dígitos de una respuesta que indica cómo fue la solicitud (200 éxito, 404 no encontrado, 500 error del servidor).
- **Palabra vacía (stopword)** (P1): una palabra muy común (como «el» o «de») que se ignora en una búsqueda porque dice poco sobre un documento.
- **STRIDE** (18): una lista de verificación de *modelo de amenazas*: suplantación de identidad (Spoofing), manipulación (Tampering), repudio (Repudiation), divulgación de información (Information disclosure), denegación de servicio (Denial of service) y elevación de privilegios (Elevation of privilege).
- **Adulación (sycophancy, IA)** (00, 03): la tendencia de una IA a darte la razón o a decirte lo que quieres oír, incluso cuando te equivocas.
- **Enlace simbólico (symbolic link, symlink)** (10): un archivo que es solo un puntero a otro archivo o carpeta.
- **Sintaxis (syntax)** (01): las reglas gramaticales de un lenguaje de programación; el código que las incumple no puede ejecutarse.
- **Llamada al sistema (syscall, system call)** (10): una petición de un programa al *kernel* del sistema operativo para que haga algo en su nombre, como leer un archivo.

## T–Z

- **TCP / UDP** (12): dos formas de enviar datos por una red. TCP ofrece un flujo fiable y ordenado; UDP envía paquetes independientes sin garantía de entrega.
- **Deuda técnica (technical debt)** (13, 27): el costo futuro de los atajos que se toman ahora.
- **Temperatura (temperature)** (03): un ajuste que controla cuán aleatoria es la salida de un modelo de lenguaje.
- **Terminal** (04): una ventana donde escribes comandos de texto a la computadora en lugar de hacer clic; el *shell* que contiene los ejecuta.
- **Doble de prueba (test double)** (05): véase *Mock*.
- **TF-IDF** (P1): una idea de puntuación para la búsqueda: una palabra cuenta más si aparece con frecuencia en un documento y raramente en los demás documentos.
- **Hilo (thread)** (10, 11): una vía de ejecución independiente dentro de un *proceso*, que comparte su memoria.
- **Modelo de amenazas (threat model)** (18): un análisis estructurado de lo que podría salir mal en materia de seguridad y de cómo prevenirlo.
- **Rendimiento (throughput)** (19): el número de operaciones completadas por unidad de tiempo.
- **Complejidad temporal / complejidad espacial (time complexity / space complexity)** (06): cómo crecen el tiempo de ejecución o la memoria al crecer la entrada.
- **Timeout (tiempo de espera máximo)** (19): el tiempo máximo que se espera algo antes de rendirse.
- **TLS** (12): Transport Layer Security (seguridad de la capa de transporte), que cifra las conexiones de red y verifica con quién estás hablando (la «S» de HTTPS).
- **Token (LLM)** (03): un pequeño fragmento de texto, a menudo una palabra o parte de una palabra, que un modelo de lenguaje lee y escribe.
- **Token (autenticación) (token, auth)** (18): una cadena de caracteres que un cliente presenta para demostrar quién es, como un bearer token o un JWT (un token firmado).
- **Tokenización (búsqueda) (tokenization, search)** (P1): dividir el texto en palabras individuales (términos) que se pueden buscar.
- **Top-k** (07, 08): elegir solo los k mejores elementos (por ejemplo, los 10 resultados con mayor puntuación) sin ordenarlo todo.
- **Traza (trace, trazado distribuido)** (19): un registro del recorrido de una solicitud por varios servicios, con el tiempo de cada paso.
- **Transacción (transaction)** (15): un grupo de operaciones de base de datos que o bien tienen éxito todas o bien fallan todas.
- **Árbol / árbol binario de búsqueda (tree / binary search tree)** (07): una estructura ramificada; un árbol binario de búsqueda equilibrado mantiene los elementos ordenados y encuentra uno en O(log n).
- **Confirmación en dos fases (two-phase commit)** (24): un protocolo para lograr que varios sistemas confirmen todos un cambio o lo abandonen todos.
- **Tipo (tipo de dato) (type, data type)** (01): la clase de un valor (entero, texto, lista, …), que determina qué se puede hacer con él.
- **Unicode** (09): el estándar que asigna a cada carácter de cada sistema de escritura (y a los emojis) su propio número.
- **Prueba unitaria (unit test)** (05): una prueba de un pequeño fragmento de código de forma aislada.
- **UTC** (09): el Tiempo Universal Coordinado (Coordinated Universal Time), el estándar horario mundial único que se usa para evitar la confusión de las zonas horarias.
- **UTF-8** (09): la *codificación* más habitual para el texto *Unicode*.
- **Variable (variable)** (01): un lugar con nombre que contiene un valor que tu programa puede leer y modificar.
- **Control de versiones (version control)** (04, T1): software que registra los cambios en los archivos a lo largo del tiempo, para que puedas ver el historial y volver atrás.
- **Entorno virtual (virtual environment)** (04): un conjunto privado de *paquetes* instalados para un proyecto, de modo que los proyectos no interfieran entre sí.
- **Máquina virtual (virtual machine, VM)** (09): software que se comporta como una computadora y ejecuta programas, como la máquina virtual de Python que ejecuta *bytecode*.
- **Memoria virtual (virtual memory)** (10): el truco del sistema operativo de dar a cada *proceso* una memoria que parece privada, asignada sobre la memoria real.
- **Webhook** (P3): una devolución de llamada en la que un sistema notifica a otro enviándole una solicitud *HTTP* cuando ocurre algo.

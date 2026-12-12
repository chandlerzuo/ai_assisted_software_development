# Módulo 09: Cómo ejecutan las computadoras los programas

> **Diapositivas:** [presentación de la clase](../../slides/09-how-computers-execute-programs/index.html), con visualizaciones animadas y demostraciones
> **Sustituye / condensa:** Organización y Arquitectura de Computadoras y partes de Lenguajes de Programación. Conservamos la representación de datos, la jerarquía de memoria y el modelo de ejecución (compilado frente a interpretado, pila frente a montículo, recolección de basura). Dejamos fuera la programación en ensamblador y el diseño de lógica digital.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 01 Lectura de programas, 06 Modelos de costo y complejidad

## Por qué importa

En 1996, el cohete Ariane 5 se autodestruyó 37 segundos después del lanzamiento porque un número de punto flotante de 64 bits (una forma de almacenar números con parte decimal) se convirtió en un entero de 16 bits (un número entero almacenado en 16 dígitos binarios) que no podía contenerlo. Más cerca de casa: carritos de compra cuyo total es $0.30000000000000004, IDs de usuario que cambian en silencio cuando JavaScript (el lenguaje de los navegadores web) los analiza (los lee e interpreta), nombres de usuario que se ven idénticos pero no resultan iguales al compararlos, y servicios que se vuelven 100 veces más lentos cuando sus datos de trabajo dejan de caber en la memoria (la RAM, el almacenamiento rápido y de corto plazo de la computadora).

Ninguno de estos errores es visible en el código fuente. Viven en la brecha entre lo que el código *dice* («suma estos precios») y lo que la máquina *hace* (aritmética binaria de punto flotante con 53 bits de precisión). Los asistentes de IA escriben código al nivel de lo que «dice». Normalmente no señalan los problemas de representación a menos que se lo pidas, y sus pruebas suelen usar valores amables que nunca los activan.

Este módulo te da un modelo práctico de la máquina: cómo se representan los números y el texto, cómo se organiza la memoria y qué tan rápido es cada nivel, y qué ocurre realmente cuando ejecutas un programa.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado puede:

- **Convertir** entre binario, decimal y hexadecimal, y explicar bits, bytes y enteros de ancho fijo.
- **Predecir** el comportamiento del desbordamiento de enteros y explicar por qué difiere entre Python, JavaScript, Java/C y las bases de datos.
- **Explicar** el punto flotante IEEE 754 lo bastante bien como para predecir errores de redondeo y elegir representaciones correctas para dinero e identificadores.
- **Explicar** Unicode, UTF-8 y la normalización, y predecir dónde falla el manejo de texto.
- **Usar** la jerarquía de latencias (caché, RAM, SSD, red) para estimar el rendimiento.
- **Describir** la compilación, la interpretación, el bytecode y la compilación JIT, y la pila frente al montículo.
- **Explicar** la recolección de basura y el conteo de referencias, y diagnosticar fugas de memoria en lenguajes con recolección de basura.
- **Manejar** el tiempo correctamente: marcas de tiempo de época, zonas horarias y relojes de pared frente a relojes monótonos.

## Conceptos clave

### 1. Bits, bytes y bases numéricas

Todo en una computadora se almacena como **bits** (0 o 1, abreviatura de «binary digit», dígito binario; piensa en un interruptor de luz apagado o encendido). Ocho bits forman un **byte**, que puede contener 2⁸ = 256 valores distintos.

- **Binario:** base 2. `1011₂` = 1·8 + 0·4 + 1·2 + 1·1 = 11.
- **Hexadecimal:** base 16, con los dígitos 0–9 y a–f. Cada dígito hexadecimal equivale exactamente a 4 bits, así que un byte son dos dígitos hexadecimales: `0xff` = 255. Verás el hexadecimal en direcciones de memoria (la ubicación numerada de un lugar de la memoria), colores (`#ff8800`), hashes (huellas digitales de tamaño fijo de los datos) y UUID (identificadores únicos largos de aspecto aleatorio).

Con k bits puedes representar 2ᵏ valores. 32 bits ≈ 4,300 millones. 64 bits ≈ 1.8 × 10¹⁹. Usa potencias de dos para estimar: 2¹⁰ ≈ 10³ (un «kilo»), 2²⁰ ≈ 10⁶, 2³⁰ ≈ 10⁹.

### 2. Enteros y desbordamiento

La mayoría de los lenguajes almacenan los enteros con **anchos fijos**: 8, 16, 32 o 64 bits. Los enteros «con signo» pueden ser negativos y usan el **complemento a dos** (un esquema en el que el bit superior marca los negativos): un entero con signo de k bits va de −2ᵏ⁻¹ a 2ᵏ⁻¹ − 1. Para 32 bits eso es de −2,147,483,648 a 2,147,483,647.

Cuando un resultado no cabe, se **desborda** (*overflow*). En C, Java, Go y Rust (en compilaciones de lanzamiento), el valor normalmente **da la vuelta**: 2,147,483,647 + 1 se convierte en −2,147,483,648.

Las diferencias entre lenguajes importan en los sistemas con varios lenguajes:

| Lenguaje / sistema | Comportamiento de los enteros |
|---|---|
| Python | Precisión arbitraria. Nunca se desborda, solo se vuelve más lento. |
| JavaScript | Los números son flotantes de 64 bits. Los enteros son exactos solo hasta 2⁵³ − 1 = 9,007,199,254,740,991 (`Number.MAX_SAFE_INTEGER`). Más allá de eso, la precisión se pierde en silencio. Existe `BigInt`, pero hay que usarlo de forma explícita. |
| Java, C#, Go | Ancho fijo (`int` = 32 bits, `long` = 64 bits). Dan la vuelta al desbordarse. |
| C/C++ | El desbordamiento con signo es *comportamiento indefinido* (el lenguaje no promete nada sobre lo que ocurre): el compilador (la herramienta que traduce el código fuente a instrucciones de máquina; sección 6) puede asumir que nunca sucede. |
| Bases de datos SQL (SQL es el lenguaje de consultas de las bases de datos; Módulo 15) | `INTEGER` suele ser de 32 bits; insertar un valor demasiado grande produce un error o lo trunca, según la base de datos y la configuración. |

Consecuencias en el mundo real:

- **IDs de 64 bits en JSON** (un formato de texto para enviar datos estructurados entre programas). Los IDs de los tuits de Twitter superaron 2⁵³, así que los clientes JavaScript los corrompían. La API de Twitter añadió un campo `id_str`. **Envía los IDs grandes como cadenas.**
- **Contadores de 32 bits.** Un contador de visitas, una clave primaria autoincremental (una columna de base de datos que da a cada fila un ID único y siempre creciente) o «milisegundos desde el inicio» almacenados en 32 bits acabarán desbordándose. 2³¹ milisegundos son unos 24.9 días, que es la raíz de muchos errores del tipo «se cae tras 3–4 semanas de funcionamiento continuo».
- **El problema del año 2038.** El tiempo Unix (segundos desde 1970, definido en la sección 9) almacenado como un entero de 32 bits con signo se desborda el 19 de enero de 2038.

### 3. Números de punto flotante

Los números reales se aproximan con el punto flotante **IEEE 754**: un signo, un exponente y una fracción (mantisa), como la notación científica en base 2 (por ejemplo 1.5 × 10³, pero con potencias de dos). Un `double` de 64 bits (el `float` de Python, el `number` de JavaScript) tiene 53 bits de precisión, unas 15–17 cifras decimales significativas.

**Muchas fracciones decimales no se pueden representar exactamente en binario.** Igual que 1/3 = 0.333… se repite para siempre en decimal, 1/10 se repite para siempre en binario. Así que:

En los ejemplos siguientes, las líneas que empiezan con `>>>` son lo que escribes en el prompt interactivo de Python, y la línea siguiente es lo que imprime como respuesta.

```python
>>> 0.1 + 0.2
0.30000000000000004
>>> 0.1 + 0.2 == 0.3
False
>>> total = 0.0
>>> for _ in range(10): total += 0.1
>>> total
0.9999999999999999
```

Reglas para quien programa:

1. **Nunca compares flotantes con `==`.** Usa una tolerancia («lo bastante cerca»): `math.isclose(a, b, rel_tol=1e-9)`.
2. **Nunca guardes dinero en flotantes.** Usa unidades menores enteras (centavos) o un tipo decimal (`decimal.Decimal` en Python, `NUMERIC`/`DECIMAL` en SQL), que almacenan dígitos en base 10 de forma exacta. Decide la regla de redondeo de forma explícita (por ejemplo, el redondeo bancario, que redondea las mitades exactas al dígito par más cercano, de modo que 2.5 se convierte en 2).
3. **Cuidado con grande + pequeño.** `1e16 + 1 == 1e16` es `True`. El 1 está por debajo del límite de precisión. Sumar muchos valores pequeños a un total grande pierde exactitud. `math.fsum` (una función que suma con más cuidado) ayuda.
4. **Valores especiales:** `inf`, `-inf` (infinito) y `NaN` («not a number», p. ej., `0 * inf`). `NaN != NaN` es `True`, lo que rompe la ordenación, la deduplicación (eliminar duplicados) y las comprobaciones de igualdad. JSON no puede representarlos en absoluto.
5. **Los flotantes están bien** para mediciones, estadística, gráficos y aprendizaje automático, en cualquier lugar donde sea aceptable un pequeño error relativo.

### 4. Texto: Unicode y UTF-8

El texto también son números. Una **codificación de caracteres** es una regla para convertir texto en números y bytes. **Unicode** asigna un número (un *punto de código*) a cada carácter: `A` = U+0041, `é` = U+00E9, `😀` = U+1F600. **UTF-8** codifica los puntos de código con 1 a 4 bytes. Los caracteres ASCII (el código original de 128 caracteres solo para inglés) ocupan 1 byte, así que el texto en inglés sencillo es idéntico en ASCII y en UTF-8.

Dónde falla el texto:

| Problema | Ejemplo |
|---|---|
| Bytes frente a caracteres | `"é".encode("utf-8")` son 2 bytes. Una columna de base de datos de 10 *bytes* no puede contener 10 caracteres con acento. |
| ¿Qué cuenta como «carácter»? | `len("👍🏽") == 2` en Python (dos puntos de código: pulgar hacia arriba + tono de piel). En JavaScript, `"😀".length === 2` (UTF-16 es otra codificación; JavaScript cuenta sus «unidades de código» de 16 bits). Los usuarios ven un solo carácter. |
| Normalización | «é» puede ser un solo punto de código (U+00E9) o dos («e» + acento combinante U+0301). Se ven idénticos pero `==` da `False`. Usa `unicodedata.normalize("NFC", s)` antes de comparar o almacenar identificadores. |
| Mayúsculas y minúsculas | `"ß".upper() == "SS"`. La «i» turca con y sin punto rompe las comparaciones ingenuas que ignoran mayúsculas y minúsculas. Usa `str.casefold()` para comparar sin distinguir mayúsculas de minúsculas. |
| Mojibake (texto ilegible) | Bytes UTF-8 decodificados como Latin-1 (una codificación antigua de un solo byte): «cafÃ©» en lugar de «café». Especifica siempre `encoding="utf-8"` al abrir archivos. |
| Caracteres parecidos (homoglifos) | La «а» cirílica frente a la «a» latina en nombres de usuario o dominios: un problema de seguridad (Módulo 18). |

Truncar una cadena por bytes puede cortar a la mitad un carácter de varios bytes y producir UTF-8 no válido.

### 5. La jerarquía de memoria

La **CPU** (unidad central de procesamiento, el chip que ejecuta las instrucciones) ejecuta miles de millones de instrucciones simples por segundo, pero obtener los datos puede ser mucho más lento que operar con ellos. Las computadoras usan una jerarquía de almacenamiento: pequeño y rápido cerca de la CPU, grande y lento más lejos. Un **registro** es una diminuta ranura de almacenamiento dentro de la propia CPU. Una **caché** (L1, L2, L3) es una memoria pequeña y muy rápida dentro de la CPU o cerca de ella que guarda copias de los datos usados recientemente. La **RAM** (memoria principal) es la memoria de trabajo, más grande y más lenta. Un **SSD** (unidad de estado sólido; NVMe es un tipo rápido) guarda archivos de forma permanente, y un disco giratorio hace lo mismo con una cabeza de lectura móvil. Un nanosegundo (ns) es una milmillonésima de segundo, un microsegundo (µs) una millonésima y un milisegundo (ms) una milésima.

Latencias aproximadas (importan los órdenes de magnitud; las cifras exactas varían según el hardware):

| Operación | Latencia | Si 1 ns fuera 1 segundo… |
|---|---|---|
| Registro de la CPU / referencia a caché L1 | ~1 ns | 1 segundo |
| Caché L2 | ~4 ns | 4 segundos |
| Caché L3 | ~10–40 ns | ~medio minuto |
| Memoria principal (RAM) | ~100 ns | ~2 minutos |
| Leer 1 MB de forma secuencial desde la RAM | ~10–50 µs | ~unas pocas horas |
| Lectura aleatoria en un SSD NVMe | ~20–100 µs | ~1 día |
| Ida y vuelta dentro del mismo centro de datos | ~0.5 ms | ~6 días |
| Leer 1 MB de forma secuencial desde un SSD | ~0.2–1 ms | ~una semana |
| Búsqueda en un disco giratorio | ~5–10 ms | ~3 meses |
| Ida y vuelta entre EE. UU. (costa este) ↔ Europa | ~80 ms | ~2.5 años |

Consecuencias:

- **La localidad importa.** Las cachés cargan la memoria en bloques (líneas de caché, normalmente de 64 bytes). Recorrer un arreglo contiguo (elementos almacenados uno junto a otro) es rápido porque los elementos vecinos llegan juntos. Seguir punteros (referencias que indican dónde está algo más en la memoria) por toda la memoria (listas enlazadas, árboles de objetos pequeños) causa fallos de caché. Por eso, en la práctica los arreglos suelen superar a estructuras «mejores» (Módulo 07).
- **Caber en memoria es un precipicio.** Si tu conjunto de trabajo (los datos que el programa usa activamente) cabe en la RAM, todo es rápido. Cuando se desborda al disco (intercambio o *swapping*; Módulo 10), el rendimiento puede desplomarse 100 veces o más.
- **La red es la operación común más lenta.** Una llamada entre regiones (una solicitud enviada a un centro de datos de otro continente) cuesta tanto tiempo como un millón de accesos a la RAM. Agrupa las llamadas de red (combina muchas en una); no las hagas dentro de bucles.

### 6. Del código fuente al programa en ejecución

La CPU solo ejecuta **código máquina**: instrucciones binarias específicas de su arquitectura (el conjunto de instrucciones y el diseño de la CPU: x86-64 en la mayoría de las PC y los servidores, ARM64 en las Mac y los teléfonos recientes). Cómo se llega del código fuente al código máquina:

El **código fuente** es el texto legible por humanos que escribes. Un **compilador** es un programa que traduce el código fuente a otra forma; un **intérprete** es un programa que lee y ejecuta el código fuente directamente.

- **Compilación anticipada (C, C++, Rust, Go):** un compilador traduce el código fuente a un ejecutable nativo (un archivo de código máquina que puedes ejecutar directamente) antes de que se ejecute. Es rápido en tiempo de ejecución, y errores como los errores de tipo (usar un valor de una clase equivocada, como sumar un número a un texto) se detectan en tiempo de compilación (durante la traducción, antes de que el programa llegue a ejecutarse). Hay que compilar por separado para cada plataforma (un binario para Mac con ARM no se ejecutará en un servidor Linux x86 sin volver a compilarlo).
- **Interpretación (CPython):** Python primero compila el código fuente a **bytecode** (archivos `.pyc`), y luego una **máquina virtual** (un programa que simula una computadora sencilla) ejecuta el **bytecode** (instrucciones compactas e independientes de la plataforma) una instrucción a la vez. Es flexible y portable, pero a menudo de 10 a 100 veces más lento que el código nativo en bucles intensivos. Por eso el trabajo numérico pesado en Python pasa por bibliotecas (código reutilizable escrito por otras personas) como NumPy, que están escritas en C.
- **Compilación JIT (la JVM de Java, el V8 de JavaScript, PyPy):** empieza interpretando, perfila (mide) qué código está «caliente» (se ejecuta con mucha frecuencia) y luego lo compila a código máquina optimizado en tiempo de ejecución. Es rápido tras el calentamiento (el periodo inicial dedicado a interpretar y compilar). Por eso los benchmarks (pruebas de medición de tiempo) deben incluir ejecuciones de calentamiento (Módulo 06).

Puedes echar un vistazo al bytecode de Python con `import dis; dis.dis(func)` (`dis` es el desensamblador de Python, que imprime el bytecode de una función). No es algo que harás a menudo, pero vuelve concreto lo que es «el intérprete».

**Tipado estático frente a dinámico:** un **tipo** es la clase de valor (número, texto, lista). Los lenguajes de tipado estático (Java, Go, Rust, TypeScript) comprueban los tipos antes de ejecutar. Los lenguajes de tipado dinámico (Python, JavaScript) los comprueban en tiempo de ejecución. Las **anotaciones de tipo** de Python (anotaciones opcionales como `x: int`) más un verificador de tipos (una herramienta que lee tu código sin ejecutarlo e informa de las incoherencias) como `mypy` o `pyright` te dan cierta comprobación estática. Para el código generado por IA, los verificadores de tipos son revisores automáticos y baratos, y conviene activarlos.

### 7. Pila y montículo

La memoria de un programa en ejecución se divide en regiones. Las dos que te interesan (un **puntero** o **referencia** es un valor que indica dónde vive otro dato en la memoria):

- **La pila de llamadas:** cada llamada a una función apila un **marco** (*frame*) que contiene sus variables locales y su dirección de retorno, y al retornar se desapila. Es rápida y se administra automáticamente, pero tiene un tamaño limitado (normalmente de 1 a 8 MB por **hilo**, una línea de ejecución independiente dentro de un programa; Módulo 11). La recursión infinita o muy profunda provoca un **desbordamiento de pila** (*stack overflow*: quedarse sin espacio en la pila; Python lanza `RecursionError` antes de que eso ocurra). «Recursión» significa que una función se llama a sí misma.
- **El montículo (heap):** memoria para objetos cuyo tiempo de vida no está ligado a una única llamada: listas, diccionarios, objetos. Es más grande y lo administra el **entorno de ejecución** (*runtime*: el código de soporte que se ejecuta junto a tu programa, como el intérprete de Python) o se administra manualmente, en C.

En Python, las variables son **nombres enlazados a referencias a objetos del montículo**. Por eso el aliasing (dos nombres que apuntan al mismo objeto) funciona como lo hace (Módulo 07).

### 8. Administración de memoria y recolección de basura

Alguien tiene que liberar (devolver para que se reutilice) la memoria del montículo que ya no se usa.

- **Manual (C):** `malloc` (pedir memoria) y `free` (devolverla). Olvidar liberar causa fugas (memoria que nunca se devuelve, de modo que el uso solo crece). Liberar demasiado pronto causa errores de *use-after-free* (tocar la memoria después de devolverla), una fuente importante de vulnerabilidades de seguridad. Por eso cada vez más se exige el uso de lenguajes con seguridad de memoria (Rust, Go, Java, Python) para el código nuevo.
- **Conteo de referencias (CPython, Swift):** cada objeto cuenta sus referencias y se libera cuando la cuenta llega a cero. Los ciclos de referencias (A apunta a B y B apunta a A, de modo que ninguna cuenta llega a cero) necesitan un recolector de ciclos aparte.
- **Recolección de basura por rastreo (GC; Java, Go, JavaScript, C#):** periódicamente encuentra todo lo alcanzable desde las raíces (las variables globales y la pila) y libera el resto. El costo son las pausas del GC (el programa se detiene brevemente), que aparecen como picos de latencia (retraso) (Módulo 19).
- **Propiedad (*ownership*; Rust):** un conjunto de reglas en el que cada valor tiene exactamente un dueño; el compilador demuestra en tiempo de compilación cuándo se puede liberar la memoria. Sin GC, sin liberaciones manuales.

**La recolección de basura no previene las fugas.** Si tu programa conserva una referencia, el objeto sigue vivo. Fugas comunes en lenguajes con GC:

- Cachés sin límite de tamaño ni caducidad (Módulo 07)
- Listas de oyentes de eventos o callbacks (funciones registradas para que se llamen más tarde cuando ocurra algo) que nunca se eliminan
- Registros globales indexados por solicitud o por usuario
- Mantener objetos grandes en clausuras (funciones que recuerdan las variables que las rodean) o en variables de larga vida

Síntoma: la memoria crece de forma constante bajo carga hasta que el sistema operativo mata el proceso (un programa en ejecución; Módulo 10) (OOM, *out of memory*, sin memoria; Módulo 10).

### 9. El tiempo también son datos

Los errores en el manejo del tiempo son una fuente clásica de incidentes en producción.

- **Tiempo Unix:** segundos (o milisegundos) desde el 1970-01-01 00:00:00 UTC (Tiempo Universal Coordinado, el reloj de referencia mundial con desfase cero). Un solo número, sin zona horaria, y la forma correcta de almacenar un instante.
- **Almacena en UTC, muestra en hora local.** Convierte en los bordes. Los datetimes ingenuos (*naive*, sin zona horaria) son ambiguos. En Python, usa datetimes con zona horaria (*aware*): `datetime.now(timezone.utc)`.
- **Las zonas horarias son políticas.** Los desfases y las reglas del horario de verano cambian. Usa la base de datos de zonas horarias IANA (la lista pública compartida con las reglas de cada zona; `zoneinfo` en Python), nunca desfases escritos a mano. Algunas horas locales ocurren dos veces (DST, horario de verano, al retroceder el reloj) o nunca (al adelantarlo).
- **Reloj de pared frente a reloj monótono.** El reloj de pared (`time.time()`) puede saltar hacia atrás o hacia delante cuando NTP (protocolo de tiempo de red, que sincroniza el reloj de una computadora por la red) lo corrige o un administrador lo cambia. Para medir duraciones y tiempos de espera, usa un reloj **monótono** (`time.monotonic()`), que solo avanza.
- **Los relojes de distintas máquinas no coinciden** (a menudo por milisegundos, a veces por mucho más). No ordenes eventos entre máquinas solo por la marca de tiempo (Módulo 24).

## Lo que omitimos (y por qué)

- **Programación en lenguaje ensamblador** (texto legible por humanos para instrucciones de máquina). Puedes reconocer que existe y qué produce un compilador. Escribirlo no es una habilidad práctica de nivel inicial.
- **Lógica digital, compuertas y diseño de CPU (pipelines, detalles de la predicción de saltos).** Interesantes, pero rara vez accionables fuera de la ingeniería de rendimiento. Conservamos la jerarquía de latencias, que *sí* es accionable.
- **Los formatos de punto flotante a nivel de bits, en detalle.** Basta con saber que hay 53 bits de precisión y cuáles son las consecuencias.
- **Escribir un compilador o un intérprete.** Una excelente asignatura optativa. Aquí solo necesitamos el modelo de ejecución.
- **Administración manual de memoria en C.** Explicamos por qué es peligrosa; no la practicamos.

## Cómo se equivoca la IA

| Fallo | Ejemplo | Detectar / prevenir |
|---|---|---|
| **Flotantes para dinero** | `price: float`, `total = sum(prices)` | Busca con grep `float` cerca de dinero; exige `Decimal` o centavos enteros en la especificación |
| **Igualdad de flotantes** | `if balance == 0.0` | Busca `==` sobre flotantes calculados |
| **IDs grandes a través de JavaScript** | `JSON.parse` de IDs de 64 bits; `Number(id)` | Especificación: los IDs son cadenas en JSON; prueba con IDs > 2⁵³ |
| **Columnas o contadores de 32 bits** | Claves primarias `INT`, temporizadores de milisegundos de 32 bits | Pregunta «¿cuál es el valor máximo dentro de 5 años?» |
| **Ignorar las codificaciones** | `open(path)` sin `encoding=`, truncamiento por longitud en bytes | Prueba con entrada no ASCII, emojis, caracteres combinantes |
| **Datetimes ingenuos** | `datetime.now()` guardado en la base de datos; desfases de `-5` horas escritos a mano | Exige UTC, datetimes con zona horaria y `zoneinfo` |
| **Reloj de pared para duraciones** | `start = time.time()` para tiempos de espera | Exige `time.monotonic()` |
| **Memoria sin límite** | Cachés y listas de oyentes que solo crecen | Pregunta «¿qué desaloja esto?»; ejecuta una prueba de resistencia (soak test) y vigila la memoria |
| **Suponer que la velocidad de Python = la de C** | Bucles en Python puro sobre 10⁸ elementos | Vectoriza (NumPy) o traslada el trabajo a la base de datos |
| **Solo valores de prueba amables** | Pruebas con 1.0, 2.0, "hello" | Exige valores adversarios en las especificaciones de las pruebas |

## Laboratorios (LLM de código abierto)

El script inicial [`lab/experiments.py`](lab/experiments.py) contiene experimentos ejecutables para cada laboratorio. Ejecútalo con `python lab/experiments.py` y lee el código antes de ejecutarlo.

### Laboratorio 9.1: Punto flotante y dinero

- **Objetivo:** Ver el error de punto flotante y luego comprobar si la IA lo evita.
- **Preparación:** Cualquier modelo mediante chat; Python.
- **Pasos:**
  1. Ejecuta la sección de flotantes de `experiments.py` (desde una terminal, Módulo 04). Antes de que se ejecute cada línea, predice su salida en papel.
  2. Dale al modelo este prompt: `"Write a Python function that computes a shopping cart total from a list of item prices and quantities, applies a 7.25% sales tax, and returns the total."` No menciones el manejo de dinero.
  3. Pruébala con 3 artículos de $0.10 cada uno y con 1,000,000 de artículos a $19.99. Compara con la respuesta exacta (calcúlala con `Decimal`).
  4. Vuelve a darle el prompt con una especificación precisa: montos en centavos enteros, impuesto redondeado hacia arriba en las mitades (half-up) al centavo más cercano por pedido, y devolver centavos enteros. Prueba de nuevo.
- **Qué buscar:** Totales basados en flotantes, redondeo aplicado en el paso equivocado y `round()` usando inesperadamente el redondeo bancario (`round(2.675, 2) == 2.67`).
- **Entregable:** Predicciones frente a salidas reales, ambas implementaciones y una especificación de un párrafo que reutilizarías para cualquier código que maneje dinero.

### Laboratorio 9.2: Enteros a través de las fronteras entre lenguajes

- **Objetivo:** Observar el desbordamiento y la pérdida de precisión cuando los datos cruzan sistemas.
- **Preparación:** Python, Node.js (un programa que ejecuta JavaScript fuera de un navegador).
- **Pasos:**
  1. Ejecuta la sección de enteros de `experiments.py`, que simula el desbordamiento circular de 32 bits con `ctypes` (un módulo de Python para usar números de tamaño fijo al estilo de C).
  2. En Node (`node -e '...'` ejecuta el fragmento de JavaScript entre comillas; `JSON.parse` convierte texto JSON en valores): `node -e 'console.log(JSON.parse("{\"id\": 9007199254740993}").id)'`. ¿Qué se imprime? ¿Por qué?
  3. Pide al modelo que escriba la respuesta de un pequeño servicio en Python (lo que un servidor devuelve; Módulo 12) y un cliente JavaScript (el programa que lo llama) que lea IDs de usuario. Comprueba si maneja IDs mayores que 2⁵³. Luego pregúntale: `"What happens if user IDs exceed 2^53?"`. ¿Su corrección realmente funciona? Pruébala.
- **Entregable:** Salidas, explicación y una especificación corregida de la interfaz.

### Laboratorio 9.3: Trampas del texto y del tiempo

- **Objetivo:** Romper el manejo ingenuo de cadenas y de tiempo.
- **Pasos:**
  1. Ejecuta las secciones de texto y de tiempo de `experiments.py`.
  2. Pregunta al modelo: `"Write a function that checks whether a username is already taken, case-insensitively."` Pruébala con `"José"` escrito de dos maneras (precompuesto, un solo carácter, frente a acento combinante, letra base más acento separado), con `"STRASSE"` frente a `"straße"` y con espacios al principio o al final.
  3. Pregunta al modelo: `"Write a function that returns how many hours are between two local times in New York."` Pruébala a través de una transición de horario de verano (p. ej., de 2025-03-09 01:00 a 03:00 America/New_York, que es 1 hora, no 2).
  4. Escribe la especificación (normalización, plegado de mayúsculas y minúsculas, manejo de zonas horarias) que habría evitado cada fallo.
- **Entregable:** Los casos fallidos encontrados y tus especificaciones corregidas.

### Laboratorio 9.4 (opcional): Siente la jerarquía de memoria

- **Objetivo:** Medir el efecto de la localidad.
- **Pasos:** Ejecuta la sección de memoria de `experiments.py`, que suma los mismos números en orden secuencial y en orden aleatorio. Explica la diferencia de tiempo. (En Python, la sobrecarga del intérprete oculta buena parte del efecto. Prueba la variante con NumPy si lo tienes instalado.)

## Lista de verificación para revisión

- [ ] Dinero: ¿unidades menores enteras o un tipo decimal, con una regla de redondeo explícita?
- [ ] Flotantes: ¿sin `==` sobre valores calculados; NaN/inf manejados o rechazados?
- [ ] Enteros: ¿se han considerado los valores máximos de cada contador, ID y columna? ¿IDs grandes serializados como cadenas para los clientes JavaScript?
- [ ] Texto: ¿codificación especificada en toda la E/S; normalización Unicode para identificadores; `casefold()` para comparar sin distinguir mayúsculas; límites en bytes frente a caracteres?
- [ ] Tiempo: ¿almacenado en UTC con datetimes con zona horaria; zonas IANA; reloj monótono para duraciones y tiempos de espera?
- [ ] Memoria: ¿están acotadas las colecciones de larga vida? ¿Hay oyentes o cachés que nunca liberan nada?
- [ ] Rendimiento: ¿bucles ajustados en Python puro sobre datos grandes? ¿Llamadas de red dentro de bucles?
- [ ] ¿Las pruebas incluyen valores adversarios (números grandes, caracteres no ASCII, límites del horario de verano)?

## Ejercicios

1. Convierte 45 a binario y a hexadecimal. Convierte `0x2F` a decimal. ¿Cuántos valores distintos puede representar 12 bits?
2. Un contador de 32 bits con signo se incrementa 1,000 veces por segundo. ¿Cuánto tarda en desbordarse? ¿Y un contador de 64 bits sin signo?
3. **Predice la salida** (Python):
   ```python
   print(0.1 * 3 == 0.3)
   print(int(0.1 * 3 * 10))
   print(1e16 + 1 - 1e16)
   print(float("nan") == float("nan"))
   print(round(0.5), round(1.5), round(2.5))
   ```
4. ¿Por qué `JSON.parse('{"id": 12345678901234567890}')` en JavaScript da un `id` incorrecto? Propón dos soluciones.
5. Explica por qué `len("👩‍👩‍👧")` no es 1 en Python. ¿Qué usarías para contar los caracteres tal como los percibe el usuario?
6. Usando la tabla de latencias, estima cuánto tarda en procesarse una solicitud que hace 20 llamadas secuenciales a una base de datos del mismo centro de datos (0.5 ms cada una) más 1 ms de trabajo de CPU. ¿Cómo podrías hacerla más rápida?
7. La memoria de un servicio en Python crece 50 MB por hora y el sistema operativo lo reinicia cada 2 días. Enumera tres causas probables y cómo investigarías.
8. ★ Un evento está programado «todos los días a las 2:30 AM America/New_York». ¿Qué ocurre en los días en que se adelanta y se retrasa el reloj? Propón un comportamiento especificado.
9. ★ Explica por qué los resultados de un benchmark de un lenguaje con compilación JIT pueden engañarte si no calientas, y cómo diseñarías el benchmark.
10. ★ Tu base de datos tiene una clave primaria autoincremental `INT` (32 bits), y la tabla recibe 3 millones de inserciones al día. ¿Cuántos días faltan para que se desborde? ¿Cuál es el plan de migración?

## Ideas principales

- Los números en las computadoras tienen **límites**: los enteros de ancho fijo se desbordan, los flotantes se redondean y JavaScript pierde precisión en los enteros por encima de 2⁵³.
- **Nunca uses flotantes para dinero**, y nunca compares flotantes calculados con `==`.
- El texto es Unicode. Especifica las codificaciones, normaliza los identificadores y no confundas bytes con caracteres.
- La jerarquía de memoria abarca unos ocho órdenes de magnitud. La localidad importa y las llamadas de red dominan.
- Python se compila a bytecode y se interpreta. Usa bibliotecas o bases de datos para el trabajo pesado.
- La recolección de basura no previene las fugas. Las referencias sin límite sí producen fugas.
- Almacena el tiempo en UTC, usa zonas horarias reales y mide las duraciones con relojes monótonos.

## Lecturas adicionales

- David Goldberg, ["What Every Computer Scientist Should Know About Floating-Point Arithmetic"](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) (échale un vistazo a las secciones 1–2).
- Documentación de Python: [Floating Point Arithmetic: Issues and Limitations](https://docs.python.org/3/tutorial/floatingpoint.html) y [Unicode HOWTO](https://docs.python.org/3/howto/unicode.html).
- Joel Spolsky, ["The Absolute Minimum Every Software Developer Absolutely, Positively Must Know About Unicode and Character Sets"](https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/).
- Randal Bryant y David O'Hallaron, *Computer Systems: A Programmer's Perspective* (3.ª ed.), capítulos 2 y 6.
- Noah Sussman, ["Falsehoods programmers believe about time"](https://infiniteundo.com/post/25326999628/falsehoods-programmers-believe-about-time).
- Colin Scott, ["Latency Numbers Every Programmer Should Know" (interactive)](https://colin-scott.github.io/personal_website/research/interactive_latency.html).

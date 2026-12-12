# Módulo 07: Estructuras de datos fundamentales

> **Diapositivas:** [presentación de la clase](../../slides/07-core-data-structures/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** CS2 / Estructuras de Datos. Conservamos las operaciones, los costos, los invariantes y el criterio de selección. Descartamos implementar a mano cada estructura.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 06 Modelos de costo y complejidad

## Por qué importa

La mayor parte del software son datos que se mueven a través de estructuras de datos (formas organizadas de almacenar datos en memoria para que ciertas operaciones sean rápidas). Elige la correcta y el código será corto, rápido y obviamente correcto. Elige la incorrecta y tendrás bucles cuadráticos ocultos, crecimiento ilimitado de memoria o errores sutiles de orden, y ningún código ingenioso lo arregla.

Los asistentes de IA son razonablemente buenos para implementar una estructura de datos una vez que la has nombrado. Son mucho peores para elegir una, porque la elección correcta depende de hechos que están en tu cabeza y no en el prompt: cuánto crecen los datos, qué operaciones ocurren con más frecuencia, si importa el orden, si se permiten duplicados, si los datos deben sobrevivir a un reinicio (la memoria se borra cuando un programa se detiene). Elegir es trabajo de la ingeniera o del ingeniero. Este módulo te enseña a elegir y a notar cuándo la IA eligió mal.

Nadie te pedirá programar de memoria un árbol rojinegro. Lo que sí te preguntarán, en revisiones de diseño y en entrevistas, es: «¿Por qué un mapa hash aquí? ¿Qué pasa cuando crece? ¿Cuál es el peor caso?». Necesitas respuestas claras.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado puede:

- **Enunciar** las operaciones y los costos de arreglos, listas enlazadas, pilas, colas, deques, mapas/sets hash, árboles binarios de búsqueda (balanceados), heaps, tries y grafos (cada uno se define más abajo).
- **Explicar** cómo funciona una tabla hash, por qué es O(1) en promedio y cómo se degrada.
- **Explicar** por qué los árboles balanceados garantizan O(log n) y qué operaciones ordenadas admiten que los mapas hash no.
- **Elegir** una estructura de datos a partir de la descripción de la carga de trabajo y justificar la elección en términos de frecuencias y costos de las operaciones.
- **Representar** grafos como listas o matrices de adyacencia y elegir entre ambas.
- **Detectar** elecciones incorrectas de estructuras de datos y errores de mutación y aliasing (cambiar datos que dos nombres comparten) en código generado por IA.
- **Asociar** cada estructura abstracta con su implementación concreta en Python (y JavaScript).

## Conceptos clave

### 1. Tipos abstractos de datos frente a implementaciones

Un **tipo abstracto de datos (TAD)** es un contrato: qué operaciones existen y qué significan. Una **estructura de datos** es una forma concreta de implementarlo, con costos específicos. (Los costos de las operaciones se escriben en big-O, del Módulo 06; n es el número de elementos almacenados.)

| TAD | Operaciones | Implementaciones típicas |
|---|---|---|
| Lista / secuencia | get(i), set(i), append, insert, remove | arreglo dinámico, lista enlazada |
| Pila | push (agregar), pop (quitar), peek (mirar sin quitar) (LIFO: el último en entrar es el primero en salir) | arreglo dinámico |
| Cola | enqueue (agregar al final), dequeue (quitar del frente) (FIFO: el primero en entrar es el primero en salir) | búfer circular, deque, lista enlazada |
| Mapa (diccionario) | put(k, v), get(k), delete(k) (k es una clave, v el valor guardado bajo ella) | tabla hash, BST balanceado |
| Set (conjunto) | add, contains, remove | tabla hash, BST balanceado |
| Cola de prioridad (siempre atiende el elemento más urgente) | insert, peek-min, pop-min | heap binario |
| Grafo (cosas y las conexiones entre ellas) | vértices, aristas, vecinos | lista de adyacencia, matriz de adyacencia |

Las especificaciones deben escribirse en términos del TAD («necesitamos un mapa de ID de usuario a sesión»). La implementación es una decisión con compromisos (trade-offs).

### 2. Arreglos (arreglos dinámicos)

Un **arreglo** es una fila numerada de elementos. Los elementos se guardan **de forma contigua** (uno al lado del otro) en memoria. La dirección del elemento i (su ubicación en memoria) es `base + i × size`, y por eso indexar es O(1).

| Operación | Costo |
|---|---|
| get/set por índice | O(1) |
| append al final | O(1) amortizado (Módulo 06) |
| insertar/eliminar al inicio o en medio | O(n) (desplazar elementos) |
| buscar sin ordenar | O(n) |
| buscar en ordenado (búsqueda binaria) | O(log n) |

El `list` de Python y el `Array` de JavaScript son arreglos dinámicos. La contigüidad hace que los arreglos sean muy **amigables con la caché** (Módulo 09), por lo que en la práctica suelen ser más rápidos de lo que sugiere su big-O en comparación con las estructuras basadas en punteros.

### 3. Listas enlazadas

Cada nodo contiene un valor y un puntero (una referencia a dónde vive otro elemento en memoria) al siguiente nodo (y, en una lista doblemente enlazada, al anterior).

| Operación | Costo |
|---|---|
| insertar/eliminar en un nodo conocido | O(1) |
| obtener por índice | O(n) |
| buscar | O(n) |

Las listas enlazadas rara vez son la elección correcta en el código de aplicaciones: los arreglos las superan en la práctica gracias a la caché. Importan como **bloques de construcción** (dentro de cachés LRU, deques y kernels de sistemas operativos (el núcleo de un sistema operativo)) y como clásico de las entrevistas. Aprende a razonar sobre ellas; no las uses por defecto.

### 4. Pilas, colas y deques

- **Pila (LIFO):** un montón donde agregas y quitas por arriba, como los platos. Se usa para el historial de deshacer, las llamadas a funciones (la pila de llamadas: el registro de qué funciones se están ejecutando), el emparejamiento de paréntesis, la búsqueda en profundidad (explorar lo más hondo posible antes de retroceder; Módulo 08). Una `list` de Python con `append`/`pop` funciona.
- **Cola (FIFO):** una fila donde te unes al final y sales por el frente. Se usa para procesar tareas, la búsqueda en anchura (explorar nivel por nivel; Módulo 08) y almacenar solicitudes en búfer. Usa `collections.deque` (`append`/`popleft`, ambos O(1)). **Nunca** uses `list.pop(0)`, que es O(n).
- **Deque** («deck», cola de doble extremo): agrega y quita por ambos extremos en O(1). Se usa en ventanas deslizantes (mirar los k elementos más recientes) y en planificadores de robo de trabajo (cómo los hilos de trabajo ociosos toman tareas).
- **Colas acotadas** (`deque(maxlen=k)`, o `queue.Queue(maxsize=k)` para hilos, es decir, partes de un programa que se ejecutan al mismo tiempo; Módulo 11) son una herramienta clave de fiabilidad: una cola sin límite en producción (funcionando en vivo para usuarios reales) es una fuga de memoria (memoria que sigue creciendo y nunca se libera) esperando un pico de tráfico (Módulo 19).

### 5. Tablas hash (mapas y sets)

El caballo de batalla de la programación práctica. El `dict`/`set` de Python, el `Map`/`Set`/los objetos de JavaScript, el `HashMap` de Java. Una **tabla hash** guarda valores bajo claves y los encuentra sin buscar, calculando dónde le corresponde a cada clave.

**Cómo funciona:**

1. Mantén un arreglo de **cubetas** (buckets, espacios) de tamaño m. (Una clave es el nombre con el que se busca, como una palabra en un diccionario; el valor es lo que se guarda.)
2. Para guardar la clave k, calcula `h = hash(k)` (una función determinista que convierte una clave en un entero grande) y luego un índice de espacio `h mod m` (el resto de dividir entre m, que siempre está entre 0 y m−1).
3. Dos claves pueden caer en el mismo espacio: una **colisión**. Se maneja con encadenamiento (una lista pequeña por cubeta) o con direccionamiento abierto (sondear los espacios siguientes). Python usa direccionamiento abierto.
4. Mantén acotado el **factor de carga** α = n/m (elementos por espacio), digamos α ≤ ⅔. Cuando la tabla se llena, se reserva un arreglo más grande (normalmente el doble) y se hace **rehash** (se recalcula el espacio de cada elemento). Igual que `list.append`, esto es O(1) amortizado.

**Por qué O(1) en promedio:** si la función hash reparte las claves de manera uniforme, el número esperado de claves en cualquier espacio es α, una constante. Por lo tanto, el costo esperado de una búsqueda es O(1 + α) = O(1).

**Por qué O(n) en el peor caso:** si muchas claves colisionan (una mala función hash, o un atacante que elige las claves deliberadamente), un solo espacio las contiene a todas y las búsquedas se vuelven recorridos lineales. Esta es la base de los **ataques de denegación de servicio por inundación de hash** (sobrecargar deliberadamente un servicio para que los usuarios reales no puedan usarlo), y por eso Python aleatoriza el hash de las cadenas en cada proceso (`PYTHONHASHSEED`, una variable de entorno, es decir, un ajuste con nombre que se pasa a los programas; Módulo 04).

**Verificación de probabilidad (problema del cumpleaños):** con m espacios y n claves, las colisiones se vuelven probables cuando n ≈ √m. Con m = 365, se espera una colisión con unas 23 claves. Las colisiones son normales; las tablas hash están diseñadas en torno a ellas.

**Reglas que imponen las tablas hash:**

- Las claves deben ser **hasheables** (capaces de producir un hash estable) y su hash **no debe cambiar** mientras estén en la tabla. En Python, los tipos mutables (que se pueden cambiar en el sitio) `list` y `dict` no pueden ser claves. Usa una `tuple` (una lista fija) o un `frozenset` (un set fijo).
- Si dos claves son iguales, sus hashes deben ser iguales. Las clases personalizadas (tipos definidos por el programador; Módulo 14) que definen `__eq__` (qué significa «igual») también deben definir un `__hash__` consistente (qué número las representa).
- **No hay orden por clave.** Los dicts de Python conservan el orden de *inserción* (desde la versión 3.7), pero no puedes pedir de forma eficiente «todas las claves entre 100 y 200».

### 6. Árboles y árboles binarios de búsqueda balanceados

Un **árbol** es una estructura de nodos en la que cada nodo apunta a nodos hijos (como un árbol genealógico o una jerarquía de carpetas); el nodo superior es la raíz. En un árbol **binario**, cada nodo tiene como máximo dos hijos. Un **árbol binario de búsqueda (BST)** mantiene el invariante (una regla que siempre se cumple): para cada nodo, todo lo que está en el subárbol izquierdo (la parte que cuelga de su hijo izquierdo) es menor y todo lo que está en el subárbol derecho es mayor. La búsqueda recorre un solo camino, por lo que cuesta O(altura) (altura = el número de niveles).

- Si el árbol está **balanceado**, la altura ≈ log₂ n, así que buscar, insertar y eliminar son O(log n).
- Si insertas claves en orden en un BST ingenuo, este degenera en una lista enlazada de altura n, y las operaciones pasan a ser O(n).
- Los árboles **autobalanceados** (rojinegros, AVL, árboles B; nombrados por sus inventores o por sus trucos) se rebalancean al insertar y eliminar para garantizar O(log n). No necesitas conocer los detalles de las rotaciones. Necesitas conocer la garantía.

**Lo que las estructuras ordenadas ofrecen y los mapas hash no:**

- Iteración en orden (visitar las claves de menor a mayor)
- Consultas por rango: todas las claves entre a y b, en O(log n + k) para k resultados
- Piso/techo: la mayor clave ≤ x
- Mín/máx en O(log n)

Los **árboles B** son árboles balanceados con muchas claves por nodo, diseñados para que cada nodo quepa en una página de disco (el bloque de datos que un disco lee de una vez). Casi todo índice (una estructura de búsqueda que acelera las consultas) de una base de datos relacional (que guarda los datos en tablas vinculadas) es un árbol B (o B+) (Módulo 15). Cuando alguien dice «agrega un índice», quiere decir «construye un árbol B sobre esa columna».

Python no tiene un BST balanceado integrado. Las opciones son: mantener una lista ordenada y usar `bisect` (búsqueda O(log n), inserción O(n), lo cual está bien para datos con muchas lecturas), o usar la biblioteca `sortedcontainers` (un paquete que se instala con `uv add` o `pip install`; Módulo 04). Java tiene `TreeMap`; C++ tiene `std::map`. (`bisect` es el módulo de Python para la búsqueda binaria en una lista ordenada.)

### 7. Heaps y colas de prioridad

Un **heap binario** es un árbol binario completo (todos los niveles llenos, salvo quizás el último) guardado en un arreglo donde cada padre ≤ sus hijos (un min-heap). El «índice 0» es la primera posición del arreglo. El mínimo siempre está en el índice 0.

| Operación | Costo |
|---|---|
| peek-min | O(1) |
| push | O(log n) |
| pop-min | O(log n) |
| construir a partir de n elementos (`heapify`) | O(n) |
| buscar un elemento arbitrario | O(n) |

Usos: planificadores (ejecutar la siguiente tarea según su fecha límite), el camino más corto de Dijkstra (encontrar la ruta más barata en un grafo; Módulo 08), mezclar k flujos ordenados y **top-k** (mantén un heap de tamaño k: O(n log k) en lugar de ordenarlo todo en O(n log n)).

Python: `heapq` (un min-heap sobre una lista: el elemento más pequeño primero). Para un max-heap, inserta prioridades negadas o tuplas `(−priority, item)` (grupos fijos de valores).

### 8. Tries (árboles de prefijos)

Un árbol donde cada arista es un carácter y cada camino desde la raíz deletrea un prefijo (el comienzo de una palabra, como «aut» en «autumn»). Buscar una palabra de longitud L es O(L), sin importar cuántas palabras haya almacenadas. Usos: autocompletado, corrector ortográfico, tablas de enrutamiento IP (cómo los enrutadores de red eligen el siguiente salto para una dirección; Módulo 12). En la práctica, una lista ordenada con `bisect`, o una consulta de base de datos `LIKE 'abc%'` (SQL para «empieza con abc») sobre un índice, suele bastar.

### 9. Grafos

Un **grafo** es un conjunto de **vértices** (nodos, las cosas) conectados por **aristas** (los enlaces), posiblemente dirigidas (de un solo sentido) y posiblemente ponderadas (cada arista tiene un costo). Las redes de carreteras, las redes sociales, los grafos de dependencias (paquetes, pasos de compilación), las máquinas de estados (sistemas que se mueven entre un conjunto fijo de estados) y los grafos de llamadas entre microservicios (qué servicios pequeños llaman a cuáles) son todos grafos.

| Representación | Espacio | Comprobar arista (u, v) | Recorrer vecinos de u | Mejor para |
|---|---|---|---|---|
| Lista de adyacencia (`dict[node, list[node]]`: cada nodo se asocia con su lista de vecinos) | O(V + E) | O(grado u) | O(grado u) | **Grafos dispersos (la mayoría de los reales)** |
| Matriz de adyacencia (cuadrícula de V × V) | O(V²) | O(1) | O(V) | Grafos densos, V pequeño |

Una red social con 10⁸ usuarios y unos 200 amigos cada uno tiene E ≈ 10¹⁰. Una matriz de adyacencia necesitaría 10¹⁶ celdas, lo cual es imposible. Usa listas de adyacencia. (V es el número de vértices, E el número de aristas, grado u el número de vecinos de u; un grafo **disperso** tiene pocas aristas en relación con V², uno **denso** tiene muchas.) Los algoritmos sobre grafos (BFS, DFS, caminos más cortos, orden topológico) están en el Módulo 08.

### 10. Cómo elegir: una guía de decisión

Parte de las **operaciones y sus frecuencias**, y luego elige:

| Necesitas… | Usa |
|---|---|
| Búsqueda por clave, sin orden | mapa hash |
| Prueba de pertenencia / eliminar duplicados | set hash |
| Búsqueda por clave **y** consultas por rango o recorrido ordenado | BST balanceado / contenedor ordenado / índice de base de datos |
| Procesar en orden de llegada | cola (deque) |
| Lo más reciente primero, deshacer | pila |
| Tomar repetidamente el menor/mayor/más urgente | heap |
| Top-k de un flujo grande | heap de tamaño k |
| Búsqueda por prefijo | trie o lista ordenada + bisect |
| Relaciones entre entidades | grafo (lista de adyacencia) |
| Contar ocurrencias | mapa hash de conteos (`collections.Counter`, un dict especializado en contar) |
| Historial reciente de tamaño fijo | deque acotado / búfer circular (un arreglo fijo que da la vuelta) |
| Usado recientemente con expulsión (caché LRU: guarda resultados recientes y descarta el menos usado recientemente) | mapa hash + lista doblemente enlazada (`functools.lru_cache`, `OrderedDict`) |

Ejemplo resuelto. *«Registrar los últimos 1,000 eventos por usuario y permitir que el personal de soporte consulte al instante los eventos de cualquier usuario».* Operaciones: agregar un evento (frecuente), buscar por usuario (frecuente), expulsar el más antiguo cuando se pasen de 1,000. Elección: `dict[user_id, deque(maxlen=1000)]`. Eso es O(1) para cada operación, con la memoria acotada a 1,000 × el número de usuarios. Pregunta también: ¿debe sobrevivir a los reinicios? Si es así, pertenece a una base de datos o a un servidor de caché (un programa aparte que mantiene los datos de uso frecuente en memoria rápida), no a la memoria del proceso (la memoria que pertenece a un único programa en ejecución).

### 11. Mutabilidad y aliasing

Muchos errores de estructuras de datos no tienen nada que ver con el costo. Tienen que ver con **compartir**. Una **referencia** es un nombre que apunta a datos en memoria; dos nombres pueden apuntar a los mismos datos.

```python
grid = [[0] * 3] * 3       # three references to the SAME inner list
grid[0][0] = 1
print(grid)                # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]

def add_item(item, bucket=[]):   # default evaluated once, shared across calls
    bucket.append(item)
    return bucket
```

- La asignación (`b = a`) copia una *referencia*, no los datos.
- `copy.copy` es superficial; `copy.deepcopy` copia las estructuras anidadas.
- Mutar (cambiar) una colección mientras la recorres (iteras) es comportamiento indefinido o un error (`RuntimeError: dictionary changed size during iteration`). Las copias «superficiales» duplican solo el contenedor exterior; las listas internas siguen compartidas.
- Devolver una lista interna desde una clase permite que quien la llama mute tu estado interno (los datos que un objeto guarda dentro de sí; Módulo 14).

## Lo que omitimos (y por qué)

- **Implementar a mano rotaciones rojinegras/AVL, skip lists y splay trees.** Necesitas las garantías y saber cuándo usarlas. Las bibliotecas ofrecen implementaciones bien probadas.
- **Ejercicios de manipulación de punteros** (invertir listas enlazadas en el sitio, etcétera). Útiles para entrevistas y para programar en C, rara vez necesarios en la práctica. Quienes se preparen para entrevistas deberían practicar unos cuantos.
- **Estructuras exóticas** (heaps de Fibonacci, árboles de van Emde Boas, árboles de segmentos). Es territorio de especialistas. Mencionamos las estructuras probabilísticas (respuestas aproximadas en muy poca memoria: filtros de Bloom, HyperLogLog) en el Módulo 23, donde importan para los sistemas.
- **Demostraciones de cotas amortizadas (costo promedio sobre una secuencia de operaciones) mediante funciones potencial.** El argumento de la duplicación es suficiente.

## Cómo se equivoca la IA en esto

| Fallo | Cómo se ve | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Lista donde va un set/dict** | `if x not in seen_list` en un bucle | Busca `in` sobre listas; pregunta «¿cuáles son las operaciones críticas?» |
| **`list.pop(0)` como cola** | BFS o bucles de tareas que usan `pop(0)` | Exige `deque` para FIFO |
| **Ordenar para obtener el máximo o el top-k** | `sorted(items)[-1]`, u ordenar 10⁷ elementos para obtener 10 | Usa `max` o `heapq.nlargest(k, …)` |
| **Estructuras en memoria sin límite** | Caché global en un dict que crece para siempre | Pregunta «¿qué lo acota?»; usa LRU o TTL (las entradas expiran tras un tiempo de vida), o una caché externa |
| **Argumentos predeterminados mutables / aliasing** | `def f(x, acc=[])`, `[[0]*n]*m` | Reglas de lint (comprobaciones automáticas de código; p. ej., ruff `B006`); prueba llamadas en secuencia |
| **Claves no hasheables o mutables** | Usar listas como claves de dict; mutar un objeto después de insertarlo en un set | Usa tuplas o dataclasses congeladas (tipos de registro inmutables) |
| **`__eq__` personalizado sin `__hash__`** | Objetos «iguales» que caen en espacios distintos de un set | Revisa las clases de datos; usa `@dataclass(frozen=True)` (un decorador que crea un tipo de registro de solo lectura) |
| **Suponer que el orden del dict significa ordenado** | Depender del orden de inserción como si fuera el orden de las claves | Haz explícito el orden en la especificación y en las pruebas |
| **Matriz de adyacencia para grafos dispersos** | Explosión de memoria O(V²) | Pide estimaciones de V y E |
| **Sobreingeniería** | Un trie o BST hecho a mano cuando basta con `dict` o `bisect` | Prefiere la biblioteca estándar; exige una justificación |

## Laboratorios (LLM de código abierto)

### Laboratorio 7.1: Elige la estructura y luego revisa a la IA

- **Objetivo:** Practicar el criterio de selección y compararlo con el del modelo.
- **Preparación:** Cualquier modelo mediante chat.
- **Pasos:**
  1. Para cada escenario de abajo, **escribe primero tu propia elección y justificación** (operaciones, frecuencias, costo).
     - (a) Un corrector ortográfico que comprueba si cada palabra de un documento está en un diccionario de 200,000 palabras.
     - (b) Un sistema de triaje de urgencias que siempre atiende al paciente más urgente.
     - (c) Una tabla de posiciones que muestra los 10 mejores de 5 millones de jugadores, actualizada continuamente.
     - (d) Los botones de atrás/adelante de un navegador (las páginas que visitaste).
     - (e) Un calendario que responde «¿qué eventos hay entre las 2 pm y las 5 pm del martes?».
     - (f) Un limitador de tasa (bloquea a los usuarios que hacen demasiadas solicitudes) que cuenta las solicitudes de cada usuario en los últimos 60 segundos.
     - (g) Los requisitos previos de los cursos, para determinar un orden válido de cursado.
  2. Haz al modelo la misma pregunta para cada uno, *sin* pistas sobre los tamaños esperados. Luego vuelve a preguntar *con* los tamaños y las frecuencias de las operaciones.
  3. Compara. ¿Dónde cambió la respuesta del modelo al agregar los tamaños?
- **Qué buscar:** Los modelos recurren por defecto a «usa un diccionario» o «usa una lista». Sin tamaños, a menudo pasan por alto los heaps en (c) y las estructuras ordenadas en (e).
- **Entregable:** Tabla: tu elección, la elección del modelo (sin contexto), la elección del modelo (con contexto) y el veredicto final.

### Laboratorio 7.2: Detecta la elección equivocada

- **Objetivo:** Detectar y corregir el mal uso de estructuras de datos en código generado por IA, verificado con pruebas y mediciones.
- **Preparación:** Un modelo pequeño (3B–7B: miles de millones de parámetros, lo bastante pequeño para ejecutarse en local) con Aider (un asistente de programación con IA para la terminal) en un repositorio git nuevo (Módulo 04).
- **Pasos:**
  1. Prompt: `"Write a Python module with a class TaskScheduler supporting add_task(name, priority), next_task() which returns and removes the highest-priority task (ties broken by insertion order), and peek(). Include pytest tests."`
  2. Revisa el diff (`git diff HEAD~1`, los cambios desde el commit anterior). ¿Qué estructura usó? ¿Cuáles son los costos de cada método?
  3. Escribe tú pruebas adicionales para: empates, planificador vacío, 100,000 tareas y altas y bajas intercaladas. ¿Pasan?
  4. Mide el tiempo de `next_task()` con 100,000 tareas. Si la implementación ordena en cada llamada o recorre una lista, pide a Aider que cambie a `heapq` con un contador de inserción para desempatar. Vuelve a ejecutar todas las pruebas.
- **Qué buscar:** Ordenamientos dentro de `next_task`, recorridos con `max()`, errores de desempate (comparar nombres de tareas cuando las prioridades empatan) y `heapq` con cargas útiles no ordenables (elementos que Python no puede comparar) que provocan `TypeError`.
- **Entregable:** Tabla de costos original frente a final, tus pruebas adicionales y los resultados de tiempo.

### Laboratorio 7.3: Cacería de aliasing

- **Objetivo:** Desarrollar la intuición sobre referencias y mutación.
- **Pasos:**
  1. Pide al modelo que `"write 5 short Python snippets that each contain a subtle bug caused by aliasing or mutation, without comments revealing the bug"`.
  2. Intercámbialos con un compañero o compañera. Predice la salida de cada fragmento y luego ejecútalo.
  3. Para cada error, escribe una prueba que lo habría detectado.
- **Entregable:** Predicciones, salidas reales y pruebas.

## Lista de verificación para revisión

- [ ] ¿Cuáles son las operaciones dominantes y es eficiente esta estructura para *esas*?
- [ ] ¿Hay alguna búsqueda lineal donde bastaría una búsqueda hash?
- [ ] ¿FIFO está implementado con `deque` (y no con `pop(0)`)?
- [ ] ¿Se requiere orden? Si es así, ¿es explícito (estructura ordenada, ordenamiento explícito) en lugar de accidental?
- [ ] ¿Toda colección en memoria está acotada? ¿Qué pasa con 10× y 100× los datos?
- [ ] ¿Las claves son inmutables y su hash es consistente con la igualdad?
- [ ] ¿Hay argumentos predeterminados mutables, listas internas compartidas o estado interno filtrado a quien llama?
- [ ] ¿Está justificada una estructura escrita a mano frente a la biblioteca estándar?
- [ ] ¿Estos datos deberían vivir en una base de datos o en una caché en lugar de en la memoria del proceso?

## Ejercicios

1. Da el costo de cada operación para una `list`, un `dict`, un `set`, un `deque` y una lista basada en `heapq` de Python: insertar, eliminar, buscar por clave/valor, obtener el mínimo, recorrer en orden.
2. Una tabla hash tiene 1,024 espacios y 700 claves. ¿Cuál es el factor de carga? En promedio, ¿cuántas claves comparten un espacio? ¿Aproximadamente cuántas claves se necesitaron para que la primera colisión fuera probable?
3. Explica cómo un atacante podría hacer lenta la tabla hash de un servidor web y qué defensas existen.
4. Inserta 1, 2, 3, 4, 5 en un BST ingenuo (sin balanceo). Dibuja el resultado. ¿Cuál es el costo de buscar el 5? ¿Cómo lo soluciona un árbol balanceado?
5. **Predice la salida:**
   ```python
   a = [1, 2, 3]
   b = a
   c = a[:]
   b.append(4)
   c.append(5)
   print(a, b, c)
   ```
6. Necesitas los 100 valores más grandes de un flujo de 10⁹ números que no cabe en memoria. Describe un enfoque y su costo en tiempo y espacio.
7. Elige entre una lista de adyacencia y una matriz: (a) 50 ciudades, con los precios de vuelo entre cada par; (b) un grafo de dependencias de 30,000 paquetes con un promedio de 8 dependencias cada uno.
8. ★ Diseña las estructuras de datos para una caché LRU con `get` y `put` en O(1). Explica por qué no bastan solo un mapa hash ni solo una lista.
9. ★ La clase generada por IA de un colega guarda las sesiones de usuario en un `dict` a nivel de módulo (una variable definida al inicio de un archivo) en un servidor web que ejecuta 8 procesos de trabajo (copias independientes del programa servidor; Módulo 10). Enumera al menos tres problemas.
10. ★ Escribe los casos de prueba (entradas y salidas esperadas) que exigirías para una cola de prioridad con desempate estable.

## Ideas clave

- Elige las estructuras de datos a partir de **operaciones × frecuencias × tamaños**. Esa información pertenece a tu especificación.
- Los mapas y sets hash son O(1) en promedio y O(n) en el peor caso. No dan orden por clave, y las claves deben ser inmutables.
- Los árboles balanceados dan O(log n) más orden y consultas por rango. Los índices de las bases de datos son árboles B.
- Los heaps sirven para «tomar repetidamente lo mejor» y para top-k. Los deques sirven para las colas.
- Los grafos están en todas partes. Usa listas de adyacencia por defecto.
- Muchos «errores de estructuras de datos» son en realidad errores de **aliasing y mutación**.
- Prefiere la biblioteca estándar y haz que la IA justifique cualquier cosa personalizada.

## Lecturas adicionales

- Documentación de Python: [tutorial de estructuras de datos](https://docs.python.org/3/tutorial/datastructures.html), [`collections`](https://docs.python.org/3/library/collections.html), [`heapq`](https://docs.python.org/3/library/heapq.html), [`bisect`](https://docs.python.org/3/library/bisect.html).
- Steven Skiena, *The Algorithm Design Manual* (3.ª ed.), capítulos 3–4 y el catálogo «Hitchhiker's Guide».
- Robert Sedgewick y Kevin Wayne, *Algorithms* (4.ª ed.), capítulo 3 (búsqueda, BST, tablas hash).
- Brandon Rhodes, «The Dictionary Even Mightier» (charla de PyCon): cómo funcionan los dicts de Python.
- Crosby y Wallach, «Denial of Service via Algorithmic Complexity Attacks» (USENIX Security 2003).

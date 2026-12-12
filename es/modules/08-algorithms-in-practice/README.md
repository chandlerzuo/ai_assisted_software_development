# Módulo 08: Algoritmos en la práctica

> **Diapositivas:** [presentación de la clase](../../slides/08-algorithms-in-practice/index.html), con visualizaciones animadas y demostraciones
> **Sustituye / condensa:** Algoritmos (CS3) y las partes de inducción e invariantes de Matemáticas Discretas. Conservamos el reconocimiento de patrones, el razonamiento sobre la corrección y los algoritmos clásicos que los ingenieros encuentran en la práctica y en las entrevistas. Dejamos fuera las derivaciones cargadas de demostraciones y los acertijos de concurso.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 05 Fundamentos de pruebas, 06 Modelos de costo y complejidad, 07 Estructuras de datos fundamentales

## Por qué importa

Las herramientas de IA han «leído» miles de veces todos los algoritmos de los libros de texto, así que son muy buenas para recitar la búsqueda binaria o Dijkstra. Son mucho menos fiables en tres cosas que los ingenieros hacen a diario:

1. **Reconocer qué problema conocido es en realidad un requisito real y desordenado.** «Encontrar la ruta de entrega más rápida evitando las carreteras de peaje» es un problema de camino más corto. «Averiguar un orden de compilación» es una ordenación topológica. Una vez que nombras el problema, la IA puede resolverlo bien. Mientras no lo hagas, puede inventar algo lento o incorrecto.
2. **Acertar con los casos límite.** Errores por uno (off-by-one), entradas vacías, duplicados, ciclos, empates. El código de libro de texto con una pequeña «adaptación» es donde viven los errores.
3. **Saber que es correcto.** Una explicación fluida no es una demostración. Necesitas formas de convencerte: invariantes, comprobaciones exhaustivas con entradas pequeñas y pruebas basadas en propiedades.

Este módulo trata de nombrar problemas, razonar sobre la corrección y probar algoritmos para que puedas confiar en ellos.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado puede:

- **Reconocer** patrones algorítmicos comunes en requisitos reales: búsqueda, ordenación, dos punteros, ventana deslizante, BFS/DFS, ordenación topológica, caminos más cortos, voraz (greedy), programación dinámica.
- **Enunciar** un invariante de bucle y usarlo para argumentar la corrección y la terminación.
- **Explicar** el costo y las condiciones de corrección de la búsqueda binaria, las ordenaciones estándar, BFS, DFS, Dijkstra y la recursión con memoización.
- **Detectar** errores por uno, errores en los límites y errores de terminación en código algorítmico generado por IA.
- **Diseñar** pruebas basadas en propiedades y pruebas diferenciales (versión rápida frente a fuerza bruta) para algoritmos.
- **Juzgar** cuándo un enfoque voraz es incorrecto y cuándo un problema necesita programación dinámica.

## Conceptos clave

### 1. Corrección: invariantes y terminación

Un algoritmo es correcto si, para toda entrada válida, **termina** y devuelve la **respuesta correcta**. Para los bucles, la herramienta estándar es el **invariante de bucle**: una afirmación que es verdadera antes de que empiece el bucle, sigue siéndolo después de cada iteración y, combinada con la condición de salida, implica el resultado.

Es inducción matemática aplicada al código:

- **Inicialización (caso base):** el invariante se cumple antes de la primera iteración.
- **Mantenimiento (paso inductivo):** si se cumple antes de una iteración, se cumple después.
- **Terminación:** cuando el bucle termina, invariante + condición de salida ⇒ el objetivo.

Además, una **variante**: una cantidad que decrece estrictamente en cada iteración y que no puede decrecer indefinidamente (p. ej., `hi − lo`, el número de candidatos que aún quedan por comprobar). Eso demuestra que el bucle termina.

Algunas palabras que se usan más adelante: un **bucle** repite un bloque de código; una **iteración** es una pasada por él; la **inducción matemática** es el estilo de demostración «muéstralo para el primer caso y luego muestra que cada caso implica el siguiente».

En este curso no escribirás demostraciones formales. Lo que *sí* harás es escribir invariantes de una línea en las revisiones de código, porque son la forma más rápida de encontrar errores.

### 2. Búsqueda binaria: la trampa clásica del error por uno

Encuentra el primer índice donde `a[i] >= target` en una lista ordenada (un «límite inferior», o *lower bound*). (`a[i]` significa «el elemento en la posición `i` de la lista `a`»; las posiciones empiezan en 0. La búsqueda binaria funciona comprobando repetidamente el punto medio del rango restante y descartando la mitad que no puede contener la respuesta.)

```python
def lower_bound(a, target):
    lo, hi = 0, len(a)          # search space is the half-open range [lo, hi)
    while lo < hi:              # variant: hi - lo shrinks every iteration
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1        # everything at or before mid is < target
        else:
            hi = mid            # a[mid] >= target, so the answer is <= mid
    return lo                   # lo == hi: the answer
```

**Invariante:** todo índice < `lo` cumple `a[i] < target`, y todo índice ≥ `hi` cumple `a[i] >= target`. Cuando `lo == hi`, esa frontera *es* la respuesta.

Errores comunes, todos los cuales la IA produce con regularidad:

- `hi = len(a) - 1` con `while lo < hi` (un intervalo cerrado mezclado con lógica de intervalo semiabierto) → se salta el último elemento.
- `lo = mid` en lugar de `mid + 1` → bucle infinito cuando `hi = lo + 1`.
- Devolver `-1` en unos casos y un punto de inserción en otros, de forma inconsistente.
- No manejar una lista vacía, o un objetivo mayor que todos los elementos.

En Python, usa `bisect.bisect_left`/`bisect_right` (de la **biblioteca estándar**, el conjunto de módulos que vienen con el propio Python). Conoce el invariante para poder revisar las versiones escritas a mano, que aparecen constantemente (p. ej., al buscar marcas de tiempo en registros, o con la «búsqueda binaria sobre la respuesta» para planificar capacidad).

**Búsqueda binaria sobre la respuesta.** Si una pregunta de sí/no es monótona (si la capacidad C funciona, cualquier C' > C también funciona), puedes usar búsqueda binaria para encontrar el menor valor que funciona. Ejemplo: «número mínimo de servidores para procesar la cola en menos de una hora».

### 3. Ordenación: lo que realmente necesitas saber

Rara vez implementarás una ordenación. *Usarás* la ordenación constantemente y necesitas saber:

| Hecho | Por qué importa |
|---|---|
| Las ordenaciones por comparación no pueden superar O(n log n) en el peor caso | No te fíes de afirmaciones que digan lo contrario |
| El `sort` de Python (Timsort) es O(n log n), **estable** y rápido con datos parcialmente ordenados | La estabilidad permite ordenar por varias claves en pasadas sucesivas |
| El peor caso de quicksort es O(n²); las buenas bibliotecas se protegen contra él | Los quicksort escritos a mano pueden volverse cuadráticos con entrada ya ordenada |
| La ordenación por conteo y la radix son O(n + k) para rangos pequeños de claves enteras | De vez en cuando valen la pena (p. ej., ordenar por edad 0–150) |
| Ordenar requiere un orden total consistente | Los comparadores que no son transitivos producen basura o fallan |

(Una **ordenación por comparación** ordena los elementos solo preguntando «¿va a antes que b?». Un **comparador** es la función que responde esa pregunta, y un **orden total** significa que todo par de elementos se puede clasificar de forma consistente.)

**Estabilidad:** los elementos iguales conservan su orden relativo original. Para ordenar empleados por departamento y, dentro de cada departamento, por nombre: ordena por nombre y luego (de forma estable) por departamento. O usa una clave compuesta: `sorted(emps, key=lambda e: (e.dept, e.name))` (`lambda e: ...` es una pequeña función sin nombre que recibe `e` y devuelve la clave de ordenación).

**Trampas:** ordenar tipos mezclados (`None` con números lanza `TypeError` en Python 3), la ordenación de cadenas sensible a la configuración regional («Zebra» va antes que «apple» en el orden plano por bytes) y ordenar números de punto flotante que contienen `NaN` («not a number», un valor especial de punto flotante que no es igual a nada, ni siquiera a sí mismo; Módulo 09), lo que rompe el orden. «Orden plano por bytes» significa que las cadenas se comparan por los códigos numéricos de sus caracteres, y las letras mayúsculas tienen códigos menores que las minúsculas.

### 4. Patrones sobre arreglos y cadenas

- **Conteo con mapa hash:** (un mapa hash, o diccionario, es una tabla de búsqueda que encuentra un valor a partir de su clave en aproximadamente un paso; Módulo 07) «¿Hay algún par que sume k?» → para cada x, comprueba si ya se vio `k − x`. O(n) en lugar de O(n²).
- **Dos punteros:** sobre datos ordenados, mueve los punteros hacia dentro o hacia delante. Ejemplos: mezclar dos listas ordenadas, eliminar duplicados de datos ordenados, sumas de pares.
- **Ventana deslizante:** mantén una ventana [i, j) con un agregado acumulado. Ejemplos: «la subcadena más larga sin caracteres repetidos», «solicitudes en los últimos 60 segundos», «media móvil».
- **Sumas de prefijos:** precalcula `P[i] = a[0] + … + a[i−1]`; entonces cualquier suma de un rango es `P[j] − P[i]` en O(1). Se usa para analítica sobre rangos de tiempo.

### 5. Recursión y árboles de recursión

Una función recursiva resuelve un problema resolviendo instancias más pequeñas del mismo. Necesita un **caso base** y avanzar hacia ese caso base.

Costo = número de llamadas × trabajo por llamada. Dibuja el **árbol de recursión**:

- `fib(n) = fib(n−1) + fib(n−2)`: el árbol se bifurca dos veces por nivel y tiene n niveles de profundidad, así que hay aproximadamente φⁿ ≈ 1.6ⁿ llamadas. Exponencial.
- Merge sort: dos mitades por nivel, log₂ n niveles, O(n) de trabajo por nivel → O(n log n).

Riesgos: cada llamada que aún no ha terminado ocupa un **marco** (*frame*: un registro con las variables de esa llamada, guardado en la pila de llamadas; Módulo 09). El límite de recursión de Python (unos 1,000 marcos) hace que la recursión sobre estructuras profundas, como una cadena enlazada de 10,000 nodos o un documento JSON muy anidado (JSON es un formato de texto común para datos estructurados), falle con `RecursionError`. Las versiones iterativas con una pila explícita (una lista a la que tú agregas y quitas elementos con push y pop) evitan este problema.

### 6. Algoritmos de grafos

Los grafos (Módulo 07: nodos, llamados **vértices**, unidos por **aristas**) aparecen en todas partes. En la columna de costo, **V** es el número de vértices y **E** el número de aristas. Un **DAG** es un grafo dirigido acíclico: las aristas tienen dirección y ningún camino regresa a su punto de partida (no hay ciclos). Aprende estos cinco:

| Algoritmo | Responde | Costo | Notas |
|---|---|---|---|
| **BFS** (cola) | Camino más corto por número de aristas; exploración nivel por nivel | O(V + E) | «Grados de separación», menos saltos |
| **DFS** (pila / recursión) | Alcanzabilidad, componentes conexas, detección de ciclos | O(V + E) | Cuidado con la profundidad de recursión |
| **Ordenación topológica** | Un orden que respeta las dependencias en un DAG | O(V + E) | Sistemas de compilación, planificadores, migraciones. Debe detectar ciclos. |
| **Dijkstra** (heap) | Camino ponderado más corto, pesos **no negativos** | O((V + E) log V) | Incorrecto con pesos negativos |
| **Union-Find** | ¿Estos dos elementos están conectados? (dinámico) | ~O(1) amortizado por operación | Agrupamiento, MST de Kruskal |

«Amortizado» significa promediado sobre muchas operaciones (una operación lenta ocasional queda compensada por muchas rápidas). Un **heap** (montículo; cola de prioridad; Módulo 07) devuelve rápidamente el menor de los elementos restantes. **MST** es un árbol de expansión mínima (*minimum spanning tree*): el conjunto de aristas más barato que conecta todos los vértices, y Kruskal es el algoritmo que lo construye.

Esqueleto de BFS (léelo; no lo memorices):

```python
from collections import deque

def shortest_hops(graph, start, goal):
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()
        if u == goal:
            return dist[u]
        for v in graph.get(u, []):
            if v not in dist:          # mark when enqueued, not when dequeued
                dist[v] = dist[u] + 1
                q.append(v)
    return None                        # unreachable
```

Puntos clave de revisión: ¿hay un conjunto de **visitados** (de lo contrario, los ciclos hacen que el bucle sea infinito)? ¿Es un `deque` y no `list.pop(0)`? ¿Se maneja el caso inalcanzable?

**Ordenación topológica (algoritmo de Kahn):** emite repetidamente un nodo sin aristas entrantes pendientes (su **grado de entrada**, *in-degree*, es 0, así que no queda nada de lo que dependa). Si quedan nodos pero ninguno tiene grado de entrada 0, hay un ciclo, y el código **debe informarlo** en lugar de devolver en silencio un orden parcial.

### 7. Algoritmos voraces (greedy)

Un algoritmo voraz toma la mejor decisión local en cada paso y nunca reconsidera. A veces esto es óptimo: programar el mayor número de reuniones sin solapamiento eligiendo la que termina antes, Dijkstra, la codificación de Huffman (un esquema de compresión). Muchas veces no lo es.

**Hábito del contraejemplo:** cambio de monedas con monedas {1, 3, 4} para el monto 6. El voraz toma 4 + 1 + 1 (3 monedas). Lo óptimo es 3 + 3 (2 monedas). Cuando una IA proponga una solución voraz, **intenta romperla con un contraejemplo pequeño**, o pruébala contra fuerza bruta (sección 9).

### 8. Programación dinámica

La PD (programación dinámica) se aplica cuando un problema tiene **subproblemas superpuestos** (la misma pregunta más pequeña se plantea repetidamente) y **subestructura óptima** (la mejor respuesta se construye a partir de las mejores respuestas a los subproblemas).

Receta:

1. Define el subproblema con palabras: «`best(i)` = número mínimo de monedas para formar el monto i».
2. Escribe la recurrencia: `best(i) = 1 + min(best(i − c) for c in coins if c <= i)`, con `best(0) = 0`.
3. Memoiza (descendente, `functools.cache`) o rellena una tabla (ascendente).
4. Costo = número de subproblemas × trabajo por subproblema = monto × número de monedas.

```python
from functools import cache

def min_coins(coins, amount):
    @cache
    def best(i):
        if i == 0:
            return 0
        options = [best(i - c) for c in coins if c <= i]
        options = [o for o in options if o is not None]
        return 1 + min(options) if options else None   # None: impossible
    return best(amount)
```

Usos reales: herramientas de diff (subsecuencia común más larga), sugerencias del corrector ortográfico (distancia de edición), justificación de texto y asignación de recursos. Tu trabajo consiste sobre todo en **reconocer** problemas con forma de PD y **comprobar la recurrencia y los casos base**. Ahí es donde se concentran los errores de la IA.

### 9. Probar algoritmos para poder confiar en ellos

Las pruebas basadas en ejemplos (Módulo 05) comprueban los casos que se te ocurrieron. Los algoritmos necesitan más.

Las **pruebas basadas en propiedades** generan cientos de entradas aleatorias y comprueban *propiedades* que siempre deben cumplirse. La biblioteca [Hypothesis](https://hypothesis.readthedocs.io/) de Python (un paquete de terceros que se instala, no forma parte de Python; `@given(...)` es un **decorador**, una línea colocada encima de una función que la envuelve con comportamiento adicional, aquí «ejecuta esta prueba con muchas entradas generadas»):

```python
from hypothesis import given, strategies as st
import bisect

@given(st.lists(st.integers()), st.integers())
def test_lower_bound(a, target):
    a.sort()
    i = lower_bound(a, target)
    assert 0 <= i <= len(a)
    assert all(x < target for x in a[:i])
    assert all(x >= target for x in a[i:])
    assert i == bisect.bisect_left(a, target)   # differential check against stdlib
```

Tipos útiles de propiedad:

| Tipo de propiedad | Ejemplo |
|---|---|
| **Invariante de la salida** | La salida de una ordenación está ordenada y es una permutación de la entrada |
| **Ida y vuelta** | `decode(encode(x)) == x` |
| **Diferencial (oráculo)** | El algoritmo rápido == el algoritmo lento de fuerza bruta con entradas pequeñas |
| **Idempotencia** | `dedupe(dedupe(x)) == dedupe(x)` |
| **Metamórfica** | Añadir una arista nunca alarga un camino más corto |

Las **pruebas diferenciales contra fuerza bruta** son la técnica más potente para algoritmos escritos por IA: pídele también a la IA una versión O(n³) o exponencial obviamente correcta (la de «fuerza bruta», que lo prueba todo), compruébala leyéndola y compara ambas versiones con miles de entradas pequeñas aleatorias. Hypothesis además **reduce** (*shrinks*) los fallos hasta un contraejemplo mínimo, lo que hace la depuración mucho más fácil.

**Pruebas exhaustivas con entradas pequeñas:** en muchos problemas se pueden enumerar *todas* las entradas hasta un tamaño de 6 o así. Eso detecta casi todos los errores de límites.

## Lo que omitimos (y por qué)

- **Demostraciones formales de corrección y resolución de recurrencias (Teorema Maestro).** Usamos los invariantes de manera informal y medimos la complejidad de forma empírica.
- **Flujo en redes, reducciones de NP-completitud, algoritmos de aproximación, el funcionamiento interno de la búsqueda de cadenas (KMP, arreglos de sufijos).** Importantes, pero especializados. Debes saber que algunos problemas (planificación con restricciones, el problema del viajante) son **NP-difíciles** (informalmente: no se conoce ningún algoritmo que resuelva todos los casos de forma exacta en un tiempo razonable a medida que crecen las entradas), así que recurre a heurísticas, solucionadores o aproximaciones en lugar de pedirle a una IA un algoritmo «exacto y rápido».
- **Trucos de programación competitiva.** Optimizan para acertijos, no para software mantenible.
- **Implementar todas las ordenaciones.** Conoce sus propiedades; lee una implementación (merge sort) para entenderla.

## Cómo se equivoca la IA

| Fallo | Ejemplo | Detectar / prevenir |
|---|---|---|
| **Límites con error por uno** | Búsqueda binaria que se salta el último elemento; ventana de tamaño k+1 | Escribe el invariante; prueba entradas vacías, de un elemento y de dos elementos |
| **Falta de conjunto de visitados / manejo de ciclos** | BFS que entra en bucle con grafos cíclicos; ordenación topológica que descarta en silencio los nodos cíclicos | Prueba con un ciclo; exige un error explícito |
| **Voraz donde se necesita PD** | Cambio de monedas, mochila, planificación con pesos | Prueba diferencial contra fuerza bruta con entradas pequeñas |
| **Dijkstra con pesos negativos** | Respuestas incorrectas sin aviso | Valida los supuestos de entrada; comprueba con assert que los pesos sean ≥ 0 |
| **Recursión exponencial** | PD recursiva sin memoización | Cuenta las llamadas; mide el tiempo con n = 30, 35, 40 |
| **Fallos por profundidad de recursión** | DFS sobre cadenas de 10⁵ nodos | Prueba entradas profundas; prefiere la versión iterativa |
| **Problema mal nombrado** | Inventar una heurística ad hoc O(n²) para un problema conocido de O(n log n) | Nombra el problema en tu prompt: "This is a topological sort." |
| **Explicaciones verosímiles pero incorrectas** | Argumentos de corrección muy seguros para código con errores | Ignora la explicación; comprueba los invariantes y las pruebas |
| **Comparadores inestables/inconsistentes** | Comparación personalizada que no es transitiva | Prueba de propiedades: la salida ordenada está en orden según la clave |

## Laboratorios (LLM de código abierto)

### Laboratorio 8.1: Invariantes y el desafío de la búsqueda binaria

- **Objetivo:** Usar invariantes y pruebas basadas en propiedades para encontrar errores por uno.
- **Preparación:** Un modelo pequeño (de 1.5B a 7B, es decir, de 1,500 a 7,000 millones de parámetros; Módulo 03) mediante chat; Python con `pytest` (un ejecutor de pruebas) y `hypothesis`, instalados con `uv add pytest hypothesis` (`uv` es un gestor de paquetes de Python; el comando añade esas bibliotecas a tu proyecto; el Módulo 04 cubre la línea de comandos).
- **Pasos:**
  1. Pídele al modelo cinco veces, en sesiones nuevas: `"Write a Python function first_at_least(a, target) that returns the index of the first element >= target in sorted list a, or len(a) if none. Do not use the bisect module."`
  2. Para cada respuesta, **antes de probar**, escribe el invariante que el código parece mantener y predice si es correcto.
  3. Ejecuta las cinco versiones contra la prueba de Hypothesis de la sección 9.
  4. Para cada fallo, anota el contraejemplo reducido que produjo Hypothesis y explica qué línea es incorrecta.
- **Qué buscar:** Mezclas de intervalos semiabiertos y cerrados, bucles infinitos (añade un tiempo límite con `pytest-timeout`, un complemento que hace fallar cualquier prueba que tarde demasiado) y resultados incorrectos con una lista vacía o con un objetivo más allá del final.
- **Entregable:** Para cada una de las cinco versiones: ¿correcta según tu predicción?, ¿realmente correcta?, contraejemplo y causa raíz.

### Laboratorio 8.2: Pruebas diferenciales contra fuerza bruta

- **Objetivo:** Confiar en un algoritmo rápido comparándolo con uno lento obviamente correcto.
- **Preparación:** Aider (un asistente de programación con IA de línea de comandos que edita los archivos de tu proyecto) con tu modelo más grande, en un repositorio git nuevo (una carpeta cuyo historial rastrea git; Módulo 04).
- **Pasos:**
  1. Problema: *«Dados intervalos de reuniones [inicio, fin), devuelve el número mínimo de salas necesarias».*
  2. Pide una solución de fuerza bruta: `"Write min_rooms_brute(intervals) that checks, at every start time, how many intervals overlap it. Prioritize obvious correctness over speed."` Revísala con cuidado. Es tu **oráculo**: una referencia de confianza con cuyas respuestas comparas.
  3. Pide una solución eficiente: `"Write min_rooms(intervals) in O(n log n)."`
  4. Escribe una prueba de Hypothesis que compare ambas con listas aleatorias de hasta 8 intervalos. Incluye intervalos que se tocan (`[1,3)` y `[3,5)`; el corchete cuadrado incluye el inicio, el paréntesis excluye el final), que **no** deben solaparse.
  5. Si discrepan, decide cuál es la incorrecta (puede ser la de fuerza bruta). Corrígela con la IA, dándole el contraejemplo.
- **Qué buscar:** El manejo de los intervalos que se tocan (`<` frente a `<=`) es el error clásico. Comprueba también los intervalos de longitud cero.
- **Entregable:** Ambas implementaciones, la prueba de propiedades, los contraejemplos encontrados y las correcciones.

### Laboratorio 8.3: Ponle nombre al problema

- **Objetivo:** Practicar cómo asignar requisitos difusos a algoritmos conocidos, y ver cómo cambia la salida de la IA cuando se nombra el problema.
- **Pasos:**
  1. Para cada requisito, escribe primero el algoritmo que crees que se aplica:
     - (a) «Instalar paquetes de modo que las dependencias de cada paquete se instalen antes que él».
     - (b) «Encontrar el menor número de conexiones de vuelo entre dos aeropuertos».
     - (c) «Encontrar la ruta más barata dados los precios de los boletos».
     - (d) «Sugerir correcciones para una palabra mal escrita a partir de un diccionario».
     - (e) «Determinar si dos usuarios están en la misma red de amistades, a medida que se añaden amistades con el tiempo».
     - (f) «Maximizar el número de charlas sin solapamiento a las que puede asistir una persona».
  2. Pide al modelo que implemente (a) y (c) **sin** nombrar el algoritmo. Después pídelo de nuevo, nombrándolo ("Use Kahn's algorithm for topological sort and raise an error on cycles").
  3. Compara la corrección con pruebas adversarias (ciclos, nodos desconectados, empates, destinos inalcanzables).
- **Entregable:** Tu asignación de algoritmos y una comparación de las salidas con nombre frente a las sin nombre.

## Lista de verificación para revisión

- [ ] ¿Puedes nombrar el problema subyacente y el algoritmo estándar para resolverlo?
- [ ] ¿Cuál es el invariante del bucle? ¿El código lo mantiene en todas las ramas?
- [ ] ¿Cada bucle termina de forma demostrable (una variante que se reduce)?
- [ ] ¿Son consistentes los límites (intervalos semiabiertos frente a cerrados; `<` frente a `<=`)?
- [ ] ¿Entrada vacía, un solo elemento, todos iguales, duplicados, números negativos, tamaños máximos?
- [ ] Grafos: ¿conjunto de visitados, ciclos, componentes desconectadas, destinos inalcanzables, autolazos (aristas de un nodo a sí mismo)?
- [ ] ¿Se validan o se documentan los supuestos sobre la entrada (ordenada, pesos no negativos, acíclica)?
- [ ] ¿Está acotada la profundidad de recursión? ¿Se memoiza el trabajo repetido?
- [ ] Si es voraz: ¿alguien ha intentado encontrar un contraejemplo?
- [ ] ¿Existe una prueba basada en propiedades o diferencial?

## Ejercicios

1. Enuncia un invariante de bucle para esta función y úsalo para argumentar su corrección:
   ```python
   def running_max(a):
       best = a[0]
       for i in range(1, len(a)):
           if a[i] > best:
               best = a[i]
       return best
   ```
   ¿Qué entrada la rompe y cómo especificarías su comportamiento?
2. **Encuentra el error:**
   ```python
   def search(a, t):
       lo, hi = 0, len(a) - 1
       while lo < hi:
           mid = (lo + hi) // 2
           if a[mid] < t:
               lo = mid + 1
           else:
               hi = mid
       return lo if a[lo] == t else -1
   ```
   Da una entrada que la haga fallar y otra que devuelva una respuesta incorrecta, si existe.
3. Demuestra que el voraz falla en el cambio de monedas con monedas {1, 5, 6, 9} y monto 11. ¿Qué devuelve la PD?
4. Necesitas ordenar 10 millones de registros por `(country, signup_date)`. Explica dos formas correctas de hacerlo en Python y por qué la estabilidad importa en una de ellas.
5. Explica por qué BFS encuentra caminos más cortos por número de aristas pero no por peso. Da un contraejemplo de tres nodos.
6. El algoritmo de Kahn procesa 7 de 10 nodos y luego no encuentra ningún nodo con grado de entrada 0. ¿Qué significa eso y qué debería hacer el código?
7. Escribe cinco propiedades que debe cumplir una función `dedupe_preserving_order(items)` correcta.
8. ★ Para la distancia de edición entre cadenas de longitudes m y n, define el subproblema, la recurrencia, los casos base y el costo en tiempo y espacio.
9. ★ «Búsqueda binaria sobre la respuesta»: una cola de trabajos tiene tareas con duraciones conocidas, que k trabajadores deben procesar en orden, y cada uno toma una tanda contigua. Describe cómo encontrar el tiempo mínimo posible de finalización.
10. ★ Diseña una prueba diferencial para una función que dice calcular las k palabras más frecuentes de un documento en O(n log k). ¿Cuál es tu oráculo? ¿Cómo manejas los empates?

## Ideas principales

- Lo difícil es **nombrar el problema**. Una vez nombrado, la IA normalmente puede implementar la solución estándar, y puedes decir "use algorithm X" en tu prompt.
- Los **invariantes** son la forma más rápida de revisar bucles. La mayoría de los errores en algoritmos son errores de límites.
- Conoce los «cinco grandes» algoritmos de grafos y sus precondiciones (grafo acíclico, pesos no negativos).
- El voraz es rápido y con frecuencia incorrecto. La PD es para los subproblemas superpuestos.
- Prueba los algoritmos con **propiedades** y **oráculos de fuerza bruta**, no solo con ejemplos.
- Las explicaciones fluidas no son evidencia. Las pruebas y los invariantes sí lo son.

## Lecturas adicionales

- Steven Skiena, *The Algorithm Design Manual* (3.ª ed.): las «historias de guerra» y el catálogo son excelentes para aprender a reconocer problemas.
- Jon Bentley, *Programming Pearls*, columna 4 («Writing Correct Programs»): la historia de la búsqueda binaria.
- Joshua Bloch, ["Extra, Extra – Read All About It: Nearly All Binary Searches and Mergesorts are Broken"](https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/) (blog de Google Research, 2006).
- [Documentación de Hypothesis](https://hypothesis.readthedocs.io/), especialmente «What you can generate and how».
- Jeff Erickson, [*Algorithms*](https://jeffe.cs.illinois.edu/teaching/algorithms/) (gratis en línea), capítulos sobre búsqueda en grafos y programación dinámica.

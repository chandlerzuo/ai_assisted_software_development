# Módulo 06: Modelos de costo y complejidad

> **Diapositivas:** [presentación de la clase](../../slides/06-cost-models-and-complexity/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** las partes de análisis asintótico de Estructuras de Datos y Algoritmos (CS2, CS3), además de las clases sobre «rendimiento» que en un curso de ingeniería de software suelen llegar demasiado tarde.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 01 Leer programas, 04 Herramientas del oficio, 05 Fundamentos de pruebas

## Por qué importa

Un asistente de IA te dará con gusto una función que pasa todas las pruebas que escribiste con una lista de 20 elementos y que luego tarda once minutos con el archivo de 2 millones de filas (una tabla tipo hoja de cálculo con 2 millones de líneas) que tus usuarios sí suben. El código es «correcto». Pero también es inutilizable. Los errores de rendimiento están entre los fallos de la IA más difíciles de detectar al leer el código, porque nada *parece* estar mal: un bucle (código que repite un bloque de pasos) dentro de otro bucle se lee con la misma naturalidad que un solo bucle.

El análisis de complejidad es la forma en que los ingenieros predicen, antes de ejecutar nada, cómo crece el costo de un programa a medida que crece su entrada. Es la herramienta de rendimiento más barata que tendrás: toma segundos, no necesita hardware y detecta los errores que más importan, aquellos en los que el costo crece como n² o 2ⁿ en lugar de como n. La medición es la segunda herramienta, y resuelve las discusiones que el análisis no puede, como los factores constantes (sobrecostos fijos por paso), los efectos de la caché (una computadora que mantiene a mano los datos usados recientemente para ir más rápido) y «¿esto realmente es el cuello de botella?» (la parte más lenta, que limita a todo el programa).

Cuando revises código generado por IA, te harás dos preguntas una y otra vez: **«¿Cómo escala esto?»** y **«¿Cómo lo sé?»**. Este módulo te da ambas respuestas.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado puede:

- **Explicar** qué describen big-O, big-Θ y big-Ω (notaciones para la rapidez con que crece el costo) y por qué se descartan las constantes y los términos de menor orden.
- **Determinar** la complejidad temporal y espacial de programas cortos leyéndolos, incluidos los bucles anidados, las salidas anticipadas y las llamadas a funciones de biblioteca.
- **Reconocer** las clases de complejidad comunes (O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ)) y estimar qué tamaños de entrada puede manejar cada una dentro de un presupuesto de tiempo.
- **Identificar** costos ocultos dentro de operaciones de apariencia inocente (`in` sobre una lista (comprobar si un valor está presente), concatenación de cadenas en un bucle, `list.pop(0)`, ordenar repetidamente).
- **Distinguir** entre costo en el peor caso, en el caso promedio y amortizado.
- **Medir** el tiempo de ejecución correctamente: calentamiento, repetición, escalado de la entrada y gráficas log-log.
- **Decidir** cuándo importa optimizar y cuándo no.

## Conceptos clave

### 1. Contar pasos, no segundos

Los segundos dependen de la máquina, del lenguaje y de qué más se esté ejecutando. En cambio, contamos las **operaciones básicas** en función del **tamaño de la entrada n** (cuántos datos recibe el programa, por ejemplo el número de elementos de una lista): comparaciones, aritmética, lectura o escritura de un elemento. La **complejidad temporal** de un programa es cómo crece ese conteo al crecer n; la **complejidad espacial** es lo mismo para la memoria.

```python
def contains(items, target):
    for x in items:          # runs up to n times
        if x == target:      # 1 comparison per iteration
            return True
    return False
```

Aquí `for x in items` visita cada elemento por turno, y `return` termina la función de inmediato. En el peor caso (el objetivo no está): n comparaciones. En el mejor caso (el objetivo es el primero): 1. Normalmente nos importa el peor caso porque es una garantía.

```python
def has_duplicate(items):
    n = len(items)
    for i in range(n):
        for j in range(i + 1, n):
            if items[i] == items[j]:
                return True
    return False
```

(`range(n)` cuenta de 0 a n−1; `range(i + 1, n)` cuenta de i+1 a n−1.) El bucle interno se ejecuta (n−1) + (n−2) + … + 1 + 0 = n(n−1)/2 veces. Eso es ½n² − ½n. Para n = 1,000 son unas 500,000 comparaciones. Para n = 1,000,000 son unas 5 × 10¹¹, que tardan entre minutos y horas.

### 2. Big-O: la forma del crecimiento

Aquí f(n) es el costo de un programa con una entrada de tamaño n. Decimos que f(n) es **O(g(n))** («big-O de g») si, para n suficientemente grande, f(n) ≤ c · g(n) para alguna constante c. De manera informal, f crece *no más rápido que* g.

- ½n² − ½n es O(n²). El ½ y el −½n dejan de importar a medida que n crece.
- 3n + 100 es O(n).
- 5 es O(1).

Notación relacionada que verás:

| Notación | Significado | Informalmente |
|---|---|---|
| O(g) | cota superior | «crece como máximo así de rápido» |
| Ω(g) | cota inferior | «crece al menos así de rápido» |
| Θ(g) | cota ajustada | «exactamente esta forma» |

Los ingenieros dicen «O(n)» cuando normalmente quieren decir Θ(n). Eso está bien en una conversación. Solo ten presente la diferencia cuando alguien hable con precisión.

**¿Por qué descartar las constantes?** Porque la clase de crecimiento domina a escala. Un algoritmo O(n) que cuesta 100n supera a un algoritmo O(n²) que cuesta n² en cuanto n > 100. Las constantes siguen importando en la práctica (consulta la sección 8), pero nunca rescatan a una mala clase de crecimiento cuando n es grande.

### 3. La escalera de la complejidad

Supón que una computadora hace unas 10⁸ (100 millones) de operaciones simples por segundo. (Es un modelo mental razonable para operaciones a nivel de Python, si somos generosos. Los lenguajes compilados, que traducen todo el programa a instrucciones de máquina por adelantado, logran unas 10⁹ o más.)

| Clase | Nombre | Ejemplo | n máximo en ~1 segundo |
|---|---|---|---|
| O(1) | constante | búsqueda en un diccionario (tabla de clave a valor), acceso por índice en un arreglo (fila numerada de elementos) | cualquiera |
| O(log n) | logarítmica | búsqueda binaria (dividir a la mitad repetidamente una lista ordenada) | cualquiera (log₂ 10¹⁸ ≈ 60) |
| O(n) | lineal | recorrer una lista | ~10⁸ |
| O(n log n) | linealítmica | buenos ordenamientos | ~5 × 10⁶ |
| O(n²) | cuadrática | todos los pares | ~10⁴ |
| O(n³) | cúbica | multiplicación ingenua de matrices (cuadrículas de números) | ~500 |
| O(2ⁿ) | exponencial | todos los subconjuntos | ~27 |
| O(n!) | factorial | todos los ordenamientos posibles | ~11 |

Memoriza la forma de esta tabla, no los números exactos. Cuando veas un diseño, pregunta «¿cuánto vale n en producción?» y busca la fila correspondiente.

**Repaso de logaritmos.** log₂ n es «¿cuántas veces puedo dividir n a la mitad hasta llegar a 1?». log₂ 1,024 = 10, log₂ 10⁶ ≈ 20, log₂ 10⁹ ≈ 30. Todo lo que reduce el problema a la mitad en cada paso es O(log n). La base no importa en big-O, porque log₂ n = log₁₀ n / log₁₀ 2, que es solo un factor constante.

### 4. Leer la complejidad en el código

Reglas prácticas:

1. **Los bloques secuenciales se suman:** O(n) y luego O(n²) es O(n + n²) = O(n²).
2. **Los bucles anidados se multiplican:** un bucle sobre n que contiene un bucle sobre m es O(n·m).
3. **Los bucles que dividen a la mitad son logarítmicos:** `while n > 1: n //= 2` (`//=` divide y descarta el resto) es O(log n).
4. **Las llamadas a funciones cuestan lo que cuesta la función.** Aquí se esconden la mayoría de los errores.
5. **Recursión** (una función que se llama a sí misma): costo = (número de llamadas) × (trabajo por llamada). Fibonacci sin memoización (guardar las respuestas para no recalcularlas) hace unas φⁿ ≈ 1.6ⁿ llamadas.

Ejemplo con un costo oculto:

```python
def unique_in_order(items):
    seen = []
    result = []
    for x in items:              # n iterations
        if x not in seen:        # `in` on a list scans: O(n)
            seen.append(x)
            result.append(x)
    return result
```

Parece un solo bucle, pero `x not in seen` recorre toda la lista, así que esto es **O(n²)**. Cambia `seen` por un `set` (una colección de búsqueda rápida que guarda cada valor una sola vez; Módulo 07) y la prueba de pertenencia pasa a ser O(1) en promedio, con lo que la función es O(n). Este es el defecto de rendimiento más común en el código Python generado por IA.

### 5. Costos ocultos en operaciones comunes (Python)

| Operación | Costo | Notas |
|---|---|---|
| `lst[i]`, `lst.append(x)` | O(1) (append es amortizado, consulta §6) | `lst` es una lista de Python; `append` agrega al final |
| `lst.pop()` | O(1) | desde el final |
| `lst.pop(0)`, `lst.insert(0, x)` | **O(n)** | desplaza todos los elementos; usa `collections.deque` (una cola parecida a una lista, rápida en ambos extremos) |
| `x in lst` | **O(n)** | recorrido lineal |
| `x in s` (set), `d[k]` (dict) | O(1) en promedio | O(n) en el peor caso; consulta el Módulo 07 |
| `lst.sort()`, `sorted(lst)` | O(n log n) | |
| `lst[a:b]` | O(b − a) | el slicing (tomar un subrango) *copia* |
| `s1 + s2` (cadenas) | O(len(s1) + len(s2)) | las cadenas son inmutables (no se pueden modificar en el sitio), así que cada `+=` en un bucle copia; usa `"".join(parts)` |
| `len(lst)` | O(1) | |
| `min(lst)`, `max(lst)`, `sum(lst)` | O(n) | llamarlas dentro de un bucle da O(n²) |

Las mismas ideas se aplican en todos los lenguajes. En JavaScript, `array.includes` y `array.indexOf` son lineales, y `array.shift()` es lineal. En SQL (el lenguaje para consultar bases de datos), una consulta sin un índice utilizable (una estructura de búsqueda, como el índice de un libro) recorre toda la tabla (Módulo 15).

### 6. Costo en el peor caso, promedio y amortizado

- **Peor caso:** el máximo sobre todas las entradas de tamaño n. Úsalo para garantías y para entradas adversarias.
- **Caso promedio:** el costo esperado sobre una distribución de entradas. Las tablas hash (la estructura detrás de los sets y los dicts; Módulo 07) son O(1) *en promedio*, pero O(n) en el peor caso.
- **Amortizado:** el costo promedio por operación a lo largo de una *secuencia* de operaciones, de forma garantizada. `list.append` copia ocasionalmente todo el arreglo para hacerlo crecer, pero como la capacidad se duplica, n llamadas a append cuestan O(n) en total, así que cada una es O(1) amortizado.

La cuenta de la duplicación: crecer de capacidad 1 a n copia 1 + 2 + 4 + … + n/2 < n elementos en total. Una serie geométrica suma menos que el doble de su último término.

### 7. Complejidad espacial

La memoria también es un costo. Leer un archivo de registro (log) de 10 GB con `f.read()` (cargar todo el archivo como texto) necesita 10 GB de RAM (la memoria de trabajo de la computadora). Iterar línea por línea (`for line in f`) necesita más o menos lo que ocupa una línea. Pregúntate:

- ¿Mantiene toda la entrada en memoria a la vez?
- ¿Crea copias (slices, `sorted()` frente a `.sort()`, construcción de listas intermedias)?
- ¿Qué tan profunda llega la recursión? Cada nivel usa espacio de pila (memoria que registra las llamadas a funciones activas; Módulo 09), y el límite predeterminado de Python es de unos 1,000 marcos.

### 8. Cuando ganan las constantes y la realidad

Big-O te habla del crecimiento. No te dice:

- **Factores constantes:** un ordenamiento O(n log n) bien optimizado en C puede vencer a un bucle ingenuo O(n) en Python con tamaños prácticos.
- **Jerarquía de memoria:** recorrer un arreglo secuencialmente es mucho más rápido que seguir punteros dispersos por la memoria (Módulo 09).
- **Domina la E/S (entrada/salida: disco, red, base de datos):** una llamada de red (~1–100 ms) cuesta lo mismo que millones de operaciones en memoria. Un bucle O(n²) sobre 50 elementos no importa si cada iteración hace una llamada a la base de datos. El problema son las *n llamadas a la base de datos* (el problema de las «N+1 consultas», Módulo 15).
- **n pequeño:** para n < 50, casi cualquier cosa funciona bien. No dejes que una IA sobrediseñe.

Así que el flujo de trabajo es: **analiza para encontrar sospechosos, mide para confirmar y optimiza solo lo que importa.**

### 9. Medir correctamente

Una sola ejecución con `time.time()` (una lectura del reloj, tomada antes y después) alrededor del código es casi inútil. Hazlo bien:

```python
import timeit

# timeit is Python's timing module; lambda: fn(data) is a tiny unnamed function
# that timeit calls. min() of several runs filters out noise.
def bench(fn, make_input, sizes, repeat=5):
    for n in sizes:
        data = make_input(n)
        # min of several runs filters out noise from other processes
        t = min(timeit.repeat(lambda: fn(data), number=1, repeat=repeat))
        print(f"n={n:>8}  t={t:.5f}s")
```

Principios:

1. **Varía n geométricamente** (1k, 2k, 4k, 8k, …) y observa la *razón* entre tiempos consecutivos. Si al duplicar n se duplica el tiempo, es lineal. Si se cuadruplica, es cuadrático. Si aumenta un poco, es logarítmico. Si es algo más que el doble, es n log n.
2. **Grafica en ejes log-log.** Una ley de potencias t = c · nᵏ se vuelve una línea recta con pendiente k, porque log t = log c + k log n. Pendiente 1 significa lineal; pendiente 2, cuadrático. Es álgebra de preparatoria haciendo un trabajo real.
3. **Repite y toma el mínimo o la mediana.** El ruido es real.
4. **Usa entradas realistas.** Las entradas ordenadas, aleatorias y adversarias pueden comportarse de manera muy distinta.
5. **Haz un perfil antes de optimizar.** Un profiler (perfilador) mide qué partes de un programa consumen más tiempo; `python -m cProfile -s cumtime script.py` (cProfile es el perfilador integrado de Python; `-s cumtime` ordena por tiempo total) muestra dónde se va realmente el tiempo. A menudo el cuello de botella no está donde tú o la IA suponían.

### 10. Cuándo preocuparse

| Situación | ¿Importa la complejidad? |
|---|---|
| Un script de una sola vez con 100 filas | No. Gana la legibilidad. |
| Código dentro de un manejador de solicitudes (código que se ejecuta cada vez que llega al servidor una solicitud de un usuario) | Sí. Se ejecuta millones de veces. |
| Cualquier cosa sobre datos subidos por usuarios o que crecen | Sí. n va a crecer. |
| Bucles anidados sobre dos colecciones provenientes de una base de datos | Sí. El clásico N+1 (una consulta por elemento en lugar de una en total) o la explosión n×m. |
| Código de arranque que se ejecuta una vez | Rara vez. |

## Lo que omitimos (y por qué)

- **Demostraciones formales de cotas big-O con c y n₀ explícitos.** Los ingenieros necesitan la intuición y las reglas, no demostraciones al estilo ε-δ (el estilo riguroso de los límites del cálculo).
- **El Teorema Maestro y la resolución de recurrencias a mano.** Cubrimos los árboles de recursión de forma intuitiva (Módulo 08). En la práctica, o reconoces el patrón o mides.
- **Little-o y little-ω.** Rara vez se usan fuera de la teoría.
- **Modelos de costo detallados (modelo RAM, word-RAM).** «Una operación básica» más la conciencia de los efectos de la memoria basta para la práctica.

## Cómo se equivoca la IA en esto

| Fallo | Cómo se ve | Por qué ocurre | Cómo detectarlo / prevenirlo |
|---|---|---|---|
| **Cuadrático por accidente** | `in` sobre una lista dentro de un bucle; `list.pop(0)` en un bucle; `+=` sobre cadenas | Los datos de entrenamiento están llenos de ejemplos pequeños donde no importaba | Lee el cuerpo de cada bucle y pregunta cuánto cuesta cada llamada; haz benchmarks con 10× y 100× el tamaño esperado |
| **Afirmaciones de complejidad erróneas** | Un comentario dice «O(n)» sobre código que es O(n²) | Los modelos producen anotaciones que suenan plausibles sin analizar | Nunca confíes en los comentarios de complejidad; deduce tú la complejidad |
| **Recalcular dentro de bucles** | `max(lst)` o `sorted(lst)` llamados en cada iteración | Traducción directa de la especificación en lenguaje natural («para cada elemento, compáralo con el máximo») | Saca del bucle los cálculos invariantes; busca llamadas a la biblioteca dentro de bucles |
| **Cargar todo en memoria** | `f.read()`, `list(cursor.fetchall())` (traer todos los resultados de la base de datos a memoria) con datos sin límite | Es el patrón más simple; las pruebas usan archivos pequeños | Pregunta «¿cuál es la entrada más grande?» en la especificación; prueba con un archivo grande |
| **Optimización prematura** | Cachés complejas o trucos de bits para n = 30 | Se le pidió al modelo que lo «hiciera rápido» | Especifica el n esperado; prefiere la claridad salvo que las mediciones indiquen lo contrario |
| **Benchmarks que mienten** | Una sola ejecución, entrada diminuta, medir el tiempo de preparación, medir un generador perezoso (código que no hace nada hasta que se piden sus resultados) que nunca se ejecuta | Medir el rendimiento es sutil | Revisa el código del benchmark con el mismo cuidado que el código del producto |
| **Recursión exponencial** | Soluciones recursivas ingenuas a problemas de conteo o de caminos | Las definiciones recursivas se traducen directamente a código | Cuenta las llamadas para n pequeño; agrega memoización (Módulo 08) |

## Laboratorios (LLM de código abierto)

### Laboratorio 6.1: Tres implementaciones, un problema

- **Objetivo:** Aprender a predecir la complejidad leyendo y luego confirmarla midiendo.
- **Preparación:** Un modelo pequeño (1.5B–7B) para generar código; Aider (un asistente de programación con IA para la terminal) u `ollama run` (conversar con un modelo local desde la terminal). Python con `matplotlib` (una biblioteca de gráficas; se instala con `uv add matplotlib`). Código inicial: [`lab/bench.py`](lab/bench.py).
- **Pasos:**
  1. Problema: *«Dada una lista de n enteros, devuelve la cantidad de valores distintos que aparecen más de una vez».*
  2. Pide al modelo tres implementaciones distintas:
     - `"Write a Python function count_repeated(nums) using only lists and nested loops."`
     - `"Write count_repeated(nums) by sorting first."`
     - `"Write count_repeated(nums) using a dictionary or collections.Counter."`
  3. **Antes de ejecutar nada**, escribe la complejidad que predices para cada una, con una justificación de una línea.
  4. Escribe cinco casos de prueba (Módulo 05): lista vacía, sin repeticiones, todos iguales, números negativos, un valor repetido tres veces. Ejecuta las tres implementaciones contra ellos (`python3 -m pytest -q`, Módulo 05). ¿Falló alguna?
  5. Conecta cada implementación correcta a `lab/bench.py`. Ejecuta tamaños de 1,000 a 64,000 (duplicando). En la versión de bucles anidados, detente cuando una ejecución pase de 10 s.
  6. Genera una gráfica log-log. Estima la pendiente de cada una.
- **Qué buscar:** Los modelos pequeños suelen producir una versión con «lista» que es O(n³) (un bucle anidado más `in` sobre una lista de resultados) o una versión con «ordenamiento» que aún tiene un recorrido lineal oculto. La versión con Counter puede ser *más lenta* que la de ordenamiento con n pequeño por los factores constantes.
- **Entregable:** Tabla de pendientes predichas frente a medidas, la gráfica y un párrafo que explique cualquier discrepancia.

### Laboratorio 6.2: Encuentra el cuadrático oculto

- **Objetivo:** Practicar la detección de costos ocultos en código realista.
- **Preparación:** Cualquier modelo; Continue (un complemento de asistente de IA para editores de código) o una ventana de chat.
- **Pasos:**
  1. Pide al modelo: `"Write a Python function that reads a CSV of (user_id, event) rows and returns, for each user, their events in order, with duplicate events removed. Optimize for readability."`
  2. Revisa el resultado línea por línea y anota el costo de cada operación usando la tabla de la sección 5.
  3. Genera un CSV de prueba de 500,000 filas (valores separados por comas, una tabla en texto plano) con un script corto (pídele a la IA que lo escriba y luego revísalo).
  4. Mide el tiempo de la función. Si es lenta, haz un perfil con `cProfile` y encuentra la línea crítica (la línea donde se gasta la mayor parte del tiempo).
  5. Pide al modelo que la arregle, dándole **tu** diagnóstico ("line 12 uses `in` on a list; use a set alongside the list to preserve order"). Compara con pedirle solamente "make it faster".
- **Qué buscar:** Si «hazlo más rápido» sin un diagnóstico produce una corrección correcta y enfocada o una reescritura innecesaria.
- **Entregable:** Código anotado, resultado del perfil, tiempos antes y después, y ambos intentos de corrección.

### Laboratorio 6.3: Interroga las afirmaciones de complejidad del modelo

- **Objetivo:** Calibrar cuánto confiar en el análisis de complejidad hecho por una IA.
- **Pasos:**
  1. Toma los 8 fragmentos del Ejercicio 1 de más abajo. Pide al modelo la complejidad temporal de cada uno, con su razonamiento.
  2. Califica sus respuestas contra las tuyas (haz primero las tuyas).
  3. Prueba con el modelo más grande. ¿Mejora la precisión? ¿Qué fragmentos engañan a ambos?
- **Entregable:** Tabla de calificaciones y una breve reflexión: ¿cuándo confiarías en la respuesta del modelo?

## Lista de verificación para revisión

Al revisar código en cuanto a su costo:

- [ ] ¿Cuánto vale n (o n y m) en producción, hoy y dentro de dos años?
- [ ] Para cada bucle, ¿cuánto cuesta el cuerpo, incluida cada llamada a función?
- [ ] ¿Hay pruebas de pertenencia (`in`, `includes`, `indexOf`) sobre listas dentro de bucles?
- [ ] ¿Hay `pop(0)`, `insert(0, …)`, slicing o `+=` sobre cadenas dentro de bucles?
- [ ] ¿Hay cálculos invariantes (`max`, `len`, `sorted`, compilar una expresión regular) repetidos dentro de bucles?
- [ ] ¿Se lee en memoria completa una entrada sin límite?
- [ ] ¿Hay E/S (base de datos, red, disco) dentro de un bucle?
- [ ] ¿La profundidad de la recursión está acotada? ¿Podría ser exponencial?
- [ ] ¿Los comentarios de complejidad del código coinciden con la realidad?
- [ ] Si el código afirma estar optimizado, ¿hay una medición que muestre que era necesario?

## Ejercicios

1. **Predice la complejidad** (temporal, y espacial donde sea interesante) de cada uno:
   ```python
   # (a)
   for i in range(n):
       for j in range(10):
           work()
   # (b)
   i = 1
   while i < n:
       i *= 2
   # (c)
   for i in range(n):
       j = i
       while j > 0:
           j //= 2
   # (d)
   result = ""
   for word in words:      # n words of length ~k
       result += word
   # (e)
   for x in a:             # len(a) = n
       if x in b:          # b is a list, len(b) = m
           print(x)
   # (f) same as (e) but b is a set
   # (g)
   def f(n):
       if n <= 1: return 1
       return f(n - 1) + f(n - 1)
   # (h)
   items.sort()
   for x in items:
       bisect.bisect_left(items, x)
   ```
2. Un algoritmo tarda 2 s con n = 10,000 y 8 s con n = 20,000. ¿Qué complejidad es probable que tenga? Estima su tiempo con n = 1,000,000.
3. En una gráfica log-log, un benchmark da una línea recta que pasa por (log₁₀ n, log₁₀ t) = (3, −2) y (5, 2). ¿Cuál es el exponente k? ¿Cuánto vale t con n = 10⁴?
4. Tu servicio debe responder cada solicitud en 100 ms. Cada solicitud procesa una lista de n elementos de usuario. Para cada clase, O(n), O(n log n) y O(n²), estima el mayor n que puedes soportar a 10⁷ operaciones por segundo.
5. **Encuentra el error (rendimiento):** El código generado por IA de un compañero usa `queue = []`, `queue.append(x)` y `queue.pop(0)` para procesar 1 millón de tareas. Explica el costo y propón una corrección.
6. Explica por qué `list.append` es O(1) amortizado aunque algunas llamadas copien la lista completa. Usa una serie geométrica.
7. ★ Una función recorre n usuarios y, para cada uno, ejecuta una consulta SQL que tarda 2 ms. n = 5,000. ¿Cuánto tarda? Propón un diseño con un número fijo de consultas.
8. ★ Escribe entradas de prueba (tamaños y formas) para un benchmark de una función de ordenamiento que revelen (a) comportamiento cuadrático con datos ya ordenados y (b) mal rendimiento con muchos duplicados.
9. ★ ¿Cuándo es la decisión *correcta* conservar una implementación O(n²)? Da dos escenarios realistas.

## Ideas clave

- La complejidad describe cómo **crece** el costo con el tamaño de la entrada. A escala, la clase de crecimiento vence a las constantes.
- Aprende la escalera (1, log n, n, n log n, n², 2ⁿ) y el n máximo aproximado que soporta cada peldaño.
- La mayoría de los errores reales de rendimiento son **costos ocultos dentro de llamadas de apariencia inocente**, sobre todo en código escrito por IA.
- Analiza para encontrar sospechosos y luego mide para confirmar. Las gráficas log-log convierten las tasas de crecimiento en pendientes.
- La E/S dentro de bucles suele eclipsar los costos de CPU.
- Optimiza solo lo que importa y especifica el tamaño de entrada esperado en tus prompts.

## Lecturas adicionales

- Jon Bentley, *Programming Pearls* (2.ª ed.), especialmente las columnas 2, 7 y 8.
- Python Wiki, [TimeComplexity](https://wiki.python.org/moin/TimeComplexity): los costos de las operaciones integradas.
- Thomas Cormen et al., *Introduction to Algorithms*, capítulo 3 (para las definiciones formales, si las quieres).
- [Accidentally Quadratic](https://accidentallyquadratic.tumblr.com/): un catálogo de errores cuadráticos reales en software de producción.
- Brendan Gregg, *Systems Performance* (2.ª ed.), capítulo 2 (metodologías).

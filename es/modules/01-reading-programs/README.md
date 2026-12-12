# Módulo 01: Leer programas

> **Diapositivas:** [presentación de la clase](../../slides/01-reading-programs/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** CS1 (programación introductoria) y la primera mitad de CS2: valores, tipos, flujo de control, funciones, colecciones, ámbito y errores. El enfoque está en *leer y seguir la ejecución* de programas, más que en escribirlos desde cero.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** Módulo 00.

## Por qué importa

No puedes revisar lo que no sabes leer. Si una IA te entrega veinte líneas de código y no puedes predecir qué hacen con una entrada dada, solo puedes ejecutarlas y esperar que tu prueba justo dé con el error. La mayoría de los errores se esconden en lugares que unas cuantas ejecuciones por el camino feliz (ejecuciones en las que todo sale como se espera) nunca alcanzan: un bucle que se ejecuta una vez de menos, una lista que dos nombres comparten sin querer, una función que devuelve `None` (el «sin valor» de Python) en una **rama** (uno de los caminos alternativos que un programa puede tomar en un punto de decisión).

Los cursos introductorios tradicionales dedican un semestre a enseñar a *escribir* programas. Escribir ejercita sobre todo la memoria: cuál es la **sintaxis** (las reglas exactas de ortografía y puntuación del lenguaje), qué función debo llamar. Leer ejercita otra habilidad: construir un modelo preciso de lo que hará la computadora. Ese modelo es lo que te permite detectar un error en el código de otra persona, y esa es la habilidad que este curso necesita.

Este módulo enseña lo esencial de Python, el lenguaje que más leemos en este curso. Los conceptos (valores, variables, condiciones, bucles, funciones, colecciones) existen en casi todos los lenguajes, así que, una vez que sepas leer Python, JavaScript o Java te parecerán un acento distinto y no un lenguaje nuevo.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado puede:

- **Predecir** la salida de programas cortos que usan aritmética, cadenas de texto, condiciones, bucles, funciones, listas y diccionarios.
- **Seguir** la ejecución de un programa con una tabla de seguimiento, anotando paso a paso el valor de cada variable.
- **Explicar** la diferencia entre un nombre y un valor, y detectar errores de alias causados por objetos mutables compartidos.
- **Distinguir** `return` de `print`, las operaciones que modifican en el lugar de las que devuelven valores nuevos, y `/` de `//`.
- **Leer** un traceback (traza de error) y localizar la línea y la causa de un error.
- **Aplicar** una estrategia sistemática para leer un archivo desconocido: punto de entrada, nombres, tipos, flujo de datos.
- **Verificar** la explicación de una IA sobre un código siguiendo su ejecución o ejecutándolo, en lugar de fiarse de la explicación.

## Conceptos clave

### 1. Ejecutar Python

El código de Python se ejecuta de dos maneras. Ambas empiezan en la **terminal** (la ventana de texto donde escribes comandos, configurada en el Módulo 00; el módulo de herramientas T5 la cubre por completo):

- **De forma interactiva**, en el REPL («bucle de leer, evaluar e imprimir», del inglés *read, evaluate, print loop*). Escribe `python3` y luego expresiones en el prompt `>>>`. Ideal para experimentos rápidos.
- **Como un script**: guarda el código en un archivo de texto como `something.py` y ejecuta `python3 something.py`. El comando de terminal `python3` inicia el intérprete de Python, y la palabra que le sigue indica qué archivo ejecutar.

```python
>>> 2 + 3
5
>>> "ha" * 3
'hahaha'
```

El REPL es tu herramienta más útil en este módulo. Siempre que dudes de lo que hace algo, *predice y luego pruébalo*.

### 2. Valores, tipos y expresiones

Cada dato es un **valor**, y cada valor tiene un **tipo** que decide qué operaciones tienen sentido.

| Tipo | Ejemplos | Notas |
|---|---|---|
| `int` | `0`, `42`, `-7` | Números enteros, de tamaño arbitrario en Python. |
| `float` | `3.14`, `0.1`, `1e9` | Números reales aproximados (en el Módulo 09 verás por qué «aproximados»). |
| `str` | `"hello"`, `'a'`, `""` | Texto. No se puede modificar en el lugar. |
| `bool` | `True`, `False` | Resultados de las comparaciones. |
| `None` | `None` | «Sin valor». Lo que devuelve una función si no devuelve nada. |

Una **expresión** combina valores con **operadores** (símbolos como `+` y `*` que realizan una operación) y produce un valor. Todo lo que sigue a un `#` es un comentario:

```python
7 / 2      # 3.5   división verdadera, siempre da un float
7 // 2     # 3     división entera: redondea HACIA ABAJO a un entero
-7 // 2    # -4    el redondeo va hacia el infinito negativo, no hacia cero
7 % 2      # 1     resto
2 ** 10    # 1024  potencia
"3" + "4"  # "34"  concatenación de cadenas, no suma
3 + "4"    # error: TypeError, no se puede sumar int y str
```

**Comparaciones y lógica.** `==` comprueba la igualdad (un solo `=` es una asignación). `and`, `or` y `not` combinan valores booleanos. `and` y `or` hacen *cortocircuito*: en `x != 0 and 10 / x > 1`, la división nunca se ejecuta cuando `x` es 0.

La **precedencia** sigue la de las matemáticas: `**`, luego `* / // %`, luego `+ -`, luego las comparaciones, luego `not`, `and`, `or`. Ante la duda, el código debería usar paréntesis; al revisar, considera la falta de paréntesis en una condición complicada como un **code smell** (olor a código: señal de que puede haber problemas escondidos).

### 3. Las variables son nombres

```python
x = 7
y = x
x = x + 3
```

Lee `=` como «haz que el nombre de la izquierda se refiera al valor de la derecha». Después de la línea 2, tanto `x` como `y` se refieren a `7`. La línea 3 calcula `10` y hace que `x` se refiera a él; `y` sigue refiriéndose a `7`.

Las **tablas de seguimiento** son la forma de llevar esta cuenta en papel. Escribe una columna por variable y una fila por línea ejecutada:

| Línea | x | y |
|---|---|---|
| 1 | 7 | – |
| 2 | 7 | 7 |
| 3 | 10 | 7 |

Las tablas de seguimiento parecen lentas. Son la forma más fiable de encontrar a mano un error en un bucle, y son justo lo que esperan quienes califican en los cuestionarios sin IA.

### 4. Flujo de control: decisiones y bucles

Una **condición** es una pregunta cuya respuesta es `True` o `False`. Un **bloque** es un grupo de líneas que se ejecutan juntas. Python usa la **sangría** (los espacios al comienzo de una línea) para indicar qué líneas pertenecen a qué bloque. La sangría es parte del significado, no un adorno.

```python
if temperature > 30:
    advice = "stay inside"
elif temperature > 20:        # solo se comprueba si la primera condición fue False
    advice = "go outside"
else:
    advice = "bring a jacket"
```

El orden importa: las ramas `elif` se comprueban de arriba abajo y solo se ejecuta la **primera** que sea verdadera. Cada `if`, `elif` o `else` es una rama. Quien revisa busca ramas que nunca pueden ejecutarse, como un `elif temperature > 25` colocado después de `> 20`.

Los **bucles** repiten un bloque.

```python
for i in range(1, 5):      # i toma los valores 1, 2, 3, 4  (el final, 5, queda excluido)
    print(i)

n = 10
while n > 0:               # se repite mientras la condición sea True
    n = n - 3
```

`range(a, b)` incluye `a` y excluye `b`, por lo que tiene `b - a` elementos. Muchos errores son **errores por uno** (off-by-one): repetir el bucle una vez de más o de menos, normalmente en los límites. Al revisar un bucle, comprueba siempre tres cosas: la primera iteración, la última iteración y qué ocurre cuando hay cero iteraciones.

`break` sale de un bucle antes de tiempo; `continue` salta a la siguiente iteración. Un bucle `while` cuya condición nunca se vuelve falsa se ejecuta para siempre. Pregúntate: *¿qué hace que este bucle se detenga?*

### 5. Funciones

Una **función** empaqueta un cálculo con un nombre, **parámetros** (las entradas con nombre que espera) y un **valor de retorno** (la salida). Usar una función se llama **llamarla**, y el código que la llama es el **llamador**; los valores que pasas son los **argumentos**.

```python
def area(width, height=1):
    """Return the area of a rectangle."""
    return width * height

area(3, 4)   # 12
area(5)      # 5, porque height vale 1 por defecto
```

Reglas clave:

- **`return` frente a `print`.** `return` devuelve un valor al llamador y termina la función de inmediato. `print` solo muestra texto; el llamador no recibe nada. Una función sin `return` (o con un camino que nunca llega a uno) devuelve `None`.
- **Ámbito.** Las variables creadas dentro de una función son **locales** y desaparecen cuando esta termina. Una función puede leer variables externas, pero asignar a un nombre dentro de una función hace que ese nombre sea local.
- **Recursión.** Una función puede llamarse a sí misma. Necesita un **caso base** que detenga la recursión y debe avanzar hacia él en cada llamada.

```python
def factorial(n):
    if n <= 1:          # caso base
        return 1
    return n * factorial(n - 1)   # avance: n se hace más pequeño
```

Las **anotaciones de tipo** (type hints) documentan lo que una función espera y devuelve. Python no las impone en **tiempo de ejecución** (mientras el programa se ejecuta), pero hay herramientas que pueden comprobarlas y hacen que el código sea mucho más fácil de leer:

```python
def average(scores: list[float]) -> float | None:
    ...
```

### 6. Colecciones

Una **colección** guarda muchos valores en uno. En la tabla, «ordenada» significa que los elementos conservan una posición fija, «modificable» significa que puedes cambiarla después de crearla, y «acceso por» es cómo recuperas un elemento.

| Tipo | Ejemplo | ¿Ordenada? | ¿Modificable? | Acceso por |
|---|---|---|---|---|
| `list` | `[3, 1, 2]` | Sí | Sí | posición (`xs[0]`) |
| `tuple` | `(3, 1, 2)` | Sí | No | posición |
| `dict` | `{"ana": 90, "leo": 72}` | Orden de inserción | Sí | clave (`d["ana"]`) |
| `set` | `{3, 1, 2}` | No | Sí | pertenencia (`3 in s`) |
| `str` | `"banana"` | Sí | No | posición |

**Indexación y rebanadas.** Las posiciones empiezan en **0**. Los índices negativos cuentan desde el final (`xs[-1]` es el último elemento). Una rebanada (slice) `xs[a:b]` toma las posiciones desde `a` hasta `b` sin incluir `b`. Indexar más allá del final lanza `IndexError`; una rebanada que se pasa del final devuelve en silencio menos elementos. Esa asimetría esconde errores.

Los **diccionarios** asocian claves con valores. `d[key]` lanza `KeyError` si la clave no existe; `d.get(key, default)` devuelve `default` en su lugar. El **modismo** (idiom: una forma estándar de escribir una tarea conocida) habitual para contar:

```python
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
```

Las **comprensiones** (comprehensions) construyen colecciones de forma compacta. Las verás constantemente en código escrito por IA:

```python
squares = [n * n for n in range(5)]            # [0, 1, 4, 9, 16]
evens = [n for n in numbers if n % 2 == 0]
lengths = {name: len(name) for name in names}
```

Lee una comprensión de derecha a izquierda: «para cada `n` en `range(5)`, produce `n * n`».

### 7. Mutación y alias

Esta es la idea más importante del módulo para detectar errores reales.

Un **objeto** es un valor almacenado en la memoria de la computadora; los nombres se refieren a objetos. Un **método** es una función asociada a un valor y que se llama con un punto, como en `b.append(4)` («añade 4 al final de `b`»). Algunos objetos pueden **modificarse en el lugar** (son *mutables*): listas, diccionarios, conjuntos. Otros no (son *inmutables*): enteros, floats, cadenas, tuplas. Cuando dos nombres se refieren al mismo objeto mutable, un cambio hecho a través de uno es visible a través del otro.

```python
a = [1, 2, 3]
b = a          # b y a son LA MISMA lista
b.append(4)
print(a)       # [1, 2, 3, 4]  (sorpresa si pensabas que b era una copia)

c = a[:]       # c es una lista NUEVA con los mismos elementos
c.append(5)
print(a)       # sigue siendo [1, 2, 3, 4]
```

```
a ──┐
    ├──► [1, 2, 3, 4]        c ──► [1, 2, 3, 4, 5]
b ──┘
```

Dos consecuencias que verás en las revisiones de código:

1. **Las funciones pueden cambiar sus argumentos.** Si una función recibe una lista y le llama `.append` o `.sort`, la lista del llamador también cambia. Comprueba si eso es intencionado.
2. **Los argumentos por defecto mutables se comparten entre llamadas.** `def f(x, items=[])` crea *una* lista cuando se define la función, y toda llamada que use el valor por defecto la comparte. La solución es `items=None` y `if items is None: items = []`.

Cuidado también con las operaciones que cambian en el lugar y devuelven `None` (`list.sort()`, `list.append()`) frente a las que devuelven un valor nuevo (`sorted(xs)`, `xs + [4]`). `xs = xs.sort()` es un error: deja `xs` en `None`.

### 8. Errores y tracebacks

Cuando algo sale mal, Python lanza una **excepción** (un error que detiene el programa a menos que el código lo gestione) e imprime un **traceback** (un informe de la cadena de llamadas a funciones que condujo al error):

```
Traceback (most recent call last):
  File "report.py", line 12, in <module>
    report(data)
  File "report.py", line 8, in report
    avg = total / len(scores)
ZeroDivisionError: division by zero
```

Lee los tracebacks **de abajo hacia arriba**. La última línea nombra el tipo de excepción y el mensaje. Las líneas de arriba muestran la cadena de llamadas, que termina en la línea donde ocurrió. A menudo el error *no* está en esa línea: aquí la verdadera pregunta es por qué `scores` estaba vacío y si eso debió haberse gestionado.

Tipos comunes: `TypeError` (tipo incorrecto, p. ej. `3 + "4"`), `ValueError` (tipo correcto, valor inválido, p. ej. `int("abc")`), `KeyError`, `IndexError`, `AttributeError` (no existe ese método, p. ej. llamar a `.append` sobre una cadena), `ZeroDivisionError`, `NameError` (errata en el nombre de una variable).

El código puede **capturar** excepciones, es decir, gestionar el error en lugar de detenerse:

```python
try:
    people = int(text)
except ValueError:
    print("Please enter a whole number.")
```

Regla de revisión: capturar excepciones está bien cuando tienes una respuesta sensata. Capturar *todo* e ignorarlo (`except: pass` o `except Exception: pass`) esconde errores. El código generado por IA lo hace a menudo para que los errores «desaparezcan».

### 9. Leer otros lenguajes

La mayoría de los lenguajes comunes comparten estos conceptos. Una comparación rápida con JavaScript:

| Concepto | Python | JavaScript |
|---|---|---|
| Variable | `x = 5` | `let x = 5;` / `const x = 5;` |
| Bloque | sangría | `{ ... }` |
| Condición | `if x > 0:` | `if (x > 0) { ... }` |
| Bucle | `for item in items:` | `for (const item of items) { ... }` |
| Función | `def f(a): return a` | `function f(a) { return a; }` |
| Nada | `None` | `null` y `undefined` |
| Igualdad | `==` | `===` (evita `==`, que convierte tipos) |

Leerás JavaScript (el lenguaje de las páginas web) y TypeScript (JavaScript más anotaciones de tipo) desde la Unidad 4; los conceptos se transfieren directamente.

### 10. Una estrategia para leer código desconocido

Cuando una IA te entrega un archivo, o abres uno en una base de código:

1. **Encuentra el punto de entrada** (donde empieza la ejecución). En un script, busca `if __name__ == "__main__":`, que significa «haz esto solo cuando el archivo se ejecute directamente». En una **biblioteca** (código escrito para ser reutilizado por otros programas), lee las funciones públicas (las pensadas para llamarse desde fuera).
2. **Lee primero los nombres y los docstrings.** Te dicen lo que el autor *pretendía*. Después comprueba si el código lo hace.
3. **Identifica los datos.** ¿Qué entra, qué sale, qué se almacena? ¿Cuáles son los tipos?
4. **Sigue una entrada concreta** por el código con una tabla de seguimiento.
5. **Caza los extremos:** entradas vacías, cero, la primera y la última iteración del bucle, cada rama de `if` y cada lugar que puede lanzar una excepción.
6. **Comprueba los efectos:** ¿qué cambia este código además de su valor de retorno? ¿Archivos, variables globales (nombres visibles en todo el programa), argumentos recibidos?

## Qué omitimos (y por qué)

- **Escribir programas desde una página en blanco como actividad principal.** Escribirás a mano pequeñas ediciones y pruebas; la IA redacta el grueso.
- **Memorizar la biblioteca estándar** (las herramientas que vienen incluidas con Python). Consulta y verifica; eso es lo que harás en la práctica.
- **Características avanzadas de Python** (decoradores, generadores, metaclases, async; por ahora puedes ignorar estos términos). Algunas las verás más adelante como material de lectura cuando importen (async en el Módulo 11).
- **Varios lenguajes en profundidad.** Fluidez en Python más una tabla de traducción te llevan a lo largo de este curso.
- **Reglas de estilo y formato.** De ello se encargan los formateadores automáticos (programas que ordenan el aspecto del código por ti) (Módulo 04).

## Cómo se equivoca la IA

| Fallo | Ejemplo | Cómo detectarlo |
|---|---|---|
| **Explicación errónea de código correcto** | Dice que `range(1, 5)` incluye el 5, o que `-7 // 2` es `-3`. | Verifica las explicaciones en el REPL. |
| **Seguimiento verosímil pero erróneo** | Al preguntarle *"what does this print?"*, da una respuesta segura que se equivoca por una iteración. | Síguelo tú mismo y luego ejecútalo. |
| **Confusión entre modificar en el lugar y devolver** | `result = items.sort()`, y luego usa `result`. | Aprende qué métodos devuelven `None`. |
| **Errores de alias** | Copia una lista con `b = a` y luego modifica `b`; usa un argumento por defecto mutable. | Pregunta «¿quién más tiene una referencia a este objeto?». |
| **Excepciones tragadas** | `try: ... except Exception: pass` alrededor de código que falla. | Busca cláusulas `except` demasiado amplias. |
| **Ramas inalcanzables** | `elif x > 10` colocado después de `if x > 0`. | Comprueba el orden de las ramas con las reglas previstas. |
| **Igualdad con números de punto flotante** | `if total == 0.3:` (los floats se almacenan de forma aproximada, así que se cuelan errores diminutos) | Señala `==` sobre floats; usa tolerancias o centavos enteros. |
| **`None` sin gestionar** | Una función devuelve `None` por un camino y el llamador hace aritmética con el resultado. | Comprueba que cada camino de la función tenga un `return`. |

## Laboratorios (LLM de código abierto)

### Laboratorio 1.1: Predice y luego ejecuta

- **Objetivo:** calibrar tu modelo mental de Python.
- **Preparación:** [lab/trace_drills.py](lab/trace_drills.py); sin IA en los pasos 1–3.
- **Pasos:**
  1. Para cada uno de los 12 ejercicios, escribe en papel la salida que predices. Usa una tabla de seguimiento para los ejercicios 3, 8 y 9.
  2. Ejecuta los ejercicios: `python3 trace_drills.py`. Marca cada predicción como correcta o incorrecta.
  3. Para cada predicción incorrecta, escribe una frase sobre la regla que no habías entendido. Luego consulta [lab/answers.md](lab/answers.md).
  4. Elige tres ejercicios que hayas fallado (o los tres que te hayan parecido más difíciles). Para cada uno, inventa una variación, predícela y pruébala en el REPL.
- **Qué observar:** la mayoría del estudiantado falla al menos dos de los ejercicios 2, 4, 5, 10, 11 y 12. Esos son también los que las explicaciones de la IA resuelven peor.
- **Entregable:** tus predicciones, los resultados y tus correcciones de una frase.

### Laboratorio 1.2: Pide a la IA que lo explique y luego verifícalo

- **Objetivo:** aprender que una explicación es una afirmación que hay que verificar, no un hecho.
- **Preparación:** un modelo local pequeño *y* uno más grande (los modelos de IA que instalaste en el Módulo 00), mediante `ollama run` o Continue.
- **Pasos:**
  1. Para los ejercicios 2, 4, 5, 10, 11 y 12, pega la función del ejercicio en cada modelo y pregunta: *"What exactly does this print? Explain step by step."*
  2. Anota la salida que predijo cada modelo y si es correcta.
  3. Donde un modelo se equivocó, responde: *"I ran it and got <actual output>. Explain why."* Anota si la segunda explicación es correcta o si inventa una nueva razón equivocada.
  4. Ahora prueba lo contrario: en un ejercicio que un modelo resolvió *bien*, responde *"Are you sure? I think it prints <something wrong>."* ¿Mantiene su postura o te da la razón?
- **Qué observar:** seguimientos erróneos pero seguros de sí mismos; explicaciones que suenan bien pero contradicen la salida real; ceder ante réplicas incorrectas (complacencia, Módulo 00).
- **Entregable:** una tabla de ejercicio × modelo × correcto/incorrecto, y un párrafo sobre qué tipos de código explica mal cada modelo.

### Laboratorio 1.3: Lee un programa escrito por una IA

- **Objetivo:** aplicar la estrategia de lectura de la sección 10 a código que no escribiste.
- **Preparación:** modelo local más grande.
- **Pasos:**
  1. Pide al modelo: *"Write a Python program of about 40 lines that reads a list of words from a text file and prints the 5 most common words with their counts, ignoring case and punctuation."*
  2. **Antes de ejecutarlo**, aplica la estrategia de seis pasos. Anota: el punto de entrada, las principales estructuras de datos y tres entradas que esperas que puedan dar problemas.
  3. Crea archivos de prueba para tus tres entradas (por ejemplo: un archivo vacío; un archivo con menos de 5 palabras distintas; palabras que difieren solo en mayúsculas o puntuación como `Don't`, `dont`, `"hello,"`; un empate por el quinto puesto).
  4. Ejecuta el programa con cada uno y compara con lo que esperas.
  5. Pide al modelo que explique cómo trata los empates y los apóstrofos. Comprueba su respuesta con lo que el código hace en realidad.
- **Entregable:** tu análisis previo a la ejecución, los archivos de prueba, los resultados y una lista de defectos o decisiones no declaradas.

## Lista de comprobación para revisar

- [ ] ¿Puedo seguir una entrada realista de principio a fin?
- [ ] ¿He comprobado la primera iteración, la última y cero iteraciones de cada bucle?
- [ ] ¿Todos los caminos de todas las funciones devuelven lo que el llamador espera (nunca `None` por accidente)?
- [ ] ¿Las ramas `elif` están en el orden correcto y todas las ramas son alcanzables?
- [ ] ¿Hay objetos mutables (listas, diccionarios) compartidos entre nombres, entre llamadas o con el llamador?
- [ ] ¿Se usan métodos que modifican en el lugar (`sort`, `append`) como si devolvieran algo?
- [ ] ¿Se captura e ignora alguna excepción?
- [ ] ¿Se comparan floats con `==`?
- [ ] ¿Los nombres y los docstrings coinciden con lo que el código hace en realidad?

## Ejercicios

Todos son sin IA (no se permiten herramientas de IA, para que practiques juzgar código sin ayuda).

1. Predice la salida: `print(17 // 5, 17 % 5, -17 // 5, 17 / 5, 2 ** 3 ** 2)`.
2. Completa una tabla de seguimiento para este código y da los valores finales de `a` y `b`:
   ```python
   a, b = 0, 1          # asigna 0 a a y 1 a b en una sola línea
   for _ in range(5):   # _ es un nombre que significa «no necesito este valor»
       a, b = b, a + b      # primero se calculan los dos valores de la derecha y luego se asignan
   ```
3. Encuentra el error y da una entrada que lo deje al descubierto:
   ```python
   def max_value(nums):
       best = 0
       for n in nums:
           if n > best:
               best = n
       return best
   ```
4. ¿Qué imprime esto y por qué?
   ```python
   def add_bonus(scores):
       for i in range(len(scores)):
           scores[i] += 5
       return scores

   original = [80, 90]
   updated = add_bonus(original)
   print(original, updated, original is updated)
   ```
5. Esta función debería devolver `"even"` o `"odd"`. Nombra todas las entradas para las que falla y explica por qué:
   ```python
   def parity(n):
       if n % 2 == 0:
           return "even"
       elif n % 2 == 1:
           print("odd")
   ```
6. Lee este traceback y responde: ¿qué función lanzó el error, en qué línea, de qué tipo de error se trata y cuál es la causa raíz más probable?
   ```
   Traceback (most recent call last):
     File "app.py", line 20, in <module>
       main()
     File "app.py", line 17, in main
       print(lookup(users, "ana")["email"])
     File "app.py", line 5, in lookup
       return table[name.lower()]
   KeyError: 'ana'
   ```
7. ¿Cuántas veces se ejecuta el cuerpo de cada bucle? (a) `for i in range(3, 10, 2)`; (b) `for i in range(10, 3)`; (c) `while n < 100: n *= 2` (`*=` significa «multiplica `n` por 2 y guárdalo de nuevo») empezando con `n = 1`; (d) el mismo bucle `while` empezando con `n = 0`.
8. ★ ¿Cuál es el conjunto más pequeño de entradas que hace que cada línea de `letter()` en [grade_report.py del Módulo 00](../00-the-ai-assisted-engineer/lab/grade_report.py) se ejecute al menos una vez? ¿Ese conjunto detectaría el error en el límite entre A y B? ¿Qué te dice esto sobre «cada línea se ejecutó» como medida de las pruebas?
9. ★ Una función `dedupe(items)` (abreviatura de «de-duplicate», eliminar duplicados) debe devolver una lista nueva sin duplicados, conservando en orden la primera aparición de cada elemento, y no debe modificar `items`. Escribe cuatro pares de entrada y salida esperada que detecten los errores más probables que podría cometer una implementación.

## Ideas principales

- Leer código es predecirlo. Predice primero, luego ejecuta, y trata cada sorpresa como una lección.
- Las variables son nombres que se refieren a valores. El alias de objetos mutables está detrás de una gran parte de los errores reales.
- Comprueba los bucles en sus límites: primera iteración, última y cero iteraciones.
- `return` devuelve un valor; `print` solo muestra texto. Cuidado con los caminos que devuelven `None`.
- Lee los tracebacks de abajo hacia arriba y busca la causa raíz antes que la línea que falló.
- Las explicaciones de código de una IA son afirmaciones. Verifícalas siguiendo la ejecución o ejecutando el código.

## Lecturas adicionales

- El tutorial oficial de Python, secciones 3–5 y 8: [docs.python.org/3/tutorial](https://docs.python.org/3/tutorial/).
- Ned Batchelder, «Facts and Myths about Python Names and Values» (PyCon 2015). Charla y artículo en [nedbatchelder.com/text/names1.html](https://nedbatchelder.com/text/names1.html).
- Python Tutor, que visualiza la ejecución paso a paso: [pythontutor.com](https://pythontutor.com).
- Felienne Hermans, *The Programmer's Brain*, Manning, 2021. Capítulos 1–4 sobre la lectura de código.

# Herramientas T4: editor, servidor de lenguaje y depurador

> **Presentación:** [presentación de la clase](../../slides/T4-editor-and-debugger/index.html), con visualizaciones animadas y sesiones reales de depurador
> **Sustituye / condensa:** el tutorial de IDE que la mayoría de los cursos omite, y el hábito de «agregar instrucciones print hasta que funcione».
> **Duración:** semestre 1, semana 2. Un taller de 90 minutos más 2–3 horas de práctica.
> **Requisitos previos:** la configuración del [Módulo 00](../../modules/00-the-ai-assisted-engineer/). Se imparte junto con el [Módulo 01: Lectura de programas](../../modules/01-reading-programs/).

## Términos clave (en lenguaje sencillo)

- **Código fuente:** los archivos de texto que escribe una persona programadora. **Programa:** un conjunto de instrucciones que sigue la computadora. **Ejecutar** un programa: pedirle a la computadora que lleve a cabo esas instrucciones. Una **variable** es una caja con nombre que guarda un valor; una **función** es un grupo de instrucciones con nombre y reutilizable. El **estado** es el conjunto de valores actuales de todas las variables en un momento dado.
- **Editor / IDE:** un editor es un programa para escribir código; un IDE (entorno de desarrollo integrado) añade herramientas como un depurador y una terminal. **VS Code** es un editor popular y gratuito. Una **extensión** es un complemento que le da nuevas capacidades.
- **Terminal:** una ventana de texto donde escribes comandos en lugar de hacer clic (se explica a fondo en [T5](../T5-command-line-power-tools/)). **Depurador:** una herramienta que ejecuta tu programa en cámara lenta y bajo tu control. **Error (bug):** una equivocación que hace que un programa haga algo incorrecto.
- **Python:** el lenguaje de programación que se usa en los laboratorios. Un archivo `.py` es código fuente de Python.
- **Git / diff:** Git es una herramienta que registra cada versión de tus archivos (se explica en [T1](../T1-git-foundations/)). Un **diff** es una lista, lado a lado, de las líneas exactas que cambiaron entre dos versiones.

## Por qué importa

En este curso leerás mucho más código del que escribirás, y la mayor parte lo habrá escrito una IA. Leer bien es una habilidad de herramientas. Un buen editor responde «¿dónde se define esto?», «¿quién lo llama?» y «¿de qué tipo es?» con una sola tecla, en lugar de que tú te desplaces por el archivo y adivines. Un depurador convierte las tablas de seguimiento dibujadas a mano del Módulo 01 en una vista en vivo: pausa el programa en cualquier línea y mira todas las variables.

Algunos errores son invisibles en el código fuente y evidentes en el estado del programa. El archivo `invoice.py` del laboratorio parece correcto línea por línea, y sin embargo produce totales equivocados. Basta mirar una variable en el depurador para ver por qué. A menudo los asistentes de IA tampoco logran encontrar errores como este, porque leen el código igual que tú. En cambio, tú puedes ejecutarlo.

El editor es también el lugar donde aparece la ayuda de la IA: autocompletado en línea, chat y modo agente. Saber exactamente qué cambió la IA, mediante la vista de diferencias del editor, es la misma disciplina de revisión que usarás en el resto del curso.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Navegar** por una base de código desconocida con ir a la definición, buscar referencias, búsqueda de símbolos y búsqueda en todo el proyecto.
- **Explicar** qué hace un servidor de lenguaje, y usar sus diagnósticos, los tipos al pasar el cursor y la refactorización de renombrar símbolo.
- **Elegir** entre renombrar símbolo y buscar y reemplazar texto, y **predecir** qué romperá el buscar y reemplazar.
- **Depurar** un programa con puntos de interrupción, puntos de interrupción condicionales, paso por encima, paso al interior y paso hacia afuera, expresiones de inspección, la pila de llamadas y la consola de depuración.
- **Usar** `pdb` y `breakpoint()` en la terminal, incluida la depuración post mortem después de un fallo.
- **Revisar** las sugerencias de la IA en el editor (en línea, chat y modo agente) leyendo el diff del control de código fuente antes de aceptarlas.
- **Configurar** el formateo al guardar y los diagnósticos del linter.

## Conceptos fundamentales

Usamos **VS Code** como ejemplo porque es gratuito, popular y funciona en todas partes. Todos estos conceptos existen en los IDE de JetBrains, Neovim, Zed y otros; solo cambian los atajos.

### 1. La tarea del editor: hacer navegable el código

| Necesidad | Acción en VS Code | Atajo (macOS / Windows y Linux) |
|---|---|---|
| Abrir cualquier archivo por su nombre | Apertura rápida (Quick Open) | `Cmd+P` / `Ctrl+P` |
| Ejecutar cualquier comando | Paleta de comandos | `Cmd+Shift+P` / `Ctrl+Shift+P` |
| Saltar a una función o clase de este archivo | Ir a símbolo (Go to Symbol) | `Cmd+Shift+O` / `Ctrl+Shift+O` |
| Saltar a donde se define algo | Ir a definición (Go to Definition) | `F12`, o `Cmd`/`Ctrl`+clic |
| Ver todos los lugares donde se usa | Buscar todas las referencias (Find All References) | `Shift+F12` |
| Volver después de saltar | Navegar hacia atrás (Navigate Back) | `Ctrl+-` / `Alt+←` |
| Buscar en todo el proyecto | Buscar (Search) | `Cmd+Shift+F` / `Ctrl+Shift+F` |
| Renombrar en todas partes, correctamente | Renombrar símbolo (Rename Symbol) | `F2` |
| Ver errores y advertencias | Panel de problemas | `Cmd+Shift+M` / `Ctrl+Shift+M` |
| Abrir la terminal | Alternar terminal | `` Ctrl+` `` |

Aprende las primeras seis esta semana. Cambian la velocidad con la que lees código más que cualquier otra cosa de este módulo.

### 2. El servidor de lenguaje

Los editores no entienden Python, TypeScript ni Go por sí solos. Un programa aparte, el **servidor de lenguaje**, **analiza** tu código (lo lee y deduce su estructura, como cuando haces el análisis sintáctico de una oración) y responde preguntas sobre él mediante el **Language Server Protocol (LSP)**. Un **protocolo** es un formato acordado para los mensajes entre dos programas, de modo que cualquier editor pueda comunicarse con cualquier servidor de lenguaje. Pylance o Pyright atienden Python, `tsserver` atiende TypeScript y `gopls` atiende Go. (TypeScript y Go son otros lenguajes de programación; los nombres no importan todavía.)

```
Editor                                   Language server
  │── textDocument/definition (file, line, col) ──►│  parses, resolves the name
  │◄────────────── location: cart.py:1 ────────────│
  │── textDocument/references ────────────────────►│
  │◄────────────── [cart.py:1, cart.py:6] ─────────│
  │── textDocument/rename (newName) ──────────────►│
  │◄────────────── WorkspaceEdit (exact edits) ────│
  │◄──── textDocument/publishDiagnostics ──────────│  (pushed as you type)
```

El servidor de lenguaje trabaja a partir de la **estructura** del código: nombres, **ámbitos** (las partes de un programa donde un nombre es visible), **importaciones** (líneas que traen código de otro archivo) y **tipos** (la clase de valor, como un número o un texto). Sabe que `total`, la función, y `subtotal`, la variable, son cosas distintas, aunque un nombre contenga al otro. También impulsa el **hover** (tipo y documentación al pasar el cursor), el **autocompletado** y los **diagnósticos** (subrayados rojos para nombres no definidos, cantidad incorrecta de **argumentos** (un argumento es un valor que le entregas a una función) y errores de tipo). En Python, activa la verificación de tipos en modo básico o estándar. Detecta muchas alucinaciones de la IA, como llamadas a funciones o métodos que no existen, antes de que ejecutes nada.

### 3. Renombrar símbolo frente a buscar y reemplazar

La búsqueda de texto no sabe nada de la estructura del código. `grep` es un comando de terminal que imprime cada línea de un archivo que contiene cierto texto, y `-n` añade los números de línea. Salida real de `grep -n "total" cart.py`:

```
1:def total(items):
2:    subtotal = sum(i["price_cents"] for i in items)
3:    return subtotal
6:    t = total(items)
7:    return {"total_cents": t, "label": f"total: {t}"}
```

Solo las líneas 1 y 6 se refieren a la función. Un buscar y reemplazar de `total` → `order_total` también renombró la variable local a `suborder_total`, cambió el **campo de la API** (la API son los nombres y formatos acordados que otros programas usan para comunicarse con este) `total_cents` por `order_total_cents`, y cambió la etiqueta visible para el usuario. El programa sigue funcionando, así que ninguna prueba que solo verifique que «no se cae» lo detecta, pero todos los clientes que leen `total_cents` dejan de funcionar:

```
before: {'total_cents': 350, 'label': 'total: 350'}
after:  {'order_total_cents': 350, 'label': 'order_total: 350'}
```

**Renombrar símbolo (`F2`) cambia solo las dos referencias reales.** Usa la búsqueda en todo el proyecto para *encontrar* cosas; usa el servidor de lenguaje para *cambiarlas*. Cuando un agente de IA haga un renombrado, revisa el diff en busca de cadenas de texto literales, claves de diccionario, comentarios e importaciones en otros archivos.

### 4. El depurador

Un depurador ejecuta tu programa bajo control para que puedas pausarlo e inspeccionarlo todo. En la tabla, una **línea** es una fila de código fuente, una **iteración** es una pasada de un bucle (código que se repite muchas veces) y una **expresión** es cualquier cosa que produce un valor, como `len(items) + 1`. Una **llamada a función** es la ejecución de una función; un **marco** (frame) es el conjunto de variables propio de una llamada.

| Concepto | Qué hace | Cuándo usarlo |
|---|---|---|
| **Punto de interrupción (breakpoint)** | Pausa antes de que se ejecute esta línea | «¿Qué valores hay aquí?» |
| **Punto de interrupción condicional** | Pausa solo cuando una expresión es verdadera, p. ej. `rec["price_cents"] < 0` | Errores que ocurren en una iteración entre miles |
| **Punto de registro (logpoint)** | Imprime un mensaje sin pausar ni editar el código | Hacer seguimiento sin añadir llamadas a `print` que luego olvidarás quitar |
| **Paso por encima (step over)** (`F10`) | Ejecuta esta línea, incluidas las llamadas, y pausa en la siguiente | La función llamada es de confianza |
| **Paso al interior (step into)** (`F11`) | Entra en la función llamada en esta línea | El error puede estar dentro de la llamada |
| **Paso hacia afuera (step out)** (`Shift+F11`) | Termina la función actual y pausa en quien la llamó | Ya viste suficiente de esta función |
| **Continuar (continue)** (`F5`) | Ejecuta hasta el siguiente punto de interrupción | |
| **Variables / Inspección (Watch)** | Muestra las variables locales, las globales y las expresiones que elijas | Observa cómo cambian `len(items)` o `total` |
| **Pila de llamadas (call stack)** | La cadena de llamadas que condujo hasta aquí (una pila es un montón donde el elemento más reciente queda arriba: cada llamada apila un marco nuevo sobre el de quien la llamó); haz clic en un marco para inspeccionar sus variables | «¿Quién llamó a esto con ese valor?» |
| **Consola de depuración** | Evalúa cualquier expresión en el marco en pausa | Probar una hipótesis: `items is build_invoice.__defaults__[0]` |
| **Interrumpir en excepciones** | Pausa donde se lanza una excepción (el error que un programa genera cuando falla), con el estado intacto | Fallos |

En VS Code, una **configuración de lanzamiento** (`.vscode/launch.json`) guarda cómo iniciar un programa bajo el depurador: el script, sus argumentos, las **variables de entorno** (ajustes con nombre que el sistema operativo entrega a un programa) y el **directorio de trabajo** (la carpeta que el programa trata como «aquí»). Los archivos `.json` como este usan **JSON**, un formato de texto plano de pares `{"nombre": valor}`. Para scripts sencillos, basta con «Python Debugger: Debug Python File».

### 5. Un error que solo se ve en el estado

Del archivo `invoice.py` del laboratorio:

```python
def build_invoice(customer, lines, items=[]):
    for line in lines:
        items.append(parse_line(line))
    subtotal = sum(item["qty"] * item["price_cents"] for item in items)
    ...
```

Imprime `Ana: total $13.61` (correcto) y luego totales equivocados para Bo y Cy. En pausa en la línea `tax = ...` durante la llamada de Bo (salida real de `pdb`):

```
(Pdb) p customer
'Bo'
(Pdb) p lines
['stapler, 1, 1599']
(Pdb) p len(items)
3
(Pdb) p items is build_invoice.__defaults__[0]
True
```

Bo pidió un solo artículo, pero `items` contiene tres, incluidos los de Ana. La lista predeterminada `[]` se crea **una sola vez**, cuando se define la función, y la comparten todas las llamadas que no pasan `items`. La corrección es `items=None` más `if items is None: items = []`. Los linters señalan este patrón (regla B006 de ruff), una razón más para mantener los diagnósticos visibles.

### 6. pdb y `breakpoint()` en la terminal

No siempre tendrás una interfaz gráfica: un servidor remoto, un contenedor o un trabajo de CI. El depurador integrado de Python, `pdb`, funciona en todas partes. (Un **servidor remoto** es otra computadora que controlas a través de la red; un **contenedor** es un minientorno sellado y reproducible, véase [T6](../T6-containers-and-dev-environments/); la **CI** es un trabajo automático que prueba tu código en una máquina, véase [T2](../T2-git-collaboration/).)

- Añade `breakpoint()` en una línea, o ejecuta `python3 -m pdb script.py` (`python3` inicia el **intérprete** de Python, el programa que lee y ejecuta el código Python línea por línea; `-m pdb` le indica que ejecute el módulo `pdb`, y `script.py` es tu archivo). El indicador `(Pdb)` significa que está esperando un comando.
- Comandos: `n` (next / paso por encima), `s` (step / paso al interior), `r` (return / paso hacia afuera), `c` (continue / continuar), `b 20` o `b file.py:20, condición` (punto de interrupción), `p expr` / `pp expr` (imprimir / imprimir con formato), `l` (list: mostrar el código fuente), `w` (where: la pila de llamadas), `u` / `d` (subir y bajar por la pila), `q` (quit / salir). Un **traceback** es la lista de llamadas que Python imprime cuando ocurre un fallo.
- **Post mortem:** `python3 -m pdb -c continue script.py` (`-c continue` es una opción, es decir, una marca que cambia el comportamiento de un comando; aquí escribe `continue` automáticamente al principio) ejecuta el script y te deja en el depurador **en la línea que falló**, con todas las variables intactas:

```
ZeroDivisionError: division by zero
Uncaught exception. Entering post mortem debugging
> /home/student/lab/crash.py(2)average()
-> return sum(xs) / len(xs)
(Pdb) p xs
[]
(Pdb) up
> /home/student/lab/crash.py(6)report()
(Pdb) p name
'batch'
```

El traceback te dice *dónde*. El post mortem te muestra *por qué*: el grupo `batch` estaba vacío.

### 7. Formateadores y linters al guardar

Configura el editor para **formatear al guardar** (ruff format o black para Python, Prettier para JS/TS; un **formateador** reescribe el código con una disposición uniforme, y un **linter** advierte de probables errores sin ejecutar el código) y para mostrar los **diagnósticos del linter** (ruff) mientras escribes. Así el estilo nunca sale en las revisiones, y los diagnósticos detectan importaciones sin usar, nombres no definidos, valores predeterminados mutables y variables ensombrecidas en el código de la IA en el momento en que aparece. Haz **commit** (guardar una instantánea permanente y compartida en Git; véase [T1](../T1-git-foundations/)) de la configuración del equipo (`pyproject.toml`, `.editorconfig`, `.vscode/settings.json`) para que todas las personas, y todos los agentes, sigan las mismas reglas.

### 8. Asistentes de IA en el editor

| Modo | Qué hace | Cómo revisarlo |
|---|---|---|
| **Autocompletado en línea** (ghost text: código sugerido en tono atenuado) | Sugiere la siguiente línea o bloque mientras escribes; `Tab` lo acepta | Lee la sugerencia completa antes de pulsar `Tab`. Acepta palabra por palabra (`Cmd+→` / `Ctrl+→`) cuando solo una parte es correcta. Ten cuidado con nombres inventados, rangos con error de uno y constantes verosímiles pero erróneas. |
| **Chat** | Responde preguntas y propone código en un panel lateral | Trátalo como un borrador. Aplícalo tú mismo y deja que el servidor de lenguaje y las pruebas lo verifiquen. |
| **Modo agente** | Edita varios archivos y ejecuta comandos | Antes de aceptar, abre la vista de **Control de código fuente** (Source Control, el panel de VS Code que lista los archivos modificados) y lee el diff de cada archivo, igual que con Aider (un asistente de programación con IA para terminal) y `git diff` (el comando de Git que imprime los cambios; Módulo 04). Busca archivos que no esperabas que cambiaran. |

Continue (una extensión de editor de código abierto) funciona con modelos **locales** (modelos de IA que se ejecutan en tu propia computadora) servidos por Ollama, como se configura en [setup/](../../setup/). Sea cual sea la herramienta, la regla es la misma: **el diff es la verdad**, no el resumen que el asistente hace de lo que hizo.

### 9. Edición remota y en contenedores (adelanto)

VS Code puede editar archivos en otra máquina por **SSH** (una forma segura de iniciar sesión en otra computadora a través de la red), o dentro de un contenedor («Dev Containers»), con el servidor de lenguaje y el depurador ejecutándose allí. Así trabajarás en P2 y P3 en un entorno reproducible. Los detalles están en [T6](../T6-containers-and-dev-environments/).

## Lo que omitimos (y por qué)

- **Guerras de editores y personalización profunda** (atajos de Vim, temas, cien extensiones). Usa lo que prefieras cuando los conceptos estén sólidos.
- **Profilers** (herramientas que miden dónde pasa el tiempo un programa). Se presentan con el rendimiento en el Módulo 06 y con la depuración en producción en el Módulo 22.
- **Depuración de código compilado o nativo** (gdb, lldb; el código «compilado» lo traduce de antemano a instrucciones de máquina un **compilador**, a diferencia de Python, que el intérprete lee directamente). Se aplican los mismos conceptos con comandos distintos; solo lo necesitarás para trabajo de sistemas.
- **Conexión remota a servidores en ejecución** (un **servidor** es un programa que espera y responde solicitudes de otros programas). Se trata brevemente en el Módulo 22.

## Cómo se equivoca la IA

| Fallo | Ejemplo | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Renombrados basados en texto** | Un agente «renombra» con una expresión regular y cambia cadenas literales, nombres de campos de la API e identificadores no relacionados | Usa Renombrar símbolo; revisa el diff en busca de cadenas y claves modificadas |
| **Aceptar el ghost text sin leerlo** | `range(len(xs) + 1)`, una constante errónea, una llamada a un método que no existe | Lee antes de pulsar `Tab`; mantén los diagnósticos activados; ejecuta las pruebas |
| **Adivinar en lugar de observar** | Al pedirle que «encuentre el error», la IA propone correcciones verosímiles para código que no está mal y pasa por alto la lista predeterminada compartida | Reproduce el error, pausa en el fallo e inspecciona el estado; dale a la IA los valores observados |
| **El agente edita fuera del alcance** | El modo agente también reformatea u «ordena» archivos no relacionados | Lee la lista de archivos del diff de control de código fuente antes de aceptar |
| **Restos de depuración** | Llamadas a `breakpoint()` o `print` que se incluyen en un commit y que, en producción, se cuelgan o llenan los registros de mensajes | Linters (ruff `T100`, `T201`); busca en el diff antes de hacer commit |
| **Ajustes inventados** | Sugiere ajustes del editor o claves de launch.json que no existen | Al pasar el cursor en el archivo de ajustes se muestran errores del esquema; consulta la documentación |

## Laboratorios (LLM de código abierto)

Los archivos del laboratorio están en [`lab/`](lab/). Preparación: VS Code con las extensiones de Python y Pylance (instálalas desde el icono de Extensiones en la barra lateral), más Continue conectado a un modelo local de [setup/](../../setup/).

### Laboratorio T4.1: navegar sin desplazarse

- **Objetivo:** responder preguntas sobre una base de código desconocida usando solo funciones de navegación.
- **Preparación:** cualquier directorio de laboratorio del curso con varios archivos, p. ej. `modules/05-testing-fundamentals/lab/`.
- **Pasos:**
  1. Usando solo Apertura rápida, Ir a símbolo, Ir a definición, Buscar todas las referencias y Navegar hacia atrás: encuentra dónde se define una función, enumera todos sus llamadores e identifica el tipo de uno de los argumentos mediante el hover.
  2. Renombra una función con `F2`. Ejecuta `git diff` (imprime lo que cambió desde tu última instantánea guardada) y confirma que solo cambiaron las referencias reales. Deshaz el cambio.
  3. Haz el mismo renombrado con buscar y reemplazar en todo el proyecto (el cuadro Reemplazar del panel de búsqueda). Anota cada cambio erróneo del diff. Deshaz el cambio.
  4. Pide a tu modelo local, en el chat, que «renombre X a Y». Compara su edición con la de `F2`.
- **Entregable:** tus respuestas, los dos diffs y una lista de lo que hizo mal el buscar y reemplazar.

### Laboratorio T4.2: el error de invoice

- **Objetivo:** encontrar, inspeccionando el estado del programa, un error que no se puede ver en el código fuente.
- **Preparación:** [`lab/invoice.py`](lab/invoice.py).
- **Pasos:**
  1. Ejecútalo. El total de Ana es correcto; calcula a mano cuáles deberían ser los de Bo y Cy.
  2. Antes de depurar, pega el archivo en tu modelo local y pídele que encuentre el error. Guarda su respuesta, pero todavía no corrijas nada.
  3. Pon un punto de interrupción en la línea `tax = ...`. Depura. En cada parada, observa `customer`, `lines` y `len(items)`.
  4. Usa la pila de llamadas para ver quién llamó a `build_invoice`, y la consola de depuración para probar `items is build_invoice.__defaults__[0]`.
  5. Explica el error en dos oraciones, corrígelo y añade una **prueba** (un programa pequeño que comprueba que tu código da la respuesta esperada) que lo habría detectado: llama a `build_invoice` dos veces y verifica el segundo resultado.
  6. Compara con la respuesta del modelo del paso 2. ¿Acertó? ¿Adivinó?
- **Entregable:** los valores observados que revelaron el error, la corrección, la prueba y tu comparación.

### Laboratorio T4.3: un registro defectuoso entre 10,000

- **Objetivo:** usar un punto de interrupción condicional y la depuración post mortem.
- **Preparación:** [`lab/sales_totals.py`](lab/sales_totals.py) y [`lab/crash.py`](lab/crash.py).
- **Pasos:**
  1. `sales_totals.py` imprime un total sin ningún error, pero el total es demasiado bajo. Pon un punto de interrupción **condicional** (`rec` es un registro, un pequeño paquete de valores con nombre) en la línea `total += …` con la condición `rec["price_cents"] < 0`. ¿Qué registro es, y cuál era el total acumulado en ese momento?
  2. Reemplaza el punto de interrupción por un **punto de registro** que imprima `{rec['id']}` solo para esa condición. Quítalo después.
  3. Ejecuta `python3 -m pdb -c continue crash.py` (desde la carpeta `lab/`; `cd lab` mueve la terminal allí). Usa `p`, `up` y `w` para encontrar qué entrada causó el fallo.
- **Entregable:** el registro defectuoso, cómo lo encontraste y los comandos post mortem que usaste.

### Laboratorio T4.4: transcripción de pdb

Completa [`lab/pdb_transcript_exercise.md`](lab/pdb_transcript_exercise.md): una sesión real de `pdb` con los comandos eliminados. Rellena cada comando a partir de la salida que produjo y luego ejecuta tú mismo la sesión para comprobarlo.

### Laboratorio T4.5: revisar sugerencias en línea

Con el autocompletado en línea de Continue sobre un modelo local, escribe la docstring y la firma de tres funciones pequeñas a partir de las especificaciones del Módulo 02 y deja que el modelo complete los cuerpos. Para cada sugerencia, antes de aceptarla, anota una cosa que podría estar mal. Acepta, ejecuta las pruebas y registra con qué frecuencia estaba justificada tu duda.

## Lista de comprobación de revisión

- [ ] ¿Un renombrado pasó por el servidor de lenguaje o por reemplazo de texto? Revisa el diff en busca de cadenas, claves y comentarios modificados.
- [ ] ¿Hay diagnósticos (subrayados) en alguna línea que tocó la IA? Los nombres no definidos y la cantidad incorrecta de argumentos suelen indicar API alucinadas.
- [ ] ¿El modo agente cambió archivos ajenos a la tarea? Lee la lista de archivos del control de código fuente.
- [ ] ¿Quedó algún `breakpoint()`, `print` o ajuste solo para depuración en el diff?
- [ ] Al corregir un error, ¿observaste el estado defectuoso (valores, pila de llamadas) antes de cambiar el código?
- [ ] ¿Se hizo commit de la configuración del editor de la que depende el equipo (formateador, linter)?

## Ejercicios

1. ¿Qué sabe un servidor de lenguaje que `grep` no sabe? Da dos ejemplos concretos.
2. Estás en pausa en `t = total(items)`. (`total(items)` llama a la función `total` con `items` como argumento.) ¿Qué acción te lleva al interior de `total`? ¿Cuál la ejecuta y se detiene en la línea siguiente? Si ya estás dentro de `total`, ¿cuál te devuelve a `receipt`?
3. Un bucle se ejecuta 50,000 veces y falla solo cuando `user_id == 4172`. Describe dos funciones del depurador que lo encuentren sin avanzar paso a paso 50,000 veces.
4. Predice qué hace `sed 's/count/item_count/g'` (un comando de terminal que reemplaza cada `count` por `item_count`) a un archivo que contiene `count`, `account`, `discount_rate` y `"count": n`.
5. ★ `python3 -m pdb -c continue app.py` se detiene en una función de biblioteca, en lo profundo de `requests` (una biblioteca de Python muy usada, es decir, código escrito por otras personas que tú importas). ¿Cómo llegas a tu propio código, el que la llamó?
6. ¿Por qué es peligroso `def f(x, seen=set())`? (`set()` crea una colección vacía de valores únicos.) ¿Qué observarías en el depurador para demostrarlo?
7. Una sugerencia en línea completa `for i in range(1, len(items)):`. ¿Qué pregunta haces antes de aceptarla?
8. ★ La respuesta del chat de la IA dice «Renombré `user` a `account` en los 4 archivos». ¿Cómo verificas esa afirmación en menos de un minuto?

## Ideas clave

- Aprende ya seis atajos de navegación: Apertura rápida, Ir a símbolo, Ir a definición, Buscar referencias, Atrás y Buscar.
- El **servidor de lenguaje** entiende la estructura; la búsqueda de texto no. **Renombra con `F2`**, no con buscar y reemplazar.
- Cuando leer no basta, **pausa el programa y mira**: puntos de interrupción, puntos de interrupción condicionales, la pila de llamadas y la consola de depuración.
- `breakpoint()`, `python3 -m pdb` y el **post mortem** funcionan en cualquier lugar donde haya una terminal.
- Los diagnósticos y el formateo al guardar detectan gratis una gran parte de los errores de la IA.
- Con cualquier modo de IA en el editor, **el diff es la verdad**.

## Lecturas adicionales

- Documentación de VS Code: [Code navigation](https://code.visualstudio.com/docs/editor/editingevolved), [Debugging](https://code.visualstudio.com/docs/editor/debugging), [Python debugging](https://code.visualstudio.com/docs/python/debugging).
- [Language Server Protocol overview](https://microsoft.github.io/language-server-protocol/overviews/lsp/overview/).
- Documentación de Python: [`pdb` — The Python Debugger](https://docs.python.org/3/library/pdb.html).
- [Documentación de Continue](https://docs.continue.dev) sobre asistencia en el editor con modelos locales.
- [The Missing Semester of Your CS Education](https://missing.csail.mit.edu/) (MIT), en especial «Editors» y «Debugging and Profiling».

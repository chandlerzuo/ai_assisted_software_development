# Herramientas T1: Fundamentos de Git

> **Presentación:** [presentación de la clase](../../slides/T1-git-foundations/index.html), con un grafo de commits animado y demostraciones reales en la terminal
> **Sustituye / condensa:** La parte de control de versiones de «the missing semester» y los capítulos de git de un curso de ingeniería de software. Parte de la introducción a git del [Módulo 04](../../modules/04-tools-of-the-trade/).
> **Duración:** taller de 90 minutos (laboratorio de la semana 5 del semestre 1) más 2–3 horas de práctica
> **Requisitos previos:** [04 Tools of the trade](../../modules/04-tools-of-the-trade/) (nociones básicas de shell, primeros commits)

## Términos clave (en lenguaje sencillo)

Te encontrarás con estas palabras en los primeros minutos. Cada una se vuelve a explicar donde se usa por primera vez.

- **Terminal / shell / línea de comandos (CLI):** una ventana de texto donde escribes comandos en lugar de hacer clic. El *shell* es el programa que lee lo que escribes y lo ejecuta. Un *comando* es una instrucción, como `git status`. Las palabras que siguen al nombre del comando son *argumentos* (sobre qué actuar) y *opciones o flags* (que cambian el comportamiento, escritas con guiones como `-p` o `--staged`). El Módulo 04 y [T5](../T5-command-line-power-tools/) tratan el shell a fondo.
- **Repositorio («repo»):** la carpeta de un proyecto más todo su historial guardado. Git guarda el historial en una carpeta oculta llamada `.git` dentro del proyecto.
- **Commit:** una instantánea guardada de todo el proyecto, con un autor, una fecha y un mensaje. El historial es una cadena de commits.
- **Árbol de trabajo (working tree):** los archivos y carpetas normales que ves y editas.
- **Área de preparación (staging area, también llamada índice):** una sala de espera donde armas el siguiente commit. Eliges qué ediciones entran antes de guardar.
- **Diff:** un listado de las líneas que difieren entre dos versiones de un archivo (las líneas con `-` se eliminaron, las líneas con `+` se añadieron).
- **Rama (branch):** un nombre movible para una línea de trabajo, que te permite probar algo sin alterar la línea principal.
- **`HEAD`:** la marca de git de «estás aquí»: el commit (normalmente a través de una rama) en el que se basa tu árbol de trabajo.
- **Remoto (remote):** una copia del repositorio guardada en otro lugar (por ejemplo, en GitHub). Importa en [T2](../T2-git-collaboration/); este taller es solo local.
- **Hash:** un código largo como `4d859fb...` calculado a partir de un contenido. El mismo contenido da el mismo hash; cualquier cambio da uno completamente distinto. Git usa los hashes como identificadores, y normalmente puedes acortarlos a 7 caracteres.

## Por qué importa

Cuando un agente de IA (un programa que lee y edita tus archivos y ejecuta comandos por ti) edita tu proyecto, git (una herramienta que registra cada versión guardada de un proyecto) es lo único que separa «el agente mejoró mi código» de «el agente cambió en silencio doce archivos y no sé cuál de los cambios rompió las pruebas». Todos los hábitos de seguridad de este curso dependen de git: revisar qué cambió (`git diff`), mantener los cambios pequeños y separables (commits), probar ideas arriesgadas de forma aislada (ramas) y volver a un estado que se sabe correcto (historial).

El Módulo 04 presentó los comandos. (Aquí, una *herramienta* es simplemente un programa que ejecutas; el *control de versiones* es llevar un historial registrado de los cambios.) Este taller construye el **modelo mental** que hay debajo. Quienes memorizan comandos sin el modelo entran en pánico la primera vez que git imprime algo inesperado y recurren a cualquier comando que sugiera una IA, que a veces es `git reset --hard`. Quienes entienden que un repositorio es solo *instantáneas enlazadas en un grafo, más unas cuantas etiquetas movibles*, pueden razonar sobre cualquier situación, incluso las que nunca han visto.

Veamos un escenario concreto. Un agente «arregla» un error y además reformatea un archivo, renombra una función, añade un `print` de depuración y crea un archivo `.env` con una clave de API (una cadena secreta, parecida a una contraseña, que permite a un programa usar un servicio de pago). Una persona principiante ejecuta `git add . && git commit -m "fix"` (preparar todo lo de la carpeta actual `.` y, si eso funcionó (`&&` significa «y luego»), hacer commit con el mensaje que sigue a `-m`). Un ingeniero o una ingeniera ejecuta `git status` y `git diff`, prepara solo el arreglo real y su prueba con `git add -p`, ignora el secreto, descarta el ruido y hace un único commit limpio y revisable. Harás exactamente eso en el Laboratorio T1.3.

## Objetivos de aprendizaje

Al terminar este taller, el estudiantado podrá:

- **Explicar** el modelo de datos de git (cómo almacena la información internamente): blobs, árboles, commits, refs (ramas y etiquetas) y `HEAD`.
- **Predecir** cuáles de las tres áreas (árbol de trabajo, índice/área de preparación, repositorio) lee y escribe un comando.
- **Inspeccionar** los cambios con precisión usando `status`, `diff`, `diff --staged`, `log` y `show`.
- **Elaborar** commits atómicos con mensajes claros, usando `git add -p` para separar cambios no relacionados.
- **Usar** `.gitignore` para mantener fuera del historial los entornos, cachés, archivos de compilación y secretos.
- **Crear y cambiar** de rama, y explicar la diferencia entre una fusión de avance rápido (fast-forward) y una fusión a tres bandas (three-way).
- **Resolver** correctamente los conflictos de fusión, combinando ambos lados cuando haga falta, y abortar con seguridad cuando haya dudas.
- **Leer** la salida de `git log --graph` y dibujar el grafo de commits que describe.

## Conceptos fundamentales

### 1. El modelo de datos: instantáneas en un grafo

Git almacena cuatro tipos de cosas. Tres son **objetos**, inmutables (nunca se pueden editar, solo reemplazar por otros nuevos) y nombrados con el hash de su contenido (un **hash** es un código de longitud fija calculado a partir de unos datos; datos idénticos dan siempre el mismo código, y cambiar un solo carácter da un código sin relación):

| Objeto | Contiene | Analogía |
|---|---|---|
| **blob** | El contenido de un archivo (sin nombre ni permisos) | La fotocopia de una página |
| **árbol (tree)** | El listado de un directorio: nombres → blobs y subárboles | Un índice de contenidos |
| **commit** | Un árbol (la instantánea), commit(s) padre, autor, fecha, mensaje | Una entrada fechada y firmada en un cuaderno de bitácora |

El cuarto son las **refs**: nombres legibles que *apuntan a* commits. Una **ref** es solo un nombre guardado en un archivo diminuto. Una rama como `main` es una ref que avanza cada vez que haces un commit en ella. Una etiqueta (tag) como `v0.1` es una ref que se queda quieta. `HEAD` es una ref especial que significa «donde estoy ahora». Normalmente apunta a una rama (`ref: refs/heads/main`), que a su vez apunta a un commit.

```
HEAD ──► main ──► C3 ──► C2 ──► C1          (each commit points to its parent)
                   │
                   └──► tree ──► duration.py (blob)
                              └► test_duration.py (blob)
```

Consecuencias clave:

- **Un commit es una instantánea completa, no un diff.** Git calcula los diffs bajo demanda comparando dos instantáneas. (Internamente comprime el almacenamiento de forma muy eficiente, pero el modelo son instantáneas.)
- **Los hashes hacen evidente cualquier manipulación del historial.** (*Evidente* significa que cualquier alteración se puede detectar.) Cambia un byte (aproximadamente, un carácter) de un archivo antiguo y cambia el hash de su blob, por lo que cambia el hash del árbol, por lo que cambia el hash del commit, y también los hashes de todos sus descendientes. Por eso «reescribir el historial» (T2, T3) produce commits *nuevos* con hashes nuevos.
- **Las ramas son baratas.** Crear una rama escribe un archivo diminuto de 41 bytes que contiene un hash de commit (no se copia ningún archivo). Por eso creamos una para cada tarea de IA.

Puedes ver los objetos tú mismo: `git cat-file -p HEAD` imprime el commit (`cat-file` muestra un objeto almacenado; `-p` significa «imprímelo de forma legible», pretty-print), y `git cat-file -p <hash-del-árbol>` imprime su árbol. La presentación recorre una salida real.

### 2. Tres áreas y qué comando toca cuál

Git guarda tu trabajo en tres lugares. El **árbol de trabajo** son los archivos que editas. El **índice** (o *área de preparación*) es un borrador de tu siguiente commit. El **repositorio** (la carpeta `.git`) guarda los commits ya hechos. Los cambios se mueven de izquierda a derecha: editas, luego `add` (copiar al borrador) y luego `commit` (guardar el borrador de forma permanente).

```
 working tree            index (staging area)          repository (.git)
 files you edit   ──add──►  the next commit, drafted  ──commit──►  history
       ▲                         │                                   │
       └──── restore ────────────┘◄──────── restore --staged ────────┘
```

| Comando | Lee | Escribe | Peligro |
|---|---|---|---|
| `git status` | las tres | ninguna | ninguno |
| `git diff` | árbol de trabajo vs. índice | ninguna | ninguno |
| `git diff --staged` | índice vs. último commit | ninguna | ninguno |
| `git add <archivo>` / `git add -p` | árbol de trabajo | índice | ninguno |
| `git commit` | índice | repositorio (nuevo commit), mueve la rama | ninguno |
| `git restore <archivo>` | índice | árbol de trabajo | **descarta las ediciones sin commit** |
| `git restore --staged <archivo>` | último commit | índice | ninguno (solo quita de la preparación) |
| `git switch <rama>` | repositorio | árbol de trabajo, índice, `HEAD` | se niega si perdería tus ediciones |

Importan dos diffs. (Un *diff* lista las líneas cambiadas: `+` para las añadidas, `-` para las eliminadas.) `git diff` muestra lo que *todavía no* has preparado. `git diff --staged` muestra exactamente lo que contendrá el siguiente commit. **Lee siempre `git diff --staged` antes de hacer commit de trabajo generado por IA.** (`<archivo>` y `<rama>` en la tabla son marcadores de posición: sustitúyelos por un nombre real. *Sin seguimiento (untracked)* significa un archivo que nadie le ha dicho a git que registre; *con seguimiento (tracked)* significa que ya forma parte del historial.)

### 3. Buenos commits

Un buen commit es **atómico**: contiene un cambio lógico que se puede entender, revisar, revertir (deshacer mediante un nuevo commit) o cherry-pick (copiar a otra rama) por sí solo. «Corregir un error de redondeo y añadir una prueba para él» es atómico. «Corregir el redondeo, renombrar funciones auxiliares, reformatear el archivo y actualizar dependencias» son cuatro commits.

Convenciones de mensaje que usa la mayoría de los equipos:

```
Reject durations with surrounding spaces        ← summary: imperative, ≤ ~60 chars, no period

The spec (rule 4) says " 1h" is invalid, but the parser
silently stripped whitespace. Callers relied on the error
to catch copy-paste mistakes in config files.   ← body: why, not how; wrap at ~72

Refs: #42                                        ← optional trailer: link to an issue (a tracked bug or task)
```

Escribe el resumen como una instrucción («Add», «Fix», «Reject»), como si completaras la frase «Si se aplica, este commit…» (en inglés, «If applied, this commit will…»). Algunos equipos usan los prefijos de [Conventional Commits](https://www.conventionalcommits.org/) (`fix:`, `feat:`, `docs:`). Sigue la convención de tu equipo.

**`git add -p`** («patch») recorre cada *hunk* (un bloque contiguo de líneas cambiadas) y pregunta si quieres prepararlo. Es la forma de dividir las ediciones mezcladas de un agente en commits limpios: prepara el arreglo del error (`y`), omite el `print` de depuración (`n`), divide un hunk demasiado grande (`s`) o sal (`q`). Combínalo con `git restore -p` para descartar de forma interactiva los hunks no deseados.

### 4. `.gitignore`

`.gitignore` lista los patrones de rutas que git nunca debe rastrear:

```gitignore
.venv/
__pycache__/
*.pyc
.env
dist/
.DS_Store
```

- Patrones: `*` coincide con cualquier carácter (`*.pyc` significa todos los archivos que terminan en `.pyc`), y una `/` final indica una carpeta. En orden: `.venv/` es un entorno virtual de Python (una carpeta privada de bibliotecas instaladas), `__pycache__/` y `*.pyc` son los archivos de caché que Python genera automáticamente, `.env` guarda secretos, `dist/` es la salida de compilación (archivos generados) y `.DS_Store` es basura que crea macOS.
- Añádelo **antes** del primer commit. Ignorar un archivo que ya tiene seguimiento no hace nada; necesitarías `git rm --cached <archivo>` (dejar de rastrearlo pero conservar el archivo en el disco).
- `git check-ignore -v <ruta>` te dice qué regla ignora un archivo.
- **Un secreto que llega a un commit es un secreto filtrado**, incluso si un commit posterior lo borra, porque el historial lo conserva. Rota la clave (crea una nueva y revoca la antigua). T3 explica cómo limpiar el historial.

### 5. Ramas y cambio de rama

```bash
# `#` starts a comment: text for humans that the shell ignores.
git switch -c ai/add-days     # create a branch at HEAD and move HEAD to it
git switch main               # move HEAD back; working tree updates to main's snapshot
git branch                    # list branches; * marks the current one
git branch -d ai/add-days     # delete a merged branch (-D forces, for abandoned work)
```

Una rama es un puntero. Cuando haces un commit, la rama a la que apunta `HEAD` pasa al nuevo commit, y las demás ramas se quedan donde están. Si haces checkout directamente de un commit (`git switch --detach <hash>`; «checkout» significa mover `HEAD` ahí), `HEAD` apunta a un commit en lugar de a una rama. Eso es un **HEAD desacoplado (detached HEAD)**: sirve para echar un vistazo, pero los commits hechos ahí no están en ninguna rama, así que crea una (`git switch -c rescue`) antes de cambiar a otra.

### 6. Fusión (merge)

**Fusionar** es combinar el trabajo de otra rama con la rama actual.

**Avance rápido (fast-forward).** Si `main` no se ha movido desde que creaste tu rama, la fusión simplemente desliza el puntero de `main` hasta la punta de tu rama. No se crea ningún commit nuevo.

**Fusión a tres bandas (three-way merge)** (se llama así porque git compara tres instantáneas: las dos puntas de rama y su punto de partida común). Si ambas ramas tienen commits nuevos, git encuentra su **base de fusión (merge base)** (el ancestro común más reciente: el commit más nuevo del que descienden ambas ramas) y combina los dos conjuntos de cambios con respecto a ella, produciendo un **commit de fusión (merge commit)** con dos padres.

```
before:            C1 ── C2 ── C4  (main)          after:  C1 ── C2 ── C4 ── M  (main)
                          \                                        \         /
                           C3  (days)                               C3 ─────     (days)
```

Usa `git merge --no-ff` si tu equipo quiere un commit de fusión incluso cuando sería posible un avance rápido, para que la rama siga siendo visible en el historial.

### 7. Conflictos

Un conflicto ocurre cuando ambos lados cambiaron las mismas líneas (o uno editó un archivo que el otro borró) y git no puede saber cuál es el resultado correcto. Git se detiene, marca el archivo y te deja la decisión a ti:

```
<<<<<<< HEAD
    text = text.lower()
=======
    if text.strip() != text:
        raise ValueError("no surrounding spaces")
>>>>>>> strict
```

El procedimiento:

1. `git status` lista los archivos en conflicto (`UU` significa «modificado por ambos lados»). Los marcadores: `<<<<<<< HEAD` inicia tu lado actual, `=======` separa los lados y `>>>>>>> strict` termina el otro lado (`strict` es el nombre de la otra rama).
2. Para cada archivo, decide el resultado combinado correcto. Es una **decisión de diseño**, no una tarea de edición de texto. En el ejemplo, la respuesta correcta conserva *ambos* cambios. Conservar solo uno elimina en silencio una funcionalidad. A veces también importa el orden de las líneas combinadas; en el Laboratorio T1.2, el descuento debe aplicarse antes del redondeo.
3. Borra los marcadores y luego ejecuta las pruebas (programas que comprueban automáticamente que tu código sigue funcionando).
4. `git add <archivo>` lo marca como resuelto. `git commit` termina la fusión.
5. ¿Tienes dudas? `git merge --abort` lo devuelve todo al estado anterior a la fusión.

### 8. Leer el historial

```bash
git log --oneline --graph --all     # --oneline: one line per commit; --graph: draw branches; --all: include every branch
git log -p -- duration.py           # (`--` ends the options; what follows is a file) every change to one file, with diffs
git show <hash>                     # one commit: message and diff
git show v0.1:duration.py           # a file as it was at a tag or commit
```

En la salida de `--graph`, `*` es un commit, `|` continúa una línea de historial, `/` y `\` son los puntos donde el historial se bifurca y se une, y un commit de fusión tiene dos líneas que llegan a él. Practica dibujando en papel el grafo a partir de la salida de texto, y también al revés.

### 9. Etiquetas (tags)

`git tag -a v0.1 -m "First usable parser"` crea una etiqueta anotada (`-a` = con un mensaje almacenado, `-m` = el mensaje): un nombre permanente para un commit, que se usa para marcar versiones publicadas (releases, las versiones que entregas a los usuarios). A diferencia de las ramas, las etiquetas no se mueven.

### 10. Git como red de seguridad para el trabajo con IA

El flujo de trabajo del Módulo 04, ahora con sus razones:

| Hábito | Por qué |
|---|---|
| Haz commit de un estado limpio **antes** de darle instrucciones a un agente | Siempre puedes volver a él |
| Una rama por tarea de IA (`ai/<tarea>`) | Los malos intentos se borran, no se desenredan |
| `git status` + `git diff` después de cada ejecución del agente | Ves *todo* lo que tocó, incluidos archivos sobre los que no pediste nada |
| `git add -p` para preparar solo lo que revisaste | Los hunks sin revisar nunca llegan al historial |
| Commits pequeños con mensajes que explican el «porqué» | Fáciles de revisar, revertir y de usar con bisect (buscar el commit que introdujo un error probando commits uno tras otro; Módulo 22) |
| Nunca dejes que un agente ejecute `reset --hard` (tirar todo el trabajo sin commit), `clean -fd` (borrar los archivos sin seguimiento) o `push --force` (sobrescribir el historial del remoto) sin tu aprobación | Estos comandos destruyen trabajo (T3 explica la recuperación) |

## Lo que omitimos (y por qué)

- **Comandos de fontanería (plumbing)** (internos de bajo nivel; los de uso diario son «porcelain») (`hash-object`, `update-ref`, `read-tree`). Usamos `cat-file` una vez para ver el modelo, y es suficiente.
- **Packfiles y compresión delta.** Son detalles de almacenamiento que no cambian la forma de usar git.
- **Clientes gráficos.** Está bien usarlos, pero ocultan el modelo. Aprende primero la CLI (interfaz de línea de comandos), porque es también lo que usan los agentes de IA.
- **Remotos, rebase (reproducir commits sobre una base nueva) y solicitudes de extracción (una propuesta en un sitio de alojamiento para fusionar una rama).** Se tratan en [T2](../T2-git-collaboration/).
- **Deshacer en profundidad (modos de `reset`, `reflog` (un registro privado de dónde ha estado `HEAD`), `bisect`, `stash` (guardar temporalmente a un lado el trabajo sin confirmar)).** Se tratan en [T3](../T3-git-recovery-and-power-tools/).

## Cómo se equivoca la IA

| Fallo | Qué aspecto tiene | Cómo detectarlo / evitarlo |
|---|---|---|
| **`git add .` / `commit -a` de todo** | Los `print` de depuración, cachés, `.env` y ediciones no relacionadas acaban en un solo commit | Lee `git status` y `git diff --staged` antes de cada commit; usa `add -p` |
| **Mensajes vagos** | «Update files», «fix», «changes» | Reescríbelos tú; el mensaje es para quienes revisen en el futuro |
| **Commits gigantes y mezclados** | Un commit toca 30 archivos por 4 motivos | Pide al agente un cambio por commit, o divide con `add -p` |
| **«Resolución» de conflictos eligiendo un lado** | El agente conserva `HEAD` y borra el cambio entrante (o al revés); las pruebas pasan porque las pruebas de la funcionalidad perdida también se eliminaron | Lee ambos lados; comprueba que ambas funcionalidades siguen funcionando; ejecuta el conjunto completo de pruebas |
| **Dejar marcadores de conflicto** | `<<<<<<<` incluidos en un commit del código fuente | `git diff --check`; fallan las pruebas o los linters (programas que señalan código sospechoso); busca los marcadores antes de hacer commit |
| **«Arreglos» destructivos** | Sugiere `git reset --hard` o `git checkout -- .` para «limpiar» | Pregunta qué se perderá; prefiere `git stash` o una rama nueva |
| **Hacer commit de secretos** | Un `.env` o una clave pegada en la configuración queda bajo seguimiento | Primero `.gitignore`; revisa los archivos nuevos en `git status`; trata cualquier secreto que llegue a un commit como filtrado |
| **Opciones alucinadas** | Opciones verosímiles pero inexistentes (una «alucinación» de la IA es una invención dicha con aplomo), o de otra versión de git | `git <cmd> -h`; pruébalo en un repositorio de prueba |

## Laboratorios

En los laboratorios, `~` es tu carpeta personal, `mkdir -p` crea una carpeta (y sus padres), `cd` entra en una carpeta, `cat` imprime un archivo y `&&` ejecuta el siguiente comando solo si el anterior tuvo éxito. `git init -b main` crea un repositorio nuevo y vacío cuya primera rama se llama `main`. `python3 archivo.py` ejecuta un programa de Python. Todos los laboratorios funcionan sin conexión. Los scripts de escenario de [`lab/`](lab/) construyen repositorios de práctica con una identidad genérica `Student`. Nunca leen ni modifican tu configuración global de git, y se niegan a ejecutarse dentro de un repositorio existente, así que créalos en un sitio como `~/git-practice/`.

### Laboratorio T1.1: Mira dentro de un repositorio (20 min)

- **Objetivo:** Relacionar los comandos con el modelo de datos.
- **Preparación:** Cualquier terminal. Opcional: un modelo local pequeño (una IA que se ejecuta en tu propia computadora; «3B–7B» es su tamaño en miles de millones de parámetros) mediante Ollama (un programa para ejecutar esos modelos) para el último paso.
- **Pasos:**
  1. `mkdir -p ~/git-practice/inside && cd ~/git-practice/inside && git init -b main`.
  2. Crea `duration.py` con unas pocas líneas. Ejecuta `git status`, `git add duration.py` y `git status` otra vez. Anota qué área cambió después de cada comando.
  3. Haz commit. Ejecuta `git cat-file -p HEAD`, luego `cat-file -p` sobre el hash del árbol y después sobre el hash del blob. Dibuja el diagrama commit → árbol → blob.
  4. Edita una línea y haz commit de nuevo. Repite el paso 3. ¿Qué hashes cambiaron? Si tienes un segundo archivo sin cambios, ¿cuáles se mantuvieron iguales?
  5. Ejecuta `cat .git/HEAD` y `cat .git/refs/heads/main`. Crea una rama y mira de nuevo.
  6. Pregunta a un modelo local: «Explain what a git commit contains.» Marca cada afirmación de su respuesta como correcta o incorrecta, usando lo que viste en los pasos 3–5.
- **Qué buscar:** Los modelos pequeños suelen afirmar que los commits almacenan diffs, o que las ramas son copias de archivos.
- **Entregable:** Tu diagrama, más la respuesta del modelo con tus anotaciones.

### Laboratorio T1.2: Resuelve un conflicto real (25 min)

- **Objetivo:** Resolver un conflicto entendiendo ambos lados, no eligiendo uno.
- **Preparación:** `lab/make_conflict_scenario.sh ~/git-practice/conflict`
- **Pasos:**
  1. `cd ~/git-practice/conflict && git log --oneline --graph --all`. Dibuja el grafo. ¿Qué commit es la base de fusión?
  2. Lee primero ambos lados: `git diff main...ai/student-discount` (tres puntos significan «cambios en la rama desde la base de fusión») y `git diff ai/student-discount...main` (los cambios en `main` desde la base).
  3. `git merge ai/student-discount` (fusiona esa rama en la rama en la que estás). Anota qué archivo entra en conflicto y cuál se fusionó automáticamente.
  4. Prueba `git merge --abort`, confirma con `git status` que has vuelto al punto de partida y vuelve a fusionar.
  5. Pide a un asistente de IA que resuelva el conflicto. Pégale el archivo en conflicto. Ejecuta `python3 check.py` sobre *su* resolución. ¿Conservó ambos cambios? ¿Acertó con el orden entre redondeo y descuento?
  6. Resuélvelo tú hasta que `check.py` imprima OK, y luego haz `git add` y `git commit`. Dibuja el grafo final.
- **Entregable:** La resolución de la IA, el resultado de `check.py` para ella, tu resolución y el `git log --graph` final.

### Laboratorio T1.3: Limpia después de un agente (35 min)

- **Objetivo:** Convertir el árbol de trabajo desordenado de un agente en commits limpios y revisados.
- **Preparación:** `lab/make_ai_mess_scenario.sh ~/git-practice/mess`
- **Pasos:**
  1. `git status` y `git diff`. Lista cada cambio y clasifícalo como *conservar* (un arreglo o prueba real), *descartar* (salida de depuración, un renombrado que nadie pidió) o *nunca hacer commit* (secretos, cachés).
  2. Crea un `.gitignore` que mantenga fuera `.env` y `__pycache__/`. Confírmalo con `git status` y `git check-ignore -v .env`.
  3. Usa `git add -p report.py` para preparar **solo** el arreglo de la lista vacía. Añade `test_report.py`. Revisa `git diff --staged` y luego haz commit con un buen mensaje.
  4. Haz commit de `.gitignore` por separado.
  5. Descarta el `print` de depuración y el renombrado con `git restore -p report.py`. ¿Por qué es peligroso el renombrado aunque parezca inofensivo? (Pista: ¿quién llama a `summarize`?)
  6. `git log --stat` (`--stat` añade un resumen por archivo de las líneas cambiadas) debería mostrar exactamente dos commits pequeños, sin secretos en ellos.
- **Entregable:** La salida de `git log --stat`, tu tabla de conservar/descartar/nunca y una frase sobre por qué se descartó el renombrado.

## Lista de comprobación de revisión

Antes de hacer commit, sobre todo de cambios generados por IA:

- [ ] `git status`: ¿reconozco cada archivo modificado y nuevo?
- [ ] `git diff --staged`: ¿cada línea preparada es algo que revisé y que quiero?
- [ ] Sin salida de depuración (líneas `print` temporales), código comentado ni marcadores de conflicto (`git diff --check`)
- [ ] Sin secretos, entornos, cachés ni archivos de compilación, y `.gitignore` los cubre
- [ ] Un cambio lógico por commit; el resumen del mensaje dice qué, el cuerpo dice por qué
- [ ] Las pruebas pasan sobre el commit *tal como está preparado* (no solo en tu árbol de trabajo)
- [ ] Después de una fusión: las funcionalidades de ambos lados siguen funcionando y sus pruebas siguen existiendo

## Ejercicios

1. Un compañero dice «git almacena las diferencias entre versiones». Explica qué almacena realmente git y por qué importa la distinción cuando se renombra un archivo.
2. Ejecutas `git add duration.py`, luego editas `duration.py` otra vez y después `git commit`. ¿Qué versión queda en el commit? ¿Cómo habrías podido preverlo?
3. Predice la salida de `git status --short` (estado compacto: dos letras por archivo, la columna de preparado y luego la de sin preparar) después de: crear `a.py`, `git add a.py`, editar `a.py`. (Respuesta: `AM a.py`. ¿Qué significan las dos letras?)
4. Dibuja el grafo de commits que describe esta salida y nombra la base de fusión de las dos ramas:
   ```
   *   4c0ef7d Merge branch days
   |\
   | * 0d27728 Support days
   * | cd54fce Add README
   |/
   * 4d859fb Test hours-only input
   ```
5. La rama `feature` está 3 commits por delante de `main`, y `main` no tiene commits nuevos. ¿Qué hace `git switch main && git merge feature`? ¿Cuántos commits nuevos se crean?
6. ★ Dos ramas añaden cada una una función distinta al final del mismo archivo. ¿Informará git de un conflicto? Pruébalo en un repositorio de prueba y explica el resultado.
7. Reescribe estos mensajes de commit: "fix", "updated stuff", "WIP do not merge", "Changed parse_duration function to now handle the days unit by adding a new branch in the code".
8. Un agente hizo commit de `.env` hace tres commits y desde entonces lo borró. ¿Está a salvo el secreto? ¿Qué haces primero? (Respuesta: rotar la clave, *y después* preocuparse por el historial.)
9. ★ Estás en un estado de HEAD desacoplado y has hecho dos commits. ¿Cómo los conservas antes de volver a `main`?

## Ideas clave

- Un repositorio son **instantáneas (commits) en un grafo**, más **etiquetas movibles** (ramas) y `HEAD`.
- Ten claro qué área toca cada comando: árbol de trabajo, índice o repositorio.
- `git diff --staged` muestra exactamente lo que estás a punto de guardar en un commit. Léelo siempre, especialmente con trabajo de IA.
- Los commits deben ser **atómicos** y con mensajes centrados en el **porqué**. Usa `git add -p` para lograrlo.
- Los conflictos son **decisiones**. Combina ambos lados con criterio, ejecuta las pruebas y usa `merge --abort` cuando tengas dudas.
- Primero `.gitignore`. Un secreto que llega a un commit es un secreto filtrado.

## Lecturas adicionales

- Scott Chacon y Ben Straub, [*Pro Git*](https://git-scm.com/book/en/v2), capítulos 1–3 y 10.1–10.3 (Git Internals: objetos y refs).
- [Git Magic](http://www-cs-students.stanford.edu/~blynn/gitmagic/), una introducción breve e intuitiva al modelo.
- MIT, [The Missing Semester: Version Control (Git)](https://missing.csail.mit.edu/2020/version-control/), una clase que parte del modelo de datos.
- Chris Beams, [How to Write a Git Commit Message](https://cbea.ms/git-commit/).
- `git help everyday`, la lista que el propio git ofrece de los comandos que más necesitarás.

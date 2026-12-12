# Herramientas T3: Recuperación y herramientas avanzadas de Git

> **Presentación:** [presentación de la clase](../../slides/T3-git-recovery-and-power-tools/index.html), con visualizaciones animadas y salida real de la terminal
> **Sustituye / condensa:** el saber del «git avanzado» que los ingenieros suelen recoger durante su primer año de trabajo, un pánico tras otro.
> **Duración:** semestre 1, semana 11. Un taller de 90 minutos más 2–3 horas de práctica.
> **Requisitos previos:** [Módulo 04](../../modules/04-tools-of-the-trade/), [T1 Fundamentos de Git](../T1-git-foundations/) y [T2 Colaboración con Git](../T2-git-collaboration/). Debes sentirte con soltura con commits, ramas, fusiones, rebase, remotos y solicitudes de extracción (pull requests).

## Términos clave de este módulo

Ya conociste los commits, las ramas, los remotos y el rebase en T1 y T2. Este módulo añade las siguientes ideas, cada una explicada de nuevo donde aparece por primera vez:

- **Comando de shell:** una línea que escribes en la terminal (T5 trata la terminal en profundidad). `git reset --hard` es el programa `git`, el subcomando `reset` y una **opción (flag)** `--hard` que cambia su comportamiento.
- **Puntero:** una pequeña etiqueta que registra a qué commit se refiere algo. Una rama es solo un puntero a un commit.
- **Hash:** el código largo (como `44134c6`) que nombra de forma única un commit, calculado a partir de su contenido. Git acepta los primeros 7 caracteres, más o menos.
- **Código de salida (exit code):** el número que informa un programa al terminar. Por convención, `0` significa éxito y cualquier otro valor significa fallo. Los scripts, los hooks y `git bisect run` dependen de él.
- **Force-push:** `git push --force` hace que la rama del servidor compartido coincida con la tuya, aunque eso descarte commits que otras personas ya descargaron.

## Por qué importa

Un agente de IA con acceso a la shell (la capacidad de ejecutar comandos en tu terminal por ti) puede escribir `git reset --hard` (descartar todos los cambios sin commit) o `git clean -fdx` (borrar todos los archivos que Git no rastrea, incluidos los ignorados) más rápido de lo que tú puedes leerlo. Un ingeniero que le tiene miedo a Git responde a eso no dejando nunca que el agente se acerque al repositorio, o perdiendo una tarde de trabajo sin saber que se podía haber recuperado. Un ingeniero que entiende las redes de seguridad de Git deja trabajar libremente a los agentes, porque casi nada de lo que pasó por un commit se pierde de verdad.

Las mismas herramientas que deshacen errores también te hacen más rápido en el día a día. `bisect` encuentra el commit que rompió algo en un puñado de pasos. `blame` y el pickaxe (`log -S`) te dicen quién cambió por última vez una línea y qué commits añadieron un fragmento de texto, para que sepas por qué existe una línea antes de que tú o una IA la «simplifiquen» hasta eliminarla. Los worktrees (carpetas de trabajo adicionales para el mismo repositorio) permiten que tres agentes trabajen en tres ramas a la vez sin pisarse. Los hooks (pequeños scripts que Git ejecuta automáticamente) impiden que se haga commit de secretos, como contraseñas y claves de API.

Este módulo trata de saber qué opción de deshacer usar, recuperar lo que parece perdido, limpiar el historial antes de que otros lo vean y rastrear dónde y por qué cambiaron las cosas.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Elegir** la forma correcta de deshacer (`restore`, `reset --soft/--mixed/--hard`, `revert`, `commit --amend`) según lo que quiera deshacer y si ya se hizo push.
- **Recuperar** commits «perdidos» y ramas borradas con el reflog (el registro de Git de dónde ha estado HEAD), y el contenido preparado pero sin commit con `git fsck` (un verificador de integridad del repositorio).
- **Limpiar** el historial de una rama antes de una PR con commits fixup, autosquash y rebase interactivo, y mover un solo commit con `cherry-pick`.
- **Localizar** el commit que introdujo un error con `git bisect run`, y el commit que introdujo una línea o una cadena con `blame`, `log -S` y `log -G`.
- **Ejecutar** varios agentes de IA en paralelo de forma segura con `git worktree`.
- **Evitar** que se haga commit de secretos con un hook pre-commit, y **responder** correctamente cuando de todos modos se hace commit de uno.
- **Revisar** los comandos de Git que propone un agente y rechazar los destructivos.

## Conceptos fundamentales

### 1. Los tres lugares donde vive tu trabajo

Todo comando de deshacer trata de cuál de estos tres cambia. (De T1: el **árbol de trabajo (working tree)** son los archivos normales que editas; el **índice (index)**, también llamado **área de preparación (staging area)**, es la lista de cambios que has seleccionado con `git add` para el siguiente commit; **HEAD** es el nombre que Git da a «el commit en el que estás ahora», y normalmente apunta a la punta de tu rama actual.)

| Lugar | Qué es | Cómo inspeccionarlo |
|---|---|---|
| **Árbol de trabajo** | Los archivos en el disco | `git status`, `git diff` |
| **Índice** (área de preparación) | Lo que contendrá el siguiente commit | `git diff --staged` |
| **HEAD / rama** | El commit al que apunta tu rama | `git log` |

`git reset <commit>` siempre mueve el puntero de la rama (la rama de HEAD) a `<commit>`. `HEAD~1` significa «un commit antes de HEAD» (su padre), `HEAD~2` significa dos antes, y así sucesivamente. El modo decide cuánto más sobrescribe:

| Modo | Puntero de la rama | Índice | Árbol de trabajo | Uso típico |
|---|---|---|---|---|
| `--soft` | movido | se conserva | se conserva | «Deshacer el commit» pero mantener todo preparado, por ejemplo para recombinar commits |
| `--mixed` (por defecto) | movido | se restablece para coincidir | se conserva | Deshacer el commit y sacar de la preparación; las ediciones quedan como cambios locales |
| `--hard` | movido | se restablece | **se restablece** | Tirar todo y coincidir exactamente con el commit |

En la salida siguiente, `M` significa «archivo modificado»: una letra en la primera columna significa preparado, y en la segunda columna significa sin preparar. Salida real tras `git reset --<modo> HEAD~1` sobre un commit que cambió `pricing.py`:

```
--soft:   M  pricing.py      (staged: change is ready to recommit)
--mixed:   M pricing.py      (unstaged: change is in the working tree only)
--hard:   HEAD is now at 44134c6 Support a percentage discount in total()   (change gone from disk)
```

### 2. La matriz de deshacer

Términos de la tabla: **pushed** (con push hecho) significa subido a un remoto (una copia compartida del repositorio en un servidor), por lo que los compañeros podrían tenerlo ya. **`--amend`** reemplaza el commit más reciente por uno corregido. **`revert`** crea un commit nuevo que hace lo contrario de uno antiguo. **`git restore archivo`** sobrescribe un archivo con su última versión con commit (o preparada). **`ORIG_HEAD`** es una etiqueta que Git establece donde estaba HEAD justo antes de una operación arriesgada, como una fusión o un reset, para que puedas volver. Un **commit de fusión (merge commit)** tiene dos padres, y `-m 1` le dice a `revert` que trate el primer padre (la rama en la que se fusionó) como la línea principal a la que volver.

| Quiero deshacer… | Sin push todavía | Con push / compartido |
|---|---|---|
| Ediciones sin commit en un archivo | `git restore archivo` (las destruye) | n/a |
| La preparación de un archivo | `git restore --staged archivo` | n/a |
| El mensaje del último commit o un archivo olvidado | `git commit --amend` | No hagas amend. Haz un commit nuevo. |
| Los últimos commits, conservando los cambios | `git reset --soft HEAD~N` o `--mixed` | `git revert` de cada uno |
| Los últimos commits y sus cambios | `git reset --hard HEAD~N` | `git revert` de cada uno |
| Un commit antiguo concreto | `git revert <hash>` (o rebase interactivo) | `git revert <hash>` |
| Una fusión | `git reset --hard ORIG_HEAD` justo después de fusionar | `git revert -m 1 <hash-de-la-fusión>` |

**La regla:** nunca reescribas commits sobre los que otras personas pueden haber basado su trabajo. `revert` añade un commit nuevo que deshace uno antiguo, así que el historial solo crece y la copia de nadie se rompe. `reset`, `amend` y el rebase reemplazan commits, de modo que quien ya tenga los antiguos acaba con un historial divergente (su copia y la del servidor discrepan sobre lo que vino antes) y un force-push confuso.

### 3. El reflog: la caja negra de Git

El **reflog** registra cada posición en la que ha estado HEAD (y cada rama), durante unos 90 días por defecto. Los commits a los que ya no apunta ninguna rama son «inalcanzables» (no se puede llegar a ellos siguiendo ninguna rama), pero siguen en el repositorio hasta que la **recolección de basura (garbage collection)** (`git gc`, la limpieza periódica de Git que borra los datos sin referencias) los elimina, lo que por defecto no ocurre mientras el reflog los referencie.

Salida real después de que un agente ejecutó `git reset --hard HEAD~2` y `git branch -D experiment/caching` (`-D` borra una rama a la fuerza aunque su trabajo no esté fusionado). En el reflog, `HEAD@{1}` significa «dónde estaba HEAD hace un movimiento»:

```
$ git log --oneline --all
189df98 Add pricing.total                      ← the work looks gone
$ git reflog
189df98 HEAD@{0}: reset: moving to HEAD~2
a4b664e HEAD@{1}: checkout: moving from experiment/caching to feature/discounts
4b728d2 HEAD@{2}: commit: Experiment: memoize totals
a4b664e HEAD@{3}: checkout: moving from feature/discounts to experiment/caching
a4b664e HEAD@{4}: commit: Add student_discount helper
44134c6 HEAD@{5}: commit: Support a percentage discount in total()
...
$ git branch rescue/discounts HEAD@{1}         ← both commits back
$ git branch rescue/caching 4b728d2            ← the deleted branch's commit back
```

Lo que el reflog **no puede** salvar: las ediciones de las que nunca se hizo commit. `git reset --hard` o `git restore` sobre ediciones sin preparar las destruye para siempre. El contenido que estaba **preparado** pero sin commit sobrevive un breve tiempo como un «blob colgante (dangling blob)» (contenido de archivo que Git guardó pero al que ningún commit hace referencia) que `git fsck --lost-found` puede encontrar. **WIP** significa «work in progress» (trabajo en curso), un mensaje de commit para trabajo sin terminar. La lección práctica: **haz commit pronto, aunque sea como WIP, sobre todo antes de soltar a un agente.** Siempre puedes limpiar los commits después (sección 5).

### 4. Stash y cherry-pick

- **`git stash push -m "msg"`** (`-m` añade una etiqueta) guarda a un lado los cambios sin commit para que puedas cambiar de tarea. `git stash list` los muestra y `git stash pop` reaplica el más reciente. Los stashes son fáciles de olvidar. Para algo más largo que un cambio rápido, un commit WIP en una rama es más seguro.
- **`git cherry-pick <hash>`** copia un commit a la rama actual como un commit nuevo con un hash nuevo (un «parche» o patch es el conjunto de cambios de línea que hace un commit). Uso típico: un arreglo se hizo commit en una rama de funcionalidad, pero `main` lo necesita ya. Más tarde, cuando hagas rebase de la rama de funcionalidad sobre `main`, Git nota que el parche ya está ahí y lo omite («skipped previously applied commit»).

### 5. Limpiar el historial antes de una PR

Quienes revisan leen tu historial. Cinco commits titulados `wip`, `more wip` y `oops fix typo` ocultan lo que hiciste. Antes de abrir una PR, y solo en **tu propia rama no compartida**:

- El **rebase** (T2) reproduce tus commits sobre otro punto de partida y te permite editarlos por el camino. **Commits fixup:** cuando arreglas algo de un commit anterior, ejecuta `git commit --fixup=<hash>`. Luego `git rebase -i --autosquash main` (`-i` significa interactivo; `main` es el commit sobre el que reproducir) incorpora automáticamente cada commit `fixup!` en su destino.
- **Rebase interactivo:** `git rebase -i main` abre un plan con una línea por commit. Cambia `pick` por `fixup` (unir al commit anterior y descartar este mensaje), `squash` (unir y combinar los mensajes), `reword`, `edit` o `drop`, o reordena las líneas.
- **Reset soft y nuevo commit:** `git reset --soft $(git merge-base main HEAD)` (`merge-base` imprime el commit donde tu rama salió de `main`; `$( )` inserta la salida de un comando en otro comando), y luego haz los commits que habrías querido hacer. Es un método tosco pero sencillo.

Apunta a commits que tengan sentido por sí solos y pasen las pruebas. Eso es lo que hace útiles más tarde a `revert` y `bisect`.

### 6. Descubrir cuándo y por qué cambiaron las cosas

| Pregunta | Herramienta |
|---|---|
| ¿Qué commit rompió este comportamiento? | `git bisect`: una búsqueda binaria (probar repetidamente la mitad del rango, descartando la mitad que no puede contener la respuesta) sobre el historial (Módulo 08) |
| ¿Quién cambió esta línea por última vez y en qué commit? | `git blame -L 10,20 archivo` |
| ¿Qué commits añadieron o eliminaron exactamente esta cadena? | `git log -S "percent / 100"` (el «pickaxe») |
| ¿Qué commits cambiaron líneas que coinciden con esta regex (una **expresión regular**, un patrón de texto como `cents.*percent`, donde `.*` significa «cualquier cosa»)? | `git log -G "cents \* percent"` |
| ¿Cómo era el archivo en aquel momento? | `git show <hash>:ruta/al/archivo` |

**`git bisect run <comando>`** automatiza la búsqueda. `<comando>` es una comprobación que escribes y que ejecuta tu prueba. Debe terminar con 0 (éxito) para un commit bueno y con 1–127 (excepto 125, que significa «omitir») para uno malo. Salida real con 20 commits:

```
$ git bisect start HEAD $(git rev-list --max-parents=0 HEAD)
Bisecting: 9 revisions left to test after this (roughly 3 steps)
$ git bisect run python3 check.py
...
4476e8bd6c3c37cecd7e00a24c13ee8792717ecb is the first bad commit
    Simplify discount arithmetic
bisect found first bad commit
$ git bisect reset
```

(`rev-list --max-parents=0` imprime el primer commit, que no tiene padre; aquí es el extremo del rango que se sabe bueno.) Cinco ejecuciones de la prueba en lugar de hasta veinte. Con 1,000 commits serían unas diez. **Blame sirve para entender, no para culpar:** úsalo para encontrar el mensaje de commit y la PR que explican *por qué* existe una línea antes de borrarla.

### 7. Worktrees: una copia de trabajo por agente

Un repositorio puede tener varios **worktrees**: directorios separados, cada uno con su propia rama activa (checked out), que comparten un único historial `.git` (la carpeta oculta donde Git guarda todos los commits).

```
$ git worktree add -b agent/fix-discount ../shop-fix
$ git worktree add -b agent/add-tests   ../shop-tests
$ git worktree list
~/work/shop       51921d2 [main]
~/work/shop-fix   51921d2 [agent/fix-discount]
~/work/shop-tests 51921d2 [agent/add-tests]
$ git worktree remove ../shop-tests
```

Ejecuta cada agente en su propio worktree. No pueden sobrescribirse los archivos entre sí, el diff de cada uno queda aislado en su propia rama, y tú los revisas y fusionas de uno en uno. Git se niega a activar (check out) la misma rama en dos worktrees, lo que evita toda una clase de confusiones.

### 8. Hooks

Los hooks son scripts (pequeños programas) en `.git/hooks/` que Git ejecuta en ciertos momentos. Un hook **pre-commit** que termina con un código distinto de cero bloquea el commit. Úsalo para comprobaciones baratas y que siempre merece la pena ejecutar: formateadores, linters y **escáneres de secretos** (programas que buscan texto que parezca una contraseña o una clave). El ejemplo [`lab/hooks/pre-commit`](lab/hooks/pre-commit) bloquea las líneas añadidas que parecen credenciales:

```
$ git commit -m "Add settings"
pre-commit: possible secret in staged changes:
+API_KEY = "FAKE_API_KEY_0000_not_real"
```

Los hooks viven fuera del control de versiones y se pueden saltar con `--no-verify` (una opción que le dice a Git que omita los hooks). Por eso los equipos los comparten con una herramienta como [pre-commit](https://pre-commit.com) y repiten las comprobaciones importantes en la CI (integración continua: un servidor que ejecuta automáticamente tus comprobaciones en cada push; Módulo 20) y en el escaneo de secretos del lado del servidor.

### 9. Cuando se hace commit de un secreto de todos modos

Un **secreto** es cualquier credencial: una contraseña, una clave de API (una cadena larga que identifica y autoriza a tu programa ante un servicio) o una clave privada. Borrarlo en un commit nuevo **no lo elimina**. Todos los commits anteriores aún lo contienen:

```
$ grep -r FAKE_API_KEY . --exclude-dir=.git        (grep searches file contents for text; nothing: the current files are clean)
$ git log -S FAKE_API_KEY --oneline
8ad589a Remove hard-coded key
e0de3bf Make client work locally                   ← still in history
```

La respuesta, en este orden:

1. **Rota el secreto de inmediato** (revócalo para que el valor antiguo deje de funcionar y emite uno nuevo). Si el commit llegó a enviarse con push, supón que el secreto ha sido copiado: los repositorios públicos son escaneados por bots en minutos, y los forks, los registros de CI y las cachés guardan copias. Reescribir el historial no deshace la filtración.
2. **Reescribe el historial** para eliminarlo, usando [git filter-repo](https://github.com/newren/git-filter-repo) o BFG (una herramienta similar) en repositorios grandes, o un rebase interactivo para unos pocos commits recientes sin push. Incluso así, los commits antiguos sobreviven en el reflog hasta que caduca: el laboratorio muestra que `git grep` sigue encontrando la clave hasta que se ejecuta `git reflog expire --expire=now --all && git gc --prune=now` (caducar ahora todas las entradas del reflog y luego ejecutar de inmediato la recolección de basura; `&&` ejecuta el segundo comando solo si el primero tuvo éxito).
3. **Coordina** un force-push con todas las personas que hayan clonado el repositorio y pide al proveedor de alojamiento que purgue las vistas en caché si hace falta.
4. **Evita que se repita:** un escáner de secretos pre-commit, `.env` (un archivo de ajustes locales, que a menudo guarda secretos) en `.gitignore` (un archivo que lista las rutas que Git nunca debe rastrear) y secretos cargados desde variables de entorno (ajustes con nombre que el sistema operativo entrega a un programa) o desde un gestor de secretos (un servicio que guarda secretos y los entrega a los programas autorizados; Módulo 18).

### 10. Archivos grandes

Git guarda para siempre cada versión de cada archivo. Un conjunto de datos de 200 MB con diez commits cuesta 2 GB en cada clon (un **clon** es una copia completa del repositorio), y eliminarlo después exige reescribir el historial. Mantén los binarios grandes fuera de Git: usa `.gitignore`, almacenamiento de objetos o **Git LFS**, que guarda punteros en Git y el contenido en otro lugar. A veces los agentes hacen commit de pesos de modelos (archivos enormes de números aprendidos), de `node_modules/` (bibliotecas de JavaScript descargadas) o de salida de compilación (archivos generados al compilar o empaquetar tu código); un `git status` antes de cada commit lo detecta.

### 11. Lista de comprobación para recuperarse de un desastre con Git

1. **Detente.** No ejecutes más comandos para «arreglarlo» hasta saber qué ocurrió.
2. Ejecuta `git status` para ver dónde estás. ¿Estás en mitad de un rebase, de una fusión o con HEAD desacoplado (HEAD apunta directamente a un commit en lugar de a una rama)?
3. Si estás en mitad de una operación y no estás seguro, `git rebase --abort`, `git merge --abort` o `git cherry-pick --abort` te devuelve al principio.
4. Haz primero una copia de seguridad: `cp -r repo repo-backup` (`cp` copia, `-r` incluye carpetas), o `git branch backup/before-fix`.
5. Ejecuta `git reflog` para encontrar la última posición buena y luego `git branch rescue/x <hash>`. No hagas reset hasta ella antes de comprobarla con `git log` y `git show`.
6. Para el contenido preparado pero perdido, `git fsck --lost-found`.
7. ¿Algo de esto tocó una rama con push? Entonces avisa a tu equipo antes de hacer force-push de nada.

## Lo que omitimos (y por qué)

- **Comandos de fontanería (plumbing)** (`hash-object`, `update-ref`, los detalles internos de `cat-file`). El reflog y los comandos de uso diario (porcelain) cubren la recuperación práctica.
- **`git filter-branch`**: obsoleto y lento; usa filter-repo.
- **Submódulos y subárboles en profundidad.** Los encontrarás en algunos repositorios de código; lee la documentación de ese equipo cuando ocurra.
- **Controladores de fusión personalizados, `rerere` y firma de commits.** Útiles pero de nicho. Búscalos cuando un equipo los use.

## Cómo se equivoca la IA

| Fallo | Qué aspecto tiene | Cómo detectarlo / evitarlo |
|---|---|---|
| **«Limpieza» destructiva** | El agente ejecuta `git reset --hard`, `git checkout .` o `git clean -fdx` para «empezar de cero», destruyendo el trabajo sin commit y archivos ignorados como `.env` | Haz commit o stash antes de las sesiones con agentes; exige aprobación para cualquier comando que contenga `reset --hard`, `clean`, `checkout .`, `restore .` o `push --force` |
| **Reescribir el historial compartido** | Sugiere `git commit --amend` o `rebase` en una rama que ya tiene push y que otros usan, y luego `push --force` | Pregunta primero «¿ya se hizo push?»; prefiere `revert`; usa `--force-with-lease` (se niega a sobrescribir commits que no has visto) si no hay más remedio |
| **«Resolver» conflictos borrando código** | Elige un lado de cada conflicto, o borra ambos, de modo que las pruebas pasan porque la funcionalidad ya no existe | Revisa el diff resuelto frente a ambos padres (`git diff HEAD` muestra los cambios respecto al último commit; `git show --cc` muestra el diff combinado de una fusión); ejecuta las pruebas que cubren ambos cambios |
| **Consejos falsos de recuperación** | Afirma que los cambios sin commit se pueden recuperar desde el reflog | El reflog registra commits, no ediciones; conoce la diferencia |
| **Secreto «arreglado» borrándolo** | Elimina en un commit nuevo una clave que ya tenía commit e informa de que el problema está resuelto | `git log -S <secreto>`; rota primero; reescribe el historial |
| **Hacer commit de basura** | Añade `.venv/`, `node_modules/`, pesos de modelos, `.env` | `git status` y `git diff --staged --stat` antes de cada commit; un buen `.gitignore` |
| **Opciones alucinadas** | Inventa opciones (`git undo`, `git reset --safe`) o confunde `--soft` con `--hard` | Consulta `git help <comando>`; prueba los comandos arriesgados en una copia |
| **Bisect con una mala prueba** | Un script de comprobación que falla por motivos ajenos en commits antiguos, así que bisect culpa al commit equivocado | Verifica primero la comprobación en commits que se sabe que son buenos y malos; termina con 125 para omitir los commits que no se pueden probar |

## Laboratorios (LLM de código abierto)

Todos los escenarios se crean con los scripts de [`lab/`](lab/). Cada uno es un **script de shell** (un archivo de texto con comandos; se ejecuta con `./nombre.sh <carpeta>`, tras `chmod +x nombre.sh` si hace falta para marcarlo como ejecutable). Ejecútalos **fuera de cualquier repositorio**, por ejemplo `./make_lost_commit_scenario.sh /tmp/t3-lost`. Se niegan a ejecutarse dentro de un repositorio y usan una identidad genérica y marcas de tiempo fijas, de modo que todos obtienen los mismos hashes de commit.

### Laboratorio T3.1: Recupera lo que destruyó el agente

- **Objetivo:** recuperar dos piezas de trabajo «perdidas» usando el reflog.
- **Preparación:** `make_lost_commit_scenario.sh /tmp/t3-lost`. Cualquier modelo local (un modelo de IA que se ejecuta en tu propia computadora, por ejemplo mediante Ollama) para la segunda mitad.
- **Pasos:**
  1. Ejecuta `git log --oneline --all` y confirma que los commits de descuentos y el experimento de caché han desaparecido.
  2. Usa `git reflog` para encontrar ambos. Crea las ramas `rescue/discounts` y `rescue/caching` apuntando a ellos. Verifica cada una con `git show`.
  3. Pregunta a tu modelo local: *«I ran git reset --hard HEAD~2 and deleted a branch. How do I get my work back?»* Compara su respuesta con lo que hiciste. ¿Sugirió algo destructivo o incorrecto?
  4. Haz una edición sin commit y luego otra edición *preparada* sin commit, y ejecuta `git reset --hard`. Intenta recuperar cada una (pista: `git fsck --lost-found` imprime los blobs colgantes y luego `git show <hash>` muestra uno). Anota cuál pudiste recuperar y por qué.
- **Entregable:** los comandos que ejecutaste, el consejo del modelo con los errores anotados y un párrafo sobre qué protege y qué no protege el reflog.

### Laboratorio T3.2: Limpia el historial y haz cherry-pick de un arreglo

- **Objetivo:** convertir una rama desordenada en una revisable y llevar un arreglo a `main`.
- **Preparación:** `make_messy_history_scenario.sh /tmp/t3-messy`.
- **Pasos:**
  1. Haz cherry-pick del arreglo de `parse_amount` en `main`.
  2. Haz rebase de la rama de funcionalidad sobre `main` y observa qué ocurre con el commit duplicado.
  3. Usa el rebase interactivo para que la rama tenga exactamente dos commits: la funcionalidad y sus pruebas, cada uno con un buen mensaje. Cada commit debe, al menos, importarse sin errores, algo que puedes comprobar con `git rebase -x 'python3 -c "import report"' main`. El commit final debe pasar `python3 -m pytest -q` (ejecuta las pruebas con pytest; `-q` significa salida silenciosa). En el comando `-x`, `-x` ejecuta el comando entre comillas después de cada commit reproducido y se detiene si falla.
  4. Haz un cambio pequeño más como commit `--fixup` e incorpóralo con `--autosquash`.
- **Entregable:** `git log --oneline main..` antes y después, y el plan de rebase que usaste.

### Laboratorio T3.3: Bisect, blame, pickaxe

- **Objetivo:** encontrar el commit que rompe y explicarlo.
- **Preparación:** `make_bisect_scenario.sh /tmp/t3-bisect`.
- **Pasos:**
  1. Confirma que `python3 check.py` pasa en el primer commit y falla en `HEAD`.
  2. Ejecuta `git bisect run python3 check.py` (`check.py` es un script pequeño que termina con 0 o 1; véase [`lab/make_bisect_scenario.sh`](lab/make_bisect_scenario.sh)). Anota el número de pasos.
  3. Usa `git blame` y `git log -S` para confirmar al culpable y leer su mensaje.
  4. Explica en dos frases por qué la «simplificación» es incorrecta. Pista: la coma flotante (las computadoras guardan decimales como 0.15 de forma aproximada, así que la aritmética puede desviarse en cantidades diminutas; Módulo 09) y el dinero en centavos.
  5. Dale a un modelo local solo el diff del commit malo y pregúntale si es una refactorización segura. ¿Detectó el error?
- **Entregable:** la salida de bisect, tu explicación y el veredicto del modelo.

### Laboratorio T3.4: Secretos y hooks

- **Objetivo:** demostrar que un secreto «borrado» sigue en el historial, eliminarlo y evitar que vuelva a ocurrir.
- **Preparación:** `make_secret_in_history_scenario.sh /tmp/t3-secret`. La clave es falsa.
- **Pasos:**
  1. Demuestra que los archivos actuales están limpios pero `git log -S FAKE_API_KEY` la encuentra.
  2. Elimínala del historial con rebase interactivo (`drop` del commit que la añadió) o con git filter-repo si lo tienes instalado.
  3. Demuestra que `git rev-list --all --reflog | xargs git grep -l FAKE_API_KEY` (lista todos los commits alcanzables desde cualquier rama o desde el reflog, y la tubería `|` pasa esa lista a `xargs`, que ejecuta `git grep -l` para nombrar los archivos que contienen la clave en cada uno) aún la encuentra; luego caduca el reflog y ejecuta gc hasta que deje de encontrarla.
  4. Instala [`lab/hooks/pre-commit`](lab/hooks/pre-commit) e intenta hacer commit de la clave otra vez.
  5. Escribe la nota de incidente que enviarías si este repositorio se hubiera enviado a un host público. ¿Qué haces primero?
- **Entregable:** los comandos y la salida, más la nota de incidente.

### Laboratorio T3.5 (opcional): Tres agentes, tres worktrees

Crea tres worktrees en tres ramas. Ejecuta una sesión distinta de Aider (Aider es un asistente de programación con IA para la terminal) en cada una, con una tarea pequeña diferente (corregir un error, añadir pruebas, actualizar la documentación). Un **conflicto de fusión** es cuando dos ramas cambiaron las mismas líneas y Git te pide que elijas. Revisa el diff de cada rama, fusiónalas de una en una y resuelve a mano cualquier conflicto. Luego elimina los worktrees.

## Lista de comprobación de revisión

Cuando un agente de IA (o un compañero) proponga comandos de Git, comprueba:

- [ ] ¿Algún comando descarta trabajo sin commit (`reset --hard`, `checkout .`, `restore .`, `clean -f`, `stash drop`)? ¿Es intencionado y hay una copia de seguridad?
- [ ] ¿Reescribe commits (`amend`, `rebase`, `reset` a un commit más antiguo, `filter-repo`)? ¿Se ha hecho push de esos commits?
- [ ] ¿Hay un `push --force` (sobrescribir la rama remota)? ¿Podría ser `--force-with-lease`, o evitarse del todo con `revert`?
- [ ] Tras resolver un conflicto, ¿el diff conserva la intención de ambos lados? ¿Pasan las pruebas de ambos cambios?
- [ ] Antes de hacer commit, ¿revisaste `git status` en busca de secretos, entornos, salida de compilación y archivos grandes?
- [ ] Si se hizo commit de un secreto, ¿se rotó antes que nada?
- [ ] ¿Pasará cada commit las pruebas por sí solo, para que `bisect` y `revert` sigan siendo utilizables?

## Ejercicios

1. Tu último commit (sin push) tiene un mensaje equivocado y le falta `tests/test_api.py`. Da los comandos exactos para arreglar ambas cosas.
2. Un compañero hizo push ayer a `main` de un commit que rompió producción. Otros han hecho pull desde entonces (lo descargaron a sus propias copias). ¿Qué comando lo deshace y por qué no `reset`?
3. Después de `git reset --mixed HEAD~1`, ¿dónde está el cambio del commit deshecho? ¿Y después de `--soft`? ¿Y de `--hard`?
4. Un agente ejecutó `git reset --hard origin/main` (mover tu rama para que coincida con el `main` del remoto, descartando las diferencias locales) en tu rama de funcionalidad. Tus tres commits locales nunca se habían enviado con push. ¿Se pueden recuperar? ¿Cómo?
5. ★ Un agente ejecutó `git checkout .` (sobrescribir cada archivo con su versión del último commit) con dos horas de ediciones sin preparar. ¿Se pueden recuperar mediante Git? ¿Qué hábito habría evitado la pérdida?
6. Bisect sobre 1,000 commits: ¿aproximadamente cuántas ejecuciones de la prueba hacen falta (pista: ¿cuántas veces puedes dividir 1,000 por la mitad)? ¿Y sobre 1,000,000?
7. `git bisect run ./check.sh` culpa a un commit que solo edita `README.md`. Da dos explicaciones posibles.
8. Escribe el comando `git log` que encuentra qué commit introdujo por primera vez la cadena `MAX_RETRIES = 5`.
9. ★ Se hizo push de una clave a un repositorio público hace diez minutos y se eliminó en un commit nuevo dos minutos después. Enumera tu respuesta en orden e indica qué paso es el más importante.
10. ¿Por qué dos worktrees no pueden tener la misma rama activa? ¿Qué saldría mal si pudieran?

## Ideas clave

- Conoce los **tres lugares** (árbol de trabajo, índice, rama). Todo comando de deshacer se define por cuál de ellos cambia.
- **¿Con push? Revert. ¿Sin push? Reset, amend o rebase.**
- El **reflog** hace casi imposible perder trabajo que ya tiene commit, así que haz commit pronto, sobre todo antes de las sesiones con agentes. Las ediciones sin commit no tienen red de seguridad.
- Limpia el historial de tu rama **antes** de la revisión; nunca reescribas un historial que otros tienen.
- `bisect` encuentra el commit que rompe en log₂ n pasos (el número de veces que n se puede dividir por la mitad); `blame` y `log -S` te dicen por qué existe una línea.
- Dale a cada agente su propio **worktree** y rama.
- Un secreto que llegó a un commit es un secreto filtrado: **rota primero**, luego reescribe el historial y después añade un escáner pre-commit.

## Lecturas adicionales

- Scott Chacon y Ben Straub, [*Pro Git*](https://git-scm.com/book/en/v2), capítulos 2.4 (Undoing Things), 7.3 (Stashing), 7.6 (Rewriting History), 7.10 (Debugging with Git).
- Páginas de referencia de [`git reflog`](https://git-scm.com/docs/git-reflog), [`git bisect`](https://git-scm.com/docs/git-bisect) y [`git worktree`](https://git-scm.com/docs/git-worktree).
- GitHub Docs, [Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).
- [git filter-repo](https://github.com/newren/git-filter-repo) y [pre-commit](https://pre-commit.com).
- [Oh Shit, Git!?!](https://ohshitgit.com): recetas en lenguaje sencillo para errores comunes.

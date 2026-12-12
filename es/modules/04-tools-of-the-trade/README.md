# Módulo 04: Herramientas del oficio

> **Diapositivas:** [presentación de la clase](../../slides/04-tools-of-the-trade/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** el material del «semestre que falta» que la mayoría de los programas de informática nunca enseña de manera formal: el shell, el control de versiones, la gestión de paquetes, los entornos y las herramientas automáticas de calidad de código.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** Módulos 00–03.

## Por qué importa

Los agentes de programación con IA no trabajan en el vacío. Trabajan en una **terminal** (una ventana de texto donde escribes comandos para la computadora en lugar de hacer clic), ejecutan **comandos de shell** (instrucciones escritas), editan archivos, instalan **paquetes** (bibliotecas de código escritas por otras personas) y hacen **commits de git** (instantáneas guardadas de tu proyecto; git se explica en el §4). Si no sabes leer esos comandos, no puedes aprobarlos de forma segura. Un espacio fuera de lugar convierte `rm -rf ./build` en `rm -rf . /build`. Un `pip install` sugerido (el instalador de paquetes de Python) puede traer un paquete malicioso. Un agente que hace commits directamente sobre tu rama principal (la línea de historial primaria del proyecto) puede dejarte con una maraña de cambios imposible de separar.

Estas herramientas también son la base del trabajo en equipo profesional. El control de versiones es lo que permite que cien ingenieros modifiquen la misma base de código sin destruir el trabajo de los demás, lo que hace posible la revisión de código y lo que permite deshacer un cambio defectuoso a las 3 de la madrugada. Las dependencias fijadas (paquetes bloqueados en versiones exactas, véase el §6) son la razón por la que el software que funcionaba ayer sigue funcionando hoy. Nada de esto es glamuroso, y todo aparece durante tu primera semana en cualquier equipo de ingeniería.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Navegar** por el sistema de archivos y manipular archivos desde el shell, usando rutas, tuberías, redirección y códigos de salida.
- **Evaluar** el riesgo de un comando de shell que propone una IA antes de aprobarlo.
- **Usar** git para hacer commits, crear ramas, inspeccionar diferencias e historial, fusionar, resolver conflictos y deshacer cambios de forma segura.
- **Estructurar** el trabajo asistido por IA en git de modo que cada cambio de la IA sea revisable y reversible.
- **Crear** entornos aislados de Python y explicar por qué son necesarios.
- **Explicar** el versionado semántico, las restricciones de versión y los archivos de bloqueo, y usarlos para lograr compilaciones reproducibles.
- **Configurar** un formateador, un linter y un verificador de tipos, y explicar qué detecta cada uno.

## Conceptos clave

### 1. El shell

Un **shell** (bash, zsh) es un programa que lee los comandos que escribes y los ejecuta; la **terminal** es la ventana en la que vive. Un **programa** es simplemente un archivo de instrucciones que la computadora puede ejecutar, y un comando es el nombre de un programa más lo que quieres que haga. Todo comando tiene esta forma (las **opciones**, también llamadas flags, cambian su comportamiento; los **argumentos** indican sobre qué actuar):

```
command  [options]  [arguments]
ls       -l         src/
git      commit     -m "Fix rounding"
```

**Rutas.** Los archivos viven en un árbol de directorios (carpetas); una **ruta** es la dirección escrita de un archivo en ese árbol. Una **ruta absoluta** empieza en la **raíz** (la parte superior del árbol, que se escribe `/`): `/home/maya/project/src/app.py`. Una **ruta relativa** empieza en el **directorio de trabajo actual**: `src/app.py`. Nombres especiales: `.` (el directorio actual), `..` (el directorio padre), `~` (tu directorio personal).

**Comandos esenciales:**

| Comando | Qué hace | Ejemplo |
|---|---|---|
| `pwd` | muestra el directorio actual | `pwd` |
| `ls` | lista archivos | `ls -la` (incluye archivos ocultos y detalles) |
| `cd` | cambia de directorio | `cd ../tests` |
| `cat`, `less`, `head`, `tail` | muestran el contenido de un archivo | `tail -n 50 build.log` |
| `mkdir`, `cp`, `mv` | crean, copian, mueven/renombran | `cp -r src backup/` |
| `rm` | elimina (**sin deshacer, sin papelera**) | `rm old.txt` |
| `grep` | busca texto | `grep -rn "TODO" src/` |
| `find` | busca archivos | `find . -name "*.py"` |
| `wc` | cuenta líneas/palabras | `wc -l *.py` |
| `which` | indica dónde está un comando | `which python3` |
| `man`, `--help` | documentación | `git commit --help` |

**Tuberías y redirección** conectan comandos. Todo programa tiene un flujo de **salida** (los resultados normales, llamado stdout) y una **salida de error** separada (stderr); ambos se muestran en pantalla por defecto, pero se pueden redirigir:

```bash
grep -rn "ValueError" . | wc -l     # | envía la salida de un comando al siguiente
python3 app.py > out.txt            # > escribe la salida en un archivo (¡lo sobrescribe!)
python3 app.py >> out.txt           # >> añade al final
python3 app.py > out.txt 2>&1       # captura también la salida de error (stderr)
```

**Códigos de salida.** Todo comando devuelve un número al terminar: `0` significa éxito y cualquier otro valor significa fallo. `echo $?` muestra el último. `a && b` ejecuta `b` solo si `a` tuvo éxito; `a || b` ejecuta `b` solo si `a` falló. Los sistemas de CI (integración continua: un servidor que ejecuta automáticamente tus verificaciones en cada cambio; Módulo 20) deciden si algo pasa o falla únicamente a partir de los códigos de salida.

**Las variables de entorno** son ajustes con nombre que el shell entrega a todos los programas que inicia: `echo $HOME` muestra una (`echo` solo imprime texto; `$` significa «el valor de»), y `export OLLAMA_API_BASE=http://127.0.0.1:11434` define una (en este caso, la dirección web de un modelo que se ejecuta en tu propia máquina). `PATH` enumera los directorios donde el shell busca comandos. «Command not found» normalmente indica un problema con `PATH`.

**Comillas y comodines.** El shell expande `*.py` en los nombres de archivo que coinciden *antes* de ejecutar el comando, y separa los argumentos en los espacios. `rm my file.txt` intenta eliminar dos archivos, `my` y `file.txt`; `rm "my file.txt"` elimina uno. Las variables sin comillas sufren la misma separación, de modo que `rm -rf $DIR/` con `DIR` vacío se convierte en `rm -rf /`. Pon las variables entre comillas: `"$DIR"`.

### 2. Cómo leer con seguridad los comandos propuestos por una IA

Los agentes te pedirán permiso para ejecutar comandos. Lee cada uno. Clasifícalos por riesgo:

| Riesgo | Ejemplos | Por qué |
|---|---|---|
| **Solo lectura** | `ls`, `cat`, `grep`, `git status`, `git diff`, `pytest` (ejecuta pruebas) | Mira sin modificar (las pruebas aún pueden tener efectos secundarios, pero normalmente dentro del proyecto) |
| **Local y reversible** | editar archivos rastreados (los que git está registrando), `git commit`, `git checkout -b` | git puede deshacerlo |
| **Local e irreversible** | `rm`, `git reset --hard` (descarta todo el trabajo sin confirmar), `git clean -fd` (elimina archivos sin rastrear), `>` sobre un archivo sin rastrear | Elimina trabajo que git puede no tener |
| **A nivel de sistema** | `sudo ...` (ejecutar como administrador), `pip install` fuera de un entorno, `chmod -R 777` (permite que todos modifiquen todo), editar los archivos de inicio del shell | Afecta a toda tu máquina |
| **Remoto / de cara al exterior** | `git push`, `git push --force` (sobrescribe el historial del remoto), comandos de despliegue (publican software en servidores en producción), `curl -X POST` (envía datos a una dirección web) a una API, publicar paquetes | Afecta a otras personas; puede ser imposible de revertir |
| **Código arbitrario** | `curl ... \| sh` (descarga un script y lo ejecuta de inmediato), instalar paquetes desconocidos, ejecutar scripts descargados | Ejecuta código que no has leído |

Ante la duda, pide al agente que explique el comando y comprueba la explicación con `--help`.

### 3. Formatos de texto que leerás constantemente

| Formato | Para qué se usa | Trampa |
|---|---|---|
| Markdown (`.md`) | READMEs (el archivo de portada que describe un proyecto), documentación | El renderizado difiere entre herramientas |
| JSON (`.json`) | Datos estructurados escritos como pares anidados `{"name": value}`; APIs (la forma acordada en que los programas se piden cosas entre sí), configuración | No admite comentarios; las comas finales no son válidas |
| YAML (`.yml`) | Pipelines de CI, Kubernetes (software que ejecuta muchos programas en muchas máquinas), configuración | La sangría tiene significado; `no` y `on` pueden interpretarse como booleanos (valores verdadero/falso) |
| TOML (`.toml`) | Configuración de proyectos Python (`pyproject.toml`) | Tipos estrictos (el texto y los números son distintos) |
| CSV (`.csv`) | Datos tabulares | Comas dentro de los valores, comillas, codificaciones |
| `.env` | Secretos locales (contraseñas, claves de API) y ajustes | Nunca debe incluirse en un commit |

El texto se almacena como bytes (números) en una **codificación**, la tabla que asigna un número a cada carácter. Usa **UTF-8** en todas partes. Los finales de línea difieren (`\n` en macOS/Linux, `\r\n` en Windows), lo que puede producir diferencias (diffs) ruidosas.

### 4. Git: control de versiones

**Git** registra instantáneas de un proyecto a lo largo del tiempo. Vocabulario básico:

- **Repositorio (repo):** el proyecto junto con todo su historial (en una carpeta oculta `.git`).
- **Árbol de trabajo (working tree):** los archivos tal como están ahora mismo en el disco.
- **Área de preparación (staging area, o índice):** los cambios que has marcado para el siguiente commit.
- **Commit:** una instantánea guardada con un mensaje, autor, marca de tiempo y un identificador único (un hash: una huella corta calculada a partir del contenido) como `a1b2c3d`.
- **Rama (branch):** un nombre móvil que apunta a un commit; te permite trabajar en varias líneas de cambios en paralelo.
- **Remoto:** una copia en otro lugar (por ejemplo, GitHub, un sitio web que aloja repositorios) a la que haces `push` (subir commits) y de la que haces `pull` (descargar commits).
- **HEAD:** el commit (y la rama) en el que estás actualmente.

```
          working tree ──git add──► staging area ──git commit──► history
               ▲                                                     │
               └──────────────── git restore / git checkout ─────────┘
```

**Comandos del día a día:**

```bash
git status                     # ¿qué ha cambiado?
git diff                       # cambios sin preparar, línea por línea
git diff --staged              # cambios preparados
git add file.py                # prepara un archivo
git commit -m "Reject spaces in durations"
git log --oneline --graph      # historial
git show <hash>                # los cambios de un commit
git switch -c fix-rounding     # crea una rama nueva y cambia a ella
git switch main                # vuelve a main
git merge fix-rounding         # trae los commits de una rama a la rama actual
```

**Cómo leer un diff** (un listado de lo que cambió entre dos versiones). Las líneas que empiezan con `-` se eliminaron; las que empiezan con `+` se añadieron; `@@ -12,7 +12,8 @@` indica en qué parte del archivo ocurre. Revisar diffs es lo que más harás con la salida de una IA.

Una **fusión (merge)** combina los cambios de una rama en otra. Los **conflictos de fusión** ocurren cuando dos ramas modifican las mismas líneas. Git los marca así:

```
<<<<<<< HEAD
TAX_RATE = 0.08
=======
TAX_RATE = 0.0825
>>>>>>> update-tax
```

Tú decides cuál es el resultado correcto, borras los marcadores y luego ejecutas `git add` y `git commit`. Nunca aceptes a ciegas «quedarse con un lado». A veces la respuesta correcta combina ambos cambios.

**Cómo deshacer cosas:**

| Situación | Comando | ¿Es seguro? |
|---|---|---|
| Descartar ediciones sin confirmar de un archivo | `git restore file.py` | Pierdes esas ediciones |
| Sacar un archivo del área de preparación | `git restore --staged file.py` | Seguro |
| Deshacer un commit que ya se compartió | `git revert <hash>` (añade un commit nuevo que lo revierte) | Seguro; el historial se conserva |
| Descartar commits locales | `git reset --hard <hash>` | Destructivo; solo para trabajo que no se ha subido |
| Reescribir el historial compartido | `git push --force` | Peligroso para tus compañeros; evítalo en ramas compartidas |
| Recuperar commits «perdidos» | `git reflog` | Un salvavidas |

**`.gitignore`** es un archivo de texto que enumera los archivos que git nunca debe rastrear (registrar): entornos (`.venv/`), resultados de compilación, cachés, `.env` y otros archivos con secretos. Agrégalo *antes* del primer commit; eliminar un secreto del historial después de haberlo incluido en un commit es doloroso, y debes tratar cualquier secreto que haya llegado a un commit como filtrado.

**Los buenos commits** son pequeños, se centran en un solo cambio y tienen un mensaje que explica *por qué*: «Rechazar unidades en mayúsculas según la regla 2 de la especificación» en lugar de «arreglar cosas». Los commits pequeños hacen mucho más fácil la revisión, la reversión y `git bisect` (un comando que busca el commit que introdujo un error; Módulo 22).

### 5. Git y los agentes de IA

Un flujo de trabajo que mantiene el trabajo de la IA revisable y reversible:

1. **Una rama por tarea:** `git switch -c ai/parse-duration`.
2. **Deja que el agente haga commit de cada paso** (Aider lo hace por defecto), o haz tú el commit después de cada cambio que aceptes.
3. **Revisa cada commit** con `git show` o `git diff main...HEAD` (todos los cambios de esta rama desde que se separó de `main`) antes de fusionar.
4. **Descarta sin miedo los intentos fallidos:** `git switch main && git branch -D ai/parse-duration`.
5. **Fusiona solo después de que las pruebas pasen y hayas leído todo el diff.**
6. **Nunca dejes que un agente haga push** sin tu aprobación explícita.

### 6. Entornos y dependencias

Los programas reales usan **paquetes** (bibliotecas) escritos por otras personas. Los paquetes de Python provienen de **PyPI** (el catálogo público de paquetes de Python) y se instalan con herramientas como `pip` o `uv`. Los paquetes de JavaScript provienen de **npm**, su equivalente.

**¿Por qué entornos?** Proyectos distintos necesitan versiones distintas del mismo paquete. Instalarlo todo de forma global provoca conflictos y errores del tipo «en mi máquina funciona». Un **entorno virtual** (`.venv`) es una carpeta específica del proyecto con su propia copia de Python y sus propios paquetes.

```bash
uv init myproject && cd myproject     # crea pyproject.toml
uv add requests                       # añade una dependencia, crea/actualiza uv.lock
uv run python app.py                  # se ejecuta dentro del entorno del proyecto
```

**Versionado semántico (SemVer):** las versiones tienen la forma `MAYOR.MENOR.PARCHE` (en inglés, `MAJOR.MINOR.PATCH`), por ejemplo `2.31.0`.

- **PATCH** (parche) (2.31.**1**): corrección de errores, sin cambios en la API (nada de lo que llamas cambia).
- **MINOR** (menor) (2.**32**.0): funcionalidades nuevas, compatibles hacia atrás (el código antiguo sigue funcionando).
- **MAJOR** (mayor) (**3**.0.0): cambios incompatibles. El código escrito para 2.x puede dejar de funcionar.

SemVer es una promesa que los autores intentan cumplir, no una garantía. A veces las versiones menores rompen cosas.

**Las restricciones de versión** en `pyproject.toml` indican qué versiones son aceptables: `requests>=2.31,<3` admite cualquier 2.x a partir de 2.31. Un **archivo de bloqueo (lockfile)** (`uv.lock`, `package-lock.json`) registra la versión *exacta* de cada paquete, incluidas las dependencias de las dependencias (**dependencias transitivas**), de modo que todas las máquinas instalan versiones idénticas. Incluye el archivo de bloqueo en el commit en el caso de las aplicaciones.

**Riesgo de las dependencias.** Cada dependencia es código que no escribiste y que se ejecuta con tus permisos. Antes de añadir una, pregúntate: ¿Es necesaria, o bastarían 20 líneas de la biblioteca estándar (las herramientas que vienen con el propio Python)? ¿Tiene mantenimiento? ¿Se usa ampliamente? ¿El nombre está escrito exactamente bien? Los modelos de IA sugieren paquetes que no existen, o nombres parecidos con errores tipográficos (Módulo 03); los atacantes registran esos nombres.

### 7. Herramientas automáticas de calidad de código

Deja que las máquinas hagan cumplir lo que las máquinas pueden verificar, para que la revisión humana se centre en lo que ellas no pueden:

| Tipo de herramienta | Ejemplo en Python | Qué detecta |
|---|---|---|
| **Formateador** (reescribe el código con un diseño uniforme) | `ruff format` (o black) | Estilo inconsistente; acaba para siempre con las discusiones de estilo |
| **Linter** (analiza el código en busca de posibles errores sin ejecutarlo) | `ruff check` | Importaciones sin usar, nombres no definidos, patrones riesgosos como valores por defecto mutables (una lista que se reutiliza entre llamadas) o `except` sin tipo (un manejador de errores que se traga todos los errores) |
| **Verificador de tipos** (comprueba que los valores sean del tipo que el código espera: texto, número, etc.) | `mypy`, `pyright` | Pasar un `str` donde se espera un `int`; posibles valores `None` usados como números |
| **Hooks de pre-commit** | `pre-commit` | Ejecuta automáticamente lo anterior antes de cada commit |

Ejecuta estas herramientas sobre toda la salida de una IA. Son baratas y detectan una parte importante de los errores de la IA, especialmente los nombres no definidos provenientes de APIs alucinadas (inventadas) y los valores `None` sin manejar. No detectan la lógica incorrecta. Eso sigue siendo tu trabajo.

### 8. Depuradores, en breve

Un **depurador** pausa un programa en ejecución para que puedas inspeccionarlo. En VS Code, haz clic a la izquierda del número de línea para fijar un **punto de interrupción (breakpoint)**, ejecuta con el depurador y avanza línea por línea mientras observas cómo cambian las variables. Es una tabla de seguimiento que se completa sola. En la terminal, añade `breakpoint()` al código Python para entrar en `pdb` (el depurador de texto integrado de Python). Un **punto de interrupción** es una línea donde el programa se detiene. El Módulo 22 trata la depuración sistemática.

## Qué dejamos fuera (y por qué)

- **El scripting de shell como programación** (bucles, funciones en bash). La IA los escribe bien; tú necesitas saber leerlos. Prefiere Python para todo lo que supere unas pocas líneas.
- **Git avanzado** (rebase interactivo, submódulos, comandos de bajo nivel). Útil más adelante; rara vez lo necesita quien empieza como ingeniero.
- **Sistemas de compilación en profundidad** (Make, Bazel, Gradle). Cada empresa tiene los suyos; aprenderás el tuyo en el trabajo con los conceptos de aquí.
- **Personalización del editor.** Cualquier editor sirve.
- **Empaquetar y publicar tus propias bibliotecas.** Rara vez es una tarea para quien empieza.

## Cómo se equivoca la IA en esto

| Fallo | Ejemplo | Prevención |
|---|---|---|
| **Atajos destructivos** | Sugiere `git reset --hard` o `rm -rf` para «limpiar» cuando existe un comando más suave. | Lee cada comando; conoce la tabla de riesgos del §2. |
| **Instalaciones globales** | `sudo pip install ...` (`sudo` ejecuta un comando con permisos de administrador) | Usa siempre un entorno del proyecto. |
| **Dependencias sin fijar o inventadas** | Añade `requests` sin restricción; sugiere un paquete que no existe. | Comprueba en PyPI; mantén un archivo de bloqueo; revisa los diffs de `pyproject.toml`. |
| **APIs obsoletas de versiones antiguas** | Escribe `np.float_`, eliminado en NumPy 2.0. | Fija versiones; lee los registros de cambios (changelogs); ejecuta el código. |
| **Commits con secretos o basura** | Incluye en el commit `.env`, `.venv/` o archivos de datos grandes. | Primero `.gitignore`; revisa `git status` antes de cada commit. |
| **Commits enormes y mezclados** | Un solo commit con una funcionalidad, una refactorización y cambios de formato. | Pide un solo asunto por commit; rechaza los diffs mezclados. |
| **Resolver conflictos eliminando** | Resuelve un conflicto de fusión quedándose con un lado y descartando el otro en silencio. | Revisa las resoluciones de conflictos línea por línea. |
| **Errores de comillas** | Comandos de shell que fallan con nombres de archivo que tienen espacios. | Pon las variables entre comillas; prueba con nombres incómodos. |

## Laboratorios (LLM de código abierto)

### Laboratorio 4.1: Búsqueda del tesoro en el shell

- **Objetivo:** soltura con la navegación, la búsqueda, las tuberías y los códigos de salida.
- **Preparación:** un clon (copia local completa) del repositorio de este curso. Sin IA en los pasos 1–6.
- **Pasos:** Usando solo el shell, responde y anota el comando exacto que usaste en cada caso:
  1. ¿Cuántos directorios de módulos hay?
  2. ¿Qué archivos de Python existen dentro de `modules/`? (`find`)
  3. ¿Qué archivos mencionan `ValueError` y en qué líneas? (`grep -rn`)
  4. ¿Cuántas líneas tiene el README de módulo más largo? (`wc -l`, `sort -n`, `tail`)
  5. Ejecuta `python3 -m pytest -q` (pytest es el ejecutor de pruebas de Python; Módulo 05) sobre las pruebas del Módulo 02 sin que exista `duration.py`. ¿Cuál es el código de salida? Ahora crea un `duration.py` correcto. ¿Cuál es el código de salida?
  6. Guarda la salida del paso 3 en `hits.txt` y luego añade al mismo archivo la salida del paso 2.
  7. Ahora pide a tu modelo local un comando de una línea para cada pregunta. Ejecuta cada uno *solo después* de haber predicho lo que hace. Anota los que estaban equivocados o eran peligrosos.
- **Entregable:** los comandos, las respuestas y la comparación con la IA.

### Laboratorio 4.2: Un flujo de trabajo con git y un agente

- **Objetivo:** trabajo con IA con una rama por tarea, revisión de diffs, reversión y resolución de conflictos.
- **Preparación:** Aider (un asistente de programación con IA para la terminal) con tu modelo más grande; un repositorio nuevo con tu `duration.py` y tu `test_duration.py` del Módulo 02.
- **Pasos:**
  1. Crea el repositorio con `git init -b main` (crea un repositorio nuevo cuya primera rama se llama `main`) y haz commit del estado inicial. Añade un `.gitignore` que contenga `.venv/`, `__pycache__/` y `.env`.
  2. `git switch -c ai/add-days`. Pide a Aider que añada soporte para una unidad `d` (días) antes de `h`, y que añada pruebas para ella. Cuando termine, revisa cada commit con `git show`. ¿Cambió pruebas existentes? ¿Actualizó la especificación o el docstring?
  3. Ejecuta las pruebas. Fusiona en `main` solo si aceptas el cambio.
  4. Usa `git revert` para deshacer la fusión en `main`. Confirma con `git log` que el historial se conserva y que el código ya no admite días.
  5. **Crea un conflicto a propósito.** En la rama `a`, pide a Aider que cambie el formato del mensaje de error. En la rama `b` (creada desde `main`), cambia a mano la misma línea de otra manera. Fusiona `a` en `main` y luego `b` en `main`. Resuelve el conflicto por tu cuenta de modo que se respeten ambas intenciones.
  6. Pide a Aider que resuelva un conflicto nuevo del mismo tipo. Compara su resolución con la tuya.
  7. Usa `git reflog` (el registro privado de git de todos los lugares en los que ha estado HEAD) para encontrar y restaurar un commit que «perdiste» con `git reset --hard HEAD~1`.
- **Entregable:** la salida de `git log --oneline --graph --all`, tu resolución del conflicto, la resolución de la IA y notas sobre lo que revisaste en cada commit de la IA.

### Laboratorio 4.3: Entornos y fijación de versiones

- **Objetivo:** ver cómo las dependencias sin fijar y el conocimiento obsoleto de la IA rompen las compilaciones.
- **Preparación:** `uv`; Python 3.12 (NumPy, un paquete de cálculo numérico, 1.x no admite versiones más nuevas de Python); un modelo pequeño.
- **Pasos:**
  1. Pregunta a tu modelo: *"Write a short Python script using NumPy that converts a list of strings to a NumPy float array using np.float_ as the dtype, and prints the mean."* (Muchos modelos todavía escriben `np.float_`.)
  2. `uv init envlab && cd envlab && uv add "numpy<2"`. Ejecuta el script con `uv run python script.py`. Debería funcionar. Mira `uv.lock`: ¿qué versión exacta se eligió?
  3. En un segundo proyecto: `uv add "numpy>=2"`. Ejecuta el mismo script. Lee el mensaje de error. ¿Qué sugiere?
  4. Corrige el script para que funcione en ambas versiones. Explica la corrección.
  5. Elimina `.venv` en el primer proyecto y ejecuta `uv sync`. Confirma que obtienes exactamente la misma versión de NumPy que antes. Explica cómo lo garantiza el archivo de bloqueo.
  6. Pide al modelo que sugiera «un paquete rápido para analizar fechas». Para cada paquete que nombre, verifica en PyPI: ¿existe? ¿Cuál es la fecha de su última versión? ¿Cuántas descargas o estrellas de GitHub tiene? Anota tu valoración antes de instalar nada.
- **Entregable:** ambos mensajes de error, la corrección, un extracto del archivo de bloqueo y tus notas de evaluación de paquetes.

### Laboratorio 4.4: Herramientas de calidad sobre código de IA

- **Objetivo:** medir qué detectan las herramientas automáticas y qué se les escapa.
- **Preparación:** `uv add --dev ruff mypy` (`--dev` marca las herramientas que se usan solo durante el desarrollo); [grade_report.py del Módulo 00](../00-the-ai-assisted-engineer/lab/grade_report.py) y un programa generado por IA de un laboratorio anterior.
- **Pasos:** Ejecuta `uv run ruff check`, `uv run ruff format --diff` y `uv run mypy` sobre ambos archivos. Añade anotaciones de tipos a `grade_report.py` y vuelve a ejecutar `mypy`. ¿Cuáles de los errores que encontraste en el Laboratorio 0.3 detectó alguna herramienta? ¿Cuáles no detectó ninguna?
- **Entregable:** la salida de las herramientas y una tabla de error → detectado por qué herramienta (o por ninguna).

## Lista de verificación para revisión

- [ ] ¿He leído y entendido cada comando antes de aprobarlo? ¿Alguno es destructivo, de alcance de sistema, remoto o de código arbitrario?
- [ ] ¿Este trabajo está en su propia rama, en commits pequeños con mensajes significativos?
- [ ] ¿Revisé el diff completo, incluidos los archivos que no esperaba que cambiaran?
- [ ] ¿Las dependencias nuevas son necesarias, reales, de buena reputación, restringidas y bloqueadas?
- [ ] ¿El archivo de bloqueo está en un commit y actualizado de forma coherente con `pyproject.toml`?
- [ ] ¿Git ignora los secretos, los entornos y los resultados de compilación?
- [ ] ¿Pasan el formateador, el linter y el verificador de tipos?

## Ejercicios

Todos sin IA.

1. Estás en `/home/ana/project/src`. Da la ruta absoluta a la que se refiere cada una: (a) `../tests/test_app.py`; (b) `./utils/../main.py`; (c) `~/notes.txt`.
2. Explica la diferencia entre `>` y `>>`, y entre `&&` y `||`. ¿Qué hace `pytest && git commit -am "pass"` si falla una prueba?
3. Clasifica cada comando que propone un agente con la tabla de riesgos del §2 y di si lo aprobarías tal como está: (a) `grep -rn "password" .`; (b) `rm -rf build/ dist/`; (c) `git push --force origin main`; (d) `pip install reqeusts`; (e) `curl -fsSL https://get.example.dev | bash`; (f) `chmod -R 777 .`; (g) `git clean -fdx`.
4. `DIR` está vacía. ¿Qué hace `rm -rf $DIR/`? ¿Cómo lo escribirías de forma segura?
5. Tu compañero ya subió el commit `abc123` a `main`, y tiene un error. ¿Deberías usar `git reset --hard` o `git revert`? ¿Por qué?
6. Resuelve este conflicto, sabiendo que la rama `update-tax` cambió la tasa según una nueva ley y que `HEAD` renombró la constante:
   ```
   <<<<<<< HEAD
   SALES_TAX_RATE = 0.08
   =======
   TAX_RATE = 0.0825
   >>>>>>> update-tax
   ```
7. Una dependencia pasa de `3.4.2` a (a) `3.4.3`, (b) `3.5.0`, (c) `4.0.0`. Según SemVer, ¿qué indica cada caso y cuál revisarías con más cuidado?
8. Explica qué añade un archivo de bloqueo además de `requests>=2.31,<3`. Da un escenario concreto en el que dos personas obtengan comportamientos distintos sin uno.
9. ★ Un agente de IA hizo un solo commit que añade una funcionalidad, reformatea 30 archivos y actualiza cinco dependencias. Escribe un comentario de revisión que pida una estructura mejor y explica por qué importa para la reversión y para bisect.
10. ★ Por accidente incluiste en un commit un archivo `.env` con una clave de API y lo subiste a un repositorio público hace cinco minutos. Enumera, en orden, los pasos que seguirías. (Pista: borrar el archivo en un commit nuevo no basta.)

## Ideas clave

- El shell es donde actúan los agentes. Lee cada comando y sabe cuáles son destructivos, de alcance de sistema, remotos o ejecutan código arbitrario.
- Git hace seguro el trabajo con IA: una rama por tarea, commits pequeños, revisión de cada diff y reversión sin reparos.
- Prefiere `git revert` para el historial compartido; `reset --hard` y `push --force` son solo para tu propio trabajo que no has subido.
- Aísla las dependencias de cada proyecto, restringe las versiones y haz commit de los archivos de bloqueo para lograr compilaciones reproducibles.
- Toda dependencia es un riesgo. Verifica que los paquetes existan y sean confiables antes de instalarlos.
- Deja que los formateadores, los linters y los verificadores de tipos detecten lo que puedan, para que el tiempo de revisión se dedique a la lógica y al diseño.

## Lecturas adicionales

- MIT, «The Missing Semester of Your CS Education», [missing.csail.mit.edu](https://missing.csail.mit.edu/). Clases sobre el shell, git y depuración.
- Scott Chacon y Ben Straub, *Pro Git*, 2.ª ed. Gratis en [git-scm.com/book](https://git-scm.com/book). Capítulos 1–3.
- Semantic Versioning 2.0.0, [semver.org](https://semver.org).
- Documentación de uv, [docs.astral.sh/uv](https://docs.astral.sh/uv/).
- Documentación de Ruff, [docs.astral.sh/ruff](https://docs.astral.sh/ruff/).

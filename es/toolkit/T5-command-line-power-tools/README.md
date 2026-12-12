# Herramientas T5: utilidades avanzadas de la línea de comandos

> **Presentación:** [presentación de la clase](../../slides/T5-command-line-power-tools/index.html), con pipelines animados y salidas reales capturadas
> **Sustituye / condensa:** el material de «semestre perdido» (missing semester) que la mayoría de las carreras de informática deja al azar: búsqueda, procesamiento de texto, JSON, HTTP desde la terminal, máquinas remotas, ejecutores de tareas y scripts de shell seguros.
> **Duración:** taller de 90 minutos (semestre 1, semana 8) + 2–3 horas de práctica
> **Requisitos previos:** [04 Herramientas del oficio](../../modules/04-tools-of-the-trade/) (fundamentos del shell, pipes, comillas, lectura de comandos propuestos por la IA)

## Términos clave (en lenguaje sencillo)

- **Terminal / shell:** la terminal es la ventana de texto; el **shell** (normalmente `bash` o `zsh`) es el programa que hay dentro, que lee los comandos que escribes y los ejecuta.
- **Comando y opción (flag):** un comando es un programa que ejecutas por su nombre (`sort`); una **opción** (flag) como `-n` cambia su comportamiento; un **argumento** es aquello sobre lo que trabaja (el nombre de un archivo).
- **Programa / proceso:** un programa es un archivo de instrucciones; un **proceso** es una copia en ejecución. Cada proceso tiene un **código de salida**, un número que informa al terminar: `0` significa éxito y cualquier otro valor significa fallo (`$?` guarda el último).
- **stdin / stdout:** todo proceso lee su entrada de la *entrada estándar* y escribe sus resultados en la *salida estándar* (por defecto, tu teclado y tu pantalla). El **pipe** `|` pasa la salida de un comando como entrada del siguiente; `>` envía la salida a un archivo; `/dev/null` es un archivo especial que descarta todo lo que se escribe en él.
- **Expresión regular (regex):** un lenguaje compacto de patrones para texto; por ejemplo, `5\d\d` significa «un 5 seguido de dos dígitos».
- **JSON:** un formato de texto plano para datos estructurados: `{"status":503,"path":"/v1/holds"}` es un *objeto* con campos con nombre. JSON Lines (`.jsonl`) pone un objeto por línea.
- **HTTP / API / servidor:** un **servidor** es un programa que espera solicitudes; **HTTP** es el formato estándar de esas solicitudes y respuestas a través de una red; una **API** es el menú de cosas que puedes pedirle a un servidor. Un **código de estado** HTTP indica cómo salió todo (200 OK, 404 no encontrado, 503 servicio no disponible); los **métodos** (GET lee, POST envía datos) indican lo que quieres.
- **Variable de entorno:** un ajuste con nombre que todo proceso hereda del shell, p. ej. `$TOKEN` o `$PATH`. **`PATH`** es la lista de carpetas en las que el shell busca cuando escribes el nombre de un comando.
- **Máquina remota / SSH:** otra computadora que controlas a través de la red; **SSH** (secure shell) es la forma cifrada de abrir un shell en ella.
- **Rutas del sistema de archivos:** `/` es la raíz (la cima) del sistema de archivos, `.` es la carpeta actual y `~` es tu carpeta personal. Un **glob** es un patrón con comodines como `*.py`. Los **archivos ocultos** tienen nombres que empiezan por `.`.
- **Git, en breve:** Git registra instantáneas de un proyecto; un **repositorio** es una carpeta de proyecto controlada por Git, y `.gitignore` enumera los archivos que Git debe omitir. Detalles en [T1](../T1-git-foundations/).

## Por qué importa

A las 2 de la madrugada, durante un incidente, nadie abre una hoja de cálculo. Alguien escribe `rg '"status":503' app.log | jq -r .service | sort | uniq -c` y tiene la respuesta en dos segundos. (En orden: buscar en el registro los errores 503, extraer el nombre del servicio, ordenar y contar cada nombre.) Una persona que trabaja como ingeniera responde a diario decenas de preguntas pequeñas desde la terminal: *¿Dónde se usa esta función? ¿Qué solicitudes fallaron? ¿Qué devuelve realmente esta API? ¿Ese servidor está en funcionamiento?* Cada una de esas preguntas se resuelve con unas pocas pulsaciones si dominas la herramienta y lleva veinte minutos si no.

La IA hace que esta habilidad sea más importante, no menos. Los agentes proponen comandos de shell constantemente, y tú tienes que aprobarlos. (Un *pipeline* es una cadena de varios comandos unidos con `|`.) Un pipeline que no sabes leer es uno que no puedes verificar, y un comando que no puedes verificar es uno que no deberías ejecutar. El Módulo 04 te enseñó a ordenar los comandos según su riesgo. Este módulo te enseña a **leer y escribir tú mismo los pipelines**, para que notes cuándo la solución de una línea de una IA está sutilmente equivocada. Un caso común: `grep 503` también encuentra al usuario `u0503` y una latencia de `1503`.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Encontrar** documentación rápidamente con `--help`, `man` y `tldr`, y verificar con ella la explicación que da una IA de una opción.
- **Buscar** en código y registros con `rg` y `find`: tipos de archivo, globs, líneas de contexto, salida con solo los nombres de archivo y cómo los archivos de exclusión cambian los resultados.
- **Componer** pipelines de texto (`sort`, `uniq -c`, `cut`, `wc`, `head`, `tail -f`, `awk`, `sed`, `xargs`) y **predecir** la salida de cada etapa.
- **Consultar** JSON con `jq`: acceso a campos, `select`, construcción de objetos, `map`, `-r`, `-s`.
- **Llamar** a APIs HTTP con `curl`: métodos, encabezados, cuerpos, `-i`/`-v`, medición de tiempos con `-w`, `--max-time`, `-f`.
- **Trabajar** en máquinas remotas con `ssh`, claves, `~/.ssh/config`, `scp`/`rsync` y `tmux`.
- **Escribir** un script de shell pequeño y seguro (`set -euo pipefail`, variables entre comillas, `${1:?}`) y recoger los comandos repetidos en un `Makefile`.
- **Revisar** los comandos de shell generados por una IA para detectar fallos silenciosos y errores que destruyen datos antes de ejecutarlos.

## Conceptos fundamentales

### 1. Obtener ayuda sin salir de la terminal

| Comando | Ideal para |
|---|---|
| `cmd --help` o `cmd -h` | Referencia rápida de opciones. Casi todas las herramientas la tienen. |
| `man cmd` | El manual completo (*man* = página de manual). Busca dentro con `/palabra`, `n` para la siguiente coincidencia y `q` para salir. |
| `tldr cmd` | Ejemplos de la comunidad de los cinco usos más comunes (instala `tldr` o `tealdeer`) |
| `type cmd`, `which cmd` | ¿Es un comando interno (parte del propio shell), un alias (un apodo que tú definiste) o un programa independiente, y dónde está (se busca mediante `PATH`)? |

Cuando una IA te explique una opción, compruébala en `--help`. Los modelos inventan con aplomo opciones que no existen, o confunden las variantes GNU y BSD/macOS (`sed -i ''` en macOS frente a `sed -i` en Linux). *GNU* es el conjunto de herramientas de Linux; *BSD* es la variante más antigua que usa macOS; difieren en pequeños detalles.

### 2. Búsqueda: `rg` (ripgrep) y `find`

`rg` busca en el contenido de los archivos de forma recursiva, rápida y, por defecto, **respeta `.gitignore`** y omite los archivos ocultos y binarios (que no son de texto). Las opciones siguientes: `-n` muestra los números de línea, `-C2` muestra 2 líneas de contexto alrededor de cada coincidencia, `-t py` limita a un tipo de archivo, `-l` enumera solo los nombres de archivo, `-g` filtra por glob (`!` excluye), `-F` trata el patrón como texto plano en lugar de una regex, `-uu` desactiva las reglas de exclusión y `-c` cuenta las líneas que coinciden.

```bash
rg TODO                       # every line containing TODO, with file:line
rg -n -C2 'def confirm'       # line numbers, 2 lines of context
rg -t py -l 'hold_seats'      # only Python files, print file names only
rg -g '!tests/*' 'db\.'       # glob exclude; regex escape for a literal dot
rg -F '"status":503' app.log  # fixed string (no regex)
rg -uu TODO                   # also search ignored and hidden files
rg -c ERROR app.log           # count matching lines
```

**Los archivos de exclusión cambian tu respuesta.** En el proyecto del laboratorio, `rg TODO` encuentra 3 archivos, pero `rg -uu TODO` encuentra 5, porque `node_modules/` está ignorado por Git y un hook de ejemplo en `.git/` contiene «TODO». Normalmente es lo que quieres, hasta que buscas algo que solo existe en un directorio ignorado.

**Cuidado: `rg` sin ruta dentro de un script puede leer la entrada estándar** (stdin, definida arriba). Cuando stdin no es una terminal (como en CI o en el shell de un agente), `rg pattern` puede quedarse esperando entrada para siempre. Pasa siempre una ruta: `rg pattern .`.

`find` busca por *metadatos* de los archivos (nombre, tipo, tamaño, antigüedad). Opciones: `-name` coincide con un glob, `-not -path` excluye una carpeta, `-type f` significa archivos regulares, `-size +10M` significa más de 10 megabytes, `-mtime +7` significa modificado hace más de 7 días y `-delete` elimina las coincidencias:

```bash
find . -name '*.py' -not -path './node_modules/*'
find . -type f -size +10M          # big files
find logs -name '*.log' -mtime +7  # modified more than 7 days ago
find . -name '*.pyc' -delete       # DANGER: preview without -delete first
```

### 3. Pipelines de texto

Cada herramienta hace una sola cosa; el pipe `|` las conecta. (En el ejemplo, una `\` al final de la línea solo continúa el comando en la siguiente, y `#` inicia un comentario que el shell ignora. `\d` en una regex significa «un dígito»; `[^"]*` significa «cualquier carácter excepto unas comillas».) **Lee un pipeline de izquierda a derecha y di qué produce cada etapa.**

```bash
rg '"status":5\d\d' app.log.jsonl \      # 294 lines: every 5xx response
  | rg -o '"path":"[^"]*"' \             # just the path field of each line
  | sort \                               # identical paths become adjacent
  | uniq -c \                            # count each run of identical lines
  | sort -rn \                           # biggest count first, numerically
  | head -3
#   90 "path":"/v1/events/{id}/seats"
#   83 "path":"/v1/events"
#   52 "path":"/v1/holds"
```

| Herramienta | Qué hace | Error clásico |
|---|---|---|
| `sort` | Ordena líneas; `-n` numérico, `-r` inverso, `-k2,2` por el campo 2, `-u` únicas | Sin `-n`, `992` queda después de `7231` |
| `uniq -c` | Cuenta las líneas duplicadas **adyacentes** | Sin un `sort` previo, cuenta rachas, no totales (244 líneas «únicas» en lugar de 7) |
| `cut -d, -f2` | Extrae un campo por delimitador (`-d,` = separar por comas, `-f2` = tomar el campo 2) | Falla con CSV entrecomillado que contiene comas |
| `wc -l` | Cuenta líneas (*word count*, `-l` = líneas) | No cuenta una última línea sin salto de línea |
| `head -n`, `tail -n`, `tail -f` | Las primeras o últimas *n* líneas, o seguir un archivo que crece | `tail -f` nunca termina; páralo con Ctrl-C |
| `awk '{print $3}'` | Procesamiento de campos y cálculos pequeños | Los campos se separan por espacios en blanco, salvo que indiques `-F` |
| `sed 's/a/b/g'` | Sustitución sobre un flujo de texto | `-i` edita en el sitio sin posibilidad de deshacer, y su sintaxis difiere en macOS |
| `xargs` | Convierte líneas de entrada en argumentos de otro comando | Los nombres de archivo con espacios lo rompen; usa `-0` con `find -print0` o `rg -0` (separan los nombres con un byte nulo en lugar de un salto de línea) |

**awk en dos líneas.** (Aquí `$1`, `$2` son los campos propios de awk, no variables del shell. Las llaves `{ }` contienen el código que se ejecuta por cada línea, `END` se ejecuta una vez tras la última línea y `s[$1]` es un diccionario indexado por el nombre del servicio.) `awk` ejecuta un programita para cada línea, con los campos en `$1`, `$2`, … y el número de línea en `NR`. Latencia promedio por servicio:

```bash
jq -r '"\(.service) \(.latency_ms)"' app.log.jsonl \
  | awk '{s[$1]+=$2; n[$1]++} END {for (k in s) printf "%s avg=%.0fms n=%d\n", k, s[k]/n[k], n[k]}'
# api-1 avg=75ms n=3986
# api-2 avg=348ms n=4081      <- something is wrong with api-2
# api-3 avg=76ms n=3933
```

**Percentiles desde la línea de comandos.** Ordena numéricamente y luego toma el valor en la posición `NR × p`:

```bash
jq -r 'select(.path=="/v1/holds/{id}/confirm") | .latency_ms' app.log.jsonl | sort -n \
  | awk '{a[NR]=$1} END {print "n="NR, "p50="a[int(NR*0.5)], "p95="a[int(NR*0.95)], "p99="a[int(NR*0.99)]}'
# n=1162 p50=144 p95=864 p99=3348
```

### 4. `jq`: un lenguaje de consulta para JSON

La mayoría de los registros, las APIs y los archivos de configuración son JSON (definido arriba, en los términos clave). Un *filtro* es una pequeña expresión que describe qué parte de los datos quieres; `.` significa «el valor actual», `.name` su campo `name`, `|` encadena filtros y `.[]` recorre cada elemento de un arreglo (lista). `jq` toma un **filtro** y lo aplica a cada valor JSON de la entrada.

| Filtro | Significado | Sobre el registro |
|---|---|---|
| `.` | El valor completo, con formato legible | Registros legibles |
| `.status` | Un campo | `200`, `429`, … |
| `-r .path` (`-r` = salida sin procesar, raw) | Cadenas sin comillas, para pasarlas a otras herramientas | `/v1/holds` |
| `select(.status >= 400)` | Conserva los valores para los que la condición es verdadera | Solo los fallos |
| `{path, status, ms: .latency_ms}` | Construye un objeto nuevo | Registros reducidos |
| `-c` | Una línea por resultado | Bueno para seguir encadenando |
| `-s 'map(.latency_ms) \| add / length'` | Absorbe (slurp) todas las líneas en un solo arreglo y luego calcula | `74.75` |
| `group_by(.service) \| map({service: .[0].service, n: length})` | Agrupar y contar | Totales por servicio |
| `.[] \| select(.seats_left > 0) \| .name` | Iterar sobre un arreglo | Eventos con asientos |

**Los campos ausentes son `null`, no errores.** `select(.a > 0)` descarta en silencio los registros sin `.a`, lo que puede hacer que el filtro de una IA parezca correcto en una muestra mientras cuenta de menos con datos reales.

### 5. `curl`: HTTP desde la terminal

`curl` envía una solicitud a una URL (dirección web) e imprime la respuesta. Opciones: `-s` silencioso (sin medidor de progreso), `-i` muestra los *encabezados* de la respuesta (líneas de metadatos como el tipo de contenido), `-v` detallado (las líneas `>` se envían, las `<` se reciben), `-o file` guarda el cuerpo en un archivo, `-X POST` elige el método, `-H` añade un encabezado, `-d` envía un cuerpo, `-w` imprime después los datos de tiempo que elijas y `-f` falla ante errores HTTP. `127.0.0.1` significa «esta misma computadora»; `8055` es el *puerto* (con qué programa de ella hablar). Un *token de portador* (bearer token) es una cadena secreta que demuestra quién eres.

```bash
curl -s http://127.0.0.1:8055/v1/events                    # GET, body only
curl -i http://127.0.0.1:8055/v1/events                    # include response headers
curl -v http://127.0.0.1:8055/v1/events -o /dev/null       # full conversation: > sent, < received
curl -X POST http://127.0.0.1:8055/v1/holds \
     -H 'Content-Type: application/json' \
     -H "Authorization: Bearer $TOKEN" \
     -d '{"event_id":1,"seats":["A1","A2"]}'
curl -s -o /dev/null -w 'connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s code=%{http_code}\n' URL
curl --max-time 2 URL        # give up after 2 s (exit code 28)
curl -f URL                  # exit non-zero on HTTP 4xx/5xx (exit code 22); without -f a 404 "succeeds"
```

Dos cosas que debes interiorizar:

- **Sin `-f`, `curl` termina con 0 ante un 404 o un 500.** Un script que comprueba `$?` después de `curl` cree que la llamada funcionó.
- **Sin `--max-time`, `curl` puede esperar minutos.** Lo mismo ocurre con los clientes HTTP en el código (Módulo 19).

Nunca pegues tokens reales en comandos que acaban en el historial del shell o en chats con IA. Léelos de una variable de entorno (`$TOKEN`) definida a partir de un archivo que no esté en el repositorio.

### 6. Máquinas remotas: `ssh`, claves, `rsync`, `tmux`

**Claves.** Un *par de claves* son dos archivos enlazados que se usan en lugar de una contraseña. `ssh-keygen -t ed25519 -C "you@laptop"` crea una **clave privada** (`~/.ssh/id_ed25519`; `ed25519` es el algoritmo criptográfico, y los permisos `-rw-------` significan que solo tú puedes leerla o escribirla) y una **clave pública** (`.pub`). La clave pública la pones en los servidores. La clave privada nunca sale de tu máquina: nunca la pegues en un chat, en una herramienta de IA, en un ticket ni en un repositorio. Cuando inicias sesión, el servidor te reta a demostrar que posees la clave privada sin que la clave se envíe jamás.

**`~/.ssh/config`** ahorra escritura y errores:

```
Host lab
    HostName 10.0.0.12
    User student
    IdentityFile ~/.ssh/id_ed25519
```

Después puedes usar `ssh lab`, `scp report.txt lab:~/` y `rsync -avn src/ lab:app/src/`. Con `rsync`, `-n` significa simulacro (dry run): previsualiza siempre primero. Una barra final en el origen cambia lo que se copia.

`scp` copia archivos por SSH; `rsync` copia solo lo que cambió (opciones: `-a` conserva los detalles de los archivos, `-v` detallado). `Host`/`HostName`/`User` arriba son etiquetas para la dirección y el nombre de usuario.

**`tmux`** (un *multiplexor de terminal*: un programa que mantiene abiertas sesiones de shell) mantiene vivas las sesiones de terminal en el servidor cuando se corta tu conexión. `tmux new -s work` inicia una sesión; `Ctrl-b d` se desconecta (detach); `tmux ls` enumera las sesiones; `tmux attach -t work` te reconecta más tarde, con tu comando de larga duración todavía en ejecución. Dentro de una sesión, `Ctrl-b c` crea una ventana y `Ctrl-b %` divide un panel.

### 7. Ejecutores de tareas: `make` (o `just`)

Cuando escribes los mismos tres comandos todos los días, ponlos en un `Makefile` (un archivo de texto con *objetivos* (targets) con nombre, cada uno con los comandos que debe ejecutar, que usa el programa `make`). Documenta cómo se construye, se prueba y se ejecuta el proyecto, para tus compañeros, para la CI y para los agentes de IA («ejecuta `make check` antes de hacer commit»).

```make
test:
	pytest -q

lint:
	ruff check src/

check: lint test        # `make check` runs lint, then test

.PHONY: test lint check
```

(`pytest` ejecuta las pruebas del proyecto; `ruff` revisa problemas de estilo; `.PHONY` indica que los nombres son tareas, no archivos.) Las líneas de receta deben empezar con un **tabulador**. `make -n check` imprime lo que se ejecutaría sin ejecutarlo.

### 8. Scripts de shell seguros

*Bash* es el shell más común. Un *script de shell* es un archivo de comandos que se ejecuta de arriba abajo. Los valores predeterminados de Bash son peligrosos: los errores se ignoran, las variables sin definir se expanden a cadenas vacías y los fallos dentro de los pipelines desaparecen.

```bash
#!/bin/bash                               # first line: which program runs this file
set -euo pipefail                         # -e exit on error, -u unset vars are errors, pipefail
BUILD_DIR="${1:?usage: clean.sh BUILD_DIR}"   # required argument with a clear message
rm -rf -- "$BUILD_DIR/out"                # quoted; -- stops option parsing
```

(`"${1:?msg}"` es el primer argumento, o se detiene con `msg` si falta; `rm -rf` borra carpetas de forma recursiva y sin confirmación; *entrecomillar* con `"..."` mantiene como una sola pieza un valor con espacios.) Sin estas protecciones, ejecutar `clean.sh` sin argumento expande `$BUILD_DIR/out` a `/out`, en la raíz del sistema de archivos. Sin `pipefail`, `false | true` informa éxito. Un `ls $f` sin comillas con `f="my notes.txt"` busca dos archivos. Ejecuta [ShellCheck](https://www.shellcheck.net/) (`shellcheck script.sh`) en cada script, sobre todo en los escritos por una IA; detecta todos estos problemas.

**Cuándo dejar de escribir shell:** en cuanto un script necesite estructuras de datos, un manejo de errores de verdad o más de unas 50 líneas, pasa a Python.

## Lo que omitimos (y por qué)

- **Programación avanzada con awk/sed y el «golf» de regex.** Bastan los comandos de una línea; todo lo más grande corresponde a Python.
- **Personalización del shell (prompts, frameworks de dotfiles).** Es agradable pero personal; no cambia la corrección.
- **Todas las opciones de todas las herramientas.** Aprendes a encontrar opciones rápidamente (`--help`, `man`, `tldr`), no a memorizarlas.
- **vim/emacs como editores.** Deberías saber salir de vim (`Esc`, `:q!`) porque acabarás en él al usar `git commit`; la elección de editor se trata en T4.

## Cómo se equivoca la IA

| Fallo | Ejemplo | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Coincidencias de subcadenas** | `grep 503` también encuentra al usuario `u0503` y la latencia `1503` (295 líneas frente a las 247 reales) | Haz coincidir el campo: `'"status":503'`, o usa `jq` |
| **`uniq` sin `sort`** | Cuenta rachas, no totales | Todo `uniq -c` necesita un `sort` antes |
| **Orden léxico frente a numérico** | `sort` coloca `992` después de `7231` | `sort -n` para números |
| **Variables sin comillas** | `rm -rf $DIR/` con `DIR` vacía | Entrecomilla todo; `set -u`; ShellCheck |
| **Fallos silenciosos** | `curl URL > out.json` «tiene éxito» ante un 500 | `curl -f`, `set -euo pipefail` |
| **Opciones GNU frente a BSD** | `sed -i 's/a/b/' f` falla en macOS; `date -d` no existe en macOS | Consulta `--help` en *tu* máquina |
| **Opciones inventadas** | `rg --json-path` (no existe) | Ejecuta `--help`; no confíes nunca en una opción que no hayas visto documentada |
| **Instalaciones con `curl \| sh`** (ejecuta a ciegas un script descargado; `sudo` = ejecutar con derechos de administrador) | «Instala con `curl https://… \| sudo bash`» | Descarga, lee y luego ejecuta, o usa un gestor de paquetes |
| **«Limpiezas» destructivas** | `find . -name '*.log' -delete` desde el directorio equivocado | Ejecútalo antes sin `-delete`; comprueba `pwd` |
| **Comandos que se cuelgan** | `rg pattern` sin ruta esperando stdin en el shell de un agente; `tail -f` en un script | Pasa siempre una ruta; evita los modos de seguimiento en la automatización |

## Laboratorios (LLM de código abierto)

### Laboratorio T5.1: detective de registros

- **Objetivo:** responder 12 preguntas sobre un registro de aplicación sintético de 12,000 líneas usando solo herramientas de línea de comandos, y luego auditar los pipelines de una IA.
- **Preparación:** [`lab/make_logs.py`](lab/make_logs.py) genera `app.log.jsonl`; [`lab/questions.md`](lab/questions.md) contiene las preguntas; [`lab/check_answers.py`](lab/check_answers.py) las comprueba. Cualquier modelo local de 7B o más para la ronda con IA.
- **Pasos:** sigue `questions.md`. Parte 1: responde solo con pipelines. Parte 2: pídele al modelo comandos de una línea para tres preguntas difíciles, predice cada etapa antes de ejecutarlos, luego ejecútalos y pruébalos también con un registro generado con otra semilla. Parte 3: escribe un resumen del incidente de cinco oraciones respaldado por comandos.
- **Qué buscar:** la tabla de fallos de la IA de arriba. El registro contiene un incidente real y un bot limitado por tasa de solicitudes, de modo que el resumen tiene una respuesta correcta.
- **Entregable:** `commands.md`, `my_answers.txt`, la salida del verificador, las notas de la ronda con IA y el resumen.

### Laboratorio T5.2: hablar con una API usando curl

- **Objetivo:** explorar desde la terminal una API HTTP desconocida.
- **Preparación:** tu servicio de P2, o `modules/12-networking-and-the-web/lab/tiny_api.py`, ejecutándose en `127.0.0.1`.
- **Pasos:**
  1. Usa `curl -v` en tres endpoints. Anota una solicitud/respuesta completa: qué líneas se enviaron, cuáles se recibieron y qué significa cada encabezado.
  2. Envía un POST con un cuerpo JSON, una vez sin el encabezado de autenticación y otra con él. Registra los códigos de estado.
  3. Mide `time_connect`, `time_starttransfer` y `time_total` de cada endpoint con `-w`. ¿Cuál es lento y en qué se va el tiempo?
  4. Pide a tu modelo que escriba un script de shell que «compruebe que la API está sana y termine con un código distinto de cero si no». Revísalo: ¿usa `-f`? ¿`--max-time`? ¿`set -euo pipefail`? Corrige lo que falte y demuéstralo deteniendo el servidor y ejecutando el script.
- **Entregable:** transcripción anotada, tabla de tiempos y el script revisado con el antes y el después.

### Laboratorio T5.3: hazlo repetible

- **Objetivo:** recoger los comandos diarios de tu proyecto en un `Makefile` y un script seguro.
- **Pasos:** añade los objetivos `make test`, `make lint`, `make run` y `make check` al repositorio de tu P1. Escribe `scripts/reset_index.sh`, que borra y reconstruye el índice de búsqueda, con modo estricto, comprobación de argumento obligatorio y una opción de simulacro (dry run). Pide a la IA el mismo script y compara ambos con diff. Ejecuta ShellCheck en los dos si puedes instalarlo.
- **Entregable:** el `Makefile`, ambos scripts y una lista de las diferencias que importaron.

## Lista de comprobación de revisión

- [ ] ¿Cada patrón coincide con el **campo** que pretendes, y no con una subcadena que aparece por casualidad en otra parte?
- [ ] ¿Todo `uniq` va precedido de `sort`? ¿Los datos numéricos se ordenan con `-n`?
- [ ] ¿Están todas las variables entre comillas? ¿Empieza el script con `set -euo pipefail`?
- [ ] ¿Las llamadas a `curl` en los scripts usan `-f` y `--max-time`?
- [ ] ¿Los comandos destructivos (`rm`, `find -delete`, `sed -i`, `rsync --delete`) tienen antes una previsualización o simulacro?
- [ ] ¿Todo comando de búsqueda pasa una ruta explícita (sin lecturas accidentales de stdin)?
- [ ] ¿Son válidas las opciones en la plataforma que lo ejecutará (macOS, Linux o la imagen de CI)?
- [ ] No se escriben secretos en la línea de comandos; los tokens provienen de variables de entorno.
- [ ] Nada de `curl | sh`, `sudo` ni instalaciones globales sin leer lo que hacen.

## Ejercicios

1. Predice la salida de `printf 'b\na\nb\n' | uniq -c` y luego la de `printf 'b\na\nb\n' | sort | uniq -c`.
2. `rg -c 503 app.log.jsonl` imprime 295, pero hay 247 respuestas con estado 503. Da dos razones distintas por las que una línea podría coincidir y escribe un comando que cuente solo el estado.
3. Escribe un filtro de `jq` que imprima el `request_id` de cada `POST` que tardó más de 1000 ms.
4. El script de un compañero ejecuta `curl -s "$URL" > data.json && python3 process.py data.json`. El servidor devuelve 500 y `process.py` falla con HTML. Corrige el script con una sola opción.
5. Explica qué hace de distinto `rsync -av src lab:app/` frente a `rsync -av src/ lab:app/`.
6. Encuentra el error: `for f in $(ls *.txt); do wc -l $f; done` en una carpeta con `my notes.txt`. Reescríbelo correctamente.
7. ★ Calcula la latencia p99 por servicio en un solo pipeline (pista: `jq -r` con dos campos, `sort -k1,1 -k2,2n`, `awk`).
8. ★ Un agente propone `find / -name '*.tmp' -mtime +1 -exec rm {} \;` para «limpiar archivos temporales». Enumera todos los riesgos que veas y escribe una versión más segura.
9. Escribe un `Makefile` con los objetivos `test`, `lint` y `check`, donde `check` dependa de los otros dos. ¿Qué imprime `make -n check`?
10. Tu conexión SSH se corta durante una migración de datos de 40 minutos. ¿Qué deberías haber hecho primero y qué tres comandos usarías para volver a ella?

## Ideas clave

- Aprende a fondo un puñado de herramientas: `rg`, `jq`, `sort | uniq -c`, `awk`, `curl`, `ssh`, `tmux`, `make`. Responden la mayoría de las preguntas diarias en segundos.
- **Lee cada pipeline etapa por etapa.** Predice la salida de cada etapa; así detectas los errores sutiles de una IA.
- Haz coincidir **campos**, no subcadenas; ordena antes de `uniq`; ordena números con `-n`.
- `curl` necesita `-f` y `--max-time` en los scripts. Los scripts de Bash necesitan `set -euo pipefail` y variables entre comillas.
- Las claves privadas y los tokens nunca salen de tu máquina, y nunca van a un chat con IA.
- Previsualiza todo comando destructivo. Un comando que no puedes explicar etapa por etapa es uno que no deberías ejecutar.

## Lecturas adicionales

- [The Missing Semester of Your CS Education](https://missing.csail.mit.edu/) (MIT): shell, manipulación de datos, entorno de línea de comandos
- [Guía de usuario de ripgrep](https://github.com/BurntSushi/ripgrep/blob/HEAD/GUIDE.md)
- [Manual de jq](https://jqlang.github.io/jq/manual/)
- [Everything curl](https://everything.curl.dev/) (Daniel Stenberg)
- [ShellCheck](https://www.shellcheck.net/) y su wiki de errores comunes de bash
- [The Art of Command Line](https://github.com/jlevy/the-art-of-command-line)

# Módulo 00: El ingeniero asistido por IA

> **Diapositivas:** [presentación de la clase](../../slides/00-the-ai-assisted-engineer/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** la semana de «qué es programar» de CS1; el panorama del ciclo de vida del software de Introducción a la Ingeniería de Software.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** ninguno.

## Por qué importa

Imagina que una estudiante le pide a un asistente de IA que «escriba un programa que divida la cuenta de un restaurante entre amigos». En cinco segundos recibe cuarenta líneas de código ordenado. Funciona. Muestra números que parecen correctos. Entonces alguien divide una cuenta de $100 entre tres personas: el programa imprime `33.33` para cada una y $0.01 se ha esfumado. O alguien escribe «tres» en lugar de `3` y el programa se bloquea (se detiene de golpe con un mensaje de error). Nadie le preguntó a la IA por el redondeo ni por las entradas inválidas, así que no pensó en ellos, y la estudiante no sabía que debía comprobarlos.

De eso trata todo este curso. Producir código se ha vuelto barato. Saber *qué* debe hacer el código, reconocer si lo hace y responsabilizarse del resultado sigue siendo caro y sigue siendo trabajo humano. Los ingenieros profesionales ya dedicaban a ese trabajo la mayor parte de su tiempo antes de la IA: entender requisitos, leer el código de otras personas, revisar cambios (que un colega examine tu trabajo antes de aceptarlo), probar, depurar (encontrar y corregir la causa de un comportamiento incorrecto; a un defecto de un programa se le llama **error** o **bug**) y mantener sanos los sistemas en producción. Las herramientas de IA han acelerado sobre todo la parte de escribir.

Este módulo establece el modelo mental para el resto del curso, deja tus herramientas funcionando y te da tu primera experiencia con una IA que produce código que parece correcto y no lo es.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado puede:

- **Explicar** qué es un programa en términos de entradas, salidas, instrucciones y estado.
- **Describir** las etapas del ciclo de vida del desarrollo de software y cuáles acelera más y menos la IA.
- **Describir** el ciclo del ingeniero que se usa a lo largo del curso: *especificar → delegar → verificar → integrar → operar*.
- **Distinguir** los tres modos principales de asistencia de IA (chat, asistente de editor, agente de programación) y elegir el adecuado para una tarea.
- **Instalar y verificar** un modelo local de pesos abiertos (un modelo de IA cuyos archivos puedes descargar y ejecutar en tu propia computadora) y un agente de programación con IA.
- **Detectar** al menos un defecto en un programa pequeño generado por IA probándolo con entradas que el prompt no mencionaba.
- **Llevar** un registro de IA que anote los prompts, las salidas, los pasos de verificación y los hallazgos.

## Conceptos clave

### 1. ¿Qué es un programa?

Un **programa** es una lista precisa de instrucciones que sigue una computadora. Todos los programas, desde una calculadora hasta un buscador, tienen las mismas partes:

- **Entrada:** los datos que llegan (pulsaciones de teclas, un archivo, una solicitud de red, la lectura de un sensor).
- **Salida:** los datos que salen (texto en pantalla, un archivo guardado, una respuesta, la señal a un motor).
- **Estado:** lo que el programa recuerda mientras se ejecuta (un total acumulado, una lista de usuarios, la página actual).
- **Instrucciones:** los pasos que transforman la entrada y el estado en salida.

Este es un programa completo en Python. No necesitas entender todos los detalles todavía; solo fíjate en las partes. (Las líneas que empiezan con `#` son **comentarios**: notas para quienes leen el código, que la computadora ignora.)

```python
# Entrada: leer dos números escritos por el usuario
total = float(input("Bill total: "))
people = int(input("Number of people: "))

# Instrucciones: calcular la parte de cada persona
share = total / people

# Salida: imprimir el resultado, redondeado a centavos
print(f"Each person pays {share:.2f}")
```

En términos sencillos: `input(...)` muestra una pregunta y espera a que la persona escriba una respuesta. `float(...)` convierte el texto escrito en un número que puede tener decimales, e `int(...)` en un número entero. Un nombre como `total` es una **variable**: una etiqueta para un valor almacenado. `/` divide, y `f"...{share:.2f}"` construye una frase con el valor de `share` insertado con dos decimales.

El **código fuente** es el texto legible por humanos que acabas de ver. Para *ejecutarlo*, se encarga un **intérprete** de Python (un programa que lee el código fuente y lleva a cabo sus instrucciones paso a paso). Los distintos **lenguajes de programación** (Python, JavaScript, Java, Go, Rust, SQL) son notaciones diferentes para escribir instrucciones. Cada uno tiene compromisos (trade-offs) distintos, pero comparten casi todas las mismas ideas de fondo, y esas ideas compartidas son lo que enseña este curso.

Fíjate en lo que este programa *no* maneja. ¿Qué pasa si `people` es `0`? ¿Y si alguien escribe `abc`? ¿Qué debería ocurrir con el centavo sobrante cuando se divide una cuenta de $100 entre tres? Todo programa contiene decisiones como estas, tomadas a propósito o por accidente. Gran parte de la ingeniería consiste en tomarlas a propósito.

### 2. El software es más que código

El código es la parte visible del software. Un producto de software que funciona también necesita:

| Parte | Ejemplo |
|---|---|
| Requisitos | «Los usuarios pueden dividir una cuenta de forma desigual; las partes deben sumar exactamente el total». |
| Diseño | Qué piezas existen, cómo se comunican entre sí, dónde viven los datos. |
| Pruebas | Verificaciones automáticas de que el código hace lo que dicen los requisitos. |
| Infraestructura | Las computadoras, redes y bases de datos (almacenamiento organizado y duradero de datos) en las que se ejecuta. |
| Operaciones | Monitoreo (vigilar la salud del software en ejecución), alertas, copias de seguridad y respuesta cuando algo falla. |
| Documentación | Cómo usarlo, cómo modificarlo, por qué se tomaron las decisiones. |

### 3. El ciclo de vida del desarrollo de software (SDLC)

La mayor parte del software profesional pasa por estas etapas, normalmente en ciclos pequeños y repetidos en lugar de una sola secuencia larga. (**Desplegar** significa poner el software terminado en las computadoras a las que llegan los usuarios reales. **Operar** significa mantenerlo funcionando después. Una **revisión** es cuando un compañero lee tu cambio antes de que se acepte.)

```
 requirements → design → implement → test → review → deploy → operate → (learn) ─┐
      ▲                                                                           │
      └───────────────────────────────────────────────────────────────────────────┘
```

| Etapa | Pregunta clave | ¿Cuánto ayuda hoy la IA? |
|---|---|---|
| Requisitos | ¿Qué problema resolvemos, para quién y cómo sabremos que está resuelto? | Algo: puede hacer preguntas aclaratorias y redactar especificaciones, pero no conoce a tus usuarios. |
| Diseño | ¿Qué estructura lo resolverá bien y cuáles son los compromisos (trade-offs)? | Algo: puede proponer opciones, pero no puede sopesar compromisos que desconoce. |
| Implementación | Escribir el código. | **Mucho.** Aquí es donde la IA es más fuerte. |
| Pruebas | ¿Funciona de verdad, también en casos poco habituales? | Moderado: escribe pruebas rápido, pero a menudo débiles (Módulo 05). |
| Revisión | ¿Es este cambio correcto, seguro y mantenible? | Moderado: puede ser un segundo revisor útil, pero no puede ser el único. |
| Despliegue | Entregarlo con seguridad, con una forma de deshacerlo. | Algo: puede escribir configuración; los humanos deben asumir el riesgo. |
| Operación | Mantenerlo sano; detectar y corregir problemas. | Algo: puede ayudar a analizar registros (logs); los humanos son responsables de la respuesta. |

Las etapas en las que la IA ayuda menos son aquellas en las que los errores cuestan más. No es casualidad: esas etapas requieren contexto sobre el mundo real, el negocio y las consecuencias, que un sistema de IA no tiene.

### 4. El ciclo del ingeniero

A lo largo del curso trabajarás con un ciclo de cinco pasos:

1. **Especificar.** Decide exactamente qué quieres: entradas, salidas, reglas, casos límite, restricciones y qué significa «terminado». (Módulo 02.)
2. **Delegar.** Dale a la IA la tarea, la especificación y el contexto que necesita. Elige cuánta autonomía darle.
3. **Verificar.** Comprueba el resultado: lee el código, ejecútalo, pruébalo, mídelo. Supón que está mal hasta que tengas evidencia de que está bien.
4. **Integrar.** Encaja el cambio en el sistema más grande: control de versiones, revisión de código, pruebas, documentación.
5. **Operar.** Observa cómo funciona en el mundo real, detecta cuándo se porta mal y devuelve lo que aprendas al paso 1.

La mayoría de los principiantes dedican el 10 % de su esfuerzo a *especificar* y *verificar*, y el 90 % a confiar en la suerte. Los profesionales lo invierten.

### 5. Un modelo de trabajo de los asistentes de programación con IA

Estudiarás cómo funcionan los LLM (modelos de lenguaje grandes: sistemas de IA entrenados con enormes cantidades de texto para predecir qué texto viene a continuación) en el Módulo 03. Por ahora, usa este modelo: **un asistente de programación con IA es un colaborador extremadamente rápido y muy leído que nunca ha visto tu proyecto, no conoce a tus usuarios, no sabe cuándo se equivoca y no responderá por nada.**

Ese modelo predice bien su comportamiento:

| Es… | Así que tiende a… | Así que debes… |
|---|---|---|
| Rápido y fluido | Producir al instante mucho código verosímil | Ir más despacio al revisar; el volumen no es progreso |
| Muy leído | Conocer bien los patrones comunes y las bibliotecas populares (código ya escrito por otras personas que reutilizas) | Tener especial cuidado con herramientas raras, nuevas o internas |
| Ajeno a tu contexto | Rellenar los huecos con suposiciones | Aportar el contexto de forma explícita; comprobar las suposiciones |
| Incapaz de percibir sus propios errores | Sonar igual de seguro cuando se equivoca | Verificar con pruebas y evidencia, no por el tono |
| Sin responsabilidad | No preocuparse por las consecuencias | Responder por cada línea que entregues |

### 6. Tres modos de asistencia

(Los nombres de las herramientas se explican en la sección «Instalación de las herramientas del curso», y las configurarás en el Laboratorio 0.1. Una **base de código** es todo el código fuente de un proyecto; un **commit** es una instantánea guardada del proyecto, que conocerás con git más abajo.)

| Modo | Qué hace | Es bueno para | Cuidado con |
|---|---|---|---|
| **Chat** (`ollama run`, Open WebUI) | Responde preguntas, explica, escribe fragmentos que pegas | Aprender, explicar código, explorar opciones | Copiar y pegar sin entender; código que no encaja en tu proyecto |
| **Asistente de editor** (Continue) | Autocompleta mientras escribes; edita el código seleccionado | Ediciones pequeñas y locales sobre código que ya estás viendo | Aceptar sugerencias en piloto automático |
| **Agente de programación** (Aider, OpenHands, Cline) | Lee archivos, edita muchos archivos, ejecuta comandos, hace commits | Tareas de varios pasos que abarcan una base de código | Diffs enormes que no revisas; comandos peligrosos; cambios fuera del alcance de la tarea |

Más autonomía significa más producción por minuto *y* más producción que tienes que revisar. Elige el modo menos autónomo que haga el trabajo.

### 7. Qué hace en realidad un ingeniero de nivel inicial

En las grandes empresas tecnológicas, un ingeniero recién egresado suele:

- Tomar una tarea bien acotada (corregir un error, una función pequeña) y llevarla de principio a fin con algo de orientación.
- Leer y modificar una base de código grande ya existente, escrita por muchas personas a lo largo de muchos años.
- Escribir pruebas y lograr que sus cambios pasen la revisión de código.
- Revisar los cambios de sus compañeros.
- Incorporarse a una rotación de guardia (on-call; un calendario en el que cada ingeniero se turna para ser quien responde cuando el sistema en producción falla): responder a alertas, seguir runbooks (guías escritas paso a paso para resolver problemas conocidos) y escalar (avisar a alguien con más experiencia).
- Escribir notas de diseño breves y aportar a discusiones de diseño más grandes.
- Comunicar con claridad el estado, los riesgos y los bloqueos.

Nada de esto exige escribir código rápido de memoria. Todo ello exige entender el código, los sistemas y las consecuencias. Este curso apunta a esa lista.

### 8. Cómo aprender en este curso

- **Predice antes de ejecutar.** Antes de ejecutar código o una sugerencia de la IA, anota lo que esperas. Sorprenderse es la forma de descubrir lagunas en tu comprensión.
- **Lleva un registro de IA.** Para cada laboratorio: los prompts importantes, lo que respondió la IA, cómo lo comprobaste y qué estaba mal. Quienes califican leen el registro con más atención que el código.
- **Construye conocimiento que la IA no te da.** Los cuestionarios y partes de los exámenes se hacen sin IA. Solo puedes juzgar el trabajo de una IA si sabes cosas de forma independiente a ella.
- **Celebra encontrar errores.** En este curso, detectar un error sutil de la IA vale más que producir código que funciona.

## Qué omitimos (y por qué)

- **Historia de la computación y de los lenguajes de programación.** Es interesante, pero no te ayuda a juzgar código. Léela por gusto.
- **«Hola, mundo» en cinco lenguajes.** Los recorridos por la sintaxis enseñan a teclear, no a entender. Aprenderás la sintaxis leyendo código real.
- **Instalar y configurar a fondo los IDE (entornos de desarrollo integrados, los editores de código completos).** Basta un editor y una terminal. Las herramientas cambian; los conceptos no.
- **Marcos de procesos detallados (ceremonias de Scrum, documentos de cascada).** El Módulo 27 explica cómo se coordinan realmente los equipos.

## Cómo se equivoca la IA

Estos patrones generales de fallo aparecen en todos los módulos posteriores. Aprende a reconocerlos desde ahora.

| Fallo | Cómo se ve | Cómo detectarlo |
|---|---|---|
| **Solo el camino feliz** | Funciona con el ejemplo que diste (el **camino feliz** es el caso normal en el que nada sale mal); se bloquea o se comporta mal con entradas vacías, cero, negativas, enormes o mal formadas. | Prueba siempre entradas que el prompt no mencionaba. |
| **Invención con aplomo** | Llama a una función u opción de biblioteca que no existe; cita una regla falsa. | Ejecuta el código; consulta la documentación oficial. |
| **Suposiciones silenciosas** | Elige una regla de redondeo, una zona horaria o un formato de archivo sin avisarte. | Pregunta *"What assumptions did you make?"* y busca en el código constantes y valores por defecto. |
| **Ampliación del alcance** | Si le pides corregir un error, además reformatea el archivo, renombra cosas y «mejora» código que no tiene relación. | Revisa el diff completo (la lista exacta de líneas añadidas y eliminadas), no solo la parte que pediste. |
| **Éxito declarado** | «He probado esto y funciona». No lo hizo, o la prueba que ejecutó no comprueba nada. | Ejecuta tú mismo las pruebas; lee qué verifican. |
| **Complacencia** | Le llevas la contraria (*"Isn't this wrong?"*) y está de acuerdo, incluso cuando su respuesta original era correcta. | Resuelve los desacuerdos con evidencia (una prueba o un documento), no volviendo a preguntar. |

## Instalación de las herramientas del curso

Hazlo antes del Laboratorio 0.1 (o al comienzo). Es posible que todavía no reconozcas muchas de las palabras de aquí. Es normal: cada una se define en la lista siguiente, y los módulos posteriores profundizan. Los comandos son para **macOS** (Homebrew), **Windows** (WSL2 + Ubuntu; ejecuta todo dentro de la terminal de Ubuntu) y **Linux** (se muestra Ubuntu/Debian). Después de cada instalación, ejecuta el comando de verificación y anota la versión. Tabla de referencia: [setup/](../../setup/).

**Términos clave de esta sección**

- **Terminal (shell):** una ventana desde la que controlas la computadora escribiendo comandos de texto en lugar de hacer clic. El programa que hay dentro y que lee tus comandos es el **shell**. Un comando como `git --version` es el nombre del comando (`git`) seguido de **argumentos** y **opciones (flags)** (palabras adicionales, a menudo con un `-` al inicio, que modifican lo que hace). Pulsa Intro para ejecutarlo. El módulo de herramientas T5 lo cubre a fondo.
- **Gestor de paquetes:** una herramienta que descarga e instala software por ti desde la línea de comandos (Homebrew en macOS, `apt` en Linux Ubuntu/Debian). `brew install x` y `sudo apt install -y x` significan ambos «instala x». `sudo` ejecuta un comando con permisos de administrador; `-y` responde «sí» a las preguntas.
- **`PATH`:** la lista de carpetas en las que el shell busca cuando escribes el nombre de un comando. Si una herramienta recién instalada no se encuentra, probablemente el shell leyó esta lista antes de la instalación.
- **Variable de entorno:** un ajuste con nombre disponible para todos los programas que inicias desde el shell. `export NAME=value` define uno.
- **Git:** una herramienta que registra el historial de un proyecto como una serie de instantáneas guardadas llamadas **commits**, para que puedas ver y deshacer cambios. Un **repositorio (repo)** es una carpeta de proyecto controlada por git. `git init` empieza a controlar una carpeta, `git log` lista los commits y `git diff` muestra qué cambió. El módulo T1 enseña git como es debido.
- **Entorno virtual de Python (`venv`):** una carpeta privada de paquetes de Python para un proyecto, de modo que los proyectos no interfieran entre sí. `source .venv/bin/activate` lo activa en la terminal actual.
- **Node.js / npm:** Node.js ejecuta programas de JavaScript fuera de un navegador web, y npm instala paquetes de JavaScript. **LTS** significa «soporte a largo plazo» (long-term support), la versión estable.
- **Docker / contenedor:** un **contenedor** es un paquete sellado y ligero que contiene un programa y todo lo que necesita para ejecutarse, de modo que se comporta igual en cualquier computadora. Docker (o Podman) crea y ejecuta contenedores. El módulo de herramientas T6 cubre los contenedores a fondo.
- **Editor / VS Code / extensión:** un editor es un programa para escribir código; VS Code es uno popular y gratuito, y una **extensión** es un complemento. `code .` abre en él la carpeta actual.
- **Modelo, Ollama, servidor:** un **modelo** es el programa de IA ya entrenado. **Ollama** descarga modelos y los ejecuta en tu computadora. Un **servidor** es un programa que espera en segundo plano las solicitudes de otros programas. `ollama serve &` lo inicia (el `&` significa «sigue ejecutándose en segundo plano») y `ollama pull` descarga un modelo. Tamaños de modelo como «1.5B» significan 1.5 mil millones de **parámetros** (los números aprendidos dentro del modelo); más grande suele significar más inteligente pero más lento y con mayor consumo de memoria. **RAM** es la memoria de trabajo a corto plazo de la computadora.
- **`localhost` y puerto:** `localhost` (también `127.0.0.1`) significa «esta misma computadora». Un **puerto** es una puerta numerada de una computadora; `localhost:11434` significa «el programa que escucha en la puerta 11434 de esta máquina», que aquí es Ollama.
- **`curl`:** un comando que envía una solicitud a una dirección web e imprime lo que devuelve. **JSON** es un formato de texto plano para datos estructurados, compuesto de valores con nombre como `{"name": "llama"}`.
- **WSL2:** Windows Subsystem for Linux (Subsistema de Windows para Linux), una forma integrada de ejecutar una terminal Linux real en Windows. `~/` es la abreviatura de tu **directorio personal** (home), tu carpeta propia.
- **Aider / Continue:** Aider es un agente de programación que ejecutas en la terminal; Continue es una extensión de editor que ofrece chat y autocompletado. Ambos envían tus solicitudes a un modelo y aplican los resultados.

### Paso 0: una terminal y un gestor de paquetes

- **macOS:** abre Terminal y luego instala [Homebrew](https://brew.sh) y las herramientas de línea de comandos de Xcode (el paquete de programas básicos para desarrollo de Apple): `xcode-select --install`.
- **Windows:** en una PowerShell de *administrador* (la terminal propia de Windows) ejecuta `wsl --install -d Ubuntu`, reinicia y crea tu usuario de Linux. A partir de ahí usa la terminal de «Ubuntu», no PowerShell. Guarda tus proyectos dentro del directorio personal de Linux (`~/`), no en `/mnt/c/`; es mucho más rápido.
- **Linux:** `sudo apt update && sudo apt install -y build-essential curl`. (`apt update` actualiza la lista de software disponible; `&&` significa «ejecuta el siguiente comando solo si este tuvo éxito»; `build-essential` es un paquete de herramientas básicas para convertir código fuente en programas.)

### Paso 1: git

| Sistema | Instalación | Verificación |
|---|---|---|
| macOS | `brew install git` | `git --version` |
| Windows (WSL) / Linux | `sudo apt install -y git` | `git --version` |

Luego dile a git quién eres (una vez por máquina). Cada línea siguiente guarda un ajuste: tu nombre y tu correo (que se estampan en cada commit que hagas) y el nombre de la **rama** (una línea de desarrollo con nombre; `main` es la principal por convención) predeterminada:

```bash
git config --global user.name  "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
```

### Paso 2: Python 3.12 y uv

`uv` gestiona versiones de Python, entornos virtuales y herramientas de línea de comandos, para que no tengas que pelearte con el Python del sistema (la copia que vino con tu computadora y de la que puede depender otro software).

```bash
# macOS
brew install uv
# Windows (WSL) / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh     # reinicia la terminal después

uv python install 3.12
uv --version
uv run --python 3.12 python --version   # imprime Python 3.12.x
```

Entornos por laboratorio: `uv venv && source .venv/bin/activate` y luego `uv pip install <package>` (un **paquete** es un conjunto de código reutilizable que descargas).

### Paso 3: Node.js (LTS)

```bash
# macOS
brew install node
# Windows (WSL) / Linux: instala nvm y luego Node
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash   # reinicia la terminal
nvm install --lts

node --version && npm --version
```

### Paso 4: Docker (o Podman)

Se necesita desde el Módulo 10 en adelante; instálalo ya para que los problemas salgan pronto.

- **macOS:** `brew install --cask docker` (Docker Desktop) y ábrelo una vez. Alternativa: `brew install podman && podman machine init && podman machine start`.
- **Windows:** instala [Docker Desktop](https://www.docker.com/products/docker-desktop/) y activa *Settings → Resources → WSL integration* para Ubuntu.
- **Linux:** sigue [docs.docker.com/engine/install](https://docs.docker.com/engine/install/ubuntu/), luego ejecuta `sudo usermod -aG docker $USER` y cierra sesión y vuelve a iniciarla.

Verifica: `docker --version` y `docker run --rm hello-world` (esto descarga y ejecuta un contenedor de prueba diminuto; `--rm` lo elimina después).

### Paso 5: VS Code

Instálalo desde [code.visualstudio.com](https://code.visualstudio.com) (macOS: `brew install --cask visual-studio-code`). En Windows, instala también la extensión **WSL** y abre los proyectos con `code .` desde la terminal de Ubuntu. Comprueba que se abre la terminal integrada (`` Ctrl+` ``).

### Paso 6: Ollama y dos modelos

```bash
# macOS
brew install ollama            # o la aplicación de ollama.com
# Windows (WSL) / Linux
curl -fsSL https://ollama.com/install.sh | sh

ollama serve &                 # omítelo si la aplicación de escritorio o un servicio del sistema ya está en ejecución
ollama --version
ollama pull <small-model>      # 1.5B-4B
ollama pull <large-model>      # el más grande que permita tu RAM (consulta la tabla en setup/)
ollama run <small-model> "Say hello"
curl http://localhost:11434/v1/models
```

Elige el tamaño de los modelos con la tabla de hardware de [setup/](../../setup/#cómo-elegir-un-modelo-según-tu-equipo). Espacio en disco: aproximadamente 1-2 GB para un modelo pequeño y 5-20 GB para uno grande.

### Paso 7: Aider y Continue

```bash
uv tool install aider-chat
aider --version
```

Luego, en VS Code: Extensions (`Ctrl+Shift+X`) → busca **Continue** → Install. Abre su configuración y añade Ollama como proveedor (`provider: ollama`, `model: <your-model>`, `apiBase: http://localhost:11434`).

### Solución de problemas

| Síntoma | Solución probable |
|---|---|
| `command not found` justo después de instalar | Abre una terminal **nueva** para que `PATH` se recargue. |
| `ollama: connection refused` | El servidor no está en ejecución: inicia la aplicación o ejecuta `ollama serve`. |
| El modelo responde extremadamente lento o la máquina se congela | El modelo es demasiado grande para tu RAM; descarga uno más pequeño. |
| `docker: permission denied` (Linux) | Añádete al grupo `docker` y cierra sesión y vuelve a iniciarla. |
| No se puede acceder a Docker desde WSL | Activa la integración con WSL en la configuración de Docker Desktop. |
| Aider no encuentra el modelo | `export OLLAMA_API_BASE=http://127.0.0.1:11434` y usa el prefijo `ollama_chat/`. |

Cuando todo funcione, completa la [lista de verificación de la configuración](#lista-de-verificación-de-la-configuración).

## Laboratorios (LLM de código abierto)

### Laboratorio 0.1: Configura tu entorno

- **Objetivo:** un modelo local, un agente de programación y un asistente de editor que funcionen.
- **Preparación:** sigue las secciones 1–3 de [setup/](../../setup/). Descarga un modelo pequeño (1.5B–4B) y el modelo más grande que tu máquina ejecute con comodidad.
- **Pasos:**
  1. Instala las herramientas base de la sección 1 de setup. Anota la versión de cada herramienta (`git --version`, `python3 --version`, etcétera).
  2. Instala Ollama, descarga ambos modelos y conversa con cada uno usando `ollama run <model>`. Pregunta a ambos: *"What is 17 × 23? Show your steps."* Luego pregunta: *"How many times does the letter r appear in 'strawberry raspberry'?"* Anota las respuestas y si son correctas.
  3. Crea un repositorio de práctica: `mkdir hello-ai && cd hello-ai && git init`. (`mkdir` crea una carpeta, `cd` entra en ella y `git init` empieza a controlarla.)
  4. Inicia Aider con tu modelo más grande (sección 3 de setup). Pídele: *"Create a file hello.py that prints the current date."* Ejecuta `python3 hello.py`. Después ejecuta `git log` y `git diff HEAD~1` para ver exactamente qué hizo commit Aider (`HEAD` significa «el último commit», así que `HEAD~1` es el anterior, y el diff muestra la diferencia entre ambos).
  5. Instala Continue en VS Code y conéctalo a Ollama. Abre `hello.py` y pide a Continue que lo explique línea por línea.
- **Qué observar:** los modelos pequeños suelen fallar al contar letras y en la aritmética con varios dígitos. Los modelos de lenguaje procesan el texto en fragmentos llamados tokens, no en letras o dígitos individuales (el Módulo 03 explica por qué). Fíjate en lo seguras que suenan las respuestas equivocadas.
- **Entregable:** la [lista de verificación de la configuración](#lista-de-verificación-de-la-configuración) completada y una nota breve sobre cualquier respuesta que fuera incorrecta.

### Laboratorio 0.2: Tu primer programa hecho con IA, y su primer error

- **Objetivo:** experimentar la distancia entre «se ejecuta» y «es correcto».
- **Preparación:** modelo local más grande; Aider o chat.
- **Pasos:**
  1. En tu repositorio de práctica, dale a la IA exactamente este prompt y nada más: *"Write a Python program that splits a restaurant bill between friends, including tip."*
  2. Ejecútalo con un caso normal (cuenta de $60, propina del 15 %, 3 personas). Anota la respuesta esperada *antes* de ejecutarlo.
  3. Ahora prueba cada una de estas entradas y anota qué ocurre: 0 personas; −2 personas; una cuenta de `abc`; una cuenta de $100, 0 % de propina, 3 personas (¿las partes suman exactamente $100.00?); una propina del 1000 %; una cuenta de `1e9` (notación científica de 1 000 000 000).
  4. Para cada comportamiento sorprendente, decide: ¿es un **error** (viola lo que cualquier usuario razonable espera) o un **requisito no declarado** (tu prompt nunca lo dijo)? No hay una única respuesta correcta; justifica la tuya.
  5. Escribe un prompt mejor que indique cómo debe tratarse cada uno de estos casos. Dáselo a una sesión nueva y vuelve a ejecutar tus entradas.
- **Qué observar:** bloqueos con mensajes de error que un usuario no puede entender; división entre cero; redondeos que pierden o inventan centavos; entradas negativas aceptadas sin avisar.
- **Entregable:** un informe de laboratorio con ambos prompts, una tabla de entradas → esperado → obtenido y tus decisiones de error / requisito no declarado.

### Laboratorio 0.3: Revisa un programa antes de ejecutarlo

- **Objetivo:** practicar la búsqueda de defectos leyendo.
- **Preparación:** [lab/grade_report.py](lab/grade_report.py). Sin IA en los pasos 1–2.
- **Pasos:**
  1. Lee `grade_report.py` y su docstring (el texto entre comillas triples al principio que dice qué debe hacer). Sin ejecutarlo, enumera todas las formas en que crees que podría contradecir su propio docstring.
  2. Ahora ejecútalo con `python3 grade_report.py` y luego prueba a llamar a las funciones (bloques de instrucciones con nombre y reutilizables) con tus propias entradas (el archivo explica cómo). Confirma o descarta cada sospecha.
  3. Pregunta a tu modelo local: *"Review this code for bugs"* y pega el archivo. Compara su lista con la tuya. ¿Qué errores encontró que a ti se te escaparon? ¿Cuáles pasó por alto? ¿Afirmó que había errores que no son reales?
- **Qué observar:** hay al menos tres defectos reales. Marca cualquier «error» que reporte la IA y que puedas demostrar que no es real; esos son falsos positivos.
- **Entregable:** tu lista, la lista de la IA y la lista conciliada con evidencia para cada elemento.

## Lista de comprobación para revisar

Aplícala a todo código generado por IA en el curso, empezando desde ahora:

- [ ] ¿Puedo decir en una frase qué se supone que hace este código?
- [ ] ¿Anoté un resultado esperado *antes* de ejecutarlo?
- [ ] ¿Probé entradas vacías, cero, negativas, muy grandes y mal formadas?
- [ ] ¿Hace suposiciones (redondeo, unidades, formatos, valores por defecto) que nadie declaró?
- [ ] ¿Cambió algo que no le pedí que cambiara?
- [ ] ¿Hay funciones, bibliotecas u opciones cuya existencia no he confirmado?
- [ ] ¿Me sentiría cómodo explicando cada línea a un revisor?

## Ejercicios

1. En cada caso, indica la entrada, la salida y el estado: (a) un horno de microondas; (b) el botón de «reproducción aleatoria» de una aplicación de música en streaming; (c) un cajero automático.
2. El programa para dividir la cuenta de la sección 1 de Conceptos clave tiene al menos tres comportamientos que un usuario podría no esperar. Enuméralos y, para cada uno, escribe una frase de especificación que lo resuelva.
3. Divide $100.00 entre 3 personas de modo que las partes sumen exactamente $100.00 y difieran como máximo en un centavo. Enuncia la regla con la precisión suficiente para que dos personas distintas obtengan el mismo resultado.
4. Para cada tarea, elige chat, asistente de editor o agente de programación y justifícalo en una frase: (a) entender qué hace una función desconocida; (b) renombrar una variable en un archivo; (c) añadir una nueva opción de línea de comandos (una opción que se escribe después del nombre de un programa) que afecta a cinco archivos y requiere pruebas; (d) aprender qué significa «idempotente».
5. Una compañera dice: «La IA dijo que el código pasa todas las pruebas, así que lo entregué». Da dos formas distintas en que esa afirmación podría ser verdadera y el código seguir roto.
6. Elige una etapa del SDLC en la que la IA ayude menos. Describe un error concreto que una IA podría cometer ahí y qué costaría.
7. ★ Le pides a una IA que corrija una errata en un mensaje de error y te devuelve un diff de 200 líneas. Enumera tres cosas que comprobarías antes de aceptarlo y qué le pedirías hacer a la IA en su lugar.
8. ★ Escribe un párrafo breve argumentando *en contra* de la premisa de este curso: que los ingenieros ya no necesitan escribir a mano la mayor parte del código. Luego escribe una réplica. (Lo retomaremos en el Módulo 27.)

## Ideas principales

- Un programa transforma entrada y estado en salida; todo programa incorpora decisiones sobre los casos límite, las haya tomado alguien a propósito o no.
- El código es una parte del software. Los requisitos, las pruebas, las operaciones y la documentación importan igual.
- La IA acelera más la implementación y menos las etapas que dependen del criterio, y esas etapas son aquellas en las que los errores son más caros.
- Trabaja con el ciclo: especificar → delegar → verificar → integrar → operar.
- Trata a la IA como un colaborador rápido y seguro de sí mismo, sin contexto y sin responsabilidad. Verifica y luego confía.
- Usa la herramienta menos autónoma que haga el trabajo y revisa cada diff.

## Lecturas adicionales

- Frederick P. Brooks Jr., *The Mythical Man-Month*, en especial «No Silver Bullet» (complejidad esencial frente a accidental). Edición aniversario, Addison-Wesley, 1995.
- Andrew Hunt y David Thomas, *The Pragmatic Programmer*, 20th Anniversary Edition, Addison-Wesley, 2019. Capítulos 1–2.
- Titus Winters, Tom Manshreck y Hyrum Wright, *Software Engineering at Google*, O'Reilly, 2020. Capítulo 1, «What Is Software Engineering?». Gratis en línea en [abseil.io/resources/swe-book](https://abseil.io/resources/swe-book).
- Documentación de Aider, [aider.chat/docs](https://aider.chat/docs/).
- Documentación de Ollama, [github.com/ollama/ollama](https://github.com/ollama/ollama).

## Lista de verificación de la configuración

Completa esto al final del Laboratorio 0.1. Todas las casillas deben estar marcadas antes del laboratorio del Módulo 01. Si algo falla, anota el mensaje de error y llévalo a las horas de consulta o al foro del curso.

**Herramientas base**

- [ ] `git --version` muestra una versión, y `git config user.name` y `git config user.email` están definidos.
- [ ] `python3 --version` muestra 3.11 o superior.
- [ ] `uv --version` muestra una versión.
- [ ] `node --version` muestra una versión LTS (se necesita desde la Unidad 4; instálalo ya de todos modos).
- [ ] `docker --version` o `podman --version` muestra una versión (se necesita desde el Módulo 15).
- [ ] Tu editor abre una carpeta y tiene una terminal integrada.

**Modelo local**

- [ ] `ollama list` muestra al menos un modelo pequeño y uno más grande.
- [ ] `ollama run <small-model> "Say hello"` responde en menos de un minuto.
- [ ] `curl http://localhost:11434/v1/models` devuelve JSON (datos de texto estructurados) con la lista de tus modelos.
- [ ] Has anotado aproximadamente cuántas palabras por segundo produce cada modelo en tu máquina.

**Herramientas de IA**

- [ ] Aider se inicia en un repositorio git usando tu modelo local (`aider --model ollama_chat/<model>`).
- [ ] Aider hizo al menos un commit y lo has visto con `git diff HEAD~1`.
- [ ] Has deshecho un commit de la IA con `git reset --hard HEAD~1` (devuelve el proyecto al commit anterior y descarta los cambios) en tu repositorio de práctica (nunca lo hagas en un repositorio con trabajo que quieras conservar).
- [ ] Continue está conectado a Ollama y puede explicar un fragmento de código seleccionado.

**Seguridad**

- [ ] Tu repositorio de práctica tiene un `.gitignore` (un archivo que lista los nombres que git nunca debe controlar) que incluye `.env` (un archivo convencional para secretos como contraseñas y claves de API, que nunca deben guardarse en el historial).
- [ ] Sabes cómo detener un comando en ejecución (`Ctrl+C`) y cómo salir de Aider (`/exit`).
- [ ] Has leído la sección 5 de setup, «Reglas de seguridad para agentes».

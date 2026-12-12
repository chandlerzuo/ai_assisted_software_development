# Configuración: modelos locales y herramientas de programación con IA

Todos los laboratorios de este curso se pueden completar con **modelos de pesos abiertos gratuitos** que se ejecutan en local. Esta guía te lleva desde una laptop recién estrenada hasta un entorno de programación con IA que funciona. **Pesos abiertos** significa que los números que el modelo ha aprendido (sus «pesos») se publican, de modo que cualquiera puede descargar el modelo y ejecutarlo en su propia computadora en lugar de pagar por el acceso. Si alguna palabra de abajo te resulta nueva, consulta la lista de «Términos clave» al final de la sección 1; además, el módulo 00 explica los pasos de instalación con detalle.

> **Profesorado:** los modelos y las herramientas abiertos cambian rápido. Revisa las recomendaciones de modelos de abajo al comienzo de cada semestre. Los laboratorios están escritos pensando en *capacidades* («un modelo de programación de 7B», «un agente que pueda editar archivos y ejecutar comandos»), no en versiones concretas.

## 1. Herramientas básicas

| Herramienta | Para qué sirve | Instalación |
|---|---|---|
| Una terminal | Ejecutar comandos escribiendo texto en lugar de hacer clic | macOS: Terminal. Windows: instala [WSL2](https://learn.microsoft.com/windows/wsl/install) con Ubuntu y haz todo dentro de él. Linux: cualquier terminal. |
| git | Control de versiones (una herramienta que registra cada cambio de un proyecto para que puedas revisarlo y deshacerlo) | Ejecuta `git --version` para comprobarlo; si no está, instálalo desde [git-scm.com](https://git-scm.com) o con el gestor de paquetes de tu sistema. |
| Python 3.12 | Lenguaje de programación principal de los laboratorios | [python.org](https://www.python.org), o deja que `uv` lo instale (`uv python install 3.12`). Con 3.11 funcionan la mayoría de los laboratorios. El laboratorio 4.3 requiere 3.12 o anterior. |
| uv | Entornos de Python (conjuntos separados y privados de paquetes instalados por proyecto) y paquetes (conjuntos descargables de código reutilizable) | [docs.astral.sh/uv](https://docs.astral.sh/uv/) |
| Node.js LTS | Ejecuta programas de JavaScript/TypeScript fuera de un navegador (unidades 4–6); LTS = versión de soporte a largo plazo | [nodejs.org](https://nodejs.org) |
| Docker o Podman | Contenedores: paquetes sellados con un programa y todo lo que necesita (módulos 10, 15, 20, 23, 24, P2, P3) | [docker.com](https://www.docker.com) o [podman.io](https://podman.io) |
| VS Code (o similar) | Editor: un programa para escribir y leer código | [code.visualstudio.com](https://code.visualstudio.com) |

**Términos clave.** Un **comando** es una línea que escribes en la terminal y ejecutas con Enter; **`--version`** es una **opción** (flag: una palabra adicional que ajusta un comando) que le pide a una herramienta que muestre su versión. Un modelo **local** se ejecuta en tu propia máquina. La **RAM** es la memoria de trabajo a corto plazo de la computadora; una **GPU** es un chip gráfico que ejecuta los modelos de IA mucho más rápido que un procesador normal, y la **VRAM** es su propia memoria. Las Mac con **Apple Silicon** usan *memoria unificada*, un único conjunto de memoria compartido por el procesador y la GPU. **WSL2** es la forma integrada que tiene Windows de ejecutar una terminal Linux real.

## 2. Un entorno de ejecución de modelos locales

Usamos **[Ollama](https://ollama.com)** porque es la opción más sencilla y expone una API compatible con OpenAI (una forma estándar de que los programas envíen peticiones a un modelo, copiada del diseño de OpenAI) que la mayoría de las herramientas entienden. [llama.cpp](https://github.com/ggml-org/llama.cpp) y [LM Studio](https://lmstudio.ai) son buenas alternativas.

```bash
# after installing Ollama
ollama --version
ollama pull <model>          # download a model
ollama run <model>           # chat with it in the terminal
curl http://localhost:11434/v1/models   # the local API other tools use
# curl sends a web request; localhost = this computer; 11434 = Ollama's port (numbered "door")
```

### Cómo elegir un modelo según tu equipo

Usa versiones **cuantizadas** (los números del modelo almacenados con menos bits para ahorrar memoria, con una pequeña pérdida de calidad; 4 bits, por ejemplo `Q4_K_M`), que es lo que Ollama usa por defecto para la mayoría de los modelos. Una orientación aproximada:

| Tu máquina | Tamaño de modelo recomendado (B = miles de millones de parámetros, los números que el modelo ha aprendido) | Familias de ejemplo (comprueba las versiones vigentes) |
|---|---|---|
| 8 GB de RAM, sin GPU | 1.5B–4B | Modelos pequeños de programación Qwen, modelos pequeños Llama o Gemma |
| 16 GB de RAM, o Apple Silicon con 16 GB | 7B–14B | Qwen coder 7B/14B, variantes «lite» de DeepSeek coder, gpt-oss-20b (justo de memoria) |
| 32 GB o más de RAM, o una GPU con 16–24 GB de VRAM | 20B–32B | Modelos de la clase Qwen coder 32B, Devstral, gpt-oss-20b |
| 64 GB o más de memoria unificada, o varias GPU | 70B o mezcla de expertos (un diseño que usa solo una parte del modelo para cada palabra) | Modelos abiertos más grandes de programación y de agentes |

Descarga **dos** modelos si puedes: uno **pequeño** (rápido, comete errores con frecuencia, bueno para los laboratorios de modos de fallo) y **el más grande que tu máquina ejecute con comodidad** (para el trabajo de los proyectos).

### Longitud de contexto

Las herramientas con agentes (IA que puede emprender acciones, no solo conversar) necesitan un contexto largo. La **ventana de contexto** es la cantidad de texto que un modelo puede considerar a la vez, medida en **tokens** (fragmentos de texto, de unos 3 a 4 caracteres cada uno). La ventana de contexto predeterminada de Ollama es pequeña (históricamente 2,048–4,096 tokens; consulta el valor actual con `ollama show <model>`), así que auméntala para el trabajo con agentes:

```bash
# per session: sets a temporary setting (an environment variable) for this one
# command; `ollama serve` starts Ollama's background server program
OLLAMA_CONTEXT_LENGTH=16384 ollama serve
```

El módulo 03 explica por qué esto importa.

## 3. Herramientas de programación con IA

Durante el curso usarás tres tipos de herramientas:

| Tipo | Qué hace | Opción de código abierto recomendada |
|---|---|---|
| **Chat** | Hacer preguntas, obtener explicaciones, pegar fragmentos de código | `ollama run`, o [Open WebUI](https://github.com/open-webui/open-webui) |
| **Asistente del editor** | Autocompletado y chat dentro del editor | [Continue](https://continue.dev) (VS Code / JetBrains) |
| **Agente de programación** | Lee tu repositorio (repositorio: una carpeta de proyecto controlada por git), edita archivos, ejecuta comandos, hace commits (guarda una instantánea en el historial de git) | [Aider](https://aider.chat) (terminal; sencillo, nativo de git). [OpenHands](https://github.com/All-Hands-AI/OpenHands) o [Cline](https://github.com/cline/cline) para agentes más autónomos. |

### Aider con Ollama

```bash
uv tool install aider-chat   # installs Aider as a command-line program
export OLLAMA_API_BASE=http://127.0.0.1:11434   # tells Aider where Ollama is
cd my-project            # cd = move into a folder; it must be a git repo
aider --model ollama_chat/<model>   # start Aider with your chosen model
```

Aider hace un commit con cada cambio que realiza, así que siempre puedes ejecutar `git diff HEAD~1` (mostrar qué cambió el último commit) para revisarlo y `git reset` (devolver el proyecto a un commit anterior) para deshacerlo. Ese hábito de revisar cada diff de la IA es el más importante de este curso.

### Continue con Ollama

Instala la extensión Continue y luego apúntala a Ollama en su configuración. Usa un modelo pequeño para el autocompletado y uno más grande para el chat y las ediciones.

## 4. Si tu equipo no puede ejecutar modelos

- Usa las máquinas del laboratorio del curso.
- Usa el nivel gratuito de un proveedor en la nube que sirva modelos de **pesos abiertos** mediante una API compatible con OpenAI. Todas las herramientas anteriores aceptan una URL base personalizada (la dirección web del servicio) y una clave de API (una cadena secreta, parecida a una contraseña, que identifica tu cuenta).
- Trabaja en pareja con un compañero en los laboratorios que exigen mucho al modelo.

Nunca pegues secretos, credenciales ni datos personales de otras personas en ningún servicio alojado.

## 5. Reglas de seguridad para los agentes

Los agentes de programación ejecutan comandos reales en tu máquina real. Desde el primer día:

1. **Trabaja dentro de un repositorio git, en una rama** (una línea de trabajo aparte, para que la principal quede intacta). Siempre debes poder descartar el trabajo de un agente.
2. **Prefiere el modo con aprobación.** Revisa los comandos antes de que el agente los ejecute, sobre todo cualquiera que incluya `rm` (borrar archivos), `sudo` (ejecutar con derechos de administrador), `curl | sh` (descargar un script y ejecutarlo de inmediato), `git push` (subir tus commits a un servidor compartido) o instalaciones de paquetes.
3. **Mantén los secretos fuera del repositorio.** Usa archivos `.env` (archivos de texto plano con ajustes secretos) incluidos en `.gitignore` (un archivo que indica lo que git nunca debe registrar), y nunca des a un agente credenciales de producción (inicios de sesión del sistema real y en vivo).
4. **Aísla las ejecuciones autónomas.** Cuando dejes que un agente se ejecute sin supervisión (OpenHands, por ejemplo), hazlo en un contenedor o una VM (máquina virtual: una computadora simulada dentro de tu computadora).
5. **Enlaza los servidores locales a `127.0.0.1`**, no a `0.0.0.0`, a menos que quieras que otras máquinas lleguen a ellos. (Un **servidor** es un programa que espera peticiones. `127.0.0.1` significa «solo esta computadora puede conectarse»; `0.0.0.0` significa «cualquiera de la red puede hacerlo».)

## 6. Extras por módulo

Instálalos cuando llegues al módulo. Usa un entorno virtual de `uv` por laboratorio o proyecto. Conocerás cada herramienta en su módulo; por ahora, `pytest`, `hypothesis` y `pytest-timeout` son herramientas de pruebas, `fastapi`, `uvicorn` y `httpx` sirven para construir y llamar servicios web, `pip-audit` analiza los paquetes en busca de fallos de seguridad conocidos, `k6` y Locust generan tráfico de prueba, PostgreSQL y Redis son bases de datos, y RabbitMQ es un intermediario de mensajes (un servicio que mantiene mensajes en colas entre programas).

| Módulo(s) | Qué añadir |
|---|---|
| 05, 08 | `pytest`, `hypothesis`, `pytest-timeout` |
| 10 | Docker funcionando (para los experimentos con `docker run -m` y `--init`) |
| 11, 12, 16, P2 | `fastapi`, `uvicorn`, `httpx` |
| 15, P2 | PostgreSQL mediante Docker (`docker run postgres` o el `docker compose` del proyecto) |
| 18 | `pip-audit` |
| 21 | [k6](https://k6.io) o [Locust](https://locust.io) |
| 23, 24, P3 | Redis mediante Docker. RabbitMQ es opcional. |
| 26, P3 opción D | Un modelo de embeddings, p. ej. `ollama pull nomic-embed-text` |

**P3 opción D** ejecuta un modelo local junto con toda la pila de Docker Compose. Cuenta con 32 GB de RAM, o usa un modelo de 3B–4B para la aplicación.

## 7. Verifica tu configuración

Completa el [laboratorio de configuración del módulo 00](../modules/00-the-ai-assisted-engineer/). Termina con una lista de verificación que confirma que todas las piezas funcionan.

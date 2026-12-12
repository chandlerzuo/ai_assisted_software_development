# Herramientas T6: Contenedores y entornos de desarrollo

> **Presentación:** [presentación de la clase](../../slides/T6-containers-and-dev-environments/index.html), con capas de imagen animadas, aciertos de caché, publicación de puertos e inicio de compose
> **Sustituye / condensa:** el conocimiento de «en mi máquina funciona» que los ingenieros nuevos suelen aprender a golpes durante su primer mes: imágenes, contenedores, Dockerfiles, compose, volúmenes y dev containers.
> **Duración:** taller de 90 minutos (semestre 1, semana 13) + 2–3 horas de práctica
> **Requisitos previos:** [10 Sistemas operativos](../../modules/10-operating-systems/) (procesos, archivos, permisos), [12 Redes](../../modules/12-networking-and-the-web/) (puertos, localhost), [T5 Herramientas de línea de comandos](../T5-command-line-power-tools/)

## Términos clave (en lenguaje sencillo)

- **Sistema operativo (SO) y kernel:** el SO es el software base de una computadora (Linux, macOS, Windows). Su **kernel** (núcleo) es la parte central que controla el hardware y decide qué programas obtienen CPU, memoria, archivos y acceso a la red.
- **Proceso:** un programa en ejecución. **Root** es la cuenta de administrador con todos los poderes en Linux; un proceso que se ejecuta como root puede cambiar cualquier cosa en su sistema.
- **Dependencia / entorno de ejecución / biblioteca:** una *biblioteca* es código escrito por otra persona que tu programa utiliza; una *dependencia* es cualquier biblioteca o herramienta que tu programa necesita; el *entorno de ejecución* (runtime) es el programa que ejecuta tu código (en Python, el intérprete `python`).
- **Variable de entorno:** un ajuste con nombre (como `SECRET_KEY=abc`) que se entrega a un programa cuando arranca, fuera de su código fuente.
- **Puerto:** una «puerta» numerada de una máquina (0-65535) en la que un programa escucha conexiones de red. `localhost` / `127.0.0.1` significa «esta misma máquina». **Docker** es la herramienta que construye y ejecuta contenedores; su servicio en segundo plano, el **demonio de Docker** (un *demonio* es un programa que se ejecuta de forma continua en segundo plano), hace el trabajo real cuando escribes un comando `docker`.
- **Base de datos, caché:** una *base de datos* (Postgres) almacena datos de forma permanente; una *caché* (Redis) mantiene en memoria rápida los datos de uso frecuente. Ambas son programas servidor independientes a los que tu aplicación se conecta por la red.
- **YAML:** un formato de texto plano para configuraciones, escrito como líneas `clave: valor` con sangría y listas con `- elemento`. `compose.yaml` lo usa.
- **CI (integración continua):** un servicio automatizado que compila y prueba tu código en una máquina limpia cada vez que subes cambios.
- **Comando de shell / terminal:** escribes comandos en la terminal (se explica en [T5](../T5-command-line-power-tools/)); una *opción* (flag) como `-d` o `--rm` modifica lo que hace un comando.

## Por qué importa

Tu aplicación funciona en tu laptop. En la máquina de un compañero se cae porque tiene Python 3.10 y no 3.12. En CI falla porque Postgres no está instalado. En producción falla porque falta una variable de entorno. Todos estos casos son el mismo problema: **el entorno es parte del programa, y nadie lo dejó por escrito.**

Una imagen de contenedor *es* ese entorno puesto por escrito (un **repositorio**, o «repo», es la carpeta de archivos del proyecto que Git controla; el Dockerfile vive ahí, junto a tu código): las bibliotecas del sistema operativo, el entorno de ejecución del lenguaje, las dependencias y tu código, construido a partir de un archivo de texto (`Dockerfile`) que está en el repositorio y se revisa como cualquier código. Ejecuta la misma imagen en cualquier máquina y obtendrás el mismo comportamiento. `docker compose up` convierte «instala Postgres 16 y Redis 7 y configúralos» en un solo comando.

Los asistentes de IA escriben Dockerfiles constantemente, y lo que producen normalmente *funciona*. Esa es la trampa. El Dockerfile típico de una IA se ejecuta como root, usa `python:latest`, es diez veces más grande de lo necesario, reconstruye todas las dependencias con cada cambio de código, incrusta una contraseña en una capa que cualquiera con la imagen puede leer y publica tu base de datos en toda la red. Nada de eso aparece como un error. Tienes que saber qué buscar.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Explicar** qué es un contenedor (un proceso aislado que comparte el kernel del host), en qué se diferencia de una VM y en qué se diferencia una imagen de un contenedor.
- **Leer y escribir** un Dockerfile línea por línea, prediciendo qué capas se reconstruyen y cuáles vienen de la caché cuando cambia un archivo.
- **Construir** imágenes pequeñas y seguras: base slim con versión fija, capa de dependencias antes del código fuente, sin herramientas de compilación en tiempo de ejecución, usuario sin privilegios de root, `CMD` en forma exec y `.dockerignore`.
- **Ejecutar e inspeccionar** contenedores con `run`, `ps`, `logs`, `exec`, `stop` y `rm`.
- **Publicar puertos de forma segura** (`127.0.0.1:8080:8080`) y explicar por qué `8080:8080` expone un servicio a todas las máquinas de la red.
- **Conservar datos** con volúmenes con nombre y compartir código con bind mounts, y saber cuál sobrevive a `docker compose down -v`.
- **Pasar configuración y secretos** en tiempo de ejecución mediante variables de entorno y archivos `.env`, nunca dentro de la imagen.
- **Componer** una pila de varios servicios (aplicación + Postgres + Redis) con healthchecks y `depends_on: condition: service_healthy`.
- **Revisar** Dockerfiles y archivos compose generados por IA en busca de problemas de tamaño, seguridad y reproducibilidad.

## Conceptos fundamentales

### 1. Por qué contenedores: reproducibilidad y aislamiento

| Sin contenedores | Con contenedores |
|---|---|
| «Instala Python 3.12, luego Postgres 16, luego…» en un README que nadie actualiza | `docker compose up` |
| Dos proyectos necesitan versiones distintas de Postgres en una misma laptop | Cada uno ejecuta su propio contenedor |
| El entorno de CI se aleja del tuyo | CI ejecuta la misma imagen |
| «En mi máquina funcionaba» | La imagen *es* la máquina |

### 2. Contenedores frente a máquinas virtuales

Una **máquina virtual** (VM) emula una computadora completa por software y ejecuta un sistema operativo invitado completo con su propio kernel. Es pesada (gigabytes, tarda decenas de segundos en arrancar), pero tiene un aislamiento fuerte.

Un **contenedor** es un proceso común del host que el kernel *aísla*: los *namespaces* (espacios de nombres, una función del kernel) le dan una vista privada propia de los ID de proceso, el sistema de archivos y la red, y los *cgroups* (grupos de control, otra función del kernel) limitan su CPU y su memoria. Comparte el kernel del host, por eso arranca en milisegundos y añade poca sobrecarga. En macOS y Windows, Docker Desktop (la aplicación de Docker para esos sistemas) ejecuta una pequeña VM Linux, porque los contenedores necesitan un kernel Linux, y tus contenedores se ejecutan dentro de ella.

**Consecuencia:** un contenedor ofrece aislamiento, pero no una frontera de seguridad tan fuerte como una VM. Un proceso que se ejecuta como root dentro de un contenedor está mucho más cerca de ser root en el host que un usuario root dentro de una VM. Esa es una de las razones para ejecutar con un usuario sin privilegios de root.

### 3. Imágenes frente a contenedores

- Una **imagen** es una plantilla de solo lectura (piensa en una instantánea congelada de los archivos de una computadora): una pila de **capas** del sistema de archivos más metadatos (comando predeterminado, entorno, puertos expuestos). Se identifica por un nombre y una etiqueta (`python:3.12-slim`) y, con precisión, por un digest de contenido (`sha256:…`, una huella calculada a partir del contenido de la imagen, de modo que cualquier cambio produce un digest distinto). Una *etiqueta* (tag) es un nombre fácil de leer que va después de los dos puntos, como `3.12-slim`. Las imágenes se guardan en un **registro** (registry; un servidor que aloja imágenes, como Docker Hub) y se descargan con un *pull*.
- Un **contenedor** es una instancia en ejecución (o detenida) de una imagen, con una delgada capa de escritura encima. Si eliminas el contenedor, esa capa de escritura desaparece.

La relación es como la de una clase y sus objetos: una imagen, muchos contenedores.

### 4. Un Dockerfile, línea por línea

Un **Dockerfile** es un archivo de texto con instrucciones de construcción, una por línea, cada una comenzando con una palabra clave en mayúsculas (`FROM`, `RUN`, ...). Docker las ejecuta en orden para producir una imagen. Esta es una referencia breve de las palabras clave que aparecen a continuación: `FROM` elige la imagen de partida; `RUN` ejecuta un comando durante la construcción; `WORKDIR` fija el directorio actual (como `cd`); `COPY` copia archivos de tu proyecto a la imagen; `USER` define con qué cuenta se ejecuta la aplicación; `EXPOSE` registra qué puerto usa la aplicación; `CMD` es el comando que se ejecuta cuando arranca un contenedor. `PID 1` es el primer proceso del contenedor, y `SIGTERM` es el mensaje cortés de «por favor, apágate» que el SO envía a un proceso (`SIGKILL` es la terminación forzada, que no se puede rechazar).

```dockerfile
# 1. base image: pinned version, slim variant
FROM python:3.12-slim
# 2. a non-root user (rarely changes, so it goes early)
RUN useradd --create-home --uid 10001 appuser
# 3. cd /app (created if missing)
WORKDIR /app
# 4. ONLY the dependency list first...
COPY app/requirements.txt app/requirements.txt
# 5. ...so this slow layer stays cached when the code changes
RUN pip install --no-cache-dir -r app/requirements.txt
# 6. now the source, which changes often
COPY app/ app/
# 7. the app runs as this user, not root
USER appuser
# 8. documentation only: EXPOSE publishes nothing
EXPOSE 8080
# 9. exec form: the app is PID 1 and receives SIGTERM
CMD ["python", "app/app.py"]
```

Los comentarios de un Dockerfile deben ir en su propia línea. `RUN pip install x  # comment` pasa `# comment` al shell (allí es inofensivo), pero en `COPY` o `EXPOSE` el texto posterior a `#` se trata como argumentos adicionales.

**Capas y caché.** (Una *capa* es un conjunto guardado de cambios en archivos; una imagen es una pila de ellas. La *caché* es la memoria que tiene Docker de resultados anteriores.) Cada `RUN`, `COPY` y `ADD` produce una capa del sistema de archivos; las demás instrucciones solo establecen metadatos. Al reconstruir, Docker reutiliza un paso desde la caché **si la instrucción y sus entradas (en `COPY`, el contenido de los archivos copiados) no cambiaron, y todos los pasos anteriores también fueron aciertos de caché**. El primer fallo invalida todo lo que viene después. Por eso conviene ordenar las instrucciones de la que *menos* cambia a la que *más* cambia:

| Editas | Orden ineficiente (`COPY . .` y luego `pip install`) | Buen orden (requirements, instalación y luego código fuente) |
|---|---|---|
| `app/app.py` | `COPY . .` falla en la caché, así que la instalación se repite (minutos) | Solo se repite desde el paso 6 (segundos) |
| `requirements.txt` | La instalación se repite | La instalación se repite (correctamente) |

**Imágenes pequeñas.** `python:3.12` pesa cerca de 1 GB; `python:3.12-slim`, unos 150 MB. Las imágenes más pequeñas se descargan y arrancan más rápido, y contienen menos paquetes con vulnerabilidades. Otras técnicas: `--no-cache-dir` para `pip` (el instalador de paquetes de Python; evita que conserve archivos de descarga que nadie necesita); `apt-get` es el instalador de paquetes en Debian/Ubuntu Linux, así que el patrón `apt-get update && ... && rm -rf /var/lib/apt/lists/*` descarga la lista de paquetes, instala y luego borra la lista, todo en **un solo** `RUN`; y las **construcciones multietapa** (multi-stage builds), que compilan en una imagen grande y copian solo el resultado a una pequeña.

**Borrar en una capa posterior no reduce la imagen.** Las capas se apilan, así que `RUN rm big.tar` en una capa posterior oculta el archivo, pero la capa anterior lo sigue conteniendo. Lo mismo vale para los secretos: un `ENV SECRET_KEY=…` o un `COPY .env` queda para siempre en el historial de la imagen, legible para cualquiera que pueda descargarla (`docker history`, `docker save`).

**Imágenes base con versión fija.** `python:latest` significa «lo que fuera más reciente cuando esta máquina descargó por última vez». Dos construcciones separadas por un mes pueden obtener versiones distintas de Python. Fija como mínimo una etiqueta (`python:3.12-slim`); fija un digest (`python:3.12-slim@sha256:…`) para una reproducibilidad total, y actualízalo de forma deliberada.

**`.dockerignore`** mantiene archivos fuera del contexto de construcción: `.env`, `.git`, `node_modules/`, `__pycache__/`, datos grandes. Sin él, `COPY . .` copia tus secretos y tu historial de Git dentro de la imagen.

### 5. Ejecutar contenedores

```bash
docker build -t tix:dev .                     # build an image from ./Dockerfile, tag it tix:dev
docker images                                 # list images and their sizes
docker run --rm -d --name tix -p 127.0.0.1:8080:8080 --env-file .env tix:dev
docker ps                                     # running containers (-a: include stopped)
docker logs -f tix                            # stdout/stderr of the container (-f: follow)
docker exec -it tix sh                        # a shell inside the running container
docker stop tix                               # SIGTERM, then SIGKILL after 10 s
docker rm tix                                 # delete a stopped container (--rm did this for us)
```

`docker stop` envía SIGTERM al PID 1. Con `CMD python app.py` en forma shell, el PID 1 es `/bin/sh`, que no reenvía la señal; por eso cada parada espera los 10 segundos completos y luego mata la aplicación sin un apagado limpio. Usa la forma exec: `CMD ["python", "app.py"]`.

### 6. Puertos: 127.0.0.1 frente a 0.0.0.0

Dentro de su propio espacio de nombres de red, la aplicación debe escuchar en `0.0.0.0`, es decir, en todas las interfaces *del contenedor*. Si escucha en `127.0.0.1`, solo los procesos dentro del contenedor pueden alcanzarla, y el reenvío con `-p` desde el host no funcionará.

**Publicar** (`-p` o `ports:` en compose) es lo que la expone en el *host*:

| Especificación de publicación | Quién puede conectarse |
|---|---|
| `"127.0.0.1:8080:8080"` | Solo los programas de tu máquina |
| `"8080:8080"` | **Cualquiera que pueda alcanzar tu máquina**: el Wi-Fi de la cafetería, la red de la oficina, internet si estás en una VM en la nube |
| (sin `ports:`) | Solo otros contenedores de la misma red de compose |

Las bases de datos y las cachés casi nunca necesitan publicarse. La aplicación llega a ellas por el nombre del servicio (`db:5432`) dentro de la red de compose. Además, Docker inserta sus propias reglas de firewall, por lo que en Linux un puerto publicado en `0.0.0.0` puede saltarse un firewall del host como `ufw`.

### 7. Volúmenes y bind mounts

| | Volumen con nombre (`pgdata:/var/lib/postgresql/data`) | Bind mount (`./app:/app/app`) |
|---|---|---|
| Vive en | El almacenamiento de Docker, administrado por Docker | Un directorio de tu host |
| Se usa para | Archivos de bases de datos y otros datos que deben sobrevivir a los contenedores | Editar el código fuente en vivo durante el desarrollo |
| Sobrevive a `docker compose down` | Sí | Sí (es tu directorio) |
| Sobrevive a `docker compose down -v` | **No: `-v` elimina los volúmenes con nombre** | Sí |

La capa de escritura propia de un contenedor se elimina junto con el contenedor. Si tu base de datos no tiene un volumen, `docker compose down` borra tus datos.

### 8. Variables de entorno y secretos

La configuración que cambia entre entornos (nombres de host, puertos, feature flags, credenciales) proviene de **variables de entorno** en tiempo de ejecución, siguiendo la convención [twelve-factor](https://12factor.net/config). Con compose:

```yaml
services:
  app:
    env_file: .env                  # SECRET_KEY=..., git-ignored
    environment:
      DB_HOST: db                   # non-secret config can be inline
  db:
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set it in .env}   # fail loudly if missing
```

Sube a Git el archivo `.env.example` con valores de ejemplo; excluye `.env` con git-ignore. Las variables de entorno siguen siendo visibles para cualquiera que pueda ejecutar `docker inspect`. Los sistemas de producción usan un gestor de secretos o los secretos de Docker/Kubernetes (archivos montados), pero la regla es la misma: **la imagen nunca contiene el secreto.**

### 9. docker compose: una pila de varios servicios

```yaml
services:
  app:
    build: .
    ports: ["127.0.0.1:8080:8080"]
    depends_on:
      db:    { condition: service_healthy }
      cache: { condition: service_healthy }
  db:
    image: postgres:16-alpine
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U tix"], interval: 2s, retries: 15 }
    volumes: [pgdata:/var/lib/postgresql/data]
  cache:
    image: redis:7-alpine
    healthcheck: { test: ["CMD", "redis-cli", "ping"], interval: 2s, retries: 15 }
volumes:
  pgdata:
```

Compose crea una red privada en la que cada servicio es accesible **por su nombre** (`db`, `cache`). Un simple `depends_on: [db]` solo espera a que el *contenedor* de la base de datos *haya arrancado*, y Postgres necesita unos segundos más antes de aceptar conexiones. `condition: service_healthy` espera a que el healthcheck pase. Aun así, tu aplicación debe reintentar las conexiones, porque las dependencias también se reinician en producción.

Comandos de uso diario: `docker compose up -d --build`, `ps`, `logs -f app`, `exec db psql -U tix`, `down` y `config` (imprime el archivo completamente resuelto, útil para comprobar la sustitución de variables).

### 10. Dev containers

Un **dev container** (`.devcontainer/devcontainer.json`) describe el entorno de *desarrollo*: la imagen, las extensiones del editor, los puertos reenviados y un comando de configuración. VS Code, GitHub Codespaces y los IDE de JetBrains pueden abrir el repositorio dentro de él, de modo que una persona nueva en el equipo pasa de `git clone` a tener un depurador funcionando en minutos. También es un buen entorno aislado (sandbox) para agentes de IA: los comandos del agente se ejecutan en un contenedor, no directamente en tu laptop.

### 11. Depurar contenedores

| Síntoma | Primeros comandos |
|---|---|
| El contenedor termina de inmediato | `docker ps -a` (código de salida), `docker logs <name>` |
| «Connection refused» desde el host | ¿Está publicado el puerto? ¿La aplicación escucha en `0.0.0.0` *dentro*? `docker port <name>` |
| La aplicación no llega a la base de datos | Usa el nombre del servicio, no `localhost`; ¿está sana la base de datos? `docker compose ps` |
| «Funciona con `docker run`, pero no en compose» | `docker compose config` para ver el entorno y los puertos reales |
| Necesitas echar un vistazo por dentro | `docker exec -it <name> sh` (las imágenes slim pueden carecer de `bash`, `curl`, `ps`) |
| La construcción es lenta siempre | Lee la salida de la construcción hasta el primer paso que no sea `CACHED`; reordena |
| «Permission denied» al escribir archivos | Te ejecutas sin privilegios de root (bien); haz `chown` del directorio en el Dockerfile |

Dentro de un contenedor, `localhost` es el propio contenedor, no tu laptop ni el contenedor de la base de datos.

## Lo que omitimos (y por qué)

- **Kubernetes.** Es un orquestador para muchos contenedores en muchas máquinas. Primero necesitas entender imágenes, contenedores, puertos, volúmenes y healthchecks, y esos conceptos se trasladan directamente. El [Módulo 20](../../modules/20-delivery-ci-cd-and-deployment/) cubre el despliegue.
- **Los detalles internos de los contenedores más allá de la idea general** (escribir a mano namespaces y cgroups, sistemas de archivos overlay). El Módulo 10 cubre los conceptos de sistemas operativos.
- **Registros de imágenes y publicación.** Subir imágenes es un asunto de despliegue; las reglas (fijar versiones, escanear, sin secretos) son las mismas.
- **Podman, containerd y otros entornos de ejecución.** Los comandos y los formatos de archivo son casi idénticos; lo que aprendes aquí se traslada.

## Cómo se equivoca la IA

| Fallo | Ejemplo | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Imágenes enormes** | `FROM python:latest` (cerca de 1 GB), más `build-essential`, `vim`, `git` | Base slim; sin herramientas de desarrollo en tiempo de ejecución; `docker images` |
| **Ejecutar como root** | Sin línea `USER` | `USER appuser`; `docker run --rm img id` no debería imprimir `uid=0` |
| **Secretos incrustados en capas** | `ENV SECRET_KEY=dev-secret-123`, `COPY . .` con un `.env` presente | `.dockerignore`; entorno en tiempo de ejecución; `docker history` |
| **Puertos en 0.0.0.0** | `ports: ["5432:5432"]`, una base de datos expuesta a la red | Prefijo `127.0.0.1:`; no publicar bases de datos en absoluto |
| **Etiquetas `latest`** | `image: redis` o `postgres:latest` | Fijar versiones; digest para reproducibilidad total |
| **Orden que rompe la caché** | `COPY . .` antes de `pip install` | Primero el manifiesto de dependencias, el código fuente al final |
| **Capas de apt obsoletas** | `RUN apt-get update` en una línea aparte | `update && install && rm -rf /var/lib/apt/lists/*` en un solo `RUN` |
| **CMD en forma shell** | `CMD python app.py`: `docker stop` tarda 10 s y termina la aplicación de forma brusca | `CMD ["python", "app.py"]` |
| **Confundir «listo» con «iniciado»** | `depends_on: [db]` y un fallo en el primer arranque | Healthchecks + `service_healthy`, y además reintentos en la aplicación |
| **Sin volumen para la base de datos** | Los datos desaparecen con `docker compose down` | Volumen con nombre; saber qué elimina `down -v` |
| **`localhost` dentro de un contenedor** | `DB_HOST=localhost` en compose | Usar el nombre del servicio |

## Laboratorios (LLM de código abierto)

### Laboratorio T6.1: Contenerizar la pila tix

- **Objetivo:** Convertir un Dockerfile sobredimensionado e inseguro y un archivo compose frágil en una pila pequeña, segura y fiable.
- **Preparación:** [`lab/`](lab/): `app/app.py` (servicio web con la biblioteca estándar), `Dockerfile.bloated`, `compose.yaml` (tres GAP marcados), `.env.example` y dos verificadores estáticos, [`check_dockerfile.py`](lab/check_dockerfile.py) y [`check_compose.py`](lab/check_compose.py). Los verificadores no necesitan Docker, así que cada parte puede calificarse en cualquier máquina. Con Docker instalado, el estudiantado también mide los tamaños de las imágenes y el comportamiento de la caché.
- **Pasos:** sigue [`lab/TASKS.md`](lab/TASKS.md): ejecuta la aplicación sin contenedor; critica `Dockerfile.bloated` línea por línea; escribe un `Dockerfile` y un `.dockerignore` que pasen el verificador; cierra los tres GAP de compose (arranque condicionado a la salud de los servicios, un volumen para Postgres, un healthcheck para Redis); opcionalmente, añade un dev container.
- **Qué buscar:** la tabla de fallos de la IA de arriba. `Dockerfile.bloated` contiene casi todos.
- **Entregable:** tu `Dockerfile`, `.dockerignore`, `compose.yaml` corregido, la salida del verificador con `0 fail` y `NOTES.md` con la crítica, las respuestas y las mediciones.

### Laboratorio T6.2: Revisar la pila de la IA

- **Objetivo:** Detectar los modos de fallo en un Dockerfile y un archivo compose recién generados por IA antes de que los detecte un verificador.
- **Pasos:** pide a tu modelo local «un Dockerfile y un docker-compose.yml para una aplicación web en Python con Postgres y Redis». Revísalo a mano con la lista de comprobación de abajo y luego ejecuta ambos verificadores. Compara lo que encontró cada uno. Pide al modelo que «revise la seguridad y el tamaño de la imagen» sin darle pistas y registra si encuentra sus propios problemas.
- **Entregable:** la salida original de la IA, tu revisión, la comparación de los verificadores y la autorrevisión del modelo.

### Laboratorio T6.3: Contenerizar tu proyecto

- **Objetivo:** Lograr que tu proyecto P1 o P2 arranque con un solo comando en una máquina nueva.
- **Pasos:** añade un `Dockerfile`, `.dockerignore`, `compose.yaml` (con su base de datos, si la hay), `.env.example` y una sección «Ejecutar en local» en el README. Pide a un compañero que clone el repositorio y lo ejecute desde cero, siguiendo únicamente tu README. Corrige cada punto donde se atasque.
- **Entregable:** los archivos y las notas del compañero sobre dónde se atascó.

## Lista de comprobación de revisión

- [ ] ¿Imagen base fijada a una versión (no `latest`, no sin etiqueta), slim o alpine cuando sea posible?
- [ ] ¿El manifiesto de dependencias se copia e instala **antes** del código fuente?
- [ ] ¿Sin compiladores, editores ni Git en la imagen de ejecución (o con una construcción multietapa)?
- [ ] ¿`apt-get update && install && rm -rf /var/lib/apt/lists/*` en un único `RUN`; `pip install --no-cache-dir`?
- [ ] ¿Una línea `USER`, para que la aplicación no se ejecute como root?
- [ ] ¿Sin secretos en `ENV`, `ARG`, archivos copiados ni en el archivo compose; `.env` excluido de Git y presente en `.dockerignore`?
- [ ] ¿`CMD ["…"]` en forma exec?
- [ ] ¿Todos los puertos publicados con el prefijo `127.0.0.1:`; bases de datos y cachés sin publicar salvo que haga falta?
- [ ] ¿Healthchecks en las dependencias y `depends_on` con `condition: service_healthy`?
- [ ] ¿Un volumen con nombre para cada dato que deba sobrevivir a `docker compose down`?
- [ ] ¿Los servicios se refieren entre sí por el nombre del servicio, no por `localhost`?

## Ejercicios

1. Con tus propias palabras: ¿cuál es la diferencia entre una imagen y un contenedor? ¿Y entre un contenedor y una VM?
2. Un Dockerfile tiene `COPY . .` en la línea 3 y `RUN pip install -r requirements.txt` en la línea 4. Cambias un comentario en `app.py`. ¿Qué pasos se repiten? Reordénalo para que solo se repita un paso barato.
3. `RUN wget big.tar.gz && tar xzf big.tar.gz` y, más adelante, en otra línea, `RUN rm big.tar.gz`. ¿La imagen se hace más pequeña? ¿Por qué no, y cómo se soluciona?
4. ¿Por qué la aplicación debe escuchar en `0.0.0.0` **dentro** del contenedor, y por qué `127.0.0.1:8080:8080` sigue siendo seguro?
5. Una IA generó `ports: ["5432:5432"]` para Postgres con `POSTGRES_PASSWORD: postgres`. Estás en la red de una cafetería. ¿Qué puede hacer un desconocido? Da dos soluciones.
6. Tu aplicación se cae en el primer `docker compose up` con «connection refused» hacia la base de datos, pero funciona al segundo intento. Explica por qué y corrígelo.
7. Ejecutas `docker compose down -v` y tus datos locales desaparecen. ¿Qué hizo `-v`, y qué habría conservado `down` por sí solo?
8. `docker stop` tarda exactamente 10 segundos cada vez. ¿Qué es lo más probable que esté mal en el Dockerfile?
9. ★ Escribe un Dockerfile de dos etapas: la primera instala `build-essential` y construye wheels para tus requisitos; la segunda parte de `python:3.12-slim` e instala solo los wheels. Explica qué hay en la imagen final y qué no.
10. ★ `ENV SECRET_KEY=dev-secret-123` estaba en un Dockerfile, y la imagen se subió a un registro compartido. Desde entonces la línea se ha eliminado. Enumera todo lo que debes hacer.

## Ideas clave

- Una imagen es el entorno puesto por escrito. Un contenedor es un proceso que se ejecuta a partir de ella, aislado pero compartiendo el kernel del host.
- Ordena las instrucciones del Dockerfile de la que menos cambia a la que más cambia. El primer fallo de caché reconstruye todo lo que sigue.
- Pequeña, con versión fija, sin root, en forma exec, con `.dockerignore`: los cinco hábitos que corrigen la mayoría de los Dockerfiles de IA.
- Los secretos entran en tiempo de ejecución. Todo lo que está en una capa queda en la imagen para siempre.
- Publica en `127.0.0.1`. `8080:8080` significa toda la red.
- Los volúmenes con nombre sobreviven a los contenedores; `down -v` los elimina.
- «Iniciado» no es «listo». Usa healthchecks y `service_healthy`, y aun así reintenta en la aplicación.

## Lecturas adicionales

- [Documentación de Docker: Building best practices](https://docs.docker.com/build/building/best-practices/)
- [Documentación de Docker: Compose file reference](https://docs.docker.com/reference/compose-file/), incluidos `depends_on` y `healthcheck`
- [Documentación de Docker: Port publishing and mapping](https://docs.docker.com/engine/network/port-publishing/)
- [The Twelve-Factor App: Config](https://12factor.net/config)
- [Especificación Development Containers](https://containers.dev/)
- [OWASP Docker Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)

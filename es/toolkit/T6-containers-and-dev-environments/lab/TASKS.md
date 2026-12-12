# Laboratorio T6: Contenerizar la pila tix

**Términos que encontrarás:** un *contenedor* es un proceso aislado en ejecución creado a partir de una *imagen* (una instantánea de solo lectura de una aplicación y sus archivos); un *Dockerfile* es la receta de texto para construir una imagen; *Docker Compose* inicia varios contenedores a la vez a partir de `compose.yaml`; *Postgres* es una base de datos y *Redis* una caché rápida en memoria; una *variable de entorno* es un ajuste con nombre que se pasa a un programa cuando arranca; *stdlib* significa la biblioteca integrada de Python, sin nada adicional instalado. Consulta los términos clave del [README](../README.md) si alguno no te queda claro.

Recibes una pequeña aplicación web que funciona (`app/app.py`, solo con la biblioteca estándar de Python) y una configuración de contenedores rota a su alrededor. Tu trabajo es lograr que la imagen sea pequeña, segura y reproducible, y que la pila de tres servicios arranque de forma fiable.

```
lab/
├── app/app.py            # el servicio: /healthz, /readyz, /visits, /config
├── app/requirements.txt  # vacío por ahora (solo stdlib); P2 añadirá dependencias fijadas
├── Dockerfile.bloated    # lo que produjo un asistente de IA. No lo uses; corrígelo.
├── compose.yaml          # app + Postgres + Redis, con 3 GAP marcados
├── .env.example          # cópialo a .env y cambia los valores
├── check_dockerfile.py   # verificaciones estáticas de tu Dockerfile (no necesita Docker)
└── check_compose.py      # verificaciones estáticas de compose.yaml (no necesita Docker)
```

**Reglas básicas**

- Todo puerto publicado se enlaza a `127.0.0.1`. Nada de este laboratorio debe ser accesible desde otra máquina.
- Los secretos viven en `.env` (excluido de Git) y en ningún otro lugar: ni en el Dockerfile, ni en `compose.yaml`, ni en la imagen.
- Los verificadores son necesarios, pero no suficientes. Pasarlos no demuestra que la pila funcione; eso lo demuestran `docker compose up` y `curl`.

## Parte 0: Ejecutar la aplicación sin Docker (10 min)

Antes de contenerizar algo, aprende cómo se ve «funcionar».

```bash
cd lab                     # cd = cambiar de directorio (change directory)
# VAR=valor antes de un comando define una variable de entorno solo para esa ejecución
SECRET_KEY=dev APP_HOST=127.0.0.1 python3 app/app.py
# en otra terminal
# curl envía una solicitud web e imprime la respuesta; -s = silencioso (sin barra de progreso), -i = muestra también la línea de estado y las encabezados
curl -s http://127.0.0.1:8080/healthz     # {"status": "alive"}            200
curl -s -i http://127.0.0.1:8080/readyz   # {"db": false, "cache": false}  503 (aún no hay BD ni Redis)
```

1. Ejecútala sin `SECRET_KEY`. ¿Qué ocurre, y por qué es mejor fallar al arrancar que fallar en la primera solicitud?
2. (`/healthz` y `/readyz` son *endpoints HTTP*: rutas de URL a las que responde la aplicación; 200 y 503 son códigos de estado HTTP que significan «OK» y «servicio no disponible».) En una frase cada una: ¿cuál es la diferencia entre `/healthz` (liveness, que indica si está viva) y `/readyz` (readiness, que indica si está lista)? ¿Cuál debería usar un balanceador de carga (un servidor que reparte las solicitudes entrantes entre copias de una aplicación) para decidir si envía tráfico?

## Parte 1: Corregir el Dockerfile sobredimensionado (40 min)

```bash
python3 check_dockerfile.py Dockerfile.bloated     # 8 fail, 6 warn
```

1. **Lee antes de corregir.** Para cada línea de `Dockerfile.bloated`, escribe en `NOTES.md` qué hace y qué tiene de malo. Hay al menos ocho problemas. El verificador encuentra la mayoría, pero no todos. Por ejemplo, no puede saber que esta aplicación no necesita ningún compilador (su archivo de requisitos está vacío), ni sabe que `EXPOSE` por sí solo no publica nada.
2. Escribe un nuevo `Dockerfile` que:
   - use una imagen base **slim y con versión fija** (`python:3.12-slim`; extra: fíjala por digest);
   - copie `app/requirements.txt` e instale las dependencias **antes** de copiar el código fuente, para que las ediciones de código no vuelvan a ejecutar la instalación;
   - no instale nada que no necesite en tiempo de ejecución (sin `vim`, `git`, `build-essential`);
   - **no contenga secretos**: `SECRET_KEY` llega desde `.env` en tiempo de ejecución;
   - cree un **usuario sin privilegios de root** y cambie a él;
   - use `CMD ["python", "app/app.py"]` en **forma exec**;
   - opcionalmente tenga un `HEALTHCHECK` que llame a `/healthz`.
3. Escribe un `.dockerignore` que excluya al menos `.env`, `.git`, `__pycache__/` y `Dockerfile.bloated`.
4. `python3 check_dockerfile.py Dockerfile` debe imprimir `0 fail`. Explica en `NOTES.md` cualquier línea WARN restante, o corrígela.

**Si tienes Docker**, mídelo:

```bash
docker build -f Dockerfile.bloated -t tix:bloated .
docker build -t tix:slim .
docker images tix                                   # anota ambos tamaños
docker history tix:bloated | head                   # ¿qué capas son grandes?
docker run --rm tix:slim id                         # uid NO debe ser 0
docker run --rm tix:bloated env | grep SECRET       # la imagen bloated filtra SECRET_KEY
docker run --rm tix:bloated ls -a /app              # ...y .env, si creaste uno
```

Luego cambia una línea de `app/app.py`, reconstruye ambas imágenes y anota qué pasos dicen `CACHED`. Explica la diferencia.

## Parte 2: Cerrar los GAP de compose (30 min)

```bash
# cp = copiar un archivo
cp .env.example .env          # luego edita ambos valores
python3 check_compose.py compose.yaml    # 4 fail
```

1. **GAP 1: orden de arranque.** `depends_on` con una lista simple espera solo a que los contenedores *arranquen*. Postgres tarda unos segundos tras arrancar en aceptar conexiones. Cámbialo a `condition: service_healthy` tanto para `db` como para `cache`.
2. **GAP 2: persistencia de datos.** Añade un **volumen con nombre** para Postgres (`pgdata:/var/lib/postgresql/data`) y decláralo bajo una clave `volumes:` de nivel superior.
3. **GAP 3: healthcheck de Redis.** Añade uno con `redis-cli ping`.
4. `python3 check_compose.py compose.yaml` debe imprimir `0 fail`.

**Si tienes Docker:**

```bash
docker compose up -d --build
docker compose ps                         # los tres deben estar "healthy" o "running"
curl -s http://127.0.0.1:8080/readyz      # {"db": true, "cache": true}
curl -s http://127.0.0.1:8080/visits      # ejecútalo tres veces
docker compose logs app --tail 20
docker compose down                       # los contenedores desaparecen...
docker compose up -d
docker volume ls                          # ...pero el volumen pgdata sigue ahí
docker compose down -v                    # -v también elimina los volúmenes. Ten claro qué estás eliminando.
```

Demuestra que el puerto es solo local (`lsof` y `ss` listan los programas que escuchan en puertos de red; `grep` filtra líneas; `|` pasa la salida de un comando al siguiente): `lsof -iTCP:8080 -sTCP:LISTEN` (macOS/Linux) o `ss -ltnp | grep 8080` (Linux) debe mostrar `127.0.0.1:8080`, no `*:8080` ni `0.0.0.0:8080`.

Pregunta para `NOTES.md`: dentro del contenedor, la aplicación escucha en `0.0.0.0:8080`. ¿Por qué es necesario, y por qué sigue siendo seguro aquí? (Pista: la interfaz de red propia del contenedor frente a la publicación de puertos del host.)

## Parte 3: Dev container (20 min, opcional)

Añade `.devcontainer/devcontainer.json` (un *dev container* es un contenedor que se usa como tu entorno de desarrollo; el archivo JSON lo describe) para que un compañero pueda abrir el repositorio en VS Code (o en cualquier herramienta de dev containers) y obtener un entorno de Python listo:

- `"image": "mcr.microsoft.com/devcontainers/python:3.12"` (una etiqueta fija, no `latest`);
- `"forwardPorts": [8080]` (hace que el puerto del contenedor sea accesible desde tu máquina);
- un `"postCreateCommand"` que instale `app/requirements.txt`;
- **sin secretos** en el archivo. Documenta en el README que cada desarrollador crea su propio `.env`.

Escribe dos frases: ¿qué problema resuelve un dev container que el `Dockerfile` no resuelve?

## Parte 4: Ronda con IA (30 min)

Usa tu modelo local (7B o más).

1. Prompt: *"Write a Dockerfile and docker-compose.yml for a Python web app on port 8080 with Postgres and Redis."* Guarda la salida sin editar como `ai/Dockerfile` y `ai/compose.yaml`.
2. Antes de ejecutar cualquier verificador, revísala a mano con la [lista de comprobación de revisión](../README.md#lista-de-comprobación-de-revisión) y enumera todos los problemas que encuentres.
3. Ejecuta ambos verificadores sobre ella. ¿Qué problemas detectaron los verificadores que se te escaparon? ¿Cuáles detectaste tú que ellos no?
4. Pide al modelo que corrija los problemas **sin decirle cuáles son** («review this for security and image size»). ¿Los encontró? ¿La corrección introdujo algo nuevo?

Hallazgos típicos: `python:latest` o `python:3`; sin `USER`; `ports: "8080:8080"` (todas las interfaces) y `"5432:5432"` (tu base de datos expuesta a la red); `POSTGRES_PASSWORD: password` en texto plano; `depends_on` sin condiciones de salud; `pip install` sin `--no-cache-dir`; sin `.dockerignore`.

## Entregables

- `Dockerfile`, `.dockerignore`, `compose.yaml` corregido (y, opcionalmente, `.devcontainer/devcontainer.json`)
- Salida de ambos verificadores sobre tus archivos, mostrando `0 fail`
- `NOTES.md`: la crítica línea por línea de `Dockerfile.bloated`, las respuestas a las preguntas anteriores y (si usaste Docker) los tamaños de imagen antes y después y el experimento de aciertos de caché
- Carpeta `ai/` con la salida del modelo, tu revisión y la comparación con los verificadores

**Nunca subas `.env` al repositorio.** (Un *commit* es una instantánea guardada en el historial de Git, así que todo lo que se sube queda guardado para siempre.) Ejecuta `git status` antes de cada commit y confirma que no aparece en la lista.

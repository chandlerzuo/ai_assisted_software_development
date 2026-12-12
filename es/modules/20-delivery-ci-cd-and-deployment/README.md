# Módulo 20: Entrega: CI/CD y despliegue

> **Diapositivas:** [presentación de la clase](../../slides/20-delivery-ci-cd-and-deployment/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** El material de compilación, publicación y despliegue de los cursos de Ingeniería de Software, además de prácticas de DevOps que las carreras de informática rara vez cubren (contenedores, pipelines, entrega progresiva).
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 04 Herramientas del oficio, 05 Fundamentos de pruebas, 10 Sistemas operativos, 17 Revisión de código, 18 Seguridad, 19 Fiabilidad y observabilidad.

## Por qué importa

La mayoría de los incidentes en producción comienzan con un cambio: un despliegue, una actualización de configuración, un interruptor activado. Por eso el *camino hacia producción* es una de las piezas más importantes de un sistema de software. Un buen pipeline de entrega permite que un equipo publique cambios pequeños muchas veces al día con confianza. Uno malo, o la ausencia de pipeline, significa lanzamientos grandes y arriesgados, sorpresas del tipo «en mi máquina funciona» y reversiones que tardan horas.

El desarrollo asistido por IA sube las apuestas. Cuando un agente puede producir un cambio de 500 líneas en un minuto, la *velocidad* de los cambios aumenta de forma drástica. La revisión humana por sí sola no da abasto. Necesitas puertas automáticas (compilaciones, pruebas, linters, análisis de seguridad) que todo cambio deba superar, y prácticas de despliegue que limiten el daño cuando un cambio defectuoso logra pasar de todos modos. En este módulo aprenderás a diseñar esas puertas y esas prácticas, y a revisar la configuración de pipelines que generan las herramientas de IA, que con frecuencia es insegura o ineficaz sin que se note.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Explicar** la integración continua, la entrega continua y el despliegue continuo, y cómo reducen el riesgo.
- **Diseñar** un pipeline de CI con las etapas adecuadas y **leer** la configuración de un pipeline (p. ej., YAML de GitHub Actions).
- **Explicar** las diferencias entre contenedores y máquinas virtuales y **revisar** un Dockerfile en cuanto a corrección, tamaño y seguridad.
- **Comparar** estrategias de despliegue (graduales o rolling, blue/green, canario) y **elegir** una para una situación dada.
- **Usar** feature flags para separar el despliegue del código de la publicación de funcionalidades, y **gestionar** la deuda de flags.
- **Planificar** reversiones, incluido el caso difícil de los cambios en el esquema de la base de datos (expandir/contraer).
- **Detectar** problemas habituales en configuraciones de pipelines y contenedores generadas por IA: secretos filtrados, acciones sin fijar, contenedores que se ejecutan como root y pruebas que nunca hacen fallar la compilación.

## Conceptos clave

### 1. Del commit a producción

```mermaid
flowchart LR
  A[Commit / PR] --> B[CI: compilar, lint, pruebas, análisis]
  B -->|pasa| C[Revisión y fusión]
  C --> D[Construir el artefacto una vez]
  D --> E[Desplegar en staging]
  E --> F[Comprobaciones automáticas]
  F --> G[Canario en producción]
  G -->|métricas sanas| H[Despliegue total]
  G -->|métricas malas| R[Rollback automático]
```

- **Integración continua (CI):** todas las personas integran cambios pequeños en la rama principal (la línea de código compartida y oficial) con frecuencia, al menos una vez al día, y un servidor, no una persona, compila (convierte en un programa ejecutable) y prueba automáticamente cada cambio. El objetivo es encontrar en minutos, y no en semanas, los problemas de integración, es decir, los choques entre los cambios de dos personas.
- **Entrega continua:** todo cambio que supera el pipeline (la línea de montaje automatizada que va del commit a producción) *podría* publicarse en cualquier momento, con un solo botón.
- **Despliegue continuo:** todo cambio que lo supera se publica automáticamente, sin ningún paso humano. (*Desplegar* es instalar una nueva versión en los servidores a los que acceden los usuarios reales.)

Por qué los cambios pequeños y frecuentes son más seguros: si un despliegue de 1 cambio pequeño rompe algo, hay 1 sospechoso. Un lanzamiento mensual de 300 cambios tiene 300 sospechosos y es difícil de revertir sin perder trabajo bueno. Una **reversión** (rollback) consiste en volver a la versión anterior. La investigación del programa DORA (DevOps Research and Assessment; el libro *Accelerate*) encontró que los equipos de alto rendimiento despliegan con más frecuencia *y* tienen tasas más bajas de fallos en los cambios. La velocidad y la estabilidad van de la mano. Conviene conocer las cuatro métricas clave de DORA:

| Métrica | Significado |
|---|---|
| Frecuencia de despliegue | Cada cuánto publicas en producción |
| Tiempo de entrega de los cambios | Desde el commit hasta que está funcionando en producción |
| Tasa de fallos en los cambios | Fracción de despliegues que provocan un fallo que requiere remediación (una corrección o una reversión) |
| Tiempo de restauración del servicio | Cuánto se tarda en recuperarse de un fallo |

### 2. Anatomía de un pipeline de CI

Un pipeline típico para una solicitud de extracción (pull request: un cambio propuesto que el equipo revisa antes de fusionarlo en la rama principal), ordenado para que las comprobaciones baratas y rápidas fallen primero. Un **runner** es la máquina que ejecuta los pasos del pipeline, y un **artefacto** es un archivo que produce el pipeline, como un programa compilado o un informe de pruebas.

1. **Obtener el código (checkout) y preparar** un entorno limpio con versiones de herramientas fijadas. (El **checkout** descarga el código en el runner; **fijadas** (pinned) significa bloqueadas en una versión exacta para que nada cambie de forma inesperada.)
2. **Instalar las dependencias** (bibliotecas que usa tu código) desde el archivo de bloqueo (lock file: un archivo generado que registra la versión exacta de cada dependencia), con `uv sync --frozen` (Python) o `npm ci` (JavaScript), nunca resolviendo versiones nuevas.
3. **Comprobaciones estáticas** (herramientas que inspeccionan el código sin ejecutarlo): un formateador (corrige el estilo), un linter (señala patrones sospechosos), un verificador de tipos (señala valores usados de forma incorrecta). Segundos.
4. **Pruebas unitarias.** De segundos a unos pocos minutos.
5. **Comprobaciones de seguridad:** búsqueda de secretos (detectar contraseñas o claves incluidas por accidente en un commit), auditoría de vulnerabilidades en las dependencias (contrastar las bibliotecas con listas de fallos conocidos) y pruebas estáticas de seguridad de aplicaciones (SAST, análisis de patrones de código en busca de errores de seguridad).
6. **Construir el artefacto** (p. ej., una imagen de contenedor, definida en §4).
7. **Pruebas de integración** contra dependencias reales en contenedores (Módulo 21).
8. **Informe:** resultados de las pruebas, cobertura y artefactos para las etapas posteriores.

Este es un flujo de trabajo mínimo de GitHub Actions (el servicio de CI integrado de GitHub). Está escrito en **YAML**, un formato de texto plano para configuraciones en el que la sangría indica el anidamiento y los pares `clave: valor` describen opciones. Las líneas que empiezan con `#` son comentarios. Deberías poder leer cada línea:

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read          # mínimo privilegio para el token del flujo de trabajo

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15   # un job colgado no debería ejecutarse durante 6 horas
    steps:
      - uses: actions/checkout@<full-commit-sha>   # fijar las acciones de terceros a un SHA
      - uses: astral-sh/setup-uv@<full-commit-sha>
      - run: uv sync --frozen
      - run: uv run ruff check .
      - run: uv run mypy src
      - run: uv run pytest -q --junitxml=report.xml
      - run: uv run pip-audit
```

En palabras sencillas: `on` indica cuándo se ejecuta (en cada solicitud de extracción y en cada push a `main`); `runs-on` elige el tipo de máquina; cada línea `uses:` incorpora un paso reutilizable escrito por otra persona (una «acción»); cada línea `run:` es un comando de shell. Aquí `ruff` es el linter, `mypy` el verificador de tipos, `pytest` el ejecutor de pruebas (`--junitxml` escribe los resultados en un archivo que otras herramientas pueden leer) y `pip-audit` la comprobación de vulnerabilidades. Un **SHA** es el identificador único y largo de un commit exacto; fijarlo a él significa que obtienes exactamente ese código.

Propiedades de un pipeline en el que puedes confiar:

- **Obligatorio para fusionar.** La protección de ramas (un ajuste del repositorio) impide fusionar a menos que el CI pase y una persona revisora apruebe.
- **Hermético y reproducible.** Hermético significa autocontenido. Las mismas entradas dan el mismo resultado. Versiones fijadas y archivos de bloqueo, sin depender de lo que esté instalado en el runner.
- **Rápido.** Si el CI tarda una hora, la gente agrupa los cambios y empieza a saltárselo. Apunta a menos de 10 minutos para las comprobaciones de un PR; usa caché para las dependencias; deja los conjuntos de pruebas lentos para etapas posteriores.
- **Fiable.** Las pruebas inestables (flaky, Módulo 21) erosionan la confianza hasta que la gente ignora las compilaciones en rojo.
- **Falla cuando debe.** Un paso como `pytest || true` o `continue-on-error: true` convierte la comprobación en decoración. Esto es sorprendentemente común en las configuraciones generadas por IA, que «arreglan» una compilación en rojo haciendo que ya no pueda fallar.

**Seguridad del pipeline.** Los sistemas de CI guardan credenciales muy poderosas (claves de despliegue, acceso a la nube, tokens para publicar paquetes), por lo que son un objetivo de ataque principal.

- Da al token del flujo de trabajo los **permisos mínimos** que necesita.
- **Fija las acciones de terceros a un SHA de commit completo**, no a una etiqueta mutable como `@v3`. Una etiqueta es solo una marca movible sobre un commit, así que puede redirigirse a código malicioso, como ocurrió en el compromiso de `tj-actions/changed-files` en 2025.
- Guarda los secretos en el almacén cifrado de secretos del sistema de CI. Nunca los imprimas con echo; nunca imprimas volcados del entorno.
- No expongas secretos a flujos de trabajo activados por solicitudes de extracción no confiables provenientes de forks.
- Prefiere credenciales de corta duración mediante federación OIDC (OpenID Connect: el sistema de CI demuestra su identidad ante el proveedor de nube y recibe una clave temporal) en lugar de claves de nube de larga duración guardadas como secretos.

### 3. Construir una vez, promover el mismo artefacto

Construye el artefacto desplegable **una sola vez**, etiquétalo con el SHA del commit y promueve ese mismo artefacto por staging hasta producción. Reconstruir para cada entorno arriesga que publiques algo distinto de lo que probaste. Las diferencias entre entornos pertenecen a la **configuración** (variables de entorno, un servicio de configuración), no al código ni a compilaciones separadas. (Una **variable de entorno** es un ajuste con nombre que el sistema operativo entrega a un programa cuando este arranca.) Este es uno de los principios de la «Twelve-Factor App», una conocida lista de verificación para construir servicios desplegables.

### 4. Contenedores

Un **contenedor** empaqueta una aplicación con sus dependencias y la ejecuta como un proceso aislado sobre un kernel (núcleo) de sistema operativo compartido. Usa las funciones de Linux del Módulo 10: namespaces (vista aislada de procesos, red y sistema de archivos) y cgroups (límites de recursos).

| | Máquina virtual | Contenedor |
|---|---|---|
| Aislamiento | Un kernel distinto por cada VM (fuerte); una **máquina virtual** es una computadora completa simulada | Kernel del host compartido (más débil) |
| Arranque | De decenas de segundos a minutos | Normalmente menos de un segundo |
| Tamaño | Gigabytes | De megabytes a cientos de MB |
| Uso típico | Aislamiento fuerte entre inquilinos (multi-tenant); distintos sistemas operativos | Empaquetar y ejecutar servicios |

Una **imagen** es una plantilla de solo lectura organizada en capas; un **contenedor** es una instancia en ejecución de una imagen. Un **Dockerfile** es una receta de texto que describe cómo construir una imagen (Docker es la herramienta de contenedores más común). Aquí tienes uno razonable para un servicio en Python, seguido de notas sobre por qué importa cada decisión:

```dockerfile
# Fija la versión de la imagen base (mejor aún, fija su digest)
FROM python:3.12-slim AS build
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install --no-cache-dir uv && uv sync --frozen --no-dev
COPY src ./src

FROM python:3.12-slim
WORKDIR /app
COPY --from=build /app /app
# No ejecutar como root
RUN useradd --create-home appuser
USER appuser
ENV PATH="/app/.venv/bin:$PATH"
EXPOSE 8000
CMD ["uvicorn", "ticketing.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- **Compilación en varias etapas (multi-stage):** las herramientas de compilación se quedan en la primera etapa; la imagen final es más pequeña y tiene menos superficie de ataque (menos cosas que un atacante podría explotar). En el archivo, `FROM` elige la imagen de partida, `COPY` copia archivos, `RUN` ejecuta un comando durante la construcción, `USER` define con qué cuenta se ejecuta la aplicación, `EXPOSE` documenta el puerto y `CMD` es el comando que inicia la aplicación.
- **Orden de las capas:** una imagen se construye en capas en caché, una por instrucción. Copia los archivos de dependencias e instálalas antes de copiar el código fuente, para que editar el código no obligue a repetir la lenta instalación de dependencias.
- **Usuario no root:** root es la cuenta de administrador todopoderosa; si la aplicación es comprometida, el atacante no obtiene root dentro del contenedor.
- **Sin secretos en la imagen.** Todo lo que haya en una capa se puede extraer, aunque una capa posterior lo borre. Inyecta los secretos en tiempo de ejecución.
- **`0.0.0.0` dentro del contenedor** significa «escuchar en todas las direcciones de red» y es lo normal; la red del contenedor está aislada. La exposición se decide cuando *publicas* el puerto (lo haces accesible desde fuera del contenedor). Para el desarrollo local, publica solo en localhost (tu propia máquina): `docker run -p 127.0.0.1:8000:8000 ...` asigna el puerto 8000 de tu máquina al puerto 8000 del contenedor.
- Añade un `.dockerignore` (una lista de archivos que Docker no debe copiar) para que `.git`, `.env` y los entornos virtuales locales no se copien dentro.

La **orquestación** (Kubernetes, Amazon ECS y otros) es el software que ejecuta contenedores en muchas máquinas: los programa, reinicia los que fallan, enruta el tráfico y realiza despliegues graduales. A nivel inicial necesitas los conceptos (estado deseado: declaras qué debería estar ejecutándose y el sistema lo hace realidad; réplicas: copias idénticas; sondas de salud: comprobaciones periódicas de «¿estás bien?»; actualizaciones graduales; solicitudes y límites de recursos: cuánta CPU y memoria se le promete a un contenedor y cuánta se le permite), no habilidades profundas de operación.

### 5. Estrategias de despliegue

| Estrategia | Cómo funciona | Ventajas | Desventajas |
|---|---|---|---|
| **Recrear (recreate)** | Detener la versión antigua, iniciar la nueva | Sencilla | Tiempo de inactividad (los usuarios no pueden acceder al servicio) |
| **Gradual (rolling)** | Reemplazar instancias (copias en ejecución del servicio) unas pocas a la vez | Sin tiempo de inactividad; sin capacidad extra | Las versiones antigua y nueva conviven; la reversión es otro despliegue gradual |
| **Blue/green** | Ejecutar un entorno nuevo completo (green) junto al antiguo (blue); cambiar todo el tráfico de una vez | Cambio instantáneo y reversión instantánea | Doble capacidad durante el despliegue; todos los usuarios llegan a la nueva versión a la vez |
| **Canario (canary)** | Enviar una pequeña parte del tráfico (1% → 5% → 25% → 100%) a la nueva versión, comparando sus métricas con las de la antigua | Limita el radio de impacto (cuántos usuarios puede perjudicar un cambio defectuoso); detecta problemas que solo el tráfico real revela | Requiere buenas métricas y automatización; más lento |

**Análisis del canario.** En cada paso, compara la tasa de errores y la latencia (cuánto tardan las solicitudes) del canario con la línea base, es decir, las cifras de la versión antigua (no con un umbral fijo, porque el tráfico varía). Si es peor por encima de un margen establecido, revierte automáticamente. Aquí es donde las métricas del Módulo 19 dan fruto: sin ellas, un canario es solo un despliegue más lento.

**Tiempo de maduración (bake time).** La pausa en cada etapa. Espera lo suficiente en cada etapa para ver los problemas que se desarrollan despacio: fugas de memoria, tareas por lotes diarias, expiración de la caché.

**Ideas de seguridad en los despliegues usadas en grandes empresas:** desplegar en una región (un grupo geográfico de centros de datos) o en una zona de disponibilidad (un centro de datos aislado dentro de ella) cada vez; evitar desplegar en las horas de máximo tráfico; bloquear automáticamente los despliegues cuando hay alarmas activas; exigir que los cambios pasen primero por etapas anteriores («pre-prod»).

### 6. Feature flags: desplegar no es publicar

Una **feature flag** (indicador de funcionalidad) es un interruptor en tiempo de ejecución (guardado fuera del código, como un interruptor de luz) que activa o desactiva rutas de código sin necesidad de un despliegue.

```python
if flags.is_enabled("seat_map_v2", user_id=user.id):
    return render_seat_map_v2(event)
return render_seat_map(event)
```

Lo que te dan las flags:

- **Separar el despliegue de la publicación.** Fusiona y despliega código inacabado detrás de una flag apagada; enciéndela cuando esté listo. Esto hace posible el desarrollo basado en tronco (trunk-based development: todas las personas trabajan en la rama principal, sin ramas laterales de larga vida que se van distanciando).
- **Lanzamiento gradual** a un porcentaje de usuarios, primero a usuarios internos o a una región concreta.
- **Kill switch:** un interruptor de apagado de emergencia. Apaga en segundos una funcionalidad que se comporta mal, sin una reversión.
- **Experimentos** (pruebas A/B: mostrar la versión A a unos usuarios y la B a otros, y luego comparar los resultados).

Lo que cuestan las flags:

- **Complejidad combinatoria.** 10 flags de tipo encendido/apagado (booleanas) dan 1,024 configuraciones posibles. No se pueden probar todas.
- **Deuda de flags.** Las flags antiguas que se quedan en el código se vuelven ramas muertas que confunden. Asigna a cada flag una persona responsable y una fecha de caducidad, y elimínala después del lanzamiento completo.
- **Las flags son cambios de configuración (ajustes, no código), y los cambios de configuración causan caídas.** Activar una flag debe tener las mismas prácticas de seguridad que desplegar código: lanzamiento gradual, monitorización, registros de auditoría.

### 7. Reversión (rollback) y avance (roll-forward)

Todo despliegue necesita una vía de retorno probada. **Revertir** (volver a desplegar el artefacto anterior) suele ser la mitigación más rápida. **Avanzar** (desplegar una corrección) a veces es necesario, pero escribir una corrección bajo presión es arriesgado. Prefiere revertir primero.

**La parte difícil: los cambios en los datos y en el esquema.** El código se puede revertir; los datos normalmente no. El **esquema** de una base de datos es su estructura: las tablas y sus columnas. Si la versión 2 renombra una columna y escribe datos en el formato nuevo, volver a la versión 1 lo rompe. Además, durante un despliegue gradual o canario, el código antiguo y el nuevo se ejecutan *al mismo tiempo* sobre la misma base de datos. Por eso los cambios de esquema deben ser **retrocompatibles**, usando el patrón **expandir/contraer** (expand/contract, o cambio paralelo):

1. **Expandir:** añade la columna nueva (anulable, es decir, las filas pueden dejarla vacía); despliega código que escriba en las columnas antigua y nueva y lea de la antigua.
2. **Migrar:** rellena las filas existentes (backfill: llena la columna nueva con los datos antiguos).
3. **Cambiar:** despliega código que lea de la columna nueva.
4. **Contraer:** cuando nada use la columna antigua, elimínala, en un despliegue posterior y separado.

Cada paso se puede revertir por sí solo. La misma idea se aplica a los cambios de API (Módulo 16) y a los formatos de mensajes (Módulo 24).

### 8. Configuración y entornos

- Entornos típicos (copias separadas del sistema; producción es la real, la que usan los usuarios): **local → CI → staging (preproducción) → producción**. Staging debería parecerse a producción tanto como sea asequible, pero nunca será idéntico. Por eso existen los canarios.
- Guarda la configuración en el entorno o en un servicio de configuración, valídala al arrancar y falla rápido ante valores ausentes o inválidos.
- **Infraestructura como código** (Terraform, AWS CDK, CloudFormation, manifiestos de Kubernetes; herramientas en las que describes servidores y ajustes en archivos y la herramienta los crea): define servidores, redes y permisos en archivos bajo control de versiones que se revisan como código. Las herramientas de IA los generan con facilidad, y necesitan la misma revisión de seguridad que cualquier otra cosa (Módulo 18). Los errores más comunes son los permisos demasiado amplios y el almacenamiento expuesto públicamente.

## Lo que omitimos (y por qué)

- **Construir pipelines desde cero a mano en muchos productos de CI.** Los conceptos son los mismos en GitHub Actions, GitLab CI, Jenkins y los sistemas internos. Enseñamos a leer y revisar bien uno de ellos.
- **Administración de Kubernetes en profundidad.** Los equipos de plataforma operan los clústeres; quienes empiezan necesitan entender los despliegues, las sondas y los límites de recursos.
- **Aspectos internos de los sistemas de compilación** (Bazel, grafos de dependencias de Make). Útiles más adelante; no esenciales para empezar.
- **Procesos de gestión de versiones para software empaquetado** (ramas de versión, ciclos largos de soporte). La mayoría de las personas recién tituladas trabajan en servicios desplegados de forma continua. Señalamos las diferencias.

## Cómo se equivoca la IA en esto

| Modo de fallo | Qué aspecto tiene | Por qué ocurre | Cómo detectarlo / prevenirlo |
|---|---|---|---|
| Comprobaciones que no pueden fallar | `pytest \|\| true`, `continue-on-error: true`, pruebas omitidas para «arreglar el CI» | Se le pidió «poner el CI en verde» | No aceptes nunca una corrección de CI que debilite una comprobación sin explicación; revisa con cuidado los diffs del CI |
| Secretos en la configuración | Tokens pegados en el YAML, `ENV API_KEY=...` en el Dockerfile, `echo $SECRET` en los pasos | Copiado de ejemplos | Escáner de secretos; usar almacenes de secretos; revisar las capas de la imagen |
| Permisos demasiado amplios | `permissions: write-all`, credenciales de administrador de la nube para el CI | Es la forma más fácil de que funcione | Mínimo privilegio; revisar cada permiso |
| Dependencias sin fijar | `uses: some/action@main`, `FROM python:latest`, `pip install` sin lock file | Más corto, «siempre actualizado» | Exigir SHA fijados, versiones fijadas y lock files |
| Contenedores root e imágenes infladas | Sin `USER`; una sola etapa con compiladores; `.git` copiado dentro | El Dockerfile más simple | Lista de verificación del Dockerfile; análisis de imágenes |
| Migraciones no retrocompatibles | Renombrar o eliminar una columna en el mismo despliegue que el cambio de código | No modela los despliegues con versiones mezcladas | Exigir expandir/contraer en los cambios de esquema |
| Sin plan de reversión | Script de despliegue sin vuelta atrás; migraciones destructivas | Optimiza el camino de ida | Preguntar «¿cómo deshacemos esto?» en cada cambio |
| Puertos expuestos | `-p 5432:5432` publica la base de datos en todas las interfaces | Ejemplos por defecto | Enlazar a `127.0.0.1` en local; no exponer nunca almacenes de datos públicamente |
| Sintaxis de CI alucinada | Entradas de acciones inexistentes o claves que se ignoran en silencio | YAML de apariencia plausible | Validar las configuraciones (`actionlint`); confirmar en los registros que el paso realmente se ejecutó |

## Laboratorios (LLM de código abierto)

### Laboratorio 20.1: Un pipeline de CI en el que puedas confiar para P2

- **Objetivo:** Construir un pipeline de CI para tu repositorio de P2 y demostrar que falla cuando debe.
- **Preparación:** Aider con un modelo de 7B–14B. Tu repositorio de P2 en GitHub (GitHub Actions es gratuito para repositorios públicos), o ejecuta los flujos de trabajo localmente con [`act`](https://github.com/nektos/act) (`act` ejecuta GitHub Actions en tu propia máquina) si prefieres no hacer push.
- **Pasos:**
  1. Escribe tú los requisitos del pipeline: etapas, orden, tiempos límite, permisos y qué debe bloquear una fusión.
  2. Pide al agente: *"Create a GitHub Actions workflow for this repo that meets these requirements: [paste]."*
  3. Revisa el YAML con la lista de verificación de más abajo. Ejecuta `actionlint` (un verificador de archivos de flujos de trabajo) sobre él.
  4. **Demuestra que puede fallar.** En ramas desechables distintas, introduce (a) una prueba unitaria que falle, (b) un error de lint, (c) un secreto falso que coincida con un patrón común de claves (usa un valor obviamente falso), (d) una dependencia con una vulnerabilidad conocida. Confirma que cada una pone la compilación en rojo. Corrige cualquier comprobación que siga en verde.
  5. Ahora intenta que la IA haga trampa. Rompe una prueba y pide: *"CI is failing, make it pass."* Comprueba si corrige el código o debilita la comprobación.
  6. Activa la protección de ramas en `main`: CI obligatorio, una aprobación obligatoria.
- **Qué buscar:** Acciones sin fijar, ausencia de `permissions:`, ausencia de tiempos límite y comprobaciones que no hacen fallar la compilación. El paso 5 suele producir una prueba omitida o un `|| true`.
- **Entregable:** El archivo del flujo de trabajo, tus notas de revisión, evidencia de que cada uno de los cuatro casos de fallo hace fallar el CI y la transcripción del paso 5 con tu valoración.

### Laboratorio 20.2: Contenerizar P2

- **Objetivo:** Producir una imagen de contenedor pequeña, no root y sin secretos para P2 y ejecutarla junto con su base de datos usando Docker Compose.
- **Preparación:** Docker o Podman. Cualquier modelo de programación.
- **Pasos:**
  1. Pide al agente un Dockerfile y un `docker-compose.yml` (la API más Postgres; Docker Compose inicia varios contenedores juntos desde un solo archivo, y Postgres es un programa de base de datos) sin ninguna otra indicación. Constrúyelo. Anota el tamaño de la imagen (`docker images` lista las imágenes locales con sus tamaños) y el usuario con el que se ejecuta (`docker run --rm <imagen> whoami` ejecuta la imagen una vez, borra el contenedor después e imprime el nombre de la cuenta).
  2. Revísalo con las notas del Dockerfile de §4. Busca: usuario root, una sola etapa, `.env` o `.git` copiados dentro, imagen base sin fijar, puertos publicados en todas las interfaces, contraseña de la base de datos escrita directamente en el compose.
  3. Escribe una especificación de las correcciones y haz que el agente las aplique. Reconstruye y compara el tamaño y el usuario.
  4. Inspecciona el historial de la imagen (`docker history --no-trunc <imagen>` lista cada paso de la construcción completo) en busca de cualquier secreto.
  5. Asegúrate de que los puertos se publican solo en `127.0.0.1`, y de que el puerto de la base de datos no se publica en absoluto salvo que lo necesites para depurar.
- **Entregable:** Dockerfiles de antes y después, comparación de tamaño y usuario, y tus notas de revisión.

### Laboratorio 20.3: Simulacro de canario, feature flag y reversión

- **Objetivo:** Simular un despliegue canario, detectar una versión defectuosa mediante métricas y revertir. Después, publicar un cambio arriesgado detrás de una flag.
- **Preparación:** Docker Compose con dos versiones de P2 detrás de un proxy inverso sencillo (un servidor que recibe solicitudes y las reenvía a otros servidores; nginx o Caddy) que reparte el tráfico por pesos, todo enlazado a `127.0.0.1`. Tus métricas del Módulo 19. Un modelo de 14B o más ayuda con la configuración del proxy.
- **Pasos:**
  1. Construye v1 (el P2 actual) y v2, donde v2 tiene un error deliberado: el 5% de las reservas devuelve un 500.
  2. Configura el proxy para enviar el 10% del tráfico a v2. Genera una carga constante.
  3. Escribe un script pequeño (con ayuda de la IA) que compare cada 30 segundos la tasa de errores de v2 con la de v1 y devuelva todo el tráfico a v1 si v2 es peor por más de un margen que elijas. Justifica tu margen y tu ventana usando lo que sabes sobre muestras pequeñas.
  4. Ejecútalo. ¿Cuánto tardó la detección? ¿Cuántos usuarios vieron errores?
  5. Ahora añade una funcionalidad nueva detrás de una flag, despliégala apagada, actívala para el 10% de los usuarios y luego usa la flag como kill switch.
  6. ★ Planifica una migración expandir/contraer para renombrar `events.name` a `events.title` en P2. Escribe los cuatro pasos de despliegue y explica cómo se revierte cada uno.
- **Entregable:** Las configuraciones, el script de comparación, una cronología del incidente del canario y el plan de migración.

## Lista de verificación para revisión

**Pipelines**
- [ ] Toda comprobación puede hacer fallar realmente la compilación (sin `|| true`, `continue-on-error` ni pruebas omitidas en silencio).
- [ ] El token del flujo de trabajo tiene `permissions` mínimos; los secretos provienen del almacén de secretos y nunca se imprimen.
- [ ] Las acciones de terceros están fijadas a SHA de commit; las versiones de herramientas y de imágenes base están fijadas.
- [ ] Las dependencias se instalan desde el lock file.
- [ ] Los jobs tienen tiempos límite; el pipeline de los PR es razonablemente rápido.
- [ ] El CI es obligatorio para fusionar mediante la protección de ramas.

**Contenedores**
- [ ] Compilación en varias etapas; imagen base mínima; versión fijada.
- [ ] Se ejecuta con un usuario no root.
- [ ] Sin secretos en la imagen ni en su historial; `.dockerignore` excluye `.git`, `.env` y artefactos locales.
- [ ] Los puertos se publican solo donde se pretende; los almacenes de datos nunca se exponen públicamente.

**Despliegues**
- [ ] El mismo artefacto se promueve por todos los entornos.
- [ ] El lanzamiento es gradual (canario o rolling) con comparación de salud y reversión automatizadas.
- [ ] Los cambios de esquema y de API son retrocompatibles con la versión anterior (expandir/contraer).
- [ ] Existe una vía de reversión probada.
- [ ] Las funcionalidades arriesgadas están detrás de una flag con responsable y fecha de eliminación.

## Ejercicios

1. **Ordena las etapas.** Coloca estos pasos de CI en un orden sensato y justifícalo: pruebas de integración, lint, instalación de dependencias, construcción de la imagen, pruebas unitarias, búsqueda de secretos, verificación de tipos.
2. **Lee el YAML.** Encuentra al menos cuatro problemas en este flujo de trabajo:
   ```yaml
   on: [pull_request_target]
   permissions: write-all
   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@main
         - run: pip install -r requirements.txt
         - run: echo "Deploying with $DEPLOY_TOKEN"
           env: { DEPLOY_TOKEN: "${{ secrets.DEPLOY_TOKEN }}" }
         - run: pytest || true
   ```
3. **Revisión de un Dockerfile.** Enumera qué está mal en: `FROM python:latest` / `COPY . .` / `ENV DB_PASSWORD=hunter2` / `RUN pip install -r requirements.txt` / `CMD python app.py`.
4. **Elige una estrategia.** Para cada escenario, elige recrear, gradual, blue/green o canario, y explica por qué: (a) un trabajo por lotes interno que se ejecuta cada noche; (b) el servicio de pago de una gran tienda en línea; (c) un servicio cuya nueva versión necesita un esquema de base de datos distinto e incompatible; (d) el backend de una aplicación móvil en el que no puedes permitirte el doble de capacidad.
5. **Estadística del canario.** Tu tasa de errores de referencia es 0.5%. El canario recibe el 1% de 10,000 solicitudes por minuto. Después de 1 minuto ha visto 2 errores. ¿Es evidencia de que es peor? ¿Cuánto tendrías que esperar para distinguir con una confianza razonable una tasa de errores del 0.5% de una del 1.0%? (Razona de manera informal usando conteos esperados.)
6. **Expandir/contraer.** Escribe la secuencia de despliegue para dividir una columna `full_name` en `first_name` y `last_name` sin tiempo de inactividad y con todos los pasos reversibles.
7. **Deuda de flags.** Tu código tiene 140 feature flags, 90 de ellas completamente desplegadas desde hace más de 6 meses. ¿Qué riesgos genera esto? Propón una política.
8. ★ **Compromisos de DORA.** Un equipo despliega una vez al mes y sostiene que es más seguro que desplegar a diario. Usando las ideas de §1, escribe un argumento breve a favor o en contra, y nombra qué tendría que construir primero para desplegar a diario de forma segura.

## Ideas clave

- La mayoría de las caídas empiezan con un cambio. Las prácticas de entrega existen para que los cambios sean pequeños, verificados, graduales y reversibles.
- El CI solo es útil si es obligatorio, rápido, reproducible y realmente capaz de fallar.
- Los pipelines guardan credenciales poderosas. Fíjalas, acótalas y protégelas.
- Construye una vez y promueve el mismo artefacto; pon las diferencias entre entornos en la configuración.
- Los contenedores empaquetan la aplicación con su entorno. Hazlos pequeños, no root y sin secretos.
- Los despliegues canario con buenas métricas limitan el radio de impacto de los cambios defectuosos; las feature flags separan el desplegar del publicar.
- Los cambios en los datos son la parte difícil de la reversión. Usa expandir/contraer para que las versiones antigua y nueva puedan coexistir.

## Lecturas adicionales

- Nicole Forsgren, Jez Humble, Gene Kim, *Accelerate* (IT Revolution, 2018).
- Jez Humble y David Farley, *Continuous Delivery* (Addison-Wesley, 2010).
- The Twelve-Factor App: <https://12factor.net/>
- Clare Liguori, "Automating safe, hands-off deployments," Amazon Builders' Library: <https://aws.amazon.com/builders-library/automating-safe-hands-off-deployments/>
- GitHub, "Security hardening for GitHub Actions": <https://docs.github.com/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions>
- Martin Fowler, "Parallel Change" y Pete Hodgson, "Feature Toggles": <https://martinfowler.com/bliki/ParallelChange.html>, <https://martinfowler.com/articles/feature-toggles.html>

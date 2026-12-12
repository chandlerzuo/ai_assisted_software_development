# Módulo 10: Sistemas operativos

> **Diapositivas:** [presentación de la clase](../../slides/10-operating-systems/index.html), con visualizaciones animadas y demostraciones
> **Sustituye / condensa:** Sistemas operativos (el curso habitual de tercer año). Conservamos los conceptos que una persona ingeniera necesita para ejecutar y depurar software: procesos, señales, planificación, memoria virtual, archivos, permisos y límites de recursos. Dejamos fuera la implementación de subsistemas del kernel.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 04 Herramientas del oficio, 09 Cómo ejecutan las computadoras los programas

## Por qué importa

Tu servicio (un programa que se ejecuta de forma continua para atender solicitudes) se cae todas las noches a las 3 a. m. sin ninguna traza de pila (la lista de llamadas a funciones que normalmente se imprime cuando un programa falla). Los registros (logs) no muestran nada, pero `dmesg` (un comando que imprime el registro de mensajes propio del kernel) indica que el eliminador por falta de memoria (OOM killer) del kernel lo terminó. El **kernel** (núcleo) es la parte central del sistema operativo, la que controla el hardware. Otro servicio empieza a fallar con `OSError: [Errno 24] Too many open files` tras unas horas bajo carga. Un despliegue (instalar una nueva versión del software) se queda colgado 30 segundos y luego descarta las solicitudes en curso (las que aún se están atendiendo), porque el proceso ignora `SIGTERM` (un mensaje educado del sistema operativo que pide «por favor, detente») y recibe `SIGKILL` (terminación forzosa, sin oportunidad de limpiar). Un archivo de configuración queda escrito a medias después de un corte de luz. Un contenedor (un programa empaquetado con su propio entorno aislado; sección 8) funciona en local pero falla en producción (el sistema en vivo que usan las personas reales) con `Permission denied`.

Todos estos son problemas del **sistema operativo** (SO: el software, como Linux, macOS o Windows, que administra la computadora y ejecuta tus programas), y todos son comunes en el código generado por IA. Los modelos escriben el camino feliz: abrir el archivo, hacer el trabajo, salir. Rara vez cierran los recursos de forma fiable, manejan las señales de apagado, escriben archivos de forma atómica (todo o nada, se define en la sección 6) o respetan los límites de recursos. Si no entiendes lo que hace el SO por debajo, no puedes especificar estos comportamientos, revisarlos ni depurarlos.

No necesitas escribir un sistema operativo. Necesitas un modelo mental correcto del contrato entre tu programa y el SO.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Explicar** el papel del kernel, la frontera entre modo usuario y modo kernel, y las llamadas al sistema.
- **Describir** el ciclo de vida de un proceso: creación, entorno, flujos estándar, códigos de salida, relación padre/hijo y procesos zombi.
- **Explicar** las señales e implementar o revisar un apagado ordenado ante `SIGTERM`.
- **Distinguir** el trabajo limitado por CPU del limitado por E/S e interpretar la carga promedio (load average) y el uso de CPU.
- **Explicar** la memoria virtual, el tamaño residente frente al virtual, el intercambio (swap) y el OOM killer.
- **Explicar** los descriptores de archivo, el almacenamiento en búfer, `fsync` y las escrituras atómicas mediante renombrado.
- **Leer y establecer** permisos de Unix, y aplicar el mínimo privilegio.
- **Usar** `ps`, `top`, `lsof`, `strace`/`dtruss`, `df`, `free` y `ulimit` (herramientas de diagnóstico de línea de comandos; cada una se presenta donde aparece por primera vez más abajo y se resume en la sección 9) para diagnosticar problemas reales.
- **Describir** cómo los contenedores usan namespaces y cgroups.

## Conceptos clave

### 1. Qué hace un sistema operativo

El **kernel** del SO es el programa que es dueño del hardware (la CPU física, la memoria, el disco y la tarjeta de red). Su trabajo es:

1. **Multiplexar** (repartir por turnos) la CPU, la memoria, el disco y la red entre muchos programas.
2. **Aislar** los programas entre sí, de modo que un programa con errores no pueda sobrescribir la memoria de otro.
3. **Abstraer** el hardware en interfaces sencillas: archivos, sockets (puntos finales para la comunicación por red) y procesos (programas en ejecución; sección 2).

Tus programas se ejecutan en el **espacio de usuario**, un modo restringido en el que no pueden tocar directamente el hardware ni la memoria de otros programas. Para hacer cualquier cosa que toque el hardware (leer un archivo, enviar un paquete, reservar memoria, iniciar un proceso), le piden al kernel mediante una **llamada al sistema** (syscall): `open`, `read`, `write`, `close`, `fork` (clonar este proceso), `execve` (ejecutar otro programa), `mmap` (mapear un archivo o una región de memoria en el espacio de direcciones del programa), `socket`, `connect`, etcétera. El `open()` de Python termina llamando a la syscall `open`. Las syscalls son mucho más costosas que las llamadas ordinarias a funciones (pasar al modo kernel cuesta cientos de nanosegundos o más), y esa es una de las razones por las que existe el almacenamiento en búfer (juntar muchas escrituras pequeñas en una grande).

Puedes observar las syscalls de un programa con `strace` (Linux) o `dtruss` (macOS, requiere desactivar algunas protecciones). Es la herramienta definitiva para responder «¿qué está haciendo realmente este programa?». El comando de abajo se escribe en una **terminal** (una ventana de texto para darle comandos a la computadora; Módulo 04). Ejecuta `python app.py` bajo strace; `-f` sigue también a los procesos hijos y `-e trace=file,network` limita la salida a las llamadas de archivos y de red:

```bash
strace -f -e trace=file,network python app.py   # show file and network syscalls
```

### 2. Procesos

Un **proceso** es un programa en ejecución: su código, su memoria (espacio de direcciones, el rango de direcciones de memoria que puede usar), sus archivos abiertos, su entorno y al menos un **hilo** de ejecución (una línea independiente de pasos que se van ejecutando; Módulo 11). Un programa es el archivo de instrucciones que está en el disco; un proceso es una copia en ejecución de ese programa. Cada proceso tiene un **PID** (ID de proceso, un número que el SO usa para identificarlo).

Cosas que tiene todo proceso:

| Propiedad | Qué es | Por qué te importa |
|---|---|---|
| **Argumentos** | `sys.argv` | Cómo se le indica a un programa qué hacer (las palabras adicionales que se escriben tras su nombre en la línea de comandos) |
| **Variables de entorno** | `os.environ` | Ajustes con nombre (como `HOME=/Users/ann`) que un proceso hereda de su padre. La configuración y los secretos suelen pasarse así (Módulo 18 explica por qué hay que tener cuidado con los secretos en el entorno) |
| **Directorio de trabajo** | `os.getcwd()` | La carpeta en la que el proceso «está». Las rutas relativas (las que no parten de la raíz del sistema de archivos `/`, como `data/x.txt`) se resuelven a partir de ella; es una causa frecuente de «en mi máquina funciona» |
| **stdin, stdout, stderr** | descriptores de archivo 0, 1, 2 (sección 6) | Los tres flujos estándar: entrada, salida normal y salida de errores. Los registros van a stderr; los datos, a stdout; las tuberías (pipes) los conectan |
| **Código de salida** | 0 = éxito, distinto de cero = fallo | Dependen de él los scripts, la CI (sistemas automatizados de compilación y pruebas; Módulo 20) y los orquestadores (sistemas que inician, detienen y reinician programas por ti, como Kubernetes). Un programa que imprime un error pero sale con 0 le miente a la automatización. |
| **Proceso padre** | el PID del que lo inició | Los padres deben «recoger» a sus hijos (`wait`), o estos quedan como **zombis** (procesos terminados cuyo estado de salida nadie ha recogido todavía) |
| **Usuario y grupo** | identidad para las comprobaciones de permisos | Mínimo privilegio (sección 7) |

**Creación de procesos.** En Unix (la familia de sistemas que incluye Linux y macOS), un proceso llama a `fork()` para clonarse y luego el hijo (la copia nueva) llama a `exec()` para reemplazarse por un programa nuevo. Python encapsula esto en `subprocess.run([...])`, que inicia otro programa y espera a que termine. En el ejemplo, `capture_output=True` guarda lo que el programa imprime, `text=True` lo devuelve como texto y `check=True` lanza un error si el programa falla.

```python
import subprocess
result = subprocess.run(["git", "status", "--short"], capture_output=True, text=True, check=True)
```

Puntos de revisión para las llamadas a subprocess:

- Pasa una **lista de argumentos**, no una cadena para el shell. `shell=True` (entregar la cadena completa a un shell, que reinterpreta los caracteres especiales) con entrada del usuario es una vulnerabilidad de inyección de comandos (el texto de un atacante se ejecuta como comandos; Módulo 18).
- Usa `check=True` o inspecciona `returncode`. Los fallos ignorados en silencio son un error clásico del código generado por IA.
- Define un `timeout=`. Los procesos hijos pueden quedarse colgados para siempre.

Las **tuberías** (pipes) conectan la stdout de un proceso con la stdin de otro: `cat access.log | grep 500 | wc -l`. Léelo de izquierda a derecha: `cat` imprime un archivo, `grep 500` conserva solo las líneas que contienen «500», `wc -l` cuenta líneas y `|` pasa cada salida al siguiente comando. Cada comando es un proceso distinto, y se ejecutan de forma concurrente.

### 3. Señales y apagado ordenado

Una **señal** es un mensaje corto que el SO (u otro proceso) envía a un proceso en cualquier momento («asíncrona»: no espera a que el programa la pida). Un proceso puede **capturar** una señal, es decir, ejecutar su propia función manejadora en lugar de la acción predeterminada. Las más importantes:

| Señal | Acción predeterminada | Emisor habitual | ¿Se puede capturar? |
|---|---|---|---|
| `SIGINT` (2) | terminar | Ctrl-C en una terminal | sí (Python lanza `KeyboardInterrupt`) |
| `SIGTERM` (15) | terminar | `kill PID`, Docker/Kubernetes/systemd al detener un servicio | sí |
| `SIGKILL` (9) | terminar de inmediato | `kill -9`, el OOM killer, los orquestadores tras un periodo de gracia | **no** |
| `SIGHUP` (1) | terminar | se cierra la terminal; a menudo se reutiliza como «recargar la configuración» | sí |
| `SIGSEGV` (11) | terminar + volcado de memoria (core dump, una instantánea guardada de la memoria del proceso) | el kernel, ante un acceso inválido a memoria («segmentation fault») | rara vez es útil capturarla |
| `SIGCHLD` | ignorar | terminó un proceso hijo | sí |

El **apagado ordenado** (graceful shutdown: detenerse de forma limpia en lugar de abrupta) es un contrato con tu orquestador. En un despliegue, Kubernetes (un orquestador muy usado que ejecuta contenedores en muchas máquinas) envía `SIGTERM`, espera un periodo de gracia (30 s por defecto) y luego envía `SIGKILL`. Un servicio bien comportado, ante `SIGTERM`:

1. Deja de aceptar trabajo nuevo (cierra su socket de escucha, el punto de red donde espera nuevas conexiones, o deja de tomar elementos de la cola, una fila de espera de tareas).
2. Termina el trabajo en curso o lo devuelve de forma segura.
3. Vacía (escribe a su destino) los registros y los búferes, y cierra las conexiones a la base de datos.
4. Sale con código 0 antes de que venza el periodo de gracia.

Si ignora `SIGTERM`, cada despliegue descarta solicitudes en curso o deja tareas procesadas a medias. Consulta [`lab/worker.py`](lab/worker.py) para ver un ejemplo mínimo.

Códigos de salida por señales: un proceso terminado por la señal N suele informar el estado de salida 128 + N en los shells (un **shell** es el programa que lee los comandos que escribes). Así, **137 = terminado por SIGKILL** (a menudo, el OOM killer) y 143 = SIGTERM. Ver «exit code 137» en el registro de un contenedor debería hacerte sospechar de inmediato de la memoria.

### 4. Planificación, CPU y carga

Una máquina tiene unos pocos **núcleos** de CPU (unidades de procesamiento independientes dentro del chip de la CPU), pero ejecuta cientos de procesos e hilos. El **planificador** (scheduler) le da a cada hilo listo para ejecutarse una breve porción de tiempo y luego cambia a otro (un **cambio de contexto**: guardar el estado de un hilo y cargar el de otro, lo que cuesta microsegundos). Los hilos que esperan una operación de E/S (disco, red, un candado) están **bloqueados** y no usan CPU.

- El trabajo **limitado por CPU** (compresión, procesamiento de imágenes, bucles intensivos) está limitado por el número de núcleos. Usar más hilos que núcleos no ayuda.
- El trabajo **limitado por E/S** (solicitudes web, consultas a bases de datos) pasa la mayor parte del tiempo esperando. Está bien tener muchas tareas concurrentes por núcleo, que es el caso de la E/S asíncrona y de los grupos de hilos (conjuntos reutilizables de hilos de trabajo); Módulo 11.

Cómo leer `top`/`htop` (programas de terminal que muestran una tabla en vivo de los procesos en ejecución y su uso de recursos):

- **%CPU** por proceso: 100 % significa un núcleo completo. Un proceso puede mostrar 400 % en cuatro núcleos.
- **Carga promedio** (1, 5, 15 minutos): el número promedio de hilos que se están ejecutando o esperando para ejecutarse (en Linux, incluye también los que están en espera ininterrumpible de disco). En una máquina de 4 núcleos, una carga ≈ 4 significa que está totalmente ocupada, y una carga de 12 significa que el trabajo se está acumulando en cola.
- **%wa (espera de E/S):** CPU inactiva mientras espera al disco. Los valores altos indican que el disco es el cuello de botella.
- **%st (steal, tiempo robado):** en una VM (máquina virtual, una computadora simulada que corre dentro de una real), el tiempo que el hipervisor (el software que ejecuta las VM) dedicó a otros inquilinos (otros clientes que comparten el mismo hardware).

### 5. Memoria virtual

Cada proceso ve su propio **espacio de direcciones virtual** privado, como si tuviera toda la memoria para él solo. El kernel y la unidad de administración de memoria de la CPU (hardware que traduce direcciones) asignan **páginas** virtuales (bloques de memoria de tamaño fijo, normalmente de 4 KB) a marcos de RAM física (los espacios reales). Un **fallo de página** ocurre cuando un programa toca una página que no está en la RAM en ese momento y el kernel debe cargarla. Ventajas: aislamiento entre procesos, bibliotecas compartidas (archivos de código reutilizable) que se cargan una sola vez y se mapean en muchos procesos, y archivos mapeados en memoria (el contenido de un archivo hecho para parecer memoria ordinaria).

Distinciones clave al leer `ps`/`top`:

- **VSZ / VIRT (tamaño virtual):** espacio de direcciones reservado. A menudo es enorme y casi no significa nada (las abreviaturas son los nombres de las columnas de `ps` y `top`).
- **RSS / RES (tamaño del conjunto residente):** la RAM física que realmente se está usando. Este es el número que hay que vigilar.
- **Swap (intercambio):** cuando se acaba la RAM, el kernel puede mover a disco las páginas poco usadas. Acceder a páginas intercambiadas es ~1,000 veces más lento que la RAM, así que un servidor que hace swap se vuelve inutilizablemente lento (**thrashing**: pasa el tiempo moviendo páginas de un lado a otro en lugar de trabajar).
- **El OOM killer (Linux):** cuando la memoria se agota, el kernel elige un proceso y lo mata con `SIGKILL`. Sin excepción, sin traza de pila, sin ninguna línea de registro de tu programa. Revisa `dmesg` o `journalctl -k` (ambos imprimen el registro del kernel) en busca de «Out of memory: Killed process». En los contenedores, superar el **límite de memoria del cgroup** (un tope que el kernel impone a un grupo de procesos; sección 8) provoca esto aunque el host tenga RAM libre.

Las fugas de memoria (Módulo 09) terminan aquí: el RSS crece hasta que actúa el OOM killer.

### 6. Archivos y descriptores de archivo

En Unix, «todo es un archivo»: los archivos regulares, los directorios, las tuberías, los sockets y los dispositivos se acceden mediante **descriptores de archivo** (fds), números enteros pequeños que nombran cada uno un archivo abierto en la tabla de archivos abiertos del proceso (una lista por proceso que mantiene el kernel). Las tuberías y los dispositivos (hardware como un teclado o un disco, presentado como archivos) funcionan de la misma manera.

**Los descriptores de archivo son un recurso limitado.** Cada proceso tiene un límite (`ulimit -n`: un comando del shell que muestra o establece límites por proceso; el número suele ser 1,024 por defecto, así que revisa el tuyo). Cada archivo, socket y tubería abiertos consume uno. El código que abre archivos o conexiones sin cerrarlos **pierde fds** (fuga) y termina fallando con `EMFILE: Too many open files` (un código de error; Python lo muestra como `OSError: [Errno 24]`). En Python, usa siempre `with` (un administrador de contexto: cierra el archivo automáticamente cuando termina el bloque con sangría):

```python
with open(path, encoding="utf-8") as f:   # closed even if an exception occurs
    data = f.read()
```

`lsof -p PID` («list open files», lista de archivos abiertos del proceso con ese PID) enumera los fds abiertos de un proceso. Una cantidad que crece de forma constante bajo carga indica una fuga.

**Búfer y durabilidad.** `write()` normalmente copia los datos a un búfer dentro de tu proceso. `flush()` se los entrega al kernel, que los conserva en la **caché de páginas** (page cache: una copia en RAM de datos del disco usados recientemente). Solo `os.fsync(fd)` le pide al kernel que los ponga en el disco físico. Si la máquina pierde energía antes de eso, los datos «escritos» pueden desaparecer. Las bases de datos llaman a `fsync` con cuidado. Normalmente tu código no debería reinventar el almacenamiento durable (usa una base de datos), pero conviene que conozcas la garantía.

**Escrituras atómicas.** Escribir un archivo de configuración o de estado directamente sobre el original corre el riesgo de dejarlo a medias si el proceso se cae a mitad de la escritura. El patrón estándar:

```python
import os, tempfile

def atomic_write(path, data: str):
    dir_ = os.path.dirname(os.path.abspath(path))
    with tempfile.NamedTemporaryFile("w", dir=dir_, delete=False, encoding="utf-8") as tmp:
        tmp.write(data)
        tmp.flush()
        os.fsync(tmp.fileno())
    os.replace(tmp.name, path)   # atomic rename on POSIX (the Unix standard) within one file system
```

«Atómico» significa todo o nada: nadie puede observar un resultado a medio terminar. Quien lee ve el archivo viejo o el nuevo, nunca una mezcla.

**Otros datos del sistema de archivos que te pueden morder:**

- **Disco lleno** (`ENOSPC`): los registros que nunca se rotan (se archivan y recortan según un calendario) acaban llenando el disco y tumban el servicio. `df -h` muestra el espacio libre de cada disco (`-h` = tamaños legibles para humanos); `du -sh *` muestra cuánto espacio ocupa cada elemento de la carpeta actual (`*` significa «todo lo que hay aquí»).
- Un archivo borrado sigue ocupando espacio en disco mientras algún proceso lo mantenga abierto, así que `df` sigue mostrando ese espacio como usado (`lsof | grep deleted`).
- Rutas: la sensibilidad a mayúsculas y minúsculas varía (macOS no distingue por defecto; Linux sí), los separadores cambian en Windows y las rutas relativas dependen del directorio de trabajo. Usa `pathlib` (el módulo de Python para construir rutas de forma portable).
- Las rutas no confiables permiten el **path traversal** (recorrido de rutas: usar `..`, «subir una carpeta», para salirse de la carpeta prevista y leer otros archivos, como `../../etc/passwd`; Módulo 18).

### 7. Usuarios, permisos y mínimo privilegio

Cada proceso se ejecuta como un **usuario** (con un UID, un ID numérico de usuario) y pertenece a **grupos** (conjuntos con nombre de usuarios). Cada archivo tiene un propietario, un grupo y bits de permisos:

```
-rwxr-x---  1 alice  devs  4096  app.sh
 │└┬┘└┬┘└┬┘
 │ │  │  └── others: no access
 │ │  └───── group (devs): read, execute
 │ └──────── owner (alice): read, write, execute
 └────────── file type (- file, d directory, l symlink)
```

En octal, r = 4, w = 2 y x = 1, así que `rwxr-x---` = 750. `chmod 600 secrets.env` (**ch**ange **mod**e: establece los permisos de un archivo) hace que un archivo solo pueda leerlo y escribirlo su propietario. En los directorios, `x` significa «se puede entrar / recorrer».

**root** (UID 0, la cuenta de administrador todopoderosa) se salta las comprobaciones de permisos. Principios:

- **Nunca ejecutes servicios como root.** Si un proceso root se ve comprometido, el atacante se adueña de la máquina. Los contenedores también deben ejecutarse como un usuario sin privilegios de root.
- **Mínimo privilegio:** concede solo los permisos necesarios. Las claves privadas y los archivos de secretos deben ser `600`, con el usuario del servicio como propietario.
- `chmod 777` «para que funcione» es una señal de alarma en cualquier revisión, humana o de IA.
- Los puertos por debajo de 1024 tradicionalmente requieren root. Un **puerto** es una entrada de red numerada de una máquina. Ejecuta en un puerto alto y coloca delante un proxy o balanceador de carga (un programa que recibe el tráfico y lo reenvía a tu aplicación o lo reparte entre varias copias).

### 8. Límites de recursos, cgroups y contenedores

El SO te permite limitar lo que un proceso puede consumir:

- `ulimit` (límites por proceso): archivos abiertos (`-n`), procesos (`-u`), tamaño del volcado de memoria, tamaño de la pila (la memoria reservada para las llamadas a funciones; Módulo 09).
- **cgroups** (grupos de control de Linux): limitan la CPU, la memoria y la E/S de un grupo de procesos.
- **namespaces** (espacios de nombres de Linux): dan a un grupo de procesos su propia vista de los PID, las interfaces de red, los puntos de montaje y los nombres de host.

Un **contenedor** (Docker, Podman, pods de Kubernetes; la Herramienta T6 los cubre en profundidad) son simplemente procesos ordinarios que se ejecutan con namespaces para el aislamiento y cgroups para los límites, compartiendo el kernel del host. No es una máquina virtual (no hay una computadora simulada aparte ni un segundo kernel). Consecuencias:

- Dentro de un contenedor, el proceso principal suele ser el PID 1, que tiene un comportamiento especial con las señales: por defecto, las señales que no maneja explícitamente se ignoran. Si tu aplicación no instala un manejador de `SIGTERM` (una función que registras para que se ejecute cuando llegue la señal), usa un init (un proceso diminuto que se ejecuta como PID 1, reenvía las señales y limpia los zombis) como `tini` (`docker run --init`).
- El límite de memoria de un contenedor lo impone el cgroup. Superarlo significa SIGKILL (salida 137).
- Los entornos de ejecución de los lenguajes pueden detectar la cantidad de núcleos y de memoria del host en lugar de los límites del contenedor. Las JVM modernas (el entorno de ejecución de Java) y Go leen los límites de los cgroups; el código más antiguo o ingenuo podría iniciar 64 hilos de trabajo en un contenedor de 2 CPU.

Los módulos 20 y P2/P3 usan contenedores intensivamente.

### 9. Una caja de herramientas de depuración

| Pregunta | Linux | macOS |
|---|---|---|
| ¿Qué se está ejecutando? | `ps aux` (lista todos los procesos), `pgrep -fl name` (busca PID por nombre) | igual |
| ¿Qué usa CPU/memoria? | `top`, `htop` | `top`, Monitor de Actividad |
| ¿Cuánta memoria hay libre? | `free -h` (resumen de memoria) | `vm_stat`, Monitor de Actividad |
| ¿Por qué murió mi proceso? | `dmesg`, `journalctl -k`, código de salida | Informes de fallos de Console.app |
| ¿Qué archivos/sockets hay abiertos? | `lsof -p PID`, `ls /proc/PID/fd` | `lsof -p PID` |
| ¿Qué syscalls está haciendo? | `strace -f -p PID` | `dtruss` (restringido) |
| ¿Está lleno el disco? | `df -h`, `du -sh *` | igual |
| ¿Cuáles son mis límites? | `ulimit -a`, `cat /proc/PID/limits` | `ulimit -a` |
| ¿Quién es el propietario de este archivo? | `ls -l` (listado largo, con permisos), `stat` (detalles del archivo) | igual |

Un buen primer paso ante un fallo desconocido: revisa el **código de salida**, luego el **registro del kernel**, luego el **uso de recursos** (memoria, fds, disco) y por último las **syscalls**.

## Lo que omitimos (y por qué)

- **Implementar planificadores, asignadores de memoria, tablas de páginas o sistemas de archivos.** Los proyectos clásicos de SO (escribir un shell, un planificador) forjan el carácter, pero no hacen falta para ejecutar y depurar servicios.
- **Algoritmos de planificación detallados** (MLFQ y CFS, nombres de diseños reales de planificadores). Lo que importa en la práctica es saber distinguir lo limitado por CPU de lo limitado por E/S y leer la carga.
- **Controladores de dispositivos e interrupciones.** Es territorio de la ingeniería de hardware.
- **Los entresijos de Windows.** Usamos sistemas tipo Unix (servidores Linux, macOS, WSL), que dominan el software del lado del servidor.
- **Primitivas de sincronización del kernel.** La concurrencia a nivel de aplicación está en el Módulo 11.

## Cómo se equivoca la IA en esto

| Fallo | Ejemplo | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Fugas de recursos** | `f = open(...)` sin `with`; clientes HTTP o conexiones a la base de datos creados en cada solicitud y nunca cerrados | Exigir administradores de contexto; revisar `lsof` bajo carga |
| **Sin apagado ordenado** | Bucles de trabajadores que ignoran `SIGTERM`; `except BaseException: pass` que se traga `KeyboardInterrupt` | Prueba: enviar `SIGTERM` a mitad del trabajo y comprobar el comportamiento y el código de salida |
| **Ignorar los códigos de salida** | `subprocess.run(cmd)` sin `check`; scripts que salen con 0 ante un fallo | Exigir `check=True` y una salida distinta de cero ante un error |
| **`shell=True` con entrada interpolada** | `subprocess.run(f"convert {filename}", shell=True)` | Solo listas de argumentos |
| **Escrituras no atómicas** | Sobrescribir archivos de estado directamente | Exigir escribir en un temporal y luego renombrar |
| **Crecimiento ilimitado de registros/disco** | Registrar en un archivo sin rotación | Registrar en stdout y dejar que la plataforma se encargue, o configurar la rotación |
| **Ejecutar como root / chmod 777** | Dockerfiles sin `USER`; «arreglar» errores de permisos con 777 | Rechazarlo en la revisión; exigir un usuario sin privilegios de root |
| **Suponer rutas relativas** | `open("config.yaml")` funciona solo desde un directorio | Resolver las rutas respecto al archivo del módulo o a la configuración |
| **Ignorar los límites del contenedor** | Grupos de hilos dimensionados con `os.cpu_count()` en un contenedor de 2 CPU | Leer el límite de la configuración; probar en un contenedor con límites |
| **Diagnóstico equivocado** | Sugerir arreglos de código para una terminación por OOM que no pueden ver | Revisar `dmesg` y el código de salida antes de aceptar un diagnóstico |

## Laboratorios (LLM de código abierto)

Se recomienda Linux (o WSL, el Subsistema de Windows para Linux, que ejecuta Linux dentro de Windows). La mayoría de los pasos también funcionan en macOS; las diferencias se indican.

### Laboratorio 10.1: Procesos, códigos de salida y señales

- **Objetivo:** Hacer concreto el apagado ordenado y probarlo.
- **Preparación:** Código de partida [`lab/worker.py`](lab/worker.py). Cualquier modelo.
- **Pasos:**
  1. Lee `worker.py` y predice qué ocurre con Ctrl-C, con `kill PID` (SIGTERM) y con `kill -9 PID`. Luego ejecútalo en una terminal y prueba cada caso desde otra terminal (`pgrep -f worker.py` para encontrar el PID; `kill PID` envía SIGTERM y `kill -9 PID` envía SIGKILL). Anota el código de salida cada vez (`echo $?` imprime el código de salida del último comando).
  2. Pídele al modelo: `"Write a Python worker that processes jobs from a list forever, one per second."` No menciones las señales. Ejecútalo y envíale `SIGTERM` a mitad de una tarea. ¿Qué pasa con la tarea en curso?
  3. Vuelve a pedírselo con una especificación precisa: ante SIGTERM, terminar la tarea actual, no procesar tareas nuevas, registrar «shutting down» y salir con 0 en menos de 10 segundos. Pruébalo de la misma manera.
  4. Ejecuta el trabajador mejorado en Docker (una herramienta para ejecutar contenedores; `docker run --rm -v "$PWD":/app python:3.12-slim python /app/worker.py` inicia un contenedor a partir de una imagen de Python, monta la carpeta actual como `/app` y elimina el contenedor al terminar) y deténlo con `docker stop`. ¿Se apaga de forma ordenada? Inténtalo de nuevo con `--init` y sin tu manejador, y explica el comportamiento del PID 1.
- **Entregable:** Tabla de señal → comportamiento observado → código de salida, más el código del trabajador antes y después.

### Laboratorio 10.2: Fugas y límites

- **Objetivo:** Alcanzar un límite de recursos a propósito y diagnosticarlo con herramientas del SO.
- **Preparación:** Código de partida [`lab/fd_leak.py`](lab/fd_leak.py).
- **Pasos:**
  1. En una terminal, ejecuta `ulimit -n 256` y luego `python fd_leak.py`. Mientras corre (hace una pausa cada 50 archivos), inspecciónalo con `lsof -p PID | wc -l` (cuenta las líneas de archivos abiertos).
  2. Anota el error exacto cuando falle. Pega solo el mensaje de error en el modelo y pregúntale qué ocurre. Luego pega también el código. Compara los diagnósticos.
  3. Arregla la fuga con `with` y confirma que el número de fds se mantiene estable.
  4. (Linux, opcional) Ejecuta un programa que acapare memoria en un contenedor con límite, `docker run --rm -m 100m python:3.12-slim python -c "x = bytearray(500 * 1024 * 1024)"` (`-m 100m` limita la memoria a 100 MB; el fragmento de Python intenta reservar 500 MB), y comprueba el código de salida. Explica el 137.
- **Entregable:** Notas de diagnóstico, conteos de `lsof` antes y después, y los códigos de salida observados.

### Laboratorio 10.3: Archivos, permisos y atomicidad

- **Objetivo:** Revisar el manejo de archivos generado por IA en cuanto a durabilidad y seguridad.
- **Pasos:**
  1. Pídele al modelo: `"Write a Python function save_settings(path, settings_dict) that saves settings as JSON, and a function that loads them."`
  2. Revísalo con la lista de verificación de abajo: codificación, atomicidad, permisos y manejo de errores para archivos ausentes o corruptos.
  3. Simula una caída: agrega `os._exit(1)` a la mitad de la escritura (después de escribir la mitad del JSON). ¿Sobrevive el archivo de configuración? Ahora aplica el patrón de escritura atómica y repite.
  4. La configuración incluye un token de API. ¿Qué permisos debería tener el archivo? Usa `os.open` con el modo `0o600` (bits de permisos en octal: lectura y escritura solo para el propietario) o `os.chmod`, y verifica con `ls -l`.
- **Entregable:** Comentarios de revisión sobre el código de la IA, resultados de la prueba de caída y la versión final.

## Lista de verificación para revisión

- [ ] ¿Todo archivo, socket y conexión que se abre se cierra en todos los caminos (`with`, `finally`)?
- [ ] ¿Los procesos de larga duración manejan `SIGTERM`: dejan de aceptar trabajo, terminan o devuelven lo que tienen en curso y salen con 0 dentro del periodo de gracia?
- [ ] ¿Los códigos de salida son correctos: distinto de cero ante un fallo?
- [ ] ¿Los subprocesos usan listas de argumentos, comprueban los códigos de retorno y tienen tiempos de espera?
- [ ] ¿Los archivos de estado se escriben de forma atómica (temporal + `os.replace`)? ¿Se han considerado las necesidades de durabilidad?
- [ ] ¿Los registros van a stdout/stderr o tienen rotación? ¿El uso de disco está acotado?
- [ ] ¿Las rutas son absolutas o se resuelven de forma deliberada; las rutas no confiables se validan?
- [ ] ¿Se ejecuta como usuario sin privilegios de root; los archivos de secretos son `600`; no hay `777`?
- [ ] ¿La configuración de concurrencia (hilos, trabajadores) viene de la configuración y no de `cpu_count()` del host?
- [ ] ¿La memoria está acotada dentro del límite del contenedor?

## Ejercicios

1. ¿Cuál es la diferencia entre un programa y un proceso? ¿Puede un mismo programa tener varios procesos en ejecución a la vez?
2. Un script de shell ejecuta `python migrate.py && python app.py`. `migrate.py` imprime «ERROR: migration failed» pero sale con código 0. ¿Qué pasa? ¿Cómo debería comportarse?
3. Un contenedor se reinicia una y otra vez con código de salida 137 y sin ningún error en los registros de la aplicación. ¿Cuáles son las dos causas más probables y qué revisarías primero?
4. Descifra estos permisos y di si cada uno es razonable: (a) `-rw-r--r--` en `index.html`; (b) `-rwxrwxrwx` en `deploy.sh`; (c) `-rw-r--r--` en `id_rsa`; (d) `drwx------` en el directorio personal de un usuario.
5. Un servidor de 4 núcleos muestra una carga promedio de 3.8, 4.1, 9.7 (1, 5, 15 minutos). ¿Qué pasó recientemente? ¿Está sobrecargado el servidor ahora?
6. Explica por qué un servicio podría mostrar 8 GB de VIRT pero solo 300 MB de RES. ¿Qué número predice una terminación por OOM?
7. **Encuentra los errores:**
   ```python
   def export_report(rows, filename):
       f = open("/tmp/" + filename, "w")
       for r in rows:
           f.write(",".join(r) + "\n")
       subprocess.run(f"gzip /tmp/{filename}", shell=True)
   ```
   Enumera al menos cuatro problemas (recursos, seguridad, corrección, durabilidad).
8. Escribe el plan de pruebas (pasos y observaciones esperadas) para verificar el apagado ordenado de un trabajador en Kubernetes con un periodo de gracia de 30 segundos.
9. ★ Explica por qué `df` informa de un disco lleno incluso después de borrar un archivo de registro de 20 GB, y cómo solucionarlo sin reiniciar.
10. ★ Una aplicación de Python en un contenedor con límite de 2 CPU lanza `os.cpu_count()` procesos de trabajo, y el host tiene 64 núcleos. Predice el efecto en la memoria y en la latencia, y propón una solución.

## Ideas clave

- Los programas le piden todo al kernel mediante **llamadas al sistema**, y `strace` te muestra exactamente lo que hace un programa.
- Los procesos tienen argumentos, entorno, directorio de trabajo, flujos estándar y un **código de salida**. La automatización depende de que los códigos de salida sean honestos.
- Maneja **SIGTERM** de forma ordenada. El código de salida **137** significa SIGKILL, normalmente por memoria.
- Vigila el **RSS**, no el tamaño virtual. El OOM killer no deja rastro en tus registros, solo en los del kernel.
- Los descriptores de archivo son finitos. Cierra todo. Escribe los archivos importantes de forma **atómica**.
- Ejecuta con **mínimo privilegio**. Nunca como root, nunca `chmod 777`.
- Los contenedores son procesos más namespaces más cgroups, así que sus límites también se aplican a ti.

## Lecturas adicionales

- Remzi y Andrea Arpaci-Dusseau, [*Operating Systems: Three Easy Pieces*](https://pages.cs.wisc.edu/~remzi/OSTEP/) (gratuito en línea). Lee los capítulos sobre procesos, espacios de direcciones y archivos.
- Julia Evans, [wizard zines](https://wizardzines.com/), en especial «Linux debugging tools» y el [zine sobre strace](https://jvns.ca/strace-zine-v3.pdf), gratuito.
- Brendan Gregg, [Linux Performance](https://www.brendangregg.com/linuxperf.html): el diagrama de herramientas de observabilidad.
- Michael Kerrisk, *The Linux Programming Interface*: la referencia sobre syscalls y señales.
- Documentación de Kubernetes, [Pod termination](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination).

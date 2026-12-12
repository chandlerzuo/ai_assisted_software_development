# Ruta de herramientas

Los conceptos te hacen un buen ingeniero o una buena ingeniera. Las herramientas te hacen productivo. Estos módulos cubren las herramientas que los profesionales usan a diario, para que no tengas que aprenderlas a base de prueba y error en tu primer empleo.

Cada módulo de herramientas es un **taller de 90 minutos** que se imparte en la sesión de laboratorio de esa semana, más **2–3 horas de práctica**. Todos siguen la misma estructura que los módulos principales ([TEMPLATE](../modules/TEMPLATE.md)), a menor escala, y tienen su propia presentación en [`slides/`](../slides/).

| Módulo | Semana | Al terminar podrás |
|---|---|---|
| [T4 Editor, servidor de lenguaje y depurador](T4-editor-and-debugger/) | Sem. 1, semana 2 | Saltar a definiciones, encontrar usos, renombrar con seguridad, poner puntos de interrupción, avanzar paso a paso por el código, inspeccionar el estado y usar el asistente de IA de tu editor sin perder la pista de lo que cambió |
| [T1 Fundamentos de Git](T1-git-foundations/) | Sem. 1, semana 5 | Explicar el grafo de commits; hacer commits, crear ramas, fusionar y resolver conflictos con confianza; escribir buenos mensajes de commit |
| [T2 Colaboración con Git](T2-git-collaboration/) | Sem. 1, semana 6 | Trabajar con remotos, abrir y revisar solicitudes de extracción (pull requests), elegir entre rebase y fusión, mantener una rama al día y aislar en ramas el trabajo de los agentes de IA |
| [T5 Herramientas de línea de comandos](T5-command-line-power-tools/) | Sem. 1, semana 8 | Buscar rápido en código y registros, extraer datos de JSON, llamar a APIs, trabajar en máquinas remotas y automatizar pasos repetitivos |
| [T3 Recuperación y herramientas avanzadas de Git](T3-git-recovery-and-power-tools/) | Sem. 1, semana 11 | Deshacer cualquier cosa de forma segura; recuperar trabajo «perdido» con el reflog; limpiar el historial; encontrar errores con bisect y blame; ejecutar agentes en paralelo con worktrees; mantener los secretos fuera del historial |
| [T6 Contenedores y entornos de desarrollo](T6-containers-and-dev-environments/) | Sem. 1, semana 13 | Construir y ejecutar contenedores, componer una aplicación de varios servicios en local y hacer reproducible el «en mi máquina funciona» |
| [T7 Herramientas de equipo y operaciones](T7-team-and-operations-tools/) | Sem. 2, semana 8 | Trabajar con eficacia en gestores de incidencias, documentos de diseño, paneles de CI, interfaces de registros, métricas y trazas, y canales de incidentes |

**¿Todo esto es nuevo para ti?** No necesitas experiencia previa. Cada módulo define sus términos la primera vez que aparecen. En la tabla anterior, en palabras sencillas:

- **Editor y servidor de lenguaje:** el programa donde escribes código, y un ayudante que entiende la estructura de tu código para que el editor pueda saltar a definiciones y señalar errores. Un **depurador** ejecuta tu programa paso a paso para que veas cómo funciona.
- **Git:** una herramienta que registra el historial de tu proyecto. Un **repositorio** («repo») es la carpeta de un proyecto más su historial registrado; un **commit** es una instantánea guardada de ese historial; una **rama** es una línea de trabajo separada; un **remoto** es una copia del repositorio en otra máquina (como GitHub); una **solicitud de extracción** (pull request) es una petición para fusionar tu rama con la de otra persona, acompañada de una revisión.
- **Línea de comandos** (también llamada terminal o shell): escribir comandos de texto en lugar de hacer clic. **JSON** es un formato de texto habitual para datos estructurados; una **API** es una forma en que unos programas piden cosas a otros; **SSH** te permite iniciar sesión en otra computadora a través de la red.
- **Contenedor:** un entorno empaquetado y aislado que se ejecuta igual en cualquier máquina. **CI** (integración continua) es un servidor que compila y prueba automáticamente cada cambio.
- **Registros (logs), métricas y trazas:** los tres tipos de rastro que deja un programa en ejecución para que puedas ver qué hizo. Un **incidente** es un problema en producción que requiere atención urgente.

**Por qué Git tiene tres módulos:** todo cambio que haces tú o que hace una IA pasa por él. Git es la forma de revisar la salida de la IA (`git diff`), deshacerla (`git reset`, `git revert`), aislarla (ramas y worktrees) y colaborar sobre ella (solicitudes de extracción). Quien no se sienta cómodo con Git no puede dejar que un agente toque un repositorio con seguridad.

Todos los ejercicios de Git funcionan **sin conexión**. Un repositorio bare local hace las veces de GitHub, así que no hace falta ninguna cuenta. También se incluyen instrucciones para usar GitHub como opción.

# Programa del curso

**Formato:** dos semestres de 14 semanas cada uno. Cada módulo dura aproximadamente una semana: dos clases/discusiones de 75 minutos y un laboratorio de 2 horas, más unas 6–8 horas de trabajo independiente.

**Lenguajes principales de lectura:** Python (el principal), TypeScript/JavaScript (para software web), SQL (para hacer consultas a las bases de datos) y shell (comandos escritos en una ventana de terminal). Aprenderás a *leer* estos lenguajes; la mayor parte de la escritura la hacen los sistemas de IA.

**Vocabulario nuevo:** no necesitas conocimientos previos de informática. Cada término técnico se explica donde aparece por primera vez, o se enseña en el módulo indicado junto a él. El [glosario](resources/glossary.md) define todos los términos en lenguaje sencillo.

## Sobre el autor

Soy científico principal de IA en Amazon, antes líder técnico de IA en Meta, con más de 10 años de experiencia en la industria. Mi trabajo abarca sistemas de recomendación, modelos de lenguaje grandes, procesamiento del lenguaje natural y diseño de algoritmos para aceleradores de hardware. Tengo un doctorado en Estadística y una maestría en Ciencias de la Computación, ambos por la Universidad de Wisconsin-Madison. [LinkedIn](https://www.linkedin.com/in/chandler-zuo/).

## Resultados de aprendizaje

Al terminar el curso, los estudiantes serán capaces de:

1. **Especificar:** redactar requisitos, criterios de aceptación (condiciones verificables de que algo está «terminado») y contratos de interfaz (reglas exactas sobre cómo se comunican dos piezas de software) lo bastante precisos para que un sistema de IA (o un compañero de equipo) los implemente correctamente.
2. **Delegar:** dividir el trabajo en tareas bien delimitadas, dar a los sistemas de IA el contexto adecuado (la información que el modelo puede ver) y usar con seguridad herramientas de programación con agentes (herramientas de IA que actúan por su cuenta en un ciclo).
3. **Leer y revisar:** seguir la ejecución de un programa, revisar diffs (las líneas que un cambio añade y elimina) en cuanto a corrección, seguridad, rendimiento y mantenibilidad, y dar retroalimentación útil y accionable.
4. **Verificar:** diseñar conjuntos de pruebas (pruebas unitarias de piezas pequeñas, pruebas de integración de piezas que trabajan juntas, pruebas basadas en propiedades de reglas generales, pruebas de carga con mucho tráfico), juzgar la calidad de las pruebas y usar mediciones para resolver dudas de rendimiento.
5. **Razonar sobre el costo:** analizar la complejidad temporal y espacial (cómo crecen el tiempo de ejecución y la memoria con el tamaño de la entrada) y elegir estructuras de datos (formas de organizar los datos) y algoritmos (métodos paso a paso) adecuados.
6. **Comprender la máquina:** explicar procesos (programas en ejecución), memoria, concurrencia (tareas simultáneas), sistemas de archivos y redes lo bastante bien como para diagnosticar problemas reales.
7. **Diseñar:** aplicar el diseño modular y orientado a objetos (dividir el código en partes y agrupar los datos con sus operaciones), modelar datos, diseñar APIs (el «menú» de peticiones que un programa ofrece a otros programas) y elaborar diseños de sistemas con compromisos (trade-offs) explícitos.
8. **Operar:** usar git (control de versiones), CI/CD (pruebas y publicación automáticas), contenedores (programas empaquetados y aislados), registros (logs), métricas y alertas; depurar problemas en producción (problemas en el sistema en vivo); y escribir análisis posincidente (postmortems) sin culpas (revisiones escritas de una caída que examinan el sistema, en lugar de buscar culpables).
9. **Actuar con responsabilidad:** reconocer los riesgos de seguridad, privacidad, licencias y ética en el software generado por IA.

## Calendario

### Semestre 1

| Semana | Módulo | Enfoque del laboratorio | Entrega |
|---|---|---|---|
| 1 | 00 El ingeniero asistido por IA | Instalar un modelo local (una IA que se ejecuta en tu propia computadora) y un agente; primer programa construido con IA; encontrar su error | |
| 2 | 01 Leer programas | Ejercicios de seguimiento de «predice y luego ejecuta» (averigua a mano qué hará el código y después ejecútalo); pedir a la IA que lo explique y luego verificarlo | |
| 3 | 02 Especificaciones | El mismo prompt vago frente a una especificación precisa; medir la diferencia | |
| 4 | 03 Cómo escriben código los LLM | Provocar alucinaciones (datos inventados dichos con seguridad), no determinismo (respuestas distintas en cada ejecución) y pérdida de contexto (el modelo olvida instrucciones anteriores) | |
| 5 | 04 Herramientas del oficio | Shell, git, entornos virtuales (un conjunto privado de bibliotecas instaladas por proyecto), fijación de dependencias (fijar las versiones exactas de las bibliotecas) | |
| 6 | 05 Fundamentos de las pruebas | Pruebas de valores límite y de clases de equivalencia (comprobar los bordes de las entradas válidas y un ejemplo por cada grupo de entradas similares); pruebas de mutación (introducir pequeños errores para ver si las pruebas los detectan) sobre pruebas escritas por IA | Examen corto 1 |
| 7 | 06 Modelos de costo y complejidad | Evaluar el rendimiento (medir la velocidad) de tres implementaciones hechas por IA; graficar las curvas de crecimiento | Se publica P1 |
| 8 | 07 Estructuras de datos fundamentales | Elegir estructuras de datos para distintos escenarios; detectar elecciones erróneas en código de IA | |
| 9 | 08 Algoritmos en la práctica | Invariantes (hechos que siempre deben cumplirse) y argumentos de corrección; pruebas basadas en propiedades | **Entrega de P1** |
| 10 | 09 Cómo ejecutan las computadoras los programas | Punto flotante (números decimales aproximados), desbordamiento de enteros (números que exceden su tamaño de almacenamiento), experimentos con la disposición de la memoria | Examen parcial |
| 11 | 10 Sistemas operativos | Procesos, señales (mensajes que el sistema operativo envía a los programas), permisos de archivos, límites de recursos | |
| 12 | 11 Concurrencia | Reproducir y corregir condiciones de carrera (errores que dependen del momento en que ocurren las cosas) introducidas por la IA | |
| 13 | 12 Redes y la web | Inspeccionar HTTP (el lenguaje de petición y respuesta de la web) con curl (una herramienta de línea de comandos para enviar peticiones web); construir y romper una API diminuta | Se publica P2 |
| 14 | Repaso y revisiones del diseño de P2 | Revisión entre pares y por parte del equipo docente de los borradores de diseño de P2 | Documento de diseño de P2 (primer borrador) |

### Semestre 2

| Semana | Módulo | Enfoque del laboratorio | Entrega |
|---|---|---|---|
| 1 | 13 Calidad del código y modularidad | Refactorizar (reorganizar sin cambiar el comportamiento) una «bola de barro» (código enredado y sin estructura) generada por IA, con las pruebas como red de seguridad | |
| 2 | 14 Diseño orientado a objetos y funcional | Diseñar primero las interfaces (las operaciones visibles de un componente) y después delegar la implementación | |
| 3 | 15 Modelado de datos y bases de datos | Diseño de esquemas (la estructura de las tablas), índices (atajos de búsqueda), `EXPLAIN` (un comando que muestra cómo ejecuta una consulta la base de datos), anomalías de aislamiento de transacciones (sorpresas cuando cambios simultáneos interfieren entre sí) | |
| 4 | 16 Diseño de APIs y contratos | Versionado, claves de idempotencia (etiquetas que hacen segura una petición repetida), contratos de error; pruebas de contrato (comprobaciones de que un servicio mantiene la interfaz prometida) | **Entrega de P2** (con documento de diseño revisado) |
| 5 | 17 Revisión de código | Revisar solicitudes de extracción (pull requests: cambios propuestos) con defectos plantados a propósito; contrastar con una clave de respuestas | Examen corto 2 |
| 6 | 18 Seguridad | Elaborar el modelo de amenazas de P2 (enumerar lo que podría salir mal); explotar y corregir errores de inyección, de autenticación y de inyección de prompts | |
| 7 | 19 Fiabilidad y observabilidad | Añadir registros, métricas y trazas (registros de eventos, mediciones y el recorrido de una petición); definir SLO (objetivos de fiabilidad); tiempos de espera y reintentos | |
| 8 | 20 Entrega: CI/CD y despliegue | Pipeline de CI (pasos automáticos de compilación y prueba), contenedores, despliegue canario (publicar primero a unos pocos usuarios) y reversión (rollback: volver a la versión anterior) | |
| 9 | 21 Estrategia de pruebas a gran escala | Pruebas de integración, de contrato y de carga; poner en cuarentena pruebas inestables (pruebas que fallan a veces sin motivo) | Se publica P3; propuesta del equipo. Lectura previa de los módulos 23–25. |
| 10 | 22 Depuración y código heredado | Depurar una base de código desconocida con ayuda de la IA; git bisect (un comando de git que encuentra qué cambio introdujo un error) | Documento de diseño de P3 (primer borrador) |
| 11 | 23 Fundamentos del diseño de sistemas | Ejercicios de caché (conservar copias rápidas), balanceo de carga (repartir las peticiones entre servidores) y replicación (copias de los datos en varias máquinas) | |
| 12 | 24 Patrones de sistemas distribuidos | Colas (filas de trabajo en espera), consumidores idempotentes (workers que pueden ejecutarse dos veces sobre el mismo trabajo sin problema), inyección de fallos (romper cosas a propósito) | P3 con todas las funcionalidades; documento de diseño revisado |
| 13 | 25 Documentos de diseño y estimación · 26 Componentes de IA dentro del software | Estimaciones «de servilleta» (aritmética aproximada sobre la escala); construir una evaluación (una prueba de calidad repetible) para una funcionalidad con LLM | Simulacro de incidente de P3 (dirigido por el equipo docente); borrador del análisis posincidente |
| 14 | 27 Práctica profesional | Demostraciones de los proyectos finales y análisis posincidente | **Entrega de P3**, examen final |

### Ruta de herramientas

Los módulos de herramientas enseñan las herramientas que los ingenieros usan a diario. Cada uno es un taller de 90 minutos que se imparte en la sesión de laboratorio de la semana indicada, más 2–3 horas de ejercicios de práctica. Cada uno se apoya en el módulo principal de esa semana.

| Módulo de herramientas | Semana | Enfoque |
|---|---|---|
| [T4 Editor, servidor de lenguaje y depurador](toolkit/T4-editor-and-debugger/) | Sem. 1, semana 2 | Navegar por el código, herramientas de refactorización, puntos de interrupción y ejecución paso a paso (pausar un programa en ejecución para inspeccionarlo), asistentes de IA dentro del editor |
| [T1 Fundamentos de Git](toolkit/T1-git-foundations/) | Sem. 1, semana 5 | Commits (instantáneas guardadas de un proyecto), comandos cotidianos, ramas (líneas de trabajo paralelas), fusiones (merge), resolución de conflictos |
| [T2 Colaboración con Git](toolkit/T2-git-collaboration/) | Sem. 1, semana 6 | Remotos (copias alojadas en línea), solicitudes de extracción (pull requests), rebase frente a merge, ramas protegidas, la herramienta de línea de comandos `gh`, una rama por cada agente de IA |
| [T5 Utilidades avanzadas de la línea de comandos](toolkit/T5-command-line-power-tools/) | Sem. 1, semana 8 | Herramientas en modo texto para buscar, transformar datos, llamar a servicios web y automatizar tareas: `rg`, `find`, `jq`, `curl`, `ssh`, `tmux`, `make`, pequeños scripts de shell |
| [T3 Recuperación y herramientas avanzadas de Git](toolkit/T3-git-recovery-and-power-tools/) | Sem. 1, semana 11 | Deshacer errores y Git avanzado: reset / revert / reflog, reescritura del historial, bisect, blame, stash, worktrees, hooks, secretos en el historial |
| [T6 Contenedores y entornos de desarrollo](toolkit/T6-containers-and-dev-environments/) | Sem. 1, semana 13 | Contenedores: Docker, Compose, contenedores de desarrollo, entornos reproducibles |
| [T7 Herramientas de equipo y de operaciones](toolkit/T7-team-and-operations-tools/) | Sem. 2, semana 8 | Gestores de incidencias, documentación, paneles de CI, visores de registros, métricas y trazas, canales de incidentes |

Desde la semana 6, cada laboratorio y cada proyecto se entrega como un repositorio de git (una carpeta de proyecto con todo su historial de cambios) con un historial significativo. Desde P1, el trabajo se integra mediante solicitudes de extracción que alguien ha revisado. La higiene de git (commits pequeños, mensajes de commit claros, uso sensato de las ramas) forma parte de la rúbrica de todos los proyectos.

## Evaluación

| Componente | Peso | Notas |
|---|---|---|
| Laboratorios semanales | 20 % | Se califica el *informe de laboratorio*: qué pediste, qué produjo la IA, qué verificaste y qué estaba mal. Incluye los ejercicios de herramientas. |
| Ejercicios de los módulos | 10 % | Ejercicios de lectura, revisión y diseño, en su mayoría sin IA. |
| Exámenes cortos (2) | 10 % | Sin IA. Seguimiento de código, complejidad y detección de defectos en fragmentos breves. |
| Examen parcial | 10 % | Sin IA. Conceptos del semestre 1. |
| P1 | 10 % | Individual. |
| P2 | 15 % | Individual o en parejas. |
| P3 | 15 % | Equipos de 3–4. |
| Examen final | 10 % | Dos partes: un examen de conceptos sin IA y una parte práctica con IA permitida en la que debes especificar, delegar, revisar y corregir una funcionalidad bajo presión de tiempo. |

### Evaluaciones sin IA frente a evaluaciones con IA permitida

Necesitas poder juzgar lo que produce la IA, y para eso hace falta tener conocimientos que no provengan de la IA. Las evaluaciones **sin IA** (exámenes cortos, examen parcial, una parte del final) comprueban esos conocimientos directamente. Las evaluaciones **con IA permitida** (laboratorios, proyectos, la parte práctica del final) comprueban el flujo de trabajo completo. Ambas importan. («Con IA permitida» significa que se pueden usar herramientas de IA; no se refiere a ninguna empresa.)

## Políticas

**Uso de la IA.** Se espera que uses IA en los laboratorios y los proyectos, y eso forma parte de lo que se califica. Debes:

- Llevar un **registro de IA** de cada laboratorio y proyecto: los prompts clave, los resultados destacados y tus pasos de verificación. Los registros pueden ser resúmenes; no tienen que ser transcripciones completas.
- Asumir la responsabilidad de cada línea que entregues. «Lo escribió la IA» nunca justifica un error, una brecha de seguridad ni una infracción de licencia.
- No pegar nunca secretos (contraseñas, claves de acceso y credenciales similares) ni datos privados de otras personas en ninguna herramienta de IA.

**Colaboración.** Se fomenta el diálogo. Los análisis, las revisiones y los informes de laboratorio que entregues deben ser de tu autoría.

**Equidad en el acceso al equipo informático.** Quienes no dispongan de un equipo con capacidad suficiente pueden usar las máquinas del laboratorio o las opciones alojadas de pesos abiertos que se indican en [setup/](setup/). Ningún laboratorio requiere un servicio de pago.

## Notas sobre la secuencia

Los proyectos comienzan antes de que se hayan impartido todos los módulos en los que se apoyan, de modo que practicas el diseño con conocimientos incompletos y luego lo revisas, como hacen los ingenieros en el trabajo.

- **P1** avanza en paralelo con los módulos 06–08, y sus hitos están escalonados para coincidir con ellos.
- **El documento de diseño de P2** es un primer borrador que se escribe antes de ver bases de datos (15) y diseño de APIs (16). Se revisa y se vuelve a entregar con la versión final de P2.
- **El documento de diseño de P3** es un primer borrador en la semana 10. Lees previamente los módulos 23–25 en la semana 9 y revisas el documento después de impartidos el 23 y el 24.
- **Preparación del profesorado:** P1 requiere corpus proporcionados por el equipo docente, con clasificaciones esperadas conocidas, y un script de evaluación comparativa. El simulacro de incidente de P3 requiere fallos preparados de antemano. Consulta los README de los proyectos.

## Ritmo semanal (sugerido)

1. **Clase 1:** conceptos y modelos mentales.
2. **Clase 2:** casos de estudio, modos de fallo de la IA y revisión en vivo de resultados de la IA.
3. **Laboratorio:** trabajo práctico guiado con modelos locales; elaborar un informe de laboratorio.
4. **Trabajo independiente:** ejercicios, lecturas, hitos de los proyectos.

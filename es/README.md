# Desarrollo de software asistido por IA

**Idioma:** Español · <a href="../index.html">English</a> · <a href="../zh/index.html">中文</a>

Un curso de dos semestres que lleva a estudiantes **sin experiencia en programación** (pero con una buena base de matemáticas de preparatoria) hasta el nivel de **ingeniero o ingeniera de software de nivel inicial en una gran empresa tecnológica**. Aprenderás a trabajar como se construye cada vez más el software: **los sistemas de IA escriben la mayor parte del código, y las personas aportan la especificación, el criterio, la revisión y la verificación.**

> **¿Todo esto es nuevo para ti?** No necesitas saber nada de informática para empezar. Cada término técnico se explica donde aparece por primera vez o remite al módulo que lo enseña. Para consultas rápidas, usa el [glosario](resources/glossary.md).

**Léelo en línea:** [sitio web del curso](https://chandlerzuo.github.io/ai_assisted_software_development/) · [todas las presentaciones](https://chandlerzuo.github.io/ai_assisted_software_development/slides/)

No se espera que quienes terminen este curso escriban código con fluidez de memoria. Se espera que sepan:

- Convertir una petición vaga en una especificación precisa que un sistema de IA pueda implementar.
- Leer y revisar código con espíritu crítico, y detectar cuándo el resultado de una IA es incorrecto, inseguro, lento o difícil de mantener.
- Diseñar pruebas que realmente detecten errores y juzgar si un conjunto de pruebas merece confianza.
- Elegir estructuras de datos, algoritmos y arquitecturas adecuados, y explicar los compromisos (trade-offs) que implican.
- Comprender la máquina que hay por debajo: procesos (programas en ejecución), memoria, concurrencia (varias cosas ocurriendo a la vez), redes y almacenamiento.
- Diseñar sistemas de tamaño pequeño a mediano que sean fiables, seguros, observables (puedes saber qué están haciendo a partir de sus registros y mediciones) y escalables (siguen funcionando a medida que crece el uso).
- Operar el software durante todo su ciclo de vida: control de versiones (registrar el historial de cambios), CI/CD (pruebas y publicación automáticas), despliegue (poner el software donde los usuarios puedan ejecutarlo), monitoreo y respuesta a incidentes (atender las caídas del servicio).

## Sobre el autor

Soy científico principal de IA en Amazon, antes líder técnico de IA en Meta, con más de 10 años de experiencia en la industria. Mi trabajo abarca sistemas de recomendación, modelos de lenguaje grandes, procesamiento del lenguaje natural y diseño de algoritmos para aceleradores de hardware. Tengo un doctorado en Estadística y una maestría en Ciencias de la Computación, ambos por la Universidad de Wisconsin-Madison. [LinkedIn](https://www.linkedin.com/in/chandler-zuo/).

## ¿Por qué un curso nuevo?

Los planes de estudio tradicionales de informática suponen que el cuello de botella es *producir* código a mano. Esa suposición ya no se sostiene. Hoy el cuello de botella es **saber qué construir, reconocer si lo construido es correcto y mantenerlo funcionando en producción.** Este curso reorganiza el núcleo de una carrera de informática (programación introductoria, estructuras de datos y algoritmos, sistemas computacionales, sistemas operativos, redes, bases de datos, ingeniería de software, seguridad y diseño de sistemas) en torno a ese nuevo cuello de botella. (Términos como *estructura de datos*, *algoritmo* y *sistema operativo* se explican en los módulos y en el [glosario](resources/glossary.md).) Consulta [PHILOSOPHY.md](PHILOSOPHY.md) para ver qué conservamos, qué comprimimos y qué omitimos.

## Mapa del curso

| Semestre | Unidad | Módulos |
|---|---|---|
| 1 | 0. Orientación | [00 El ingeniero asistido por IA](modules/00-the-ai-assisted-engineer/) |
| 1 | 1. Fundamentos | [01 Leer programas](modules/01-reading-programs/) · [02 Especificaciones](modules/02-specifications/) · [03 Cómo escriben código los LLM](modules/03-how-llms-write-code/) · [04 Herramientas del oficio](modules/04-tools-of-the-trade/) · [05 Fundamentos de las pruebas](modules/05-testing-fundamentals/) |
| 1 | 2. Estructuras de datos y algoritmos | [06 Modelos de costo y complejidad](modules/06-cost-models-and-complexity/) · [07 Estructuras de datos fundamentales](modules/07-core-data-structures/) · [08 Algoritmos en la práctica](modules/08-algorithms-in-practice/) |
| 1 | 3. Sistemas computacionales | [09 Cómo ejecutan las computadoras los programas](modules/09-how-computers-execute-programs/) · [10 Sistemas operativos](modules/10-operating-systems/) · [11 Concurrencia](modules/11-concurrency/) · [12 Redes y la web](modules/12-networking-and-the-web/) |
| 2 | 4. Diseño de software | [13 Calidad del código y modularidad](modules/13-code-quality-and-modularity/) · [14 Diseño orientado a objetos y funcional](modules/14-object-oriented-and-functional-design/) · [15 Modelado de datos y bases de datos](modules/15-data-modeling-and-databases/) · [16 Diseño de APIs y contratos](modules/16-api-design-and-contracts/) · [17 Revisión de código](modules/17-code-review/) |
| 2 | 5. Ingeniería de producción | [18 Seguridad](modules/18-security/) · [19 Fiabilidad y observabilidad](modules/19-reliability-and-observability/) · [20 Entrega: CI/CD y despliegue](modules/20-delivery-ci-cd-and-deployment/) · [21 Estrategia de pruebas a gran escala](modules/21-test-strategy-at-scale/) · [22 Depuración y código heredado](modules/22-debugging-and-legacy-code/) |
| 2 | 6. Diseño de sistemas | [23 Fundamentos del diseño de sistemas](modules/23-system-design-fundamentals/) · [24 Patrones de sistemas distribuidos](modules/24-distributed-systems-patterns/) · [25 Documentos de diseño y estimación](modules/25-design-documents-and-estimation/) · [26 Componentes de IA dentro del software](modules/26-ai-components-inside-software/) · [27 Práctica profesional](modules/27-professional-practice/) |

**Ruta de herramientas.** Módulos breves y prácticos sobre las herramientas que los ingenieros usan a diario. Se desarrollan en paralelo a la secuencia principal, durante los laboratorios. Git cuenta con tres de ellos.

| Módulo de herramientas | Semana | Enfoque |
|---|---|---|
| [T4 Editor, servidor de lenguaje y depurador](toolkit/T4-editor-and-debugger/) | Sem. 1, semana 2 | Navegar por el código, herramientas de refactorización (reestructurar código de forma segura), puntos de interrupción y ejecución paso a paso (pausar un programa para inspeccionarlo), asistentes de IA dentro del editor |
| [T1 Fundamentos de Git](toolkit/T1-git-foundations/) | Sem. 1, semana 5 | Git es la herramienta que registra el historial de un proyecto. Commits (instantáneas guardadas), comandos cotidianos, ramas (líneas de trabajo paralelas), fusiones (merge), resolución de conflictos |
| [T2 Colaboración con Git](toolkit/T2-git-collaboration/) | Sem. 1, semana 6 | Remotos (copias alojadas en línea), solicitudes de extracción (pull requests: cambios propuestos para revisión), rebase frente a merge, ramas protegidas, la herramienta de línea de comandos `gh`, una rama por cada agente de IA |
| [T5 Utilidades avanzadas de la línea de comandos](toolkit/T5-command-line-power-tools/) | Sem. 1, semana 8 | Herramientas en modo texto para buscar archivos, transformar datos, llamar a servicios web y automatizar tareas: `rg`, `find`, `jq`, `curl`, `ssh`, `tmux`, `make`, pequeños scripts de shell |
| [T3 Recuperación y herramientas avanzadas de Git](toolkit/T3-git-recovery-and-power-tools/) | Sem. 1, semana 11 | Deshacer errores y Git avanzado: reset / revert / reflog, reescritura del historial, bisect, blame, stash, worktrees, hooks, secretos en el historial |
| [T6 Contenedores y entornos de desarrollo](toolkit/T6-containers-and-dev-environments/) | Sem. 1, semana 13 | Contenedores (programas empaquetados y aislados): Docker, Compose, contenedores de desarrollo, entornos reproducibles |
| [T7 Herramientas de equipo y de operaciones](toolkit/T7-team-and-operations-tools/) | Sem. 2, semana 8 | Gestores de incidencias, documentación, paneles de CI (pruebas automatizadas), visores de registros, métricas y trazas, canales de incidentes |

**Proyectos**

| Proyecto | Cuándo | Qué construyes |
|---|---|---|
| [P1 CLI de motor de búsqueda local](projects/p1-local-search-cli/) | Semestre 1, semanas 7–9 | Una herramienta de línea de comandos (un programa que ejecutas escribiendo comandos) que indexa y ordena por relevancia una carpeta de documentos. Abarca especificación, estructuras de datos, pruebas y Git. |
| [P2 Servicio de venta de entradas para eventos](projects/p2-ticketing-service/) | Semestre 1, sem. 13 – Semestre 2, sem. 4 | Una API web (un programa con el que otros programas se comunican por internet) con base de datos, autenticación (comprobar quién es un usuario) y un comportamiento correcto cuando muchas personas reservan asientos al mismo tiempo. |
| [P3 Proyecto final: un sistema de nivel de producción](projects/p3-capstone/) | Semestre 2, semanas 9–14 | Proyecto en equipo: documento de diseño, servicio escalable con workers asíncronos (programas en segundo plano que hacen el trabajo más tarde), observabilidad, pruebas de carga, inyección de fallos (romper cosas a propósito para comprobar la recuperación) y un análisis posincidente (postmortem: una revisión escrita de una caída). |

El calendario completo semana a semana y la evaluación: [SYLLABUS.md](SYLLABUS.md).

## Presentaciones

Cada módulo tiene una presentación de clase en [slides/](slides/): abre [`slides/index.html`](slides/index.html) en un navegador, sin conexión y sin necesidad de un servidor. Las presentaciones usan visualizaciones animadas para las ideas abstractas: algoritmos de ordenamiento y búsqueda, seguimiento del código con variables en vivo, compilación (traducir código legible por personas a instrucciones que una computadora ejecuta) paso a paso, intercalados de concurrencia (los distintos órdenes en que pueden ejecutarse tareas simultáneas), protocolos de red (las reglas acordadas que usan las computadoras para comunicarse), cachés (copias rápidas de los datos), replicación (mantener copias en varias máquinas) y colas (filas de trabajo en espera). También incluyen demostraciones en terminal (escribir comandos en una ventana de texto) con salida real capturada y notas del orador para dar clase o grabar.

## Práctica con modelos de código abierto

Cada módulo tiene laboratorios que puedes completar con **LLM de pesos abiertos** (modelos de lenguaje grandes: los sistemas de IA detrás de los asistentes de chat, cuyos parámetros entrenados se publican para que cualquiera pueda descargarlos) **ejecutándose en tu propia máquina** (mediante [Ollama](https://ollama.com) o llama.cpp), manejados por agentes de programación de código abierto (herramientas de IA que leen, editan y ejecutan código por ti) como [Aider](https://aider.chat), [Continue](https://continue.dev) u [OpenHands](https://github.com/All-Hands-AI/OpenHands). No se requiere ninguna API de pago. Algunos laboratorios funcionan *mejor* con un modelo local pequeño, porque sus errores son más frecuentes y más instructivos. Consulta [setup/](setup/).

## Estructura del repositorio

```
README.md            this file
SYLLABUS.md          schedule, grading, policies
PHILOSOPHY.md        design principles; mapping to traditional CS courses
setup/               installing local models and AI coding tools
modules/NN-*/        one directory per module (lesson, labs, exercises)
modules/TEMPLATE.md  the structure every module follows
toolkit/T*-*/        toolkit modules: git, editor/debugger, command line, containers, team tools
slides/              lecture decks (browser-based slide framework plus an animation library); see slides/AUTHORING.md
site/                static website generator; a GitHub Actions workflow (`.github/workflows/pages.yml`) builds it from `main` and publishes it to GitHub Pages (free web hosting from GitHub)
projects/            the three course projects with specs and rubrics
resources/           checklists, prompt patterns, glossary, rubrics
```

## Requisitos previos

- Álgebra de preparatoria, funciones, probabilidad básica y logaritmos/exponentes.
- Se recomienda una laptop con 16 GB de RAM; con 8 GB funcionan los modelos más pequeños. Consulta [setup/](setup/) para ver opciones si tu equipo es limitado.
- No se requiere experiencia previa en programación.

## Licencia

© 2026 Chandler Zuo. Todos los derechos reservados. Los materiales son de lectura y estudio libres, pero **no pueden copiarse, redistribuirse, modificarse, traducirse ni reutilizarse** (incluso para enseñanza, fines comerciales o entrenamiento de modelos de aprendizaje automático) sin autorización por escrito. Consulta [LICENSE](LICENSE) para ver los términos completos. El software de terceros incluido (reveal.js, KaTeX) conserva sus propias licencias MIT.

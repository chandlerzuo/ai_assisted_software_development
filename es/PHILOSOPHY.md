# Filosofía del curso

> A continuación aparecen muchos términos técnicos, sobre todo en la tabla de correspondencias. No se espera que los conozcas todavía: cada uno se enseña en el módulo indicado a su lado, y el [glosario](resources/glossary.md) da una definición en lenguaje sencillo de todos ellos.

## El cambio central

Durante cincuenta años, aprender a programar significó aprender a *producir* código (las instrucciones escritas que le dicen a una computadora qué hacer): sintaxis (las reglas gramaticales de un lenguaje de programación), modismos (las formas habituales en que los programadores con experiencia expresan las cosas) y escribir a mano estructuras de datos (formas de organizar los datos en la memoria). Hoy los sistemas de IA producen código verosímil más rápido que cualquier persona. Lo que no producen de forma fiable es:

1. **El planteamiento correcto del problema.** La IA implementa lo que pediste, no lo que necesitabas.
2. **Corrección.** El resultado de una IA es fluido y seguro de sí mismo, tanto si es correcto como si no.
3. **Aptitud para producción.** La seguridad, el rendimiento (velocidad y uso de recursos), la fiabilidad (funcionar correctamente a lo largo del tiempo), la operabilidad (que sea fácil de ejecutar y reparar) y la mantenibilidad (que sea fácil de cambiar más adelante) son propiedades del sistema completo, y a menudo no se ven en un fragmento aislado.
4. **Responsabilidad.** Alguien tiene que asumir la decisión de publicar.

Este curso forma ingenieros para esas cuatro tareas. El papel humano pasa a ser **especificar → delegar → verificar → integrar → operar.**

## Principios de diseño

1. **Leer más de lo que se escribe.** Los estudiantes leen mucho más código del que escriben. La alfabetización en código (seguir la ejecución, predecir resultados, detectar defectos) se enseña de forma directa y se evalúa constantemente.
2. **La verificación es la habilidad central.** Cada concepto se enseña junto con la manera de comprobarlo: una prueba, una medición, un esbozo de demostración o una pregunta de revisión. «¿Cómo sabrías si esto está mal?» es la pregunta recurrente del curso.
3. **Aprender los conceptos a fondo y los detalles de implementación a la ligera.** Los estudiantes deben entender *por qué* una tabla hash (una estructura para buscar cosas por clave) tarda aproximadamente lo mismo sin importar cuántos datos contenga (se escribe O(1)) y cuándo se vuelve lento. No necesitan memorizar cómo programar los pasos de reequilibrado de un árbol autoequilibrado.
4. **Estudiar los modos de fallo de la IA como material de trabajo.** Cada módulo cataloga cómo suelen fallar los sistemas de IA en ese ámbito (condiciones de carrera: errores que dependen del momento en que ocurren tareas simultáneas; inyección SQL: engañar a una base de datos con entradas manipuladas; errores por uno (off-by-one): bucles que dan un paso de más o de menos; APIs alucinadas: funciones que la IA inventa y que no existen; casos límite sin probar: entradas inusuales que nadie comprobó) y pide a los estudiantes que provoquen y detecten esos fallos.
5. **Modelos locales y abiertos, a propósito.** Los modelos de pesos abiertos más pequeños (modelos de IA cuyos parámetros entrenados se publican para que puedas ejecutarlos tú mismo) fallan con más frecuencia y de forma más visible. Eso es útil: los estudiantes desarrollan un escepticismo y unas habilidades de revisión que se trasladan a modelos de frontera más potentes, cuyos fallos son más raros y sutiles.
6. **Artefactos reales, ciclo de vida real.** Los proyectos recorren los requisitos (lo que el software debe hacer), el diseño, la implementación, las pruebas, la revisión, el despliegue (publicar para los usuarios), el monitoreo y la respuesta a incidentes (atender las caídas), y no se limitan a «hacer que funcione».
7. **Las matemáticas como herramienta.** Las matemáticas de preparatoria de los estudiantes se ponen a trabajar en el análisis de complejidad (cómo crece el tiempo de ejecución de un programa con el tamaño de la entrada), la probabilidad (hashing, carga, tasas de fallo), la estimación y los invariantes (hechos que deben cumplirse siempre).

## ¿Qué programación práctica sigue siendo necesaria?

«Sin programación práctica» no significa «sin código». Quienes terminen el curso deben seguir siendo capaces de:

- **Leer** Python con fluidez y TypeScript/JavaScript (un lenguaje para software web), SQL (un lenguaje para hacer consultas a las bases de datos) y shell (comandos escritos en una ventana de terminal) con soltura.
- **Hacer pequeñas ediciones a mano**: corregir un error por uno, cambiar una constante, añadir una línea de registro, escribir un caso de prueba.
- **Ejecutar, depurar e inspeccionar** programas: depuradores (herramientas que pausan un programa paso a paso), registros (el historial escrito de lo que hizo un programa), perfiladores (herramientas que muestran dónde se gasta el tiempo) y trazas de pila (la lista de llamadas a funciones activas cuando ocurrió un error).
- **Redactar especificaciones, pruebas y comentarios de revisión precisos.**

No se espera que produzcan grandes cantidades de código desde una página en blanco sin ayuda.

## Correspondencia con un plan de estudios tradicional de informática

| Curso tradicional | Qué conservamos | Qué comprimimos u omitimos | Dónde |
|---|---|---|---|
| CS1/CS2 Introducción a la programación | Modelo de ejecución (cómo se ejecuta un programa, paso a paso), tipos (clases de valores), flujo de control (decisiones con if y bucles), funciones, estado (los valores que un programa recuerda), lectura y seguimiento de código | Ejercicios de sintaxis, escribir programas desde cero, memorizar las APIs de la biblioteca estándar | 01, 04, 13 |
| Estructuras de datos | Operaciones y costos, elección de estructuras, invariantes, modos de fallo (colisiones de hash: dos claves que caen en la misma casilla; árboles desequilibrados: estructuras ramificadas torcidas que se vuelven lentas) | Implementar a mano cada estructura; malabarismos con punteros | 06, 07 |
| Algoritmos | Análisis asintótico (cómo crece el costo al crecer la entrada), reconocimiento de patrones de problemas (búsqueda, ordenamiento, grafos, programación dinámica, algoritmos voraces), argumentos de corrección | Derivaciones cargadas de demostraciones, resolución de acertijos al estilo de concursos, implementar de memoria | 06, 08 |
| Matemáticas discretas | Lógica, conjuntos, inducción (demostrar que algo se cumple en cada paso), conteo, probabilidad | Redacción formal de demostraciones más allá de lo que necesita la verificación | 02, 05, 08 |
| Organización y arquitectura de computadoras | Jerarquía de memoria (memoria rápida y pequeña frente a memoria lenta y grande), representación de números, compilación frente a interpretación (traducir el código por adelantado o ejecutarlo directamente), costo de las operaciones | Programación en ensamblador (escribir instrucciones del procesador directamente), diseño de lógica digital, detalles del pipeline de la CPU | 09 |
| Sistemas operativos | Procesos (programas en ejecución), hilos, planificación (decidir qué tarea se ejecuta y cuándo), memoria virtual, archivos, permisos, llamadas al sistema (peticiones de un programa al sistema operativo) | Escribir un kernel (el núcleo de un sistema operativo); implementar un planificador o un asignador de memoria | 10, 11 |
| Redes | TCP/IP y HTTP (las reglas que usan las computadoras para enviar datos), DNS (búsqueda de nombres), TLS (cifrado), latencia y ancho de banda, comportamiento ante fallos | Implementación de protocolos a nivel de paquete, algoritmos de enrutamiento en profundidad | 12 |
| Bases de datos | Modelado relacional (organizar los datos en tablas enlazadas), SQL, índices (atajos de búsqueda), transacciones y aislamiento (grupos de cambios que tienen éxito juntos y no interfieren entre sí), compromisos de NoSQL (bases de datos que no usan tablas) | Implementar un motor de almacenamiento o un optimizador de consultas | 15 |
| Ingeniería de software | Requisitos, diseño, pruebas, revisión de código, control de versiones, CI/CD (compilación, pruebas y publicación automáticas), trabajo en equipo | Metodologías de proceso pesadas (diseño cargado de UML, artefactos de cascada) | 02, 05, 13–17, 20, 21, 27 |
| Diseño orientado a objetos | Encapsulamiento (ocultar los detalles internos), interfaces, composición (construir combinando piezas), un conjunto pequeño de patrones (recetas de diseño reutilizables) que aparecen en el código real | Catálogos exhaustivos de patrones, jerarquías de herencia profundas | 14 |
| Seguridad | Modelado de amenazas (enumerar lo que podría salir mal), OWASP Top 10 (una lista estándar de riesgos de seguridad web), secretos, autenticación y autorización (inicio de sesión y permisos), cadena de suministro (riesgos del código del que dependes), inyección de prompts (texto que engaña a una IA) | Funcionamiento interno de los algoritmos criptográficos | 18 |
| Sistemas distribuidos | Replicación (copias de los datos), particionamiento (repartir los datos entre máquinas), modelos de consistencia, colas, idempotencia (que repetir la operación sea seguro), modos de fallo | Demostraciones de protocolos de consenso | 23, 24 |
| *(nuevo)* | Cómo generan código los LLM (modelos de lenguaje grandes); el prompting como especificación; flujos de trabajo con agentes (herramientas de IA que actúan en ciclos); evaluación de componentes de IA | (ninguno) | 03, 26 |
| *(nuevo)* | Fiabilidad, observabilidad (ver el interior de un sistema en ejecución), respuesta a incidentes | (ninguno; suele faltar en las carreras de informática) | 19, 22 |
| *(a menudo ausente: «el semestre que falta»)* | Git (control de versiones) en profundidad, editores y depuradores, herramientas de línea de comandos, contenedores (programas empaquetados y aislados), herramientas de equipo | Flujos de trabajo solo con interfaz gráfica; memorizar opciones de comandos | Herramientas T1–T7 |

## Lo que este curso no sustituye

- La teoría de la computación, los compiladores, los gráficos, la teoría del aprendizaje automático y otras especialidades siguen siendo optativas valiosas.
- El trabajo profundo en sistemas (kernels, bases de datos, compiladores: los programas que traducen el código a una forma ejecutable) sigue exigiendo la capacidad de escribir a mano código intrincado. Quienes se encaminen hacia allí deben cursar también las asignaturas tradicionales.

## Una nota sobre el cambio de las herramientas de IA

Los modelos y herramientas concretos cambiarán cada pocos meses. El curso enseña conceptos duraderos (contexto, especificación, verificación, modos de fallo) y trata las herramientas como intercambiables. El profesorado debería actualizar cada semestre las recomendaciones de modelos de [setup/](setup/).

# Módulo 02: Especificaciones

> **Diapositivas:** [presentación de la clase](../../slides/02-specifications/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** la ingeniería de requisitos de Introducción a la Ingeniería de Software; las precondiciones, postcondiciones e invariantes de CS2 y matemáticas discretas; la «descomposición de problemas» de CS1.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** Módulos 00–01.

## Por qué importa

Un asistente de programación con IA implementa lo que *dijiste*, y rellena los huecos con lo más común en sus datos de entrenamiento (la enorme colección de texto y código de la que aprendió). Una **especificación** («spec») es una descripción escrita y precisa de lo que debe hacer un software. Si dices «analiza duraciones», obtendrás un **analizador sintáctico** (parser: código que lee texto y determina su significado) que acepta *algún* conjunto de cadenas (fragmentos de texto). ¿Acepta `1.5h`? ¿`1H`? ¿`90m`? ¿`1h 30m`? Lo decidió él, no tú, y probablemente no lo descubras hasta que lo descubra un usuario.

Los ingenieros profesionales saben desde hace tiempo que la mayoría de los errores costosos nacen como errores de requisitos: el código hace exactamente lo que alguien escribió, y lo que escribió era incorrecto o estaba incompleto. Estudios de hace décadas muestran que corregir un malentendido después del lanzamiento cuesta muchas veces más que corregirlo antes de empezar a programar. Con la IA, el costo de producir código se ha desplomado, así que la especificación es ahora donde se concentra la mayor parte de la palanca de un ingeniero. Una especificación precisa te da código correcto al primer o segundo intento. Una especificación vaga te da código verosímil que luego tienes que depurar (encontrar y corregir sus fallos) hasta darle la forma que querías.

Las especificaciones también sirven más allá de la IA. Las mismas habilidades te permiten escribir un **ticket** (un elemento de trabajo registrado que describe una tarea) que un compañero pueda retomar, definir una **API** (el conjunto acordado de solicitudes que un software ofrece a otro, como el menú de un restaurante) de la que dependa otro equipo, y resolver discusiones sobre lo que el sistema «debería» hacer.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado puede:

- **Distinguir** entre requisitos funcionales, requisitos no funcionales y restricciones.
- **Escribir** criterios de aceptación (las condiciones que deben cumplirse para que el trabajo se dé por aceptado) en formato Dado/Cuando/Entonces, de modo que quien haga las pruebas pueda verificarlos sin hacer preguntas.
- **Detectar** ambigüedades en un requisito haciendo sistemáticamente preguntas del tipo «¿y si…?» sobre entradas, límites, errores y contexto.
- **Enunciar** el contrato de una función mediante precondiciones, postcondiciones e invariantes.
- **Redactar** la especificación de una tarea con propósito, interfaz, reglas, ejemplos, errores, objetivos excluidos y definición de terminado.
- **Descomponer** una funcionalidad en tareas pequeñas, verificables de forma independiente y adecuadas para delegar.
- **Medir** cómo afecta la calidad de la especificación a la corrección del código generado por IA.

## Conceptos clave

### 1. Tipos de requisitos

| Tipo | Pregunta que responde | Ejemplo |
|---|---|---|
| **Funcional** | ¿Qué debe hacer el sistema? | «Un usuario puede dividir una cuenta entre *n* personas». |
| **No funcional** (atributos de calidad) | ¿Qué tan bien debe hacerlo? | «Responde en menos de 200 ms (milisegundos, milésimas de segundo) para el 99 % de las solicitudes (peticiones individuales hechas al sistema)». «Funciona sin conexión». «Es accesible con un lector de pantalla (software que lee la pantalla en voz alta para personas ciegas)». |
| **Restricción** | ¿Qué no tenemos permitido cambiar o usar? | «Debe ejecutarse en Python 3.11». «Sin nuevas dependencias de terceros» (código escrito por otras personas en el que se apoya tu programa). «Los datos deben permanecer en la UE». |

Quien empieza escribe solo requisitos funcionales. Entonces la IA se inventa los no funcionales (normalmente «lo que sea más simple») e ignora las restricciones que nunca le comunicaron.

### 2. Historias de usuario y criterios de aceptación

Una **historia de usuario** recoge quién quiere qué, y para qué:

> *Como* comensal, *quiero* dividir la cuenta en partes iguales, *para que* nadie tenga que hacer cálculos mentales.

La historia es el punto de partida de una conversación. Los **criterios de aceptación** son el contrato. Un formato habitual es **Dado / Cuando / Entonces** (Given / When / Then):

```
Dado    una cuenta de $100.00, una propina del 0 % y 3 comensales
Cuando  divido la cuenta en partes iguales
Entonces las partes son $33.34, $33.33 y $33.33
Y       las partes suman exactamente $100.00
```

Los buenos criterios de aceptación son:

- **Verificables.** Una persona o un programa puede decidir si se cumplen sin interpretación. «Rápido» no es verificable; «menos de 200 ms» sí.
- **Específicos en los bordes.** Incluyen los casos difíciles, no solo el típico.
- **Independientes de la implementación.** Describen comportamiento, no estructura de código.

### 3. La caza de ambigüedades

Todo requisito es ambiguo hasta que le haces preguntas. Usa esta lista de forma sistemática. La mayoría de los errores viven en al menos una de estas categorías.

| Categoría | Preguntas |
|---|---|
| **Vacío y ausente** | ¿Y si la entrada está vacía, ausente o es `None` (el «sin valor» de Python)? ¿Cero elementos? |
| **Límites** | ¿Qué ocurre exactamente en cada límite (0, 1, el máximo, el máximo + 1)? ¿El límite es inclusivo? |
| **Tamaño** | ¿Y si la entrada es enorme (un millón de filas, un archivo de 2 GB)? |
| **Formato** | ¿Mayúsculas o minúsculas? ¿Espacios? ¿Ceros a la izquierda? ¿Unicode (el estándar que abarca los caracteres de todos los sistemas de escritura)? ¿Distintos formatos de fecha? |
| **Entrada inválida** | ¿Qué cuenta como inválido y qué ocurre exactamente entonces: un error, un valor por defecto, un reintento? |
| **Duplicados y orden** | ¿Se permiten duplicados? ¿Importa el orden? ¿Está definido el orden de la salida? |
| **Empates** | Cuando dos elementos quedan igualados, ¿cuál va primero? |
| **Unidades y precisión** | ¿Segundos o milisegundos? ¿Dólares o centavos? ¿Cómo se redondea y dónde? |
| **Tiempo** | ¿Qué zona horaria? ¿Y los cambios de horario de verano (relojes que saltan una hora) o los años bisiestos? |
| **Concurrencia** | ¿Y si dos usuarios hacen esto en el mismo instante (concurrencia: varias cosas ocurriendo en momentos que se solapan)? (Módulo 11.) |
| **Fallos** | ¿Y si el disco está lleno, la red se cae o una dependencia (otro sistema en el que te apoyas) va lenta? (Módulo 19.) |
| **Seguridad y privacidad** | ¿Quién tiene permiso para hacer esto? ¿Qué datos nunca deben registrarse en los logs (el registro escrito de lo que hizo el programa)? (Módulo 18.) |

No responderás todas estas preguntas en cada tarea. La habilidad está en detectar cuáles importan, responderlas y marcar explícitamente el resto como objetivos excluidos.

### 4. Contratos: precondiciones, postcondiciones, invariantes

Para una sola función (un bloque de código con nombre que se puede invocar), una forma precisa de enunciar los requisitos es un **contrato**. El *llamador* es cualquier código que usa la función:

- **Precondición:** lo que debe ser cierto cuando se llama a la función. Es responsabilidad del llamador.
- **Postcondición:** lo que la función garantiza al terminar, siempre que se cumpliera la precondición.
- **Invariante:** lo que se mantiene cierto en todo momento, por ejemplo en una estructura de datos entre una operación y otra.

Ejemplo: repartir una cantidad de dinero entre *n* personas:

```python
def split_evenly(total_cents: int, n: int) -> list[int]:
    """
    Precondition:  total_cents >= 0 and n >= 1
    Postcondition: len(result) == n
                   sum(result) == total_cents
                   max(result) - min(result) <= 1
                   result is sorted from largest to smallest
    """
```

Fíjate en cuánto trabajo hacen las matemáticas aquí. Las tres postcondiciones *definen* por completo el comportamiento correcto. Cualquier implementación que las cumpla es correcta, y cada línea se puede convertir en una prueba (Módulo 05). En el ejemplo, `>=` significa «es al menos», `len(result)` es el número de elementos de la lista, y `sum`, `max` y `min` dan el total, el mayor y el menor. Fíjate también en la elección de **centavos enteros** (números sin decimales) en lugar de dólares en punto flotante (decimales almacenados de forma aproximada): esa decisión elimina toda una categoría de errores de redondeo (Módulo 09).

También debes decidir qué ocurre cuando se viola una precondición. Las dos opciones habituales son «lanzar un error» (detenerse con un mensaje de error claro; más seguro) y «el comportamiento es indefinido» (el llamador nunca debe hacerlo). Para cualquier cosa que maneje entradas externas, elige el error.

### 5. Los ejemplos también son especificaciones

Los ejemplos concretos de entrada y salida suelen ser más claros que la prosa, y los LLM (modelos de lenguaje grandes, los sistemas de IA detrás de los asistentes de programación; Módulo 03) los siguen muy bien. Una tabla como esta elimina mucha ambigüedad:

| Entrada | Salida | Por qué |
|---|---|---|
| `"1h30m"` | `5400` | caso típico |
| `"90m"` | `5400` | sin límite superior por unidad |
| `"30m1h"` | error | el orden es fijo |
| `"0s"` | `0` | el cero es válido |

Pero los ejemplos por sí solos son peligrosos: una implementación puede cumplir todos los ejemplos y estar equivocada en todo lo demás. Combina **reglas** (que cubren todo), **ejemplos** (que concretan las reglas) y **pruebas** (que hacen ejecutables los ejemplos).

### 6. Anatomía de la especificación de una tarea

Usa esta estructura cuando delegues cualquier tarea no trivial, a una IA o a una persona. Consulta [lab/SPEC.md](lab/SPEC.md) para ver un ejemplo completo.

1. **Propósito.** Una o dos frases sobre por qué existe esto. El contexto ayuda a quien implementa a tomar decisiones sensatas que no anticipaste.
2. **Interfaz.** Cómo lo usan otro código u otras personas: firmas de funciones (el nombre de una función, sus entradas y el tipo de su salida), sintaxis de la línea de comandos (lo que escribes en la terminal), endpoints de la API (las direcciones en las que un servicio atiende solicitudes), nombres de archivo. Nombres y tipos exactos.
3. **Reglas.** Enunciados de comportamiento numerados, precisos y verificables.
4. **Ejemplos.** Una tabla que cubra casos típicos y casos límite.
5. **Errores.** Qué cuenta como inválido y qué ocurre exactamente.
6. **Restricciones.** Versión del lenguaje, dependencias permitidas, límites de rendimiento (qué tan rápido debe ser, cuánta memoria puede usar), estilo.
7. **Objetivos excluidos.** Lo que queda fuera de alcance a propósito. Esto evita tanto el exceso de pulido (añadir mejoras que nadie pidió) como que la IA añada funcionalidades «con buena intención».
8. **Definición de terminado.** Cómo lo vas a comprobar, por ejemplo «pasan todas las pruebas (comprobaciones automáticas) de `test_x.py`; sin dependencias nuevas; código revisado (leído y aprobado por un compañero)».

### 7. Convertir una especificación en un prompt

Un buen prompt de delegación es una especificación con un pequeño marco adicional:

```
Context: I'm building a command-line timer in Python 3.11. Standard library only (no extra packages).

Task: Implement parse_duration in duration.py according to the spec below.

<paste spec>

Before writing code:
1. List any ambiguities you see in the spec and the assumption you would make for each.
2. Wait for my answer.

When writing code:
- Only create duration.py. Don't modify other files.
- Include a docstring that restates the rules.
```

(Un **prompt** es el texto que le envías a la IA. Un **docstring** es el texto explicativo que se coloca dentro de una función.)

Técnicas útiles:

- **Pide primero preguntas aclaratorias.** Los modelos suelen encontrar ambigüedades que a ti se te escaparon, si los invitas a hacerlo.
- **Pide que enumere sus suposiciones.** Así puedes aceptar o rechazar cada una de forma explícita.
- **Limita el alcance de forma explícita.** Nombra los archivos que puede tocar.
- **Da la definición de terminado.** *"The tests in X must pass"* funciona mucho mejor que *"make it work"*.
- **No especifiques de más la implementación.** Especifica el comportamiento; deja que quien implementa elija el método, salvo que tengas un motivo (por ejemplo, un requisito de rendimiento).

### 8. Descomposición

Las tareas grandes fracasan con más frecuencia, con personas y sobre todo con IA: el modelo pierde el hilo de los requisitos, toma decisiones incoherentes entre archivos y produce diffs (listados de exactamente qué líneas cambiaron) demasiado grandes para revisarlos bien. Divide el trabajo en tareas que sean:

- **Pequeñas:** revisables en menos de 15 minutos; normalmente menos de unas ~200 líneas modificadas.
- **Verificables de forma independiente:** cada tarea tiene su propia prueba o comprobación.
- **Ordenadas por dependencia:** construye el modelo de datos antes que las funciones que lo usan, y la lógica central antes que la interfaz de usuario.
- **Verticales cuando sea posible:** una rebanada delgada que funcione de extremo a extremo (entrada → lógica → salida para un caso) es mejor que terminar cada capa por separado, porque saca a la luz los problemas de integración (partes que no encajan entre sí) desde el principio.

Ejemplo: «un temporizador de línea de comandos» se descompone en (1) `parse_duration` con pruebas; (2) la lógica de la cuenta regresiva con un reloj falso para las pruebas (un sustituto que permite a una prueba controlar el tiempo en lugar de esperar); (3) la interfaz de línea de comandos (lo que el usuario escribe y ve en la terminal); (4) sonido o notificación al final; (5) README (el archivo de instrucciones que sirve de portada del proyecto) con el modo de uso. Cada una es una delegación independiente con su propia especificación.

### 9. Las especificaciones cambian, así que registra las decisiones

Mientras implementas, descubrirás preguntas nuevas. Cuando eso ocurra, actualiza la especificación; no te limites a parchear el código. Un breve **registro de decisiones** («2026-03-04: se decidió que `90m` es válido porque los usuarios lo escriben; véase el issue #12») evita que quienes lean después, incluido tu yo futuro, tengan que volver a discutir la decisión. («Issue #12» es una entrada numerada en el gestor de incidencias del proyecto, donde se registran tareas y errores.)

## Qué omitimos (y por qué)

- **Lenguajes formales de especificación** (Z, TLA+, Alloy: notaciones matemáticas para especificaciones). Son potentes, pero rara vez se usan en equipos de producto típicos. Usamos su idea clave, los contratos, en lenguaje natural y en código.
- **Documentos de requisitos pesados** (SRS al estilo IEEE 830). Los equipos modernos usan documentos de diseño breves y tickets; el Módulo 25 trata los documentos de diseño.
- **Diagramas UML de casos de uso** (un estilo de dibujo estándar para mostrar quién usa un sistema y cómo). Dado/Cuando/Entonces y los ejemplos transmiten la misma información y además se pueden verificar directamente.
- **Técnicas de elicitación de requisitos para grandes organizaciones** (talleres con partes interesadas, entrevistas). Se tocan en el Módulo 27.

## Cómo se equivoca la IA

| Fallo | Cómo se ve | Prevención |
|---|---|---|
| **Relleno silencioso de huecos** | La especificación no menciona las mayúsculas; la IA acepta `1H` porque es más «amigable». | Pide al modelo que enumere sus suposiciones antes de programar; añade una sección de objetivos excluidos. |
| **Exceso de iniciativa** | Añade días, milisegundos y análisis de lenguaje natural que nadie pidió. | Objetivos excluidos; *"implement only what is specified"*. |
| **Olvidar requisitos en especificaciones largas** | Cumple las reglas 1–5 y se olvida de la 7. | Numera las reglas; pide al modelo que asocie cada regla con el código o la prueba que la cumple. |
| **Seguir los ejemplos en lugar de las reglas** | Maneja todos los ejemplos de la tabla pero nada fuera de ella. | Incluye reglas *y* ejemplos; prueba con entradas que no estén en la especificación. |
| **Manejo de entradas demasiado permisivo** | Usa `str.isdigit()` o `\d` (un patrón de una expresión regular, una notación compacta para encontrar texto), que aceptan dígitos no ASCII (dígitos de otros sistemas de escritura) como `١`; recorta los espacios «por si acaso». | Indica exactamente qué caracteres se permiten; prueba con caracteres inusuales. |
| **Dar por clara una especificación vaga** | Preguntas *"Is this spec clear?"* y responde que sí. | Pregunta en su lugar: *"List 10 questions a careful tester would ask about this spec."* |
| **Deriva de la especificación durante las iteraciones** | Tras varias rondas de correcciones, requisitos anteriores retroceden sin que nadie lo note. | Conserva las pruebas de aceptación y vuelve a ejecutarlas después de cada cambio. |

## Laboratorios (LLM de código abierto)

### Laboratorio 2.1: Prompt vago frente a especificación precisa

- **Objetivo:** medir, y no solo intuir, el efecto de la calidad de la especificación.
- **Preparación:** [lab/SPEC.md](lab/SPEC.md) y [lab/test_duration.py](lab/test_duration.py). Modelos locales pequeños y grandes. Usa `ollama run` o una sesión nueva de Aider cada vez, para que los intentos anteriores no se filtren al contexto (la conversación previa que el modelo puede ver). **No le muestres las pruebas al modelo.**
- **Pasos:**
  1. Crea una carpeta nueva y copia en ella solo `test_duration.py`.
  2. **Condición vaga.** Prompt: *"Write a Python function parse_duration(text) in duration.py that converts strings like '1h30m' into seconds."* Guarda el resultado como `duration.py` y ejecuta `python3 -m pytest -q test_duration.py` (`pytest` es una herramienta de Python que ejecuta un archivo de pruebas; `-q` significa «quiet», salida breve). Anota el número de pruebas superadas de un total de 30.
  3. Repite la condición vaga 3 veces con cada modelo (sesión nueva cada vez). Anota todos los resultados.
  4. **Condición precisa.** Pega el contenido completo de `SPEC.md` como prompt. Repite 3 veces por modelo. Anota los resultados.
  5. **Precisa + preguntas aclaratorias.** Usa la plantilla de prompt de la §7, que pide primero las ambigüedades. Responde las preguntas del modelo y luego deja que implemente. Repite una vez por modelo.
  6. Haz una tabla: condición × modelo × ejecución → pruebas superadas. Calcula la media por condición.
  7. En la ejecución con mejor puntuación, lee las pruebas que fallan (si las hay). ¿La culpa es de la especificación o del modelo?
- **Qué observar:** los prompts vagos suelen fallar con espacios, mayúsculas, decimales, orden y unidades repetidas, porque el modelo eligió un comportamiento permisivo. Incluso las especificaciones precisas a veces fallan en la regla 7 (contenido del mensaje de error) o en el caso de los dígitos no ASCII.
- **Entregable:** tabla de resultados, tasas medias de aprobación y un párrafo que explique las mayores fuentes de fallo.

### Laboratorio 2.2: Deja que la IA te entreviste

- **Objetivo:** usar el modelo como detector de ambigüedades.
- **Preparación:** modelo local grande.
- **Pasos:**
  1. Elige una de estas peticiones de una línea: *"a function that checks whether a password is strong,"* *"a script that renames photos by the date they were taken,"* o *"a function that splits a bill among friends with tip"*.
  2. Escribe tu propia lista de ambigüedades usando la tabla de la §3. Dedícale 10 minutos. Todavía no uses IA.
  3. Prompt: *"I need <request>. Before writing any code, list every question a careful engineer and tester would ask about the requirements. Group them by category."*
  4. Compara las listas. Marca las preguntas que solo encontraste tú, las que solo encontró la IA y las que encontraron ambos.
  5. Responde las preguntas importantes y escribe una especificación completa con la estructura de la §6.
  6. Entrega la especificación a un compañero de clase. Sin hablar contigo, esa persona escribe 5 ejemplos de aceptación. Si alguna de sus salidas esperadas difiere de la tuya, tu especificación era ambigua en ese punto. Corrígela.
- **Entregable:** ambas listas de preguntas, la comparación, tu especificación final y los ejemplos del compañero con los desacuerdos resueltos.

### Laboratorio 2.3: Descomponer y delegar

- **Objetivo:** practicar cómo dividir el trabajo en tareas verificables.
- **Preparación:** modelo local grande; Aider en un repositorio git nuevo (una carpeta de proyecto controlada por git; véase el Módulo 00).
- **Pasos:**
  1. Funcionalidad: *"A command-line tool `timer` that takes a duration like `1h30m`, counts down showing the remaining time each second, and beeps when done. `timer --help` shows usage."* (El modo de uso es un breve resumen de cómo usar la herramienta.)
  2. Escribe una descomposición en 3–5 tareas. Para cada una: un objetivo en una línea, sus entradas y salidas, y cómo la vas a verificar.
  3. Delega las tareas a Aider *una a una*, en orden, cada una con su propia mini-especificación. Usa tu `parse_duration` del Laboratorio 2.1 como tarea 1.
  4. Después de cada tarea, revisa el diff (`git diff HEAD~1`, que muestra lo que cambió el último commit) y ejecuta tu verificación antes de continuar.
  5. En una rama aparte (una línea de trabajo independiente en git, para que los experimentos no afecten a tu trabajo principal), prueba lo contrario: dale a Aider toda la funcionalidad en un solo prompt. Compara el tamaño del diff, el número de problemas que encontraste y cuánto tardó la revisión.
- **Entregable:** la descomposición, notas de verificación por tarea y la comparación con el enfoque de una sola vez.

## Lista de comprobación para revisar

Úsala con cualquier especificación, ticket o prompt antes de delegar:

- [ ] ¿Está indicado el propósito, para que quien implementa pueda tomar decisiones sensatas sobre lo no indicado?
- [ ] ¿Son exactos los nombres, los tipos y las firmas?
- [ ] ¿Cada regla está numerada y es verificable?
- [ ] ¿Los ejemplos cubren casos típicos, límites y entradas inválidas?
- [ ] ¿Está definida la entrada inválida, junto con lo que ocurre en ese caso?
- [ ] ¿Se indican las restricciones (versiones, dependencias, rendimiento)?
- [ ] ¿Están enumerados los objetivos excluidos?
- [ ] ¿Hay una definición de terminado que otra persona pueda comprobar?
- [ ] ¿Me pregunté «¿y si…?» para los casos de vacío, límites, formato, duplicados, empates, unidades y tiempo?
- [ ] ¿La tarea es lo bastante pequeña para revisarla en menos de 15 minutos?

## Ejercicios

Todos sin IA (no se permite ninguna herramienta de IA).

1. Clasifica cada uno como funcional, no funcional o restricción: (a) «Exporta informes como CSV» (valores separados por comas, un formato de tabla en texto plano). (b) «No debe usar ninguna biblioteca con licencia GPL» (la GPL es una licencia de software con reglas estrictas de distribución). (c) «Los resultados de búsqueda aparecen en menos de un segundo». (d) «Los usuarios pueden restablecer su contraseña por correo electrónico». (e) «Se ejecuta en una Raspberry Pi».
2. Reescribe como criterios de aceptación verificables: «La aplicación debe manejar archivos grandes con rapidez y dar errores útiles».
3. Enumera ocho preguntas de ambigüedad para: «Escribe una función que devuelva las 3 mejores puntuaciones de una lista».
4. Escribe el contrato (precondiciones y postcondiciones) de `top_k(scores: list[int], k: int) -> list[int]`. Decide qué hacer con los empates y con `k > len(scores)`.
5. Aquí tienes una implementación de `split_evenly` de la §4. ¿Cumple todas las postcondiciones? Si no, da una entrada que falle.
   ```python
   def split_evenly(total_cents, n):
       share = total_cents // n
       result = [share] * n
       result[0] += total_cents - share * n
       return result
   ```
6. La especificación de [lab/SPEC.md](lab/SPEC.md) deja abierta al menos una pregunta. Encuentra una y propón una redacción que la resuelva.
7. Descompón «añadir cuentas de usuario con inicio de sesión a una aplicación web de notas» en 5–8 tareas delegables, ordenadas por dependencia, cada una con un método de verificación.
8. ★ Quien implementa `parse_duration` usa `text.strip()` antes de analizar «para ser robusto». ¿Qué reglas incumple esto? Argumenta si aquí la robustez es una característica o un error, teniendo en cuenta de dónde procede la entrada.
9. ★ Escribe una especificación para una función `normalize_phone(text, country)` que convierta números de teléfono escritos por usuarios a un formato estándar. Detente cuando tengas 12 reglas. ¿Cuáles tres reglas esperas que una IA haga mal si no se le dicen, y por qué?

## Ideas principales

- La IA implementa lo que dijiste y adivina el resto. La especificación es ahora la principal palanca del ingeniero sobre la corrección.
- Cubre los requisitos funcionales, los atributos de calidad y las restricciones; omitir cualquiera invita a adivinar.
- Caza las ambigüedades de forma sistemática: vacío, límites, formato, entradas inválidas, duplicados, empates, unidades, tiempo, concurrencia, fallos, seguridad.
- Los contratos (precondiciones, postcondiciones, invariantes) convierten la intención vaga en enunciados comprobables.
- Reglas + ejemplos + pruebas juntos forman una buena especificación. Cada uno por separado es débil.
- Descompón en tareas pequeñas y verificables, y enumera los objetivos excluidos para frenar el crecimiento descontrolado del alcance.

## Lecturas adicionales

- Gojko Adzic, *Specification by Example*, Manning, 2011.
- Bertrand Meyer, "Applying 'Design by Contract'," *IEEE Computer*, 1992. El artículo original sobre contratos.
- Karl Wiegers y Joy Beatty, *Software Requirements*, 3.ª ed., Microsoft Press, 2013. Capítulos sobre cómo escribir buenos requisitos.
- Martin Fowler, "Given When Then," [martinfowler.com/bliki/GivenWhenThen.html](https://martinfowler.com/bliki/GivenWhenThen.html).

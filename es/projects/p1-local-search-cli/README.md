# P1: CLI de motor de búsqueda local

> **Proyecto individual** · Se publica: semestre 1, semana 7 · Entrega: semestre 1, semana 9 · Peso: 10 %
> **Se apoya en:** [02 Especificaciones](../../modules/02-specifications/), [04 Herramientas del oficio](../../modules/04-tools-of-the-trade/), [05 Fundamentos de las pruebas](../../modules/05-testing-fundamentals/), [06 Modelos de costo y complejidad](../../modules/06-cost-models-and-complexity/), [07 Estructuras de datos fundamentales](../../modules/07-core-data-structures/), [08 Algoritmos en la práctica](../../modules/08-algorithms-in-practice/)

## Descripción general

Construirás `minisearch`, una herramienta de línea de comandos (un programa que ejecutas escribiendo un comando en una ventana de terminal) que indexa una carpeta de archivos de texto plano y de Markdown (Markdown es un formato de texto sencillo en el que símbolos como `#` marcan los encabezados) y responde a consultas por palabras clave con resultados ordenados por relevancia. *Indexar* una carpeta significa leer cada archivo una vez y construir una tabla de consulta para que las búsquedas posteriores sean rápidas. Un motor de búsqueda es un buen primer proyecto porque es pequeño pero real: necesita una estructura de datos bien elegida (una forma de organizar los datos en memoria; aquí el *índice invertido*, una tabla que va de cada palabra a la lista de documentos que la contienen, como el índice alfabético al final de un libro), un algoritmo de puntuación (un método paso a paso) con matemáticas de verdad (TF-IDF o BM25, fórmulas que valoran qué tan bien coincide un documento con una consulta), persistencia (guardar el índice en disco para que sobreviva cuando el programa termina) y objetivos de rendimiento medibles.

La IA escribirá la mayor parte del código. Tu trabajo es especificar con precisión qué significa «correcto», demostrar que la herramienta cumple ese estándar y detectar los puntos en los que la IA hace discretamente otra cosa.

## Objetivos de aprendizaje

- Redactar una especificación (una descripción precisa de lo que el software debe hacer) con criterios de aceptación verificables (02).
- Usar git (una herramienta que registra el historial de tu proyecto), ramas (líneas de trabajo separadas), un entorno virtual (un conjunto privado de bibliotecas instaladas para un solo proyecto) y dependencias fijadas (código externo en versiones exactas y fijas) (04).
- Diseñar un conjunto de pruebas (una colección de comprobaciones automáticas) a partir de clases de equivalencia (grupos de entradas que deberían comportarse igual), valores límite (los bordes de las entradas válidas) y propiedades (reglas que deben cumplirse para todas las entradas), y comprobar su solidez con pruebas de mutación (introducir pequeños errores para ver si las pruebas los detectan) (05).
- Predecir y luego medir el costo asintótico (cómo crece el tiempo de ejecución al crecer la entrada, escrito con notación como O(n)), y explicar cualquier diferencia entre la predicción y la medición (06).
- Elegir y justificar estructuras de datos: tablas hash (búsqueda por clave), conjuntos (colecciones sin duplicados), listas ordenadas, montículos (heaps: estructuras que entregan rápidamente el mejor elemento) (07).
- Argumentar la corrección del ordenamiento por relevancia y de la selección de los top-k (elegir solo los k mejores resultados) (08).

## Especificación

### Requisitos funcionales

**FR1. Indexación.** `minisearch index <folder>` recorre recursivamente `<folder>` (incluida cada subcarpeta) en busca de archivos que terminen en `.txt` o `.md` (extensión sin distinguir mayúsculas de minúsculas) y construye un índice.
- Los archivos se leen como UTF-8 (la forma más común de almacenar texto como bytes). Los archivos que no son UTF-8 válido se omiten y se informa de ello con una advertencia en stderr (el canal que usa un programa para advertencias y errores, separado de su salida normal), lo cual no cuenta como un fallo.
- No se siguen los enlaces simbólicos (archivos que solo apuntan a otro archivo o carpeta). Se omiten los archivos y directorios ocultos (nombres que empiezan por `.`).
- El índice se guarda en `<folder>/.minisearch/index` salvo que se indique `--index-path`.

**FR2. Tokenización.** Tokenizar significa dividir el texto en palabras individuales que se pueden buscar, llamadas términos. El texto se convierte en términos con estas reglas, en orden:
1. Normalización Unicode NFKC (Unicode es el estándar que asigna un número a cada carácter; la normalización reescribe en una única forma estándar las formas parecidas, como una `Ａ` de ancho completo), y después plegado de mayúsculas y minúsculas (`str.casefold()`, una conversión a minúsculas más agresiva que también trata las letras no inglesas).
2. Dividir por cualquier carácter que no sea una letra o un dígito Unicode. `don't` → `don`, `t`. `e-mail` → `e`, `mail`. `C3PO` → `c3po`.
3. Descartar los tokens de menos de 2 caracteres y los que estén en la lista de palabras vacías de `stopwords.txt` (se proporciona; no puedes editarla). Las palabras vacías (stopwords) son palabras muy comunes, como «el» y «y», que dicen poco sobre un documento.
4. Sin lematización en la versión base (la lematización, o stemming, consiste en reducir las palabras a una raíz para que «corriendo» y «corre» coincidan; consulta los objetivos adicionales).

Las consultas se tokenizan con la misma función. **Debe haber exactamente un tokenizador en la base de código.**

**FR3. Búsqueda.** `minisearch search "<query>" [--top K] [--index-path P]` imprime hasta `K` resultados (10 por defecto), ordenados por puntuación, de mayor a menor.
- El comportamiento por defecto es **OR**: un documento coincide si contiene al menos un término de la consulta.
- `--all` cambia a **AND**: un documento debe contener todos los términos de la consulta.
- Los empates de puntuación se desempatan por la ruta del archivo en orden lexicográfico (de diccionario) ascendente, de modo que la salida sea determinista (idéntica en cada ejecución).
- Una consulta que se tokeniza en cero términos no imprime nada y termina con el código 0 (un código de salida es el número que devuelve un programa al terminar; 0 significa éxito).

**FR4. Ordenamiento.** Usa **BM25** (una fórmula estándar que puntúa más alto a un documento cuando contiene las palabras de la consulta con frecuencia, y en la que las palabras más raras pesan más) con `k1 = 1.2` y `b = 0.75`:

$$
\text{score}(D, Q) = \sum_{t \in Q} \text{IDF}(t) \cdot \frac{f(t, D)\,(k_1 + 1)}{f(t, D) + k_1\left(1 - b + b\,\frac{|D|}{\text{avgdl}}\right)}
\qquad
\text{IDF}(t) = \ln\!\left(1 + \frac{N - n(t) + 0.5}{n(t) + 0.5}\right)
$$

donde `f(t, D)` es el número de apariciones del término `t` en el documento `D`, `|D|` es la longitud del documento en términos (tras eliminar las palabras vacías), `avgdl` es la longitud media de los documentos, `N` es el número de documentos y `n(t)` es el número de documentos que contienen `t`. Los términos repetidos en la consulta cuentan una sola vez.

**FR5. Fragmentos.** Cada resultado muestra la ruta relativa a la carpeta indexada, la puntuación redondeada a 4 decimales y un fragmento (snippet): la primera línea del archivo que contiene algún término de la consulta, recortada a un máximo de 120 caracteres.

**FR6. Reindexación incremental** (actualizar el índice solo con lo que cambió, en lugar de empezar de cero). Al ejecutar de nuevo `minisearch index <folder>` solo se reprocesan los archivos cuyo tamaño o fecha de modificación (la marca de tiempo que el sistema de archivos registra de la última edición) cambió, se añaden los archivos nuevos y se eliminan los archivos borrados. El índice resultante debe ser **idéntico en comportamiento de búsqueda** al de una reconstrucción completa. `--full` fuerza una reconstrucción completa.

**FR7. Estadísticas.** `minisearch stats` imprime el número de documentos, el número de términos distintos, el total de términos, la longitud media de los documentos y el tamaño del índice en disco en bytes.

### Formato de salida

`search` imprime un resultado por línea, separado por tabuladores:

```
<rank>\t<score>\t<relative_path>\t<snippet>
```

`--json` imprime en su lugar un arreglo JSON (JSON es un formato de texto para datos estructurados; una lista se escribe entre corchetes): `[{"rank": 1, "score": 3.1415, "path": "notes/a.md", "snippet": "..."}]`.

### Códigos de salida

| Código | Significado |
|---|---|
| 0 | Éxito (incluido el caso de cero resultados) |
| 1 | Error de uso (argumentos incorrectos) |
| 2 | Índice inexistente o ilegible; el mensaje indica al usuario que ejecute `index` |
| 3 | La carpeta no existe o no se puede leer |

### Requisitos no funcionales

| ID | Requisito | Cómo se comprueba |
|---|---|---|
| NFR1 | Indexa el `corpus-large` proporcionado (un corpus es una colección de documentos; ~20,000 archivos, ~200 MB) en menos de **60 s** en una laptop de estudiante típica | Script de medición de tiempo; indica tu hardware |
| NFR2 | Una consulta de un solo término sobre `corpus-large` responde en menos de **200 ms** (milisegundos), incluida la carga del índice | Script de medición de tiempo, mediana (valor central) de 20 ejecuciones |
| NFR3 | La reindexación incremental tras cambiar 10 archivos tarda menos del **10 %** del tiempo de una indexación completa | Script de medición de tiempo |
| NFR4 | El tamaño del índice en disco es como máximo el **50 %** del tamaño del corpus original | `stats` |
| NFR5 | La selección de los top-k cuesta aproximadamente M × log K pasos para M documentos coincidentes (se escribe O(M log K)), no el ordenamiento completo, que es más costoso | Revisión de código más una prueba de rendimiento que varía K |
| NFR6 | Solo la biblioteca estándar (el código que se distribuye con Python), más como máximo dos dependencias de ejecución de terceros (paquetes externos necesarios para ejecutar el programa), cada una justificada en el README y fijada | Revisión de `pyproject.toml` (el archivo de configuración del proyecto) y del archivo de bloqueo (lockfile: un archivo que registra las versiones exactas instaladas) |
| NFR7 | La persistencia del índice no debe usar `pickle` (un formato de Python que puede ejecutar código al cargarse) ni nada más que ejecute código al cargar | Revisión |

**Sobre NFR7:** los sistemas de IA recurren a menudo a `pickle` porque es cómodo. Cargar un archivo pickle puede ejecutar código arbitrario, por lo que un índice compartido o descargado se convertiría en un vector de ataque. JSON, SQLite (una base de datos pequeña almacenada en un solo archivo) o un formato binario documentado (una disposición compacta de archivo que no es texto) son aceptables.

### Materiales proporcionados

El equipo docente proporciona `stopwords.txt`, `corpus-small/` (unos 30 archivos escritos a mano con ordenamientos esperados conocidos), `corpus-large/` y `bench.py`, un arnés de medición de tiempo (un script que ejecuta tu programa repetidamente y lo mide) que llama a tu CLI.

## Hitos

| Fecha | Hito | Qué entregas |
|---|---|---|
| Sem. 1, semana 7 (final) | **M1: Especificación y plan de pruebas** | `SPEC.md` con tu interpretación de cada FR/NFR, las preguntas abiertas y cómo las resolviste, y `TEST_PLAN.md`. Todavía sin código de implementación. |
| Sem. 1, semana 8 (final) | **M2: Núcleo funcional** | `index` y `search` superan tus pruebas de aceptación sobre `corpus-small`; análisis de complejidad de cada operación en `DESIGN.md`. |
| Sem. 1, semana 9 (final) | **M3: Entrega final** | Indexación incremental, estadísticas, resultados de rendimiento, informe de pruebas de mutación, `AI_LOG.md` final y una reflexión. |

## Flujo de trabajo obligatorio con IA

1. **Primero la especificación.** Redacta tú mismo `SPEC.md`. Después pide a la IA que la critique: «Enumera todas las ambigüedades de esta especificación y las entradas que dejarían cada una al descubierto». Resuelve cada ambigüedad por escrito.
2. **Calcula a mano el oráculo.** Antes de que exista cualquier código de ordenamiento, calcula **a mano (se permite una hoja de cálculo)** las puntuaciones BM25 de al menos 3 consultas sobre un corpus de juguete de 4 documentos. Esos números serán los oráculos de las pruebas. Nunca uses la implementación de la IA para generar sus propios valores esperados.
3. **Delega en porciones pequeñas.** Tokenizador → construcción del índice → persistencia → BM25 → top-k → CLI → incremental. Usa una rama por porción y revisa cada diff (las líneas que un cambio añade y elimina) antes de integrarlo.
4. **Revisa cada diff** con la [lista de verificación de revisión de código](../../resources/code-review-checklist.md). En `AI_LOG.md`, registra al menos **cinco defectos que detectaste** en el resultado de la IA y cómo los detectaste.
5. **Mide, no confíes.** Siempre que la IA afirme que algo es rápido o O(algo), compruébalo con una prueba de rendimiento.

## Plan de pruebas obligatorio

Tu `TEST_PLAN.md` debe cubrir lo siguiente, y tu conjunto de pruebas debe implementarlo:

- **Tokenizador:** clases de equivalencia y valores límite, incluidos la cadena vacía, solo signos de puntuación, solo palabras vacías, tokens de 1 carácter, Unicode (letras con acento, CJK, emoji, dígitos de ancho completo), mezcla de mayúsculas y minúsculas, números, tokens muy largos y finales de línea CRLF frente a LF.
- **BM25:** tus casos de oráculo calculados a mano, comprobados con una tolerancia de punto flotante declarada. Además: un término presente en todos los documentos, un término presente en un solo documento, un término de la consulta ausente del corpus y un término de consulta repetido.
- **Propiedades** (se recomiendan las pruebas basadas en propiedades, que generan muchas entradas aleatorias y comprueban que una regla se cumple para todas ellas, con la biblioteca `hypothesis`):
  - Añadir un documento que no contiene ninguno de los términos de la consulta no cambia el *orden* de los resultados existentes para esa consulta.
  - Los resultados AND son un subconjunto de los resultados OR.
  - `search --top K` devuelve las primeras K líneas de `search --top K+5`.
  - **Reindexación incremental ≡ reconstrucción completa**, comprobado con secuencias aleatorias de altas, modificaciones y bajas.
- **CLI:** cada código de salida, la validez de la salida `--json` (que se interprete como JSON correcto), una carpeta inexistente, una carpeta vacía y un archivo que no sea UTF-8.
- **Pruebas de mutación:** ejecuta `mutmut` (o equivalente) sobre los módulos del tokenizador y de la puntuación. Introduce pequeños errores (mutantes) en tu código e informa de la puntuación de mutación, la proporción de mutantes que tus pruebas detectaron. Explica al menos tres mutantes supervivientes (los que ninguna prueba advirtió): añade una prueba o argumenta que el mutante es equivalente (se comporta igual que el original).

## Entregables

Un repositorio git (la carpeta del proyecto y su historial; compartido con el equipo docente) que contenga:

```
README.md          how to install, run, test, benchmark; dependency justification
SPEC.md            final spec with resolved ambiguities
TEST_PLAN.md
DESIGN.md          data structures chosen, complexity of each operation, index format
BENCHMARKS.md      NFR1–5 results, hardware, method, analysis
AI_LOG.md
REFLECTION.md      ~1 page: what the AI was good and bad at, what you'd do differently
src/ tests/ pyproject.toml (+ lockfile)
```

## Rúbrica de calificación (100 puntos)

| Categoría | Puntos | Excelente (puntaje completo) | Débil (≤ la mitad) |
|---|---|---|---|
| **Especificación** | 15 | Cada ambigüedad identificada y resuelta; criterios de aceptación verificables; preguntas abiertas documentadas | Repite el enunciado; ambigüedades sin resolver |
| **Corrección** | 20 | Supera las pruebas ocultas del equipo docente sobre `corpus-small` (posiciones exactas y puntuaciones dentro de la tolerancia); determinista | Puntuaciones erróneas, orden inestable o fallos en casos límite |
| **Conjunto de pruebas** | 20 | Cubre todo el plan de pruebas; oráculos calculados a mano; pruebas de propiedades; puntuación de mutación ≥ 80 % en los módulos centrales, con los supervivientes explicados | Prueba solo el camino feliz; valores esperados copiados de la salida de la implementación |
| **Estructuras de datos y complejidad** | 10 | Elecciones justificadas; el análisis de complejidad coincide con las pruebas de rendimiento; NFR5 cumplido y demostrado | Análisis ausente o contradicho por las mediciones |
| **Rendimiento** | 10 | NFR1–4 cumplidos; método honesto; diferencias explicadas | Sin mediciones, o mediciones sin método |
| **Calidad del código y seguridad** | 10 | Un solo tokenizador; módulos claros; sin `pickle`; dependencias fijadas y justificadas; sin código muerto | Lógica duplicada, dependencias sin explicar, persistencia insegura |
| **Proceso, git y registro de IA** | 10 | Especificación con commit antes de la implementación; una rama por porción, integrada mediante una solicitud de extracción revisada (un cambio propuesto que una persona lee y aprueba antes de que se una a la versión principal) ([T1](../../toolkit/T1-git-foundations/), [T2](../../toolkit/T2-git-collaboration/)); commits pequeños y atómicos con mensajes claros; sin archivos generados o ignorados incluidos en commits; al menos 5 defectos detectados bien documentados | Un único commit gigante; mensajes como «wip»; artefactos de compilación incluidos en commits; registro ausente o superficial |
| **Reproducibilidad y documentación** | 5 | Quien califique puede instalar, probar y medir el rendimiento solo con el README | Pasos sin documentar |

**Descuentos:** −10 si el repositorio contiene secretos o usa `pickle` para el índice. −5 si las pruebas fallan en una copia limpia del repositorio.

## Errores frecuentes y modos de fallo de la IA

- **Dos tokenizadores.** La IA escribe un tokenizador para indexar y otro ligeramente distinto en línea en el código de búsqueda. Entonces las consultas pasan por alto documentos en silencio. Busca lógica duplicada en el repositorio.
- **Pruebas que se confirman a sí mismas.** Le pides pruebas a la IA y calcula las puntuaciones esperadas llamando a la misma función de puntuación. Esas pruebas no pueden fallar. Los valores esperados deben salir de tus cálculos a mano.
- **Variante equivocada del IDF.** El IDF (frecuencia inversa de documentos) es la parte de la fórmula que da más peso a las palabras más raras. Muchas descripciones de BM25 en línea usan un IDF que se vuelve negativo para términos muy comunes. La IA puede mezclar fórmulas de distintas fuentes. Compáralo con FR4 término por término.
- **Error por uno en la longitud del documento.** Contar las palabras vacías en `|D|`, o usar caracteres en lugar de términos.
- **`sorted(...)[:k]` en lugar de un montículo** (heap: una estructura que mantiene a mano los mejores elementos sin ordenarlo todo). Es correcto, pero incumple NFR5. Vigílalo durante la revisión y confírmalo con una prueba de rendimiento que varíe K.
- **Orden no determinista.** Recorrer un conjunto (cuyo orden no está fijado) o no aplicar el criterio de desempate produce resultados que difieren entre ejecuciones o máquinas.
- **Deriva del índice incremental.** Los archivos eliminados permanecen en las listas de postings (las listas de documentos de cada palabra), o `avgdl` y `N` no se recalculan. Solo la prueba de propiedad incremental ≡ completa lo detecta de forma fiable.
- **Trampas de la fecha de modificación.** La resolución de las marcas de tiempo en algunos sistemas de archivos (la forma en que un sistema operativo almacena los archivos) es de 1–2 segundos; un archivo editado dos veces dentro de esa ventana puede no registrarse como modificado. Documenta cómo lo manejas (comparar también el tamaño, o calcular un hash del contenido).
- **APIs alucinadas.** Nombres de funciones u opciones de comandos que parecen plausibles pero que no existen en la versión de la biblioteca que fijaste (una biblioteca es código escrito por otras personas que tú invocas).
- **Suposiciones sobre la plataforma.** Separadores de ruta `/` escritos a mano, o suponer que el texto ya está en la forma NFC estándar de Unicode.

## Objetivos adicionales (hasta +10, con tope de 100)

- Lematización (p. ej., el algoritmo de Porter) como opción (un interruptor opcional de la línea de comandos), con pruebas que muestren qué consultas mejora y cuáles empeora.
- Consultas de frase (`"exact phrase"`) usando postings posicionales (entradas del índice que además registran en qué lugar del documento aparece cada palabra).
- Una opción `--explain` que imprima la contribución de BM25 de cada término para cada resultado.
- Coincidencia aproximada para términos mal escritos usando la distancia de edición (el número de cambios de una sola letra entre dos palabras), con un análisis de complejidad.
- Un pequeño conjunto de evaluación de relevancia (10 consultas con documentos relevantes etiquetados a mano), que informe de precision@5 (la proporción de los 5 primeros resultados que son relevantes) para TF-IDF frente a BM25 (dos fórmulas de ordenamiento).

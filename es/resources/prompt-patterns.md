# Patrones de prompts para agentes de programación

Un prompt (el texto que le das a una IA) dirigido a un agente de programación (una herramienta de IA que lee, edita y ejecuta código) es **una especificación más una orden de trabajo**. Estos patrones hacen precisas ambas cosas. Funcionan tanto con modelos locales pequeños (modelos de IA que ejecutas en tu propia computadora) como con grandes modelos de frontera (los modelos más capaces, alojados en la nube), aunque los modelos pequeños los necesitan más. Los términos están definidos en el [glosario](glossary.md). Contexto: [módulo 02](../modules/02-specifications/) y [módulo 03](../modules/03-how-llms-write-code/).

## Anatomía de una buena delegación

Toda solicitud no trivial debería cubrir estos seis puntos, aproximadamente en este orden:

1. **Objetivo:** qué y *por qué*, en una o dos frases.
2. **Contexto:** los archivos relevantes, las interfaces (las operaciones que ofrece un componente), las convenciones (los hábitos acordados por el equipo) y las restricciones. Señala archivos; no pegues todo el repositorio.
3. **Especificación:** entradas, salidas, comportamiento, manejo de errores, casos límite.
4. **Restricciones:** qué *no* hacer. Archivos que no se deben tocar, bibliotecas que no se deben usar, interfaces que no se deben cambiar.
5. **Verificación:** cómo se comprobará el éxito: pruebas que deben pasar, comandos que se deben ejecutar, criterios de aceptación.
6. **Forma de la salida:** qué debe devolver, por ejemplo un diff (las líneas modificadas), un plan, preguntas o un resumen de cambios y riesgos.

```text
Goal: Add incremental re-indexing to minisearch so re-runs only process changed files.

Context: Index building is in src/minisearch/index.py (build_index). Persistence
(saving to disk) is in store.py. Follow the existing style: type hints (labels
saying what kind of value each variable holds), no new dependencies.

Spec:
- A file is "changed" if its size or mtime (last-modified time) differs from the stored values.
- New files are added; deleted files are removed from all postings (the per-word lists of documents).
- N (document count), avgdl (average document length), and document frequencies
  (how many documents contain each word) must be recomputed so results are
  identical to a full rebuild.
- `--full` forces a full rebuild.

Constraints: Do not change the tokenizer (the code that splits text into words) or the on-disk format version without
asking. Do not modify tests in tests/test_bm25.py.

Verification: All existing tests pass. Add a test that applies a random sequence of
add/modify/delete operations and asserts (checks) that search results equal a full rebuild.

Output: First, a short plan listing the functions you'll change. Wait for my OK
before editing.
```

## Patrones

### 1. Plan antes que código

Pide un plan, revísalo y solo después aprueba la implementación. Los planes son baratos de corregir; el código no.

> «Antes de escribir código, enumera los archivos que cambiarás, las funciones que añadirás o modificarás y los supuestos que estás haciendo. No edites nada todavía».

**Por qué funciona:** los malentendidos salen a la luz en un párrafo y no en 300 líneas de código modificado.

### 2. Pide las ambigüedades

Haz que el modelo ataque tu especificación antes de implementarla.

> «Esta es mi especificación. Enumera cada ambigüedad o supuesto no declarado y, para cada una, da una entrada concreta con la que dos implementaciones razonables se comportarían de forma distinta».

### 3. Invariantes desde el principio

Enuncia los invariantes (propiedades que siempre deben cumplirse), no solo los pasos.

> «Invariante: un asiento nunca está en dos reservas temporales activas. Todo camino de código que cree una reserva debe preservarlo bajo solicitudes concurrentes (que llegan al mismo tiempo) de varios procesos (copias independientes del programa en ejecución). Explica qué mecanismo de la base de datos lo garantiza».

### 4. Primero la interfaz, después la implementación

Escribe o aprueba tú mismo las firmas (el nombre y las entradas de cada función), los tipos (qué clase de valor contiene cada uno) y los docstrings (los comentarios explicativos dentro de las funciones), y delega después los cuerpos (el código interior).

> «Implementa las funciones de `ranking.py` ajustándote exactamente a estas firmas y docstrings. No cambies las firmas».

### 5. Las pruebas como especificación (tú escribes los oráculos)

Dale al modelo tus pruebas que fallan (pruebas que fallan ahora porque la funcionalidad aún no está construida) y pídele que las haga pasar **sin modificarlas**.

> «tests/test_tokenizer.py contiene pruebas que fallan y que escribí yo. Haz que pasen cambiando únicamente src/minisearch/tokenize.py. Si crees que una prueba es incorrecta, detente y avísame; no la edites».

### 6. Porciones pequeñas

Una sola preocupación por solicitud. «Añade el endpoint de reserva» es una porción; «construye el servicio de venta de entradas» no lo es. Después de cada porción: revisa el diff, ejecuta las pruebas y haz commit (guarda una instantánea en git, la herramienta que registra el historial).

### 7. Limita el radio de impacto

> «Modifica solo archivos dentro de src/api/. No añadas dependencias (código externo del que depende el proyecto). No toques migrations/ (cambios de la base de datos hechos mediante scripts)».

Nombra explícitamente las acciones prohibidas: eliminar pruebas, cambiar interfaces públicas, añadir paquetes, ejecutar comandos destructivos.

### 8. Haz que muestre su evidencia

> «Después del cambio, ejecuta `pytest -q` (el comando que ejecuta las pruebas de Python en modo silencioso) y pega la salida completa. Enumera cualquier prueba que hayas omitido o modificado y explica por qué».

No aceptes «todas las pruebas pasan» como una afirmación; pide la salida y, preferiblemente, ejecútala tú mismo.

### 9. Pasada de revisión adversaria

Usa una sesión nueva (una conversación nueva que no ha visto la discusión anterior) como revisora.

> «Revisa este diff en busca de errores de corrección, concurrencia y seguridad. Asume que tiene al menos un error grave. Para cada hallazgo, da la entrada o el entrelazado (el orden concreto en que se ejecutan pasos simultáneos) que lo desencadena».

Una sesión nueva evita que el modelo defienda el código que acaba de escribir.

### 10. Explicación de vuelta

> «Explica, paso a paso, qué ocurre cuando dos solicitudes llaman a `create_hold` para el mismo asiento en el mismo instante».

Si la explicación es vaga o contradice el código, has encontrado algo que investigar. Úsalo con código que no escribiste y que aún no entiendes.

### 11. Archivo de convenciones persistente

Mantén un `CONVENTIONS.md` (o el archivo de contexto equivalente de tu agente) en el repositorio (la carpeta del proyecto gestionada por git) con las reglas del proyecto: versión del lenguaje, estilo, comandos de prueba y patrones prohibidos (p. ej., «nunca uses pickle», un formato de almacenamiento arriesgado de Python; «el dinero se expresa en centavos enteros»; «escucha en 127.0.0.1», es decir, acepta conexiones solo desde esta computadora). Indícale al agente que lo lea en cada sesión.

### 12. Reproduce antes de corregir

> «Aquí hay un informe de error. Primero escribe una prueba que falle y lo reproduzca. Muéstrame la salida del fallo. Después corrígelo».

Esto convierte el «creo que lo arreglé» en evidencia.

## Antipatrones

| Antipatrón | Ejemplo | Por qué falla | En su lugar |
|---|---|---|---|
| **El deseo** | «Haz una aplicación de venta de entradas». | Cada decisión se deja a los valores por defecto del modelo. | Especificación (descripción precisa del comportamiento requerido) + porciones (patrones 1, 6). |
| **La corrección vaga** | «Está roto, arréglalo». | El modelo adivina el problema y a menudo «arregla» otra cosa. | Da el error, la entrada y lo esperado frente a lo obtenido (patrón 12). |
| **Que se califique a sí mismo** | «Escribe el código y las pruebas». | Las pruebas codifican los errores del código como comportamiento esperado. | Tú escribes o apruebas los oráculos (patrón 5). |
| **Volcado de contexto** | Pegar 20 archivos «por si acaso». | Los detalles relevantes se diluyen (el modelo solo puede atender bien a una cantidad limitada de texto); los modelos pequeños pierden el hilo. | Señala los pocos archivos e interfaces relevantes. |
| **Escasez de contexto** | «Añade un campo al modelo de usuario» sin mostrar el esquema (la estructura de los datos almacenados). | El modelo inventa un esquema. | Muestra el modelo real y las convenciones de migración. |
| **Chat interminable** | Una sola sesión de 200 mensajes para todo un proyecto. | Las instrucciones iniciales salen del contexto o se sobrescriben. | Sesiones nuevas por porción; reglas duraderas en un archivo de convenciones. |
| **Aceptar el «listo»** | «¡Listo! Todas las pruebas pasan». | Los modelos afirman éxitos que no ocurrieron. | Ejecútalo tú mismo (patrón 8). |
| **Pelear en círculos** | Pedir la misma corrección cinco veces. | El modelo está atascado en el mismo planteamiento erróneo. | Da un paso atrás: añade una prueba que falle, replantea el problema o corrígelo a mano. |
| **Secretos en los prompts** | Pegar un `.env` (un archivo de contraseñas y ajustes) para «ayudar a depurar». | Los secretos salen de tu control. | Oculta los valores; usa marcadores de posición. |
| **Autonomía sin límites** | El agente ejecuta `rm` (borrar), instala paquetes y hace push (sube sus cambios) sin supervisión. | Acciones destructivas o inseguras sin revisión. | Modo de aprobación (el agente pregunta primero), ramas, sandboxes (entornos aislados; consulta la [configuración](../setup/)). |

## Cuándo dejar de delegar

Escríbelo tú, o al menos a mano con explicaciones de la IA, cuando:

- El cambio es una corrección de una línea que ya entiendes.
- Has delegado la misma tarea tres veces sin éxito.
- La tarea es el oráculo (la fuente de verdad): valores esperados de las pruebas, una decisión de seguridad, un SLO (objetivo de fiabilidad).
- No puedes explicar lo que produjo la IA. Apréndelo primero.

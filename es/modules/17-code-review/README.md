# Módulo 17: Revisión de código

> **Diapositivas:** [presentación de la clase](../../slides/17-code-review/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** las partes de inspección de código y revisión entre pares de un curso de ingeniería de software. La mayoría de los planes de estudio de informática apenas enseñan la revisión, aunque es una de las cosas que más hacen los ingenieros cada día.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 05 Fundamentos de pruebas, 11 Concurrencia, 13–16.

## Por qué importa

La **revisión de código** consiste en que una persona distinta del autor lea un cambio propuesto al código y decida si es lo bastante bueno para aceptarlo. En un flujo de trabajo asistido por IA, **es el lugar donde de verdad se aplica el criterio de ingeniería.** La IA escribe el diff (la lista de las líneas exactas que se quitaron y se agregaron; Herramientas T1) y tú decides si se publica. Todo lo demás de este curso (complejidad, concurrencia, bases de datos, contratos de API, seguridad) aparece como una sola pregunta: *¿lo detectarías en la revisión?*

Los diffs generados por IA hacen la revisión más difícil de maneras concretas. Son más grandes, porque generar código es barato. Se ven pulidos: formato uniforme, comentarios seguros de sí mismos, pruebas que pasan. Y sus errores suelen estar en lo que *falta*: una ruta de error omitida, un candado ausente o una prueba que no verifica nada. Quienes revisan y solo ojean código pulido terminan aprobando errores. La investigación sobre la revisión de código hecha por personas lleva tiempo mostrando que la detección de defectos cae bruscamente cuando quien revisa pasa de unos pocos cientos de líneas en una sola sesión, y la IA facilita producir diffs mucho más grandes que eso.

**Términos clave.** Un **PR** (pull request, solicitud de extracción) es una propuesta para fusionar un conjunto de cambios en el código principal, con una descripción y un lugar donde los revisores comentan. **Fusionar** (merge) es aceptar esos cambios en el código principal. Un **commit** es un lote de cambios guardado y etiquetado. Un **linter** es una herramienta que señala automáticamente código sospechoso o con mal estilo, y un **formateador** reescribe el código con un diseño uniforme. (Todo esto se cubre en el Herramientas T1 y el Módulo 04.)

Este módulo enseña un proceso de revisión sistemático, una lista de verificación priorizada, los síntomas típicos del código escrito por IA y cómo redactar comentarios de revisión que logren que los problemas se corrijan, ya sea que el autor sea una persona del equipo o un agente.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Explicar** los propósitos de la revisión de código (defectos, diseño, transferencia de conocimiento, estándares) y qué se le da mal detectar.
- **Aplicar** un proceso de revisión estructurado: entender la intención, comprobar el diseño y luego verificar los detalles, priorizando por riesgo.
- **Detectar** defectos de corrección, concurrencia, seguridad, rendimiento y calidad de las pruebas en diffs, incluidos los síntomas propios de la IA.
- **Evaluar** si las pruebas de un diff verifican realmente el comportamiento que se declara.
- **Escribir** comentarios de revisión específicos, accionables y etiquetados por gravedad.
- **Acotar** los cambios en unidades revisables y dirigir a una IA para que divida los diffs grandes.
- **Usar** la IA como asistente de revisión sin apoyarse en ella como revisora responsable.

## Conceptos fundamentales

### 1. Para qué sirve la revisión

La revisión de código cumple varios propósitos, en orden aproximado de valor:

1. **Detectar defectos** antes de que lleguen a los usuarios, sobre todo errores de lógica, de casos límite y de integración que las pruebas no vieron.
2. **Mantener coherente el diseño**, para que la base de código no se deteriore un cambio plausible a la vez (Módulo 13).
3. **Difundir conocimiento**, para que más de una persona entienda cada parte del sistema.
4. **Hacer cumplir los estándares:** seguridad, observabilidad y cobertura de pruebas.

La revisión es **mala** para encontrar problemas que exigen ejecutar el código, como el rendimiento bajo carga, las condiciones de carrera poco frecuentes (errores que solo aparecen cuando dos cosas ocurren casi al mismo instante; Módulo 11) y los fallos de integración entre servicios (programas separados que deben funcionar juntos). Para eso están las pruebas, las pruebas de carga (pruebas que envían mucho tráfico simulado) y los despliegues escalonados (publicar un cambio primero para unos pocos usuarios y luego para más). La revisión es **buena** para notar lo que falta y para preguntar «¿qué pasa si…?».

### 2. El problema del tamaño

La eficacia para encontrar defectos cae a medida que crece el diff: una persona puede examinar con cuidado unos pocos cientos de líneas en una hora, y la atención se desvanece mucho antes en los diffs grandes. Reglas prácticas:

- **Apunta a diffs de menos de ~400 líneas modificadas**, cada uno dedicado a una sola cosa.
- **Separa los cambios mecánicos** (renombrados, formato, movimientos de código) de los cambios de lógica, en commits o PRs distintos.
- **Apila los cambios:** migración de esquema (un cambio con script en la estructura de la base de datos; Módulo 15) → capa de acceso a datos (el código que habla con la base de datos) → endpoint (una URL a la que un programa puede llamar; Módulo 16) → interfaz de usuario (UI), cada uno revisado por separado.

Cuando un agente de IA produce un diff de 2,000 líneas, la respuesta correcta normalmente *no* es revisar las 2,000 líneas. Devuélvelo: *"Split this into a series of commits: (1) schema migration only, (2) repository functions with tests, (3) endpoint with tests. Each must pass tests on its own."*

### 3. Un proceso de revisión

Revisa en pasadas, de arriba abajo. Detenerte ante un problema de diseño en la pasada 2 te ahorra criticar detalles de código que de todos modos se va a reescribir.

**Pasada 1: Intención (2–5 minutos).**
- Lee la descripción del PR y la incidencia o especificación enlazada. ¿Qué se supone que hace este cambio y por qué?
- Si no puedes saberlo, detente y pregunta. Un PR sin un propósito claro no se puede revisar.
- Mira la forma del diff: ¿qué archivos cambiaron? ¿Hay algo sorprendente, como un lockfile (un archivo que registra la versión exacta de cada biblioteca que usa el proyecto), una configuración de CI (ajustes del servidor que compila y prueba automáticamente), una migración o una prueba eliminada?

**Pasada 2: Diseño.**
- ¿Es este el enfoque correcto? ¿Encaja con los patrones existentes o reinventa algo que ya existe?
- ¿Se respetan los límites entre módulos? ¿Introduce un acoplamiento nuevo (partes del código que ahora dependen estrechamente unas de otras)?
- ¿Cambia algún contrato (API, esquema, formato de evento, configuración)? Si es así, ¿es retrocompatible?

**Pasada 3: Corrección, según el riesgo.**
Lee con más cuidado el código de mayor riesgo: todo lo que toque dinero, autenticación, concurrencia, borrado de datos, migraciones o entrada externa. Para cada función, pregúntate:
- ¿Cuáles son las entradas, incluidas las vacías, enormes, mal formadas, concurrentes y duplicadas?
- ¿Qué ocurre en cada ruta de error? ¿Cada excepción se maneja o se propaga a propósito?
- ¿Qué estado cambia y ese cambio es atómico (todo o nada, nunca a medias)?
- ¿Qué *no* escribió el autor que debería estar ahí?

**Pasada 4: Pruebas.**
- ¿Existen pruebas para el comportamiento nuevo y para los casos límite que pensaste en la pasada 3?
- ¿Fallarían estas pruebas si el código estuviera mal? (Muta mentalmente el código: haz un pequeño cambio deliberado, como cambiar un `<` por `<=` o borrar una línea. ¿Lo detectaría alguna prueba?)
- ¿Se modificó o se eliminó alguna prueba existente? ¿Por qué?

**Pasada 5: Operabilidad y pulido.**
- ¿Los registros (logs), las métricas y los mensajes de error son útiles para depurar problemas en producción (problemas en el sistema real que usa la gente; Módulo 19)?
- Nombres, legibilidad y comentarios. Es la prioridad más baja y en gran parte es trabajo del formateador y del linter.

**Ejecuta el código** cuando importe: haz checkout de la rama (cambia tu copia del proyecto a la línea de cambios del autor), ejecuta las pruebas y prueba el caso límite del que no estés seguro. Leer no es verificar.

### 4. Una lista de verificación priorizada

Úsala como punto de partida. Los Módulos 13–16 y 18–19 tienen listas específicas por tema para profundizar. P0 es la prioridad más urgente y P3 la menos urgente. Términos que aparecen en la tabla: *consultas parametrizadas* (Módulo 18: enviar por separado el comando SQL y los valores del usuario), *restricciones* (reglas de la base de datos como «este valor es único»; Módulo 15), *comprobar y luego actuar* (check-then-act: comprobar una condición y actuar en función de ella, cuando otra cosa puede cambiarla entretanto; Módulo 11) y *consultas N+1* (ejecutar una consulta a la base de datos por cada elemento dentro de un bucle, en lugar de una sola consulta para todos).

| Prioridad | Área | Preguntas |
|---|---|---|
| **P0** | Seguridad | ¿Se valida la entrada no confiable? ¿Las consultas están parametrizadas? ¿Se comprueba la autorización sobre *este* recurso para *este* usuario? ¿Los secretos están fuera del código y de los registros? |
| **P0** | Integridad de datos | ¿Los cambios de estado son atómicos? ¿Hay restricciones? ¿La migración es segura y reversible? ¿Hay riesgo de pérdida de datos? |
| **P0** | Concurrencia | ¿Estado compartido, comprobar y luego actuar, orden de adquisición de candados? ¿Qué pasa con dos solicitudes simultáneas? |
| **P1** | Corrección | ¿Casos límite, errores por uno, nulos/vacíos, rutas de error, zonas horarias, redondeo, unidades? |
| **P1** | Contratos | ¿Los cambios de API, esquema o eventos son retrocompatibles? |
| **P1** | Pruebas | ¿Prueban el comportamiento, cubren los casos límite y fallan cuando el código está mal? |
| **P2** | Fiabilidad | ¿Hay tiempos de espera en las llamadas de red? ¿Los reintentos son seguros (idempotentes) y acotados? ¿Los fallos se registran con contexto? |
| **P2** | Rendimiento | ¿Consultas N+1, bucles o listas sin límite, índices faltantes, trabajo dentro de bucles críticos? |
| **P2** | Diseño | ¿Duplica código existente? ¿Genera acoplamiento nuevo? ¿Están justificadas las abstracciones? |
| **P3** | Legibilidad | ¿Nombres, estructura, comentarios que explican el porqué? |

### 5. Síntomas del código escrito por IA

Los diffs de IA tienen una huella característica. Aprende a reconocerla:

- **APIs plausibles pero inexistentes:** un método o una opción de biblioteca que no existe, o que existe en otra versión. *Comprueba: ¿se ejecuta? ¿La versión de la dependencia está fijada y la llamada está documentada?*
- **Excepciones tragadas:** `except Exception: pass` (en Python, «captura cualquier error e ignóralo en silencio»), o capturar un error y devolver un valor predeterminado que oculta el fallo.
- **Cambios demasiado amplios:** ediciones en archivos no relacionados, «mejoras» que nadie pidió, reformateo de código que no se tocó.
- **Pruebas que reflejan la implementación:** pruebas que recalculan el valor esperado con la misma lógica que el código, o que usan tantos mocks (objetos falsos que sustituyen a los reales) que no se prueba nada real.
- **Pruebas debilitadas para que pasen:** aserciones relajadas, valores esperados cambiados, pruebas marcadas como omitidas (skip) o con `@pytest.mark.xfail` agregado (marcadores de pytest para «no ejecutes esta prueba» y «se espera que esta prueba falle»). **Mira siempre con atención los diffs de las pruebas.**
- **Lógica solo para el camino feliz:** sin manejo de entradas vacías, tiempos de espera, fallos parciales ni llamadas concurrentes.
- **Valores fijos en el código que deberían ser configuración** (ajustes guardados fuera del código para poder cambiarlos sin editarlo): URLs, credenciales, límites, datos de prueba «temporales».
- **Comentarios seguros de sí mismos pero erróneos:** un docstring (el texto explicativo al inicio de una función) que afirma «thread-safe» (seguro para usarse desde varios hilos a la vez; Módulo 11) u «O(1)» (tiempo constante sin importar el tamaño de la entrada; Módulo 06) sin justificarlo, o que describe lo que el código *debía* hacer.
- **Proliferación de dependencias:** un paquete nuevo agregado para una tarea de una línea. *Comprueba su licencia, su estado de mantenimiento y que el nombre sea real; el typosquatting (publicar un paquete malicioso con un nombre que está a una errata de distancia de uno popular) es frecuente (Módulo 18).*
- **Funciones auxiliares duplicadas:** la reimplementación de algo que ya está en la base de código.
- **Éxito alucinado:** la descripción del PR dice «se agregaron pruebas para X» o «se manejó el caso de error», pero el diff no las contiene. **Verifica cada afirmación de la descripción contra el diff.**

### 6. Revisar las pruebas

Las pruebas merecen el mismo escrutinio que el código, porque una mala prueba da falsa confianza.

```python
# Looks like a test, but tests nothing meaningful
def test_book_seats():
    service = BookingService(repo=MagicMock(), payments=MagicMock())
    result = service.book(user_id=1, event_id=7, qty=2)
    assert result is not None
```

Problemas: todos los colaboradores están reemplazados por mocks, así que no se ejercita la lógica real; la aserción pasaría con casi cualquier valor de retorno; no hay ningún caso límite ni comprobación de efectos secundarios (¿se reservaron los asientos? ¿se cobró el monto correcto?).

Pregunta esto de cada prueba:

- **¿Fallaría si el comportamiento se rompiera?** Aplica mentalmente una mutación al código.
- **¿Comprueba los resultados** (valores devueltos, estado persistido, eventos emitidos) y no solo que «no hay excepción»?
- **¿El valor esperado es independiente** de la implementación (un literal, o calculado con un método más simple)?
- **¿Es determinista** (sin reloj real, valores aleatorios, red ni suposiciones sobre el orden)?
- **¿Su nombre dice qué comportamiento se verifica?**

Las herramientas de pruebas de mutación (`mutmut` para Python, Stryker para JS/TS) hacen automáticamente muchos cambios pequeños y deliberados en el código e informan de cuáles no detecta ninguna prueba, lo que responde a la pregunta «¿fallaría?» (Módulo 05).

### 7. Escribir comentarios de revisión

Un buen comentario es **específico, explica el porqué, propone una dirección e indica la gravedad.** Las etiquetas convencionales ayudan, sobre todo con agentes (programas de IA que ejecutan acciones por su cuenta, como editar archivos):

- **`blocking:`** debe corregirse antes de fusionar (error, problema de seguridad, riesgo para los datos).
- **`suggestion:`** mejoraría el cambio, pero decide el autor.
- **`question:`** necesitas entender algo antes de poder juzgar.
- **`nit:`** pulido menor; nunca bloquea.

| Comentario débil | Comentario sólido |
|---|---|
| «Esto parece incorrecto.» | «**blocking:** Dos solicitudes concurrentes pueden pasar ambas la comprobación `remaining >= qty` de la línea 42 antes de que cualquiera actualice, lo que genera sobreventa. ¿Podemos convertirlo en un único `UPDATE ... WHERE seats_sold + qty <= capacity` condicional (un solo comando de base de datos que modifica la fila solo si se cumple la condición) y comprobar el número de filas afectadas?» |
| «Agrega pruebas.» | «**blocking:** No hay ninguna prueba para confirmar una reserva retenida que ya expiró. Agrega una con el reloj falso (un sustituto de prueba del reloj real) fijado exactamente en `hold_until`; creo que el `<` de la línea 88 debería ser `<=`.» |
| «¿Por qué?» | «**question:** ¿Por qué se captura `Exception` aquí en lugar de `PaymentDeclined`? Capturarlo todo también ocultaría los tiempos de espera agotados, que queremos reintentar.» |
| «Cambia el nombre.» | «**nit:** Cambiar `data` por `pending_bookings` haría el bucle más fácil de seguir.» |

Revisa el código, no a la persona. Con autores de IA, los mismos comentarios sirven también como prompts precisos: pégalos en el agente como instrucciones.

### 8. La IA como asistente de revisión

La IA puede ser una *segunda* revisora útil:

- Pídele que explique un diff desconocido o que liste los cambios de comportamiento en una refactorización.
- Hazle preguntas concretas: *"List every way this function could fail with concurrent callers."* *"Which inputs would make this raise?"*
- Úsala para generar casos de prueba adversariales, que luego ejecutas tú.

Sus límites: produce falsos positivos (afirmaciones seguras sobre errores que no existen), pierde el contexto que está fuera del diff y revisa el código escrito por IA con los mismos puntos ciegos que lo produjeron. **Verifica cada afirmación de una revisión de IA** leyendo el código o ejecutando una prueba, y nunca consideres «lo revisó la IA» como una aprobación. La persona revisora responsable es dueña de la decisión.

### 9. La revisión desde el lado del autor

También enviarás código (escrito por ti o por tu agente) para que otras personas lo revisen. Facilita el trabajo de quien revisa:

- **Revisa primero tu propio diff**, por completo, antes de pedírselo a nadie más. Con código escrito por IA esto no es opcional: tú eres la primera persona revisora.
- Escribe una descripción del PR que cubra **qué** cambió, **por qué**, **cómo se probó** y **qué deben mirar con más atención los revisores**.
- Mantenlo pequeño y enfocado. Separa las refactorizaciones de los cambios de comportamiento.
- Responde a cada comentario: corrígelo o explica por qué no. No ignores comentarios en silencio.

Una plantilla de descripción de PR:

(Markdown es un formato de texto simple en el que `##` crea un encabezado y `-` crea una viñeta. La línea `POST /v1/...` de abajo nombra un endpoint de API; las «claves de idempotencia» son del Módulo 16.)

```markdown
## What
Adds idempotency keys to POST /v1/events/{id}/bookings.

## Why
Clients retry on timeout, which created duplicate bookings (issue #41).

## How
- New idempotency_keys table (migration 0007, additive only).
- Key insert and booking creation share one transaction.

## Testing
- Unit: same key twice, same key + different body, different users same key.
- Concurrency: 20 parallel requests with one key → 1 booking.

## Review focus
Transaction boundaries in `create_booking` (bookings.py:60–110).
```

## Qué omitimos (y por qué)

- **Métodos formales de inspección** (inspecciones de Fagan, roles como moderador y escriba). Son pesados; los equipos modernos usan una revisión ligera basada en herramientas.
- **Detalles de cada herramienta de revisión.** GitHub, GitLab (sitios web que alojan código y sus revisiones), Gerrit y las herramientas internas difieren en la interfaz, no en lo que hace buena a una revisión.
- **Debates de estilo.** Los formateadores y los linters los resuelven; las personas no deberían gastar tiempo de revisión en ellos.

## Cómo se equivoca la IA

Cuando la IA es la **autora**:

| Modo de fallo | Detección |
|---|---|
| La descripción del PR declara trabajo que el diff no contiene | Comprueba cada afirmación contra el diff |
| Pruebas editadas u omitidas para que la suite pase | Lee primero cada cambio en archivos de pruebas; señala todo `skip`/`xfail` nuevo |
| Cambios no solicitados en archivos no relacionados | Revisa la lista de archivos en la pasada 1 |
| Falta de manejo de errores, de control de concurrencia (evitar que operaciones simultáneas interfieran entre sí) o de validación (comprobar que la entrada es aceptable) | Pasada 3: pregunta «¿qué falta?» |
| APIs inexistentes o versiones de biblioteca equivocadas | Ejecútalo; consulta la documentación y las versiones fijadas |

Cuando la IA es la **revisora**:

| Modo de fallo | Detección |
|---|---|
| Falsos positivos seguros de sí mismos («esto causará un puntero nulo…») | Verifica leyendo el código o escribiendo una prueba que falle |
| Pasa por alto problemas que requieren contexto fuera del diff | Dale los archivos relevantes; no supongas que los cubrió |
| Se centra en detalles de estilo y pierde el error real | Haz preguntas dirigidas por área de riesgo |
| Aprueba su propio razonamiento | No hagas que la misma sesión revise el código que escribió |

## Laboratorios (LLM de código abierto)

Los materiales del laboratorio están en [`lab/`](lab/). Cada archivo `prNN-*.md` es un pull request: una descripción y un diff. En un diff, las líneas que empiezan con `-` se eliminaron, las que empiezan con `+` se agregaron y las que no tienen marca son contexto sin cambios. Cada uno contiene defectos sembrados (plantados deliberadamente). **No abras [`lab/ANSWER_KEY.md`](lab/ANSWER_KEY.md) hasta que hayas entregado tu revisión.**

### Laboratorio 17.1: Revisión humana, calibrada

- **Objetivo:** Medir tu propia eficacia como revisor o revisora.
- **Preparación:** Sin IA en los pasos 1–2.
- **Pasos:**
  1. Revisa [`pr01-booking-endpoint.md`](lab/pr01-booking-endpoint.md) y [`pr02-refund-job.md`](lab/pr02-refund-job.md) con el proceso de cinco pasadas. Cronométrate. Escribe cada hallazgo como un comentario de revisión etiquetado (`blocking`, `suggestion`, `question`, `nit`), con referencias a las líneas.
  2. Compáralo con la clave de respuestas. Calcula tu **exhaustividad** (recall: defectos sembrados encontrados ÷ total sembrado, es decir, cuánto detectaste) y tu **precisión** (problemas reales ÷ problemas que planteaste, es decir, qué parte de lo que dijiste era correcta).
  3. Por cada defecto que pasaste por alto, escribe una frase sobre qué pregunta de la lista de verificación lo habría detectado.
- **Entregable:** Tus comentarios de revisión, el tiempo empleado, la exhaustividad y la precisión, y el análisis de lo que se te escapó.

### Laboratorio 17.2: La IA como segunda revisora

- **Objetivo:** Descubrir qué detecta un modelo abierto y qué se inventa.
- **Preparación:** Un modelo pequeño y el modelo más grande que puedas ejecutar (modelos que se ejecutan localmente en tu máquina; ver Módulo 03).
- **Pasos:**
  1. Entrega a cada modelo [`pr03-search-cache.md`](lab/pr03-search-cache.md) con un prompt genérico: *"Review this pull request."* Registra cada hallazgo.
  2. Repite con prompts dirigidos, uno por área de riesgo: *"Focusing only on concurrency, list every problem with concurrent callers."* Luego seguridad y después pruebas. (Un prompt es la instrucción de texto que le das al modelo.)
  3. Antes de consultar la clave, verifica tú mismo cada hallazgo de la IA: ¿real, falso positivo o poco claro? Para al menos dos, escribe una prueba que demuestre el error o que muestre que no lo es.
  4. Puntúa cada modelo y cada estilo de prompt frente a la clave de respuestas (exhaustividad y precisión). Después haz tu propia revisión y combina los hallazgos.
- **Qué observar:** Los prompts genéricos suelen dar comentarios de estilo más unos pocos problemas reales. Los prompts dirigidos mejoran la exhaustividad, pero los falsos positivos persisten. Los falsos positivos del modelo pequeño suelen expresarse con la misma seguridad que sus hallazgos reales.
- **Entregable:** Una tabla de modelo × estilo de prompt × exhaustividad × precisión, además de tus notas de verificación.

### Laboratorio 17.3: Revisa tu código de P2 y hazlo revisable

- **Objetivo:** Aplicar la práctica de revisión a tu propio proyecto.
- **Pasos:**
  1. Elige tu cambio más grande de P2 hasta ahora. Si pasa de 400 líneas, haz que el agente lo divida en una pila de commits enfocados, cada uno con las pruebas en verde.
  2. Escribe una descripción del PR con la plantilla de la sección 9.
  3. Intercambia PRs con un compañero o compañera y revisen mutuamente el trabajo con el proceso de cinco pasadas. Después, cada uno ejecuta una pasada de revisión con IA dirigida y verifica sus hallazgos.
  4. Atiende todos los comentarios blocking.
- **Entregable:** La descripción del PR, el hilo de revisión y una lista de las correcciones realizadas.

## Lista de verificación para revisión

- [ ] Entiendo qué se supone que hace este cambio y por qué.
- [ ] El diff está enfocado, tiene un tamaño revisable y no contiene cambios no relacionados.
- [ ] El enfoque encaja con el diseño existente y no duplica código existente.
- [ ] Los contratos (API, esquema, eventos, configuración) no cambian o cambian de forma compatible.
- [ ] Seguridad: entrada validada, consultas parametrizadas, autorización comprobada, sin secretos.
- [ ] Datos y concurrencia: los cambios de estado son atómicos; los llamadores concurrentes son seguros.
- [ ] Las rutas de error se manejan de forma deliberada, sin excepciones tragadas.
- [ ] Las pruebas cubren el comportamiento nuevo y los casos límite, y fallarían si el código estuviera mal.
- [ ] Ninguna prueba se debilitó, se omitió o se eliminó sin justificación.
- [ ] Cada afirmación de la descripción del PR se refleja en el diff.
- [ ] Las llamadas de red tienen tiempo de espera; los reintentos están acotados y son seguros.
- [ ] Ejecuté el código o las pruebas para todo aquello de lo que no estaba seguro.

## Ejercicios

1. **Propósito.** Nombra dos tipos de defectos que la revisión de código detecta de forma fiable y dos que de forma fiable no detecta, e indica qué detecta estos últimos.
2. **Orden de las pasadas.** Explica por qué la revisión del diseño va antes que la revisión de la corrección línea por línea. Da un ejemplo en el que invertir el orden desperdicia esfuerzo.
3. **Reescribe el comentario.** Convierte cinco comentarios de revisión vagos en comentarios específicos, etiquetados y accionables.
4. **¿Esta prueba prueba algo?** Para seis pruebas cortas, indica si cada una fallaría si el código bajo prueba tuviera un error determinado, y corrige las que no.
5. **Detecta el debilitamiento.** Dado el diff de un archivo de pruebas, identifica cada cambio que hace menos estricta la suite de pruebas.
6. **Afirmaciones frente al diff.** Dada la descripción de un PR y su diff, enumera cada afirmación que el diff no respalda.
7. **Divídelo.** Dado el resumen de un PR de 1,500 líneas (migración, cambios de modelos, tres endpoints, un módulo renombrado, cambios de formato), propón una secuencia de PRs más pequeños y el orden en que fusionarlos.
8. ★ **Revisión cronometrada.** Revisa un diff de 150 líneas en 20 minutos, sin IA. Encuentra al menos cuatro de los seis defectos sembrados.
9. ★ **Verifica a la IA revisora.** Dada una revisión de IA con ocho hallazgos sobre un diff proporcionado, clasifica cada uno como verdadero o falso positivo, con justificación.

## Ideas clave

- En el desarrollo asistido por IA, la revisión es donde se aplica el criterio de ingeniería. Eres responsable de lo que apruebas.
- Mantén los diffs pequeños y enfocados. Devuelve los diffs de IA demasiado grandes para que los dividan.
- Revisa por pasadas: intención, diseño, corrección según el riesgo, pruebas y, al final, pulido.
- Fíjate sobre todo en lo que falta: rutas de error, control de concurrencia, validación, pruebas de casos límite.
- Examina con cuidado los cambios en las pruebas y comprueba que cada afirmación de la descripción esté en el diff.
- Escribe comentarios específicos, etiquetados y accionables. También funcionan como prompts para los agentes.
- Usa la IA como segunda revisora con preguntas dirigidas y verifica todo lo que afirme.

## Lecturas adicionales

- Google Engineering Practices, ["How to do a code review"](https://google.github.io/eng-practices/review/reviewer/) y ["The CL author's guide"](https://google.github.io/eng-practices/review/developer/).
- Alberto Bacchelli y Christian Bird, "Expectations, Outcomes, and Challenges of Modern Code Review," ICSE 2013.
- SmartBear / Cisco, "Best Kept Secrets of Peer Code Review" (Jason Cohen, 2006). La fuente de los hallazgos, muy citados, sobre tamaño y ritmo de revisión.
- [Conventional Comments](https://conventionalcomments.org/). Un esquema de etiquetado para comentarios de revisión.
- *Software Engineering at Google* (Winters, Manshreck, Wright, 2020), capítulo 9, «Code Review».

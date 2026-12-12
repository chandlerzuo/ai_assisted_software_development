# Módulo 13: Calidad del código y modularidad

> **Diapositivas:** [presentación de la clase](../../slides/13-code-quality-and-modularity/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** las partes de «estilo, descomposición y refactorización» de CS1/CS2 y de un curso introductorio de ingeniería de software; el material de refactorización de *Refactoring* (Fowler) y de *A Philosophy of Software Design* (Ousterhout).
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 01 Lectura de programas, 04 Herramientas del oficio, 05 Fundamentos de las pruebas, P1.

## Por qué importa

Un agente de programación con IA puede producir mil líneas que funcionan en unos pocos minutos. Seis semanas después, alguien pide un cambio pequeño, como «permitir reembolsos en eventos a los que se asistió parcialmente», y nadie puede hacerlo con seguridad, ni siquiera el agente. La lógica de reembolsos está copiada en cuatro lugares, cada uno ligeramente distinto. Una sola función de 400 líneas mezcla el análisis de solicitudes HTTP (leer las solicitudes web entrantes, Módulo 12), el cálculo de precios, las escrituras en la base de datos (guardar datos de forma permanente, Módulo 15) y el correo electrónico. Cada cambio rompe algo que no tiene relación.

La calidad del código no es una cuestión estética. Es el **costo del siguiente cambio**. El código se lee y se modifica mucho más a menudo de lo que se escribe, y cuando la IA escribe la mayor parte, *leer y modificar* es casi todo lo que les queda a las personas. El código que es difícil de entender para una persona también es difícil de modificar correctamente para una IA: el modelo solo ve una parte de la base de código (el conjunto completo del código fuente de un proyecto) a la vez (Módulo 03), de modo que el código enredado, con dependencias ocultas, lleva a ediciones que son plausibles localmente y erróneas globalmente.

**Términos clave.** *Refactorizar* significa reorganizar el código sin cambiar lo que hace. Una *función* es un bloque de código con nombre y reutilizable. Un *módulo* es una unidad de código con un límite claro, como un archivo. Una *prueba* es un programa pequeño que comprueba que el código da el resultado esperado (Módulo 05). Un *code smell* (olor a código) es una señal superficial de que el código puede ser difícil de cambiar.

Tu tarea en este módulo es aprender a reconocer el código que será costoso de cambiar, describir *por qué* con precisión y dirigir a una IA para que lo reestructure de forma segura, usando las pruebas como red de seguridad.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado podrá:

- **Explicar** la complejidad en los términos de Ousterhout (amplificación del cambio, carga cognitiva, incógnitas desconocidas) y relacionar cada una con características concretas del código.
- **Identificar** los code smells comunes (funciones largas, duplicación, envidia de características, obsesión por los primitivos, cirugía de escopeta, argumentos bandera, anidamiento profundo) en el código generado por IA.
- **Evaluar** los límites de un módulo usando la cohesión, el acoplamiento y el criterio del «módulo profundo».
- **Elegir** nombres, firmas de funciones y estilos de manejo de errores que hagan evidente la intención.
- **Planificar** una refactorización como una secuencia de pasos pequeños que preservan el comportamiento, cada uno verificado con pruebas.
- **Dirigir** a un agente de IA para que haga una refactorización sin cambiar el comportamiento, y **verificar** que no lo cambió.
- **Distinguir** la refactorización (cambia la estructura, se preserva el comportamiento) de la reescritura, y saber cuándo se justifica cada una.

## Conceptos principales

### 1. Qué significa «complejidad»

John Ousterhout define la complejidad como *todo aquello de la estructura de un sistema que lo hace difícil de entender y de modificar*. Se manifiesta de tres maneras:

| Síntoma | Cómo se ve | Ejemplo |
|---|---|---|
| **Amplificación del cambio** | Un cambio simple requiere ediciones en muchos lugares | La comisión del servicio de entradas (`0.05`) está escrita directamente en nueve archivos |
| **Carga cognitiva** | Tienes que tener muchas cosas en la cabeza para cambiar algo con seguridad | Para cambiar los precios debes saber que `process()` modifica una caché global que `render()` lee más tarde |
| **Incógnitas desconocidas** | No es evidente qué necesitas saber o cambiar | Cambiar un formato de fecha rompe un informe nocturno que no tiene relación y que analiza la línea del registro |

Las incógnitas desconocidas son lo peor. Con las dos primeras, al menos conoces el costo de antemano.

La complejidad es **incremental**: ningún commit por sí solo vuelve inmantenible una base de código. Los agentes de IA aceleran el proceso, porque cada cambio es pequeño, plausible y se revisa por separado, mientras la estructura general se deteriora sin que nadie lo note. Alguien tiene que mirar el conjunto.

### 2. Legibilidad al nivel de línea y de función

**Los nombres llevan la mayor parte del significado.** Compara:

```python
def calc(d, f):
    t = 0
    for x in d:
        if x[2] and not f:
            t += x[1] * 1.08
        else:
            t += x[1]
    return t
```

```python
SALES_TAX_RATE = 0.08

def order_total(line_items: list[LineItem], tax_exempt: bool) -> Decimal:
    total = Decimal("0")
    for item in line_items:
        if item.taxable and not tax_exempt:
            total += item.price * (1 + Decimal(SALES_TAX_RATE))
        else:
            total += item.price
    return total
```

La segunda versión tiene el mismo comportamiento y la misma forma, pero ahora quien la lee puede contrastarla con los requisitos. (También deja al descubierto un error que la primera ocultaba: el dinero como números de punto flotante. Módulo 09.)

Pautas que se sostienen en la práctica:

- **Los nombres describen qué, no cómo.** `active_users`, no `filtered_list`. Los booleanos se leen como preguntas: `is_expired`, `has_seats_available`.
- **Unidades en los nombres cuando hay ambigüedad.** `timeout_seconds`, `price_cents`.
- **Las funciones hacen una sola cosa en un solo nivel de abstracción.** Una función que calcula un descuento y además da formato a una respuesta HTTP hace dos cosas.
- **Evita los argumentos bandera.** `send(msg, True, False)` es ilegible. Prefiere dos funciones u opciones con nombre: `send(msg, urgent=True)`.
- **Reduce el anidamiento con retornos tempranos (cláusulas de guarda).**

```python
# Anidamiento profundo
def book(user, event, qty):
    if user is not None:
        if event.is_open:
            if qty <= event.remaining:
                return reserve(user, event, qty)
            else:
                raise SoldOut()
        else:
            raise EventClosed()
    else:
        raise NotAuthenticated()

# Cláusulas de guarda: el «camino feliz» se lee de arriba abajo
def book(user, event, qty):
    if user is None:
        raise NotAuthenticated()
    if not event.is_open:
        raise EventClosed()
    if qty > event.remaining:
        raise SoldOut()
    return reserve(user, event, qty)
```

- **Los comentarios explican el *por qué*, no el *qué*.** `# retry because the payment provider returns 503 during deploys` (reintentar porque el proveedor de pagos devuelve 503 durante los despliegues) es valioso. `# increment i` (incrementar i) es ruido. La salida de la IA suele estar llena de comentarios de «qué» y carecer de comentarios de «por qué». En la revisión, pide el porqué.

### 3. Módulos, cohesión y acoplamiento

Un **módulo** es cualquier unidad con una interfaz (lo que usan los de fuera) y una implementación (el interior oculto): una función, una clase, un archivo, un paquete, un servicio. Dos medidas describen lo bien que está dividido el código en módulos:

- **Cohesión:** cuánto pertenece entre sí el contenido de un módulo. Alta es bueno. Un módulo `pricing` que contiene el cálculo de comisiones, descuentos y reglas de impuestos es cohesivo. Un `utils.py` que contiene análisis de fechas, lógica de reintentos y una plantilla de correo no lo es.
- **Acoplamiento:** cuánto depende un módulo de los detalles internos de otro. Bajo es bueno. Si `notifications.py` lee `booking._internal_state["seats"]` (un guion bajo inicial marca un nombre como privado), los dos están fuertemente acoplados: cambiar el interior de booking rompe notifications.

Tipos de acoplamiento, del peor al más aceptable:

1. **Acoplamiento por contenido:** meterse en los datos privados de otro módulo.
2. **Estado global o compartido:** los módulos se comunican a través de variables globales mutables.
3. **Acoplamiento por control:** pasar banderas que le dicen a otro módulo qué hacer internamente.
4. **Acoplamiento por datos:** pasar solo los datos necesarios, a través de una interfaz definida. Esta es la meta.

El **acoplamiento temporal** es una variante oculta: «hay que llamar a `init()` antes de `load()` y a este antes de `run()`». El código generado por IA lo produce con frecuencia. Prefiere diseños en los que un objeto (un paquete de datos y funciones, Módulo 14) esté listo para usarse en cuanto se construye.

### 4. Módulos profundos y ocultación de información

La idea más útil de Ousterhout: **un buen módulo tiene una interfaz simple y mucha funcionalidad detrás.** Imagina el módulo como un rectángulo. El ancho del borde superior es la interfaz; el área es la funcionalidad.

```
Módulo profundo (bueno)       Módulo superficial (malo)
┌───┐                         ┌───────────────────────┐
│   │  interfaz simple        │                       │ interfaz compleja
│   │                         └───────────────────────┘ poca funcionalidad
│   │  mucho oculto
│   │
└───┘
```

Las operaciones `open/read/write/close` de un sistema de archivos son profundas: cuatro llamadas ocultan el uso de caché (guardar los datos recientes en memoria rápida), la distribución en el disco, los permisos y el registro por diario (*journaling*, un registro que protege frente a caídas a mitad de una escritura). Una clase con `get_x()`, `set_x()`, `get_y()`, `set_y()` que solo envuelve un diccionario es superficial. Añade interfaz sin ocultar nada.

**Ocultación de información** significa que cada módulo oculta una *decisión de diseño* que podría cambiar, como el formato de almacenamiento, el proveedor de pagos o la fórmula de precios. Cuando esa decisión cambia, solo cambia un módulo. Para encontrar los límites entre módulos, pregúntate: *«¿Qué es probable que cambie, y puedo poner cada una de esas decisiones detrás de un muro?»*

### 5. No te repitas (DRY), y cuándo repetirte

**DRY** (*Don't Repeat Yourself*) significa que cada pieza de *conocimiento* debe tener una única representación autorizada. El *conocimiento* duplicado (la regla de reembolsos en cuatro lugares) es peligroso, porque las copias se van separando.

Pero no todo par de líneas de aspecto similar es conocimiento duplicado. Dos funciones que hoy se parecen por casualidad pero representan reglas de negocio distintas deben seguir separadas. Fusionarlas crea una falsa abstracción que se rompe cuando cambia una de las reglas. Una heurística útil es la **regla de tres**: tolera la duplicación dos veces y abstrae en la tercera aparición, cuando ya entiendes qué es lo que realmente varía.

Las herramientas de IA fallan en ambas direcciones. Copian y pegan lógica en lugar de reutilizar una función existente que no pueden ver, y cuando se les pide «limpiar», inventan abstracciones prematuras con cinco parámetros para cubrir todos los casos.

### 6. Code smells: un vocabulario para la revisión

Los smells no son errores. Son señales de que la estructura hará costosos los cambios futuros. Aprende los nombres, porque nombrar un problema con precisión hace que tus comentarios de revisión (y tus prompts) sean accionables.

| Smell | Señal | Corrección típica |
|---|---|---|
| Función larga | Más de ~40 líneas, varias «secciones» encabezadas por comentarios | Extraer una función por sección |
| Clase grande / objeto dios | Una clase que todas las funcionalidades tocan | Dividir por responsabilidad |
| Lógica duplicada | La misma regla en varios lugares | Extraer y reutilizar |
| Lista de parámetros larga | 5 o más parámetros, a menudo pasados juntos | Introducir un objeto de parámetros (un registro pequeño que agrupa parámetros relacionados) |
| Obsesión por los primitivos | El dinero como `float` (un número con punto decimal ligeramente inexacto, Módulo 09), los ID como `str` sueltos, el estado como cadenas mágicas | Tipos de valor pequeños / enumeraciones (*enums*, una lista fija de valores permitidos) |
| Envidia de características | Una función usa sobre todo los datos de otro objeto | Moverla a ese objeto |
| Cirugía de escopeta | Un cambio requiere ediciones en muchos archivos | Consolidar la decisión |
| Cambio divergente | Un archivo cambia por muchos motivos no relacionados | Dividirlo |
| Código muerto | Funciones sin usar, ramas inalcanzables | Eliminarlo (git, la herramienta de control de versiones, lo recuerda; Herramientas T1) |
| Generalidad especulativa | Ganchos, opciones, abstracciones con un solo usuario | Quitarlos hasta que hagan falta |
| Números mágicos | `if retries > 3`, `* 0.05` | Constantes con nombre |

### 7. Refactorizar con seguridad

**Refactorizar** significa cambiar la estructura del código sin cambiar su comportamiento observable. La disciplina:

1. **Ten pruebas antes de nada.** Si el código no tiene ninguna, escribe *pruebas de caracterización* (pruebas que registran lo que el código hace hoy, bien o mal) que fijen el comportamiento actual (incluido el que crees erróneo; anótalo y corrígelo por separado).
2. **Haz un cambio pequeño cada vez:** renombrar, extraer función, mover, incorporar en línea (*inline*), introducir un objeto de parámetros.
3. **Ejecuta las pruebas después de cada paso.** Haz un commit (guardar una instantánea de tus cambios en git) después de cada paso en verde (que pasa).
4. **Nunca mezcles refactorización y cambios de comportamiento en el mismo commit.** Quienes revisan no pueden distinguir qué líneas del diff son cambios intencionados.

Movimientos de refactorización comunes:

- **Extraer función:** sacar un bloque coherente a una función con nombre.
- **Incorporar en línea (inline):** lo contrario, cuando una abstracción no aporta nada.
- **Renombrar:** la refactorización más barata y de mayor valor.
- **Mover función:** poner el comportamiento junto a los datos que usa.
- **Reemplazar un condicional por polimorfismo** (dejar que distintos tipos de objetos aporten su propia versión de un comportamiento) **o por una tabla de búsqueda** (Módulo 14).
- **Introducir un objeto de parámetros / un objeto de valor.**
- **Dividir en fases:** separar «analizar la entrada» de «calcular» y de «dar formato a la salida».

**Refactorizar frente a reescribir.** Reescribir desde cero resulta tentador con la IA («simplemente regenéralo limpio»), pero tira a la basura las correcciones de errores y el manejo de casos límite acumulados en el código antiguo, a menudo de forma invisible. Reescribe solo cuando el código es pequeño, está bien especificado y está cubierto por pruebas que la nueva versión debe pasar.

### 8. Herramientas automáticas de calidad

Deja que las máquinas comprueben lo que las máquinas pueden comprobar, para que la revisión humana se centre en el diseño:

- **Formateadores** (`ruff format`, `black`, `prettier`): programas que reescriben automáticamente el código con un aspecto uniforme y eliminan por completo los debates de estilo.
- **Linters** (`ruff`, `eslint`): programas que examinan el código sin ejecutarlo y señalan probables errores, como variables sin usar, nombres sombreados (una variable nueva que reutiliza un nombre existente) y patrones arriesgados.
- **Verificadores de tipos** (`mypy`, `pyright`, `tsc`): detectan clases enteras de errores antes de ejecutar. Un *tipo* indica de qué clase es un valor (un número, un texto, una lista); las *anotaciones de tipos* (*type hints*) son anotaciones como `price: int` que lo declaran. También funcionan como documentación que la IA lee y respeta.
- **Métricas de complejidad:** la complejidad ciclomática (el número de caminos independientes a través de una función, aproximadamente uno más el número de `if` y de bucles) es un detector aproximado de smells. Por encima de ~10 merece una mirada.

Configúralos en el repositorio y ejecútalos en CI (integración continua: un servidor que ejecuta comprobaciones automáticamente en cada cambio de código; Módulo 20), para que la salida de la IA se someta al mismo estándar que la de todos los demás.

## Lo que omitimos (y por qué)

- **Memorizar guías de estilo** (dónde van las llaves, longitudes de línea). Los formateadores se encargan.
- **Catálogos exhaustivos de refactorizaciones.** Cubrimos los ~8 movimientos que componen la mayor parte del trabajo real de refactorización. El catálogo de Fowler es una referencia, no un temario.
- **Teoría de métricas de software** (Halstead, índices de mantenibilidad). Se usan poco en la práctica y predicen débilmente.
- **Hacer a mano grandes refactorizaciones mecánicas.** Los agentes y las herramientas de refactorización de los IDE las hacen bien. Tu trabajo es planificarlas y verificarlas.

## Cómo se equivoca la IA en esto

| Modo de fallo | Cómo se ve | Por qué ocurre | Cómo detectarlo / prevenirlo |
|---|---|---|---|
| **Reinventar utilidades existentes** | Un nuevo `parse_date()` cuando `utils/dates.py` ya tiene uno | El agente no tenía ese archivo en su contexto | Señala al agente los módulos relevantes; busca duplicados en la revisión (`grep`, un comando que busca texto coincidente en archivos, para nombres parecidos) |
| **Cambio de comportamiento silencioso durante una «refactorización»** | Se pierde el manejo de errores, un caso límite se «simplifica» hasta desaparecer, cambia un valor por defecto | Los modelos optimizan para una salida de aspecto limpio, no para la equivalencia | Exige que las pruebas pasen antes y después; revisa el diff con cuidado; pide «enumera todas las diferencias de comportamiento» |
| **Sobreabstracción** | Fábricas, registros de estrategias y objetos de configuración para un script de 30 líneas | Los datos de entrenamiento incluyen código empresarial; «limpio» se asocia con capas | Pregunta «¿cuántos llamadores tiene esta abstracción?». Vuelve al diseño más simple |
| **Ruido de comentarios** | Comentarios que repiten cada línea; comentarios obsoletos tras las ediciones | Los modelos narran | Pide solo comentarios de «por qué»; elimina los de «qué» |
| **Funciones dios** | Una función de 200 líneas a partir de un solo prompt | Un prompt se convirtió en una función | Especifica en el prompt la estructura de módulos y funciones |
| **Convenciones inconsistentes** | Estilos mezclados de nombres, de errores y de registro entre archivos | Cada generación es independiente | Un archivo de convenciones del repositorio (p. ej., `CONVENTIONS.md`) pasado como contexto; linters |
| **Mezclar refactorización y funcionalidad** | «Ya que estaba aquí, también cambié…» | Los agentes intentan ser útiles | Una tarea por prompt; rechaza los diffs mezclados |

## Laboratorios (LLM de código abierto)

### Laboratorio 13.1: Refactoriza una gran bola de lodo

- **Objetivo:** Reestructurar un script monolítico generado por IA sin cambiar su comportamiento.
- **Preparación:** El modelo más grande que tu máquina ejecute con comodidad. Aider (un asistente de programación con IA para la terminal) en un repositorio git nuevo (una carpeta cuyo historial sigue git). Archivo inicial: [`lab/ticket_report.py`](lab/ticket_report.py), que lee un archivo CSV (valores separados por comas: una tabla de texto plano, una fila por línea, con las columnas separadas por comas; consulta `lab/sales.csv`).
- **Pasos:**
  1. Lee `ticket_report.py` sin ayuda de la IA. En tu informe de laboratorio, enumera todos los smells que encuentres, usando el vocabulario de la sección 6, con los números de línea.
  2. **Primero, las pruebas de caracterización.** Pide al agente: *"Write pytest characterization tests for `ticket_report.py` that pin down its current behavior exactly, including edge cases: empty input, refunded tickets, events with no sales, and malformed rows. Do not modify `ticket_report.py`."* Revisa las pruebas. ¿Comprueban realmente los valores de la salida, o solo que el código se ejecuta? Ejecútalas; todas deben pasar. Haz un commit.
  3. Escribe un plan de refactorización de 4–6 pasos pequeños (por ejemplo: extraer el análisis de los datos; extraer el cálculo de la comisión a una única función; introducir una `dataclass` `Sale`, una clase de Python que es sobre todo un paquete de campos con nombre; dividir en fases analizar → calcular → dar formato; reemplazar los números mágicos por constantes).
  4. Dale al agente **un paso a la vez**: *"Perform only this refactoring: <step>. Do not change behavior. Do not change the tests."* Después de cada paso, ejecuta las pruebas, lee el diff y haz un commit.
  5. Después prueba el enfoque contrario en una rama nueva (una línea de trabajo separada en git que no perturba la principal): *"Refactor this file to be clean and well-structured."* Compara los dos resultados.
- **Qué buscar:** En el paso 5, el enfoque de una sola vez suele cambiar el comportamiento en algún punto (una diferencia de redondeo, un caso de error eliminado) o editar las pruebas para que pasen. ¿Lo detectaron tus pruebas de caracterización?
- **Entregable:** La lista de smells, el plan, el historial de commits de la refactorización paso a paso y una comparación con la refactorización de una sola vez que enumere todas las diferencias de comportamiento que encontraste.

### Laboratorio 13.2: Las convenciones como contexto

- **Objetivo:** Medir cuánto mejora un archivo de convenciones escrito la consistencia de la salida de la IA.
- **Preparación:** Un modelo pequeño (iteración rápida) y tu repositorio de P2 (el repositorio de código de tu Proyecto 2), o el código inicial del laboratorio.
- **Pasos:**
  1. Pide al agente que añada dos nuevos endpoints (URL a las que responde un servicio web, Módulo 12) o funciones, en sesiones distintas y sin contexto adicional. Anota los estilos de nombres, de manejo de errores y de registro (*logging*) que usa.
  2. Escribe un `CONVENTIONS.md` (~20 líneas): reglas de nombres, cómo se lanzan y se devuelven los errores, formato del registro, el dinero como centavos enteros, dónde viven las utilidades compartidas.
  3. Repite el paso 1 con el archivo de convenciones en el contexto (`aider --read CONVENTIONS.md`, que carga el archivo en modo de solo lectura en el prompt del modelo).
  4. Añade `ruff` (linter + formateador) y `mypy` al repositorio (instálalos con `pip install ruff mypy`; pip es el instalador de paquetes de Python) y ejecútalos sobre ambas salidas.
- **Qué buscar:** ¿Qué convenciones sigue el modelo de forma fiable y cuáles ignora? ¿Qué infracciones detectan las herramientas automáticamente?
- **Entregable:** Tu `CONVENTIONS.md`, una tabla de antes y después de las infracciones de convenciones, y la salida del linter y del verificador de tipos.

### Laboratorio 13.3: Encuentra los límites en P2

- **Objetivo:** Aplicar la ocultación de información al diseño de tu servicio de P2.
- **Pasos:**
  1. Enumera cinco decisiones de diseño de P2 que podrían cambiar (por ejemplo: el motor de base de datos, el método de pago, las reglas de precios, el canal de notificación, la duración de la retención de asientos).
  2. Para cada una, identifica qué archivos «saben» actualmente de ella (`grep` ayuda: lista todas las líneas que contienen una palabra dada). Cuéntalos.
  3. Pregunta al modelo: *"Here is my file structure and the list of decisions. Propose module boundaries so each decision is hidden in one module. Explain the interface of each module."* Critica la propuesta: ¿qué sugerencias son módulos profundos y cuáles son envoltorios superficiales?
- **Entregable:** Una tabla de decisión → archivos actuales → módulo propietario propuesto, además de tu crítica.

## Lista de verificación para revisión

- [ ] ¿Puedo saber qué hace cada función solo por su nombre y su firma?
- [ ] ¿Cada función hace una sola cosa en un solo nivel de abstracción?
- [ ] ¿Hay números o cadenas mágicos que deberían ser constantes con nombre o enumeraciones?
- [ ] ¿Este cambio duplica lógica que ya existe en otro lugar? (Búscala.)
- [ ] ¿Algún módulo se mete en los detalles internos de otro o depende de estado mutable compartido?
- [ ] ¿Hay acoplamiento temporal oculto (llamadas que deben ocurrir en un orden concreto)?
- [ ] ¿Las nuevas abstracciones están justificadas por más de un uso actual?
- [ ] ¿Los comentarios explican el *por qué*, y siguen siendo exactos?
- [ ] Si es una refactorización: ¿el comportamiento no ha cambiado, las pruebas no han cambiado y no incluye cambios de funcionalidad?
- [ ] ¿Pasan el formateador, el linter y el verificador de tipos?

## Ejercicios

1. **Ponle nombre.** Para cada fragmento que proporcione tu docente, nombra los code smells presentes y propón una corrección en una frase.
2. **Renombra.** Reescribe solo los nombres de la función `calc(d, f)` de la sección 2 para que quien la lea pueda verificarla contra este requisito: «A los artículos sujetos a impuestos se les cobra un 8 % de impuesto sobre las ventas, salvo que el cliente esté exento».
3. **Cláusulas de guarda.** Reescribe con retornos tempranos una función dada con 5 niveles de anidamiento. Luego enumera las condiciones en el orden en que se comprueban y explica si reordenarlas cambiaría el comportamiento.
4. **Auditoría de cohesión.** Dado un `utils.py` con 12 funciones, agrúpalas en módulos cohesivos y ponle nombre a cada módulo.
5. **Acoplamiento.** Para un par de módulos dado, identifica el tipo de acoplamiento (por contenido, global, por control, por datos) y propón un cambio que lo reduzca.
6. **¿Profundo o superficial?** Clasifica cinco interfaces de clase dadas como profundas o superficiales y justifica cada una en una frase.
7. **¿DRY o no?** Dos funciones calculan la «multa por retraso» de los libros de una biblioteca y la «multa por retraso» de las transferencias de entradas de eventos con fórmulas idénticas. ¿Deberían fusionarse? Argumenta ambas posturas y luego decide.
8. ★ **Plan de refactorización.** Dada una función de 150 líneas, escribe una secuencia de 5–8 pasos que preserven el comportamiento e indica qué pruebas protegen cada paso.
9. ★ **Detecta el cambio de comportamiento.** Dado un diff de «antes/después» de una «refactorización» producida por una IA, enumera todas las diferencias de comportamiento observables (hay al menos tres).
10. ★ **¿Reescribir o refactorizar?** Para tres escenarios heredados descritos, decide si conviene refactorizar de forma incremental o reescribir, y justifícalo con el riesgo y la cobertura de pruebas.

## Ideas clave

- La calidad del código es el costo del siguiente cambio. Con la IA escribiendo el código, las personas dedican la mayor parte del tiempo a leerlo y cambiarlo.
- La complejidad se manifiesta como amplificación del cambio, carga cognitiva e incógnitas desconocidas. Nombra cuál estás viendo.
- Busca alta cohesión, bajo acoplamiento y módulos profundos que oculten las decisiones que probablemente cambien.
- DRY se aplica al conocimiento, no a líneas que casualmente se parecen.
- Refactoriza en pasos pequeños, probados y que preserven el comportamiento. Nunca mezcles la refactorización con cambios de funcionalidad.
- Dale a la IA tus convenciones de forma explícita y hazlas cumplir con formateadores, linters y verificadores de tipos.

## Lecturas adicionales

- John Ousterhout, *A Philosophy of Software Design*, 2.ª ed. (2021). Los capítulos 2–5 y 10 son esenciales.
- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2.ª ed. (2018). Capítulos 1–3, y usa el catálogo como referencia.
- David Parnas, «On the Criteria To Be Used in Decomposing Systems into Modules», *Communications of the ACM* (1972). El artículo original sobre la ocultación de información.
- Michael Feathers, *Working Effectively with Legacy Code* (2004). Pruebas de caracterización; también se usa en el Módulo 22.
- [Documentación de Ruff](https://docs.astral.sh/ruff/) y [documentación de mypy](https://mypy.readthedocs.io/).

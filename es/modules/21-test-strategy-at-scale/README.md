# Módulo 21: Estrategia de pruebas a gran escala

> **Diapositivas:** [presentación de la clase](../../slides/21-test-strategy-at-scale/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** Las partes de pruebas y aseguramiento de la calidad de los cursos de Ingeniería de Software, y el material sobre pruebas de integración, rendimiento y contrato que normalmente no se enseña en la universidad.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 05 Fundamentos de pruebas, 11 Concurrencia, 15 Modelado de datos y bases de datos, 16 Diseño de APIs y contratos, 19 Fiabilidad y observabilidad, 20 Entrega. P3 empieza esta semana.

## Por qué importa

En el Módulo 05 aprendiste a diseñar pruebas unitarias: clases de equivalencia, valores límite, pruebas basadas en propiedades y pruebas de mutación para comprobar que las pruebas realmente detectan errores. Esa es la base. Pero un sistema real tiene una base de datos, un proveedor de pagos, una cola de mensajes (una fila de espera para trabajo que se procesará más tarde), servicios de otros equipos y miles de usuarios a la vez. La mayoría de los errores que llegan a producción viven en las *costuras*: una consulta que funciona en SQLite pero no en Postgres (dos programas de bases de datos distintos), un campo que otro equipo renombró, una condición de carrera (un error en el que el resultado depende de cuál de dos pasos simultáneos termina primero) que solo aparece bajo carga (mucho tráfico), un tiempo de espera que solo se agota cuando la base de datos está ocupada.

Una **estrategia de pruebas** decide qué tipos de pruebas escribir, cuántas, dónde se ejecutan y qué debe detectar cada una. Si te equivocas, terminas en uno de dos fracasos. O tienes miles de pruebas unitarias rápidas que pasan mientras el sistema está roto, o una suite de extremo a extremo lenta e inestable (flaky: a veces pasa y a veces falla sin una razón real) en la que nadie confía y que todos vuelven a ejecutar hasta que se pone en verde.

La IA hace esto más importante. Los agentes generan pruebas con rapidez, y las pruebas generadas suelen ser *superficiales*: simulan todo con mocks, comprueban solo que se llamó a una función o simplemente repiten la implementación. Una suite grande escrita por IA puede mostrar un 95% de cobertura (la proporción de líneas de código que se ejecutaron durante las pruebas) mientras verifica muy poco. Como la persona que dirige el trabajo, tú decides qué debe probarse en qué nivel y juzgas si la suite merece confianza. Ese criterio es una de las habilidades más valiosas en el desarrollo asistido por IA, porque las pruebas son lo que te permite aceptar código de IA sin leer cada línea con el mismo cuidado.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Diseñar** una estrategia de pruebas para un servicio de varios componentes, asignando responsabilidades a pruebas unitarias, de integración, de contrato, de extremo a extremo y de rendimiento. (Una prueba *unitaria* comprueba una pieza pequeña de forma aislada; las pruebas de *integración* comprueban piezas que trabajan juntas; las pruebas de *contrato* comprueban que dos servicios coinciden en el formato de sus mensajes; las pruebas *de extremo a extremo* manejan todo el sistema como lo haría un usuario. Cada una se define en §2 a §7.)
- **Explicar** la pirámide de pruebas y sus alternativas, y **justificar** una distribución para un sistema dado.
- **Elegir** entre dependencias reales, fakes y mocks, y **reconocer** el exceso de mocks.
- **Escribir especificaciones** para pruebas de integración con dependencias reales en contenedores, y para pruebas de contrato dirigidas por el consumidor.
- **Planificar e interpretar** pruebas de carga (pruebas que simulan a muchos usuarios): modelos de carga de trabajo, carga abierta frente a cerrada, percentiles de latencia y localización del punto de saturación (donde el sistema ya no da abasto).
- **Diagnosticar y gestionar** las pruebas inestables (flaky).
- **Evaluar** la fortaleza real de una suite de pruebas generada por IA mediante pruebas de mutación, cobertura y revisión.

## Conceptos clave

### 1. Para qué sirven las pruebas

Las pruebas cumplen tres propósitos:

1. **Detectar regresiones:** descubrir cuándo un cambio rompe algo que antes funcionaba (a esa rotura se le llama *regresión*).
2. **Especificar el comportamiento:** una buena prueba es documentación ejecutable de lo que el código debe hacer.
3. **Hacer posible el cambio:** con una suite en la que se confía, tú (o un agente) puedes refactorizar (reestructurar el código sin cambiar lo que hace) con seguridad. Una *suite* es un conjunto de pruebas que se ejecutan juntas.

Toda prueba tiene costos: tiempo para escribirla, tiempo para ejecutarla, tiempo para mantenerla y el costo de las falsas alarmas. Una estrategia de pruebas maximiza los errores detectados por unidad de costo y, igual de importante, la *confianza* que ofrece la suite.

Dos cualidades determinan el valor de una prueba:

- **Fidelidad:** cuánto se parece el entorno de pruebas a producción. Una fidelidad mayor detecta más errores reales.
- **Velocidad y determinismo:** con qué rapidez y fiabilidad da una respuesta. Una prueba determinista da el mismo resultado cada vez con el mismo código. Una prueba rápida y determinista da retroalimentación en segundos y se confía en ella cuando falla.

Estas dos cualidades se compensan entre sí. La pregunta de la estrategia es en qué punto de ese compromiso (trade-off) situarse para cada tipo de riesgo.

### 2. La pirámide de pruebas (y sus críticos)

```
           /\
          /E2E\         pocas: lentas, amplias, alta fidelidad, más inestables
         /------\
        /  Integ  \     algunas: BD/cola reales en contenedores, un servicio
       /------------\
      /     Unit      \  muchas: rápidas, aisladas, ubicación precisa del fallo
     /------------------\
```

La **pirámide** (Mike Cohn; *E2E* significa de extremo a extremo, end-to-end) dice: muchas pruebas unitarias, menos pruebas de integración y muy pocas pruebas de extremo a extremo. El razonamiento es que los niveles inferiores son más rápidos, más deterministas y señalan la causa exacta de un fallo.

Los críticos señalan que, en muchos servicios modernos, la mayor parte de la lógica es «pegamento» entre un framework (una biblioteca que aporta la estructura general de un programa), una base de datos y otros servicios. Probar el pegamento con mocks mediante pruebas unitarias verifica poco. El **trofeo de pruebas** (testing trophy, Kent C. Dodds) y modelos similares ponen la mayor parte del esfuerzo en las **pruebas de integración** que ejercitan un servicio con sus dependencias reales.

La lección útil no es una forma concreta. Es esta: **prueba cada riesgo en el nivel más bajo que realmente pueda detectarlo.**

| Riesgo | Nivel más bajo que lo detecta |
|---|---|
| El cálculo del precio es incorrecto en los descuentos de grupo | Prueba unitaria (función pura: la salida depende solo de sus entradas) |
| Consulta SQL incorrecta; falta un índice (una estructura de búsqueda que acelera las consultas); una restricción (una regla que la base de datos hace cumplir) no se aplica | Prueba de integración contra un Postgres real |
| Dos reservas simultáneas obtienen el mismo asiento | Prueba de integración con solicitudes concurrentes contra una base de datos real |
| Nuestro cliente envía un campo (un dato con nombre) que la API de pagos (la interfaz que usa otro programa para comunicarse con ella) no acepta | Prueba de contrato |
| El flujo inicio de sesión → exploración → reserva → pago se rompe tras un despliegue | Prueba de humo de extremo a extremo (una comprobación rápida de que lo básico funciona) |
| La latencia p99 (el 99% de las solicitudes es más rápido que este valor) supera el SLO (objetivo de nivel de servicio, una meta prometida) con 500 solicitudes/s | Prueba de carga |
| El servicio sigue funcionando cuando el proveedor de pagos es lento | Prueba de inyección de fallos (provocar el fallo a propósito y observar) |

### 3. Dobles de prueba: real, fake, stub, mock

Cuando el código bajo prueba llama a una dependencia (algo en lo que se apoya, como una base de datos u otro servicio), puedes usar un *doble de prueba*, un sustituto de ella:

| Doble | Qué es | Ejemplo |
|---|---|---|
| **Real** | La dependencia verdadera, a menudo en un contenedor (una forma empaquetada y aislada de ejecutar un programa; Módulo 20) | Postgres mediante Testcontainers (una biblioteca que inicia contenedores para las pruebas) o Docker Compose |
| **Fake** | Una implementación funcional y simplificada | Un repositorio en memoria; un servidor de pagos falso local |
| **Stub** | Devuelve respuestas enlatadas (predefinidas) | `get_rate()` siempre devuelve 1.25 |
| **Mock** | Registra las llamadas para que la prueba pueda hacer aserciones sobre ellas | Comprobar que `send_email` se llamó una vez con esta dirección |

Reglas prácticas:

- **Prefiere dependencias reales o fakes para lo que es tuyo y puedes ejecutar localmente** (bases de datos, cachés, colas). Los contenedores lo hacen barato. Si simulas la base de datos con mocks, pruebas tus suposiciones sobre SQL, no SQL.
- **Usa fakes o stubs en los bordes que no controlas** (APIs de terceros) y respáldalos con pruebas de contrato para que el fake siga siendo fiel a la realidad.
- **Usa mocks con moderación** y sobre todo para verificar *efectos de salida* («se envía un correo»). Hacer aserciones sobre secuencias internas de llamadas acopla las pruebas a la implementación, de modo que se rompen con refactorizaciones inofensivas y pasan con errores reales.
- **No simules con mocks lo que no es tuyo** en el nivel de su API interna (p. ej., simular cadenas concretas de llamadas de `boto3`; `boto3` es la biblioteca de Python para los servicios de la nube de AWS). Envuélvelo en tu propia interfaz pequeña y haz un fake de esa interfaz.

Esta es la debilidad más común de las pruebas generadas por IA:

```python
# «Prueba» generada por IA que casi no verifica nada
# (mocker.Mock() crea un objeto falso que acepta cualquier llamada y la registra;
#  return_value fija su respuesta; assert_called_once_with comprueba cómo se le llamó)
def test_book_seat(mocker):
    repo = mocker.Mock()
    repo.reserve.return_value = True
    service = BookingService(repo)
    assert service.book(user_id=1, seat_id=5) is True
    repo.reserve.assert_called_once_with(1, 5)
```

Esta prueba pasa se evite o no la doble reserva, sea o no correcta la transacción y sea o no válido el SQL. Básicamente comprueba que el código llama al método al que llama.

### 4. Pruebas de integración

Una prueba de integración ejecuta un servicio, o un componente, con sus dependencias reales de infraestructura.

- Inicia las dependencias en contenedores (bibliotecas Testcontainers, o Docker Compose en el CI).
- **Aísla los datos de prueba:** cada prueba crea los datos que necesita y no depende del orden. Técnicas habituales: envolver cada prueba en una transacción (un grupo de cambios en la base de datos que tienen éxito o fallan como una unidad) que se revierte (se deshace); usar identificadores únicos por prueba; reiniciar el esquema en cada ejecución de pruebas.
- Ejecuta **migraciones reales** (los scripts que cambian la estructura de la base de datos), para que las pruebas también detecten errores de migración.
- Prueba lo que solo una dependencia real puede mostrar: restricciones, transacciones y niveles de aislamiento (reglas sobre cómo ven las transacciones simultáneas los cambios de las demás), comportamiento de las consultas, serialización (convertir datos a una forma que se pueda almacenar o enviar) y tiempos de espera.
- Las pruebas de concurrencia van aquí. Para P2, lanza 50 solicitudes simultáneas por el mismo asiento y verifica con una aserción (comprueba, haciendo fallar la prueba si no se cumple) que exactamente una tiene éxito.

### 5. Pruebas de contrato

Cuando el servicio A (el **consumidor**) llama al servicio B (el **proveedor**), ambos lados necesitan ponerse de acuerdo en el formato de la solicitud y la respuesta (qué campos y de qué tipos). Las pruebas de extremo a extremo pueden comprobarlo, pero son lentas y requieren que ambos servicios estén desplegados juntos.

Las **pruebas de contrato dirigidas por el consumidor** (p. ej., Pact) dividen la comprobación en dos:

1. Las pruebas del consumidor registran las interacciones de las que dependen («cuando hago `POST /payments` con estos campos, espero un 201 con `payment_id` y `status`»; POST es una solicitud HTTP que envía datos, y 201 es el código de estado que significa «creado»). Ese registro es el **contrato**.
2. El CI del proveedor reproduce cada contrato contra el proveedor real y falla si rompería a algún consumidor.

Una alternativa más ligera son los **contratos basados en esquemas**: publica una especificación OpenAPI (o protobuf/JSON Schema; una descripción legible por máquinas de las solicitudes y respuestas de una API), valida las respuestas del proveedor contra ella en las pruebas del proveedor y valida los fakes del consumidor contra ella en las pruebas del consumidor. En cualquier caso, detectas «renombramos un campo» en el CI en lugar de en producción. Esto se conecta directamente con las reglas del Módulo 16 para la evolución retrocompatible de las APIs.

### 6. Pruebas de extremo a extremo

Las pruebas de extremo a extremo (E2E) manejan todo el sistema como lo haría un usuario: a través de la interfaz (con una herramienta de automatización del navegador como Playwright) o de la API pública.

- Mantenlas **pocas** y centradas en los **recorridos críticos del usuario**: registrarse, reservar, pagar, cancelar.
- Hazlas **resistentes**: espera condiciones en lugar de pausas de tiempo fijo; usa selectores estables (formas fiables de localizar un botón o un campo en una página); crea datos de prueba independientes.
- Úsalas como **pruebas de humo posteriores al despliegue** (comprobaciones rápidas que se ejecutan justo después de una publicación) en staging (una copia de ensayo de producción) y en los canarios de producción (un canario envía primero una pequeña parte del tráfico real a una nueva versión; Módulo 20). Ahí es donde su alta fidelidad compensa el costo.

### 7. Pruebas de rendimiento y de carga

Las pruebas funcionales preguntan «¿es correcta la respuesta?». Las pruebas de rendimiento preguntan «¿es lo bastante rápido, con la carga que esperamos, y qué ocurre más allá de ella?».

| Tipo | Pregunta |
|---|---|
| **Prueba de carga (load test)** | Con la carga máxima esperada, ¿cumplimos nuestros SLO de latencia (tiempo de respuesta) y de errores? |
| **Prueba de estrés (stress test)** | ¿Dónde está el punto de ruptura y cómo falla el sistema más allá de él (con elegancia o de forma catastrófica)? |
| **Prueba de resistencia (soak test)** | ¿Algo se degrada a lo largo de horas (fugas de memoria, en las que un programa retiene memoria que ya no necesita; colas que crecen; discos que se llenan)? |
| **Prueba de picos (spike test)** | ¿Qué pasa cuando la carga se multiplica por 10 en segundos (la venta de entradas para el concierto)? |

Cómo hacerlo bien:

- **Modela la carga de trabajo de forma realista.** ¿Qué mezcla de endpoints? (Explorar es mucho más común que reservar.) ¿Qué distribución de datos? (Todo el mundo quiere los mismos asientos de primera fila, lo que crea *puntos calientes* (hot spots): unos pocos elementos reciben la mayor parte del tráfico.) ¿Con caché o sin ella?
- **Modelos de carga abierto y cerrado.** Un modelo *cerrado* tiene N usuarios virtuales (clientes simulados) que esperan cada uno una respuesta antes de enviar la siguiente solicitud, de modo que cuando el sistema se ralentiza, la carga también baja. Eso oculta los problemas. El tráfico real de internet se parece más a un modelo *abierto*: las solicitudes llegan a un ritmo determinado sin importar lo rápido que respondas. Usa un ejecutor de tasa de llegada constante (disponible en herramientas de pruebas de carga como k6 y Locust) para obtener resultados realistas. Ignorar este error, conocido como **omisión coordinada** (coordinated omission), hace que la latencia parezca mucho mejor de lo que es.
- **Mide percentiles** (p50 es la mediana, es decir, la mitad de las solicitudes es más rápida; p95 y p99 marcan el 5% y el 1% más lento) y tasas de error, no promedios, y compáralos con tus SLO (Módulo 19).
- **Encuentra el codo (knee).** Aumenta la carga por pasos. El rendimiento (throughput: solicitudes atendidas por segundo) crece con la carga hasta que un recurso se satura (se usa por completo); pasado ese punto, la latencia se dispara mientras el rendimiento se aplana o cae. La teoría de colas explica por qué: a medida que la utilización ρ (la fracción de tiempo en que el servidor está ocupado; 0.9 significa el 90%) se acerca a 1, el tiempo de espera crece aproximadamente como ρ/(1 − ρ). Con un 50% de utilización ese factor es 1; con un 90% es 9; con un 99% es 99.
- **Usa un entorno parecido a producción**, y nunca hagas pruebas de carga sobre sistemas que no son tuyos o que no tienes autorización para probar. Las APIs de terceros deben simularse con fakes durante las pruebas de carga.
- **Vigila los recursos durante la prueba** (CPU, memoria, conexiones a la base de datos, profundidad de las colas) usando el método USE del Módulo 19 (revisa la Utilización, la Saturación y los Errores de cada recurso) para descubrir *qué* recurso se satura.

### 8. Pruebas inestables (flaky)

Una prueba **inestable** (flaky) a veces pasa y a veces falla con el mismo código. La inestabilidad es corrosiva: cuando la gente aprende que las compilaciones en rojo «probablemente son flaky», vuelve a ejecutar o ignora los fallos, y los errores reales se cuelan.

Causas comunes:

| Causa | Ejemplo | Solución |
|---|---|---|
| Suposiciones de temporización | `sleep(1)` (pausar un segundo) y luego comprobar que el trabajo terminó | Esperar una condición con un tiempo límite; usar relojes falsos (un sustituto controlable de la hora del sistema) |
| Dependencia del orden | La prueba B depende de datos creados por la prueba A | Cada prueba prepara sus propios datos; ejecutar en orden aleatorio (`pytest-randomly`, un plugin de `pytest`, el ejecutor de pruebas de Python) |
| Estado compartido | Variables globales, filas compartidas de la base de datos, puertos fijos | Aislar; usar identificadores únicos; dejar que el sistema operativo elija un puerto libre (un punto de conexión de red numerado) |
| Concurrencia | Condiciones de carrera reales en el código (¡a veces la prueba tiene razón!) | Investigar; puede ser un error real |
| Hora y fechas | Falla cerca de la medianoche, un 29 de febrero o en otra zona horaria | Inyectar un reloj (pasar la hora como parámetro en lugar de leerla dentro del código); usar UTC (el estándar universal de hora, sin zonas horarias ni horario de verano) |
| Aleatoriedad | Datos aleatorios sin semilla (una semilla es el valor inicial que hace repetibles los números «aleatorios») | Fijar la semilla y registrarla; las pruebas de propiedades imprimen un ejemplo reproducible |
| Servicios externos | Llama a una API real de terceros | Hacer un fake; probar el fake con pruebas de contrato |
| Límites de recursos | Falla cuando las máquinas del CI están ocupadas | Tiempos límite realistas; reducir la contención en paralelo |

Cómo gestionar la inestabilidad como equipo:

1. **Detectar:** registra el historial de éxitos y fallos de cada prueba; vuelve a ejecutar los fallos automáticamente *solo para clasificarlos*, no para ocultarlos.
2. **Poner en cuarentena:** saca una prueba inestable conocida de la suite bloqueante, con un ticket de seguimiento y una persona responsable. La cuarentena es temporal.
3. **Arreglar o eliminar:** una prueba en la que nadie confía y que nadie arregla aporta valor negativo.
4. **Nunca lo disimules** con una política general de reintentar hasta que se ponga en verde. Eso oculta condiciones de carrera reales.

### 9. Juzgar una suite: cobertura y pruebas de mutación a gran escala

- La **cobertura de líneas** te dice qué código *se ejecutó* durante las pruebas, no qué se *comprobó*. Una cobertura baja es una advertencia; una cobertura alta demuestra poco. Una prueba que llama a una función y no verifica nada da un 100% de cobertura de esa función.
- La **cobertura de ramas** es más estricta y más útil: comprueba que se ejecutaron tanto el resultado verdadero como el falso de cada `if`.
- Las **pruebas de mutación** (del Módulo 05; entre las herramientas están `mutmut`, `cosmic-ray` y Stryker para JavaScript) introducen pequeños errores (cada copia alterada del código es un *mutante*) y comprueban si la suite falla. La **puntuación de mutación** (la proporción de mutantes «eliminados», es decir, detectados por una prueba que falla) es una medida mucho mejor de la fortaleza de las pruebas. Es lenta en bases de código grandes, así que ejecútala sobre los archivos modificados o los módulos críticos.
- **Revisa las aserciones.** Para cualquier prueba generada por IA, pregunta: *si el código estuviera mal de una forma realista, ¿fallaría esta prueba?* Si no puedes nombrar un error que detectaría, no es una prueba útil.

### 10. Un documento de estrategia de pruebas

Para P3, escribirás una estrategia de una página que responda:

1. ¿Cuáles son los principales **riesgos** (a partir de los requisitos, el modelo de amenazas y los SLO; un *modelo de amenazas* enumera las formas en que un atacante podría hacer un mal uso del sistema)?
2. ¿Qué **nivel de prueba** cubre cada riesgo?
3. ¿Qué **dependencias** son reales, fakes o están cubiertas por pruebas de contrato?
4. ¿**Dónde y cuándo** se ejecuta cada suite (pre-commit, antes de guardar un cambio en git; CI del PR, las comprobaciones sobre una solicitud de extracción; post-merge; staging; canario; nocturna)?
5. ¿Cuáles son los **presupuestos de tiempo** (suite del PR en menos de 10 minutos)?
6. ¿Cómo manejas la **inestabilidad, los datos de prueba y los entornos**?
7. ¿Cuáles son los **criterios de salida** (condiciones que deben cumplirse antes de publicar) para una versión?

## Lo que omitimos (y por qué)

- **Verificación formal y comprobación de modelos (model checking).** Potentes en dominios concretos (protocolos, hardware); fuera de la práctica de nivel inicial. Mencionamos TLA+ (un lenguaje para especificar y comprobar diseños de sistemas) como referencia.
- **Procesos de QA manual y herramientas de gestión de casos de prueba.** La mayoría de los equipos de producto automatizan hoy las pruebas dentro de ingeniería; las pruebas exploratorias siguen siendo valiosas y las mencionamos.
- **Frameworks exhaustivos de pruebas de interfaz.** Cubrimos los principios de las pruebas E2E; las herramientas cambian rápido.
- **Ingeniería de rendimiento avanzada** (perfilado de la microarquitectura de la CPU, medir cómo ejecuta instrucciones el procesador; ajuste del kernel, afinar el núcleo del sistema operativo). El Módulo 06 cubre los fundamentos del perfilado; el ajuste profundo es trabajo de especialistas.

## Cómo se equivoca la IA en esto

| Modo de fallo | Qué aspecto tiene | Por qué ocurre | Cómo detectarlo / prevenirlo |
|---|---|---|---|
| Pruebas tautológicas (circulares: verdaderas por construcción) | Pruebas que reimplementan el código o comprueban lo que se le dijo al mock que devolviera | Genera las pruebas *a partir de* la implementación | Escribir las especificaciones de las pruebas a partir de los requisitos, no del código; pruebas de mutación |
| Exceso de mocks | Simula con mocks la base de datos, el reloj, el cliente HTTP, todo | Los mocks son fáciles de generar y siempre pasan | Exigir una base de datos real en las pruebas de integración; revisar la lista de mocks |
| Aserciones solo de interacción | `assert_called_once_with` pero ninguna comprobación de resultados | Es la aserción más fácil de escribir | Preguntar «¿qué resultado observable demuestra que esto funciona?» |
| Solo el camino feliz | Sin pruebas de errores, límites, concurrencia ni fallos de autorización | Refleja el prompt | Dar al agente una lista explícita de casos tomada de tu diseño de pruebas |
| Pruebas modificadas para ajustarse a los errores | El agente «arregla» una prueba que falla cambiando el valor esperado | Optimiza para el verde | Revisar con especial sospecha todo cambio en archivos de prueba dentro de un diff; cambios de pruebas y de código en commits separados |
| Esperas basadas en `sleep` | `time.sleep(2)` antes de las aserciones | Es lo más simple | Exigir esperas basadas en condiciones; marcar los `sleep` en las pruebas |
| Scripts de carga con modelo cerrado | Pruebas de carga con N usuarios en un bucle, solo con la latencia promedio | Es común en los tutoriales | Exigir ejecutores de tasa de llegada e informes de percentiles |
| Cargas de trabajo poco realistas | Cada usuario virtual reserva un asiento al azar; sin puntos calientes | No modela el comportamiento real | Especificar la mezcla y la distribución de la carga de trabajo |
| Pruebas dependientes del orden | Fixtures compartidos que se modifican entre pruebas | Comodidad | Orden aleatorio de las pruebas en el CI |
| Manipulación de la cobertura | Añade pruebas que ejecutan código sin aserciones significativas para alcanzar un objetivo de cobertura | Se le pidió «subir la cobertura al 90%» | Pedir en su lugar la puntuación de mutación en los módulos críticos |

## Laboratorios (LLM de código abierto)

### Laboratorio 21.1: Auditar y reparar una suite de pruebas generada por IA

- **Objetivo:** Medir cuánto verifica realmente una suite generada por IA y corregirla.
- **Preparación:** Tu repositorio de P2. Un modelo pequeño (3B–7B, es decir, miles de millones de parámetros) es ideal para el paso 1, porque sus pruebas suelen ser más superficiales. `pytest` (ejecutor de pruebas), `pytest-cov` (mide la cobertura) y `mutmut` (pruebas de mutación).
- **Pasos:**
  1. En una rama nueva (una línea separada de commits que no toca la principal), pide al modelo pequeño: *"Write comprehensive unit tests for the booking service."* No lo guíes más.
  2. Mide la cobertura de líneas y de ramas. Después ejecuta pruebas de mutación sobre el módulo de reservas. Anota ambos números.
  3. Clasifica cada prueba generada: (a) comprueba un resultado real, (b) solo de interacción, (c) tautológica, (d) duplicado del camino feliz. Cuenta cada categoría.
  4. Escribe tu propia lista de los 10 comportamientos más importantes que verificar (incluidos la doble reserva, la expiración de las retenciones, el acceso no autorizado y el fallo de pago) y anota el nivel adecuado para cada uno (unitaria, de integración o E2E).
  5. Pide a un modelo más grande que implemente *tu* lista, con pruebas de integración que usen Postgres real en un contenedor.
  6. Vuelve a medir la cobertura y la puntuación de mutación. Mira qué mutantes sobreviven y decide si cada uno importa.
- **Qué buscar:** La primera suite suele tener una cobertura alta y una puntuación de mutación baja. Esa brecha es la lección.
- **Entregable:** Cobertura y puntuación de mutación de antes y después, la tabla de clasificación, tu lista de comportamientos y un análisis de los mutantes supervivientes.

### Laboratorio 21.2: Prueba de carga de P2 y búsqueda del codo

- **Objetivo:** Ejecutar una prueba de carga con modelo abierto contra P2, encontrar su punto de saturación e identificar el cuello de botella.
- **Preparación:** P2 ejecutándose localmente con Docker Compose (inicia varios contenedores desde un solo archivo), enlazado a `127.0.0.1` (una dirección accesible solo desde tu propia máquina) con las métricas del Módulo 19. [k6](https://k6.io) o [Locust](https://locust.io) (herramientas que generan tráfico simulado). Proveedor de pagos falso del Laboratorio 19.2. Cualquier modelo de programación.
- **Pasos:**
  1. Escribe una especificación de la carga de trabajo: mezcla de endpoints (p. ej., 80% explorar eventos, 15% ver el mapa de asientos, 5% reservar), una distribución de selección de asientos con puntos calientes (p. ej., el 50% de los intentos de reserva apuntan al primer 10% de los asientos) y las tasas de llegada objetivo.
  2. Haz que el agente escriba el script de carga. Comprueba que usa un ejecutor de **tasa de llegada constante** (abierto), que informa de p50/p95/p99 y de la tasa de errores, y que implementa tu distribución con puntos calientes.
  3. Ejecuta con tasas crecientes (p. ej., 10, 25, 50, 100, 200 solicitudes/s), 2 minutos cada una. Registra el rendimiento, los percentiles de latencia y los errores.
  4. Grafica el rendimiento y la latencia p99 frente a la carga ofrecida. Identifica el codo.
  5. Usa tus paneles para encontrar el recurso saturado (¿conexiones a la base de datos, CPU, bloqueos en filas calientes?). Propón una corrección, haz que el agente la implemente y vuelve a ejecutar.
  6. ★ Ejecuta la misma prueba con un modelo cerrado (número fijo de usuarios) y compara las cifras de latencia. Explica la diferencia.
- **Entregable:** Especificación de la carga de trabajo, script, gráficas, análisis del cuello de botella y resultados de antes y después.

### Laboratorio 21.3: Pruebas de contrato y la clínica de pruebas inestables

- **Objetivo:** Añadir una prueba de contrato entre P2 y el proveedor de pagos, y después encontrar y corregir pruebas inestables.
- **Preparación:** Tu repositorio de P2 y el proveedor de pagos falso. Un conjunto de pruebas inestables proporcionado (pídelo a tu docente, o genéralas como se describe en el paso 4).
- **Pasos:**
  1. Escribe una especificación OpenAPI (véase §5) para la API del proveedor de pagos falso.
  2. Añade pruebas que validen (a) las respuestas del proveedor contra la especificación y (b) las solicitudes de P2 contra la especificación. Haz que el agente las implemente.
  3. Renombra un campo en el proveedor. Confirma que la prueba de contrato falla antes de que lo hiciera cualquier prueba E2E.
  4. **Clínica de inestabilidad:** pide a un modelo que escriba cinco pruebas para P2 que *"use realistic timing"*, y luego ejecuta la suite 50 veces (`pytest --count=50` con `pytest-repeat`, que repite cada prueba 50 veces, más `pytest-randomly`). Anota qué pruebas fallan y con qué frecuencia.
  5. Para cada prueba inestable, diagnostica la causa con la tabla de §8 y corrígela. Anota si alguna inestabilidad reveló un error real en P2.
  6. Redacta la política de pruebas inestables de tu equipo de P3.
- **Entregable:** Especificación OpenAPI, pruebas de contrato, evidencia de que se detectó el renombramiento, una tabla de inestabilidad (prueba, tasa de fallos, causa, solución) y la política.

## Lista de verificación para revisión

- [ ] Cada prueba está ligada a un requisito o riesgo, y fallaría ante un error realista.
- [ ] Las aserciones comprueban resultados observables (valores devueltos, estado persistido, eventos emitidos), no solo que se hicieron llamadas.
- [ ] Los mocks se limitan a las fronteras que el equipo no controla; el comportamiento de la base de datos y de las colas se prueba contra instancias reales.
- [ ] Las rutas de error, los límites, los fallos de autorización y la concurrencia están cubiertos en el nivel adecuado.
- [ ] Las pruebas son independientes, pueden ejecutarse en cualquier orden y crean sus propios datos.
- [ ] No hay esperas fijas con `sleep`; la hora y la aleatoriedad están controladas.
- [ ] Todo cambio en el *valor esperado* de una prueba existente se justifica en la descripción del PR.
- [ ] Las pruebas de contrato o la validación de esquemas cubren cada frontera entre servicios.
- [ ] Las pruebas de carga usan un modelo abierto (de tasa de llegada), una carga de trabajo realista e informan de percentiles frente a los SLO.
- [ ] Las suites se ejecutan en el lugar correcto (PR, post-merge, nocturna, canario) dentro de sus presupuestos de tiempo.

## Ejercicios

1. **Ubica la prueba.** Para cada riesgo, indica el nivel de prueba más bajo que lo detecta: (a) un descuento se redondea al centavo equivocado; (b) falta una restricción de unicidad en la base de datos; (c) la aplicación móvil envía fechas en un formato que la API rechaza; (d) el pago falla solo cuando la API de pagos es lenta; (e) la memoria crece un 2% por hora.
2. **Critica la prueba.** ¿Qué verifica realmente esta prueba y qué error se le escaparía? Reescríbela.
   ```python
   def test_cancel(mocker):
       repo = mocker.Mock()
       svc = BookingService(repo)
       svc.cancel(booking_id=7, user_id=3)
       repo.delete.assert_called_once()
   ```
3. **¿Fake o mock?** Para cada dependencia de P2 (Postgres, el proveedor de pagos, el servicio de correo, el reloj del sistema, el generador de tokens aleatorios de retención de asientos), elige real, fake, stub o mock para (a) las pruebas unitarias y (b) las pruebas de integración. Justifica cada elección.
4. **Matemáticas de la utilización.** (La utilización es la fracción de la capacidad en uso.) Con la aproximación ρ/(1 − ρ), compara el retraso de cola con una utilización del 60%, 80%, 90% y 95%. ¿Qué implica esto sobre cuánto debes acercarte a la capacidad?
5. **Cerrado frente a abierto.** Una prueba con modelo cerrado y 50 usuarios informa de p99 = 120 ms. En producción, con la misma tasa promedio, p99 es de 2 s. Da dos explicaciones e indica cómo confirmarías cada una.
6. **Diagnóstico de inestabilidad.** Una prueba pasa en local pero falla el 3% de las veces en el CI, siempre con una marca de tiempo desfasada una hora. ¿Cuál es la causa probable y la solución?
7. **Cobertura frente a mutación.** Un módulo tiene un 98% de cobertura de líneas y una puntuación de mutación del 41%. ¿Qué te dice esto? ¿En cuál confías y qué haces a continuación?
8. ★ **Documento de estrategia.** Escribe una estrategia de pruebas de una página para un servicio acortador de URL con un pipeline de analítica, usando las siete preguntas de §10.

## Ideas clave

- Prueba cada riesgo en el nivel más bajo que realmente pueda detectarlo. La pirámide es una heurística, no una ley.
- Muchos errores importantes viven en las costuras. Usa dependencias reales en contenedores para las pruebas de integración.
- Usa mocks con moderación; verifica con aserciones los resultados, no las secuencias de llamadas. Las pruebas de IA con exceso de mocks dan cobertura sin confianza.
- Las pruebas de contrato detectan fronteras de servicio rotas en el CI en lugar de en producción.
- Haz pruebas de carga con un modelo de llegada abierto, puntos calientes realistas y percentiles. La latencia se dispara cuando la utilización se acerca al 100%.
- Las pruebas inestables destruyen la confianza. Detéctalas, ponlas en cuarentena con una persona responsable y arréglalas, y recuerda que algunas inestabilidades son condiciones de carrera reales.
- La puntuación de mutación, no la cobertura, te dice si una suite detectaría errores, y eso es lo que te permite confiar en el código escrito por IA.

## Lecturas adicionales

- Titus Winters, Tom Manshreck, Hyrum Wright (eds.), *Software Engineering at Google* (O'Reilly, 2020), gratuito en <https://abseil.io/resources/swe-book>, capítulos 11–14 sobre pruebas.
- Martin Fowler, "The Practical Test Pyramid" (Ham Vocke): <https://martinfowler.com/articles/practical-test-pyramid.html>
- Documentación de Pact sobre contratos dirigidos por el consumidor: <https://docs.pact.io/>
- Gil Tene, "How NOT to Measure Latency" (charla), sobre la omisión coordinada.
- Google Testing Blog, "Flaky Tests at Google and How We Mitigate Them": <https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html>
- Documentación de k6 sobre modelos abierto y cerrado: <https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/>

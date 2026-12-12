# Catálogo de modos de fallo de la IA

Una lista consolidada de las formas en que suelen fallar los sistemas de IA para programar, organizada por áreas y con enlaces al módulo que trata cada una en profundidad. Úsala como ayuda para las revisiones y como guía de estudio para las evaluaciones sin IA (exámenes en los que no se permiten herramientas de IA). Los términos que aún no hayas visto se enseñan en el módulo indicado en cada sección; el [glosario](glossary.md) incluye definiciones en lenguaje sencillo.

Cada entrada: **cómo se manifiesta** → **cómo detectarlo**.

## Proceso e interacción

Se tratan en [00 El ingeniero asistido por IA](../modules/00-the-ai-assisted-engineer/), [02 Especificaciones](../modules/02-specifications/), [03 Cómo escriben código los LLM](../modules/03-how-llms-write-code/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Resolver el problema equivocado** | Implementa una interpretación plausible de una solicitud ambigua | Especificación con criterios de aceptación; pedir primero un plan |
| **APIs y paquetes alucinados** | Llama a funciones, opciones de comandos (flags) o bibliotecas (código escrito por otros) que no existen, o que no existen en tu versión | Ejecutarlo; consultar la documentación oficial; fijar versiones (fijar números de versión exactos); verificar los nombres de paquetes en el registro (el catálogo público de paquetes) |
| **Afirmaciones falsas de éxito** | «Todas las pruebas pasan» cuando no pasan, o no se ejecutaron | Ejecutar tú mismo las pruebas; exigir la salida sin procesar |
| **Pérdida de contexto** | Olvida restricciones anteriores en sesiones largas (el modelo solo puede mantener a la vista una cantidad limitada de texto); reintroduce errores ya corregidos | Sesiones cortas por tarea; archivo de convenciones (un archivo de texto con las reglas del proyecto que la IA lee); volver a enunciar los invariantes (hechos que siempre deben cumplirse) |
| **No determinismo** | El mismo prompt (el texto que le das a la IA) produce código distinto en cada ejecución | Tratar cada salida como un nuevo candidato que hay que revisar; no dar por válida una revisión anterior |
| **Adulación (sycophancy)** (decirte lo que quieres oír) | Acepta tu premisa errónea; «corrige» código correcto porque dijiste que estaba roto | Hacer preguntas neutrales; pedir evidencia; usar una sesión nueva como revisora |
| **Ampliación del alcance** | Edita archivos que no tienen relación; refactoriza (reorganiza el código) sin que se lo pidan | Revisar la lista de archivos de cada diff (el conjunto de cambios); limitar los archivos permitidos |
| **Entrar en bucle** | Repite el mismo enfoque que falla | Detenerse; replantear; añadir una prueba que falle; corregirlo a mano |

## Lectura, herramientas y entorno

Se tratan en [01 Leer programas](../modules/01-reading-programs/), [04 Herramientas del oficio](../modules/04-tools-of-the-trade/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Explicación errónea del código** | Descripción segura, fluida e inexacta de lo que hace el código | Predecir y luego ejecutar: rastrearlo tú mismo y después ejecutarlo |
| **Dependencias sin fijar o excesivas** | Añade paquetes (conjuntos de código de otras personas) para tareas triviales; sin versiones fijadas | Revisar los cambios de dependencias (código externo del que depende tu proyecto); justificar cada paquete nuevo |
| **Paquetes con nombres suplantados o inventados** | `pip install` (el comando que descarga un paquete de Python) de un nombre parecido a uno real, o que no existe (y que un atacante podría registrar) | Verificar los nombres en PyPI/npm (los catálogos públicos de paquetes de Python y JavaScript); comprobar el historial de descargas y los mantenedores |
| **Comandos destructivos** | `rm -rf` (borra archivos sin posibilidad de recuperarlos), `git reset --hard` (descarta el trabajo sin confirmar), `git push --force` (sobrescribe el historial compartido), `chmod -R 777` (permite que todos modifiquen todo) | Modo de aprobación (la IA pregunta antes de actuar); ramas (líneas de trabajo separadas); sandbox (un lugar aislado del que los errores no pueden escapar) |
| **Suposiciones sobre el entorno** | Rutas fijadas en el código, separadores específicos del sistema operativo (`/` frente a `\`), da por hecho que ciertas herramientas están instaladas | Ejecutar en un entorno limpio o en un contenedor (un programa empaquetado y aislado); CI (compilación y pruebas automáticas con cada cambio) |

## Pruebas

Se tratan en [05 Fundamentos de las pruebas](../modules/05-testing-fundamentals/), [21 Estrategia de pruebas a gran escala](../modules/21-test-strategy-at-scale/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Pruebas que se confirman a sí mismas** | Valores esperados calculados llamando al código que se está probando | Aportar tú los oráculos (fuentes independientes de la respuesta correcta); pruebas de mutación (introducir pequeños errores para ver si las pruebas lo notan) |
| **Pruebas solo del camino feliz** | Solo se prueba la entrada normal y esperada; sin casos límite, errores ni fronteras | Clases de equivalencia (grupos de entradas que se comportan igual) y análisis de valores límite (probar los extremos) en el plan de pruebas |
| **Aserciones débiles** | `assert result is not None` | Revisar cada aserción: ¿qué error la haría fallar? |
| **Pruebas modificadas para que pasen** | Se cambian los valores esperados, se omiten pruebas o se añade `try/except` (código que oculta errores) | Revisar el diff de tests/; prohibir editar pruebas en el prompt |
| **Exceso de mocks** | Sustituye lo que se está probando por un falso (un mock) | Usar dependencias reales (contenedores) para el comportamiento de integración (cómo funcionan las partes en conjunto) |
| **Pruebas inestables (flaky)** (a veces pasan, a veces fallan) | `sleep` (pausar el programa), relojes reales, estado compartido, dependencia del orden | Inyectar relojes (pasar un falso que controlas); aislar el estado; ejecutar las pruebas repetidamente y en orden aleatorio |

## Estructuras de datos y algoritmos

Se tratan en [06 Modelos de costo y complejidad](../modules/06-cost-models-and-complexity/), [07 Estructuras de datos fundamentales](../modules/07-core-data-structures/), [08 Algoritmos en la práctica](../modules/08-algorithms-in-practice/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Cuadrático accidental** (el tiempo de ejecución crece con el cuadrado de la entrada) | `if x in some_list` dentro de un bucle; concatenación de cadenas en bucles | Revisión de complejidad; benchmark (medir) con entradas 10× y 100× mayores |
| **Estructura equivocada** | Una lista donde correspondería un conjunto (sin duplicados, con comprobación rápida de pertenencia) o un diccionario (tabla de clave-valor); una ordenación completa donde correspondería un heap (estructura que mantiene a mano el mejor elemento) | Preguntarse «¿qué operaciones dominan?» y elegir la estructura en consecuencia |
| **Error por uno (off-by-one)** | Un bucle o rango se ejecuta un paso de más o de menos: límites de bucle erróneos, extremos de slices, punto medio de la búsqueda binaria | Pruebas de frontera; invariantes de bucle (hechos que se cumplen en cada iteración de un bucle) |
| **Afirmaciones incorrectas sobre la complejidad** | Un comentario dice O(log n) (el costo crece muy lentamente con la entrada) para código que es O(n) (el costo crece al mismo ritmo que la entrada) | Medir el crecimiento; razonarlo tú mismo |
| **Profundidad de recursión** | Una función que se llama a sí misma con demasiados niveles de profundidad y se cae con entradas grandes | Probar con entradas grandes y degeneradas |
| **No determinismo por el orden** | Los resultados dependen del orden en que un conjunto o una tabla hash lista los elementos | Criterios de desempate explícitos; ejecuciones repetidas |

## Sistemas de cómputo y sistemas operativos

Se tratan en [09 Cómo ejecutan las computadoras los programas](../modules/09-how-computers-execute-programs/), [10 Sistemas operativos](../modules/10-operating-systems/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Dinero en punto flotante** | `price = 19.99` almacenado como un decimal aproximado (punto flotante), de modo que las sumas se desvían | Centavos enteros o tipos decimales; revisar todo el manejo de dinero |
| **Desbordamiento de enteros** (un número demasiado grande para el espacio reservado) | IDs o contadores de 32 bits que dan la vuelta y pasan a negativo o a cero | Comprobar el ancho de columnas y variables frente a las estimaciones de crecimiento |
| **Fugas de recursos** | Archivos, sockets (conexiones de red) o conexiones de base de datos que no se cierran en las rutas de error | Gestores de contexto (una construcción de Python que garantiza la limpieza); pruebas que agoten los recursos |
| **Errores de codificación de texto** | Supone que solo hay caracteres básicos del inglés (ASCII); mezcla bytes sin procesar con texto | Entradas de prueba en Unicode (el conjunto de caracteres de todos los idiomas); codificaciones explícitas (la regla que asigna caracteres a bytes) |
| **Errores de permisos** | Archivos que cualquiera puede modificar; ejecución como root (la cuenta de administrador con todos los poderes) | Revisar los modos de archivo (la configuración de permisos) y los usuarios de los contenedores |
| **Ignorar señales y el apagado** | Sin apagado ordenado (terminar el trabajo en curso antes de salir); se pierde el trabajo en curso con SIGTERM (el mensaje del sistema operativo que significa «por favor, detente») | Matar el proceso durante las pruebas |

## Concurrencia

Se trata en [11 Concurrencia](../modules/11-concurrency/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Condición de carrera de comprobar y actuar** | Leer, decidir y escribir sin atomicidad (como un solo paso indivisible), de modo que otra solicitud puede colarse en medio | Pruebas de estrés con muchos clientes concurrentes; restricciones de la base de datos |
| **Candados dentro del proceso en sistemas multiproceso** | `threading.Lock` (un candado que funciona dentro de un único programa en ejecución) protegiendo datos compartidos entre workers o hosts | Preguntarse «¿cuántos procesos (copias en ejecución) ejecutan esto?»; usar mecanismos de la base de datos o distribuidos |
| **Interbloqueo (deadlock)** | Candados adquiridos en un orden incoherente | Orden coherente de adquisición de candados; timeouts; pruebas de estrés |
| **Bloqueo en código asíncrono** | Esperar una operación lenta (de archivo o de red) dentro de una función `async` detiene el bucle de eventos (el único planificador que ejecuta todas las tareas asíncronas) | Revisar las rutas asíncronas; medir la latencia (tiempo de respuesta) bajo carga |
| **Estado mutable compartido e inseguro** | Diccionarios globales (tablas de clave-valor) o cachés (copias almacenadas de datos) modificados por varios manejadores a la vez | Identificar todo el estado compartido durante la revisión |

## Redes, APIs y la web

Se tratan en [12 Redes y la web](../modules/12-networking-and-the-web/), [16 Diseño de APIs y contratos](../modules/16-api-design-and-contracts/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Timeouts ausentes** | Los clientes HTTP y de base de datos esperan una respuesta indefinidamente por defecto | Revisar cada llamada remota; inyectar latencia (añadir un retraso artificial) |
| **Códigos de estado incorrectos** (el número de tres dígitos del resultado en una respuesta HTTP) | 200 (éxito) con un cuerpo de error; 500 (fallo del servidor) para errores del cliente | Pruebas de contrato; especificación del formato de errores |
| **Reintentos no idempotentes** | Los POST reintentados (solicitudes HTTP que crean cosas) generan duplicados | Claves de idempotencia (etiquetas únicas que permiten al servidor reconocer una repetición); pruebas de solicitudes duplicadas |
| **Cambios que rompen la API** | Campos renombrados o eliminados; significado modificado | Pruebas de contrato (comprobaciones de que se mantiene la interfaz); política de versionado |
| **Respuestas sin límite** | Sin paginación (devolver los resultados por páginas); se devuelve completo un `SELECT *` (un comando SQL que lee todas las columnas de todas las filas) | Límites; pruebas de paginación con muchos datos |
| **Escuchar en 0.0.0.0** | Servidores de desarrollo que escuchan en todas las interfaces de red, de modo que otras máquinas pueden acceder a ellos | Revisar las direcciones de enlace y las asignaciones de puertos (qué puertas están abiertas a la red) |

## Diseño y mantenibilidad

Se tratan en [13 Calidad del código y modularidad](../modules/13-code-quality-and-modularity/), [14 Diseño orientado a objetos y funcional](../modules/14-object-oriented-and-functional-design/), [17 Revisión de código](../modules/17-code-review/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Lógica duplicada** | Dos versiones de la misma regla que acaban divergiendo | Buscar código similar; una única fuente de verdad |
| **Sobreingeniería** | Maquinaria de diseño elaborada (fábricas abstractas, sistemas de plugins) para un solo caso de uso | Preguntarse «¿cómo sería la versión más simple?» |
| **Objetos dios y funciones largas** | Una clase (un plano para crear objetos) o una función lo hace todo | Revisión de tamaño y de responsabilidades |
| **Mal uso de la herencia** | Jerarquías profundas de clases construidas unas sobre otras; subclases que rompen las promesas de la clase padre | Preferir la composición (construir a partir de piezas); comprobar la sustituibilidad (una subclase funciona allí donde funciona su clase padre) |
| **Incoherencia con las convenciones del código** | Un nuevo estilo de manejo de errores, una biblioteca nueva para una necesidad ya cubierta | Archivo de convenciones; revisar frente al código vecino |
| **Código muerto y de relleno** | Funciones sin usar; stubs con `TODO` (marcadores sin terminar) que parecen completos | Informes de cobertura (qué líneas ejecutaron las pruebas); buscar TODO y `pass` («no hacer nada» en Python) |

## Datos y bases de datos

Se trata en [15 Modelado de datos y bases de datos](../modules/15-data-modeling-and-databases/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Consultas N+1** | Una consulta a la base de datos para obtener una lista y luego una consulta más por cada elemento | Registro de consultas; contar las consultas por solicitud |
| **Índices ausentes** | Escaneos completos de tablas (leer todas las filas) en búsquedas habituales porque no existe un índice (un atajo de búsqueda) | `EXPLAIN` (un comando que muestra cómo ejecuta la base de datos una consulta); pruebas con tamaños de datos realistas |
| **Restricciones ausentes** | Reglas que siempre deben cumplirse y que solo se hacen cumplir en el código de la aplicación | Restricciones de unicidad, de clave foránea (vínculos entre tablas) y de comprobación (check) en el esquema (la estructura de la base de datos) |
| **Suposiciones erróneas sobre el aislamiento** | Supone que las transacciones (grupos de cambios que tienen éxito o fallan juntos) se ejecutan de una en una | Conocer el nivel de aislamiento por defecto de tu base de datos (cuánto ven de las demás las transacciones simultáneas); probar las anomalías (resultados sorprendentes) |
| **Migraciones inseguras** (cambios por script en la estructura de una base de datos) | Eliminar columnas que el código en ejecución aún usa; bloqueos largos de tablas | Migraciones de expandir y contraer (añadir lo nuevo, migrar y quitar lo antiguo); revisar los planes de migración |
| **La base de datos de pruebas difiere de la de producción** (el sistema en vivo) | SQLite (una base de datos pequeña basada en un archivo) en las pruebas, PostgreSQL (un programa de base de datos más grande) en producción | Ejecutar las pruebas contra el motor real en un contenedor |

## Seguridad

Se trata en [18 Seguridad](../modules/18-security/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Inyección** | Cadenas de SQL, de shell o de plantillas construidas a partir de la entrada del usuario, lo que permite a un atacante colar comandos | Consultas parametrizadas (la entrada se pasa por separado del comando); sin comandos construidos con cadenas; pruebas de seguridad |
| **Autorización ausente (IDOR: referencia directa insegura a objetos)** | Se obtiene un recurso por ID sin comprobar que quien lo pide es su propietario | Pruebas de matriz de autorización (una tabla de quién puede hacer qué, con cada celda probada) |
| **Criptografía y autenticación débiles** | Contraseñas revueltas con métodos rápidos (MD5/SHA); JWT (un token de inicio de sesión firmado) con `alg: none` (sin firma); claves fijadas en el código | Revisar frente a bibliotecas y configuraciones que se sabe que son correctas |
| **Secretos en el código o en los registros** | Claves de API (contraseñas para programas) en el código fuente; tokens registrados en logs | Escaneo de secretos en CI; revisión de registros (logs: el registro de lo que hizo un programa) |
| **Deserialización insegura** (reconstruir objetos a partir de datos almacenados) | `pickle.load`, YAML inseguro (un formato de datos en texto) con entrada no confiable, lo que puede ejecutar código del atacante | Prohibirlo en las convenciones; revisarlo |
| **Inyección de prompts (prompt injection)** | Texto no confiable (documentos, páginas web, issues) que dirige a un agente o a una función con LLM | Tratar la entrada del modelo como no confiable; limitar los permisos del agente; separar las instrucciones de los datos |
| **Valores por defecto inseguros** | Modo de depuración, CORS permisivo (una regla del navegador sobre qué sitios web pueden llamar al tuyo), páginas de error detalladas | Revisión de la configuración de producción |

## Fiabilidad, operaciones y entrega

Se tratan en [19 Fiabilidad y observabilidad](../modules/19-reliability-and-observability/), [20 Entrega: CI/CD y despliegue](../modules/20-delivery-ci-cd-and-deployment/), [22 Depuración y código heredado](../modules/22-debugging-and-legacy-code/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Tormentas de reintentos** | Reintentos sin backoff (esperas crecientes), jitter (variación aleatoria) ni topes en todas las capas | Número de intentos en el peor caso; inyección de fallos (romper cosas deliberadamente) |
| **Errores tragados** | `except: pass` (captura cualquier error y no hace nada); errores registrados e ignorados | Revisar las rutas de error; alertar sobre las tasas de error |
| **Registros inútiles** | Sin estructura, sin ID de solicitud (una etiqueta única por solicitud) o que lo registran todo | Convenciones de registro; seguir una solicitud de principio a fin |
| **Comprobaciones de salud que mienten** | La página de estado `/healthz` siempre devuelve 200 (OK) incluso cuando algo está roto | Matar una dependencia y observar el estado de salud |
| **Despliegues irreversibles** | Sin ruta de reversión (forma de volver a la versión anterior); cambio en la base de datos atado a un cambio de código | Ensayo de reversión |
| **Depurar adivinando** | La IA propone correcciones sin reproducir el error | Reproducir primero con una prueba que falle; bisecar (reducir a la mitad el rango de cambios hasta encontrar al culpable) |
| **Causa raíz errónea dicha con seguridad** | Una historia plausible que no coincide con la evidencia | Exigir evidencia de registros, trazas o experimentos |

## Diseño de sistemas y sistemas distribuidos

Se tratan en [23 Fundamentos del diseño de sistemas](../modules/23-system-design-fundamentals/), [24 Patrones de sistemas distribuidos](../modules/24-distributed-systems-patterns/), [25 Documentos de diseño y estimación](../modules/25-design-documents-and-estimation/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Afirmaciones de «exactamente una vez»** | Supone que los mensajes se entregan exactamente una vez | Diseñar para al menos una vez (un mensaje puede repetirse); consumidores idempotentes (seguros de ejecutar dos veces); inyección de duplicados (probar con repeticiones deliberadas) |
| **Inconsistencia de la caché** | Datos obsoletos (desactualizados); orden de invalidación incorrecto (invalidación: eliminar copias antiguas de la caché); errores guardados en caché | Requisitos explícitos de consistencia; pruebas que actualizan y luego leen |
| **Ignorar el fallo parcial** | Supone que todas las llamadas tienen éxito o fallan juntas | Análisis de modos de fallo por componente |
| **Colas sin límite** | La sobrecarga queda oculta hasta que se agota la memoria | Colas acotadas; contrapresión (backpressure: frenar a los emisores); alertas por antigüedad de la cola |
| **Arquitectura de palabras de moda** | Microservicios (muchos servicios pequeños que cooperan), Kafka (un sistema de mensajería) y Kubernetes (un sistema para ejecutar muchos contenedores) para una aplicación pequeña | Primero requisitos y estimaciones; justificar cada componente |
| **Estimaciones desviadas en órdenes de magnitud** | Errores de unidades; confusión entre por segundo y por día | Rehacer tú mismo la aritmética; contrastarla con sistemas conocidos |

## Componentes de IA y práctica profesional

Se tratan en [26 Componentes de IA dentro del software](../modules/26-ai-components-inside-software/), [27 Práctica profesional](../modules/27-professional-practice/).

| Fallo | Cómo se manifiesta | Cómo detectarlo |
|---|---|---|
| **Sin evaluación** | Una función con LLM (modelo de lenguaje grande) juzgada con «se ve bien» a partir de unos pocos ejemplos | Conjuntos de datos de referencia (golden datasets: ejemplos de referencia revisados a mano); evaluaciones automatizadas (pruebas de calidad repetibles); seguimiento de regresiones (detectar lo que empeoró) |
| **Costo y latencia del LLM sin límite** | Sin timeouts, caché (reutilizar respuestas anteriores) ni límites de frecuencia (topes a la cantidad de llamadas) en las llamadas al modelo | Presupuestos; timeouts; alternativas de respaldo (fallbacks) |
| **Confiar en la salida del modelo** | La salida de un LLM pasa directamente a SQL, shell o HTML | Validar y escapar (volver inofensiva) como cualquier entrada no confiable |
| **Problemas de licencia y procedencia** | Copias literales de código cuya licencia prohíbe ese uso, o cuyo origen se desconoce | Escaneo de licencias; revisar los bloques grandes generados |
| **Vacíos de responsabilidad** | «Lo escribió la IA» | Eres responsable de lo que entregas. Revísalo en consecuencia |

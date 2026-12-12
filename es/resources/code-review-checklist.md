# Lista de verificación para revisión de código

Úsala con cada diff (la lista de líneas que un cambio añade y elimina). Una revisión de código es la lectura cuidadosa del cambio de otra persona antes de que se incorpore al proyecto principal. No necesitarás todos los puntos cada vez; recorre los encabezados y profundiza en los que apliquen. Los módulos añaden listas específicas de cada tema; esta es la lista principal. Consulta el [módulo 17](../modules/17-code-review/) para saber cómo llevar a cabo una revisión. Los términos que no conozcas están definidos en el [glosario](glossary.md).

## 0. Antes de leer el código

- [ ] Sé **qué se supone que hace este cambio**: la especificación (la descripción precisa del comportamiento requerido), el ticket (una tarea registrada) o la descripción de la PR (pull request, un cambio propuesto). Si no puedo expresarlo en una frase, pregunto antes de revisar.
- [ ] El cambio es **lo bastante pequeño para revisarlo** (aproximadamente menos de 400 líneas modificadas). Si no lo es, pido que se divida.
- [ ] Lo he **ejecutado**, o al menos he ejecutado las pruebas yo mismo. Que la CI (el sistema automático de compilación y pruebas) pase no es lo mismo que funcionar.
- [ ] He comprobado **qué archivos cambiaron**. Los archivos inesperados (lockfiles, que registran las versiones exactas de las dependencias; archivos de configuración, es decir, de ajustes; módulos no relacionados; pruebas eliminadas) son una señal de alarma.

## 1. Corrección

- [ ] ¿El código hace lo que dice la especificación, para **cada** requisito indicado, y no algo parecido?
- [ ] **Casos límite** (entradas poco comunes pero válidas): entrada vacía, un solo elemento, tamaño máximo, cero, números negativos, duplicados, `None`/`null` («sin valor»), Unicode (caracteres que no son del inglés), cadenas muy largas.
- [ ] **Fronteras:** errores por uno (un paso de más o de menos) en bucles, slices (subrangos de una lista), rangos, paginación (resultados por páginas) y ventanas de tiempo (`<` frente a `<=`).
- [ ] **Rutas de error:** ¿qué ocurre cuando falta el archivo, falla la red o la entrada está mal formada? ¿Los errores se manejan, se propagan a quien llama o se silencian sin avisar?
- [ ] **Estado:** ¿se modifican de forma inesperada objetos mutables compartidos? ¿Hay estado global oculto (valores que cualquier código puede cambiar)? ¿Los argumentos por defecto son mutables (modificables y, por tanto, compartidos entre llamadas)?
- [ ] **Tipos y unidades:** dinero en centavos enteros, horas en UTC (el estándar horario mundial), unidades explícitas (ms frente a s, bytes frente a KB) y división entera frente a división de punto flotante (decimal).
- [ ] **Concurrencia:** ¿se accede a algún estado compartido desde varios hilos, procesos o solicitudes? ¿Hay una secuencia de comprobar y luego actuar (mirar y después cambiar) que necesite un candado (acceso de uno en uno), una transacción (cambios que tienen éxito o fallan juntos) o una operación atómica (un único paso indivisible)? ¿El orden de adquisición de los candados es coherente? ([módulo 11](../modules/11-concurrency/))
- [ ] **Determinismo** (misma entrada, misma salida): ¿la salida depende del orden en que un conjunto o diccionario lista sus elementos, de la hora o de la aleatoriedad sin semilla (un valor inicial que hace repetible la aleatoriedad)?

## 2. Pruebas

- [ ] ¿Hay pruebas para el **comportamiento nuevo** y fallan sin el cambio? (Deshaz la corrección, mentalmente o de verdad, y comprueba si alguna prueba falla).
- [ ] ¿Los valores esperados provienen de un **oráculo independiente** (una fuente de respuestas correctas: la especificación, un cálculo a mano, una referencia que se sabe correcta) y no de ejecutar el código que se está probando?
- [ ] ¿Se prueban los **casos límite y las rutas de error**, y no solo el camino feliz (el caso normal, sin errores)?
- [ ] ¿Las aserciones son **específicas**? `assert result` y `assert len(x) > 0` rara vez detectan errores.
- [ ] ¿Se ha **simulado con un mock algo que no debería**? (Un mock es un sustituto falso de un componente real). Simular la base de datos en una prueba sobre el comportamiento de la base de datos no demuestra nada.
- [ ] ¿Se **eliminó, omitió o debilitó** alguna prueba existente? Es una «corrección» habitual de la IA.
- [ ] ¿Las pruebas son **deterministas**: sin `sleep` (pausar durante un tiempo fijo), reloj real, red ni dependencia del orden de las pruebas?

## 3. Seguridad ([módulo 18](../modules/18-security/))

- [ ] La **entrada no confiable** (cuerpos de solicitudes, parámetros de consulta y encabezados, que son partes de una solicitud web; archivos; salida de un LLM; contenido de documentos) se valida (se comprueba que esté bien formada y esté permitida) antes de usarla.
- [ ] **Sin inyección** (entrada de un atacante que se ejecuta como comandos): el SQL usa consultas parametrizadas (la entrada se pasa por separado del comando); ningún comando de shell se construye a partir de cadenas; ningún `eval`/`exec` (funciones que ejecutan texto como código); la salida HTML está escapada (los caracteres especiales se vuelven inofensivos).
- [ ] **Autenticación y autorización:** cada endpoint comprueba *quién* llama y *si puede acceder a este recurso concreto* (sin IDOR: leer los datos de otra persona cambiando un ID).
- [ ] **Secretos** (contraseñas, claves, tokens): ninguno en el código, las pruebas, los registros (logs), los mensajes de error ni el historial de commits (el registro guardado de los cambios). La configuración proviene del entorno (ajustes suministrados desde fuera del código).
- [ ] **Contraseñas** con hash (revueltas en un solo sentido) mediante argon2id, bcrypt o scrypt (métodos deliberadamente lentos), nunca con SHA/MD5 simples ni con cifrado reversible.
- [ ] **Deserialización:** nada de `pickle` (un formato de Python que puede ejecutar código al cargarse), `yaml.load` sin un cargador seguro ni similares con datos no confiables. (Deserializar es reconstruir objetos a partir de datos almacenados).
- [ ] **Dependencias:** cada dependencia nueva existe, está bien escrita (typosquatting: nombres falsos que imitan a los reales), tiene mantenimiento, es compatible en licencia (su licencia permite tu uso) y está fijada (bloqueada en una versión exacta).
- [ ] **Exposición:** los servidores escuchan en `127.0.0.1` (solo aceptan conexiones desde esta computadora) salvo que se pretenda exponerlos; no hay modo de depuración en la configuración de producción (los ajustes del sistema en vivo); CORS (la regla del navegador sobre qué sitios web pueden llamar al tuyo) no es `*` (cualquiera) con credenciales.
- [ ] Los **registros (logs)** no contienen contraseñas, tokens ni datos personales.

## 4. Rendimiento ([módulos 06](../modules/06-cost-models-and-complexity/), [07](../modules/07-core-data-structures/), [15](../modules/15-data-modeling-and-databases/))

- [ ] ¿Cuál es la **complejidad** (cómo crece el costo al crecer la entrada) de las operaciones principales? ¿Hay algún O(n²) accidental (el costo crece con el cuadrado de la entrada), como una búsqueda en una lista dentro de un bucle?
- [ ] **Base de datos:** ¿hay patrones de consultas N+1 (una consulta para una lista y luego una más por cada elemento)? ¿Las consultas usan índices (atajos de búsqueda)? ¿Hay `SELECT *` sin límite (leer todas las columnas de todas las filas) y sin `LIMIT` (un tope de filas devueltas)?
- [ ] **E/S:** ¿se repite trabajo dentro de bucles (abrir archivos, llamadas de red, recompilar expresiones regulares)? ¿Se leen archivos grandes completos en memoria cuando bastaría el streaming (procesarlos pieza a pieza)?
- [ ] ¿Hay afirmaciones sobre rendimiento en los comentarios o en la PR? ¿Hay una **medición** que las respalde?

## 5. Fiabilidad ([módulos 19](../modules/19-reliability-and-observability/), [24](../modules/24-distributed-systems-patterns/))

- [ ] Cada llamada de red o remota tiene un **timeout** (una espera máxima antes de rendirse).
- [ ] Los **reintentos** usan backoff (esperas crecientes) con jitter (variación aleatoria) y un tope, y solo para operaciones que son seguras de reintentar (idempotentes: hacerlas dos veces tiene el mismo efecto que hacerlas una).
- [ ] Las colas (filas de trabajo en espera), los búferes (áreas de almacenamiento temporal), las cachés (copias almacenadas de datos) y las colecciones en memoria están **acotados** (tienen un límite de tamaño).
- [ ] **Fallo parcial:** si falla el paso 2 de 3, ¿el sistema queda en un estado consistente? ¿Hay una transacción o una compensación?
- [ ] Los **recursos** (archivos, conexiones, candados) se liberan en todos los caminos, incluso cuando ocurre un error (excepción) (`with` y `finally` son construcciones de Python que garantizan la limpieza).
- [ ] **Observabilidad:** ¿podemos saber, a partir de los registros (logs, registros de eventos) y las métricas (mediciones a lo largo del tiempo), que este código está fallando en producción? ¿Los errores se registran con contexto?
- [ ] **Despliegue:** ¿se puede revertir este cambio (deshacerlo volviendo a la versión anterior) con seguridad? ¿Las migraciones de esquema (cambios en la estructura de una base de datos) son compatibles hacia atrás con la versión anterior del código?

## 6. Mantenibilidad ([módulos 13](../modules/13-code-quality-and-modularity/), [14](../modules/14-object-oriented-and-functional-design/))

- [ ] Los **nombres** dicen qué son y qué hacen las cosas. Quien lee puede seguir el código sin la descripción de la PR.
- [ ] Cada función o clase tiene **una sola tarea**; nada es excesivamente largo ni está anidado en exceso.
- [ ] **Sin duplicación** de lógica que debe mantenerse sincronizada (dos tokenizadores, dos rutinas de validación).
- [ ] **Las abstracciones se ganan su lugar**: sin interfaces especulativas (operaciones declaradas de un componente), fábricas (código que crea objetos) ni capas para un único uso.
- [ ] **Los comentarios explican el porqué**, no el qué. Sin comentarios obsoletos ni engañosos.
- [ ] Coherente con las **convenciones del código existente**: estilo, manejo de errores, bibliotecas, estructura del proyecto.
- [ ] Sin **código muerto**, bloques comentados, impresiones de depuración ni TODO sueltos sin ticket.

## 7. Señales de alerta propias de la IA

Estos patrones aparecen con mucha más frecuencia en el código generado por IA. Cada uno es una señal para mirar con más atención.

- [ ] **APIs alucinadas** (funciones inventadas): funciones, parámetros, opciones de comandos o paquetes que no existen en la versión fijada. Consulta la documentación o ejecútalo.
- [ ] **Comentarios erróneos dichos con seguridad:** un docstring dice «seguro para hilos», «O(1)» o «maneja todos los casos límite». Verifica cada afirmación.
- [ ] **Ampliación silenciosa del alcance:** cambios en archivos o comportamientos que nadie pidió; refactorizaciones del tipo «ya que estaba aquí».
- [ ] **Pruebas torcidas para que pasen:** aserciones (las comprobaciones dentro de las pruebas) relajadas, valores esperados actualizados para que coincidan con una salida errónea, pruebas marcadas con `skip`, `try/except` demasiado amplios (manejo de errores que lo captura todo) añadidos.
- [ ] **Excepciones tragadas:** `except Exception: pass`, o devolver un valor por defecto que oculta el fallo.
- [ ] **Lógica de relleno:** `# TODO: implement`, valores de retorno fijados en el código o stubs que a primera vista parecen completos.
- [ ] **Duplicados incoherentes:** el mismo concepto implementado dos veces de formas ligeramente distintas porque el agente perdió el hilo del contexto.
- [ ] **Modismos obsoletos:** APIs en desuso o patrones antiguos de bibliotecas procedentes de los datos de entrenamiento.
- [ ] **Sobreingeniería:** capas, genéricos (código escrito para funcionar con muchos tipos) o sistemas de configuración que exceden con mucho lo que la tarea necesita.
- [ ] **Números plausibles pero sin verificar:** constantes, límites o fórmulas que parecen razonables pero no coinciden con la especificación.
- [ ] **Licencia y procedencia:** bloques grandes copiados literalmente que podrían proceder de código con licencia.

## Cómo escribir la revisión

- Empieza por los problemas **más graves**. Marca la gravedad de cada comentario (qué tan serio es): **bloqueante**, **conviene corregir** o **detalle menor** (nit).
- Haz que los comentarios sean **accionables**: di qué está mal, por qué importa y qué lo arreglaría. «Este SELECT seguido de INSERT puede reservar dos veces con solicitudes concurrentes; usa una restricción de unicidad o `SELECT … FOR UPDATE`» es mejor que «¿problema de concurrencia?».
- Haz preguntas cuando tengas dudas, y **aprueba solo aquello por lo que aceptarías que te llamaran de guardia** (que te despertaran si falla en producción).

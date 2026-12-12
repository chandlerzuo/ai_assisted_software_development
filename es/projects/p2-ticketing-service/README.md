# P2: Servicio de venta de entradas para eventos

> **Individual o en parejas** · Se publica: semestre 1, semana 13 · Documento de diseño: semestre 1, semana 14 · Entrega: semestre 2, semana 4 · Peso: 15 %
> **Se apoya en:** [10 Sistemas operativos](../../modules/10-operating-systems/), [11 Concurrencia](../../modules/11-concurrency/), [12 Redes y la web](../../modules/12-networking-and-the-web/), [13 Calidad del código y modularidad](../../modules/13-code-quality-and-modularity/), [14 Diseño orientado a objetos y funcional](../../modules/14-object-oriented-and-functional-design/), [15 Modelado de datos y bases de datos](../../modules/15-data-modeling-and-databases/), [16 Diseño de APIs y contratos](../../modules/16-api-design-and-contracts/). La revisión de seguridad usa [18 Seguridad](../../modules/18-security/).

## Descripción general

Construirás `tixd`, una API HTTP para vender asientos de eventos. Una API (interfaz de programación de aplicaciones) es un menú de peticiones que un programa ofrece a otros programas; HTTP es el lenguaje de petición y respuesta de la web, de modo que los clientes envían peticiones como «listar eventos» y el servicio (un programa que sigue en ejecución y las atiende) devuelve respuestas. Los usuarios exploran eventos, colocan una **retención temporal (hold)** sobre asientos concretos y **confirman** la retención para completar una reserva. Las retenciones expiran si no se confirman.

El servicio parece sencillo. Lo difícil es que **dos personas nunca deben terminar con el mismo asiento**, incluso cuando cientos de peticiones llegan en el mismo instante (de forma concurrente), los clientes reintentan tras un tiempo de espera agotado (dejan de esperar y vuelven a enviar la petición) y las retenciones expiran a mitad de una petición. Los sistemas de IA escriben con regularidad código que supera todas las pruebas de un solo usuario y reserva dos veces el mismo asiento bajo carga (mucho tráfico simultáneo). Tú demostrarás que el tuyo no lo hace.

## Objetivos de aprendizaje

- Modelar un dominio (el tema del mundo real, aquí las entradas) con entidades (las cosas que registra), invariantes (hechos que deben cumplirse siempre) y transiciones de estado (los cambios permitidos entre estados) (14, 15).
- Diseñar una API REST (una API web construida en torno a recursos con nombre y métodos HTTP estándar) con contratos claros (reglas exactas para las peticiones y las respuestas), semántica de errores (cómo se ve cada fallo) e idempotencia (repetir una petición es seguro) (12, 16).
- Usar transacciones de base de datos (grupos de cambios que tienen éxito o fracasan juntos), restricciones (reglas que la propia base de datos hace cumplir) y niveles de aislamiento (cuánto pueden ver unas de otras las transacciones simultáneas) para hacer cumplir los invariantes (15).
- Encontrar y eliminar condiciones de carrera (errores que dependen del momento en que ocurren las peticiones simultáneas); construir un arnés de pruebas de concurrencia (un programa que somete al servicio a la presión de muchos clientes simultáneos) (11).
- Implementar correctamente la autenticación (quién eres) y la autorización (qué puedes hacer); elaborar el modelo de amenazas de un servicio (enumerar lo que podría salir mal y cómo prevenirlo) (18).
- Empaquetar un servicio con una base de datos para que se ejecute con un solo comando, usando contenedores (programas empaquetados y aislados) (10, y un adelanto del 20).

## Especificación

### Dominio

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> HELD: retener
    HELD --> AVAILABLE: la retención expira / se libera
    HELD --> BOOKED: confirmar (antes de expirar)
    BOOKED --> AVAILABLE: reserva cancelada
```

- **Evento (Event):** `id`, `name`, `venue`, `starts_at` (UTC, el estándar horario mundial; ISO 8601, un formato de texto estándar para fechas y horas), `status` (`DRAFT`, `ON_SALE`, `CLOSED`).
- **Asiento (Seat):** pertenece exactamente a un evento; `section`, `row`, `number`, `price_cents` (un entero, nunca punto flotante, que almacena los decimales solo de forma aproximada).
- **Retención (Hold):** un conjunto de 1–8 asientos de un mismo evento, propiedad de un usuario, con `expires_at = created_at + 5 minutes`.
- **Reserva (Booking):** se crea al confirmar una retención; pertenece al usuario de la retención; hace referencia a los mismos asientos.
- **Usuario (User):** `id`, `email`, `password_hash` (una forma irreversible, «revuelta», de la contraseña), `role` (`CUSTOMER` u `ORGANIZER`).

### Invariantes (deben cumplirse en todo momento, con cualquier intercalado de peticiones)

- **I1.** Un asiento está como máximo en una retención activa o en una reserva activa, nunca en ambas y nunca en dos de la misma clase. (Activa significa que no ha expirado, ni se ha liberado, ni se ha cancelado.)
- **I2.** Una reserva solo puede crearse a partir de una retención no expirada que pertenezca al usuario que hace la petición.
- **I3.** Una retención expirada nunca bloquea una nueva retención sobre los mismos asientos, *haya o no se haya ejecutado ya un trabajo de limpieza (una tarea en segundo plano que ordena los registros antiguos)*.
- **I4.** La misma clave de idempotencia con el mismo cuerpo de petición nunca crea más de una retención o reserva.
- **I5.** Los importes de dinero son enteros en centavos, y el total de una reserva es igual a la suma de los precios de sus asientos en el momento de la retención.

### Requisitos funcionales y API

Todos los endpoints (URLs que aceptan peticiones) están bajo `/v1` (la versión 1 de la API), aceptan y devuelven JSON (un formato de texto para datos estructurados) y usan el formato de error que se muestra abajo. Las horas son UTC en ISO 8601. `GET`, `POST`, `PATCH` y `DELETE` son métodos HTTP que indican qué hace la petición (leer, crear, actualizar parcialmente, eliminar); `{id}` en una ruta representa el ID de un elemento concreto.

| Método y ruta | Autenticación | Descripción |
|---|---|---|
| `POST /v1/users` | ninguna | Registra `{email, password}`. Contraseñas: mínimo 12 caracteres; se almacenan con argon2id o bcrypt (métodos de «revuelto» de contraseñas deliberadamente lentos que resisten los intentos de adivinarlas). |
| `POST /v1/sessions` | ninguna | Inicia sesión; devuelve un token de portador (bearer token: una cadena que el cliente envía en las peticiones posteriores para demostrar quién es): ya sea un token aleatorio opaco almacenado en el servidor, o un JWT firmado (un token autocontenido que el servidor firma para que no se pueda falsificar) con una caducidad ≤ 1 h. |
| `GET /v1/events?status=ON_SALE&cursor=…&limit=…` | ninguna | Lista eventos con paginación por cursor (devolver los resultados por páginas, usando un marcador llamado cursor; `limit` ≤ 100 es el tamaño máximo de página). |
| `POST /v1/events` | ORGANIZER | Crea un evento con su mapa de asientos. |
| `PATCH /v1/events/{id}` | ORGANIZER (propietario) | Cambia `status`. No se puede devolver un evento a `DRAFT` una vez que tiene reservas. |
| `GET /v1/events/{id}/seats` | ninguna | Disponibilidad de asientos. Un asiento con una retención expirada se informa como `AVAILABLE`. |
| `POST /v1/holds` | CUSTOMER | `{event_id, seat_ids[]}`, con el encabezado obligatorio `Idempotency-Key` (información adicional que se envía junto con la petición; véase Idempotencia más abajo). Todo o nada: o se retienen todos los asientos o ninguno. Devuelve `201` con la retención, o `409` con la lista de los asientos no disponibles. |
| `DELETE /v1/holds/{id}` | propietario | Libera una retención. |
| `POST /v1/holds/{id}/confirm` | propietario | Requiere `Idempotency-Key`. Crea una reserva. `410 Gone` (el elemento existió pero ya no está disponible) si la retención ha expirado. |
| `GET /v1/bookings` | CUSTOMER | Solo las reservas de quien hace la llamada. |
| `POST /v1/bookings/{id}/cancel` | propietario | Permitido hasta 24 h antes de `starts_at`. Los asientos pasan a `AVAILABLE`. |
| `GET /healthz` | ninguna | `200` si el servicio puede alcanzar la base de datos (una comprobación de salud, health check: un endpoint sencillo al que llaman las herramientas de monitoreo para ver si el servicio funciona). |

**Formato de error** (todas las respuestas 4xx y 5xx):

```json
{ "error": { "code": "SEAT_UNAVAILABLE", "message": "human-readable", "details": { "seat_ids": ["..."] } } }
```

Códigos de estado (el número de tres dígitos de cada respuesta que indica cómo fue la petición): `400` validación (la petición estaba mal formada), `401` sin autenticar, `403` autenticado pero sin permiso, `404` no encontrado (también se usa cuando el recurso existe pero pertenece a otra persona, para no filtrar los ID), `409` conflicto, `410` retención expirada, `422` la misma clave de idempotencia reutilizada con un cuerpo distinto, `429` límite de frecuencia superado (demasiadas peticiones de un mismo cliente).

**Idempotencia** (hacer una petición dos veces tiene el mismo efecto que hacerla una): el servidor almacena `(user_id, idempotency_key) → (request_hash, response)` durante 24 horas. Una clave repetida con el mismo cuerpo devuelve la respuesta original. Una clave repetida con un cuerpo distinto devuelve `422`.

### Requisitos no funcionales

| ID | Requisito |
|---|---|
| NFR1 | **Cero violaciones de invariantes** en el arnés de concurrencia (más abajo): 500 clientes concurrentes (simultáneos) compitiendo por 100 asientos, ejecutado 20 veces. |
| NFR2 | Latencia p95 por debajo de 150 ms para `POST /v1/holds` con 50 clientes concurrentes en una laptop. La latencia es lo que tarda una petición; p95 significa que el 95 % de las peticiones son más rápidas que ese valor. Informa de p50/p95/p99 (la mediana y los percentiles 95 y 99). |
| NFR3 | `docker compose up` (Docker Compose inicia varios contenedores a la vez a partir de un único archivo de configuración) inicia el servicio y una base de datos PostgreSQL (un programa de base de datos muy usado). Las migraciones (cambios con script en la estructura de la base de datos) se ejecutan automáticamente. El servicio se enlaza únicamente a `127.0.0.1:8080`, es decir, acepta conexiones de tu propia computadora en el puerto 8080 y de ningún otro lugar. |
| NFR4 | La configuración y los secretos (como contraseñas y claves) proceden de variables de entorno (ajustes con nombre que se suministran desde fuera del código) o de un archivo `.env` excluido de git (listado para que git nunca lo guarde). Se incluye en el commit `.env.example`, una copia con valores falsos. |
| NFR5 | Registros JSON estructurados (el historial escrito de lo que hizo un programa, con una entrada legible por máquinas por línea) con un ID de petición (una etiqueta única para cada petición) en cada línea. Las contraseñas, los tokens y los números completos de aspecto de tarjeta nunca aparecen en los registros. |
| NFR6 | Límite de frecuencia por usuario (un tope de cuántas veces puede llamar un usuario) en `POST /v1/holds` (p. ej., 10/min), que devuelva `429` con un encabezado `Retry-After` (un encabezado de respuesta que indica al cliente cuánto debe esperar). |
| NFR7 | Los cambios de esquema se hacen mediante archivos de migración versionados, nunca a mano. |

**Pila tecnológica** (las tecnologías con las que construyes): Python con FastAPI (o Flask), o TypeScript con Fastify/Express. Son frameworks web, bibliotecas que se ocupan de las partes rutinarias de un servicio web. PostgreSQL es la base de datos. Puedes usar un ORM (mapeador objeto-relacional, una biblioteca que convierte objetos del código en filas de la base de datos y escribe por ti el SQL, el lenguaje de consulta de bases de datos), pero debes poder mostrar el SQL que genera para los caminos de retención y de confirmación.

El **pago** queda fuera del alcance de P2. Trata la confirmación como si estuviera pagada al instante. (En el módulo 19, laboratorio 19.2, ampliarás `confirm` para que llame a un proveedor de pagos falso y puedas practicar tiempos de espera y reintentos; el módulo 21 lo reutiliza.)

## El arnés de concurrencia (obligatorio)

Escribe `harness/` (una carpeta) como un programa independiente que:

1. Restablece la base de datos (la borra y la recrea) y crea un evento con 100 asientos.
2. Lanza N clientes concurrentes (500 por defecto), cada uno de los cuales inicia sesión e intenta retener entre 1 y 4 asientos al azar, y luego confirma con probabilidad 0.7, libera con probabilidad 0.1 o deja que la retención expire. (Para las pruebas, fija la expiración en 2 segundos mediante configuración.)
3. Reintenta al azar cerca del 10 % de las peticiones con la misma clave de idempotencia, simulando tiempos de espera agotados de los clientes.
4. Al terminar, consulta directamente la base de datos y **comprueba los invariantes I1–I5**, e imprime cualquier violación.
5. Imprime un resumen: peticiones, resultados por código de estado, violaciones (deben ser 0) y percentiles de latencia.

**Demuestra que el arnés funciona.** Crea una rama de git (una línea de trabajo aparte), `broken-on-purpose`, en la que tú (o la IA) elimines el bloqueo o la restricción (regla de la base de datos) que protege I1. Muestra que el arnés detecta violaciones allí. Un arnés que nunca falla no demuestra nada.

## Hitos

| Fecha | Hito | Qué entregas |
|---|---|---|
| Sem. 1, semana 14 | **M1: Documento de diseño** ([plantilla](../../resources/design-doc-template.md)) | Modelo de datos (tablas, claves, restricciones), contrato de la API (se recomienda un archivo OpenAPI, una descripción estándar y legible por máquinas de cada petición y respuesta), cómo se hace cumplir cada invariante, estrategia de concurrencia (cómo se evita que las peticiones simultáneas entren en conflicto), un primer borrador del modelo de amenazas y el plan de pruebas. Se revisa en clase. |
| Sem. 2, semana 2 | **M2: Servicio central** | Autenticación (inicio de sesión y permisos), eventos, retenciones y confirmación funcionando con pruebas; `docker compose up` funciona. |
| Sem. 2, semana 3 | **M3: Concurrencia e idempotencia** | El arnés pasa; la rama `broken-on-purpose` demuestra la detección. |
| Sem. 2, semana 4 | **M4: Entrega final** | Limitación de frecuencia, registros, un modelo de amenazas actualizado con mitigaciones (las defensas), resultados de carga, `AI_LOG.md` y una reflexión. |

> **Nota sobre la secuencia:** el documento de diseño se entrega antes de que se impartan los módulos 15–16. Trata M1 como un primer borrador. Se espera que revises el modelo de datos y la API después de esos módulos; documenta qué cambió y por qué.

## Flujo de trabajo obligatorio con IA

1. **Diseño antes que código.** M1 no contiene implementación. Usa la IA como revisora del diseño: «Este es mi esquema y mi flujo de retención. Describe tres intercalados de peticiones concurrentes que violarían I1».
2. **Los invariantes como especificación.** Dale a la IA los invariantes de forma explícita cuando delegues. Después *supón que los ignoró* y compruébalo.
3. **Lee el SQL.** Para los caminos de retención y confirmación, pon en `DESIGN.md` las sentencias SQL exactas que se ejecutan (a partir de los registros o del modo eco del ORM, que imprime cada sentencia), anotadas con los bloqueos (mecanismos que permiten que solo una tarea a la vez use unos datos) o las restricciones en que se apoyan.
4. **Revisa cada diff,** con especial atención a las secciones de seguridad y concurrencia de la [lista de verificación](../../resources/code-review-checklist.md).
5. **Registro de IA:** documenta al menos **tres defectos de concurrencia o de seguridad** que introdujo la IA y cómo los encontraste.

## Plan de pruebas obligatorio

- **Pruebas unitarias** (comprobaciones de pequeñas piezas de código de forma aislada) de la lógica del dominio: transiciones de estado, límites de expiración (exactamente en `expires_at`, 1 ms antes y después) y totales de precios.
- **Pruebas de API** contra una instancia real de PostgreSQL (en un contenedor), no SQLite (una base de datos pequeña basada en un archivo) ni mocks (sustitutos falsos): cada endpoint, cada código de error documentado y los extremos de la paginación (primera página, última página, resultado vacío).
- **Matriz de autorización:** para cada endpoint × {anónimo, otro cliente, propietario, organizador, otro organizador}, el código de estado esperado. Genera la matriz como una tabla y prueba cada celda.
- **Pruebas de idempotencia:** misma clave y mismo cuerpo; misma clave y distinto cuerpo; peticiones concurrentes con la misma clave.
- **Arnés de concurrencia** (arriba), incluida la demostración de `broken-on-purpose`.
- **Pruebas de seguridad:** intentos de inyección SQL (entradas manipuladas que engañan a la base de datos para que ejecute comandos elegidos por el atacante) en cada entrada de texto, cuerpos de tamaño excesivo, un token de un usuario eliminado, un token expirado, JWT manipulados (si usas JWT) e intentos de IDOR (Insecure Direct Object Reference, referencia directa e insegura a objetos: leer la retención de otro usuario solo con cambiar el ID en la petición).
- **Tiempo:** inyecta un reloj (pasa un reloj falso que tú controlas, en lugar de leer el real) para poder probar la expiración sin `sleep` (pausar el programa).

## Modelo de amenazas (obligatorio)

Un modelo de amenazas es una lista estructurada de lo que podría salir mal y de cómo lo previenes. Usa STRIDE (una lista de verificación de seis tipos de amenazas, que se enseña en el módulo 18) sobre un diagrama de flujo de datos (un dibujo de cómo se mueven los datos entre las partes de tu servicio). Como mínimo, aborda: el relleno de credenciales (credential stuffing) en el inicio de sesión (atacantes que prueban contraseñas filtradas de otros sitios), IDOR en retenciones y reservas, la reventa de asientos por bots que retienen todo (límites de retenciones por usuario), el robo de tokens, la inyección, los secretos en el repositorio y las vulnerabilidades de las dependencias (fallos de seguridad conocidos en las bibliotecas que usas; ejecuta `pip-audit` o `npm audit`, herramientas que los comprueban, y registra los resultados). Para cada amenaza: probabilidad, impacto, mitigación (la defensa) y la prueba que verifica la mitigación.

## Entregables

```
README.md            run, test, harness, and load instructions
docs/DESIGN.md       final design (and a "changes since M1" section)
docs/THREAT_MODEL.md
docs/openapi.yaml    (encouraged; the OpenAPI description of the API)
docs/LOAD.md         NFR1, NFR2 results and method
AI_LOG.md
REFLECTION.md
docker-compose.yml  .env.example  migrations/  src/  tests/  harness/   (src = source code)
```

## Rúbrica de calificación (100 puntos)

| Categoría | Puntos | Excelente | Débil |
|---|---|---|---|
| **Documento de diseño (M1) y revisiones** | 10 | Invariantes asociados a mecanismos; carreras anticipadas; registro de revisiones honesto | Solo el esquema; la concurrencia no se aborda |
| **Corrección de la API y contrato** | 15 | Coincide con la especificación, incluidos los códigos de error y la paginación; supera las pruebas ocultas de API del equipo docente | Códigos de estado incoherentes; validación ausente |
| **Corrección de la concurrencia** | 20 | Cero violaciones en las ejecuciones ocultas del arnés del equipo docente; mecanismo explicado con el SQL real; la rama rota demuestra la detección | Violaciones bajo carga, o «parece que funciona» sin evidencia |
| **Idempotencia y expiración** | 10 | I3 e I4 se cumplen incluso sin un trabajo de limpieza en ejecución y con peticiones duplicadas concurrentes | Los reintentos reservan dos veces; las retenciones expiradas bloquean asientos |
| **Seguridad** | 15 | Matriz de autorización probada por completo; sin IDOR; contraseñas con hash correcto; secretos fuera de git; modelo de amenazas con mitigaciones verificadas | Cualquier IDOR o inyección; contraseñas en texto plano o con hash rápido |
| **Pruebas** | 10 | Base de datos real; reloj inyectado; matriz completa; aserciones significativas | Los mocks ocultan el comportamiento de la base de datos que se prueba; sleeps; pruebas inestables |
| **Operabilidad** | 10 | Arranque con un solo comando; registros estructurados con ID de petición; health check; limitación de frecuencia; enlace a localhost | Configuración manual; los registros filtran secretos; se enlaza a `0.0.0.0` |
| **Proceso, git y registro de IA** | 10 | PR pequeñas y revisadas, mantenidas al día con `main` ([T2](../../toolkit/T2-git-collaboration/)); historial depurado antes de integrar ([T3](../../toolkit/T3-git-recovery-and-power-tools/)); un escaneo de secretos previo al commit; al menos 3 defectos detectados bien documentados; reflexión clara | Un único commit; force push sobre el trabajo de otras personas; sin registro |

**Límites automáticos:** una doble reserva reproducible en el arnés del equipo docente limita la calificación a 70. Secretos incluidos en commits: −10.

## Errores frecuentes y modos de fallo de la IA

- **Condición de carrera de comprobar y luego actuar.** `SELECT` (un comando SQL que lee datos) para comprobar que un asiento está libre y luego `INSERT` (un comando SQL que añade una fila) de la retención, en dos sentencias sin un bloqueo ni una restricción de unicidad (una regla que impide que dos filas tengan el mismo valor). Supera todas las pruebas secuenciales y falla bajo concurrencia. Se corrige con una garantía a nivel de la base de datos: una restricción de unicidad o de exclusión, `SELECT … FOR UPDATE` (lee filas y las bloquea para que nadie más las cambie) o un `UPDATE … WHERE status = 'AVAILABLE'` condicional que comprueba cuántas filas cambió realmente.
- **Bloqueos a nivel de aplicación.** Un `threading.Lock` de Python o un mutex de JS (un candado que solo un hilo a la vez puede mantener) «protege» el asiento. No funciona con varios procesos worker (copias separadas del programa en ejecución), que es como el servicio se ejecutará en realidad.
- **Expiración solo con cron.** (cron es un planificador que ejecuta tareas en momentos fijados.) Los asientos siguen bloqueados hasta que se ejecuta un trabajo de limpieza, lo que viola I3. La disponibilidad debe calcularse como «reservado, o retenido con `expires_at > now()`».
- **Confusión de relojes.** Mezclar el `now()` de la base de datos con el reloj de la aplicación, o usar la hora local en lugar de UTC. Elige una única fuente de verdad para las comparaciones de expiración.
- **Retenciones parciales.** Retener 3 de 4 asientos cuando el cuarto está ocupado. Las retenciones deben ser de todo o nada dentro de una transacción (un grupo de operaciones de base de datos que tienen éxito o fracasan juntas).
- **Interbloqueos (deadlocks).** Dos transacciones esperan cada una un bloqueo que mantiene la otra, porque bloquean los asientos en distinto orden. Bloquea las filas en un orden coherente (por ejemplo, por ID de asiento).
- **Idempotencia almacenada después del efecto secundario** en una transacción aparte. Un fallo o un reintento concurrente entre ambas deja duplicados. Almacena la clave en la misma transacción, o resérvala primero con una restricción de unicidad.
- **IDOR.** `GET /holds/{id}` devuelve la retención de cualquier usuario porque la consulta filtra solo por `id`. Los manejadores generados por IA omiten con frecuencia la comprobación del propietario.
- **Valores predeterminados de autenticación débiles.** JWT con `alg: none` (un ajuste que significa «sin firma») aceptados, secretos de firma escritos en el código, tokens que nunca expiran, o hash de contraseñas con MD5/SHA-256.
- **Flotantes para el dinero.** `price: float`. Siempre centavos enteros.
- **Pruebas con SQLite.** La IA cambia a SQLite «por velocidad»; su semántica de bloqueo difiere de la de PostgreSQL, así que las pruebas de concurrencia no demuestran nada.
- **Enlazar a `0.0.0.0`** (una dirección que significa «escuchar en todas las interfaces de red», de modo que otras máquinas puedan conectarse) en los Dockerfiles (recetas de construcción de contenedores) y en las asignaciones de puertos de compose. Usa `127.0.0.1:8080:8080`.

## Objetivos adicionales (hasta +10, con tope de 100)

- Una lista de espera: cuando se liberan asientos, notificar al usuario que lleva más tiempo esperando (una cola en el propio proceso, una fila de primero en entrar, primero en salir que se mantiene dentro del programa, es suficiente para P2).
- Concurrencia optimista (continuar sin bloquear y detectar los conflictos después mediante un número de versión almacenado en cada fila), comparada en rendimiento con el bloqueo pesimista (bloquear primero) con distintos niveles de contención (cuántos clientes compiten por los mismos asientos).
- Pruebas de contrato dirigidas por OpenAPI (comprobaciones automáticas de que el servicio coincide con su descripción OpenAPI, p. ej., con Schemathesis).
- Un front end web mínimo. Revisa sus defensas contra XSS (inyectar scripts maliciosos en una página web) y CSRF (engañar a un navegador con sesión iniciada para que envíe peticiones no deseadas).

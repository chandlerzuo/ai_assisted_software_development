# Módulo 16: Diseño de APIs y contratos

> **Diapositivas:** [presentación de la clase](../../slides/16-api-design-and-contracts/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** las partes de API y diseño de interfaces de un curso de ingeniería de software, el material de servicios web de una optativa de redes o desarrollo web, y las ideas de diseño por contrato de un curso de lenguajes de programación.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 12 Redes y la web, 14 Diseño orientado a objetos y funcional, 15 Modelado de datos y bases de datos.

## Por qué importa

Una API (interfaz de programación de aplicaciones) es el conjunto de operaciones que un programa ofrece para que otros programas las invoquen, como «crear una reserva» o «listar eventos». Es una promesa sobre cómo se ven y cómo se comportan esas llamadas. Cuando otro equipo, una aplicación móvil o un cliente de pago dependen de tu API, ya no puedes cambiarla libremente. Un campo renombrado (un dato con nombre dentro de una solicitud o respuesta) rompe su código; un código de error distinto rompe su lógica de reintentos (el código que vuelve a intentar automáticamente una llamada fallida); un cambio «pequeño» en el orden predeterminado rompe su paginación (obtener una lista larga por páginas). Las aplicaciones móviles pueden seguir en uso durante años sin actualizarse, así que una mala decisión de API puede sobrevivir a la persona que la tomó.

Las APIs también son el lugar donde los sistemas distribuidos fallan de maneras sutiles. La red pierde una respuesta, el cliente (el programa que hace la llamada) reintenta y al cliente se le cobra dos veces. Un cliente pide «todas las reservas» y el servidor intenta devolver dos millones de filas (registros de una tabla de la base de datos). Las herramientas de IA generan endpoints de API muy rápido; suelen cubrir bien el camino feliz y dejan fuera la idempotencia (repeticiones seguras, que se explican en la sección 4), la paginación, los contratos de error y el versionado. Este módulo te enseña a diseñar APIs como contratos, a especificarlas con la precisión suficiente para que una IA las implemente y a comprobar mediante pruebas que las implementaciones los cumplen.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Diseñar** APIs HTTP orientadas a recursos con métodos, códigos de estado y estructura de URL apropiados.
- **Especificar** un contrato de API en OpenAPI, incluidos los esquemas de solicitud y respuesta y los formatos de error.
- **Explicar** la idempotencia y **diseñar** claves de idempotencia para operaciones no idempotentes como pagos y reservas.
- **Diseñar** el comportamiento de paginación, filtrado y límite de tasa para endpoints de colecciones.
- **Clasificar** los cambios de una API como retrocompatibles o incompatibles, y **elegir** una estrategia de versionado y de obsolescencia.
- **Escribir** pruebas de contrato que verifiquen que una implementación coincide con su especificación.
- **Comparar** REST, el estilo RPC (gRPC), GraphQL y las interfaces basadas en eventos para un caso de uso dado.

## Conceptos fundamentales

### 1. Qué contiene un contrato

Un contrato de API especifica, para cada operación:

- **Entradas:** parámetros, esquema del cuerpo de la solicitud (una descripción de la forma permitida de los datos: qué campos existen y de qué tipo es cada uno), campos obligatorios u opcionales, rangos válidos.
- **Salidas:** el esquema de respuesta para cada caso de éxito.
- **Errores:** todos los errores que puede recibir quien llama, cómo se representan y si reintentar podría ayudar.
- **Semántica:** qué hace la operación, sus efectos secundarios, las garantías de orden y consistencia, y si es idempotente.
- **Promesas no funcionales:** expectativas de latencia, límites de tasa, límites de tamaño.

(El **cuerpo de la solicitud** son los datos que envía el cliente; la **respuesta** es lo que vuelve.) Es la misma idea que el **diseño por contrato** a nivel de función: *precondiciones* (lo que debe garantizar quien llama), *poscondiciones* (lo que garantiza a cambio quien es llamado) e *invariantes*. Un buen docstring y una buena especificación de API responden las mismas preguntas.

**Ley de Hyrum:** *con suficientes usuarios, alguien dependerá de todos los comportamientos observables de tu API*, estén documentados o no. El orden de los campos de la respuesta, el texto de los mensajes de error, los tiempos de respuesta. Por eso especificas con deliberación y por eso tienes cuidado con lo que expones.

### 2. Diseño HTTP orientado a recursos

Las APIs de estilo REST modelan el dominio como **recursos** (sustantivos, como eventos y reservas, cada uno con su propia URL) y usan los métodos HTTP como verbos (el verbo al inicio de una solicitud: `GET` lee, `POST` crea o dispara una acción, `PUT` reemplaza, `PATCH` modifica una parte de un recurso, `DELETE` elimina; Módulo 12). En rutas como `/v1/events/{event_id}`, las llaves marcan un marcador de posición para un ID real. Una cabecera `Location` es metadato adicional que se envía con la respuesta; aquí indica la URL del nuevo recurso. Los códigos de estado son los números de tres dígitos con los que un servidor informa qué ocurrió; los principales se listan más abajo.

| Operación | Método y ruta | Estado de éxito | ¿Idempotente? |
|---|---|---|---|
| Listar eventos | `GET /v1/events?starts_after=...&limit=20` | 200 | Sí (segura) |
| Obtener un evento | `GET /v1/events/{event_id}` | 200 | Sí (segura) |
| Crear una reserva | `POST /v1/events/{event_id}/bookings` | 201 + cabecera `Location` | **No**, salvo que agregues una clave de idempotencia |
| Reemplazar un recurso | `PUT /v1/users/{id}/preferences` | 200 o 204 | Sí |
| Actualización parcial | `PATCH /v1/bookings/{id}` | 200 | No necesariamente |
| Cancelar una reserva | `DELETE /v1/bookings/{id}` o `POST /v1/bookings/{id}/cancel` | 200/204 | Debería serlo |

- Los métodos **seguros** (`GET`, `HEAD`) no cambian el estado. Nunca hagas un `GET` que elimine o cobre algo: los rastreadores (bots que siguen enlaces por los sitios web), los precargadores (navegadores que cargan enlaces por adelantado) y los reintentos lo ejecutarán.
- Los métodos **idempotentes** (`GET`, `PUT`, `DELETE`) tienen el mismo efecto se llamen una vez o varias.
- Para las acciones que no encajan bien en CRUD (create, read, update, delete: crear, leer, actualizar y eliminar, las cuatro operaciones básicas con datos; cancelar, reembolsar y transferir no son ninguna de ellas), una acción como subrecurso, por ejemplo `POST /bookings/{id}/cancel`, es más clara que deformar el diseño.

**Códigos de estado que importan:**

| Código | Significado | Úsalo cuando |
|---|---|---|
| 200 / 201 / 204 | OK / Creado / Sin contenido | Éxito |
| 400 | Solicitud incorrecta | Entrada mal formada, validación fallida |
| 401 | No autenticado | Credenciales ausentes o inválidas |
| 403 | Prohibido | Autenticado, pero sin permiso |
| 404 | No encontrado | El recurso no existe (o, para no revelar su existencia, quien llama no puede verlo) |
| 409 | Conflicto | Conflicto de estado: agotado, ya cancelado, versión que no coincide |
| 422 | No procesable | Bien formada pero semánticamente inválida (algunas APIs usan 400 para esto) |
| 429 | Demasiadas solicitudes | Límite de tasa alcanzado; incluye `Retry-After` |
| 500 | Error interno | Error del servidor; nunca es intencional |
| 503 | No disponible | Sobrecargado o caído temporalmente; reintenta más tarde |

**4xx significa que el cliente debe cambiar algo antes de reintentar. 5xx significa que falló el servidor y que un reintento podría funcionar.** Equivocarse aquí rompe la lógica de reintentos de los clientes. Por ejemplo, devolver 500 para «agotado» hace que los clientes reintenten sin fin.

### 3. Contratos de error

Los errores necesitan un formato coherente y legible por máquinas, es decir, que un programa pueda leer sin tener que adivinar frases en inglés. Una forma común (basada en la RFC 9457, «Problem Details»; una RFC es un documento de estándares público y numerado) usa JSON (un formato de texto de campos con nombre, como `{"qty": 2}`):

```json
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "type": "https://api.example.com/errors/sold-out",
  "title": "Not enough seats available",
  "status": 409,
  "detail": "Requested 4 seats; 2 remain.",
  "code": "SOLD_OUT",
  "remaining": 2,
  "request_id": "req_8f3a..."
}
```

- Los clientes se guían por el `code` estable, no por el texto legible por personas.
- Incluye un `request_id` (una etiqueta única para esa solicitud) para que el soporte y los registros (logs) puedan correlacionarse (Módulo 19).
- **Nunca filtres detalles internos:** nada de trazas de pila (la lista impresa de llamadas a funciones que llevó a un fallo), SQL ni rutas de archivos en los cuerpos de error (Módulo 18).

### 4. Idempotencia y reintentos

Las redes fallan de forma ambigua: si un cliente envía `POST /bookings` y se corta la conexión, el cliente **no puede saber** si el servidor procesó la solicitud. Reintentar podría duplicar la reserva; no reintentar podría perderla.

(Una operación es **idempotente** si hacerla varias veces tiene el mismo efecto que hacerla una sola vez.) La solución estándar es una **clave de idempotencia**: el cliente genera una clave única por operación lógica y la envía en una cabecera. El servidor guarda la clave junto con el resultado y devuelve el resultado guardado ante cualquier repetición.

```http
POST /v1/events/7/bookings
Idempotency-Key: 3f6c1e1a-9a4b-4f0e-9d41-2b7e5c0a1d22
Content-Type: application/json

{"qty": 2}
```

Diseño del lado del servidor, como una tabla de base de datos (`PRIMARY KEY` significa que dos filas no pueden compartir esa combinación de valores, y la base de datos lo hace cumplir; Módulo 15):

```sql
CREATE TABLE idempotency_keys (
    user_id       BIGINT      NOT NULL,
    key           TEXT        NOT NULL,
    request_hash  TEXT        NOT NULL,   -- detect same key reused with a different body
    status        TEXT        NOT NULL,   -- 'in_progress' | 'completed'
    response_code INTEGER,
    response_body JSONB,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, key)
);
```

1. Intenta insertar `(user_id, key, request_hash, 'in_progress')`. La clave primaria hace que esto sea atómico.
2. Si la inserción tiene éxito, realiza la operación, idealmente **en la misma transacción de base de datos** (un grupo de cambios que, o bien se aplican todos, o bien fallan todos) que la reserva; luego guarda la respuesta y márcala como completada.
3. Si la clave ya existe:
   - completada con el mismo `request_hash` → devuelve la respuesta almacenada.
   - la misma clave con un cuerpo *distinto* → devuelve `422` (el cliente tiene un error).
   - todavía en curso → devuelve `409`, indicando al cliente que reintente más tarde.
4. Haz que las claves expiren tras una ventana de tiempo (por ejemplo, 24 horas).

La clave de idempotencia se limita al ámbito de cada usuario, de modo que la clave de un usuario no pueda colisionar con el resultado de otro ni revelarlo. Cuando llames a servicios posteriores (un proveedor de pagos), **pásales también una clave de idempotencia**, derivada de la tuya, para que tus reintentos también sean seguros.

Los clientes solo deben reintentar operaciones que sean seguras de reintentar, usando **retroceso exponencial con jitter** (esperar más tras cada fallo, sumando un poco de aleatoriedad a la espera; Módulo 19), y solo ante errores en los que reintentar pueda ayudar (tiempos de espera agotados, 429, 503).

### 5. Colecciones: paginación, filtrado, ordenamiento

Nunca devuelvas listas sin límite (listas sin tamaño máximo). **Paginar** es devolver una lista larga en páginas pequeñas. Hay dos estilos:

| Estilo | Solicitud | Ventajas | Desventajas |
|---|---|---|---|
| **Offset (desplazamiento)** | `?limit=20&offset=40` | Simple; se puede saltar a la página N | Lento con desplazamientos grandes (la base de datos aún recorre las filas omitidas); los elementos se desplazan si los datos cambian entre solicitudes |
| **Cursor (keyset)** | `?limit=20&cursor=eyJzdGFydHNfYXQiOi4uLn0` | Rápido a cualquier profundidad; estable ante inserciones | No se puede saltar a la página N |

La paginación con cursor usa la clave de ordenamiento del último elemento: `WHERE (starts_at, id) > (:last_starts_at, :last_id) ORDER BY starts_at, id LIMIT 20`. El criterio de desempate (`id`) es esencial: sin él, las filas con el mismo `starts_at` pueden omitirse o repetirse. Haz el cursor **opaco** (codificado en base64, una manera de convertir datos en caracteres de texto plano que parecen ininteligibles) para que los clientes no dependan de su estructura.

Especifica también: un `limit` predeterminado y uno máximo; un orden predeterminado documentado (la ley de Hyrum hará que se convierta en contrato de todos modos); y los campos de filtrado permitidos, para que los clientes no puedan filtrar por columnas sin índice (columnas sin un índice de base de datos, una estructura de búsqueda que hace rápida la consulta; sin él, la base de datos debe recorrer todas las filas).

### 6. Versionado y compatibilidad

Clasifica cada cambio:

| Retrocompatible (normalmente seguro) | Incompatible |
|---|---|
| Agregar un campo opcional a la solicitud | Eliminar o renombrar un campo |
| Agregar un campo a la respuesta | Cambiar el tipo o el significado de un campo |
| Agregar un endpoint nuevo | Hacer obligatorio un campo opcional |
| Agregar un valor nuevo a un enum *si se indica a los clientes que toleren valores desconocidos* | Cambiar códigos de estado o códigos de error |
| Relajar una regla de validación | Endurecer una regla de validación |
| | Cambiar el comportamiento predeterminado (orden, tamaño de página) |

**Principio de robustez para los clientes:** ignora los campos desconocidos y maneja con elegancia los valores de enum desconocidos (campos restringidos a un conjunto fijo de valores permitidos, como `"held"` o `"cancelled"`). Documenta esta expectativa para que los cambios compatibles de arriba lo sean de verdad.

Estrategias de versionado:

- **Versionado en la URL** (`/v1/...`, `/v2/...`): explícito y fácil de enrutar. La opción más común en las APIs públicas.
- **Versionado por cabecera o tipo de medio** (`Accept: application/vnd.example.v2+json`): URLs más limpias, pero menos visible.
- **Versiones basadas en fecha** (`API-Version: 2025-06-01`): los clientes fijan una fecha y el servidor transforma las respuestas para las versiones anteriores. (En los ejemplos de cabeceras, una *cabecera* es una línea de metadatos con nombre que se adjunta a una solicitud o respuesta.)

Sea cual sea el esquema, lo difícil es la **obsolescencia**: anunciar el cambio, agregar las cabeceras `Deprecation` y `Sunset` (cabeceras estándar que avisan a los clientes de que «esto va a desaparecer» y «en esta fecha»), medir quién sigue llamando a la versión antigua, contactarlos y solo entonces eliminarla. Dentro de una misma versión, haz únicamente cambios compatibles.

Las APIs internas evolucionan de la misma manera, mediante **expandir/contraer** (expand/contract, como en las migraciones de esquema del Módulo 15): agrega el campo nuevo, migra a quienes llaman y después elimina el antiguo.

### 7. Especificar el contrato: OpenAPI

**OpenAPI** es el formato estándar legible por máquinas para los contratos de APIs HTTP, escrito en YAML (un formato de texto que usa sangría, como JSON sin las llaves) o en JSON. Permite generar documentación y clientes, validar solicitudes y hacer pruebas de contrato a partir de una única fuente de verdad. En el ejemplo siguiente, `$ref` significa «reutiliza la definición con este nombre» y `additionalProperties: false` significa «rechaza cualquier campo que no esté en la lista».

```yaml
openapi: 3.1.0
info: {title: Ticketing API, version: 1.0.0}
paths:
  /v1/events/{event_id}/bookings:
    post:
      operationId: createBooking
      parameters:
        - {name: event_id, in: path, required: true, schema: {type: integer}}
        - {name: Idempotency-Key, in: header, required: true, schema: {type: string, maxLength: 64}}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [qty]
              additionalProperties: false
              properties:
                qty: {type: integer, minimum: 1, maximum: 10}
      responses:
        "201":
          description: Booking created (seats held)
          content:
            application/json:
              schema: {$ref: "#/components/schemas/Booking"}
        "409":
          description: Sold out, or idempotency key in progress
          content:
            application/problem+json:
              schema: {$ref: "#/components/schemas/Problem"}
        "422": {description: Idempotency key reused with a different request}
        "429": {description: Rate limited}
```

**Flujo de trabajo con la especificación primero, usando IA:** escribe o revisa tú mismo la especificación OpenAPI y luego dásela a la IA como objetivo de implementación. Frameworks como FastAPI (una biblioteca de Python para construir APIs web) generan una especificación *a partir del* código. Eso también es útil, pero entonces revisa la especificación generada como el contrato, porque muestra exactamente lo que estás prometiendo.

### 8. Pruebas de contrato

Una **prueba de contrato** comprueba que el servicio real se comporta como promete la especificación.

- **Pruebas de validación de esquema:** llama a cada endpoint y valida las respuestas contra la especificación. Las herramientas basadas en propiedades (que generan automáticamente muchas entradas variadas en lugar de unas pocas escritas a mano; Módulo 05) como [Schemathesis](https://schemathesis.readthedocs.io/) generan muchas solicitudes a partir de una especificación OpenAPI e informan de las respuestas que la violan, incluidos los 500 ante entradas inesperadas.
- **Pruebas de comportamiento:** idempotencia (la misma clave dos veces → una reserva, la misma respuesta), paginación (recorrer todas las páginas entrega cada elemento exactamente una vez, incluso con inserciones concurrentes) y códigos de error (agotado → 409 con el código `SOLD_OUT`).
- **Pruebas de contrato dirigidas por el consumidor** (por ejemplo, Pact): cada cliente registra las solicitudes y los campos de respuesta de los que depende, y la CI del proveedor (integración continua: un servidor que compila y prueba automáticamente cada cambio; Módulo 21) verifica que los sigue cumpliendo. Esto detecta los cambios incompatibles antes del despliegue (Módulo 21).
- **Verificaciones de compatibilidad:** herramientas como `oasdiff` comparan dos versiones de OpenAPI y señalan los cambios incompatibles en la CI.

### 9. Más allá de REST

| Estilo | Forma | Bueno para | Cuidado con |
|---|---|---|---|
| **REST/JSON** | Recursos sobre HTTP | APIs públicas, amplia compatibilidad con clientes | Obtención de datos de más o de menos (over- y under-fetching: recibir más o menos datos de los necesarios); tipado laxo (sin tipos de datos estrictos declarados) |
| **gRPC** | RPC tipado (llamada a procedimiento remoto: invocar una función que se ejecuta en otra máquina) sobre HTTP/2 (una versión más rápida de HTTP), Protocol Buffers (un formato binario compacto de datos) | Llamadas internas entre servicios; streaming; esquemas estrictos | Más difícil de invocar directamente desde navegadores; las cargas binarias son más difíciles de inspeccionar |
| **GraphQL** | El cliente indica los campos que quiere (un solo endpoint, un lenguaje de consulta) | Muchos tipos de clientes con necesidades de datos distintas | Las consultas costosas necesitan límites; el almacenamiento en caché y la autorización se manejan por campo |
| **Eventos / mensajes** | Asíncrono (el emisor no espera respuesta) publicación/suscripción (los emisores publican mensajes en un tema; los receptores interesados los reciben) | Reacciones desacopladas («entrada comprada → enviar correo») | Orden, duplicados y evolución de esquemas (Módulo 24) |

Los esquemas de Protobuf (Protocol Buffers) tienen sus propias reglas de compatibilidad: nunca reutilices un número de campo y agrega los campos nuevos como opcionales. Son los mismos principios de la sección 6, aplicados por herramientas.

## Qué omitimos (y por qué)

- **Debates doctrinales sobre REST** (HATEOAS, niveles de madurez de Richardson). Pocas APIs en producción los siguen al pie de la letra y rara vez afectan la calidad del diseño.
- **SOAP/WSDL y XML-RPC.** Heredados; los reconocerás si te los encuentras.
- **Escribir a mano los manejadores de solicitudes (las funciones que responden a cada endpoint) y los serializadores (código que convierte objetos en JSON).** Los frameworks y la IA los generan. Tu trabajo es el contrato y sus pruebas.
- **Construir en profundidad un servidor GraphQL o una cadena de herramientas gRPC.** Cubrimos cuándo elegirlos y sus trampas.

## Cómo se equivoca la IA

| Modo de fallo | Cómo se ve | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Creaciones no idempotentes** | `POST /bookings` sin manejo de idempotencia; los reintentos crean duplicados | Exige claves de idempotencia en la especificación; prueba «la misma solicitud dos veces» |
| **Códigos de estado equivocados** | 200 con `{"error": ...}`; 500 para fallos de validación; 404 para «prohibido» de forma inconsistente | Especifica cada error; las pruebas de contrato verifican los códigos |
| **Listas sin límite** | `GET /events` devuelve todo | Exige `limit` con un máximo; revisa cada endpoint de colección |
| **Paginación por offset sin orden estable** | Elementos duplicados u omitidos entre páginas | Exige un criterio de desempate; prueba el recorrido de páginas con inserciones concurrentes |
| **Filtrado de detalles internos** | Modelos del ORM (una biblioteca que mapea filas de la base de datos a objetos del código) serializados (convertidos a JSON) directamente (exponiendo `password_hash` e IDs internos); trazas de pila en los errores | Separa los esquemas de respuesta de los modelos de la base de datos; `additionalProperties: false` en las entradas |
| **Asignación masiva** (un cliente fija campos que no debería controlar) | `PATCH` acepta cualquier campo, incluidos `role` o `price` | Permite explícitamente solo ciertos campos actualizables (Módulo 18) |
| **Cambios incompatibles silenciosos** | Una «limpieza» renombra `starts_at` a `start_time` | Ejecuta una comparación de especificaciones en la CI; revisa los cambios en los esquemas de respuesta como cambios de contrato |
| **Convenciones inconsistentes** | `camelCase` en un endpoint, `snake_case` en otro; formas de error mezcladas | Guía de estilo de la API en el contexto; linting de la especificación (revisión automática de estilo, por ejemplo Spectral) |
| **`GET` inseguros** | `GET /bookings/{id}/cancel` | Revisa cada `GET` en busca de efectos secundarios |

## Laboratorios (LLM de código abierto)

### Laboratorio 16.1: Primero la especificación, luego la implementación

- **Objetivo:** Escribir el contrato de la API de P2 y hacer que una IA lo implemente.
- **Preparación:** Si es posible, un modelo de 14B+ (un modelo con 14 mil millones de parámetros; los modelos más grandes manejan mejor los archivos largos) (los archivos OpenAPI son largos), Aider, FastAPI (o el framework de tu P2).
- **Pasos:**
  1. Escribe una especificación OpenAPI 3.1 para las operaciones centrales de P2: listar eventos (paginado con cursor), obtener un evento, crear una reserva (con `Idempotency-Key`), obtener una reserva, cancelar una reserva. Define un esquema de error `Problem` y lista cada respuesta de error.
  2. Pide al modelo que revise tu especificación: *"List ambiguities, missing error cases, and inconsistencies in this OpenAPI spec."* Acepta o rechaza cada sugerencia, con una razón.
  3. Haz que el agente implemente los endpoints según la especificación, en tu repositorio de P2.
  4. Ejecuta Schemathesis contra el servicio en ejecución (`schemathesis run http://127.0.0.1:8000/openapi.json` indica a la herramienta que obtenga la especificación de tu servidor local, donde `127.0.0.1` significa «esta computadora» y `8000` es el puerto; o apúntala a tu archivo de especificación). Registra cada violación encontrada y corrígelas.
- **Entregable:** La especificación, las decisiones de la revisión y los resultados de Schemathesis antes y después de las correcciones.

### Laboratorio 16.2: Hacer idempotentes las reservas

- **Objetivo:** Implementar la idempotencia y demostrar que funciona ante reintentos.
- **Pasos:**
  1. Escribe primero las pruebas: (a) la misma clave y el mismo cuerpo dos veces → una reserva, respuestas idénticas; (b) la misma clave con un cuerpo distinto → 422; (c) dos solicitudes *concurrentes* (simultáneas) con la misma clave → exactamente una reserva; (d) usuarios distintos que usan el mismo valor de clave → reservas independientes.
  2. Pide al agente que implemente las claves de idempotencia usando el diseño de tabla de la sección 4.
  3. Revisa la implementación en concreto en estos puntos: ¿es atómica la inserción de la clave? ¿Se crea la reserva en la misma transacción que el registro de la clave? ¿Qué ocurre si el proceso falla entre la creación de la reserva y el almacenamiento de la respuesta?
  4. Simula una respuesta perdida: agrega un fallo solo para pruebas que lance un error después del commit pero antes de enviar la respuesta, y luego reintenta desde el cliente.
- **Entregable:** Las pruebas, el diff de la implementación y un análisis escrito de la pregunta sobre la ventana de fallo del paso 3.

### Laboratorio 16.3: ¿Incompatible o no?

- **Objetivo:** Desarrollar criterio sobre la compatibilidad.
- **Pasos:**
  1. Tu docente te entrega 12 cambios propuestos a la API de P2. Clasifica cada uno como compatible o incompatible, sin IA.
  2. Pide al modelo que clasifique la misma lista. Compara los resultados; en los desacuerdos, averigua quién tiene razón contrastando con el comportamiento de los clientes.
  3. Ejecuta `oasdiff breaking` (un comando que compara dos archivos de especificación y lista los cambios incompatibles) entre tu especificación y una versión modificada que contenga tres de los cambios. ¿Coincidió la herramienta contigo?
  4. Para un cambio incompatible que sí quieras hacer, escribe un plan de migración: versión nueva o expandir/contraer, cabeceras de obsolescencia y un cronograma.
- **Entregable:** La tabla de clasificación (la tuya, la del modelo y la de la herramienta) y el plan de migración.

## Lista de verificación para revisión

- [ ] ¿Están especificados las entradas, las salidas y el conjunto de errores de cada operación, idealmente en OpenAPI?
- [ ] ¿Los métodos coinciden con la semántica? (Sin efectos secundarios en `GET`; `PUT`/`DELETE` idempotentes.)
- [ ] ¿Los códigos de estado distinguen correctamente los errores del cliente de los del servidor?
- [ ] ¿El formato de error es coherente, legible por máquinas y libre de detalles internos?
- [ ] ¿Las operaciones no idempotentes (creaciones, pagos) están protegidas con claves de idempotencia, y las llamadas a servicios posteriores también son idempotentes?
- [ ] ¿Todas las colecciones están paginadas, con un tamaño máximo de página y un orden estable y documentado?
- [ ] ¿Los cuerpos de las solicitudes se validan de forma estricta, y solo ciertos campos actualizables están permitidos explícitamente?
- [ ] ¿Los esquemas de respuesta están desacoplados de los modelos de la base de datos?
- [ ] ¿Este cambio es retrocompatible? Si no, ¿hay un plan de versionado y de obsolescencia?
- [ ] ¿Las pruebas de contrato se ejecutan en la CI?

## Ejercicios

1. **Diseña los endpoints.** Para un sistema de préstamo de una biblioteca (libros, ejemplares, préstamos, reservas), lista los endpoints con sus métodos, rutas, códigos de éxito y tres casos de error para cada uno.
2. **Códigos de estado.** Para diez situaciones descritas (token vencido, agotado, JSON mal formado, base de datos caída, ID de evento desconocido, un usuario intenta cancelar la reserva de otra persona, etc.), elige el código de estado y justifícalo.
3. **¿Idempotente o no?** Clasifica ocho operaciones como idempotentes o no según se describen, y explica cómo harías seguras de reintentar cada una de las no idempotentes.
4. **Error de paginación.** Dado un endpoint paginado por offset y ordenado solo por `created_at`, construye una secuencia de inserciones y solicitudes de página en la que un cliente ve un elemento dos veces y se pierde otro.
5. **Compatibilidad.** Clasifica diez cambios de una API como compatibles o incompatibles, indicando cualquier supuesto sobre el comportamiento de los clientes.
6. **Contrato de error.** Reescribe tres respuestas de error inconsistentes generadas por IA en un único formato coherente de detalles del problema.
7. **Ley de Hyrum.** Enumera cinco comportamientos no documentados de un endpoint de listado típico de los que los clientes podrían llegar a depender.
8. ★ **La ventana de fallo.** En una implementación de claves de idempotencia donde la reserva se confirma en una transacción y la respuesta almacenada en otra, describe un escenario de fallo que lleve a una reserva duplicada y corrige el diseño.
9. ★ **Elige el estilo.** Para tres sistemas (una API pública del clima, un servicio interno de precios al que se llama 50,000 veces por segundo y una aplicación móvil con muchas necesidades de datos específicas de cada pantalla), elige REST, gRPC o GraphQL y justifica tu elección.

## Ideas clave

- Una API es una promesa que sobrevive a su autor. Especifica con deliberación las entradas, las salidas, los errores y la semántica.
- Los códigos de estado y los formatos de error son parte del contrato. La lógica de reintentos de los clientes depende de ellos.
- Las redes son ambiguas, así que las operaciones no idempotentes necesitan claves de idempotencia, hasta el último servicio de la cadena.
- Pagina cada colección con un orden estable. A gran escala, prefiere los cursores.
- Identifica qué cambios rompen a los clientes. Evoluciona dentro de una versión con cambios compatibles y declara la obsolescencia de forma deliberada.
- Escribe primero la especificación, haz que la IA la implemente y deja que las pruebas de contrato verifiquen el resultado.

## Lecturas adicionales

- JJ Geewax, *API Design Patterns* (2021). Paginación, operaciones de larga duración, versionado, idempotencia.
- Google, [API Improvement Proposals (AIP)](https://google.aip.dev/). Guía práctica y con opinión propia sobre diseño de APIs.
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) y [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457).
- Stripe Engineering, ["Designing robust and predictable APIs with idempotency"](https://stripe.com/blog/idempotency).
- [Ley de Hyrum](https://www.hyrumslaw.com/) y *Software Engineering at Google* (Winters, Manshreck, Wright, 2020), capítulo 1.

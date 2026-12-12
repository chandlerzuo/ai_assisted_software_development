# Módulo 15: Modelado de datos y bases de datos

> **Diapositivas:** [presentación de la clase](../../slides/15-data-modeling-and-databases/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** un curso de grado de bases de datos (modelo relacional, SQL, normalización, indexación, transacciones) más las partes prácticas de una optativa de NoSQL/sistemas de datos.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 07 Estructuras de datos fundamentales (árboles B y tablas hash, a nivel conceptual), 10 Sistemas operativos (archivos, durabilidad), 11 Concurrencia, 14 Diseño orientado a objetos y funcional.

## Por qué importa

El código es fácil de cambiar; los datos, no. (Una **base de datos** es un programa que almacena datos de forma permanente y permite que muchos otros programas los lean y los modifiquen con seguridad. Un **esquema** es su plano: qué tablas y columnas existen y qué reglas cumplen.) Una función mal escrita se puede reescribir en una tarde. Un esquema mal diseñado con diez millones de filas exige una migración cuidadosa de varias semanas, y además tiene que cambiar todo servicio que lo lea. La base de datos suele ser la parte más longeva y crítica de un sistema, y la mayoría de los incidentes graves en producción la involucran: un **índice** (una estructura de búsqueda que hace rápidas las consultas, sección 4) que falta y tumba el sitio bajo **carga** (muchos usuarios a la vez), una **condición de carrera** (un error cuyo resultado depende de la coincidencia temporal desafortunada de dos operaciones que se superponen, Módulo 11) que vende el mismo asiento dos veces, una **migración** (un cambio del esquema hecho mediante un script, sección 7) que bloquea una tabla durante una hora.

Las herramientas de IA generan SQL (el lenguaje para hablar con las bases de datos relacionales) y código de ORM (un **ORM**, mapeador objeto-relacional, es una biblioteca que permite usar las filas de la base de datos como objetos en lugar de escribir SQL) con soltura, y ese código suele funcionar en una laptop con 50 filas y un solo usuario. Los fallos aparecen a escala y bajo concurrencia, justo donde no los verás en una prueba rápida. Este módulo te da el criterio para diseñar un esquema, leer un plan de consulta y saber qué anomalías de concurrencia (errores causados por operaciones que se superponen) previenen y cuáles no tus **transacciones** (grupos de operaciones que tienen éxito o fallan juntas, sección 5). Este último punto es el corazón del requisito de reserva de asientos de P2.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado podrá:

- **Modelar** un dominio como tablas con claves, relaciones y restricciones, y normalizarlo para evitar anomalías de actualización.
- **Leer y revisar** consultas SQL con joins, agregaciones y subconsultas, y predecir sus resultados.
- **Explicar** cómo un índice de árbol B acelera las búsquedas y **elegir** índices (incluidos los compuestos) para una carga de consultas dada.
- **Leer** un plan de `EXPLAIN` e identificar los recorridos completos y los índices que faltan.
- **Explicar** ACID y los niveles de aislamiento estándar, y **reproducir** actualizaciones perdidas, lecturas no repetibles, fantasmas y sesgo de escritura (write skew).
- **Elegir** un enfoque de control de concurrencia (actualización condicional atómica, bloqueos de fila, versionado optimista, restricciones, aislamiento serializable) para una condición de carrera dada.
- **Planificar** una migración de esquema retrocompatible.
- **Comparar** almacenes relacionales y no relacionales y justificar la elección para un patrón de acceso dado.

## Conceptos principales

### 1. El modelo relacional

Una base de datos relacional almacena los datos en **tablas** (relaciones), como hojas de cálculo con reglas estrictas. Cada **fila** es un registro (un evento, una reserva); cada **columna** es un campo con nombre y con un **tipo** (texto, entero, marca de tiempo). Tres clases de restricciones hacen la mayor parte del trabajo:

- **Clave primaria:** identifica de forma única una fila (`events.id`).
- **Clave foránea:** una columna que debe coincidir con una clave primaria de otra tabla (`tickets.event_id → events.id`). La base de datos rechaza los **huérfanos** (una reserva que apunta a un evento que no existe).
- **Restricciones check, unique y not null:** reglas que la base de datos hace cumplir en cada **escritura** (inserción, actualización o borrado), sin importar qué ruta de código escriba.

Lee el código siguiente así: `CREATE TABLE` define una tabla; `BIGSERIAL` es un identificador entero que la base de datos numera automáticamente; `TEXT`, `INTEGER`, `TIMESTAMPTZ` son tipos de columna (`TIMESTAMPTZ` es una fecha y hora con zona horaria); `NOT NULL` prohíbe los valores vacíos; `DEFAULT` aporta un valor si no se da ninguno; `REFERENCES events(id)` declara una clave foránea.

```sql
CREATE TABLE events (
    id           BIGSERIAL PRIMARY KEY,
    name         TEXT        NOT NULL,
    starts_at    TIMESTAMPTZ NOT NULL,
    capacity     INTEGER     NOT NULL CHECK (capacity > 0),
    seats_sold   INTEGER     NOT NULL DEFAULT 0,
    CHECK (seats_sold >= 0 AND seats_sold <= capacity)
);

CREATE TABLE users (
    id     BIGSERIAL PRIMARY KEY,
    email  TEXT NOT NULL UNIQUE
);

CREATE TABLE bookings (
    id          BIGSERIAL PRIMARY KEY,
    event_id    BIGINT  NOT NULL REFERENCES events(id),
    user_id     BIGINT  NOT NULL REFERENCES users(id),
    qty         INTEGER NOT NULL CHECK (qty > 0),
    status      TEXT    NOT NULL CHECK (status IN ('held', 'paid', 'cancelled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

**Las restricciones son tu última línea de defensa.** El código de la aplicación tiene errores, varios servicios pueden escribir en la misma tabla y alguien puede corregir datos a mano a las 2 a. m. Una restricción `CHECK (seats_sold <= capacity)` hace *imposible* la sobreventa (vender más asientos de los que existen), haga lo que haga el código. Los esquemas generados por IA con frecuencia omiten restricciones. Añádelas.

Las relaciones tienen tres formas:

- **Uno a muchos:** un evento tiene muchas reservas. La clave foránea va en el lado «muchos».
- **Muchos a muchos:** los usuarios pueden marcar como favoritos muchos eventos, y los eventos tienen muchos fans. Usa una **tabla de unión** `favorites(user_id, event_id)` (una tabla cuyas filas solo emparejan los dos lados) con una clave primaria **compuesta** (formada por dos columnas juntas).
- **Uno a uno:** poco común; a menudo son solo columnas adicionales en la misma tabla.

### 2. Normalización, en la práctica

**Normalizar** significa almacenar cada hecho en un único lugar. Es el principio DRY (Módulo 13) aplicado a los datos. Una sola copia errónea entre muchas es un problema de *consistencia*. Si el nombre del evento se copia en cada fila de reserva, renombrar el evento obliga a actualizar miles de filas, y si se omite una actualización los datos se contradicen a sí mismos (una *anomalía de actualización*).

La regla práctica (aproximadamente la tercera forma normal, 3FN): **cada columna que no es clave debe describir la clave, toda la clave y nada más que la clave.** `bookings.event_name` describe el evento, no la reserva, así que pertenece a `events`.

La **desnormalización** (duplicar datos deliberadamente) es un compromiso legítimo de rendimiento, por ejemplo guardar en caché `seats_sold` en `events` en lugar de calcular `SUM(qty)` sobre las reservas cada vez. Cuando lo haces, asumes la tarea de mantener las copias consistentes: actualiza ambas en la misma transacción y, idealmente, ten una comprobación de conciliación (un trabajo periódico que compara las copias y señala las diferencias).

### 3. SQL que necesitas leer con fluidez

Cómo leer este SQL: `SELECT` enumera las columnas que quieres; `FROM` nombra la tabla; `WHERE` conserva solo las filas que coinciden; `ORDER BY` ordena; `LIMIT` limita el número de filas; `JOIN ... ON` combina filas de dos tablas donde se cumple la condición (`b`, `e`, `u` son apodos cortos, o alias, de las tablas); `GROUP BY` agrupa las filas en grupos; `SUM`/`COUNT` son funciones de agregación (calculan un valor por grupo); `HAVING` filtra grupos; `COALESCE(x, 0)` significa «x, o 0 si falta x»; `now()` es la hora actual. `--` inicia un comentario.

```sql
-- Filtrar, ordenar, limitar
SELECT id, name, starts_at FROM events
WHERE starts_at > now() ORDER BY starts_at LIMIT 20;

-- Join: reservas con su evento y su usuario
SELECT b.id, e.name, u.email, b.qty
FROM bookings b
JOIN events e ON e.id = b.event_id
JOIN users  u ON u.id = b.user_id
WHERE b.status = 'paid';

-- Agregación: asientos vendidos por evento, incluidos los eventos sin reservas
SELECT e.id, e.name, COALESCE(SUM(b.qty), 0) AS sold
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id AND b.status = 'paid'
GROUP BY e.id, e.name
HAVING COALESCE(SUM(b.qty), 0) < e.capacity;
```

Cosas que vigilar en la revisión:

- **`JOIN` frente a `LEFT JOIN`:** un join interno descarta en silencio los eventos sin reservas. ¿Es lo que se pretende?
- **Ubicación del filtro en un `LEFT JOIN`:** poner `b.status = 'paid'` en la cláusula `WHERE` en lugar de en la cláusula `ON` convierte de nuevo el left join en un join interno.
- **Semántica de `NULL`:** `NULL = NULL` no es verdadero; usa `IS NULL`. `COUNT(column)` omite los nulos; `COUNT(*)` no.
- **Multiplicación accidental de filas (fan-out):** unir dos tablas uno a muchos a la vez multiplica las filas, así que un `SUM` cuenta doble.
- **Sin `ORDER BY` no hay orden garantizado**, aunque los resultados parezcan ordenados en las pruebas.

### 4. Índices

Sin un índice, encontrar las filas que cumplen `WHERE email = 'a@b.com'` obliga a leer todas las filas: un **recorrido completo de la tabla** (full table scan, revisar cada fila), O(n) (el tiempo crece en proporción al número de filas n; Módulo 08). Un **índice** es una estructura de datos aparte, normalmente un **árbol B** (un árbol de búsqueda equilibrado y ancho, Módulo 07), que asocia valores de columna con ubicaciones de filas. La búsqueda pasa a ser O(log n), y con un factor de ramificación alto, un índice de mil millones de filas tiene solo unos 4–5 niveles de profundidad (el **factor de ramificación** es cuántos hijos tiene cada nodo del árbol).

Los índices también aceleran las **consultas por rango** (`starts_at BETWEEN ...`) y la **ordenación**, porque las entradas del árbol B se almacenan en orden.

Los **índices compuestos** abarcan varias columnas y se ordenan como una guía telefónica (primero el apellido, luego el nombre). Un índice sobre `(event_id, status)` ayuda a las consultas que filtran solo por `event_id`, o por `event_id` y `status`, pero *no* a las que filtran solo por `status`. Esta es la **regla del prefijo más a la izquierda**.

**Los índices no son gratis.** Cada inserción y actualización también debe actualizar todos los índices, y los índices consumen disco y memoria. Crea índices para las consultas que realmente ejecutas. Una **consulta por rango** pide un tramo de valores.

**Cómo leer un plan de consulta:** un *plan de consulta* es la estrategia paso a paso que sigue la base de datos para responder una consulta, y `EXPLAIN ANALYZE` lo imprime (con tiempos reales). Toda base de datos seria puede hacerlo.

```sql
EXPLAIN ANALYZE
SELECT * FROM bookings WHERE user_id = 42 AND status = 'paid';

-- Antes de un índice:
--   Seq Scan on bookings  (actual time=0.02..183.4 rows=12 loops=1)
--     Filter: ((user_id = 42) AND (status = 'paid'))
--     Rows Removed by Filter: 999988
-- Después de CREATE INDEX ON bookings (user_id, status):
--   Index Scan using bookings_user_id_status_idx on bookings (actual time=0.03..0.05 rows=12)
```

Un «Seq Scan» con millones de «Rows Removed by Filter» en una consulta frecuente indica que falta un índice.

**En PostgreSQL las claves foráneas no se indexan automáticamente.** `bookings.event_id` necesita su propio índice si buscas reservas por evento, y lo harás.

**El problema de las consultas N+1:** un bucle de ORM como `for event in events: event.bookings.count()` emite una consulta para la lista y luego una por cada elemento. Con 1,000 eventos, son 1,001 viajes de ida y vuelta (cada uno una solicitud de red a la base de datos, Módulo 12). Se arregla con un join, una consulta de agregación o la opción de carga anticipada (eager loading) del ORM (un ajuste que trae las filas relacionadas de antemano en una sola consulta). El código de ORM generado por IA hace esto constantemente.

### 5. Transacciones y ACID

Una **transacción** agrupa operaciones para que tengan éxito o fallen juntas:

```sql
BEGIN;
UPDATE events SET seats_sold = seats_sold + 2 WHERE id = 7;
INSERT INTO bookings (event_id, user_id, qty, status) VALUES (7, 42, 2, 'held');
COMMIT;   -- o ROLLBACK si hay un error
```

`BEGIN` inicia la transacción, `COMMIT` hace permanentes todos sus cambios a la vez y `ROLLBACK` los cancela todos.

**ACID:**

- **Atomicidad (Atomicity):** todo o nada. Si la inserción falla, la actualización se deshace.
- **Consistencia (Consistency):** las restricciones se cumplen después de cada transacción confirmada.
- **Aislamiento (Isolation):** las transacciones concurrentes no interfieren entre sí, *hasta el grado que fije el nivel de aislamiento* (véase más abajo).
- **Durabilidad (Durability):** una vez confirmados, los datos sobreviven a los fallos (un corte de luz, un programa que muere). Se implementa con un registro de escritura anticipada (write-ahead log, un archivo donde el cambio se anota antes de aplicarse) volcado al disco (`fsync`, la llamada que obliga a que los datos lleguen al almacenamiento permanente; Módulo 10).

### 6. Niveles de aislamiento y anomalías

El aislamiento es donde más se equivocan el código generado por IA y los ingenieros nuevos. Ejecutar las transacciones una a una (**en serie**) sería perfectamente seguro, pero lento, así que las bases de datos permiten la superposición, lo que admite ciertas **anomalías**:

| Anomalía | Qué ocurre | Ejemplo con venta de entradas |
|---|---|---|
| **Lectura sucia (dirty read)** | T1 lee una escritura no confirmada de T2 (T1 y T2 son dos transacciones que se ejecutan al mismo tiempo) y luego T2 hace rollback | Ves como vendidos asientos que nunca se pagaron |
| **Lectura no repetible** | T1 lee una fila dos veces y obtiene valores distintos porque T2 confirmó entre ambas lecturas | El precio comprobado al inicio difiere del precio al pagar |
| **Fantasma (phantom)** | T1 ejecuta una consulta dos veces; entre ambas, T2 insertó filas que la cumplen | «El número de reservas de este evento» cambia en medio de la transacción |
| **Actualización perdida (lost update)** | T1 y T2 leen un valor, calculan y escriben; una escritura sobrescribe a la otra | Dos compradores leen `seats_sold = 99` y ambos escriben `100`: se venden dos asientos y se cuenta uno |
| **Sesgo de escritura (write skew)** | T1 y T2 leen datos que se solapan, cada una comprueba una condición y luego cada una escribe una fila *distinta*; juntas violan la regla (difícil de detectar, porque ninguna escribió la misma fila) | Dos compradores comprueban «¿está libre el asiento A12?» (sí) y cada uno inserta una fila de reserva para A12 |

El **nivel de aislamiento** es un ajuste que indica cuánto pueden ver unas de otras las transacciones que se superponen. Estos son los niveles estándar y cómo los implementa PostgreSQL (Postgres, una popular base de datos de código abierto):

| Nivel | Previene | Notas sobre Postgres |
|---|---|---|
| Read Uncommitted | (nada garantizado) | Se trata como Read Committed |
| **Read Committed** | Lecturas sucias | **Valor predeterminado de Postgres.** Cada sentencia ve los datos confirmados antes de que empezara |
| Repeatable Read | + lecturas no repetibles (el estándar SQL aún permite fantasmas aquí) | Aislamiento por instantánea: la transacción ve una única **instantánea** (snapshot, una vista congelada de los datos tal como estaban al empezar), así que en Postgres también se previenen los fantasmas. Las escrituras concurrentes sobre la misma fila provocan un **error de serialización** (la base de datos aborta una transacción porque la superposición no se puede hacer segura). **El sesgo de escritura sigue siendo posible** |
| **Serializable** | Todo lo anterior, incluido el sesgo de escritura | Se comporta como si las transacciones se ejecutaran una a una; aborta algunas con errores de serialización que **la aplicación debe reintentar** |

Otras bases de datos difieren. El valor predeterminado de MySQL InnoDB es Repeatable Read con un comportamiento de bloqueo distinto, y SQLite (una base de datos pequeña almacenada en un solo archivo) permite un solo escritor a la vez. Consulta siempre la documentación de tu base de datos en lugar de suponer.

**El error de la actualización perdida en el código de la aplicación.** Este es el error clásico que produce la IA para «reservar un asiento»:

`db.execute(...)` envía SQL a la base de datos; `%s` es un marcador de posición que la base de datos rellena con el valor pasado por separado (véase inyección SQL, Módulo 18); `.fetchone()` devuelve la primera fila del resultado.

```python
# ERROR: leer-modificar-escribir en dos sentencias, con Read Committed
row = db.execute("SELECT seats_sold, capacity FROM events WHERE id = %s", (event_id,)).fetchone()
if row.seats_sold + qty <= row.capacity:
    db.execute("UPDATE events SET seats_sold = %s WHERE id = %s", (row.seats_sold + qty, event_id))
```

Dos solicitudes concurrentes leen 99, ambas pasan la comprobación y ambas escriben 100. Las soluciones, de la más simple a la más general:

1. **Actualización condicional atómica:** deja que la base de datos haga la comprobación y la escritura en una sola sentencia (*atómica* significa que no se puede interrumpir a la mitad).

   ```sql
   UPDATE events SET seats_sold = seats_sold + %(qty)s
   WHERE id = %(event_id)s AND seats_sold + %(qty)s <= capacity
   RETURNING seats_sold;
   -- 0 filas actualizadas significa agotado
   ```

   En Postgres, la segunda actualización concurrente espera el **bloqueo de fila** (row lock, una marca que obliga a los demás escritores a esperar su turno) de la primera y luego vuelve a evaluar la cláusula `WHERE` con el valor nuevo.

2. **Bloqueo pesimista** (asume que el conflicto ocurrirá, así que bloquea primero): `SELECT ... FOR UPDATE` bloquea la fila hasta que termina la transacción, de modo que las demás transacciones que intentan bloquearla esperan.
3. **Concurrencia optimista** (asume que el conflicto es raro y lo detecta después): añade una columna `version`; `UPDATE ... SET ..., version = version + 1 WHERE id = ? AND version = ?`. Si se actualizan cero filas, alguien más la cambió antes: vuelve a leer y reintenta. Funciona bien cuando los conflictos son raros.
4. **Restricciones unique para asientos asignados:** `UNIQUE (event_id, seat_id)` en una tabla de asignación de asientos hace imposible reservar dos veces un asiento concreto, lo que convierte el caso de sesgo de escritura en una violación de restricción que manejas como «asiento ocupado».
5. **Aislamiento serializable más reintentos:** la opción más general. La base de datos detecta los entrelazados peligrosos y la aplicación reintenta las transacciones abortadas.

La restricción `CHECK (seats_sold <= capacity)` es el respaldo: aunque todos los demás mecanismos tengan un error, la base de datos rechaza la sobreventa.

### 7. Migraciones de esquema

Los esquemas evolucionan. Una **migración** es un script versionado que cambia el esquema (herramientas de migración: Alembic, Flyway, Prisma Migrate, las migraciones de Django). Reglas para las migraciones en producción:

- **Las migraciones son código:** se registran en el repositorio, se revisan y se prueban con una copia de datos con la forma de los de producción.
- **Sé retrocompatible a lo largo de un despliegue.** Durante un despliegue gradual (rolling deploy, un lanzamiento que reemplaza los servidores poco a poco y no todos a la vez), el código viejo y el nuevo de la aplicación se ejecutan al mismo tiempo contra la misma base de datos (Módulo 20). Usa **expandir/contraer** (expand/contract):
  1. *Expandir:* añade la columna nueva (que admita nulos o con un valor predeterminado) y despliega código que escriba tanto en la vieja como en la nueva.
  2. *Rellena* (backfill: llena la columna nueva de) las filas existentes en lotes pequeños.
  3. Cambia las lecturas a la columna nueva.
  4. *Contraer:* cuando nada lea la columna vieja, elimínala en una versión posterior.
- **Cuidado con los bloqueos.** Algunas operaciones bloquean o reescriben una tabla entera (ciertos cambios de tipo de columna; añadir un índice sin `CONCURRENTLY`, una opción de Postgres que evita bloquear a los escritores). En una tabla grande y muy activa, eso es una caída del servicio.
- **Los cambios destructivos son difíciles de revertir.** Eliminar una columna borra datos. Haz una copia de seguridad (una copia guardada de los datos) y planifica la **reversión** (rollback: cómo deshacer el cambio).

### 8. Más allá de lo relacional

| Tipo de almacén | Modelo | Bueno para | Ejemplos |
|---|---|---|---|
| Relacional (SQL) | Tablas, joins, transacciones | La mayoría de los datos de aplicaciones; la opción predeterminada | PostgreSQL, MySQL, SQLite |
| Clave-valor | `get/put` por clave | Cachés (copias temporales rápidas), sesiones (inicios de sesión recordados), búsquedas simples de muy alto rendimiento | Redis, DynamoDB |
| Documentos | Documentos tipo JSON (datos anidados y etiquetados, Módulo 12) | Datos que se leen y se escriben como una unidad autocontenida | MongoDB, DynamoDB |
| Columnas anchas | Filas particionadas, familias de columnas | Cargas de trabajo masivas con muchas escrituras y series temporales | Cassandra, Bigtable |
| Búsqueda | Índices invertidos (de cada palabra a la lista de documentos que la contienen) | Búsqueda de texto completo y ordenación por relevancia (construiste una en P1) | Elasticsearch, OpenSearch |
| Analítico (columnar) | Almacenamiento orientado a columnas (cada columna se guarda junta) | Agregaciones sobre miles de millones de filas | BigQuery, ClickHouse, DuckDB |

**Usa por defecto una base de datos relacional** a menos que puedas nombrar el patrón de acceso o el requisito de escala concreto que no puede cumplir. Los almacenes **NoSQL** (bases de datos no relacionales) suelen exigir que **diseñes de antemano en torno a tus patrones de acceso** (por ejemplo, el diseño de claves de DynamoDB), renuncian a los joins y a menudo renuncian a las transacciones de varios elementos u ofrecen una consistencia más débil (los lectores pueden ver brevemente datos desactualizados; Módulo 23). Estos compromisos están bien cuando se eligen deliberadamente, y son dolorosos cuando se eligen porque «NoSQL escala».

## Lo que omitimos (y por qué)

- **La notación del álgebra y el cálculo relacionales.** En la práctica lo que se lee es SQL.
- **Las formas normales formales más allá de la 3FN** (BCNF, 4FN, 5FN). Rara vez son el factor decisivo en los esquemas reales.
- **Los detalles internos del motor de almacenamiento y del optimizador de consultas** (las partes que deciden cómo se ejecutan las consultas) (gestión del buffer pool, cálculo detallado del costo de los algoritmos de join). Cubrimos lo suficiente para leer un plan, no para construir un motor.
- **Escribir a mano grandes cantidades de SQL o de código repetitivo de ORM.** La IA lo hace bien; lo que necesitas es saber revisarlo.
- **Ejercicios de notación de diagramas ER (entidad-relación).** Basta un diagrama simple con tablas, claves y flechas.

## Cómo se equivoca la IA en esto

| Modo de fallo | Qué aspecto tiene | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Condiciones de carrera de leer-modificar-escribir** | `SELECT`, comprobación en Python y luego `UPDATE` | Busca cualquier comprobar-y-luego-escribir; exige actualizaciones atómicas, bloqueos o restricciones; ejecuta pruebas concurrentes |
| **Restricciones que faltan** | Sin `NOT NULL`, `UNIQUE`, `CHECK` ni claves foráneas | Revisa explícitamente el DDL del esquema (lenguaje de definición de datos, las sentencias `CREATE TABLE`), no solo los modelos del ORM |
| **Índices que faltan** | Búsquedas por clave foránea o por correo sin índices | Aplica `EXPLAIN` a las consultas principales con tamaños de datos realistas |
| **Consultas N+1** | Acceso a atributos del ORM dentro de bucles | Registra el número de consultas por solicitud en las pruebas |
| **Inyección SQL** (la entrada de un atacante pasa a formar parte de tu comando SQL) | Formateo de cadenas: `f"... WHERE email = '{email}'"` | Exige consultas parametrizadas (valores pasados por separado del texto SQL, de modo que la entrada no se pueda ejecutar como código) en todas partes (Módulo 18) |
| **Suposiciones erróneas sobre el aislamiento** | «Estamos en una transacción, así que es seguro» | Nombra la anomalía que el código debe prevenir y el mecanismo que la previene |
| **Floats para dinero** | `price FLOAT` (decimales inexactos, Módulo 09) | Centavos enteros o `NUMERIC` (decimales exactos) |
| **Errores de zona horaria** | `TIMESTAMP` sin zona horaria; horas locales en la base de datos | Guarda en UTC (la hora de referencia estándar mundial; `TIMESTAMPTZ`); convierte en los bordes |
| **Migraciones inseguras** | Eliminar y recrear; índice no concurrente en una tabla grande; renombrados que rompen el código en ejecución | Revisa cada migración en cuanto a bloqueos, reversibilidad y compatibilidad con el código viejo y el nuevo |
| **Errores de transacción tragados** | Capturar una excepción sin hacer rollback, o reintentar sin reiniciar la transacción | Revisa las rutas de manejo de errores alrededor de cada transacción |

## Laboratorios (LLM de código abierto)

Todos los laboratorios usan PostgreSQL en un contenedor (Herramientas T6), enlazado solo a localhost (accesible únicamente desde tu propia máquina, Módulo 12):

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -p 127.0.0.1:5432:5432 -d postgres:16
docker exec -it pg-lab psql -U postgres
```

En términos sencillos: el primer comando descarga e inicia en segundo plano (`-d`) un contenedor de Postgres llamado `pg-lab`, fija la contraseña del administrador (`-e` define una variable de entorno) y publica su puerto 5432 solo en el `127.0.0.1` de tu máquina (`-p`). El segundo abre `psql`, la terminal interactiva de Postgres, dentro del contenedor (`-it` mantiene la sesión interactiva) como el usuario `postgres`. Escribe SQL ahí; termina cada sentencia con `;`.

### Laboratorio 15.1: Revisión del diseño del esquema

- **Objetivo:** Diseñar el esquema de P2 y luego compararlo con el diseño de una IA.
- **Preparación:** Cualquier modelo de 7B o más.
- **Pasos:**
  1. Sin IA, diseña las tablas de P2: usuarios, eventos, asientos o capacidad, reservas o retenciones, y pagos. Escribe el DDL con todas las claves y restricciones.
  2. Dale al modelo los requisitos de P2 y pídele un esquema de PostgreSQL.
  3. Compara ambos diseños. En cada diferencia, decide quién tiene razón y por qué. Comprueba en particular las restricciones que faltan, los floats para dinero, el manejo de zonas horarias y la desnormalización sin un plan de consistencia.
  4. Carga ambos esquemas en Postgres e intenta insertar cinco clases de datos inválidos (qty negativa, evento sobrevendido, reserva para un usuario inexistente, correo duplicado, estado desconocido). ¿Qué esquema rechaza más?
- **Entregable:** Tu esquema final, la comparación y la tabla con los resultados de las inserciones inválidas.

### Laboratorio 15.2: Índices y planes de consulta

- **Objetivo:** Ver el efecto de los índices a una escala realista.
- **Pasos:**
  1. Pide al modelo un script que genere 1,000 eventos, 100,000 usuarios y 2,000,000 de reservas usando `generate_series` (una función de Postgres que produce una secuencia de números, útil para datos de prueba). Revísalo antes de ejecutarlo.
  2. Escribe (o haz que el modelo escriba) las cinco consultas que P2 ejecuta con más frecuencia: las reservas de un usuario, la capacidad restante de un evento, los próximos eventos, las reservas por estado de un evento y la búsqueda por correo.
  3. Ejecuta `EXPLAIN ANALYZE` en cada una. Registra el tipo de plan y el tiempo.
  4. Pregunta al modelo qué índices añadir. Antes de aceptarlos, predice para cada índice a qué consultas ayuda, usando la regla del prefijo más a la izquierda. Añádelos, vuelve a ejecutar y registra los resultados.
  5. Mide el costo: cronometra una inserción masiva de 100,000 reservas con y sin los índices.
- **Qué observar:** ¿El modelo sugirió índices redundantes (por ejemplo, `(event_id)` y `(event_id, status)`)? ¿Índices sobre columnas de baja selectividad por sí solas (columnas con pocos valores distintos, como `status`, donde un índice apenas reduce la búsqueda)?
- **Entregable:** Una tabla de antes y después de los planes y los tiempos, más la medición del costo de escritura.

### Laboratorio 15.3: Reproducir anomalías de aislamiento

- **Objetivo:** Provocar actualizaciones perdidas y sesgo de escritura, y luego prevenirlos.
- **Pasos:**
  1. Abre dos sesiones de `psql` (dos ventanas de terminal, cada una conectada a la base de datos) una al lado de la otra. En ambas, `BEGIN;` y `SELECT seats_sold FROM events WHERE id = 1;`. Luego, en cada una, actualiza `seats_sold` al valor leído más 1 y haz `COMMIT`. Observa la actualización perdida.
  2. Repite con `BEGIN ISOLATION LEVEL REPEATABLE READ;`. ¿Qué error recibe la segunda sesión?
  3. Crea un escenario de sesgo de escritura: una tabla `seat_assignments(event_id, seat_label, booking_id)` sin restricción unique. En dos sesiones con Repeatable Read, cada una comprueba que el asiento A12 está libre e inserta una fila para él. Ambas tienen éxito. Repite con `SERIALIZABLE` y luego corrígelo como es debido con `UNIQUE (event_id, seat_label)`.
  4. Pide al modelo que escriba una función de Python `book_seats(event_id, qty)`. Escribe una prueba que ejecute 50 reservas concurrentes (hilos, Módulo 11, cada uno con su propia conexión a la base de datos) contra un evento con capacidad 10. ¿Sobrevende? Corrígelo con una actualización condicional atómica y vuelve a ejecutar.
- **Entregable:** Las transcripciones de las sesiones de cada anomalía, la prueba concurrente y los recuentos de sobreventa antes y después. Lleva la corrección y la prueba a P2.

## Lista de verificación para revisión

- [ ] ¿Cada tabla tiene una clave primaria? ¿Las relaciones se hacen cumplir con claves foráneas?
- [ ] ¿Las reglas de negocio que *deben* cumplirse se hacen cumplir con restricciones (`NOT NULL`, `UNIQUE`, `CHECK`)?
- [ ] ¿Cada hecho se almacena una sola vez? Donde hay datos desnormalizados, ¿se mantiene la consistencia en la misma transacción?
- [ ] ¿El dinero va como enteros o `NUMERIC`; las horas como `TIMESTAMPTZ` en UTC?
- [ ] ¿Todas las consultas están parametrizadas?
- [ ] ¿Las consultas frecuentes tienen índices de apoyo (comprobados con `EXPLAIN` con un tamaño realista)? ¿Hay índices sin usar o redundantes?
- [ ] ¿Hay patrones de consultas N+1?
- [ ] En cada comprobar-y-luego-escribir: ¿qué anomalía podría ocurrir y qué la previene?
- [ ] ¿Las rutas de error de las transacciones hacen rollback y se reintentan los fallos de serialización?
- [ ] ¿Cada migración es retrocompatible con el código en ejecución, no bloquea las tablas grandes y es reversible o cuenta con copia de seguridad?

## Ejercicios

1. **Modélalo.** Diseña las tablas de un sistema de inscripción a cursos (estudiantes, cursos, secciones, inscripciones, listas de espera) con claves y restricciones.
2. **Normaliza.** Dada una única tabla `orders` ancha con datos repetidos de clientes y productos, enumera las anomalías de actualización que permite y divídela en tablas normalizadas.
3. **Predice el resultado.** Para cinco consultas sobre un pequeño conjunto de datos dado (joins, `LEFT JOIN` con filtros, `GROUP BY`/`HAVING`, comparaciones con `NULL`), escribe las filas exactas del resultado.
4. **Encuentra la multiplicación de filas.** Una consulta une `events` con `bookings` y con `reviews` y reporta `SUM(qty)`. Explica por qué la suma es incorrecta y reescribe la consulta.
5. **Elige el índice.** Para una lista de seis consultas, propón el conjunto mínimo de índices e indica a qué consultas sirve cada índice.
6. **Lee el plan.** Dadas tres salidas de `EXPLAIN ANALYZE`, identifica el cuello de botella de cada una y propón una solución.
7. **Nombra la anomalía.** Para cinco entrelazados descritos de dos transacciones, nombra la anomalía (si la hay) e indica el nivel de aislamiento más débil de Postgres que la previene.
8. ★ **Corrige la condición de carrera.** Dada una función `transfer(from, to, amount)` escrita por una IA que lee ambos saldos y luego escribe ambos, explica dos errores de concurrencia distintos (incluido un riesgo de interbloqueo, en el que dos transacciones esperan para siempre un bloqueo que la otra mantiene) y corrígelos.
9. ★ **Planifica una migración.** Renombra `bookings.qty` a `bookings.quantity` en una tabla de 50 millones de filas sin tiempo de inactividad (el servicio sigue respondiendo en todo momento). Escribe los pasos de expandir/contraer y el orden de los despliegues.
10. ★ **¿SQL o no?** Para tres sistemas descritos (el historial de mensajes de una aplicación de chat, un sistema de pedidos de comercio electrónico, un pipeline de analítica de clics), elige un tipo de almacén y justifica la elección por el patrón de acceso y las necesidades de consistencia.

## Ideas clave

- Los datos sobreviven al código. Diseña los esquemas con cuidado y haz cumplir las invariantes con restricciones.
- Lee el SQL con sentido crítico: los tipos de join, el manejo de `NULL` y la multiplicación de filas son fuentes comunes de resultados erróneos que pasan inadvertidos.
- Los índices convierten recorridos O(n) en búsquedas O(log n) a cambio de un costo de escritura. Verifícalo con `EXPLAIN` con tamaños realistas.
- «Está dentro de una transacción» no es un argumento de seguridad. Nombra la anomalía y el mecanismo que la previene.
- Comprobar-y-luego-escribir en el código de la aplicación es el error de base de datos más común generado por IA. Usa actualizaciones atómicas, bloqueos, restricciones o aislamiento serializable con reintentos.
- Las migraciones deben ser retrocompatibles con el código que sigue en ejecución durante un despliegue.
- Usa por defecto lo relacional. Elige otros almacenes para patrones de acceso concretos y con nombre.

## Lecturas adicionales

- Martin Kleppmann, *Designing Data-Intensive Applications* (2017). Capítulos 2, 3 y 7 (modelos de datos, almacenamiento e índices, transacciones). La 2.ª edición está en preparación; usa la más reciente disponible.
- Documentación de PostgreSQL: [Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html) y [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html).
- Markus Winand, [*Use The Index, Luke*](https://use-the-index-luke.com/). La mejor guía práctica de indexación en SQL.
- Hal Berenson et al., «A Critique of ANSI SQL Isolation Levels» (1995). El artículo clásico que define las anomalías.
- Alex DeBrie, *The DynamoDB Book* (2020). Para ver en qué se diferencia el diseño NoSQL que parte de los patrones de acceso.

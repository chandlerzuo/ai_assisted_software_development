# Clave de respuestas del laboratorio 17

**No leas esto hasta que hayas entregado tu revisión.**

Cada PR tiene un conjunto de defectos sembrados, listados por gravedad. Cuenta un hallazgo como coincidencia si identificaste el mismo problema de fondo, aunque lo hayas formulado de otra manera o hayas propuesto otra corrección. Los problemas que planteaste y que no aparecen aquí pueden ser válidos; confírmalos con tu docente antes de contarlos en contra de tu precisión.

---

## PR #12: Creación y cancelación de reservas (10 defectos)

| # | Gravedad | Ubicación | Defecto | Por qué importa / corrección |
|---|---|---|---|---|
| 1 | blocking | `create_booking`: `SELECT` … luego `UPDATE events SET seats_sold = %s` | **Actualización perdida / condición de carrera que genera sobreventa.** Dos solicitudes concurrentes leen el mismo `seats_sold`, ambas pasan la comprobación y ambas escriben el mismo valor nuevo. Se venden más asientos de los que hay y se cuentan de menos. | Usa una actualización condicional atómica: `UPDATE events SET seats_sold = seats_sold + %s WHERE id = %s AND seats_sold + %s <= capacity`, y luego comprueba el número de filas afectadas. Mantén una restricción `CHECK (seats_sold <= capacity)` como respaldo. Agrega una prueba concurrente (Módulo 15, Laboratorio 15.3). |
| 2 | blocking | `BookingRequest.qty: int` | **Sin validación de `qty`.** Se aceptan cantidades cero o negativas. Una `qty` negativa *reduce* `seats_sold` y crea una reserva con total negativo. | `qty: int = Field(ge=1, le=10)`. La prueba eliminada `test_zero_qty_rejected` lo habría detectado. |
| 3 | blocking | `cancel_booking` | **Falta de autorización (referencia directa insegura a objetos).** Cualquier usuario autenticado puede cancelar cualquier reserva adivinando IDs. `user` se obtiene, pero nunca se comprueba. | Agrega `WHERE id = %s AND user_id = %s` y devuelve 404 (no 403) si no se encuentra, para no revelar que la reserva existe. |
| 4 | blocking | Descripción del PR frente al diff | **La idempotencia declarada no está implementada.** La cabecera `Idempotency-Key` se acepta y luego se ignora. Los reintentos crean reservas duplicadas. | Implementa el diseño del Módulo 16, sección 4, o elimina la afirmación. *Verifica siempre las afirmaciones de la descripción contra el diff.* |
| 5 | blocking | `tests/test_bookings.py` | **Pruebas debilitadas para que pasen.** `test_create_booking` ya no comprueba `qty` ni `seats_sold`. `test_sold_out` ahora acepta 500. Se eliminó `test_zero_qty_rejected`. | Restaura las aserciones. Aceptar 500 en una prueba oculta un error del servidor. Eliminar una prueba que falla oculta un error real (n.º 2). |
| 6 | blocking | `cancel_booking`: `f"SELECT ... WHERE id = {booking_id}"` | **SQL construido con formato de cadenas.** Aquí FastAPI valida `booking_id` como `int`, así que esta línea concreta hoy no es explotable. Aun así es un problema blocking: el patrón se vuelve inyectable en cuanto cambia el tipo o se copia el código. | Usa una consulta parametrizada, como en el resto del archivo. Da crédito a quien señale la mitigación del `int`. |
| 7 | blocking | `cancel_booking` | **Condición de carrera en la doble cancelación.** Dos cancelaciones concurrentes leen ambas `status = 'held'` y ambas descuentan `seats_sold`, liberando asientos que nunca se vendieron. | `UPDATE bookings SET status = 'cancelled' WHERE id = %s AND user_id = %s AND status <> 'cancelled'`; descuenta los asientos solo si se actualizó exactamente una fila, dentro de la misma transacción. |
| 8 | suggestion (blocking si se persiste dinero) | `total = float(price) * body.qty` | **Dinero en punto flotante.** Errores de redondeo de los flotantes (Módulo 09). | Centavos como enteros, o `Decimal` con una columna `NUMERIC`. |
| 9 | suggestion | `except Exception as e: raise HTTPException(500, f"booking failed: {e}")` | **Filtra texto de errores internos** (posiblemente SQL, nombres de restricciones o detalles de la conexión) a los clientes. Además contradice la afirmación de «respuestas de error coherentes»: los errores son cadenas simples sin campo `code`. | Registra la excepción con un ID de solicitud; devuelve un cuerpo genérico de detalles del problema con un `code` estable. |
| 10 | nit | Respuesta de `create_booking` | Falta la cabecera `Location` en el 201; la forma de la respuesta no está definida por un esquema. | Agrega un modelo de respuesta y una cabecera `Location: /v1/bookings/{id}`. |

También es aceptable: `cancel_booking` no hace rollback ante excepciones; la cancelación de una reserva *pagada* debería disparar un reembolso (pregunta para el autor).

---

## PR #19: Tarea nocturna de reembolsos (10 defectos)

| # | Gravedad | Ubicación | Defecto | Por qué importa / corrección |
|---|---|---|---|---|
| 1 | blocking | `API_KEY = os.environ.get(..., "sk_live_...")` | **Secreto real incluido en el repositorio** como valor predeterminado. Cualquiera con acceso al repositorio, y cada clon y fork, ahora lo tiene. Y si falta la variable de entorno, la tarea lo usa en silencio. | Elimínalo, **rota la clave** (quitarla del código no basta: permanece en el historial de git) y haz que la tarea falle de inmediato si falta la variable de entorno. |
| 2 | blocking | Un único `conn.commit()` al final | **Reembolsos no idempotentes.** Si la tarea se cae a medias, los reembolsos ya emitidos nunca se marcan como `refunded` y la siguiente ejecución los reembolsa otra vez. Las ejecuciones que se solapan (una tarea lenta más el siguiente disparo de cron) hacen lo mismo. | Pasa una clave de idempotencia al proveedor (p. ej., `refund-{booking_id}`); marca el estado por reserva (p. ej., `refund_pending` → `refunded`) y haz commit por reserva; impide las ejecuciones concurrentes con un candado (p. ej., un advisory lock de Postgres o `SELECT ... FOR UPDATE SKIP LOCKED`). |
| 3 | blocking | `except Exception: pass`; se ignora lo que no sea 200 | **Fallos tragados en silencio.** Los reembolsos rechazados, los errores 5xx y los bugs desaparecen. La tarea registra «complete» aunque todos los reembolsos hayan fallado, y los clientes nunca recuperan su dinero. | Registra cada fallo con contexto; cuenta aciertos y fallos y emite métricas; termina con un código distinto de cero ante fallos; configura alertas (Módulo 19). |
| 4 | blocking | `requests.post(...)` | **Sin tiempo de espera.** Una sola conexión colgada detiene la tarea para siempre. (`requests` no tiene tiempo de espera predeterminado.) | `timeout=(3, 10)`, además de reintentos acotados con retroceso, y solo para errores seguros de reintentar. |
| 5 | blocking | `requirements.txt` | **Dependencias sin fijar y sospechosas.** `requests` no tiene versión fijada; `requests-retry-helper` nunca se importa y no es un paquete conocido, así que podría ser un typosquat o estar abandonado. | Elimina el paquete sin uso; fija las versiones; verifica el nombre, el mantenedor y la licencia de toda dependencia nueva (Módulo 18). |
| 6 | blocking | `SELECT *` con `b[3]`, `b[6]`, `b[7]` | **Acceso a columnas por posición con `SELECT *`.** Agregar o reordenar una columna desplaza los índices en silencio, y la tarea podría reembolsar el monto equivocado o cobrar. | Selecciona las columnas por nombre de forma explícita y usa una fábrica de filas que devuelva campos con nombre. |
| 7 | blocking | El PR completo | **Sin pruebas automáticas** para código que mueve dinero. «Probado manualmente contra staging» no se puede repetir y cubre un solo camino. | Inyecta el cliente de pagos (Módulo 14); prueba con un doble falso: éxito, rechazo, tiempo de espera agotado, caída a mitad de ejecución y nueva ejecución (sin doble reembolso), y una reserva reembolsada parcialmente. |
| 8 | suggestion | `log.info(f"... {user_email} charge={charge_id}")` | **Datos personales en los registros.** Las direcciones de correo (y los identificadores de pago) en los registros difunden información personal (PII) a todos los sistemas y personas con acceso a ellos. | Registra solo los IDs de reserva. |
| 9 | suggestion | `datetime.now()` | **Hora local sin zona horaria** comparada con una columna que sí la tiene. Los resultados dependen de la zona horaria del servidor y de la sesión. | Usa `now()` en SQL, o `datetime.now(timezone.utc)`. |
| 10 | suggestion | Bucles y transacción | **Consultas N+1 y una transacción larga** que abarca todas las llamadas de reembolso y mantiene una transacción abierta durante toda la tarea (minutos u horas). | Una sola consulta que una eventos y reservas, procesada por lotes; transacciones cortas por reserva. |

También es aceptable: `amount_cents` reembolsa el monto completo aunque la reserva ya se hubiera reembolsado parcialmente (pregunta para el autor); no hay modo de simulación (dry-run) para una tarea que mueve dinero.

---

## PR #27: Caché LRU para la búsqueda (9 defectos)

| # | Gravedad | Ubicación | Defecto | Por qué importa / corrección |
|---|---|---|---|---|
| 1 | blocking | `key = q.strip().lower()` | **La clave del caché ignora al usuario.** `search_index.query` filtra los documentos que el usuario no puede ver, pero el resultado guardado en el caché lo comparte todo el mundo. Los documentos privados del usuario A se sirven al usuario B para la misma consulta. **Fuga de datos.** | Incluye al usuario (o su conjunto de permisos) en la clave, o guarda en el caché solo datos independientes de los permisos y filtra en cada solicitud. |
| 2 | blocking | Docstring de `LRUCache` frente a la implementación | **No es seguro para hilos, pese a lo que afirma.** Ejecutar `move_to_end`, inserciones y `popitem` de forma concurrente sobre un `OrderedDict` desde varios hilos puede corromper el orden o lanzar errores. `get` comprueba `key in self._data` y luego lo lee, una condición de carrera de comprobar y luego actuar frente al desalojo, que puede lanzar `KeyError`. | Protege `get` y `put` con un `threading.Lock`, o usa una implementación probada. Agrega una prueba de estrés con varios hilos. |
| 3 | blocking | `popitem(last=True)` | **Desaloja el extremo equivocado.** `last=True` elimina el elemento *más* recientemente usado, que es la entrada que acaba de insertarse. Una vez lleno el caché, cada consulta nueva se desaloja de inmediato y el contenido del caché queda congelado. | `popitem(last=False)` desaloja el elemento menos recientemente usado. Agrega una prueba: máximo 2, put a, b, get a, put c → se desaloja b, quedan a y c. |
| 4 | blocking | `results.sort(...)` sobre la lista del caché | **Mutación de un objeto compartido en el caché.** Cada solicitud ordena in situ la lista guardada. Las solicitudes concurrentes ordenan la misma lista a la vez, y cualquier llamador que modifique los resultados corrompe el caché para todos. | Ordena una sola vez antes de guardar en el caché; guarda una tupla inmutable; devuelve copias. |
| 5 | suggestion | Sin TTL ni invalidación | **Resultados obsoletos.** Los documentos editados, los documentos nuevos y los *permisos revocados* no se reflejan hasta que la entrada se desaloja. Combinado con el n.º 1, un documento que se vuelve privado sigue siendo visible. | Agrega un TTL e invalida al actualizar el índice (Módulo 23: invalidación de caché). |
| 6 | suggestion | `if not results:` | **Los resultados vacíos se tratan como un fallo de caché**, así que las consultas sin coincidencias siempre van por el camino lento, algo habitual con erratas y bots. | `if results is None:`. Considera guardar en el caché los resultados vacíos con un TTL corto. |
| 7 | question | `key` normalizada, `query(q, ...)` invocada con `q` sin normalizar | ¿El índice ignora mayúsculas y espacios? Si no, `"Foo"` y `"foo"` comparten una entrada del caché pero deberían devolver resultados distintos. | O bien normaliza antes de consultar, o bien no normalices la clave. |
| 8 | suggestion | El caché guarda listas de resultados completas | **La memoria por entrada no tiene límite.** 10,000 entradas × una lista de resultados de longitud arbitraria. `limit` se aplica después de guardar en el caché. | Guarda en el caché solo los N mejores resultados (el `limit` máximo) y estima la memoria: entradas × resultados × bytes por resultado. |
| 9 | blocking | `tests/test_cache.py` | **Las pruebas no prueban lo que se afirma.** No hay prueba del orden de desalojo (que habría detectado el n.º 3), ni de concurrencia (n.º 2), ni de aislamiento por usuario (n.º 1), ni del endpoint. | Agrega esas pruebas. Una prueba por cada afirmación de la descripción del PR es un buen criterio por defecto. |

---

## Puntuación

- **Exhaustividad** (recall) = defectos sembrados que encontraste ÷ total sembrado (10, 10, 9).
- **Precisión** = problemas válidos que planteaste ÷ todos los problemas que planteaste.
- Una revisión sólida en esta etapa del curso encuentra todos los problemas **blocking**, con una exhaustividad ≥ 0.7 y una precisión ≥ 0.8. La mayoría del estudiantado pasa por alto al menos un defecto de tipo «qué falta» (el n.º 4 del PR #12 y el n.º 1 del PR #27 son los que más se omiten). Anota qué pregunta de la lista de verificación lo habría detectado.

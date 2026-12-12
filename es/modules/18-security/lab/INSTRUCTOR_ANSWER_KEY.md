# Laboratorio 18.2: clave de respuestas (docentes)

Vulnerabilidades plantadas en `vulnerable_notes_app.py`:

| # | Vulnerabilidad | Ubicación | OWASP | Corrección |
|---|---|---|---|---|
| 1 | Inyección SQL: `q` se interpola en una cláusula `LIKE`. `q = %' OR '1'='1` devuelve las notas de todos los usuarios. | `/search` | A03 | Parametrizar: `... AND body LIKE ?` con `(f"%{q}%",)` |
| 2 | IDOR: la nota se obtiene por ID sin comprobar quién es el propietario | `GET /notes/{id}` | A01 | `WHERE id = ? AND owner_id = ?`; devolver 404 |
| 3 | Tokens falsificables: el token es `sha256(username)`, así que cualquiera puede calcular el token de cualquier usuario | `make_token` | A07 / A02 | Tokens aleatorios con `secrets.token_urlsafe(32)`, guardados en el servidor con fecha de expiración |
| 4 | Token de administrador escrito directamente en el código fuente | `ADMIN_TOKEN` | A07 / A05 | Cargarlo desde una variable de entorno o un gestor de secretos; mejor aún, usar un rol en el usuario |
| 5 | Comparación de tokens que no es de tiempo constante | `/admin/users`, `user_from_token` | A07 | `hmac.compare_digest` |
| 6 | Contraseñas con hash MD5 sin sal | `hash_password` | A02 | argon2id o bcrypt mediante una biblioteca |
| 7 | Recorrido de rutas (path traversal): `file=../notes_lab.db` o `../../...` | `/export` | A01 | Resolver la ruta, confirmar que está dentro de `EXPORT_DIR` y permitir solo el archivo de quien hace la petición |
| 8 | La exportación no se limita a quien la solicita: `file=bob.txt` funciona para alice | `/export` | A01 | Derivar el nombre de archivo del usuario autenticado, no de un parámetro |
| 9 | Se devuelven trazas de pila (stack traces) a los clientes | bloques `except` | A05 | Cuerpo genérico para el error 500; registrar los detalles en el servidor |
| 10 | Enumeración de usuarios: errores distintos para «no existe el usuario» y «contraseña incorrecta» | `/login` | A07 | El mismo error y tiempos de respuesta similares en ambos casos |
| 11 | CORS con comodín | `_send` | A05 | Restringir los orígenes, u omitirlo en una API que no se usa desde navegadores |
| 12 | `/admin/users` devuelve los hashes de las contraseñas | `/admin/users` | A02 / A01 | Seleccionar solo las columnas necesarias |
| 13 | Sin límite de frecuencia (rate limiting) en `/login` | `/login` | A04 / A07 | Limitar la frecuencia y aplicar bloqueo o espera creciente (backoff) |

Quienes tienen buen desempeño encuentran 7 o más. «Correcciones» habituales de la IA que conviene vigilar: escapar comillas en lugar de parametrizar (1), añadir una comprobación de propietario a `/notes/{id}` pero no a `/export` (2 y 8), y cambiar MD5 por SHA-256 (6, que sigue siendo rápido y sin sal).

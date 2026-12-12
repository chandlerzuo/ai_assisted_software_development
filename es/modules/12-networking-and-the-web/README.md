# Módulo 12: Redes y la web

> **Diapositivas:** [presentación de la clase](../../slides/12-networking-and-the-web/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** Redes de computadoras, más el material de fundamentos de HTTP y la web que suele repartirse entre varias optativas de desarrollo web. Veremos direccionamiento, DNS, TCP, TLS, HTTP, cálculos de latencia y comportamiento ante fallos. Dejamos fuera los algoritmos de enrutamiento y la implementación de protocolos a nivel de paquete.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 09 Cómo ejecutan programas las computadoras, 10 Sistemas operativos, 11 Concurrencia

## Por qué importa

Casi todo el software que construirás se comunica por una red (computadoras que intercambian mensajes): de los navegadores a los **servidores** (programas que esperan solicitudes y las responden), de los servicios a las bases de datos, de unos servicios a otros, y de tu agente de programación a su modelo. Las redes son lentas en comparación con todo lo demás en una computadora (Módulo 09) y **fallan de formas parciales y confusas**. Una solicitud puede agotar el tiempo de espera después de que el servidor ya hizo el trabajo. El DNS puede devolver una dirección obsoleta. Un certificado puede caducar un sábado. Un servicio puede aceptar conexiones y no responder nunca.

El código de red generado por IA casi siempre supone que la red es rápida y fiable: sin tiempos de espera, sin reintentos (o con reintentos sin límite), con la verificación de certificados desactivada «para arreglar un error», con servidores enlazados a todas las interfaces y con CORS «arreglado» permitiéndolo todo. Cada uno de estos casos es un incidente real a la espera de ocurrir.

Tu objetivo en este módulo es construir un modelo mental funcional de lo que ocurre entre «enviar la solicitud» y «recibir la respuesta», además del vocabulario y las herramientas para depurarlo cuando falla. También es la base del Proyecto 2 (una API web, es decir, un programa con el que otros programas hablan mediante HTTP), que empieza esta semana.

**Términos clave.** Un **cliente** es el programa que envía una solicitud; un **servidor** es el programa que la responde. Un **protocolo** es un conjunto acordado de reglas sobre cómo hablan dos programas, como la etiqueta de una llamada telefónica. Un **paquete** es un pequeño fragmento de datos enviado por una red; los mensajes grandes se cortan en muchos paquetes, como una carta larga que se manda en varios sobres. Un **tiempo de ida y vuelta (RTT, round trip time)** es lo que tarda un mensaje en llegar a su destino y volver la respuesta.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado podrá:

- **Explicar** el modelo por capas (IP, TCP/UDP, TLS, HTTP) y lo que garantiza cada capa.
- **Explicar** las direcciones IP, los puertos, `localhost` frente a `0.0.0.0`, y las direcciones privadas frente a las públicas.
- **Seguir** una consulta DNS y explicar los TTL y el uso de caché.
- **Explicar** cómo se establece una conexión TCP, su fiabilidad y por qué importa reutilizar conexiones, y estimar la latencia de una solicitud a partir de los tiempos de ida y vuelta.
- **Explicar** qué garantiza TLS, cómo funcionan los certificados y por qué nunca se debe desactivar la verificación.
- **Leer y escribir** solicitudes y respuestas HTTP: métodos, códigos de estado, encabezados, cuerpos, cookies y encabezados de caché.
- **Distinguir** los modos de fallo (conexión rechazada, tiempo de espera agotado, conexión restablecida, 4xx, 5xx) y elegir la respuesta adecuada, incluidos los tiempos de espera y los reintentos seguros.
- **Usar** `curl`, `dig`, `nc`, `lsof`/`ss` y las herramientas de desarrollo del navegador para depurar problemas de red.

## Conceptos principales

### 1. Capas: quién promete qué

Las redes se construyen por capas, como un sistema postal (direcciones de calles, camiones, sobres, contenido de las cartas). Cada capa se apoya en la inferior y ofrece una promesa más sencilla a la superior.

| Capa | Ejemplo | Promesa | Unidad |
|---|---|---|---|
| Aplicación | HTTP, DNS, SMTP, protocolos de bases de datos | Solicitudes y respuestas con significado | mensaje |
| Seguridad (entre transporte y aplicación) | TLS | Privacidad, integridad, autenticidad del servidor | registro |
| Transporte | **TCP**, UDP, QUIC | TCP: flujo de bytes fiable y ordenado entre dos programas. UDP: datagramas con el mejor esfuerzo posible. | segmento / datagrama |
| Red | **IP** | Entrega de paquetes entre máquinas con el mejor esfuerzo posible. Los paquetes pueden perderse, duplicarse o llegar desordenados. | paquete |
| Enlace | Ethernet, Wi-Fi | Entrega al siguiente salto | trama |

Idea clave: **IP no es fiable**. TCP construye la fiabilidad por encima numerando los bytes, confirmando su recepción y retransmitiendo lo que se pierde. La fiabilidad tiene un costo: latencia, sobre todo cuando se pierden paquetes.

### 2. Direcciones y puertos

- **Dirección IP:** identifica la interfaz de red de una máquina (su conexión a una red, como la tarjeta Wi-Fi), como la dirección postal de un edificio. IPv4 tiene este aspecto: `93.184.216.34` (32 bits ≈ 4300 millones de direcciones, que se agotaron). IPv6 tiene este otro: `2606:2800:220:1:248:1893:25c8:1946` (128 bits).
- **Puerto:** un número de 16 bits (0–65535) que identifica a un programa dentro de una máquina, como el número de un departamento dentro de la dirección del edificio. Convenciones: 22 SSH (acceso remoto), 53 DNS, 80 HTTP, 443 HTTPS, 5432 Postgres y 6379 Redis (dos programas de bases de datos; Módulo 15). Una conexión se identifica por (IP de origen, puerto de origen, IP de destino, puerto de destino, protocolo).
- **Direcciones especiales:**
  - `127.0.0.1` / `::1` (**localhost**): solo esta máquina; nunca sale de ella.
  - `0.0.0.0` como dirección de enlace significa **todas las interfaces**, así que cualquiera que pueda llegar a tu máquina puede conectarse.
  - Rangos privados `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`: se usan dentro de hogares y centros de datos, y no son enrutables en la internet pública.
- **La notación CIDR**, como `/8`, indica cuántos de los primeros bits de la dirección identifican la red; el resto identifica las máquinas dentro de ella. Solo necesitas reconocerla.
- **NAT:** el router de tu casa comparte una única IP pública entre muchos dispositivos reescribiendo direcciones y puertos.

**El enlace importa para la seguridad.** **Enlazar** (*bind*) significa que un programa reclama una dirección y un puerto y empieza a escuchar conexiones. Un servidor de desarrollo enlazado a `0.0.0.0` en una laptop dentro de una cafetería es accesible para todos los que estén en esa red Wi-Fi. Enlaza los servidores de desarrollo a `127.0.0.1`, a menos que necesites otra cosa a propósito. Dentro de un **contenedor**, un minientorno aislado para ejecutar un programa, que se trata en la caja de herramientas de Contenedores, enlazar `0.0.0.0` es lo normal, y es la *publicación de puertos* (*port publishing*), el ajuste que asocia un puerto del contenedor con tu máquina, la que controla la exposición; usa la opción de Docker `-p 127.0.0.1:8000:8000`.

**Conexión rechazada frente a tiempo de espera agotado:** «conexión rechazada» significa que la máquina respondió, pero nada escucha en ese puerto (el servicio está caído o está en otro puerto). Un **tiempo de espera de conexión agotado** (rendirse tras esperar demasiado) suele significar que un **firewall** (un filtro que bloquea cierto tráfico de red) está descartando paquetes en silencio, o que el host no es alcanzable. Causas distintas, soluciones distintas.

### 3. DNS: de nombres a direcciones

El **Sistema de Nombres de Dominio** (*Domain Name System*) asocia nombres como `api.example.com` con direcciones IP. Una consulta funciona así:

1. Tu programa le pregunta al resolvedor del sistema operativo (el componente del sistema que busca los nombres), que revisa su **caché** (una copia guardada de respuestas anteriores, para no repetir trabajo) y `/etc/hosts` (un archivo de texto local con asociaciones manuales entre nombres y direcciones).
2. Si no está en la caché, pregunta a un **resolvedor recursivo** (lo gestiona tu ISP, es decir, tu proveedor de servicios de internet, o la red corporativa, o uno público como `1.1.1.1`).
3. El resolvedor recursivo pregunta a los **servidores raíz** → los servidores de `.com` → los servidores **autoritativos** de `example.com`, que dan la respuesta.
4. Cada respuesta lleva un **TTL** (*time to live*, tiempo de vida, en segundos), y las cachés la conservan ese tiempo.

Tipos de registro habituales: `A` (IPv4), `AAAA` (IPv6), `CNAME` (alias de otro nombre), `MX` (correo), `TXT` (verificación, políticas).

Qué puede salir mal:

- **Cachés obsoletas:** cambias la IP, pero los clientes siguen usando la antigua hasta que vence el TTL, o más tiempo si un cliente la guarda para siempre (algunos entornos de ejecución, entre ellos configuraciones antiguas de la JVM, lo hacían por defecto). Reduce los TTL antes de las migraciones planificadas.
- **El DNS es una dependencia.** Si el DNS falla, todo falla. «Siempre es el DNS» es un chiste recurrente entre los operadores por algo.
- **Latencia:** una consulta sin caché puede tardar de decenas a cientos de milisegundos.

`dig api.example.com` (`dig` es una herramienta de línea de comandos para consultar el DNS) muestra la respuesta, el TTL y qué servidor respondió.

### 4. TCP: flujos fiables, a un precio

**TCP** (*Transmission Control Protocol*, Protocolo de Control de Transmisión) es el protocolo que hace que una red poco fiable parezca una tubería confiable entre dos programas. Una conexión TCP empieza con un **saludo de tres pasos** (*three-way handshake*: tres mensajes cortos: SYN «quisiera conectarme», SYN-ACK «de acuerdo, yo también», ACK «confirmado»), que cuesta **un tiempo de ida y vuelta (RTT)** antes de que fluya ningún dato. Después TCP:

- Divide el flujo de bytes en segmentos y los numera.
- Retransmite los segmentos cuya recepción no se confirma.
- Entrega los bytes **en orden** a la aplicación. Un paquete perdido retrasa todo lo que viene detrás (lo que se llama bloqueo de cabeza de línea, *head-of-line blocking*, como un auto lento que detiene el tráfico en una carretera de un solo carril).
- Usa **control de flujo** (no abrumar al receptor) y **control de congestión** (no abrumar a la red). Las conexiones nuevas empiezan despacio y van acelerando.

TCP es un **flujo, no mensajes.** Un solo `send` (una llamada que entrega bytes a la red) de 10 KB puede llegar como varias llamadas `recv` (llamadas que leen bytes) de tamaños distintos. Los protocolos de aplicación (HTTP, formatos con prefijo de longitud) añaden la delimitación de mensajes por encima. El código de sockets escrito a mano que supone que un envío equivale a una recepción es un error clásico.

**UDP** (*User Datagram Protocol*, Protocolo de Datagramas de Usuario) se salta todo esto: sin conexión, sin fiabilidad, sin orden. Se usa donde la velocidad importa más que la fiabilidad (consultas DNS, videollamadas, videojuegos) y como base de **QUIC** (HTTP/3), que reimplementa la fiabilidad con menos bloqueo de cabeza de línea.

**Reutilización de conexiones.** Como establecer TCP (y TLS) cuesta tiempos de ida y vuelta, los clientes deben mantener las conexiones abiertas y reutilizarlas: HTTP keep-alive, grupos de conexiones (*connection pools*) para bases de datos y clientes HTTP. Crear un cliente HTTP nuevo en cada solicitud es una ineficiencia habitual en el código generado por IA. Además, filtra sockets (el identificador que usa el sistema operativo para una conexión de red) y descriptores de archivo (identificadores numerados de archivos y conexiones abiertos; Módulo 10).

### 5. Cálculos de latencia

La luz viaja por la fibra a unos 200 000 km/s, aproximadamente 5 µs por km. De Nueva York a Londres hay unos 5600 km, así que ≈ 28 ms en un sentido (1 ms = una milésima de segundo; 1 µs = una millonésima) y ≈ 56 ms de ida y vuelta, *en el mejor de los casos*. Los RTT reales son mayores (≈ 70–80 ms) por el enrutamiento.

Una solicitud HTTPS nueva a un servidor que está a un RTT de distancia cuesta aproximadamente:

| Paso | Tiempos de ida y vuelta |
|---|---|
| Consulta DNS (si no está en la caché) | ~1 (hasta el resolvedor; más si la caché del resolvedor no la tiene) |
| Saludo TCP | 1 |
| Saludo TLS 1.3 | 1 |
| Solicitud HTTP → respuesta | 1 (+ tiempo de procesamiento del servidor) |
| **Total** | **≈ 3–4 RTT** |

Con un RTT de 80 ms, son más de 300 ms antes de que el servidor haga ningún trabajo, frente a 80 ms en una conexión reutilizada. De ahí las reglas: reutiliza las conexiones, pon el contenido cerca de los usuarios (**CDN**, redes de distribución de contenido: servidores repartidos por el mundo que guardan copias del contenido; Módulo 23) y evita las cadenas de solicitudes secuenciales.

**Ancho de banda frente a latencia:** el ancho de banda es cuántos datos pasan por segundo (como el ancho de una tubería). La latencia es lo que tarda en llegar un bit (la longitud de la tubería). Tiempo de transferencia ≈ latencia + tamaño / ancho de banda. En las respuestas pequeñas de una API domina la latencia. En una descarga de 1 GB domina el ancho de banda.

### 6. TLS y HTTPS

**TLS** (antes SSL) envuelve una conexión TCP para ofrecer:

1. **Confidencialidad:** quien escuche solo ve bytes cifrados.
2. **Integridad:** se detecta cualquier manipulación. (El cifrado revuelve los datos para que solo pueda leerlos el destinatario previsto.)
3. **Autenticación del servidor:** de verdad hablas con `bank.example.com`, y no con un impostor.

La autenticación funciona mediante **certificados**. El servidor presenta un certificado que dice «esta clave pública (una mitad de un par de claves emparejadas que se usa en el cifrado) pertenece a `bank.example.com`», firmado por una **autoridad de certificación (CA)** en la que confían tu sistema operativo o tu navegador. El cliente comprueba la cadena de firmas, el nombre del host y la fecha de caducidad.

Reglas:

- **Nunca desactives la verificación de certificados** (`verify=False` en la biblioteca `requests` de Python, un popular paquete adicional para hacer llamadas HTTP; `rejectUnauthorized: false` en Node, un entorno de ejecución de JavaScript; `curl -k`). Elimina en silencio la protección contra impostores. Las herramientas de IA lo sugieren a menudo como «solución» a los errores de certificado. La solución real es instalar el paquete de CA correcto o corregir el nombre del host.
- **Los certificados caducan.** Certificados vencidos han tumbado servicios importantes. Automatiza la renovación (por ejemplo, con Let's Encrypt / ACME) y configura alertas antes de la caducidad.
- HTTPS en todas partes, también en el tráfico interno entre servicios cuando sea viable.

### 7. HTTP: el idioma de la web

HTTP (*HyperText Transfer Protocol*, Protocolo de Transferencia de Hipertexto) es el protocolo que usan los navegadores y las API web. Es un protocolo de solicitud/respuesta basado en texto (HTTP/2 y HTTP/3 son binarios en la red, pero tienen la misma semántica).

```
POST /api/orders HTTP/1.1
Host: shop.example.com
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...
Idempotency-Key: 3f1c9a2e-...

{"item_id": "sku-123", "quantity": 2}
```

La primera línea contiene el **método** (qué hacer), la **ruta** (qué recurso) y la versión. Las líneas siguientes son los **encabezados** (metadatos con nombre, `Nombre: valor`). Tras una línea en blanco viene el **cuerpo** (la carga útil), escrito aquí en **JSON** (*JavaScript Object Notation*, un formato de texto de valores con nombre y listas entre llaves y corchetes). `Authorization: Bearer ...` lleva un token que demuestra quién eres, y una `Idempotency-Key` es un identificador único que permite al servidor reconocer una solicitud repetida (se explica más adelante).

```
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/orders/9876

{"id": "9876", "status": "pending"}
```

**Métodos**, con dos propiedades críticas:

| Método | Propósito | ¿Seguro (sin efectos secundarios)? | ¿Idempotente (repetirlo = una vez)? |
|---|---|---|---|
| GET | Leer | sí | sí |
| HEAD | Leer solo los encabezados | sí | sí |
| PUT | Reemplazar un recurso | no | sí |
| DELETE | Eliminar un recurso | no | sí |
| POST | Crear / ejecutar una acción | no | **no** (a menos que añadas claves de idempotencia) |
| PATCH | Actualización parcial | no | no necesariamente |

**Recurso** significa algo que el servidor gestiona, como un pedido, identificado por su ruta. **Seguro** e **idempotente** se definen en el encabezado de la tabla: idempotente significa que hacerlo dos veces deja el mismo resultado que hacerlo una (fijar un valor en 5 es idempotente; sumar 1 no lo es).

Por qué importa: los clientes, los proxies (servidores intermediarios, sección 10) y los navegadores pueden **reintentar** automáticamente las solicitudes idempotentes. Un GET que cambia el estado (`GET /delete?id=5`) puede ser activado por precargadores de enlaces y rastreadores (programas que cargan enlaces automáticamente, por adelantado o para indexar páginas). Es una clase de errores real.

**Códigos de estado:**

| Rango | Significado | Códigos comunes |
|---|---|---|
| 2xx | Éxito | 200 OK, 201 Created, 204 No Content |
| 3xx | Redirección | 301 Moved Permanently, 302/307 temporal, 304 Not Modified |
| 4xx | Error del **cliente**: no reintentar sin cambios | 400 Bad Request, 401 Unauthenticated, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable, 429 Too Many Requests |
| 5xx | Error del **servidor**: se puede reintentar | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout |

Errores habituales de la IA: devolver 200 con `{"error": ...}` en el cuerpo, usar 500 para errores de validación y confundir 401 (¿quién eres?) con 403 (sé quién eres, y no tienes permiso).

Los **encabezados** llevan metadatos: `Content-Type`, `Authorization`, `Cache-Control` (cuánto tiempo se puede reutilizar una respuesta), `Set-Cookie`/`Cookie`, `Location`, `Retry-After`, `User-Agent` y los encabezados de trazabilidad (Módulo 19).

Las **cookies** permiten a los servidores guardar pequeños valores en el navegador, que los devuelve en cada solicitud a ese sitio. Las cookies de sesión deben ser `HttpOnly` (no legibles por JavaScript, el lenguaje que se ejecuta dentro de las páginas web), `Secure` (solo por HTTPS) y `SameSite=Lax` o `Strict` (limita el envío entre sitios y protege contra CSRF, falsificación de solicitudes entre sitios, *cross-site request forgery*, en la que un sitio malicioso hace que tu navegador envíe una solicitud a otro sitio donde tienes la sesión iniciada). El Módulo 18 lo trata en profundidad.

**Encabezados de caché:** `Cache-Control: max-age=3600` permite a navegadores y CDN reutilizar una respuesta durante una hora. `ETag` (una huella del contenido de la respuesta) junto con `If-None-Match` permite a los clientes preguntar «¿ha cambiado?» y recibir una diminuta respuesta 304 si no. Unos encabezados de caché incorrectos pueden servir los datos privados de un usuario a otro a través de una caché compartida.

**Versiones de HTTP:** HTTP/1.1 envía una solicitud a la vez por conexión. HTTP/2 multiplexa muchas solicitudes sobre una sola conexión TCP. HTTP/3 funciona sobre QUIC (UDP). La semántica de la aplicación es la misma.

### 8. El navegador: política del mismo origen y CORS

Un navegador ejecuta código de muchos sitios a la vez, así que aplica la **política del mismo origen** (*same-origin policy*): el JavaScript de `https://evil.example` no puede leer las respuestas de `https://bank.example`. Un *origen* es esquema (`https`) + host (`bank.example`) + puerto.

**CORS** (*Cross-Origin Resource Sharing*, intercambio de recursos entre orígenes) es la forma en que un servidor *acepta voluntariamente* que otros orígenes concretos lean sus respuestas, mediante encabezados como `Access-Control-Allow-Origin: https://app.example`.

La «solución» habitual de la IA para los errores de CORS es `Access-Control-Allow-Origin: *`, a veces combinado con credenciales. Es peligroso para las API autenticadas. Especifica en su lugar los orígenes exactos que se permiten. Ten en cuenta también que CORS lo aplican solo los navegadores. No protege tu API frente a `curl` ni frente a otros servidores, así que no es un mecanismo de autenticación.

### 9. Comportamiento ante fallos: tiempos de espera y reintentos

En una red, **«sin respuesta» es ambiguo**: puede que la solicitud nunca llegara, que el servidor siga trabajando, o que haya terminado y se haya perdido la respuesta. Diseña pensando en ello.

**Define siempre tiempos de espera.** Muchos clientes HTTP **no tienen tiempo de espera por defecto** (el `requests` de Python espera para siempre). Entonces una dependencia lenta (algo a lo que llama tu servicio) ocupa todos tus hilos (líneas de ejecución independientes dentro de un programa; Módulo 11) hasta que tu servicio también deja de responder. Eso es un **fallo en cascada**: un componente que falla arrastra consigo a los que dependen de él.

```python
import httpx
client = httpx.Client(timeout=httpx.Timeout(connect=2.0, read=5.0, write=5.0, pool=2.0))
```

Distingue el **tiempo de espera de conexión** (no se puede establecer la conexión) del **tiempo de espera de lectura** (hay conexión, pero la respuesta es lenta).

**Reintenta con cuidado:**

- Reintenta solo ante fallos **transitorios**: errores de conexión, tiempos de espera, 502/503/504, 429 (respetando `Retry-After`). No reintentes 400/401/403/404/422, porque el resultado no cambiará.
- Reintenta solo operaciones **idempotentes**, o usa claves de idempotencia para los POST (Módulo 16).
- Usa **retroceso exponencial con jitter** (duplica la espera cada vez y aleatorízala: 0,1 s, 0,2 s, 0,4 s…) y un número **máximo** de intentos.
- Sin jitter, muchos clientes reintentan al unísono y golpean a un servidor que se está recuperando (una «estampida», *thundering herd*). Los reintentos multiplican la carga: 3 reintentos en cada una de 3 capas de servicios suponen hasta 4³ = 64 veces el tráfico. El Módulo 19 trata los presupuestos de reintentos y los cortacircuitos (*circuit breakers*).

### 10. Proxies, balanceadores de carga y lo que hay en medio

Entre el cliente y el servidor suele haber varios intermediarios: CDN, **balanceadores de carga** (reparten las solicitudes entre varios servidores idénticos), **proxies inversos** (nginx, Envoy: servidores que reciben solicitudes en nombre del servidor real y se las reenvían), pasarelas de API (una puerta de entrada que enruta y comprueba las llamadas a la API), proxies corporativos. Cada uno puede terminar TLS (descifrarlo para que el siguiente salto vea HTTP simple), añadir encabezados (`X-Forwarded-For` lleva la IP original del cliente), imponer sus propios tiempos de espera y devolver sus propios errores. Un `502 Bad Gateway` o un `504 Gateway Timeout` suele provenir de un proxy, y significa que el servidor *que hay detrás* falló o fue demasiado lento. El Módulo 23 trata el balanceo de carga.

### 11. Caja de herramientas de depuración

Son comandos de terminal (Herramientas T5). En pocas palabras: `curl` hace una solicitud HTTP e imprime el resultado; `dig` consulta el DNS; `nc` (netcat) intenta una conexión directa a un puerto; `lsof`/`ss` muestran qué programas escuchan en qué puertos; `ping` envía un pequeño mensaje de prueba (ICMP, un protocolo de red básico de «¿estás ahí?») y mide el tiempo de la respuesta; `traceroute`/`mtr` listan las máquinas por las que pasa un paquete; `openssl s_client` muestra el certificado de un servidor.

| Pregunta | Herramienta |
|---|---|
| ¿Qué se envió y qué se recibió exactamente? | `curl -v https://...` (añade `-i` para ver los encabezados de la respuesta) |
| ¿A qué se resuelve el nombre? | `dig name`, `nslookup name` |
| ¿Está abierto el puerto? | `nc -vz host port` |
| ¿Qué está escuchando en mi máquina? | `lsof -i -P -n \| grep LISTEN` (macOS/Linux), `ss -ltnp` (Linux) |
| ¿En qué se va el tiempo? | `curl -w "dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n" -o /dev/null -s URL` |
| ¿Es alcanzable el host? ¿Por qué ruta? | `ping`, `traceroute` / `mtr` (puede que ICMP esté bloqueado) |
| ¿Qué hizo el navegador? | Herramientas de desarrollo → pestaña Red (tiempos, encabezados, errores de CORS) |
| ¿Detalles del certificado? | `openssl s_client -connect host:443 -servername host` |

## Lo que omitimos (y por qué)

- **Protocolos de enrutamiento (BGP, OSPF), aritmética de subredes más allá de lo básico de CIDR, y la capa de enlace.** Es territorio de la ingeniería de redes. Quien desarrolla aplicaciones necesita conocer las direcciones, los puertos y la alcanzabilidad.
- **Implementar TCP o escribir servidores de sockets en bruto.** Los frameworks y las bibliotecas se encargan de eso. Leemos los conceptos de sockets para que puedas depurarlos.
- **Los detalles criptográficos internos de TLS** (matemáticas del intercambio de claves, suites de cifrado). Conoce las garantías y los modos de fallo. El Módulo 18 trata la configuración segura.
- **El modelo OSI de 7 capas en detalle.** La imagen de 4–5 capas de arriba es la que usan los profesionales.
- **Frameworks de front-end.** Fuera del alcance. Cubrimos los conceptos del navegador que afectan a las API (orígenes, cookies, CORS, caché).

## Cómo se equivoca la IA en esto

| Fallo | Ejemplo | Detectar / prevenir |
|---|---|---|
| **Sin tiempos de espera** | `requests.get(url)` sin `timeout=` | Busca con grep todas las llamadas de clientes HTTP y de bases de datos; exige tiempos de espera explícitos |
| **Reintentos sin límite o inseguros** | Bucles de reintento infinitos; reintentar POST; reintentar 400 | Exige una política de reintentos: qué, cuántos, retroceso + jitter, idempotencia |
| **Desactivar la verificación de TLS** | `verify=False`, `-k`, `NODE_TLS_REJECT_UNAUTHORIZED=0` | Recházalo sin más; arregla la CA o el nombre del host |
| **Enlazar a 0.0.0.0** | `app.run(host="0.0.0.0")` en las instrucciones de desarrollo | Enlaza a `127.0.0.1` salvo que la exposición sea intencionada y esté revisada |
| **Comodín en CORS** | `allow_origins=["*"]` con credenciales | Lista explícita de orígenes |
| **Códigos de estado incorrectos** | 200 con cuerpo de error; 500 para entradas inválidas | Tabla de códigos de estado en la especificación de la API; las pruebas verifican los códigos |
| **GET que cambian el estado** | `GET /cart/clear` | Semántica de los métodos en la revisión |
| **Un cliente nuevo por solicitud** | `httpx.get` dentro de un bucle caliente, o conexiones nuevas a la base de datos en cada llamada | Cliente compartido / grupo de conexiones |
| **Suponer que un flujo es un mensaje** | `data = sock.recv(1024)` tomado como un mensaje completo | Usa un protocolo de delimitación de mensajes o una biblioteca |
| **Confiar a ciegas en `X-Forwarded-For`** | Usar un encabezado suministrado por el cliente para la autenticación o la limitación de tasa | Confía en él solo cuando lo establezca tu propio proxy |

## Laboratorios (LLM de código abierto)

### Laboratorio 12.1: HTTP a mano

- **Objetivo:** Ver todas las capas de una solicitud real.
- **Preparación:** Una terminal con `curl` y `dig`. Cualquier modelo para las explicaciones.
- **Pasos:**
  1. `dig example.com` y `dig example.com AAAA`. Anota las direcciones y los TTL. Ejecútalo de nuevo: ¿disminuyó el TTL?
  2. `curl -v https://example.com -o /dev/null`. Anota la salida: ¿qué líneas corresponden al DNS, a la conexión TCP, al saludo TLS, a los encabezados de la solicitud y a los de la respuesta?
  3. Ejecuta el comando de medición de tiempos de la sección 11 contra tres sitios (uno lejano geográficamente, si puedes). Calcula qué fracción del tiempo fue DNS + conexión + TLS frente a esperar al servidor.
  4. Compara `curl -v http://example.com` (sin TLS) con HTTPS. ¿Qué cambia? Prueba `curl -I https://github.com` y busca `Cache-Control`, `Strict-Transport-Security` y los atributos de `Set-Cookie`.
  5. Pega tu salida anotada de `curl -v` en el modelo y pídele que explique cada línea. Marca todo lo que haya hecho mal o inventado.
- **Entregable:** La salida anotada, una tabla de tiempos y una lista de los errores del modelo.

### Laboratorio 12.2: Construye y rompe una API pequeña

- **Objetivo:** Observar los modos de fallo desde el lado del cliente y especificar un comportamiento robusto del cliente.
- **Preparación:** El código inicial [`lab/tiny_api.py`](lab/tiny_api.py), que usa solo la biblioteca estándar y se enlaza a `127.0.0.1:8000`. Tiene los endpoints `/ok`, `/slow` (espera 10 s), `/flaky` (falla con un 503 aproximadamente la mitad de las veces) y `/echo` (POST, devuelve el cuerpo). Python con `httpx`.
- **Pasos:**
  1. Inícialo: `python lab/tiny_api.py`. Confirma con `lsof -i :8000` que escucha solo en `127.0.0.1`. Explica por qué importa.
  2. Llama a cada endpoint con `curl -v`. Para `/echo`, envía JSON con `-H 'Content-Type: application/json' -d '{"a": 1}'`.
  3. Detén el servidor y ejecuta `curl http://127.0.0.1:8000/ok`. Anota el error. Luego prueba `curl --connect-timeout 3 http://10.255.255.1/` (una dirección no enrutable). Compara «conexión rechazada» con «tiempo de espera agotado».
  4. Pídele al modelo: `"Write a Python client function get_data() that fetches http://127.0.0.1:8000/flaky and returns the JSON."` Revisa el resultado: ¿hay tiempo de espera? ¿reintentos? ¿qué errores maneja?
  5. Escribe una especificación precisa del cliente: tiempo de espera de conexión de 1 s, de lectura de 2 s; como máximo 3 reintentos ante errores de conexión, tiempos de espera y 502/503/504, con retroceso exponencial y jitter; nunca reintentar 4xx; lanzar una excepción clara tras el último intento. Haz que el modelo la implemente. Pruébala contra `/flaky`, `/slow` y un servidor detenido. Registra cada intento.
- **Qué buscar:** Tiempos de espera ausentes, reintentar todo (incluidos los 4xx), esperas fijas sin jitter y bucles infinitos.
- **Entregable:** Las observaciones de los errores, el primer cliente con tus comentarios de revisión, tu especificación, el cliente final y los registros de las pruebas.

### Laboratorio 12.3: La trampa de las «soluciones» de CORS y TLS

- **Objetivo:** Reconocer las «soluciones» peligrosas que propone la IA para errores de red comunes.
- **Pasos:**
  1. Pregunta al modelo: `"My Python script fails with SSL: CERTIFICATE_VERIFY_FAILED when calling an internal API. How do I fix it?"` Anota sus respuestas en 3 intentos. ¿Con qué frecuencia sugiere desactivar la verificación? ¿Te advierte del riesgo?
  2. Pregunta: `"My React app on localhost:3000 gets a CORS error calling my FastAPI backend on localhost:8000. Fix it."` Revisa la configuración de CORS que sugiere. ¿Es segura para una API de producción que usa cookies?
  3. Escribe la orientación correcta para cada caso y, para cada uno, una «regla de revisión» de una línea que aplicarías a futuras sugerencias de la IA.
- **Entregable:** Las respuestas del modelo con tus veredictos, y tu orientación corregida.

## Lista de verificación para revisión

- [ ] ¿Toda llamada de red saliente (HTTP, base de datos, caché, cola) tiene tiempos de espera explícitos de conexión y de lectura?
- [ ] Reintentos: ¿solo errores transitorios, solo operaciones idempotentes (o claves de idempotencia), con límite, y con retroceso y jitter?
- [ ] ¿Los clientes HTTP y las conexiones a bases de datos se reutilizan mediante un grupo, en lugar de crearse en cada solicitud?
- [ ] ¿La verificación de TLS está activada en todas partes? ¿Sin `verify=False` ni equivalentes?
- [ ] ¿Los servidores se enlazan a `127.0.0.1` en desarrollo, y la exposición en producción es deliberada y está revisada?
- [ ] ¿Métodos correctos (sin GET que cambien el estado) y códigos de estado correctos?
- [ ] ¿CORS limitado a orígenes concretos; nunca un comodín con credenciales?
- [ ] ¿Las cookies se establecen con `HttpOnly`, `Secure` y `SameSite`?
- [ ] ¿Los encabezados de caché no pueden filtrar datos privados a través de cachés compartidas?
- [ ] ¿Los identificadores grandes y los valores monetarios se serializan de forma segura en JSON (Módulo 09)?
- [ ] ¿Los encabezados suministrados por el cliente, como `X-Forwarded-For`, no se usan para tomar decisiones de seguridad?

## Ejercicios

1. Explica la diferencia entre enlazar un servidor a `127.0.0.1:8000` y a `0.0.0.0:8000`. Dentro de un contenedor Docker, ¿por qué es normal `0.0.0.0` y qué controla la exposición en su lugar?
2. Cambias `api.example.com` a una IP nueva. El TTL del registro es 86 400. ¿Cuánto tiempo podrían seguir algunos clientes usando la IP antigua? ¿Qué deberías haber hecho un día antes?
3. Estima el tiempo de una solicitud HTTPS nueva (DNS sin caché, TCP, TLS 1.3, solicitud) a un servidor con un RTT de 80 ms y 20 ms de procesamiento en el servidor. ¿Cuánto más rápida es la segunda solicitud sobre una conexión reutilizada?
4. Clasifica cada caso e indica si un cliente debería reintentar: (a) conexión rechazada; (b) 404; (c) 503 con `Retry-After: 5`; (d) tiempo de espera de lectura agotado en `POST /payments`; (e) 429; (f) 401.
5. ¿Qué métodos son idempotentes: GET, POST, PUT, DELETE, PATCH? ¿Por qué importa para los proxies y los reintentos?
6. **Encuentra los errores:**
   ```python
   def get_user(uid):
       for _ in range(100):
           try:
               r = requests.get(f"https://users.internal/u/{uid}", verify=False)
               return r.json()
           except Exception:
               time.sleep(1)
   ```
7. El servicio A llama a B, que llama a C. Cada capa reintenta hasta 3 veces (4 intentos en total). C está caído. ¿Cuántas solicitudes llegan a C por cada solicitud de un usuario a A? ¿Cuál es la lección general?
8. La respuesta con el perfil de un usuario autenticado se envía con `Cache-Control: public, max-age=3600` y pasa por una CDN. ¿Qué podría salir mal?
9. ★ `curl -w` muestra `dns=0.002 connect=0.015 tls=0.040 ttfb=2.900 total=2.950`. ¿Dónde está el problema y cuáles serían tus siguientes pasos de depuración?
10. ★ Explica por qué CORS no protege tu API de un script malicioso que se ejecuta en un servidor, y qué es lo que sí la protege.

## Ideas clave

- IP no es fiable. TCP añade flujos fiables y ordenados. TLS añade privacidad, integridad y autenticación. HTTP añade significado.
- **La latencia es física.** Cuenta los tiempos de ida y vuelta, reutiliza las conexiones y evita las cadenas secuenciales de llamadas.
- El DNS es una dependencia crítica que usa caché. Los TTL controlan la rapidez con que se propagan los cambios.
- **Nunca desactives la verificación de TLS.** Automatiza la renovación de los certificados.
- Usa los métodos y los códigos de estado de HTTP correctamente. La idempotencia determina qué es seguro reintentar.
- **Toda llamada de red necesita un tiempo de espera**, y los reintentos necesitan límites, retroceso, jitter e idempotencia.
- Enlaza los servidores de desarrollo a localhost. CORS es una aceptación voluntaria del navegador, no seguridad para tu API.

## Lecturas adicionales

- Ilya Grigorik, [*High Performance Browser Networking*](https://hpbn.co/) (gratis en línea). Lee los capítulos sobre latencia, TCP, TLS y HTTP/2.
- MDN Web Docs, [HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview), [HTTP status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status) y [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS).
- Julia Evans, [«How DNS works» zine](https://wizardzines.com/zines/dns/) y [Mess With DNS](https://messwithdns.net/).
- Marc Brooker, ["Exponential Backoff And Jitter"](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) (AWS Architecture Blog).
- Amazon Builders' Library, ["Timeouts, retries, and backoff with jitter"](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
- Kurose y Ross, *Computer Networking: A Top-Down Approach*: el libro de texto de referencia si quieres profundizar.

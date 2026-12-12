# Laboratorio T7: Atender un incidente (simulado)

Eres la persona de guardia secundaria (el respaldo al que se avisa si la primaria no responde) de **checkout-api**, el servicio (un programa que se ejecuta de forma continua y responde a las solicitudes de otros programas) que está detrás del botón «Pagar» de un sitio de venta de entradas. A las 14:08 UTC saltó un aviso (page: una alerta automática al teléfono de la persona de guardia). UTC es la zona horaria única y mundial que usan los ingenieros para que las marcas de tiempo coincidan. Tienes los mismos artefactos que tendría una persona real al responder: la alerta, el panel, los registros, dos trazas, el runbook y el canal del incidente. Todo es sintético.

Los comandos siguientes se ejecutan en una terminal (ver T5). `cd` cambia a una carpeta; `python3 file.py` ejecuta un script de Python; `open` muestra un archivo con su aplicación predeterminada.

```bash
cd lab
python3 make_incident.py            # escribe incident/ (determinista; unos 3 MB)
open incident/dashboard.html        # o xdg-open / start; es un archivo autocontenido
```

| Archivo | Qué es | Equivalente en el mundo real |
|---|---|---|
| `incident/alert.json` | La alerta (una regla sobre una métrica que se activó), con sus eventos de aviso (notificada, escalada, confirmada) | PagerDuty / Opsgenie / Grafana OnCall |
| `incident/dashboard.html` | Latencia p99 y p50, tasa de errores, tasa de solicitudes, marcadores de despliegue | Panel de Grafana |
| `incident/metrics.csv` | Los números por minuto detrás del panel | Resultados de una consulta de Prometheus |
| `incident/app.log.jsonl` (un registro JSON por línea) | Unos 11,000 registros estructurados de tres pods | Loki / Elasticsearch / CloudWatch Logs |
| `incident/traces/*.json` | Una solicitud confirm lenta y una normal, como spans | Jaeger / Tempo / Zipkin |
| `incident/runbook.md` | Lo que indica la alerta que hay que hacer | La wiki del equipo |
| `incident/chat.md` | El canal del incidente, exportado | Slack / Teams / Zulip |

## Parte 1: Triaje (30 min)

Trabaja a partir de los artefactos, no de la historia que cuenta el docstring de `make_incident.py` (todavía no lo leas).

1. **Lee la alerta.** ¿Qué condición se activó? ¿Cuándo? ¿A quién se avisó y quién la confirmó? ¿Por qué fue otra persona?
2. **Lee el panel.** En una frase cada una: ¿qué cambió, cuándo, y qué te dice el marcador de despliegue? ¿También subió p50, o solo p99? ¿Qué significa esa diferencia?
3. **Acota los registros** (filtra paso a paso hasta que queden pocas líneas) con las consultas del runbook o con las tuyas. Anota cada consulta y su resultado. ¿Qué endpoint? ¿Qué versión? ¿Qué código de estado y qué mensaje? ¿Forma parte `unhandled ValueError` de este incidente? (Compara con la hora anterior.)
4. **Lee las dos trazas.** Dibuja (o describe) la cascada de cada una. ¿Dónde se va el tiempo en la lenta? ¿Por qué la rápida es rápida?
5. **Encuentra el segundo problema.** Hay algo en los registros que nunca debería estar ahí. ¿Qué es, desde cuándo y cuántas líneas?

Anota tus respuestas en `my_facts.txt`, un `clave: valor` por línea (un archivo de texto plano que creas tú), y luego compruébalas. El argumento `facts` le indica al script que compare tus respuestas con los datos:

```bash
python3 check_incident.py facts incident/ my_facts.txt
```

Claves: `impact_start`, `alert_fired`, `acknowledged`, `minutes_to_ack`, `escalated`, `trigger_version`, `worst_endpoint`, `recovered`, `failed_requests`, `failed_confirms`, `peak_error_minute`, `leaked_header_lines`. `python3 check_incident.py facts incident/` (sin archivo de respuestas) lista qué significa cada una. Las horas son `HH:MM` UTC. `recovered` es el primer minuto **después de que comenzó la reversión** (una reversión vuelve a desplegar la versión anterior) con p95 (la latencia que el 95 % de las solicitudes mejora) por debajo de 500 ms. Es una propiedad de los datos, y no es la hora en que alguien *dijo* que estaba mitigado.

## Parte 2: Ponerlo por escrito (40 min)

### 2a. El ticket del error (`ticket.md`)

Un ticket es un elemento de trabajo escrito en el rastreador del equipo. Usa esta estructura. Un buen ticket puede retomarlo alguien que no estuvo en el canal.

```markdown
**Title:** <what's broken, where, since when>, in under 80 characters
**Severity / priority:** <S1–S4 / P0–P3, and one line on why>   (severity = how bad; priority = how soon; see the module README)
**Summary:** 2–3 sentences: symptom, scope, current state (mitigated? still happening?)
**Impact:** who was affected, how many requests/users, for how long (with numbers)
**Timeline (UTC):** bullet list, from the first bad deploy to resolution
**Evidence:** the exact queries you ran and their results; trace IDs; dashboard panel
**Root cause (suspected or confirmed):** what, and how you know
**Next steps:** numbered, each with an owner role and a definition of done
**Links:** PR #1482 (pull request: the proposed code change), the alert, the dashboard, follow-up tickets
```

Abre también el **segundo problema** como un ticket aparte (`ticket-security.md`). Hazlo breve y factual, y no incluyas en él los valores filtrados.

### 2b. Actualizaciones de estado (`status_updates.md`)

Escribe las tres actualizaciones públicas de la página de estado (avisos públicos que leen los clientes) que jordan (comunicaciones) debió haber publicado:

1. **Investigando** (hacia las 14:22): qué ven los clientes, que lo estás atendiendo y cuándo llegará la siguiente actualización.
2. **Monitoreando** (hacia las 14:37): que se aplicó una corrección y qué deben hacer los clientes (si deben hacer algo).
3. **Resuelto** (hacia las 14:55): qué ocurrió en lenguaje sencillo, las horas de inicio y fin, y una disculpa si corresponde.

Reglas: sin nombres internos (pods, números de PR, personas), sin culpas, sin conjeturas expresadas como hechos, sin secretos, y con la hora de la siguiente actualización en cada publicación que no sea la final.

### 2c. Escanea antes de compartir

```bash
python3 check_incident.py scan ticket.md ticket-security.md status_updates.md
```

El escaneo busca texto con forma de secreto (tokens bearer, claves de API, correos electrónicos). Debe imprimir `0 finding(s): clean`. Luego ejecútalo sobre `incident/chat.md` y explica cada hallazgo.

## Parte 3: Ronda con IA (30 min)

Usa tu modelo local (7B o más significa 7 mil millones de parámetros o más; los modelos más grandes siguen mejor las instrucciones). **Primero censura (redact)**: nunca pegues el canal de un incidente real (un **token bearer** es una cadena secreta que se envía en una encabezado `Authorization` para probar la identidad; quien lo tenga puede actuar como ese usuario), registros reales ni nada que contenga tokens, correos o datos de clientes en una herramienta de IA que tu organización no haya aprobado. Para este laboratorio, haz una copia censurada de `chat.md`, reemplazando el token y el correo por `[REDACTED]`, y ejecuta `scan` sobre ella para demostrar que está limpia.

1. **Resume.** Dale al modelo el chat censurado y pídele: *"Summarize this incident in five bullets: cause, impact, timeline, mitigation, follow-ups."* Guarda la salida como `ai/summary.md`.
2. **Verifícalo** línea por línea contra tu `my_facts.txt`. Marca cada afirmación como *respaldada*, *sin respaldo* (no está en la evidencia) o *errónea*. Fallos comunes que debes buscar:
   - culpar al simulacro de la base de datos (riley lo dice en el canal; la evidencia dice lo contrario);
   - usar la hora en que alguien *dijo* «mitigado» (14:36) como hora de recuperación (los datos dicen 14:33);
   - inventar una cifra de «checkouts fallidos» (el chat nunca da una; la calculaste tú);
   - omitir el seguimiento de seguridad, o fusionarlo con el problema de latencia.
3. **Redacta un ticket.** Pide al modelo que convierta el chat en un ticket de error usando la plantilla de arriba. Compáralo con el tuyo. ¿Qué acertó? ¿Qué induciría a error a un ingeniero que lo lea la semana próxima?
4. **Pide honestidad en el prompt.** Repite el paso 1 con: *"Only state facts that appear in the text. Mark anything uncertain as (unconfirmed). Do not estimate numbers."* ¿Ayudó?

## Entregables

- `my_facts.txt` y la salida del verificador (12/12)
- `queries.md`: cada consulta de registros o métricas que ejecutaste, con su resultado
- `ticket.md`, `ticket-security.md`, `status_updates.md` y la salida del escaneo que muestre que están limpios
- `ai/`: el chat censurado, el resumen y el ticket del modelo, tu verificación afirmación por afirmación y la comparación con tus propias versiones
- Tres frases: según este incidente, ¿qué cambiarías en la **alerta**, el **runbook** o la **configuración de guardias**? (Pista: 6 minutos para confirmar.)

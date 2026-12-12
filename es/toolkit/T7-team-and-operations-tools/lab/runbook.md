# Runbooks: checkout-api

Responsable: equipo de checkout · Última revisión: 2026-10-02 · Sintético, para el laboratorio T7.

Un **runbook** es una guía paso a paso para responder a una alerta específica. Términos: *p99* = la latencia que el 99 % de las solicitudes mejora; *p50* = la mediana; *p95* = la latencia que el 95 % de las solicitudes mejora; *pod* = una copia en ejecución del servicio; *canal del incidente* = una sala de chat dedicada a una caída.

## Latencia alta en checkout

**Alerta:** `CheckoutLatencyHigh`: latencia p99 de checkout-api > 1500 ms durante 5 minutos consecutivos. Severidad: aviso (page; llama por teléfono a la persona de guardia).

**Qué significa para los clientes:** el checkout está lento o fallando. La gente ve un indicador de carga después de «Pagar», y algunos reciben «Something went wrong». Cada minuto cuesta ventas.

### 1. Confirma y anuncia (primeros 5 minutos)

1. Confirma el aviso (acknowledge), para que deje de escalar.
2. Abre un canal de incidente llamado `#inc-<descripción-breve>`. Publica la alerta y el enlace al panel.
3. Di quién es el **comandante del incidente (IC)**. Hasta que alguien lo releve, eres tú.
4. Si hay clientes afectados, pide a alguien que asuma **comunicaciones** y publique una primera actualización de estado en un máximo de 15 minutos, aunque solo diga «Investigando».

### 2. Revisa el panel

Abre el panel de checkout-api. Responde a esto y publica las respuestas en el canal:

- ¿Cuándo cruzó p99 el umbral? ¿También subió p50 (todos van lentos), o solo p99 (unas pocas solicitudes son muy lentas)?
- ¿Subió la tasa de errores? ¿Qué códigos de estado? (Códigos de estado HTTP: 504 = tiempos de espera agotados esperando a otra cosa; 500 = nuestro código se cayó.)
- ¿Hay un **marcador de despliegue** cerca del inicio? ¿Un cambio de configuración? ¿Un pico de tráfico?

### 3. Acota con registros y trazas

`jq` filtra JSON; `select(...)` conserva las líneas que coinciden; `sort | uniq -c | sort -rn` cuenta líneas idénticas, de mayor a menor (ver T5). `.ts` es la marca de tiempo.

```bash
# which endpoints are failing, since the alert window started?
jq -r 'select(.status >= 500 and .ts >= "<START>") | .path' app.log.jsonl | sort | uniq -c | sort -rn
# which version and pod are they on?
jq -r 'select(.status >= 500 and .ts >= "<START>") | "\(.version) \(.pod)"' app.log.jsonl | sort | uniq -c
```

Abre una traza de una solicitud lenta. Busca el span más ancho y muchos spans repetidos (un bucle que hace E/S).

### 4. Mitiga primero, luego busca la causa raíz

| Si ves | Haz esto |
|---|---|
| Empezó dentro de los 30 min posteriores a un despliegue, y los errores están en la versión nueva | **Revierte** (vuelve a desplegar la versión anterior). No depures hacia adelante durante un incidente. |
| Conexiones a la BD (base de datos) en el máximo del pool (la aplicación mantiene un conjunto fijo de conexiones abiertas a la base de datos y todas están en uso), CPU de la BD normal | La aplicación retiene las conexiones demasiado tiempo (consultas lentas, o demasiadas por solicitud). Revierte o reduce el tráfico. |
| CPU de la BD alta o esperas de bloqueo altas | Avisa a la guardia de la BD. |
| Una dependencia (payments-api) está lenta | Consulta su página de estado y alerta a su guardia. Considera fallar rápido. |

Para revertir checkout-api (`--to previous` elige la última versión; `status` muestra qué ejecuta cada pod):

```bash
deployctl rollback checkout-api --to previous     # un pod a la vez, ~1 min por pod
deployctl status checkout-api                      # espera hasta que todos los pods muestren la versión anterior
```

Tras la mitigación, observa el panel durante 10–15 minutos antes de declarar resuelto el incidente.

### 5. Cierre

- Actualización de estado final: qué ocurrió, cuándo empezó y terminó, y qué deben hacer los clientes (normalmente nada).
- Abre tickets de seguimiento: corrección de la causa raíz, huecos en pruebas o alertas, y cualquier otra cosa que encontraste en el camino.
- Elige a la persona responsable del análisis posincidente (revisión escrita sin culpas del incidente) y una fecha.

### Pistas falsas conocidas

- **Avisos de mantenimiento de la BD.** Los simulacros de réplica (failovers de práctica de la copia de respaldo de la base de datos) no afectan a la primaria (la copia en vivo). Comprueba la CPU y las esperas de bloqueo de la primaria antes de culpar a la base de datos.
- **`unhandled ValueError: invalid seat id`.** Aproximadamente un error 500 cada pocos minutos es ruido de fondo normal causado por entradas incorrectas de los clientes. Compáralo con la hora anterior al incidente.

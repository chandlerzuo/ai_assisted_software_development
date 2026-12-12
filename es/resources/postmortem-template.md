# Plantilla de análisis posincidente (postmortem)

Un análisis posincidente (postmortem) es un relato escrito de un incidente (una interrupción o degradación no planificada de un servicio), redactado para que la organización aprenda de él. Es **sin culpas**: pregunta cómo el sistema y el proceso permitieron el fallo, no a quién culpar. Las personas cometen errores; los sistemas deben hacer que los errores sean difíciles de cometer y fáciles de remediar. Consulta los [módulos 19](../modules/19-reliability-and-observability/) y [27](../modules/27-professional-practice/).

**Redacción sin culpas:**
- ✅ «El script de despliegue no validó la configuración antes de la publicación».
- ❌ «Alex subió una mala configuración».
- ✅ «El umbral de la alerta estaba fijado por encima del nivel en que los usuarios se veían afectados».
- ❌ «La guardia no detectó el problema».

---

# Análisis posincidente: [título breve]

- **Fecha y duración del incidente:**
- **Autores:**
- **Estado:** Borrador / Revisado / Acciones completadas
- **Gravedad:** qué tan serio fue el incidente, p. ej., SEV2: pérdida parcial de una función principal (SEV es la abreviatura de «nivel de severidad»; los números más bajos son peores)

## 1. Resumen

De tres a cinco frases: qué ocurrió, el impacto, cómo se resolvió y la lección principal.

## 2. Impacto

- **Impacto en los usuarios:** qué experimentaron los usuarios, cuántos y durante cuánto tiempo.
- **Impacto en los SLO:** qué SLO (objetivos de fiabilidad) se vieron afectados y cuánto presupuesto de errores (la cantidad de fallos que permite el SLO) se consumió.
- **Impacto en los datos:** cualquier dato perdido, corrompido o expuesto.

## 3. Cronología

Todas las horas en UTC. Incluye la detección, las decisiones clave y las pistas que resultaron ser callejones sin salida.

| Hora (UTC) | Evento |
|---|---|
| 14:02 | Cambio de configuración (un cambio de ajustes) desplegado en todos los workers (programas en segundo plano que procesan trabajos) |
| 14:09 | Alerta: tasa de consumo (burn rate, la rapidez con que se agota el presupuesto de errores) del SLO de finalización de trabajos > 10× |
| 14:11 | La guardia (on-call, la persona responsable de responder en ese momento) acusa recibo; empieza a investigar la profundidad de la cola (cuántos trabajos están esperando) |
| … | … |
| 14:41 | Reversión (rollback, volver a la versión anterior) completada; la tasa de errores vuelve a la línea base (su nivel normal) |

**Tiempo de detección:** · **Tiempo de mitigación:** · **Tiempo de resolución:**

## 4. Causa raíz y factores contribuyentes

- **Desencadenante:** el evento inmediato.
- **Causa(s) raíz:** por qué el desencadenante provocó una interrupción. Usa los «cinco porqués» (preguntar «¿por qué?» repetidamente) o un diagrama causal (un dibujo de qué condujo a qué), y detente en causas sobre las que puedas actuar.
- **Factores contribuyentes:** cosas que empeoraron la situación o retrasaron la solución (alertas ausentes, paneles confusos, falta de runbook, es decir, instrucciones paso a paso para responder, o código generado por IA que no se revisó para este caso).

## 5. Detección

¿Cómo se detectó? ¿Saltaron las alertas como estaba previsto? ¿Cómo se habría podido detectar antes?

## 6. Respuesta y recuperación

¿Qué se hizo para mitigar y qué tan bien funcionó? ¿Estaba disponible la reversión y fue rápida?

## 7. Qué salió bien

## 8. Qué salió mal

## 9. Dónde tuvimos suerte

Cosas que limitaron el daño por casualidad y no por diseño. Son riesgos ocultos.

## 10. Acciones a realizar

Cada acción debe ser concreta, tener una persona responsable y una fecha límite. Prefiere acciones que eviten una *clase* de incidente a las que solo parchean este caso.

| # | Acción | Tipo (prevenir / detectar / mitigar / proceso) | Responsable | Fecha límite | Estado |
|---|---|---|---|---|---|
| 1 | Validar el esquema de configuración de los workers (su estructura esperada) en CI (pruebas automáticas) antes de desplegar | Prevenir | | | |
| 2 | Añadir una alerta de antigüedad de la cola a los 2 min | Detectar | | | |

## 11. Evidencia de apoyo

Enlaces o extractos: paneles (gráficas en vivo), consultas de logs (búsquedas en los logs, el registro escrito de un programa), trazas (el recorrido de una solicitud por los servicios), commits relevantes (cambios guardados en git) y PR (pull requests, cambios propuestos).

# Plantilla de informe de laboratorio

Úsala en cada laboratorio semanal. En los proyectos, usa la sección **Registro de IA** como formato para `AI_LOG.md`, con una entrada por cada tarea significativa.

Los informes de laboratorio se califican por la calidad de tu **verificación y criterio**, no por si la IA acertó. Un informe que documenta una salida incorrecta y cómo la detectaste vale más que uno que dice «funcionó».

---

## Encabezado

- **Módulo / laboratorio:** p. ej., 05 Fundamentos de las pruebas, laboratorio 2
- **Nombre:**
- **Fecha:**
- **Modelo(s) y herramientas:** p. ej., un modelo de programación de 7B (7 mil millones de números entrenados, un modelo de IA pequeño) con cuantización de 4 bits (almacenado con menor precisión para ahorrar memoria) mediante Ollama (un programa que ejecuta modelos en local); Aider (una herramienta de programación con IA)
- **Hardware:** p. ej., laptop de 16 GB, sin GPU (procesador gráfico, que acelera los modelos de IA)

## 1. Objetivo

Una o dos frases con tus propias palabras: ¿qué intentabas aprender o producir?

## 2. Predicción (antes de usar la IA)

¿Qué esperabas que ocurriera, o cómo sería una respuesta correcta? Escríbelo **antes** de escribir el prompt. Tus predicciones se califican por su honestidad, no por su acierto.

## 3. Registro de IA

Una entrada por cada interacción significativa. Bastan resúmenes; no se requieren transcripciones completas.

| # | Prompt (resumen o extracto clave) | Qué produjo la IA | Cómo lo verifiqué | Veredicto |
|---|---|---|---|---|
| 1 | «Escribe pruebas para `parse_date` que cubran casos límite». | 6 pruebas, todas pasan | Ejecuté mutmut (una herramienta que introduce pequeños errores, llamados mutantes, para comprobar las pruebas): sobrevivieron 4 de 11 mutantes (las pruebas no los detectaron); las pruebas nunca comprobaban el 29 de febrero ni los meses inválidos | **Parcialmente incorrecto**: pruebas demasiado débiles |
| 2 | … | … | … | Correcto / Parcialmente incorrecto / Incorrecto / Sin verificar |

Veredictos: **Correcto** (verificado), **Parcialmente incorrecto**, **Incorrecto** o **Sin verificar** (explica por qué no pudiste verificarlo).

## 4. Defectos encontrados

Por cada problema que encontraste en la salida de la IA:

- **Qué estaba mal:**
- **Cómo lo encontraste:** ¿prueba, lectura, medición, ejecución, documentación de referencia?
- **Gravedad:** ¿habría causado un error, un problema de seguridad, un problema de rendimiento o un problema de mantenimiento?
- **Corrección:** qué cambiaste, o cómo volviste a escribir el prompt.
- **Modo de fallo** (el tipo general de error): ¿con qué entrada del [catálogo de modos de fallo de la IA](ai-failure-modes.md) coincide?

## 5. Resultados

Los productos que exige el laboratorio: tablas, gráficas, resultados de pruebas, respuestas a las preguntas del laboratorio. Incluye los comandos que ejecutaste (lo que escribiste en la terminal, la ventana de texto para comandos) para que otra persona pueda reproducirlos.

## 6. Reflexión

De tres a cinco frases:

- ¿En qué se diferenció tu predicción de lo que ocurrió, y por qué?
- ¿Qué comprobarías primero la próxima vez?
- ¿Qué aprendiste sobre el tema (no solo sobre la IA)?

---

### Lista de verificación antes de entregar

- [ ] Predicción escrita antes de usar prompts
- [ ] Cada salida de la IA tiene un método de verificación y un veredicto
- [ ] Sin secretos, tokens ni datos personales en el informe
- [ ] Comandos y versiones registrados para que los resultados sean reproducibles

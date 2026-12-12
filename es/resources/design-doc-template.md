# Plantilla de documento de diseño

Un documento de diseño es la forma en que los ingenieros acuerdan qué construir antes de construirlo. Los términos que aún no hayas visto se enseñan en el módulo indicado en la referencia de cada sección y se definen en el [glosario](glossary.md). Cada vez más, es también la entrada principal que das a los sistemas de IA: un buen documento de diseño hace que la delegación sea precisa. Consulta el [módulo 25](../modules/25-design-documents-and-estimation/).

Busca la claridad antes que la extensión. Los documentos de P2 suelen tener de 4 a 8 páginas; los de P3, de 8 a 15. Elimina las secciones que realmente no apliquen y explica por qué.

---

# [Nombre del sistema]: diseño

- **Autores:**
- **Revisores:**
- **Estado:** Borrador / En revisión / Aprobado / Reemplazado
- **Última actualización:**

## 1. Contexto y problema

¿Qué problema resolvemos, para quién y por qué ahora? ¿Qué existe hoy? Dos o tres párrafos, escritos para un lector que no conoce el proyecto.

## 2. Objetivos y no objetivos

- **Objetivos:** lo que este diseño debe lograr.
- **No objetivos:** cosas que quedan fuera de alcance deliberadamente. Evitan que el alcance crezca sin control, tanto por parte de las personas como de los agentes.

## 3. Requisitos

### Requisitos funcionales

Lo que hace el sistema. Numerados (FR1, FR2, …). Cada uno debe poder probarse.

### Requisitos no funcionales

Qué tan bien debe hacerlo el sistema. Numerados (NFR1, …), cada uno con una cifra: percentiles de latencia (p. ej., el 95 % de las solicitudes se responde en menos de 200 ms), rendimiento (throughput, operaciones por segundo), disponibilidad (la fracción de tiempo que funciona), durabilidad (no se pierden datos), retención de datos (cuánto tiempo se conservan), restricciones de seguridad y privacidad, costo.

## 4. Estimaciones

Cálculos aproximados para la escala objetivo. **Muestra la aritmética y las unidades.**

| Magnitud | Supuesto | Cálculo | Resultado |
|---|---|---|---|
| Usuarios activos diarios | | | |
| Solicitudes/s en el pico (lectura, escritura) (el momento de mayor actividad) | | | |
| Almacenamiento por año | | | |
| Ancho de banda (datos transferidos por segundo) | | | |
| Tamaño de la caché (memoria para copias guardadas de los datos más consultados) | | | |
| Instancias / workers necesarios (copias de un programa en ejecución a la vez) | | | |

## 5. Diseño propuesto

### 5.1 Visión general de la arquitectura

Un diagrama (Mermaid, un lenguaje de diagramas basado en texto, o arte ASCII) de los componentes y cómo se comunican. Una frase sobre la responsabilidad de cada componente.

### 5.2 Flujos clave

Para las dos o tres operaciones más importantes: un diagrama de secuencia (un dibujo de los mensajes entre componentes en orden temporal) o pasos numerados, incluyendo qué ocurre si falla cada paso.

### 5.3 Modelo de datos

Tablas o colecciones, claves (columnas que identifican filas), índices (atajos de búsqueda), restricciones (reglas que la base de datos hace cumplir) y relaciones. Para cada dato importante: fuente de verdad (la única copia autorizada), garantía de consistencia (qué se promete a quienes leen sobre ver el valor más reciente), retención.

### 5.4 API

Endpoints o interfaces (las operaciones que los clientes pueden invocar), formas de las solicitudes y respuestas, formato de errores, idempotencia (repetir una solicitud es seguro), paginación (devolver los resultados por páginas), versionado. Enlaza un archivo OpenAPI (una descripción estándar de una API, legible por máquinas) si lo tienes.

### 5.5 Invariantes

Invariantes: propiedades que siempre deben cumplirse (p. ej., «un asiento nunca se reserva dos veces») y el mecanismo que hace cumplir cada una.

## 6. Alternativas consideradas

Al menos dos. Para cada una: una descripción, sus ventajas y por qué se descartó. «No se nos ocurrió nada más» no es aceptable.

## 7. Fiabilidad

- **SLO** (objetivos de nivel de servicio): el SLI (la magnitud que mides), el objetivo y la ventana de tiempo de cada uno.
- **Análisis de modos de fallo** (qué ocurre cuando se rompe cada componente):

| Componente | Fallo | Efecto en los usuarios | Detección | Mitigación |
|---|---|---|---|---|
| Base de datos | Lenta (p99 > 1 s) | | | |
| Cola | No disponible | | | |
| Worker | Se cae a mitad de un trabajo | | | |

- **Timeouts, reintentos y contrapresión (backpressure)** (esperas máximas, intentos repetidos y frenado de los emisores cuando los receptores están sobrecargados): valores y justificación.
- **Capacidad y escalado:** qué escala horizontalmente (añadiendo más copias), qué no, y dónde estará el cuello de botella (la parte más lenta, que limita al resto).

## 8. Seguridad y privacidad

- Diagrama de flujo de datos (cómo se mueven los datos entre las partes) con fronteras de confianza (líneas donde los datos pasan entre partes más y menos confiables).
- Amenazas según STRIDE (STRIDE es una lista de verificación de seis tipos de amenazas de seguridad), cada una con una mitigación y la prueba que la verifica.
- Modelo de autenticación y autorización (cómo verificas quién es alguien y qué puede hacer).
- Gestión de secretos (dónde se guardan de forma segura las contraseñas y las claves); qué datos personales se almacenan y por qué.

## 9. Observabilidad

Registros (logs, el registro de eventos), métricas (mediciones a lo largo del tiempo), trazas (el recorrido de una solicitud por los servicios), paneles (páginas con gráficas en vivo) y alertas (notificaciones automáticas). Para cada alerta: qué condición la activa, quién responde y qué hace.

## 10. Plan de pruebas

Unitarias (una pieza pequeña), de integración (varias piezas juntas), de contrato (interfaces acordadas entre servicios), de carga (mucho tráfico), de inyección de fallos (romper cosas deliberadamente). Qué debe detectar cada nivel. Criterios de aceptación para el lanzamiento.

## 11. Despliegue y reversión

Cómo se despliega; plan de migración (expandir y contraer: añadir lo nuevo, migrar y luego eliminar lo antiguo, si cambia la estructura de la base de datos); feature flags (interruptores que activan o desactivan un comportamiento sin una nueva versión); cómo revertir; qué provocaría una reversión.

## 12. Plan de uso de la IA

Qué partes se delegarán a herramientas de IA, cuáles no (y por qué), y cómo se verificará la salida de la IA.

## 13. Preguntas abiertas y riesgos

Qué sigue sin decidirse y qué podría invalidar este diseño.

## 14. Plan de trabajo

Hitos, responsables y dependencias.

## Revisiones

| Fecha | Cambio | Motivo |
|---|---|---|

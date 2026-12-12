# Módulo 27: Práctica profesional

> **Diapositivas:** [presentación de la clase](../../slides/27-professional-practice/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** la asignatura de aspectos profesionales y ética, las clases sobre «proceso de software» de un curso de ingeniería de software y el conocimiento profesional que el estudiantado suele adquirir en las prácticas en empresas.
> **Duración:** ~1 semana (2 clases; la sesión de laboratorio se dedica a las demostraciones del proyecto final y a los análisis posincidente)
> **Prerrequisitos:** todos los módulos anteriores; P3 casi terminado

## Por qué importa

La habilidad técnica te consigue el empleo. Lo que hace que te confíen problemas más grandes es cómo trabajas: si tus estimaciones se cumplen, si la gente sabe en qué andas, si terminas las cosas, si planteas los problemas a tiempo y si asumes la responsabilidad cuando algo que entregaste falla. En un mundo asistido por IA esto importa todavía más, porque cuando cualquiera puede producir código rápidamente, lo que distingue a los ingenieros es el **criterio, la responsabilidad sobre el trabajo y la comunicación**.

Este módulo describe lo que se espera de un ingeniero de software profesional de nivel inicial (el nivel SDE de recién graduados de Amazon, Meta E3 o Google L3, como equivalentes aproximados; SDE significa ingeniero de desarrollo de software, y el número es el nivel de antigüedad en la empresa), cómo funcionan realmente los equipos, cómo operan las guardias y los incidentes, las cuestiones éticas y legales que plantea el código generado por IA y cómo pasar del nivel inicial a ser un ingeniero independiente.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado puede:

- **Describir** las expectativas para un ingeniero de nivel inicial en alcance, independencia e impacto, y cómo se evalúa el crecimiento hacia el siguiente nivel.
- **Desglosar y estimar** una tarea, comunicar la incertidumbre y replanificar cuando las estimaciones se retrasan.
- **Comunicarse** con eficacia en actualizaciones de estado, descripciones de solicitudes de extracción, comentarios de revisión de código y escalamientos.
- **Participar** en la guardia: responder a una alerta, mitigar antes de buscar la causa raíz, comunicarse durante un incidente y redactar un análisis posincidente sin culpas.
- **Analizar** las implicaciones éticas, de privacidad y de accesibilidad de una funcionalidad.
- **Explicar** los problemas de licencias, propiedad intelectual y confidencialidad del código generado por IA y del uso de herramientas de IA en el trabajo.
- **Operar** un flujo de trabajo personal asistido por IA que sea responsable y auditable.
- **Planificar** su propio aprendizaje continuo y desarrollo profesional.

## Conceptos clave

**Términos clave usados en este módulo:**

- **Ticket / backlog:** un ticket es un elemento de trabajo escrito (un error, una funcionalidad, una tarea). El backlog es la lista priorizada de tickets que aún no se han hecho.
- **Solicitud de extracción (pull request, PR):** un cambio de código propuesto que se envía para que el equipo lo revise antes de fusionarlo con el código principal.
- **CI:** integración continua, un servidor que compila y prueba automáticamente cada cambio.
- **Despliegue / staging / producción:** desplegar es liberar código para que se ejecute de verdad. El staging es una copia segura del sistema que se usa para ensayar. La producción es el sistema en vivo del que dependen los usuarios reales.
- **Runbook:** una guía paso a paso para atender un problema conocido.
- **Rollback / feature flag:** un rollback deshace la última versión publicada. Un feature flag es un interruptor que activa o desactiva una funcionalidad sin publicar una versión nueva.
- **Alerta (page) / guardia (on-call):** una alerta (page) es un aviso urgente enviado al teléfono de una persona. Estar de guardia significa ser el ingeniero que debe responder a las alertas durante el turno que se le asignó.

### 1. Lo que se espera de un ingeniero de nivel inicial

Las guías de niveles difieren según la empresa, pero convergen en expectativas similares para un ingeniero recién graduado:

| Dimensión | Nivel inicial (recién graduado) | Siguiente nivel (ingeniero independiente) |
|---|---|---|
| **Alcance** | Tareas bien definidas y funcionalidades pequeñas dentro de un componente | Funcionalidades completas o servicios pequeños, incluso ambiguos |
| **Independencia** | Completa tareas con orientación sobre el enfoque; pide ayuda con eficacia | Determina el enfoque por sí mismo; solo necesita orientación ante una gran ambigüedad |
| **Diseño** | Implementa diseños; contribuye a las discusiones de diseño; escribe documentos de diseño pequeños | Escribe documentos de diseño de funcionalidades; revisa los diseños de otros |
| **Calidad** | Escribe cambios probados, revisados y mantenibles; sigue las prácticas del equipo | Eleva el listón de calidad del equipo; mejora las prácticas |
| **Operaciones** | Se une a la guardia; resuelve problemas comunes con runbooks; escala cuando corresponde | Atiende la mayoría de los incidentes; mejora los runbooks y las alarmas |
| **Colaboración** | Comunica el estado con claridad; da y recibe bien la revisión de código | Mentoriza a practicantes y nuevas incorporaciones; se coordina con equipos vecinos |

**Lo que hace que asciendan los ingenieros recién graduados:** entrega fiable (hacer lo que dijiste, cuando lo dijiste), alcance creciente con el tiempo, ser alguien con quien otros pueden contar en las operaciones y un buen criterio visible. **Lo que los frena:** quedarse en silencio cuando están atascados, no probar, necesitar la misma retroalimentación una y otra vez y esperar a que les digan qué hacer a continuación.

**En un equipo asistido por IA en concreto:** te juzgarán por los *resultados* del código que entregas, no por quién o qué lo escribió. Los ingenieros que entregan grandes volúmenes de código de IA sin revisar y que falla se ganan pronto una reputación. Lo mismo les ocurre a los que usan la IA para entregar más trabajo *verificado*.

### 2. Cómo fluye el trabajo en un equipo

Un ciclo típico:

1. **Planificación.** El trabajo se registra como tickets o tareas en un backlog. Los equipos planifican en sprints (periodos fijos de trabajo, a menudo de 2 semanas) o con un flujo kanban continuo (un tablero de columnas como Por hacer, En curso, Hecho, donde el trabajo se toma conforme se libera capacidad).
2. **Desglose de tareas.** Los elementos grandes se dividen en tareas de aproximadamente 1–3 días, cada una con criterios de aceptación claros (las condiciones verificables que hacen que la tarea cuente como terminada; Módulo 02).
3. **Diseño**, si el trabajo lo justifica (Módulo 25).
4. **Implementación** con ayuda de IA, en solicitudes de extracción pequeñas (Módulo 17: apunta a cambios de menos de unas 400 líneas que un revisor pueda realmente revisar).
5. **Revisión, CI, fusión, despliegue** (Módulos 17, 20).
6. **Verificar en producción:** revisa los paneles, observa las métricas y confirma que la funcionalidad funciona.
7. **Standups y actualizaciones de estado:** un standup es una breve sincronización diaria sobre el avance y los bloqueos.
8. **Retrospectivas:** el equipo reflexiona sobre qué cambiar.

**Asumir la responsabilidad sobre el trabajo (ownership)** significa preocuparse por el resultado, no solo por la tarea: la funcionalidad funciona para los usuarios, está monitoreada, está documentada y, si falla a las 2 a.m., sabrás cómo arreglarla. «Mi PR se fusionó» no es estar terminado. «Los usuarios pueden hacer X, y podemos ver que pueden» sí lo es.

### 3. Estimación y planificación

Las estimaciones son herramientas de comunicación, no promesas. Son la forma en que un equipo decide qué hacer. Método práctico:

1. **Desglosa el trabajo** hasta que cada pieza sea algo que ya hayas hecho o sobre lo que puedas razonar (de medio día a 2 días).
2. **Estima cada pieza** y súmalas. Incluye las pruebas, los ciclos de revisión, el despliegue y la documentación. Es lo que más se olvida y a menudo supone entre el 30% y el 50% del trabajo.
3. **Identifica las incógnitas** y o bien **limita en el tiempo un spike** (un spike es un experimento corto para aprender algo; limitarlo en el tiempo significa fijar de antemano un tope de duración; por ejemplo, «1 día para prototipar la integración de pagos»), o bien da un rango.
4. **Da rangos con confianza:** «3–5 días; lo más probable, 4. El riesgo es la migración (cambiar la estructura de la base de datos o mover datos), de la que sabré más el miércoles».
5. **Vuelve a estimar a medida que aprendes y comunica los retrasos pronto.** Un aviso el día 2 de que una tarea de 5 días ahora es de 8 días es útil. Descubrirlo el día 5 no lo es.

Las herramientas de IA cambian las estimaciones de forma desigual. El código repetitivo y las funcionalidades muy trilladas van mucho más rápido. Los requisitos ambiguos, depurar problemas sutiles, integrarse con sistemas desconocidos y lograr que los cambios se revisen y se desplieguen no se aceleran ni de lejos tanto. Estima con honestidad el trabajo de *verificación*, porque es donde se va el tiempo ahora.

### 4. Comunicación

**Actualizaciones de estado.** Indica qué está hecho, qué sigue, los bloqueos y cualquier riesgo para las fechas:
> *API de reservas: idempotencia (seguro de repetir) terminada y desplegada en staging. Siguiente: prueba de carga (jueves). Riesgo: contención de bloqueos en Postgres (la base de datos) (solicitudes que se esperan unas a otras por las mismas filas) con más de 30 reservas/s en un mismo evento; investigando una alternativa basada en colas. Actualizaré el viernes.*

**Descripciones de solicitudes de extracción.** Cubre qué y por qué, cómo se probó, los riesgos, el despliegue y el rollback, y capturas de pantalla para los cambios de la interfaz de usuario (UI). En los cambios asistidos por IA, indica qué se generó y qué verificaste, cuando las normas de tu equipo lo pidan.

**Pedir ayuda bien.** Describe lo que intentas hacer, lo que probaste, lo que pasó y lo que crees que ocurre. Una regla práctica para ingenieros nuevos: prueba por tu cuenta entre 30 y 60 minutos (incluso con ayuda de la IA) y luego pregunta. No te quedes atascado un día entero. No preguntes antes de haber intentado algo.

**Escalar** no es fracasar. Si un plazo está en riesgo, un diseño tiene un defecto grave o has encontrado un problema de seguridad, díselo *ya* a quien necesita saberlo, con hechos y opciones.

**Discrepar.** Usa datos y detalles concretos, apunta a la idea y no a la persona, y comprométete con la decisión una vez tomada («disagree and commit», discrepar y comprometerse), salvo que se trate de una cuestión ética o de seguridad.

**Escribir para lectores ocupados.** Pon primero la conclusión, hazlo fácil de leer en diagonal y deja explícito lo que pides.

### 5. Guardia e incidentes

La mayoría de los equipos de producto tienen una rotación de guardia. Como ingeniero nuevo, normalmente primero acompañarás a alguien y luego te unirás a la rotación con un secundario con experiencia (un ingeniero de guardia de respaldo).

**Cuando recibes una alerta (page):**

1. **Confirma** la alerta para que los demás sepan que alguien se está ocupando.
2. **Evalúa el impacto:** ¿quiénes están afectados y cuánto? Esto fija la severidad (el nivel de gravedad del incidente, que decide a quién se convoca).
3. **Mitiga primero, busca la causa raíz después** (la causa raíz es la razón de fondo por la que falló). Revierte el último despliegue, apaga el feature flag, escala (añade capacidad), conmuta por error (pasa a una copia en espera). Restablecer el servicio importa más que entender por qué falló. La mitigación más común es revertir un cambio reciente, así que revisa siempre «¿qué cambió?».
4. **Comunica:** publica en el canal del incidente lo que sabes, lo que estás haciendo y cuándo darás la siguiente actualización. Pide ayuda pronto. Avisar a un secundario en un incidente de alta severidad es lo esperado, no algo vergonzoso.
5. **Usa runbooks** (Módulo 19). Si el runbook está equivocado, anótalo y corrígelo después.
6. **Entrega el relevo con claridad** si el incidente se prolonga más allá de tu turno.

**Análisis posincidente sin culpas.** Tras los incidentes importantes, redacta un documento que cubra la cronología, el impacto, la(s) causa(s) raíz, los factores contribuyentes, lo que salió bien, lo que salió mal y **acciones de seguimiento con responsables y fechas**. Sin culpas significa centrarse en el *sistema* que permitió el error, no en la persona que lo cometió. «El pipeline de despliegue no tenía una etapa canaria (una primera publicación a una pequeña parte de los usuarios)», y no «Alex desplegó código defectuoso». Cuando se culpa a las personas, estas ocultan sus errores, y los errores ocultos se repiten.

**IA en los incidentes.** Las herramientas de IA pueden ayudar a leer registros, resumir cronologías y sugerir hipótesis. Pero no dejes que un agente ejecute sin supervisión comandos de mitigación contra producción, y verifica cada hipótesis con datos.

### 6. Ética y responsabilidad

El software afecta a personas que nunca ven el código. Preguntas que conviene hacerse sobre cualquier funcionalidad:

- **¿A quién se podría perjudicar?** Piensa más allá del usuario principal: las personas cuyos datos se procesan, las personas excluidas por el diseño y las afectadas por decisiones automatizadas.
- **Privacidad:** recopila el mínimo de datos que necesites, consérvalos solo el tiempo necesario, restringe el acceso y conoce las leyes aplicables (por ejemplo, el RGPD en la UE y la CCPA en California, ambas leyes generales de privacidad, y normas sectoriales como HIPAA para datos de salud o FERPA para expedientes de estudiantes).
- **Equidad:** las decisiones automatizadas (en especial las que usan ML, aprendizaje automático, o LLM, modelos de lenguaje grandes) pueden codificar sesgos. Evalúa los resultados entre grupos cuando las decisiones importen (contratación, créditos, moderación, precios).
- **Accesibilidad:** el software debe funcionar para personas con discapacidad. Sigue las WCAG (Web Content Accessibility Guidelines, pautas de accesibilidad para el contenido web): HTML semántico (marcado de página que indica qué es cada parte, para que los lectores de pantalla puedan interpretarlo), navegación con teclado, texto alternativo (una descripción textual de una imagen) y contraste suficiente. A menudo es un requisito legal, y siempre es lo correcto.
- **La seguridad como obligación:** entregar vulnerabilidades conocidas pone en riesgo a los usuarios. Repórtalas y corrígelas; no las ocultes.
- **Patrones oscuros (dark patterns):** el diseño que engaña a los usuarios (cargos ocultos que aparecen al pagar, procesos de cancelación diseñados para ser imposibles) es una decisión a la que los ingenieros pueden oponerse.
- **Alzar la voz:** los códigos profesionales (el Código de Ética de la ACM, por ejemplo) esperan que los ingenieros expresen sus preocupaciones sobre sistemas dañinos. Conoce los canales de tu empresa para hacerlo.

### 7. Código generado por IA: licencias, propiedad intelectual y confidencialidad

Usar IA en el trabajo plantea cuestiones legales y de políticas que es tu responsabilidad entender. **Sigue siempre la política de tu empleador,** que prevalece sobre todo lo que sigue. Esto no es asesoría legal, solo los temas que necesitas saber reconocer.

- **Reproducción de datos de entrenamiento.** A veces los modelos reproducen literalmente código de sus datos de entrenamiento, incluido código bajo licencias como la GPL (una licencia que exige compartir el código derivado) que imponen obligaciones. Una licencia es el permiso legal, con condiciones, que te permite usar el código de otra persona. Fíjate en los bloques de código grandes y distintivos (sobre todo con comentarios o encabezados de derechos de autor ajenos). Algunas herramientas ofrecen filtros de detección de duplicados, y los escáneres de licencias en CI pueden ayudar.
- **Licencias de código abierto.** Conoce las familias: **permisivas** (MIT, BSD, Apache-2.0: conserva los avisos; Apache incluye además una concesión de patentes) y **copyleft** (GPL, AGPL: distribuir obras derivadas, o en el caso de la AGPL ofrecerlas a través de una red, puede exigir publicar tu código fuente bajo la misma licencia). Una concesión de patentes es una promesa de no demandarte por patentes que cubran el código. Añadir una dependencia implica aceptar su licencia. Revísala.
- **Derechos de autor de la salida de la IA.** La ley no está resuelta y varía según el país. En algunas jurisdicciones, el material generado puramente por IA puede no estar protegido por derechos de autor. Las empresas lo gestionan mediante políticas, así que sigue la tuya.
- **Confidencialidad.** Pegar código propietario, datos de clientes o secretos en un servicio externo de IA puede infringir las políticas de tu empleador, los contratos con clientes y la ley de privacidad. Usa solo herramientas y configuraciones aprobadas. Es una de las razones por las que las empresas ejecutan modelos internamente o contratan proveedores con condiciones de datos específicas, y por la que los modelos locales de este curso son valiosos.
- **Licencias de modelos y herramientas.** Los modelos de pesos abiertos (modelos cuyos números entrenados se publican para descargarlos) tienen sus propias licencias. Algunas restringen el uso comercial o el uso por encima de cierta escala. Compruébalo antes de construir un producto sobre uno.
- **Atribución y divulgación.** Sigue las normas de tu equipo sobre indicar la ayuda de la IA en los commits o las PR. Independientemente de la divulgación, **tú eres el autor responsable y respondes plenamente de lo que envías.**
- **Seguridad de los agentes en entornos laborales.** Los agentes que ejecutan comandos pueden borrar datos, hacer push a ramas compartidas (líneas de desarrollo paralelas en git) o tocar producción. Usa credenciales de mínimo privilegio (solo el acceso que la tarea necesita), sandboxes (entornos aislados donde los errores no pueden propagarse) y modos de aprobación (el agente pregunta antes de cada acción) (consulta la [preparación del entorno](../../setup/)), tal como se ha hecho en el curso desde el Módulo 00.

### 8. Tu flujo de trabajo asistido por IA, de forma profesional

Un flujo de trabajo personal sostenible que combina todo lo del curso:

1. **Entiende** la tarea. Aclara los requisitos y escribe criterios de aceptación.
2. **Planifica.** Escribe una nota de diseño breve o un desglose de tareas e identifica las partes riesgosas.
3. **Delega** en porciones pequeñas y verificables con buen contexto (Módulos 02, 03).
4. **Revisa** cada diff como si lo hubiera escrito un desconocido (Módulo 17).
5. **Verifica** con pruebas, mediciones y las listas de verificación de revisión (Módulos 05, 21).
6. **Integra** mediante CI, revisión y despliegue por etapas (Módulo 20).
7. **Observa** en producción (Módulo 19).
8. **Reflexiona:** ¿en qué se equivocó la IA? Actualiza tus prompts, tus listas de verificación y los archivos de guía del equipo (como un archivo de instrucciones para agentes en el repositorio, un archivo de texto que indica a los agentes de IA las convenciones del proyecto).

Mantén afilados tus propios fundamentos. Practica con regularidad sin IA: lee código sin ayuda, estima sin ayuda, depura razonando. El valor que aportas depende de un criterio que la IA no puede suministrar.

### 9. Desarrollar tu carrera

- **Los primeros 90 días en un empleo:** aprende el sistema (lee los documentos de diseño, los runbooks y los análisis posincidente recientes), entrega cambios pequeños pronto, averigua cómo se evalúa tu trabajo y construye relaciones con tus compañeros y con quienes comparten guardia contigo.
- **Busca un mentor**, ten reuniones 1:1 (reuniones privadas individuales) periódicas con tu gerente y pregunta directamente: «¿Qué haría falta para que yo operara en el siguiente nivel?».
- **Lleva un brag document** (un registro privado continuo): una lista actualizada de lo que entregaste, el impacto, los problemas que resolviste y la ayuda que diste. Hace concretas las conversaciones de ascenso y de desempeño, y es fácil olvidarse de mantenerlo.
- **Primero amplitud, luego profundidad:** este curso da amplitud. En tus primeros años, profundiza en al menos un área (un dominio, un sistema, una disciplina como la fiabilidad o la seguridad).
- **Sigue aprendiendo a medida que cambian las herramientas:** las herramientas de IA concretas que uses cambiarán muchas veces a lo largo de tu carrera. Los fundamentos de este curso (cómo se comportan los sistemas, cómo verificar, cómo diseñar pensando en los fallos) cambian despacio. Invierte en consecuencia.
- **Entrevistas:** espera rondas de programación (cada vez más con lectura, depuración y ampliación de código existente, a veces con IA permitida), diseño de sistemas al nivel de recién graduado (Módulo 25) y preguntas de comportamiento. Prepara las rondas de comportamiento con historias de tus proyectos en la forma situación–tarea–acción–resultado (contexto, tu cometido, lo que hiciste, el desenlace), en especial el análisis posincidente de P3.

## Lo que omitimos (y por qué)

- **Metodologías de proceso detalladas** (Scrum, un flujo de trabajo popular basado en sprints, y sus certificaciones; SAFe, un marco para organizaciones grandes; y similares). Los equipos adaptan el proceso a su caso, así que aprenderás la variante de tu equipo en el trabajo.
- **Las trayectorias de gestión y liderazgo.** Vienen más adelante en la carrera.
- **El detalle legal.** Reconoce los temas e involucra a los equipos legales y de políticas de tu empresa. No se espera que los ingenieros resuelvan por sí mismos el derecho de licencias.
- **Las rúbricas de niveles específicas de cada empresa.** Cambian y a menudo son internas. La tabla anterior recoge la forma común.

## Cómo se equivoca la IA en esto

| Modo de fallo | Ejemplo | Qué hacer |
|---|---|---|
| Estimaciones demasiado seguras | «Esta funcionalidad llevará 2 horas» para un trabajo que requiere migraciones, revisión y despliegue | Estima por tu cuenta; incluye la verificación y el despliegue. |
| Comunicación insulsa y genérica | Actualizaciones de estado escritas por IA que no dicen nada concreto («Avanzando bien en varios elementos») | Usa la IA para pulir tu redacción, pero aporta los detalles concretos: cifras, fechas, riesgos. |
| Código sin atribuir o reproducido | Grandes bloques literales, a veces con el encabezado de licencia de otra persona | Escanea las licencias; reescribe o reemplaza los bloques sospechosos; sigue la política. |
| Alucinaciones legales y de políticas | Afirmaciones seguras pero erróneas sobre licencias o normativas | Consulta las fuentes primarias; acude a los recursos legales y de políticas de tu empresa. |
| Sugerencias operativas inseguras | Sugerir `DROP TABLE` (eliminar una tabla de la base de datos) o force-push (sobrescribir el historial compartido de git) como soluciones durante un incidente | Nunca ejecutes comandos destructivos sugeridos por la IA sin entenderlos y sin obtener aprobación. |
| Borradores de análisis posincidente con culpas | «El ingeniero no probó como debía» | Reescríbelos en términos de factores del sistema y salvaguardas ausentes. |

## Laboratorios (LLM de código abierto)

### Laboratorio 27.1: Análisis posincidente y retrospectiva de P3

- **Objetivo:** practicar el análisis de incidentes sin culpas sobre un fallo real de tu proyecto final.
- **Preparación:** los resultados de inyección de fallos de tu P3, registros y métricas; un modelo local.
- **Pasos:**
  1. Elige el fallo más significativo que encontraste (o inyectaste) en P3.
  2. Construye tú mismo la cronología a partir de los registros (el historial escrito de eventos del programa), las métricas (mediciones numéricas a lo largo del tiempo) y el historial de git. Opcionalmente, pide al modelo local que resuma los registros; luego verifica cada línea de su resumen contra los registros originales y anota los errores.
  3. Escribe el análisis posincidente: resumen, impacto, cronología, causas raíz y factores contribuyentes (usa los «5 porqués», preguntando «¿por qué?» repetidamente para ir más allá de la causa superficial), lo que salió bien, lo que salió mal y acciones de seguimiento con responsables.
  4. Pide al modelo que critique tu análisis en busca de lenguaje culpabilizador y de acciones de seguimiento que falten. Evalúa sus sugerencias.
  5. Dirige una retrospectiva de equipo de 30 minutos: mantener / cambiar / probar.
- **Entregable:** el análisis posincidente (parte de la entrega final de P3) y las notas de la retrospectiva.

### Laboratorio 27.2: Calibración de estimaciones

- **Objetivo:** medir tu propia precisión al estimar.
- **Pasos:**
  1. Vuelve a las estimaciones que hiciste al inicio de P3 (el desglose de tareas de tu documento de diseño). Compáralas con el tiempo realmente invertido, según tu historial de commits y tu registro de IA.
  2. Calcula tu proporción entre el tiempo real y el estimado por tarea. ¿Qué tipos de tareas subestimaste? ¿Fue la programación asistida por IA, la depuración, la integración o la revisión?
  3. Escribe tres reglas que aplicarás en futuras estimaciones.
- **Entregable:** una tabla de calibración y tus reglas.

### Laboratorio 27.3: Auditoría de licencias y políticas

- **Objetivo:** revisar una base de código en busca de problemas de licencias y de confidencialidad.
- **Pasos:**
  1. Ejecuta un escáner de licencias sobre las dependencias de tu P3 (las bibliotecas externas que usa tu proyecto; por ejemplo `pip-licenses` para Python o `license-checker` para Node, herramientas que imprimen la licencia de cada biblioteca). Enumera cada familia de licencia.
  2. Elige tres funciones sustanciales generadas por IA en tu proyecto. Busca líneas distintivas en un buscador de código público para comprobar si hay reproducción literal.
  3. Revisa tus registros de IA: ¿alguna vez pegaste secretos, credenciales o datos personales en una herramienta? Revisa el historial de git en busca de secretos subidos con un escáner (por ejemplo `gitleaks`, una herramienta que busca en el historial de git contraseñas y claves guardadas por accidente).
  4. Escribe una «política de uso de IA» de una página para tu equipo hipotético que cubra herramientas aprobadas, manejo de datos, requisitos de revisión, atribución y permisos de los agentes.
- **Entregable:** los resultados de la auditoría y la política.

## Lista de verificación para revisión

Antes de declarar «terminado» cualquier trabajo:

- [ ] ¿Se cumplen los criterios de aceptación y lo verifiqué yo mismo?
- [ ] ¿Está probado, revisado, desplegado y observado en producción?
- [ ] ¿Están actualizados los documentos, los runbooks y los paneles?
- [ ] ¿Saben de ello las personas que necesitan saberlo?
- [ ] ¿He revisado las licencias de las nuevas dependencias y de cualquier bloque sospechoso generado por IA?
- [ ] ¿Entró algún dato confidencial en una herramienta que no estaba aprobada para ello?
- [ ] ¿He considerado la privacidad, la accesibilidad y los posibles daños?
- [ ] Si esto falla esta noche, ¿podría la persona de guardia manejarlo?

## Ejercicios

1. Reescribe esta actualización de estado para que sea útil: «Sigo con lo de las reservas. Me topé con algunos problemas pero voy avanzando. Debería quedar pronto».
2. Estimaste 4 días para una tarea. El día 2 descubres que la migración de la base de datos es mucho más difícil de lo esperado y que probablemente llevará otros 4 días por sí sola. Escribe el mensaje que envías y a quién.
3. Reescribe esta frase de un análisis posincidente sin culpas y propón dos acciones de seguimiento: «Priya ejecutó el script de migración contra producción en lugar de staging, lo que eliminó la tabla de reservas».
4. Te llega una alerta a las 2 a.m.: la tasa de errores (proporción de solicitudes que fallan) en el pago es del 40%. Se desplegó una versión a la 1:45 a.m. Enumera tus primeras cinco acciones, en orden.
5. Un asistente de IA generó una función de 200 líneas que incluye el comentario `// Copyright (c) 2019 SomeCompany. Licensed under GPL-3.0`. ¿Qué haces?
6. Un gerente de producto te pide añadir un «temporizador de cuenta regresiva» que se reinicia cada vez que un usuario visita la página, para crear urgencia en la compra de boletos. ¿Qué preocupaciones planteas y cómo?
7. Desglosa «añadir una lista de espera al servicio de venta de boletos» en tareas con estimaciones e identifica la más riesgosa. ¿Qué spike ejecutarías primero?
8. ★ Escribe una autoevaluación de una página de tu trabajo en este curso frente a la tabla de expectativas de nivel inicial. Para cada dimensión, aporta evidencias de tus proyectos e identifica las dos dimensiones que más necesitas desarrollar.

## Ideas clave

- En el nivel inicial se confía en ti para entregar con fiabilidad trabajo bien definido, comunicarte con claridad y tener buen criterio sobre cuándo pedir ayuda. Crecer significa asumir más ambigüedad y más alcance.
- Eres responsable del resultado, no solo del código. «Terminado» significa funcionando, verificado y observable en producción.
- Las estimaciones son comunicación. Usa rangos, incluye el tiempo de verificación y de despliegue, e informa pronto de los retrasos.
- En la guardia: confirma, evalúa, mitiga primero, comunica y escribe análisis posincidente sin culpas con acciones de seguimiento reales.
- La ética, la privacidad, la accesibilidad y la seguridad son parte del trabajo, no extras.
- Con las herramientas de IA, respondes de cada línea. Respeta las licencias, la confidencialidad y las políticas de tu empleador, y mantén a los agentes con la rienda corta.
- Las herramientas cambian rápido. El criterio, los fundamentos y los hábitos de verificación duran toda una carrera.

## Lecturas adicionales

- Tanya Reilly, *The Staff Engineer's Path* (O'Reilly, 2022). Útil mucho antes del nivel staff, para entender hacia dónde va una carrera.
- Gergely Orosz, *The Software Engineer's Guidebook* (2023). Las expectativas en cada nivel, escritas desde la experiencia en la industria.
- Betsy Beyer et al., *Site Reliability Engineering* (Google), capítulos 11–15 sobre guardia, respuesta a incidentes y cultura del análisis posincidente. Gratis en línea en [sre.google](https://sre.google/books/).
- [ACM Code of Ethics and Professional Conduct](https://www.acm.org/code-of-ethics).
- [Choose a License](https://choosealicense.com/) y la [lista de licencias SPDX](https://spdx.org/licenses/).
- W3C, [Web Content Accessibility Guidelines (WCAG) overview](https://www.w3.org/WAI/standards-guidelines/wcag/).

# Proyectos del curso

Hay tres proyectos. Cada uno se realiza después de los módulos en los que se apoya; los términos que aún no conozcas se explican en la página del proyecto o en el [glosario](../resources/glossary.md).

Hay tres proyectos. Cada uno es más grande y más cercano a producción que el anterior. En los tres, **los sistemas de IA escriben la mayor parte del código, y tú eres responsable de la especificación, las pruebas, la revisión y el resultado.**

| Proyecto | Modalidad | Cuándo | Módulos clave | Peso |
|---|---|---|---|---|
| [P1 CLI de motor de búsqueda local](p1-local-search-cli/) | Individual | Semestre 1, semanas 7–9 | 02, 04, 05, 06, 07, 08 | 10 % |
| [P2 Servicio de venta de entradas para eventos](p2-ticketing-service/) | Individual o en parejas | Semestre 1, sem. 13 – Semestre 2, sem. 4 | 10, 11, 12, 13–16, 18 | 15 % |
| [P3 Proyecto final: un sistema de nivel de producción](p3-capstone/) | Equipos de 3–4 | Semestre 2, semanas 9–14 | 17–27 | 15 % |

## Reglas que se aplican a todos los proyectos

1. **Primero la especificación.** Antes de pedirle a una IA que escriba cualquier código de implementación, haz un commit (guárdalo en el historial de git de tu proyecto) de una especificación (`SPEC.md`, o un documento de diseño en P2 y P3) con criterios de aceptación (condiciones concretas y verificables de que algo está «terminado»). La IA puede ayudarte a redactarla y criticarla. Tú eres responsable de cada requisito que contenga.
2. **Las pruebas son tuyas.** Tú escribes los criterios de aceptación y el plan de pruebas (la lista de lo que se va a comprobar), y decides qué casos de prueba deben existir. La IA puede escribir el código de las pruebas, pero tú revisas cada aserción (cada enunciado de una prueba que indica lo que debe ser cierto). Una prueba que no sabes explicar cuenta como si no existiera.
3. **Revisa cada diff.** Ningún cambio generado por IA se integra sin tu revisión. (Un diff es la lista de líneas que un cambio añade y elimina.) Trabaja en ramas (líneas de trabajo separadas en git) e integra mediante solicitudes de extracción (pull requests: cambios propuestos que alguien revisa antes de combinarlos con la versión principal), en GitHub o en local con una nota de revisión en el commit de fusión. Usa la [lista de verificación de revisión de código](../resources/code-review-checklist.md).
4. **Lleva un registro de IA.** Anota los prompts clave, los resultados destacados, lo que verificaste y lo que estaba mal en `AI_LOG.md`, con el formato de la [plantilla de informe de laboratorio](../resources/lab-report-template.md). Basta con resúmenes; no se exigen transcripciones completas.
5. **Local y privado por defecto.** Usa modelos locales de pesos abiertos (modelos de IA que ejecutas en tu propia computadora; consulta [setup](../setup/)). Los servidores se enlazan a `127.0.0.1` (la dirección que significa «solo esta computadora», de modo que otras máquinas no pueden conectarse). Mantén los secretos (contraseñas y claves de acceso) fuera de git. No pongas datos personales reales en tus proyectos.
6. **Reproducible.** Quien califique, con una laptop limpia, debe poder seguir tu `README.md` y ejecutar todo (compilación, pruebas y demostración) usando únicamente los comandos documentados. Un `README.md` es el archivo de texto que se encuentra al inicio de un proyecto y explica cómo usarlo.

## Filosofía de calificación

Las rúbricas dan a la **verificación y el criterio** casi tanto peso como a las funcionalidades. Un proyecto que hace menos pero cuya corrección está demostrada, con una documentación honesta de sus límites, obtendrá una calificación más alta que un proyecto repleto de funcionalidades cuya corrección nadie comprobó.

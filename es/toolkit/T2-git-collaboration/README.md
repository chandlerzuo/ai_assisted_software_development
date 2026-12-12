# Herramientas T2: Colaboración con Git

> **Presentación:** [presentación de la clase](../../slides/T2-git-collaboration/index.html), con animaciones de push, fetch y rebase y demostraciones reales con dos desarrolladores
> **Sustituye / condensa:** La mecánica del flujo de trabajo en equipo y de la revisión de código de un curso de ingeniería de software, más lo que los ingenieros suelen aprender durante su primer mes en un equipo.
> **Duración:** taller de 90 minutos (laboratorio de la semana 6 del semestre 1) más 2–3 horas de práctica
> **Requisitos previos:** [T1 Fundamentos de Git](../T1-git-foundations/)

## Por qué importa

El software es un deporte de equipo, y git es la forma en que el equipo se pasa el balón. En tu primer día en una empresa clonarás un repositorio al que envían cambios cientos de ingenieros, abrirás una solicitud de extracción (pull request), recibirás comentarios de revisión, actualizarás tu rama porque `main` avanzó y resolverás un conflicto con alguien a quien no conoces. Nada de eso es difícil cuando puedes imaginar lo que ocurre: **varias copias del mismo grafo de commits, sincronizadas moviendo commits y etiquetas entre ellas.**

La IA hace más importante la higiene de la colaboración, no menos. Los agentes producen cambios más rápido de lo que las personas pueden revisarlos, así que la solicitud de extracción se convierte en el principal punto de control donde una persona decide qué entra en el historial compartido. Un agente con permiso de push también puede causar un daño real en segundos. Un `git push --force` a una rama compartida puede borrar del servidor el trabajo de un compañero, y un secreto enviado a un remoto público queda comprometido en minutos, porque hay bots que buscan claves sin parar.

P1 empieza la semana que viene y, desde P1, cada cambio del proyecto llega a través de una solicitud de extracción revisada. Este taller es el manual de uso.

**Términos clave de T1, en una línea cada uno** (un repaso; T2 se apoya en ellos):

- **Repositorio:** la carpeta de un proyecto más todo su historial registrado, guardado en una carpeta oculta `.git`.
- **Commit:** una instantánea guardada del proyecto, con un mensaje, un autor y un identificador único llamado **hash** (una cadena larga como `3dd30fd`, calculada a partir del contenido del commit).
- **Rama (branch):** una etiqueta movible que apunta a un commit. `main` es el nombre habitual de la rama principal.
- **HEAD:** la etiqueta que indica en qué commit o rama estás ahora.
- **Árbol de trabajo (working tree):** los archivos reales que ves y editas. **Área de preparación (staging area):** la sala de espera donde `git add` coloca los cambios antes de que `git commit` los registre.
- **Diff:** la diferencia, línea por línea, entre dos versiones.
- **Fusión (merge):** combinar dos líneas de trabajo. Un **conflicto** es cuando ambas cambiaron las mismas líneas y git necesita que una persona decida.

Novedades en T2: **remoto (remote)** (otra copia del repositorio, normalmente en un servidor), **solicitud de extracción (pull request)**, **CI**, **fork** y **rama protegida**, cada uno definido donde aparece por primera vez a continuación.

## Objetivos de aprendizaje

Al terminar este taller, el estudiantado podrá:

- **Explicar** los remotos, las ramas de seguimiento remoto (`origin/main`) y el seguimiento de la rama upstream, y predecir qué cambian `fetch`, `pull` y `push`.
- **Recuperarse** de un push rechazado haciendo fetch y luego fusionando o aplicando rebase.
- **Ejecutar** de principio a fin el flujo de trabajo de rama de funcionalidad / solicitud de extracción, sin conexión (con un repositorio bare) o en línea con GitHub.
- **Elegir** entre fusión y rebase, y aplicar la regla de oro: nunca reescribas un historial que otros ya tienen.
- **Limpiar** una rama con rebase interactivo antes de la revisión.
- **Usar** `--force-with-lease` en lugar de `--force` y explicar la diferencia.
- **Describir** las ramas protegidas, las comprobaciones obligatorias y el desarrollo basado en tronco (trunk-based).
- **Aislar** el trabajo de los agentes de IA para que cada tarea de un agente se convierta en una solicitud de extracción revisable.

## Conceptos fundamentales

### 1. Los remotos son otras copias del grafo

Un **remoto (remote)** es una dirección con nombre (una URL, o simplemente la ruta de una carpeta) de otra copia del repositorio, guardada en GitHub (un sitio web que aloja repositorios git), en un servidor de la empresa o simplemente en otra carpeta. Una **ref** es la palabra general de git para una etiqueta, como el nombre de una rama, que apunta a un commit. `git clone` (descargar una copia completa de un repositorio) crea un remoto llamado `origin` y registra de dónde vino.

```
           your laptop                                   origin (e.g. GitHub)
 main ─────────────► C3                                  main ──► C4
 origin/main ──────► C2   ◄── last time you fetched, origin's main was here
```

- **`origin/main`** es una *rama de seguimiento remoto (remote-tracking branch)*: tu memoria local de dónde estaba `main` en `origin` la última vez que hablaste con él. Solo se mueve cuando haces `fetch`, `pull` o `push`.
- El **seguimiento upstream** vincula tu `main` local con `origin/main`, de modo que `git status` puede decir `ahead 1, behind 1` y un simple `git push` sabe adónde ir. Se configura con `git push -u origin <rama>` la primera vez.
- *Ahead* (por delante) significa que tienes commits que el remoto no tiene; *behind* (por detrás) significa que el remoto tiene commits que tú no tienes.
- `git branch -vv` muestra el upstream de cada rama y sus contadores de ahead/behind.

### 2. Fetch, pull, push

| Comando | Qué hace | ¿Cambia tus archivos? |
|---|---|---|
| `git fetch` | Descarga los commits nuevos y actualiza las refs `origin/*` | No. Siempre es seguro. |
| `git pull` | `fetch` y luego integra `origin/<rama>` en tu rama (fusión por defecto, o rebase con `--rebase`) | Sí |
| `git push` | Sube tus commits y pide al remoto que mueva su rama a tu commit | No, solo el remoto |

Un push solo tiene éxito si es un **avance rápido (fast-forward)** para el remoto: el commit actual del remoto debe ser un *ancestro* del tuyo (alcanzable retrocediendo por tu historial), de modo que la etiqueta de la rama del remoto simplemente avanza y no se pierde ningún commit. Si un compañero hizo push antes, tu push es **rechazado**:

```
 ! [rejected]        main -> main (fetch first)
```

No se ha roto nada. Haz fetch, integra su trabajo (fusión o rebase), ejecuta las pruebas y vuelve a hacer push.

Prefiere `git fetch` seguido de un `git merge` o `git rebase` deliberado en lugar de un `git pull` a ciegas, al menos mientras aprendes. Así ves qué llegó antes de que toque tus archivos. Muchos equipos configuran `git config pull.rebase true` para mantener el historial lineal.

### 3. Un repositorio bare local como «GitHub»

Un repositorio **bare** tiene historial pero no árbol de trabajo (no tiene archivos editables, solo el historial registrado), que es justo lo que guarda un servidor. Puedes simular un equipo en una sola computadora portátil. (`git init` crea un repositorio nuevo; `-b main` llama `main` a su primera rama.)

```bash
git init --bare -b main origin.git     # the "server"
git clone origin.git alice             # developer 1
git clone origin.git bob               # developer 2
```

Todos los laboratorios de este taller usan esta configuración, así que no necesitas ninguna cuenta ni red. Cuando estés listo para GitHub de verdad, consulta el §9.

### 4. El flujo de rama de funcionalidad / solicitud de extracción

```
1. git switch main && git pull                      start from the latest main
2. git switch -c feat/minutes-only                  one branch per change
3. …edit, test, commit (small commits)…
4. git push -u origin feat/minutes-only             publish the branch
5. open a pull request (PR): feat/minutes-only → main
6. CI runs; reviewers comment; you push fixes to the same branch
   (CI, continuous integration: a server that automatically runs the tests on every push)
7. approved + green → merge (merge commit, squash, or rebase-merge)
8. delete the branch; everyone pulls main
```

Una **solicitud de extracción (pull request, PR)** (GitLab la llama *merge request*) no es una función de git. Es una página de una plataforma de alojamiento que muestra el diff entre dos ramas, ejecuta comprobaciones automáticas y reúne la revisión. El Módulo 17 explica *cómo* revisar; este taller cubre la mecánica.

Una **plataforma de alojamiento** (GitHub, GitLab, Gitea, Bitbucket) es un sitio web que guarda remotos y añade funciones de equipo, como las solicitudes de extracción, por encima de git. Un **revisor** es un compañero que lee tu diff y lo aprueba o pide cambios.

**Estrategias de fusión en la plataforma:**

| Estrategia | Resultado en main | Adecuada para |
|---|---|---|
| Commit de fusión (merge commit) | Los commits de la rama más un commit de fusión | Conservar exactamente lo que ocurrió |
| Squash y fusión | Un único commit nuevo con toda la PR | Historial desordenado en la rama; una PR equivale a un cambio |
| Rebase y fusión | Los commits de la rama reproducidos sobre main, de forma lineal | Commits limpios y ya atómicos |

### 5. Rebase frente a fusión

Ambos integran cambios. Se diferencian en el historial que dejan.

- **Fusión (merge)** añade un commit de fusión con dos padres. El historial muestra la bifurcación y la unión, y ningún commit existente cambia.
- **Rebase** *reproduce* tus commits sobre la nueva base, uno a uno, creando **commits nuevos con hashes nuevos**. El historial se vuelve una línea recta, como si hubieras empezado desde el `main` más reciente.

```
before:   A ── B ── D  (origin/main)          after rebase:  A ── B ── D ── C'  (main)
               \                                                   
                C  (main, yours)                (C is replaced by C': same change, new hash, new parent)
```

**La regla de oro: nunca hagas rebase de commits que otras personas ya tienen.** Si haces rebase de commits que ya enviaste a una rama compartida, todos los que bajaron los antiguos tienen ahora una copia divergente. Hacer rebase de tu propio trabajo sin enviar, o de una rama de funcionalidad que solo usas tú, es correcto y habitual.

El hash de un commit se calcula a partir de su contenido *y de su padre*, así que un padre nuevo significa un hash nuevo. Por eso los commits reproducidos reciben identificadores nuevos.

Los **conflictos durante un rebase** se resuelven commit por commit: arregla el archivo, hazle `git add` y luego `git rebase --continue`. Usa `git rebase --abort` para rendirte. Ten en cuenta que, durante un rebase, «ours» (lo nuestro) es la rama *sobre la que* haces rebase y «theirs» (lo suyo) es tu propio commit que se está reproduciendo. Es lo contrario que en una fusión, y confunde a todo el mundo una vez.

### 6. Rebase interactivo: limpiar antes de la revisión

Quienes revisan no quieren leer `wip`, `fix typo` y `actually fix it`. Antes de abrir una PR, reescribe tus **propios** commits **no compartidos**:

```bash
git rebase -i main
```

Git abre una lista de tareas en tu editor de texto (`-i` significa interactivo; `main` significa «los commits desde `main`»). Cada línea es un commit y un verbo, y git ejecuta la lista de arriba abajo:

```
pick 3dd30fd Parse hours
pick a99594d wip
pick 7111c08 fix typo
```

Cambia los verbos: `squash` (`s`) incorpora un commit al anterior y combina los mensajes; `fixup` (`f`) hace lo mismo pero descarta el mensaje; `reword` (`r`) edita un mensaje; `drop` (`d`) elimina un commit; y reordenar las líneas reordena los commits. Guarda y cierra, y git reproduce la lista. El resultado es uno o unos pocos commits atómicos, listos para la revisión.

### 7. Mantener una rama al día y hacer force-push con seguridad

Si `main` avanza mientras tu PR está abierta, actualiza tu rama con `git fetch && git rebase origin/main`, o fusiona `origin/main` en ella si tu equipo lo prefiere. Una rama con rebase tiene hashes nuevos, así que la copia remota de tu rama ya no es un ancestro de la tuya. El push ya no es un avance rápido y hay que *forzarlo* (decirle que sobrescriba).

- **`git push --force`** dice «haz que la rama remota sea igual a la mía, sea lo que sea que haya ahora». Si un compañero hizo push de un commit a tu rama desde la última vez que hiciste fetch, este se **sobrescribe en silencio**. Su commit desaparece del servidor.
- **`git push --force-with-lease`** dice «sobrescribe solo si el remoto sigue donde lo vi por última vez». Si alguien hizo push entretanto, el push se rechaza con `(stale info)`. Entonces haces fetch, miras lo que añadió, lo incorporas (por ejemplo, con `git cherry-pick <su commit>`) y vuelves a hacer push con el lease.

Haz de `--force-with-lease` el único tipo de force-push que uses. Nunca hagas force-push a `main`.

### 8. Modelos de ramas, protección y firma

- **Desarrollo basado en tronco (trunk-based development):** ramas de vida corta (de unas horas a un par de días) que se fusionan con `main` con frecuencia, con las funcionalidades incompletas ocultas tras flags (interruptores en el código que activan o desactivan una funcionalidad; Módulo 20). La mayoría de los equipos de alto rendimiento trabajan así.
- Las **ramas de larga vida** (por ejemplo, una rama `develop`, o una rama de funcionalidad que dura meses) provocan fusiones dolorosas y sorpresas de integración. Evítalas salvo que tengas una razón de peso, como mantener una versión antigua.
- **Ramas protegidas:** ajustes de la plataforma que prohíben los push directos y los force-push a `main`, y exigen solicitudes de extracción, revisiones aprobadas y que pasen las **comprobaciones de estado obligatorias** (las pruebas automáticas de CI descritas antes) antes de fusionar. Son las barandillas que hacen seguro dar a un agente permiso de push en ramas de funcionalidad.
- La **firma de commits** (`git commit -S` con claves GPG, SSH o Sigstore) demuestra criptográficamente quién hizo un commit (una clave secreta genera una firma que solo tú puedes producir; GPG, SSH y Sigstore son tipos de claves y herramientas de firma). Los nombres de autor son solo texto que cualquiera puede establecer, así que algunas organizaciones exigen commits firmados en las ramas protegidas.

### 9. Usar GitHub de verdad (opcional)

Cuando estés listo para un remoto real:

`gh` es el programa oficial de línea de comandos de GitHub (CLI, una herramienta que se ejecuta escribiendo comandos); un repositorio *privado* solo es visible para las personas que invitas.

```bash
gh auth login                       # once; log in to GitHub
gh repo create my-practice --private --source=. --push
gh pr create --fill                 # open a PR from the current branch
gh pr view --web                    # look at it in the browser
gh pr checks                        # CI status
gh pr merge --squash --delete-branch
```

Mantén **privados** los repositorios de práctica y nunca hagas push de nada que contenga secretos.

### 10. Colaborar con agentes de IA a través de git

| Práctica | Por qué |
|---|---|
| **Una rama por tarea de agente**, llamada `ai/<tarea>` | Cada tarea se convierte en una PR, que se revisa y se fusiona o se borra por separado |
| **Los agentes solo hacen push a sus propias ramas; `main` está protegida** | Un agente descontrolado no puede dañar el historial compartido |
| **PR pequeñas** (idealmente de menos de ~400 líneas modificadas) | La calidad de la revisión cae en picado con diffs enormes (Módulo 17) |
| **Varios agentes en paralelo → `git worktree`** (una carpeta de trabajo adicional vinculada al mismo repositorio) | `git worktree add ../agent-days -b ai/days main` da a cada agente su propia carpeta y rama a partir de un solo repositorio (T3 profundiza) |
| **Nunca des a un agente credenciales que puedan hacer push a `main` o force-push** | Mínimo privilegio: las barandillas valen más que las buenas intenciones |
| **Revisa el diff de la PR, no el resumen del agente** | El resumen describe lo que quería hacer; el diff es lo que hizo |

## Lo que omitimos (y por qué)

- **Flujos de trabajo con forks para el código abierto.** (Un *fork* es tu propia copia en el servidor del repositorio de otra persona, que se usa cuando no puedes hacer push al de ella.) La mecánica es parecida, con un remoto adicional (`upstream`); la aprenderás rápido cuando contribuyas a código abierto.
- **Submódulos y subárboles (submodules, subtrees).** Son especializados y la mayoría de los equipos los evita.
- **Git LFS (archivos grandes).** Útil para medios y datos, pero rara vez necesario a nivel inicial.
- **Git flow y los modelos de ramas de versión en detalle.** El desarrollo basado en tronco es lo que conviene aprender primero.
- **Deshacer, reflog, bisect, worktrees en profundidad y depuración del historial.** Se tratan en [T3](../T3-git-recovery-and-power-tools/).

## Cómo se equivoca la IA

| Fallo | Qué aspecto tiene | Cómo detectarlo / evitarlo |
|---|---|---|
| **`git push --force` como solución a un push rechazado** | Los commits del compañero desaparecen del servidor | Prohíbe el force-push a ramas compartidas; usa `--force-with-lease`; protege `main` |
| **Hacer push de secretos** | Un `.env` o un token con commit y push, ya en el servidor | Revisa antes del push con `git log -p origin/main..HEAD`; escaneo de secretos (T3, Módulo 18); rota de inmediato |
| **PR gigantes imposibles de revisar** | Una PR con 3,000 líneas en 40 archivos | Acota las tareas del agente; divide por responsabilidad; quien revisa debe pedir que se divida |
| **Conflictos «resueltos» borrando el otro lado** | Durante un rebase el agente conserva su versión y descarta el cambio upstream, y la compilación pasa | Lee el commit upstream (`git show <hash>`); comprueba que sobreviven ambos comportamientos; ejecuta todas las pruebas |
| **Rebase de ramas compartidas** | El agente «ordena» `main` o la rama de un compañero con `rebase -i` y hace force-push | Regla de oro; protección de ramas |
| **`git pull` a ciegas con el árbol sucio** | Commits de fusión inesperados, o conflictos mezclados con ediciones sin commit | Haz commit o stash antes (`git stash` guarda temporalmente a un lado las ediciones sin commit); `fetch`, inspecciona y luego integra |
| **Hacer commit directamente en `main`** | El trabajo del agente se salta por completo la revisión | Ramas protegidas; una rama por tarea |
| **Comandos de la plataforma dichos con aplomo pero erróneos** | Opciones de `gh` inventadas o pasos de interfaz obsoletos | `gh <cmd> --help`; pruébalos en un repositorio de práctica privado |

## Laboratorios

Todos los laboratorios funcionan sin conexión con los scripts de [`lab/`](lab/). `make_two_devs_scenario.sh` crea `origin.git` (el «servidor»), `alice/` (tú) y `bob/` (tu compañero). `teammate.sh` hace que Bob envíe más trabajo para que puedas practicar solo. Ejecútalos desde una terminal (la ventana de texto donde escribes comandos; T5 la trata a fondo) fuera de cualquier repositorio existente, por ejemplo dentro de `~/git-practice/`. `~` es tu carpeta personal, `cd` cambia de carpeta y `&&` ejecuta el siguiente comando solo si el anterior tuvo éxito. En los pasos siguientes, `$LAB` es esta carpeta `lab/`: `export LAB=/path/to/course/toolkit/T2-git-collaboration/lab`.

### Laboratorio T2.1: Push rechazado, fetch, integrar (25 min)

- **Objetivo:** Entender ahead/behind y recuperarte de un push rechazado de las dos formas.
- **Preparación:** `$LAB/make_two_devs_scenario.sh ~/git-practice/team`
- **Pasos:**
  1. `cd ~/git-practice/team/alice && git status -sb && git branch -vv`. (`-s` es salida corta, `-b` añade información de la rama.) ¿Qué significa `[ahead 1]`?
  2. `git push`. Lee el mensaje de rechazo y explícalo en una frase.
  3. `git fetch`, luego `git status -sb` y `git log --oneline --graph --all` (una línea por commit, dibujado como un grafo, en todas las ramas). Dibuja el grafo, incluido `origin/main`.
  4. Integra con `git pull --rebase`. Compara el hash de tu commit antes y después. ¿Por qué cambió?
  5. Haz push. Luego, en `bob/`, ejecuta `git pull` y confirma que Bob ve tu commit.
  6. Ejecuta `$LAB/teammate.sh ~/git-practice/team clean`, haz otro commit en `alice/` y esta vez integra con una fusión (`git pull --no-rebase`). Compara las dos formas del historial.
- **Entregable:** Ambos grafos y una nota breve sobre cuándo elegirías cada enfoque.

### Laboratorio T2.2: Rama limpia, revisión, force-push seguro (35 min)

- **Objetivo:** Preparar una rama para la revisión y actualizarla de forma segura.
- **Pasos:**
  1. En `alice/`: `git switch feature/minutes-only && git log --oneline main..HEAD`. Verás tres commits, dos de ellos basura.
  2. `git rebase -i main`: deja el primer commit como `pick` y marca `wip` y `fix` como `fixup`. Confirma que `git log` muestra un solo commit y que las pruebas pasan.
  3. `git push -u origin feature/minutes-only`. Escribe la descripción de la PR que enviarías: qué, por qué, cómo se probó.
  4. Ejecuta `$LAB/teammate.sh ~/git-practice/team branch`. Bob hace push de un commit a tu rama.
  5. Modifica el mensaje de tu commit (`git commit --amend` reescribe tu último commit) y luego prueba `git push --force-with-lease`. Debería rechazarse. Explica por qué.
  6. `git fetch`, luego `git log --oneline HEAD..origin/feature/minutes-only --author=Bob` para encontrar el commit de Bob. Hazle `git cherry-pick` (copia un commit a tu rama como un commit nuevo), ejecuta las pruebas y haz push con `--force-with-lease`. Confirma que la prueba de Bob está en el servidor.
  7. Experimento mental, o pruébalo en un escenario nuevo: ¿qué habría hecho un simple `--force` en el paso 5?
- **Entregable:** La descripción de tu PR, la salida del push rechazado y el `git log origin/feature/minutes-only` final.

### Laboratorio T2.3: Conflicto con el push de otra persona, más un agente en su propia rama (30 min)

- **Objetivo:** Resolver correctamente un conflicto de rebase y luego ejecutar una tarea de IA a través del flujo de PR.
- **Pasos:**
  1. En `alice/`, sobre `main`: `$LAB/teammate.sh ~/git-practice/team conflict`. Luego edita a tu manera la misma línea del docstring de `duration.py`, haz commit y push. Se rechaza.
  2. `git pull --rebase`. Resuelve el conflicto para que el docstring final conserve la información de **ambas** versiones. `git add`, luego `git rebase --continue` y después push.
  3. Pide a un asistente de IA que resuelva el mismo conflicto (recréalo con un nuevo directorio de escenario). ¿Conservó las dos piezas de información o eligió un lado en silencio?
  4. Crea un worktree para un agente: `git worktree add ../agent-days -b ai/days main`. Ejecuta tu agente de programación (un programa de IA que edita archivos y ejecuta comandos por ti, por ejemplo Aider con un modelo local) *dentro de `../agent-days`* con la tarea «add support for a `d` (days) unit with tests.»
  5. Revisa sus commits con `git log -p main..ai/days`, haz push de la rama y escribe comentarios de revisión como si fuera en una PR. Fusiónala solo si la aprobarías.
- **Entregable:** Tu resolución y la de la IA, tus comentarios de revisión y `git log --oneline --graph --all`.

## Lista de comprobación de revisión

Antes de hacer push o abrir una PR:

- [ ] Primero `git fetch`. ¿Mi rama parte del `origin/main` actual?
- [ ] `git log --oneline origin/main..HEAD`: ¿cada commit es atómico, con un buen mensaje? ¿Sin `wip`?
- [ ] `git diff origin/main...HEAD` (los cambios de tu rama desde que se separó de main): ¿es este el cambio que pretendo proponer, sin archivos sueltos ni secretos?
- [ ] Las pruebas pasan tras integrar el `main` más reciente
- [ ] La PR es pequeña y con un único propósito; la descripción dice qué, por qué y cómo se probó
- [ ] ¿Force-push? Solo en mi propia rama y solo con `--force-with-lease`
- [ ] Tras un conflicto: la intención de ambos lados sobrevivió y lo comprobé contra el commit upstream

## Ejercicios

1. Tu `git status -sb` dice `## main...origin/main [ahead 2, behind 3]`. Dibuja el grafo. ¿Qué pasa si haces `git push` ahora?
2. ¿Qué diferencia hay entre `main`, `origin/main` y `main` *en el servidor origin*? ¿Cuáles cambia `git fetch`?
3. Hiciste rebase de tu rama de funcionalidad sobre el `main` más reciente. ¿Por qué falla ahora `git push` y cuál es la forma segura de hacer push?
4. Un compañero hizo rebase de `main` y force-push. Tienes commits locales encima del `main` antiguo. Describe lo que ves en tu siguiente `git fetch` y cómo te recuperarías. (Pista: `git rebase --onto`, o pide ayuda. Y por eso existe la regla de oro.)
5. Escribe la lista de tareas de `git rebase -i` que convierte `A: Add parser`, `B: wip`, `C: Add tests`, `D: fix test typo` en dos commits, «Add parser» y «Add tests».
6. ★ Explica con precisión por qué `--force-with-lease` te protege y describe un escenario en el que *no* lo hace. (Pista: un `git fetch` en segundo plano, por ejemplo desde un editor, actualiza `origin/*` sin que lo veas.)
7. Tu equipo usa squash y fusión (véase el §4). ¿Importa que la rama de tu PR tenga commits desordenados? ¿Qué sigue importando?
8. ★ Diseña la configuración de protección de ramas para el repositorio de P2. ¿Quién puede hacer push dónde, qué comprobaciones son obligatorias y qué puede hacer un agente de IA?

## Ideas clave

- Los remotos son **otras copias del mismo grafo**. `origin/main` es tu *memoria* del servidor, actualizada por `fetch`.
- Un push rechazado significa «integra primero», no «fuérzalo».
- La **fusión** conserva el historial; el **rebase** lo reescribe como una línea con **hashes nuevos**. Nunca hagas rebase de lo que otros tienen.
- Limpia tu rama con `rebase -i` antes de la revisión; quienes revisan leen los commits.
- `--force-with-lease`, nunca `--force`, y nunca en `main`.
- Una tarea, una rama, una PR pequeña, con `main` protegida y comprobaciones obligatorias. Así dejas que los agentes de IA ayuden sin darles las llaves.

## Lecturas adicionales

- Scott Chacon y Ben Straub, [*Pro Git*](https://git-scm.com/book/en/v2), capítulos 3.5–3.6 (ramas remotas, rebase) y 5 (flujos de trabajo distribuidos).
- [Trunk Based Development](https://trunkbaseddevelopment.com/), sobre las ramas de vida corta y por qué funcionan.
- Documentación de GitHub: [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) y [About pull requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests).
- `git help push`, especialmente la sección sobre `--force-with-lease`.
- Google Engineering Practices, [Small CLs](https://google.github.io/eng-practices/review/developer/small-cls.html).

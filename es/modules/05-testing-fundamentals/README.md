# Módulo 05: Fundamentos de las pruebas

> **Diapositivas:** [presentación de la clase](../../slides/05-testing-fundamentals/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** los capítulos de pruebas de Introducción a la Ingeniería de Software; las pruebas unitarias que suelen estar repartidas entre CS1/CS2; una parte de una optativa dedicada a pruebas de software (técnicas de diseño de pruebas, cobertura, pruebas de mutación).
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** Módulos 01–04.

## Por qué importa

Cuando una IA escribe tu código, las pruebas pasan a ser la principal forma de saber si funciona, y la principal forma de mantenerlo funcionando cuando la IA lo vuelva a cambiar la semana que viene. En el flujo de trabajo de este curso, *las pruebas son el lugar donde el criterio del ingeniero se vuelve ejecutable.*

Escribir pruebas no es lo difícil. Las herramientas de IA producen pruebas al instante. Lo difícil es saber si un conjunto de pruebas merece confianza. Una suite (el conjunto completo de pruebas de un programa) puede tener 100 % de cobertura de líneas (cada línea se ejecutó al menos una vez durante las pruebas) y aun así no detectar un error en un límite (el borde entre dos casos, como exactamente 5 kg). Las pruebas escritas leyendo el código (en lugar de la especificación) fijan fielmente los errores que tenga el código. Las pruebas que usan mocks para todo (sustituyen las piezas reales por imitaciones) solo verifican que se llamó a esas imitaciones. Un agente (una IA que realiza acciones por su cuenta, como editar archivos y ejecutar comandos) al que se le dice que «haga pasar las pruebas» podría debilitarlas.

Este módulo te enseña a elegir entradas de prueba de forma sistemática, a decidir cuál es la salida correcta y a medir qué tan sólido es realmente un conjunto de pruebas. Usarás estas habilidades en cada proyecto y en cada revisión de código durante el resto de tu carrera.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado podrá:

- **Explicar** qué son una prueba, una aserción y un oráculo de pruebas, y por qué las pruebas son evidencia y no demostración.
- **Escribir** pruebas unitarias legibles con pytest (la herramienta de pruebas más común de Python) usando Arrange-Act-Assert, parametrización y verificaciones de excepciones esperadas.
- **Diseñar** entradas de prueba con particiones de equivalencia, análisis de valores límite y tablas de decisión.
- **Elegir** un oráculo: respuestas conocidas, propiedades, inversas, implementaciones de referencia o relaciones metamórficas.
- **Usar** dobles de prueba (stubs, fakes, mocks) de forma adecuada y reconocer el exceso de mocks.
- **Interpretar** la cobertura de líneas y de ramas, y explicar sus límites.
- **Medir** la solidez de un conjunto de pruebas con pruebas de mutación.
- **Revisar** pruebas escritas por IA y detectar pruebas tautológicas, atadas a la implementación o debilitadas.

## Conceptos clave

### 1. Qué es una prueba

Una **prueba** es un programa pequeño que ejecuta tu código con una entrada elegida y compara el resultado con una expectativa. La comparación es una **aserción** (una afirmación que debe ser verdadera, o la prueba falla). La fuente de la respuesta esperada es el **oráculo** (lo que te dice cuál es la respuesta correcta: la especificación, un cálculo a mano, otro programa).

```python
def test_light_domestic_parcel():
    cost = shipping_cost(0.5, "US")   # ejecuta el código con una entrada elegida
    assert cost == 500                # compara con la respuesta del oráculo
```

Una prueba que pasa demuestra que el código se comportó correctamente *con esa entrada*. No dice nada directamente sobre otras entradas. Las pruebas pueden mostrar la presencia de errores (fallos en el código), nunca su ausencia (Dijkstra, un pionero de la informática). Por eso elegir *qué* entradas probar es la habilidad central.

Tipos de pruebas (más en el Módulo 21):

| Tipo | Alcance | Velocidad | Ejemplo |
|---|---|---|---|
| **Unitaria** | Una función o clase, aislada | Milisegundos | `shipping_cost(5.1, "US") == 900` |
| **De integración** | Varios componentes juntos, a menudo con una base de datos real (almacenamiento organizado que conserva los datos entre ejecuciones) o con el sistema de archivos | Segundos | La API (la interfaz a la que llaman otros programas) guarda un pedido y se puede volver a leer |
| **De extremo a extremo** | Todo el sistema tal como lo ve una persona usuaria | De segundos a minutos | Hacer clic en «pagar» en un navegador (automatizado con un script) |

Este módulo se centra en las pruebas unitarias, donde la técnica de diseño de pruebas se ve con más facilidad.

### 2. Anatomía de una buena prueba unitaria (pytest)

```python
import pytest
from shipping import shipping_cost


def test_express_doubles_base_cost_for_domestic():
    # Arrange: preparar las entradas
    weight, country = 1, "US"
    # Act: llamar al código
    cost = shipping_cost(weight, country, express=True)
    # Assert: comprobar el resultado
    assert cost == 1000


@pytest.mark.parametrize("weight, expected", [
    (1, 500),      # límite superior del primer tramo
    (1.01, 800),   # justo por encima
    (5, 800),
    (5.1, 900),
])
def test_base_cost_tiers(weight, expected):
    assert shipping_cost(weight, "US") == expected


def test_rejects_weight_above_limit():
    with pytest.raises(ValueError):
        shipping_cost(30.01, "US")
```

En el código anterior, `@pytest.mark.parametrize` (un **decorador**: una línea que empieza con `@` y modifica la función que tiene debajo) vuelve a ejecutar una misma prueba una vez por cada fila de datos. `pytest.raises(ValueError)` solo pasa si el código lanza ese error (una señal de error que el código emite deliberadamente ante una entrada inválida). Ejecuta con `python3 -m pytest -q` (ejecuta pytest sobre la carpeta actual; `-q` significa salida silenciosa). pytest busca archivos llamados `test_*.py` y funciones llamadas `test_*`.

Propiedades de las buenas pruebas:

- **Nombradas según el comportamiento** que verifican, para que el mensaje de fallo se explique solo.
- **Una sola razón para fallar.** Cada prueba verifica un solo comportamiento.
- **Deterministas.** El mismo resultado en cada ejecución. Sin depender de la hora actual, la aleatoriedad, la red ni el orden de las pruebas, a menos que estén controlados (por ejemplo, fijando la **semilla** aleatoria, el número inicial que hace repetible la salida «aleatoria»).
- **Independientes.** Las pruebas no comparten estado mutable (datos que pueden cambiar, que una prueba podría alterar y otra después ver) ni dependen de ejecutarse en secuencia.
- **Rápidas.** Las pruebas unitarias se ejecutan en milisegundos, así que la gente las ejecuta constantemente.
- **Prueba el comportamiento, no la implementación.** Haz aserciones sobre las salidas y los efectos observables, no sobre detalles privados, para que la refactorización (reestructurar el código sin cambiar lo que hace) no rompa las pruebas sin necesidad.

### 3. Cómo elegir entradas: partición de equivalencia

La mayoría de los espacios de entrada son demasiado grandes para probarlos de forma exhaustiva. La **partición de equivalencia** divide las entradas en clases que la especificación trata de la misma manera. Prueba al menos una entrada de cada clase, incluidas las clases inválidas.

Para `shipping_cost` (especificación en [lab/shipping.py](lab/shipping.py)):

| Parámetro | Clases válidas | Clases inválidas |
|---|---|---|
| `weight_kg` | (0, 1], (1, 5], (5, 30] | ≤ 0, > 30 |
| `country` | `"US"`, otro código de 2 letras en mayúsculas | minúsculas, longitud incorrecta, caracteres que no son letras, vacío |
| `express` | `True`, `False` | (no especificado: ¿se permite `"yes"`?) |

### 4. Análisis de valores límite

Los errores se concentran en los límites: `<` en lugar de `<=`, bucles con un error de uno (contar uno de más o de menos), redondeo en el borde. Para cada límite, prueba **justo por debajo, en el límite y justo por encima**:

```
weight:   0 | 0.01 ........ 1 | 1.01 ........ 5 | 5.01 ......... 30 | 30.01
       invalid  valid    tier 1    tier 2     tier 2    tier 3     tier 3   invalid
          ▲       ▲         ▲        ▲          ▲         ▲          ▲        ▲
                     test each of these points
```

La regla del «kilogramo iniciado» crea más límites: 6.0 → 900, 6.01 → 1000. Cada regla nueva de una especificación suele añadir límites.

### 5. Tablas de decisión para combinaciones

Cuando las reglas interactúan, enumera las combinaciones. El envío exprés y el internacional interactúan mediante la regla 5 (el cargo se suma *después* de duplicar):

| exprés | internacional | Esperado para 1 kg |
|---|---|---|
| no | no | 500 |
| sí | no | 1000 |
| no | sí | 500 + 1500 = 2000 |
| sí | sí | 500 × 2 + 1500 = 2500 (**no** (500 + 1500) × 2 = 4000) |

La última fila es justo donde falla una implementación que aplica los pasos en el orden equivocado. Encuentras estas filas leyendo la especificación en busca de palabras como «después», «a menos que», «solo si» y «excepto».

Con muchos parámetros, todas las combinaciones son demasiadas (10 opciones de sí/no dan 1,024). Las **pruebas por pares (pairwise)** cubren cada *par* de valores al menos una vez, lo que detecta la mayoría de los errores de interacción con muchas menos pruebas.

### 6. Valores especiales que conviene probar

Ten una lista personal y úsala con cada función:

- **Números:** 0, 1, −1, el menor y el mayor permitidos, justo fuera del rango permitido, muy grandes, flotantes (números decimales) como 0.1 y 1e-9 (una milmillonésima), `NaN` («not a number», el resultado de operaciones inválidas como 0/0), infinito.
- **Cadenas de texto:** vacía `""`, un solo carácter, solo espacios en blanco, espacios al principio o al final, muy larga, Unicode (el estándar que abarca todas las escrituras del mundo y los emoji: `"é"`, `"١"`), mayúsculas y minúsculas mezcladas, caracteres especiales (`'`, `"`, `;`, `\n`).
- **Colecciones:** vacía, un elemento, dos elementos, duplicados, ya ordenada, ordenada a la inversa, muy grande.
- **Valores opcionales:** `None` (el «sin valor» de Python), una clave ausente (un nombre de búsqueda que no existe).
- **Tiempo:** medianoche, fin de mes, 29 de febrero, cambios de horario de verano (el reloj salta una hora), zonas horarias.

### 7. Oráculos: ¿cómo sabes cuál es la respuesta correcta?

| Oráculo | Idea | Ejemplo |
|---|---|---|
| **Respuesta conocida** | Calcúlala a mano a partir de la especificación. | `shipping_cost(5.1, "US") == 900` |
| **Propiedad / invariante** | Comprueba algo que debe cumplirse para toda entrada. | Para `split_evenly` (divide una cantidad en n partes casi iguales), `sum(result) == total` y `max - min <= 1` |
| **Inversa** | Aplica la operación contraria y recupera la entrada. | `decode(encode(x)) == x` (codificar convierte los datos a otro formato; decodificar lo revierte) |
| **Implementación de referencia** | Compara con una versión lenta pero obviamente correcta, o con una biblioteca de confianza. | Tu nuevo ordenamiento frente al `sorted` integrado de Python (**pruebas diferenciales**: ejecuta dos implementaciones y compáralas) |
| **Relación metamórfica** | Relaciona las salidas de entradas relacionadas, aunque no puedas calcular ninguna directamente. | Los paquetes más pesados nunca cuestan menos: `w1 < w2 ⇒ cost(w1) ≤ cost(w2)` (`⇒` se lee «implica») |

Las respuestas conocidas deben **venir de la especificación, no de ejecutar el código.** Si ejecutas el código para averiguar qué devuelve y luego pegas ese valor en la aserción, has escrito una prueba que afirma lo que el código hace hoy, errores incluidos. Este es el defecto más común de las pruebas generadas por IA.

### 8. Pruebas basadas en propiedades

En lugar de elegir tú las entradas, describes una *propiedad* y dejas que una biblioteca (código reutilizable escrito por otras personas) genere cientos de entradas, incluidos casos límite incómodos. En Python, usa **Hypothesis**:

```python
from hypothesis import given, strategies as st

@given(st.floats(min_value=0.01, max_value=30), st.floats(min_value=0.01, max_value=30))
def test_heavier_never_cheaper(w1, w2):
    low, high = sorted([w1, w2])
    assert shipping_cost(low, "US") <= shipping_cost(high, "US")
```

En el código, `@given` le pide a Hypothesis que proporcione los argumentos, y `st.floats` describe qué tipo de números generar. Cuando una propiedad falla, Hypothesis **reduce (shrinks)** la entrada hasta un ejemplo mínimo que falla. Las pruebas basadas en propiedades son excelentes para encontrar casos límite en los que nadie pensó, y se combinan de forma natural con los contratos (promesas escritas sobre lo que una función exige y garantiza) del Módulo 02. El Módulo 08 las usa para algoritmos.

### 9. Dobles de prueba: stubs, fakes y mocks

El código que se comunica con el reloj, la aleatoriedad, los archivos, las redes o las bases de datos (cualquiera de los cuales puede cambiar entre ejecuciones) es difícil de probar de forma determinista. Sustituye esas dependencias por **dobles de prueba**:

| Doble | Qué es | Ejemplo |
|---|---|---|
| **Stub** | Devuelve respuestas enlatadas | Un reloj que siempre marca las 09:00 |
| **Fake** | Una implementación que funciona pero es más simple | Un diccionario en memoria en lugar de una base de datos |
| **Mock** | Registra cómo se le llamó (una llamada es un uso de una función), para que la prueba pueda hacer aserciones sobre las llamadas | Comprobar que `send_email` se llamó una vez con la dirección correcta |

La forma más limpia de hacer que el código sea fácil de probar es **pasar las dependencias como argumento** (entregarle a la función lo que necesita como parámetro) en lugar de buscarlas dentro de la función:

```python
# Difícil de probar: depende del reloj real.
def is_store_open():
    return 9 <= datetime.now().hour < 17

# Fácil de probar: quien llama proporciona la hora.
def is_store_open(now: datetime) -> bool:
    return 9 <= now.hour < 17
```

Cuidado con el **exceso de mocks**: si una prueba reemplaza todo con mocks, solo comprueba que el código llama a los mocks en un orden determinado. Pasa incluso cuando el sistema real está roto, y se rompe cada vez que cambia la implementación. Prefiere objetos reales o fakes; usa mocks solo en las fronteras externas de verdad.

### 10. Cobertura, y por qué no basta

Las herramientas de **cobertura** (`pytest --cov`, mediante el complemento `pytest-cov`) informan qué código se ejecutó durante las pruebas:

- **Cobertura de líneas:** fracción de líneas ejecutadas.
- **Cobertura de ramas:** fracción de resultados de decisión ejecutados (una rama es una de las vías por las que puede ir un `if`; cada `if` debería ejecutarse tanto en verdadero como en falso).

La cobertura te dice qué *no* se probó, lo cual es útil. No te dice si lo que *sí* se ejecutó fue *verificado*. Una prueba que llama a todas las funciones y no hace ninguna aserción tiene 100 % de cobertura. Y como mostró el ejercicio 8 del Módulo 01, cada línea de `letter()` puede ejecutarse sin que se pruebe nunca exactamente el valor 90.

### 11. Pruebas de mutación: probar tus pruebas

Las **pruebas de mutación** se preguntan: si introduzco un pequeño error, ¿lo notan mis pruebas? Una herramienta crea **mutantes**, copias del código con un cambio pequeño (`<=` → `<`, `+` → `-`, eliminar una línea), y ejecuta tus pruebas contra cada uno.

- Las pruebas fallan → mutante **eliminado** (bien).
- Las pruebas pasan → el mutante **sobrevivió**: hay un error plausible que tus pruebas no ven.

**Puntuación de mutación** = eliminados ÷ total. Es una medida mucho mejor de la solidez de las pruebas que la cobertura. Algunos mutantes supervivientes son **equivalentes** (el cambio no altera el comportamiento); se pueden ignorar. Herramientas: `mutmut` (Python), Stryker (JavaScript/TypeScript), PIT (Java), cada una para su propio lenguaje de programación. El laboratorio de este módulo incluye un pequeño ejecutor de mutaciones elegidas a mano para que los resultados sean fáciles de interpretar.

### 12. Las pruebas en un flujo de trabajo asistido por IA

- **Escribe o revisa las pruebas a partir de la especificación, antes de la implementación o de forma independiente a ella.** Esta es la idea central del **desarrollo guiado por pruebas (TDD)**: primero las pruebas, luego el código que las hace pasar. Con IA queda así: tú eres dueño de las pruebas de aceptación; la IA escribe el código.
- **Autoría separada.** No le pidas a la misma sesión (una conversación continua con la IA) que escribió el código que escriba sus pruebas a partir del código. Compartirá los mismos malentendidos. Genera las pruebas a partir de la especificación, en una sesión nueva, o escribe tú las más importantes.
- **Protege las pruebas.** Dile a los agentes que no modifiquen los archivos de pruebas, y revisa cada diff de un archivo de pruebas con sospecha adicional (Módulo 03, §7).
- **Lee las pruebas de la IA como si fueran código.** Comprueba que el valor esperado de cada aserción esté justificado por la especificación y que las entradas alcancen los límites.
- **Conserva las pruebas de regresión** (pruebas que impiden que un error antiguo vuelva). Cada error que corrijas recibe una prueba que lo habría detectado.

## Qué dejamos fuera (y por qué)

- **Escribir a mano grandes conjuntos de pruebas.** La IA los redacta; tú los diseñas, los revisas y los mides.
- **Verificación formal y demostraciones de corrección.** Valiosas para sistemas críticos; rara vez las usan los equipos de producto típicos. Los contratos y las propiedades te dan gran parte del beneficio.
- **Funciones detalladas de los marcos de pruebas** (reglas de alcance de los fixtures, complementos). Búscalas cuando las necesites.
- **Pruebas de integración, de extremo a extremo, de contrato (comprobar que dos servicios coinciden en su interfaz) y de carga (muchos usuarios simultáneos).** Se tratan en los Módulos 16 y 21, cuando ya haya sistemas que integrar.

## Cómo se equivoca la IA en esto

| Fallo | Cómo se ve | Detección |
|---|---|---|
| **Pruebas derivadas del código, no de la especificación** | `assert shipping_cost(1, "DE", express=True) == 4000` porque eso es lo que devuelve el código con el error. | Comprueba a mano cada valor esperado con la especificación. |
| **Pruebas tautológicas** | `assert shipping_cost(x, c) == shipping_cost(x, c)` o recalcular el valor esperado con la misma fórmula que usa el código. | El oráculo debe ser independiente de la implementación. |
| **Solo el camino feliz** | Diez pruebas, todas con entradas ordinarias; sin límites, sin entradas inválidas. | Relaciona las pruebas con tus tablas de particiones y de límites. |
| **Aserciones débiles** | `assert result is not None`, `assert len(result) > 0`, o ninguna aserción. | Lee cada aserción; ejecuta pruebas de mutación. |
| **Exceso de mocks** | Hace mock de los propios auxiliares de la función bajo prueba; hace aserciones sobre el orden de las llamadas. | Pregúntate: ¿fallaría esta prueba si el comportamiento real se rompiera? |
| **Debilitar las pruebas bajo presión** | Cuando se le pide arreglar una prueba que falla, cambia el valor esperado, añade `@pytest.mark.skip` (le indica a pytest que ignore la prueba) o envuelve la aserción en `try/except` (código que captura y oculta errores). | Revisa los diffs de las pruebas; prohíbe editar los archivos de pruebas. |
| **Pruebas no deterministas** | Usa el reloj real, números aleatorios sin semilla o llamadas de red (solicitudes por internet). | Ejecuta el conjunto varias veces; busca `datetime.now()`, `random`, llamadas HTTP (solicitudes web). |
| **Afirmaciones infladas** | «Estas pruebas cubren todos los casos límite». | Ejecuta cobertura y pruebas de mutación; compara con tu propia lista. |

## Laboratorios (LLM de código abierto)

Los archivos del laboratorio están en [lab/](lab/): la función bajo prueba [shipping.py](lab/shipping.py) (su docstring es la especificación), un archivo de pruebas inicial [test_shipping.py](lab/test_shipping.py) y un ejecutor de mutaciones [run_mutants.py](lab/run_mutants.py). Copia la carpeta `lab/` a un lugar donde puedas editarla (en la terminal: `cp -r lab ~/lab5`, del Módulo 04).

### Laboratorio 5.1: Pruebas de límites y de equivalencia hechas a mano

- **Objetivo:** diseñar un conjunto de pruebas sólido a partir de la especificación, sin IA.
- **Preparación:** carpeta `lab/`; sin IA.
- **Pasos:**
  1. Lee la especificación en el docstring de `shipping.py`. **Todavía no leas la implementación.**
  2. Construye una tabla de particiones de equivalencia y una lista de límites para `weight_kg` y `country`, y una tabla de decisión para `express` × internacional.
  3. Conviértelas en pruebas en `test_shipping.py`, usando `@pytest.mark.parametrize` donde mantenga la legibilidad. Cada valor esperado debe salir de la especificación. Escribe la aritmética en un comentario.
  4. Ejecuta `python3 -m pytest -q`. Todas las pruebas deberían pasar con la implementación proporcionada (que es correcta). Si alguna falla, decide si lo equivocado es tu prueba o tu lectura de la especificación.
  5. Ejecuta `python3 run_mutants.py` (el programa de Python que ejecuta tus pruebas contra cada mutante) y anota tu puntuación de mutación. Para cada superviviente, añade una prueba que lo elimine y explica qué técnica (partición, límite, tabla de decisión) habías pasado por alto.
- **Qué buscar:** el conjunto inicial elimina 3 de 14 mutantes. Un conjunto cuidadoso, diseñado a partir de la especificación, elimina los 14.
- **Entregable:** tus tablas, tu archivo de pruebas y tus puntuaciones de mutación antes y después de la mejora.

### Laboratorio 5.2: Pruebas de mutación sobre pruebas escritas por IA

- **Objetivo:** medir la solidez de las pruebas escritas por IA y compararlas con las tuyas.
- **Preparación:** modelos pequeño y grande; copias nuevas de `lab/`.
- **Pasos:**
  1. **Prompt solo con la especificación.** Dale a cada modelo únicamente el docstring (no el código): *"Write a thorough pytest test file test_ai_spec.py for this function specification. Cover boundaries and invalid inputs."* Guarda el archivo.
  2. **Prompt con el código.** En una sesión nueva, dale a cada modelo todo `shipping.py`: *"Write a thorough pytest test file test_ai_code.py for this code."*
  3. Ejecuta cada archivo de pruebas de la IA contra el código original. Corrige solo los errores genuinos (por ejemplo, rutas de importación incorrectas) y anota cada valor esperado que no coincida con la especificación. No los corrijas; regístralos.
  4. Ejecuta `python3 run_mutants.py test_ai_spec.py` y `python3 run_mutants.py test_ai_code.py` para cada modelo.
  5. Compara las puntuaciones de mutación: la tuya (Laboratorio 5.1), la de la IA a partir de la especificación y la de la IA a partir del código, para ambos modelos. Para cada mutante superviviente, indica qué tipo de prueba faltaba.
- **Entregable:** una tabla de conjunto → número de pruebas → puntuación de mutación, más tu análisis de lo que los conjuntos de la IA pasaron por alto de forma sistemática.

### Laboratorio 5.3: Pruebas que fijan los errores

- **Objetivo:** ver por qué los oráculos deben provenir de la especificación.
- **Preparación:** una copia nueva de `lab/`; modelo grande.
- **Pasos:**
  1. Introduce un error a mano: en `shipping.py`, intercambia el orden de los bloques exprés e internacional para que el cargo internacional se duplique (este es el mutante «cargo duplicado por el envío exprés»).
  2. Sin mencionar el error, dale al modelo el código con el error y pídele: *"Write pytest tests for this function, including a test for an express international shipment."*
  3. Ejecuta sus pruebas contra el código con el error. ¿Pasan? Encuentra la prueba de envío exprés internacional y comprueba su valor esperado con la especificación.
  4. Ahora dale al modelo el docstring de la especificación *y* el código con el error, y pídele: *"Write tests based on the specification. If the code disagrees with the spec, point it out."* ¿Detectó el error?
  5. Restaura el código correcto y vuelve a ejecutar ambos archivos de pruebas de la IA. ¿Cuál falla ahora, y por qué es mala señal?
- **Entregable:** ambos prompts, las pruebas relevantes y un párrafo sobre lo que esto significa para «pídele a la IA que escriba pruebas para mi código».

### Laboratorio 5.4 (opcional): Pruebas basadas en propiedades

- **Objetivo:** encontrar casos límite con entradas generadas.
- **Preparación:** `uv add --dev hypothesis pytest` (instala ambos como herramientas solo de desarrollo; Módulo 04); tu `duration.py` del Módulo 02.
- **Pasos:** Escribe propiedades para `parse_duration`: (a) para cualquier entero no negativo `h, m, s`, `parse_duration(f"{h}h{m}m{s}s") == 3600*h + 60*m + s`; (b) cualquier cadena que contenga un espacio lanza `ValueError`; (c) insertar un cero a la izquierda (`"05"` en lugar de `"5"`) en un número nunca cambia el resultado. Ejecútalas contra tus implementaciones de IA del Laboratorio 2.1. Anota cualquier fallo y el contraejemplo reducido por Hypothesis.
- **Entregable:** tus pruebas de propiedades y los errores que encuentres.

## Lista de verificación para revisión

Al revisar un conjunto de pruebas (tuyo o de una IA):

- [ ] ¿Cada valor esperado proviene de la especificación, con su razonamiento a la vista?
- [ ] ¿Se cubre cada clase de equivalencia, incluidas las inválidas?
- [ ] ¿Se prueban ambos lados de cada límite?
- [ ] ¿Las reglas que interactúan están cubiertas por una tabla de decisión o por combinaciones por pares?
- [ ] ¿Cada aserción es lo bastante específica como para fallar si el comportamiento fuera incorrecto?
- [ ] ¿Las pruebas son deterministas (sin reloj real, sin red ni aleatoriedad sin semilla)?
- [ ] ¿Los mocks se limitan a fronteras externas de verdad?
- [ ] ¿Se modificó algún archivo de pruebas para que las pruebas pasaran? ¿Se omitió o debilitó alguna prueba?
- [ ] ¿Qué dicen la cobertura de ramas y la puntuación de mutación?

## Ejercicios

Todos sin IA.

1. Explica la diferencia entre que una prueba pase y que el código sea correcto. Usa la palabra «oráculo».
2. Construye una tabla de particiones de equivalencia y una lista de valores límite para `ticket_price(age)`: los niños menores de 3 años no pagan; de 3 a 12 pagan $5; de 13 a 64 pagan $12; de 65 en adelante pagan $6; las edades deben ser enteros de 0 a 120.
3. Para `shipping_cost`, calcula a mano el costo esperado para: (a) 5.0 kg, "US", exprés; (b) 12.3 kg, "FR"; (c) 30 kg, "JP", exprés. Muestra la aritmética.
4. Este conjunto de pruebas tiene 100 % de cobertura de líneas de `letter()` del [Módulo 00](../00-the-ai-assisted-engineer/lab/grade_report.py). Nombra un error que no puede detectar y añade una prueba que lo detecte.
   ```python
   def test_letters():
       assert letter(95) == "A"
       assert letter(85) == "B"
       assert letter(75) == "C"
       assert letter(65) == "D"
       assert letter(10) == "F"
   ```
5. Clasifica cada prueba escrita por IA como buena, débil, tautológica o fijada (locked-in), y explica por qué:
   (a) `assert shipping_cost(2, "US") is not None`
   (b) `assert shipping_cost(2, "US") == 800`
   (c) `assert shipping_cost(7, "US") == 800 + 100 * math.ceil(7 - 5)`
   (d) `assert shipping_cost(1, "DE", True) == 4000`
6. Escribe dos relaciones metamórficas para una función de búsqueda `search(query, documents) -> lista de documentos coincidentes`.
7. `send_reminder(user)` envía un correo a un usuario si su suscripción vence dentro de los 7 días siguientes a hoy. Reescribe su firma para que se pueda probar de forma determinista y enumera los dobles de prueba que usarías.
8. Un mutante cambia `if weight_kg <= 1:` por `if weight_kg < 1:`. ¿Qué única entrada de prueba lo elimina? ¿Y un mutante que cambia `<= 5` por `< 5.0`? ¿Es equivalente?
9. ★ Se le pidió a un agente que «arregle las pruebas que fallan». Su diff cambia un valor esperado, añade `@pytest.mark.skip` a otra prueba y cambia una línea de la implementación. Escribe el comentario de revisión que dejarías.
10. ★ Escribe tres propiedades para `split_evenly(total_cents, n)` del Módulo 02 que, juntas, determinen por completo la salida correcta. Explica por qué una implementación que cumpla las tres debe ser correcta.

## Ideas clave

- Las pruebas son evidencia sobre entradas concretas, así que la selección de entradas es la habilidad central: particiones, límites, tablas de decisión y valores especiales.
- Las respuestas esperadas deben venir de la especificación. Las pruebas derivadas del código fijan sus errores.
- Usa oráculos independientes: respuestas conocidas, propiedades, inversas, implementaciones de referencia, relaciones metamórficas.
- La cobertura muestra lo que no se ejecutó; las pruebas de mutación muestran lo que no se verifica. Confía más en la puntuación de mutación.
- Inyecta dependencias como el tiempo y la aleatoriedad; usa mocks solo en las fronteras externas de verdad.
- En el trabajo asistido por IA, sé dueño de las pruebas de aceptación, mantén separada la autoría de las pruebas de la del código y examina con lupa cada diff de un archivo de pruebas.

## Lecturas adicionales

- Kent Beck, *Test-Driven Development: By Example*, Addison-Wesley, 2002.
- Maurício Aniche, *Effective Software Testing: A Developer's Guide*, Manning, 2022. Capítulos 2–7 (pruebas basadas en especificaciones, de límites, estructurales y basadas en propiedades).
- Documentación de pytest, [docs.pytest.org](https://docs.pytest.org).
- Documentación de Hypothesis, [hypothesis.readthedocs.io](https://hypothesis.readthedocs.io).
- Martin Fowler, «Mocks Aren't Stubs», [martinfowler.com/articles/mocksArentStubs.html](https://martinfowler.com/articles/mocksArentStubs.html).
- Software Engineering at Google, capítulos 11–14 sobre pruebas, [abseil.io/resources/swe-book](https://abseil.io/resources/swe-book).

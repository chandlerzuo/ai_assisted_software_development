# Módulo 14: Diseño orientado a objetos y funcional

> **Diapositivas:** [presentación de la clase](../../slides/14-object-oriented-and-functional-design/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** un curso tradicional de diseño orientado a objetos (POO, diagramas de clases UML, los patrones de diseño de la «Banda de los Cuatro»), la parte de POO de CS2 y las partes prácticas de un curso de paradigmas de programación.
> **Duración:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 01 Lectura de programas, 05 Fundamentos de pruebas, 13 Calidad de código y modularidad.

## Por qué importa

Cuando delegas la implementación a una IA, lo más valioso que puedes darle es un **diseño**: los **tipos** (clases de valores, como un número o un `Event`), las **interfaces** (las operaciones acordadas que una parte ofrece a las demás) y las reglas sobre quién es dueño de qué. Si el diseño es bueno, un modelo modesto completa la implementación de forma fiable, porque cada pieza es pequeña y está bien definida. Si es malo, incluso un modelo potente produce un enredo, porque no hay estructura que rellenar.

**Términos clave.** Una **clase** es un plano para crear objetos: declara qué datos contienen y qué operaciones admiten. Un **objeto** (o *instancia*) es una cosa concreta construida a partir de una clase. Un **método** es una función que pertenece a una clase. El **estado** son los datos que un objeto contiene en un momento dado. **De forma concurrente** significa que se superponen en el tiempo (Módulo 11). **Efecto secundario**: cualquier cambio visible fuera del valor de retorno de una función, como escribir un archivo o enviar un mensaje.

Este módulo enseña el vocabulario de diseño que se usa en los códigos reales: objetos que protegen sus propias invariantes, interfaces que permiten intercambiar implementaciones, composición en lugar de herencia y unas cuantas ideas funcionales (funciones puras, inmutabilidad) que hacen que el código sea mucho más fácil de probar y de razonar. Practicarás **diseñar primero las interfaces y delegar después la implementación**, que es el flujo de trabajo central de la ingeniería asistida por IA.

## Objetivos de aprendizaje

Después de este módulo, el estudiantado podrá:

- **Explicar** encapsulamiento, invariantes, interfaces, polimorfismo, composición y herencia, con ejemplos de cada uno.
- **Diseñar** una clase que proteja sus invariantes, de modo que no se puedan construir estados inválidos.
- **Elegir** entre herencia y composición, y justificar la elección.
- **Aplicar** los principios SOLID como preguntas de revisión y no como reglas que se recitan.
- **Reconocer** cinco patrones comunes en el código real (estrategia, adaptador, fábrica, observador, repositorio/inyección de dependencias) y saber cuándo *no* usarlos.
- **Separar** la lógica de negocio pura de los efectos secundarios («núcleo funcional, cascarón imperativo») para que el código sea fácil de probar.
- **Escribir** una especificación que parta de la interfaz y delegar su implementación a una IA.

## Conceptos principales

### 1. Objetos: datos más las reglas que los protegen

Un **objeto** agrupa datos (estado) con las operaciones permitidas sobre ellos (métodos), como una cuenta bancaria que guarda un saldo y ofrece solo depositar y retirar. Su propósito principal no es organizar el código, sino **proteger invariantes**: condiciones que siempre deben cumplirse (como «el saldo de una cuenta nunca es negativo»).

En un evento con entradas, una invariante es `0 <= seats_sold <= capacity`. Compara dos diseños:

En el Diseño A, los datos son un **diccionario** (una colección de Python de valores con nombre). En el Diseño B, `class` define el plano, `__init__` es el **constructor** (el método que se ejecuta al crear un objeto), `self` significa «este objeto», `raise` señala un error y `@property` permite leer `seats_remaining` como si fuera un campo normal.

```python
# Diseño A: una bolsa de datos. Cualquiera puede romper la invariante.
event = {"capacity": 100, "seats_sold": 0}
event["seats_sold"] += 150          # nada lo impide
```

```python
# Diseño B: el objeto hace cumplir la invariante.
class Event:
    def __init__(self, event_id: str, capacity: int):
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self._id = event_id
        self._capacity = capacity
        self._seats_sold = 0

    @property
    def seats_remaining(self) -> int:
        return self._capacity - self._seats_sold

    def sell(self, qty: int) -> None:
        if qty <= 0:
            raise ValueError("qty must be positive")
        if qty > self.seats_remaining:
            raise SoldOut(self._id, requested=qty, remaining=self.seats_remaining)
        self._seats_sold += qty
```

En el Diseño B hay exactamente un lugar donde cambian los asientos, y ahí se comprueba la regla. Esto es el **encapsulamiento**: los elementos internos (`_seats_sold`) son privados por convención (el guion bajo inicial de Python), y la interfaz pública (`sell`, `seats_remaining`) solo permite transiciones válidas.

**Haz que los estados inválidos no se puedan representar.** Si una entrada puede estar `held` (retenida), `paid` (pagada) o `refunded` (reembolsada), usa un **enum** (un tipo con una lista fija de valores permitidos) en lugar de una cadena de texto libre, de modo que `"payed"` sea imposible. Si una retención debe tener una hora de expiración, haz que sea un argumento obligatorio del constructor (un dato que hay que proporcionar al crear el objeto) en lugar de algo que se asigna después.

> Nota: un objeto en memoria protege sus invariantes solo dentro de un proceso (un programa en ejecución, Módulo 10). En P2, muchas solicitudes se ejecutan de forma concurrente sobre una base de datos compartida (un programa que almacena datos de forma permanente, Módulo 15), así que la base de datos también debe hacer cumplir `seats_sold <= capacity` (Módulos 11 y 15). Es defensa en profundidad (varias capas de protección independientes).

### 2. Objetos de valor frente a entidades

- Las **entidades** tienen una identidad que persiste en el tiempo: un `User`, un `Order`. Dos usuarios con el mismo nombre siguen siendo usuarios distintos.
- Los **objetos de valor** se definen por completo por sus valores y deben ser **inmutables** (no se pueden modificar una vez creados): `Money(1500, "USD")`, `DateRange(start, end)`, `EmailAddress("a@b.com")`.

Los objetos de valor son la cura para la *obsesión por los primitivos* (Módulo 13). Un tipo `Money` puede negarse a sumar USD con EUR, guardar los centavos como enteros y validar al construirse. En Python, una **dataclass** es una clase que casi solo contiene campos, y `frozen=True` la vuelve inmutable. `__post_init__` ejecuta una comprobación justo después de la creación, y `__add__` define qué significa `+` para `Money`:

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Money:
    cents: int
    currency: str

    def __post_init__(self):
        if self.cents < 0:
            raise ValueError("negative money")

    def __add__(self, other: "Money") -> "Money":
        if other.currency != self.currency:
            raise ValueError("currency mismatch")
        return Money(self.cents + other.cents, self.currency)
```

### 3. Interfaces y polimorfismo

Una **interfaz** es un contrato: un conjunto de operaciones con comportamiento definido, independiente de la implementación. **Polimorfismo** («muchas formas») significa que el código escrito contra la interfaz funciona con cualquier implementación: un enchufe que encaja en cualquier toma con la misma forma.

En Python, un `Protocol` es una manera de escribir una interfaz: enumera nombres de métodos y firmas sin implementarlos (`...` significa «cuerpo omitido»). Un **fake** es una implementación simple que sustituye a la real en las pruebas, y una **clave de idempotencia** es un identificador único que permite a un servidor reconocer una solicitud repetida y evitar cobrar dos veces (Módulo 12).

```python
from typing import Protocol

class PaymentGateway(Protocol):
    def charge(self, customer_id: str, amount: Money, idempotency_key: str) -> "ChargeResult": ...
    def refund(self, charge_id: str, amount: Money) -> "RefundResult": ...

class StripeGateway:          # implementación real
    def charge(self, customer_id, amount, idempotency_key): ...
    def refund(self, charge_id, amount): ...

class FakeGateway:            # para pruebas: registra las llamadas y nunca toca la red (internet, Módulo 12)
    def __init__(self):
        self.charges = []
    def charge(self, customer_id, amount, idempotency_key):
        self.charges.append((customer_id, amount, idempotency_key))
        return ChargeResult(ok=True, charge_id=f"fake-{len(self.charges)}")
    def refund(self, charge_id, amount):
        return RefundResult(ok=True)
```

El código de reservas depende solo de `PaymentGateway`. En producción recibe `StripeGateway`; en las pruebas, `FakeGateway`. Es el movimiento de diseño más importante para facilitar las pruebas.

Reemplazar condicionales por polimorfismo es una refactorización relacionada. Una larga cadena de precios `if kind == "student": ... elif kind == "senior": ... elif ...` puede convertirse en un conjunto de objetos `PricingRule` o, a menudo con más sencillez, en una tabla de búsqueda (un diccionario que va del tipo a la regla). Prefiere la forma más simple que funcione.

### 4. Composición en lugar de herencia

La **herencia** («un `VIPTicket` *es un* `Ticket`») permite que una subclase (una clase construida sobre otra, su clase **padre** o base) reutilice y sobrescriba (reemplace) el comportamiento del padre. La **composición** («un `Ticket` *tiene una* `PricingRule`») construye comportamiento combinando objetos, como construir con piezas de Lego en lugar de tallar variantes de un solo bloque.

La herencia parece económica, pero acopla la subclase a los detalles internos del padre, de modo que cambiar el padre puede romper en silencio a todos los hijos (el problema de la *clase base frágil*). Las jerarquías profundas (`Ticket → PaidTicket → DiscountedPaidTicket → StudentDiscountedPaidTicket`) explotan combinatoriamente (el número de clases se multiplica con cada opción nueva): ¿y si la entrada es VIP y de estudiante?

```python
# Composición: combina piezas independientes en lugar de multiplicar subclases
@dataclass(frozen=True)
class Ticket:
    seat: Seat
    tier: Tier                  # GENERAL, VIP
    pricing: PricingRule        # StandardPricing, StudentDiscount, ...
```

Reglas prácticas:

- Usa herencia para relaciones «es un» genuinas con un padre estable, idealmente de un solo nivel de profundidad y sobre todo para implementar una interfaz.
- Usa composición para todo lo demás.
- Aplica la prueba de **sustitución de Liskov**: en cualquier lugar donde el código espera al padre, ¿puedes pasar al hijo sin comportamientos sorprendentes? Una `ReadOnlyList` que hereda de `List` y lanza un error en `append` no la supera.

### 5. SOLID como preguntas de revisión

SOLID son cinco principios del diseño orientado a objetos (POO, diseñar programas en torno a objetos). Trátalos como preguntas que se hacen en la revisión, no como mandamientos.

| Principio | Pregunta de revisión | Señal de alerta cuando se viola |
|---|---|---|
| **S**ingle responsibility (responsabilidad única) | ¿Esta clase tiene una sola razón para cambiar? | `BookingService` también envía correos y da formato a PDF |
| **O**pen/closed (abierto/cerrado) | ¿Puedo añadir una variante nueva sin editar código existente que ya está probado? | Añadir un nivel de precios implica editar un `if` de 10 ramas en cinco lugares |
| **L**iskov substitution (sustitución de Liskov) | ¿Cada subclase puede ocupar el lugar de su padre sin sorpresas? | Una subclase lanza «no soportado» en un método heredado |
| **I**nterface segregation (segregación de interfaces) | ¿Los clientes dependen solo de los métodos que usan? | Una interfaz `Storage` con 30 métodos, y cada fake debe implementarlos todos |
| **D**ependency inversion (inversión de dependencias) | ¿La lógica de alto nivel depende de abstracciones (interfaces) y no de infraestructura concreta (bases de datos y servicios reales)? | `BookingService` construye `psycopg.connect(...)` (una llamada que abre una conexión con una base de datos) directamente dentro de sus métodos |

Aplicar SOLID en exceso es un fallo en sí mismo: produce interfaces de un solo método y capas de indirección para código que tiene exactamente una implementación. Aplica cada principio cuando reduzca el costo de un cambio que realmente esperas.

### 6. Inyección de dependencias

**Inyección de dependencias** significa pasarle a un objeto sus colaboradores (los otros objetos que necesita) en lugar de dejar que los cree él mismo:

```python
# Difícil de probar: el servicio construye sus propias dependencias (`os.environ` lee la configuración de las variables de entorno del programa)
class BookingService:
    def __init__(self):
        self.db = PostgresRepository(os.environ["DB_URL"])
        self.payments = StripeGateway(os.environ["STRIPE_KEY"])

# Fácil de probar: las dependencias se inyectan
class BookingService:
    def __init__(self, repo: EventRepository, payments: PaymentGateway, clock: Clock):
        self.repo = repo
        self.payments = payments
        self.clock = clock
```

Fíjate en el `clock` (reloj). Todo lo no determinista (la hora, el azar, los UUID (identificadores aleatorios universalmente únicos), la red) debería poder inyectarse para que las pruebas lo controlen. «La prueba falla el último día del mes» casi siempre es un reloj que no se inyectó.

No necesitas un framework de DI (inyección de dependencias) (una biblioteca que conecta los objetos automáticamente). Los parámetros del constructor y un único lugar al arrancar donde se conecta todo (la *raíz de composición*) bastan para la mayoría de los servicios.

### 7. Cinco patrones que vale la pena reconocer

Los verás en casi todos los códigos reales. Reconócelos, conoce su propósito y sabe cuándo son excesivos.

| Patrón | Propósito | Ejemplo | Es excesivo cuando… |
|---|---|---|---|
| **Estrategia (Strategy)** | Intercambiar un algoritmo en tiempo de ejecución | Reglas de precios, políticas de reintento | Solo hay una estrategia |
| **Adaptador (Adapter)** | Envolver una API de terceros detrás de tu propia interfaz | `StripeGateway` implementa `PaymentGateway` | Nunca, en las fronteras externas; casi siempre vale la pena allí |
| **Fábrica (Factory)** | Centralizar una construcción compleja | Construir un cliente HTTP configurado | La construcción es de una sola línea |
| **Observador / eventos (Observer)** | Dejar que unas partes reaccionen a los cambios sin acoplarse | El evento `TicketPurchased` activa el correo y la analítica | Solo hay un oyente, es síncrono y es poco probable que crezca |
| **Repositorio (Repository)** | Ocultar la persistencia detrás de una interfaz parecida a una colección | `EventRepository.get(id)`, `.save(event)` | Un script pequeño que consulta una sola vez |

Los demás patrones clásicos (visitante, peso mosca, memento, etc.) conviene consultarlos cuando te los encuentres, no memorizarlos de antemano.

### 8. Ideas funcionales que rinden en todas partes

No necesitas un lenguaje funcional para beneficiarte de ellas:

- **Funciones puras:** (como una función matemática) la salida depende solo de las entradas, sin efectos secundarios. `price(ticket, rules) -> Money` es pura. `charge_card(...)` no lo es. Las funciones puras son triviales de probar (sin preparación y sin mocks), seguras de llamar de forma concurrente y fáciles de generar correctamente por una IA a partir de una especificación.
- **Inmutabilidad:** valores que nunca cambian después de crearse. Eliminan clases enteras de errores, como «¿quién modificó esta lista?», y hacen más segura la concurrencia (Módulo 11).
- **Funciones de orden superior:** funciones que reciben o devuelven otras funciones: `map` (aplica una función a cada elemento), `filter` (conserva los elementos que pasan una prueba), `sorted(key=...)` (ordena por un valor calculado). A menudo son más claras que los bucles para las transformaciones.
- **Núcleo funcional, cascarón imperativo:** pon las decisiones en funciones puras y empuja los efectos secundarios (base de datos, red, reloj) a una capa externa delgada.

En el ejemplo, `Reject` y `Accept` son tipos de resultado pequeños, y `...` representa código omitido.

```python
# Núcleo funcional: puro, se puede probar de forma exhaustiva
def decide_booking(event: EventSnapshot, request: BookingRequest, now: datetime) -> Decision:
    if now >= event.sales_close_at:
        return Reject("sales closed")
    if request.qty > event.seats_remaining:
        return Reject("sold out")
    return Accept(total=event.price * request.qty, hold_until=now + HOLD_DURATION)

# Cascarón imperativo: delgado, hace E/S, cubierto por unas pocas pruebas de integración (pruebas que ejercitan componentes reales juntos; Módulo 05)
def handle_booking(request, repo, payments, clock):
    snapshot = repo.load_event(request.event_id)
    decision = decide_booking(snapshot, request, clock.now())
    if isinstance(decision, Reject):
        return http_error(409, decision.reason)
    ...
```

Esta separación es ideal para delegar en una IA: el núcleo se especifica con sus entradas, salidas y casos de prueba; el cascarón es lo bastante pequeño como para revisarlo línea por línea.

### 9. Diseñar primero las interfaces

El flujo de trabajo que usarás en el laboratorio y en P2:

1. **Identifica los conceptos** (sustantivos) y las operaciones (verbos) a partir de los requisitos.
2. **Escribe los tipos y las interfaces:** nombres de clases, firmas de métodos con tipos y un **docstring** (el texto explicativo entre comillas triples bajo la firma de una función) para cada método que indique las **precondiciones** (lo que debe ser cierto antes de la llamada), las **poscondiciones** (lo que se garantiza después) y los errores que se lanzan.
3. **Escribe pruebas contra las interfaces,** o al menos enumera los casos de prueba.
4. **Delega la implementación** de una interfaz a la vez, con la interfaz, los docstrings y las pruebas en el contexto.
5. **Revisa** que la implementación respete el contrato y no amplíe la interfaz.

Un boceto de diseño breve puede usar un diagrama de clases de Mermaid (Mermaid dibuja diagramas a partir de texto plano; cada caja es una clase y cada flecha significa «usa»). Limítate a las cajas y flechas que importan; el UML completo rara vez vale la pena.

```mermaid
classDiagram
    class BookingService {
      +book(user_id, event_id, qty, idem_key) Booking
      +cancel(booking_id) Refund
    }
    class EventRepository {
      <<interface>>
      +get(event_id) Event
      +reserve_seats(event_id, qty) bool
    }
    class PaymentGateway {
      <<interface>>
      +charge(customer, amount, key) ChargeResult
    }
    BookingService --> EventRepository
    BookingService --> PaymentGateway
```

## Lo que omitimos (y por qué)

- **UML completo** (Lenguaje Unificado de Modelado, una notación estándar de diagramas) (notación detallada de diagramas de secuencia, de actividad, de estados y de despliegue). Los equipos usan bocetos ligeros. Un diagrama sencillo de clases o de secuencia cubre casi cualquier necesidad real.
- **El catálogo completo de la Banda de los Cuatro.** Cinco patrones cubren la mayor parte de lo que leerás. Busca los demás cuando los necesites.
- **Herencia múltiple (una clase con varios padres), jerarquías de mixins y metaclases.** Raras en el código de aplicaciones y fuente frecuente de confusión.
- **Escribir a mano código repetitivo** (getters/setters, constructores, `__eq__`/`__hash__`). Las dataclasses, los records y la IA se encargan de ello (los getters/setters son métodos que solo leen o escriben un campo).
- **Teoría de la programación funcional pura** (mónadas, teoría de categorías). Tomamos las ideas prácticas (pureza, inmutabilidad, composición) y dejamos la teoría para las optativas.

## Cómo se equivoca la IA en esto

| Modo de fallo | Qué aspecto tiene | Cómo detectarlo / prevenirlo |
|---|---|---|
| **Modelos anémicos** | Clases con campos públicos y sin comportamiento; todas las reglas viven en funciones de «servicio», así que las invariantes se comprueban de forma inconsistente o no se comprueban | Pregunta «¿dónde se hace cumplir la invariante? ¿Puedo saltármela?» |
| **Abuso de patrones** | `AbstractPricingStrategyFactoryProvider` para dos reglas de precios | Cuenta las implementaciones y los llamadores; exige el diseño más simple |
| **Herencia por defecto** | Jerarquías profundas donde encaja la composición; subclases que sobrescriben todo | Aplica Liskov; pregunta «¿y si una entrada es VIP y de estudiante a la vez?» |
| **Dependencias ocultas** | `datetime.now()`, `random`, `os.environ` o un cliente global de base de datos llamado dentro de la lógica de negocio | Búscalos con grep; exige la inyección del reloj, del azar y de la E/S |
| **Deriva de la interfaz** | La implementación añade parámetros, cambia los tipos de retorno o lanza excepciones no documentadas | Compara las firmas implementadas con tu especificación; usa un verificador de tipos |
| **Valores predeterminados mutables compartidos** | `def add(item, items=[])` (la única lista se crea una vez y la comparten todas las llamadas), o devolver listas internas que luego los llamadores modifican | Conoce esta trampa de Python; devuelve copias o tipos inmutables |
| **Mocks por todas partes** (un mock es un sustituto de prueba que registra cómo se lo llamó) | Las pruebas simulan cada colaborador, así que prueban los mocks y no el comportamiento | Prefiere fakes y funciones puras; usa mocks solo en las fronteras externas (Módulo 05) |

## Laboratorios (LLM de código abierto)

### Laboratorio 14.1: Primero la interfaz, después delegar

- **Objetivo:** Comprobar cuánto mejora la calidad de la implementación de la IA una interfaz precisa.
- **Preparación:** Un modelo de 7B–14B, Aider (un asistente de programación con IA para la terminal).
- **Pasos:**
  1. **Línea base.** Prompt: *"Write a Python module for a seat-hold system for an event: users can hold seats for 10 minutes, then pay or let the hold expire."* Guarda el resultado en una rama de git (una línea de trabajo separada; Herramientas T1).
  2. **Diséñalo tú.** Sin IA, escribe `holds.py` con solo tipos y firmas con docstrings: un objeto de valor `Hold`, un enum `HoldStatus`, un protocolo `Clock` y una clase `HoldManager` con `place_hold`, `confirm`, `release_expired` y `seats_available`. Enuncia las invariantes en los docstrings (por ejemplo, «los asientos retenidos más los vendidos nunca superan la capacidad»).
  3. Escribe al menos 8 casos de prueba como funciones de pytest (por ahora fallarán), incluidos la expiración exactamente a las 10:00, la doble confirmación, confirmar una retención expirada y los casos límite de capacidad. Usa un reloj falso (un objeto de prueba cuya hora fijas a mano). **pytest** es la herramienta de pruebas de Python: las funciones con nombre `test_...` se ejecutan automáticamente.
  4. Prompt: *"Implement the methods in holds.py so that all tests in test_holds.py pass. Do not change any signatures or tests."*
  5. Ejecuta las pruebas. Revisa la implementación frente a tus invariantes.
- **Qué observar:** Compara la versión de línea base con la que partió de la interfaz. ¿La línea base llamó directamente a `datetime.now()` (lo que la vuelve imposible de probar)? ¿Manejó el límite de expiración? ¿Usó cadenas de texto para el estado? ¿La segunda versión intentó editar tus pruebas o tus firmas?
- **Entregable:** Tu archivo de interfaz, las pruebas, ambas implementaciones y una tabla comparativa (facilidad de prueba, cumplimiento de invariantes, casos límite cubiertos, líneas de código).

### Laboratorio 14.2: Composición frente a herencia

- **Objetivo:** Ver la explosión combinatoria de la herencia y resolverla con composición.
- **Pasos:**
  1. Pide a un modelo pequeño: *"Design Python classes for event tickets: general, VIP, student-discounted, and early-bird tickets."* La mayoría de los modelos producen una jerarquía de herencia.
  2. Añade un requisito: *"Now support a student who buys an early-bird VIP ticket."* Observa qué le pasa a la jerarquía.
  3. Pregunta: *"Redesign using composition: a Ticket has a Tier and a list of Discount rules. Discounts must be applied in a well-defined order."* Revisa el rediseño.
  4. Escribe tres pruebas basadas en propiedades (que verifican una regla sobre muchas entradas generadas) o dirigidas por tablas (una misma prueba ejecutada sobre una tabla de entradas y salidas esperadas) que comprueben que el orden de los descuentos es determinista y que el precio nunca es negativo.
- **Entregable:** Ambos diseños, un argumento breve de cuál es mejor y por qué, y tus pruebas.

### Laboratorio 14.3: Núcleo funcional para P2

- **Objetivo:** Extraer las decisiones de reserva de P2 a un núcleo puro y probado de forma exhaustiva.
- **Pasos:**
  1. En tu repositorio de P2 (el repositorio de código del Proyecto 2), encuentra el manejador de reservas. Marca cada línea que haga E/S (base de datos, red, reloj, azar).
  2. Escribe la firma de una función pura `decide_booking(...)` que reciba como argumentos todo lo que necesita y devuelva una decisión.
  3. Haz que el agente extraiga la lógica a esa función, sin cambiar el comportamiento, y que escriba pruebas dirigidas por tablas que cubran al menos 10 casos.
  4. Confirma que el manejador ahora es un cascarón delgado. Ejecuta tus pruebas de integración existentes de P2.
- **Entregable:** El diff, la tabla de pruebas y una nota sobre qué errores (si los hubo) encontraste al escribir los casos.

## Lista de verificación para revisión

- [ ] ¿Qué invariantes tiene este tipo y puede alguna ruta de código saltárselas?
- [ ] ¿Se pueden representar estados inválidos? (Cadenas de texto libres para los estados, campos opcionales que en realidad son obligatorios.)
- [ ] ¿El dinero, los identificadores y el tiempo se representan con tipos dedicados en lugar de primitivos simples?
- [ ] ¿Se usa la herencia para una relación «es un» genuina y poco profunda? ¿Sería más simple la composición?
- [ ] ¿Alguna subclase rompe el contrato del padre?
- [ ] ¿El reloj, el azar, la configuración y la E/S se inyectan en lugar de acceder a ellos directamente?
- [ ] ¿Cada abstracción o patrón está justificado por una necesidad real y actual?
- [ ] ¿La lógica de decisión está separada de los efectos secundarios para poder probarla sin mocks?
- [ ] ¿La implementación coincide exactamente con la interfaz especificada (firmas, tipos de retorno, errores documentados)?

## Ejercicios

1. **Invariantes.** Para una `BankAccount`, un `Hold` y un `DateRange`, enumera las invariantes de cada tipo e indica qué método(s) debe(n) comprobar cada una.
2. **Estados irrepresentables.** Una reserva tiene los campos `status: str`, `paid_at: datetime | None` y `refunded_at: datetime | None`. Enumera tres combinaciones inválidas que esto permite. Rediseña el tipo para que sean imposibles.
3. **Liskov.** `Square` es subclase de `Rectangle` y sobrescribe `set_width` para que también fije la altura. Escribe una función corta, válida para cualquier `Rectangle`, que se comporte mal cuando recibe un `Square`.
4. **Auditoría SOLID.** Dada una clase `OrderManager` de 120 líneas, identifica qué preguntas de SOLID no supera y propón una división en clases más pequeñas.
5. **Identifica el patrón.** Para seis fragmentos de código breves, nombra el patrón (estrategia, adaptador, fábrica, observador, repositorio o ninguno) e indica si está justificado.
6. **¿Pura o no?** Clasifica diez funciones como puras o impuras. Para cada impura, nombra el efecto secundario o la entrada oculta.
7. **Inyección.** Reescribe una clase dada que llama internamente a `datetime.now()` y `uuid4()` para que su comportamiento sea determinista en las pruebas.
8. ★ **Diseño de interfaz.** Diseña (solo firmas y docstrings) un `WaitlistService` para eventos agotados: unirse, salir, promover a la siguiente persona cuando se libera un asiento y hacer expirar las promociones no aceptadas en 15 minutos. Luego enumera 10 casos de prueba.
9. ★ **Revisa un diseño de IA.** Dado un diagrama de clases producido por una IA con siete clases para un sistema de préstamo de una biblioteca, identifica el sobrediseño y las invariantes que faltan, y propón un diseño más simple.

## Ideas clave

- Los objetos existen para proteger invariantes. Haz imposible construir estados inválidos.
- Depende de interfaces en las fronteras e inyecta los colaboradores, incluido el reloj.
- Prefiere la composición. Usa la herencia con moderación, con poca profundidad y de forma que supere la prueba de Liskov.
- SOLID y los patrones de diseño son herramientas para reducir el costo del cambio esperado. Aplicados en exceso, añaden costo.
- Un núcleo funcional puro con un cascarón imperativo delgado es el código más fácil de probar y de delegar.
- Diseña tú las interfaces y las pruebas, y después delega la implementación.

## Lecturas adicionales

- Eric Freeman y Elisabeth Robson, *Head First Design Patterns*, 2.ª ed. (2020). Introducción accesible a los patrones que importan.
- Gary Bernhardt, «Boundaries» (charla, 2012) y «Functional Core, Imperative Shell» (screencast de Destroy All Software).
- Scott Wlaschin, *Domain Modeling Made Functional* (2018). «Make illegal states unrepresentable», aplicado.
- Sandi Metz, *Practical Object-Oriented Design* (POODR), 2.ª ed. (2018). Composición, dependencias y costo del cambio.
- Documentación de Python: [`dataclasses`](https://docs.python.org/3/library/dataclasses.html), [`typing.Protocol`](https://docs.python.org/3/library/typing.html#typing.Protocol), [`enum`](https://docs.python.org/3/library/enum.html).

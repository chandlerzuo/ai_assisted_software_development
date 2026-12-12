# 模块 14:面向对象与函数式设计

> **幻灯片:** [讲座幻灯片](../../slides/14-object-oriented-and-functional-design/index.html),含动画可视化与演示
> **替代/压缩:** 传统的面向对象设计课程(面向对象编程、UML 类图、“四人帮”设计模式)、CS2 中的面向对象部分,以及编程范式课程中的实用内容。
> **时间:** 约 1 周(2 次讲座、1 次实验、6–8 小时自主学习)
> **先修:** 01 阅读程序、05 测试基础、13 代码质量与模块化。

## 为什么重要

把实现工作委托给 AI 时,你能给它的最有价值的东西是**设计**:**类型**(值的种类,例如数字或 `Event`)、**接口**(某个部分向其他部分提供的、双方约定好的操作),以及关于“谁拥有什么”的规则。设计正确,中等水平的模型也能可靠地补全实现,因为每个部分都小而明确。设计错误,即使是强大的模型也会写出一团乱麻,因为根本没有可供填充的结构。

**关键术语。** **类(class)** 是对象的蓝图:它声明对象持有哪些数据、支持哪些操作。**对象(object)**(或称*实例*)是由类构造出的一个具体事物。**方法(method)** 是属于某个类的函数。**状态(state)** 是对象当前持有的数据。**并发地(concurrently)** 指在时间上重叠(模块 11)。**副作用(side effect)**:函数返回值之外任何可见的变化,例如写文件或发送消息。

本模块讲授真实代码库所使用的设计词汇:保护自身不变量的对象、可以替换实现的接口、组合优于继承,以及一小批函数式思想(纯函数、不可变性),它们能让代码更容易测试和推理。你将练习**先设计接口,再委托实现**,这是 AI 辅助工程的核心工作流。

## 学习目标

学完本模块后,学生能够:

- **解释**封装、不变量、接口、多态、组合和继承,并各举一例。
- **设计**一个保护自身不变量的类,使无效状态无法被构造出来。
- **选择**继承还是组合,并说明理由。
- **运用** SOLID 原则,把它们当作评审时的提问,而不是需要背诵的规则。
- **识别**真实代码中常见的五种模式(策略、适配器、工厂、观察者、仓储/依赖注入),并知道什么时候*不该*使用它们。
- **分离**纯业务逻辑与副作用(“函数式核心,命令式外壳”),使代码可测试。
- **撰写**以接口为先的规格说明,并将其实现委托给 AI。

## 核心概念

### 1. 对象:数据加上保护数据的规则

**对象**把数据(状态)与允许对其执行的操作(方法)捆绑在一起,就像一个银行账户,持有余额,只提供存款和取款。它的主要目的不是组织代码,而是**保护不变量**:必须始终成立的条件(例如“银行余额永远不为负”)。

对于有票务的活动,一个不变量是 `0 <= seats_sold <= capacity`。比较两种设计:

在设计 A 中,数据是一个**字典(dictionary)**(Python 中由命名值构成的集合)。在设计 B 中,`class` 定义蓝图,`__init__` 是**构造函数(constructor)**(创建对象时运行的方法),`self` 表示“这个对象”,`raise` 用于发出错误信号,`@property` 让 `seats_remaining` 可以像普通字段一样被读取。

```python
# Design A: a bag of data. Anyone can break the invariant.
event = {"capacity": 100, "seats_sold": 0}
event["seats_sold"] += 150          # nothing stops this
```

```python
# Design B: the object enforces the invariant.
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

在设计 B 中,座位数只在唯一一个地方改变,并且会检查规则。这就是**封装(encapsulation)**:内部成员(`_seats_sold`)按约定是私有的(Python 的前导下划线),而公共接口(`sell`、`seats_remaining`)只允许合法的状态转换。

**让无效状态无法表示。** 如果一张票可以是 `held`(已保留)、`paid`(已支付)或 `refunded`(已退款),应使用**枚举(enum)**(取值固定的类型)而不是自由格式的字符串,这样 `"payed"` 这样的拼写就不可能出现。如果保留必须有过期时间,就把它设为必需的构造参数(创建对象时必须提供的输入),而不是事后再设置。

> 注意:内存中的对象只能在单个进程(一个正在运行的程序,模块 10)内保护不变量。在 P2 中,许多请求会针对共享数据库(永久存储数据的程序,模块 15)并发运行,因此数据库也必须强制保证 `seats_sold <= capacity`(模块 11 和 15)。这就是纵深防御(多层相互独立的保护)。

### 2. 值对象与实体

- **实体(entity)** 具有随时间持续存在的身份:`User`、`Order`。两个同名的用户仍然是不同的用户。
- **值对象(value object)** 完全由其值定义,并且应该是**不可变**(创建后不能更改)的:`Money(1500, "USD")`、`DateRange(start, end)`、`EmailAddress("a@b.com")`。

值对象是治疗*基本类型偏执*(primitive obsession,模块 13)的良方。`Money` 类型可以拒绝把美元与欧元相加,以整数存储美分,并在构造时进行校验。在 Python 中,**数据类(dataclass)** 是主要用来保存字段的类,`frozen=True` 使其不可变。`__post_init__` 在创建之后立即运行一次检查,`__add__` 定义了 `+` 对 `Money` 的含义:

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

### 3. 接口与多态

**接口(interface)** 是一份契约:一组具有明确行为的操作,与具体实现无关。**多态(polymorphism)**(“多种形态”)指针对接口编写的代码可以配合任何实现工作:就像一个插头能插进任何形状相同的插座。

在 Python 中,`Protocol` 是书写接口的一种方式:它只列出方法名和签名,而不实现它们(`...` 表示“省略方法体”)。**替身(fake)** 是测试中使用的简单替代实现,**幂等键(idempotency key)** 是一个唯一 ID,让服务器能识别重复的请求,避免重复扣款(模块 12)。

```python
from typing import Protocol

class PaymentGateway(Protocol):
    def charge(self, customer_id: str, amount: Money, idempotency_key: str) -> "ChargeResult": ...
    def refund(self, charge_id: str, amount: Money) -> "RefundResult": ...

class StripeGateway:          # real implementation
    def charge(self, customer_id, amount, idempotency_key): ...
    def refund(self, charge_id, amount): ...

class FakeGateway:            # for tests: records calls, never touches the network (the internet, Module 12)
    def __init__(self):
        self.charges = []
    def charge(self, customer_id, amount, idempotency_key):
        self.charges.append((customer_id, amount, idempotency_key))
        return ChargeResult(ok=True, charge_id=f"fake-{len(self.charges)}")
    def refund(self, charge_id, amount):
        return RefundResult(ok=True)
```

预订代码只依赖 `PaymentGateway`。在生产环境中它得到 `StripeGateway`;在测试中得到 `FakeGateway`。这是提升可测试性最重要的一个设计手法。

用多态替换条件分支是一种相关的重构。一长串 `if kind == "student": ... elif kind == "senior": ... elif ...` 的定价判断,可以变成一组 `PricingRule` 对象,或者(通常更简单)一张查找表(从种类到规则的字典)。选择可行的最简单形式。

### 4. 组合优于继承

**继承(inheritance)**(“`VIPTicket` *是一种* `Ticket`”)让子类(基于另一个类构建的类,后者称为**父类**或基类)复用并重写(替换)父类的行为。**组合(composition)**(“`Ticket` *拥有一个* `PricingRule`”)通过组合对象来构建行为,就像用乐高积木搭建,而不是从一整块材料上雕刻出各种变体。

继承看起来经济,但会把子类与父类的内部实现耦合在一起,所以修改父类可能悄悄地破坏每一个子类(即*脆弱基类*问题)。很深的层级(`Ticket → PaidTicket → DiscountedPaidTicket → StudentDiscountedPaidTicket`)会发生组合爆炸(每增加一个选项,类的数量就成倍增加):那学生 VIP 票怎么办?

```python
# Composition: combine independent pieces instead of multiplying subclasses
@dataclass(frozen=True)
class Ticket:
    seat: Seat
    tier: Tier                  # GENERAL, VIP
    pricing: PricingRule        # StandardPricing, StudentDiscount, ...
```

经验法则:

- 仅在真正的“是一种”关系、父类稳定时使用继承,最好只有一层深,并且主要用于实现某个接口。
- 其他情况都使用组合。
- 检查 **里氏替换(Liskov substitution)** 测试:凡是代码期望父类的地方,能否传入子类而不产生意外行为?继承 `List` 的 `ReadOnlyList` 在 `append` 时抛出错误,就通不过这个测试。

### 5. 把 SOLID 当作评审提问

SOLID 是面向对象设计(OOP,围绕对象来设计程序)中的五条原则。把它们当作评审时要问的问题,而不是不可违背的诫命。

| 原则 | 评审提问 | 违反时的坏味道 |
|---|---|---|
| **S**ingle responsibility(单一职责) | 这个类是否只有一个修改的理由? | `BookingService` 还负责发邮件和生成 PDF |
| **O**pen/closed(开闭) | 我能否在不修改现有已测试代码的情况下增加一个新变体? | 新增一个定价档位意味着在五个地方修改一个有 10 个分支的 `if` |
| **L**iskov substitution(里氏替换) | 每个子类都能毫无意外地替代其父类吗? | 子类对继承来的方法抛出“不支持” |
| **I**nterface segregation(接口隔离) | 客户端是否只依赖它用到的方法? | 一个有 30 个方法的 `Storage` 接口,每个替身都必须全部实现 |
| **D**ependency inversion(依赖倒置) | 高层逻辑是依赖抽象(接口),还是依赖具体的基础设施(真实数据库、服务)? | `BookingService` 在自己的方法内部直接构造 `psycopg.connect(...)`(一个打开数据库连接的调用) |

过度应用 SOLID 本身也是一种失败,会为只有一个实现的代码制造只含一个方法的接口和层层间接。只在它能降低你真正预期的变更成本时才应用每条原则。

### 6. 依赖注入

**依赖注入(dependency injection)** 指把对象所需的协作者(它需要的其他对象)传给它,而不是让它自己创建:

```python
# Hard to test: the service builds its own dependencies (`os.environ` reads settings from the program's environment variables)
class BookingService:
    def __init__(self):
        self.db = PostgresRepository(os.environ["DB_URL"])
        self.payments = StripeGateway(os.environ["STRIPE_KEY"])

# Testable: dependencies are injected
class BookingService:
    def __init__(self, repo: EventRepository, payments: PaymentGateway, clock: Clock):
        self.repo = repo
        self.payments = payments
        self.clock = clock
```

注意 `clock`(时钟)。任何不确定的东西(时间、随机数、UUID(通用唯一随机 ID)、网络)都应该可以注入,这样测试才能控制它们。“测试在月底最后一天失败”几乎总是因为时钟没有注入。

你不需要 DI(依赖注入)框架(自动把对象连接起来的库)。构造函数参数,加上启动时一个把所有东西连接起来的地方(即*组合根*,composition root),对大多数服务就够了。

### 7. 值得认识的五种模式

你几乎在每个真实代码库里都会看到它们。要认识它们,知道它们的用途,也要知道什么时候它们是过度设计。

| 模式 | 用途 | 示例 | 何时属于过度设计…… |
|---|---|---|---|
| **策略(Strategy)** | 在运行时替换算法 | 定价规则、重试策略 | 只有一种策略 |
| **适配器(Adapter)** | 用你自己的接口包装第三方 API | `StripeGateway` 实现 `PaymentGateway` | 在外部边界上永远不会;那里几乎总是值得的 |
| **工厂(Factory)** | 集中处理复杂的构造 | 构建一个配置好的 HTTP 客户端 | 构造只有一行 |
| **观察者/事件(Observer / events)** | 让各部分在不耦合的情况下对变化作出反应 | `TicketPurchased` 事件触发邮件和数据分析 | 只有一个监听者,同步执行,而且不太可能增加 |
| **仓储(Repository)** | 把持久化隐藏在类似集合的接口后面 | `EventRepository.get(id)`、`.save(event)` | 只查询一次的小脚本 |

其余的经典模式(访问者、享元、备忘录等)遇到时再去查就行,不必提前背下来。

### 8. 处处受益的函数式思想

你不需要函数式语言也能从中受益:

- **纯函数(pure function):**(像数学函数一样)输出只取决于输入,没有副作用。`price(ticket, rules) -> Money` 是纯函数。`charge_card(...)` 不是。纯函数极易测试(无需准备环境,无需模拟对象),可以安全地并发调用,也便于 AI 根据规格正确生成。
- **不可变性(immutability):** 创建后永不改变的值。它们消除了一整类缺陷,例如“谁修改了这个列表?”,并让并发更安全(模块 11)。
- **高阶函数(higher-order function):** 接受或返回其他函数的函数:`map`(对每个元素应用一个函数)、`filter`(保留通过测试的元素)、`sorted(key=...)`(按计算出的值排序)。对于数据转换,通常比循环更清晰。
- **函数式核心,命令式外壳:** 把决策放进纯函数,把副作用(数据库、网络、时钟)推到一个薄薄的外层。

在示例中,`Reject` 和 `Accept` 是小型的结果类型,`...` 表示省略的代码。

```python
# Functional core: pure, exhaustively testable
def decide_booking(event: EventSnapshot, request: BookingRequest, now: datetime) -> Decision:
    if now >= event.sales_close_at:
        return Reject("sales closed")
    if request.qty > event.seats_remaining:
        return Reject("sold out")
    return Accept(total=event.price * request.qty, hold_until=now + HOLD_DURATION)

# Imperative shell: thin, does I/O, covered by a few integration tests (tests that exercise real components together; Module 05)
def handle_booking(request, repo, payments, clock):
    snapshot = repo.load_event(request.event_id)
    decision = decide_booking(snapshot, request, clock.now())
    if isinstance(decision, Reject):
        return http_error(409, decision.reason)
    ...
```

这种划分非常适合委托给 AI:核心由它的输入、输出和测试用例来规定;外壳足够小,可以逐行评审。

### 9. 先设计接口

你将在实验和 P2 中使用的工作流:

1. 从需求中**识别概念**(名词)和操作(动词)。
2. **编写类型和接口:** 类名、带类型的方法签名,以及每个方法的**文档字符串(docstring)**(函数签名下方三引号中的说明文字),其中说明**前置条件**(调用前必须成立的事)、**后置条件**(调用后保证成立的事)以及会抛出的错误。
3. **针对接口编写测试,** 或者至少列出测试用例。
4. **一次委托一个接口的实现,** 把接口、文档字符串和测试放入上下文。
5. **评审**实现是否遵守契约,并且没有扩大接口。

简短的设计草图可以使用 Mermaid 类图(Mermaid 通过纯文本绘制图表;每个方框是一个类,每个箭头表示“使用”)。只保留重要的方框和箭头;完整的 UML 很少值得投入。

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

## 我们跳过什么(以及原因)

- **完整的 UML**(统一建模语言,一种标准的图表记法)(时序图、活动图、状态图和部署图记法的细节)。团队使用的是轻量级草图。一个简单的类图或时序图就能满足几乎所有真实需求。
- **完整的“四人帮”模式目录。** 五种模式涵盖了你会读到的大部分内容。其余的按需查阅。
- **多重继承(一个类有多个父类)、混入(mixin)层级和元类。** 在应用代码中很少见,而且常常造成困惑。
- **手写样板代码**(getter/setter、构造函数、`__eq__`/`__hash__`)。数据类、记录类型和 AI 会处理这些(getter/setter 是仅仅读取或写入某个字段的方法)。
- **纯函数式编程理论**(单子、范畴论)。我们采纳实用的思想(纯粹性、不可变性、组合),把理论留给选修课。

## AI 在这方面如何出错

| 失败模式 | 表现 | 如何检测/预防 |
|---|---|---|
| **贫血模型** | 类只有公共字段而没有行为;所有规则都在“服务”函数里,因此不变量的检查不一致或根本没有 | 问“不变量在哪里被强制保证?我能绕过它吗?” |
| **模式滥用** | 为两条定价规则写出 `AbstractPricingStrategyFactoryProvider` | 数一数实现和调用方的数量;要求最简单的设计 |
| **默认使用继承** | 本该用组合的地方却建立很深的层级;子类把一切都重写 | 应用里氏替换;问“如果一张票既是 VIP 又是学生票呢?” |
| **隐藏依赖** | 业务逻辑内部调用 `datetime.now()`、`random`、`os.environ` 或全局数据库客户端 | 用 grep 搜索它们;要求注入时钟、随机数和 I/O |
| **接口漂移** | 实现增加了参数、改变了返回类型,或抛出未记录的异常 | 把已实现的签名与你的规格做 diff;使用类型检查器 |
| **可变的共享默认值** | `def add(item, items=[])`(这个列表只创建一次,被每次调用共享),或返回内部列表,调用方随后又去修改它 | 了解这个 Python 陷阱;返回副本或不可变类型 |
| **到处都是模拟对象**(mock 是记录自己被如何调用的测试替身) | 测试模拟了每个协作者,因此测试的是模拟对象而不是行为 | 优先使用替身和纯函数;只在外部边界使用模拟(模块 05) |

## 实验(开源 LLM)

### 实验 14.1:先接口,后委托

- **目标:** 体验精确的接口能在多大程度上提升 AI 的实现质量。
- **准备:** 一个 7B–14B 的模型,Aider(一个终端中的 AI 编程助手)。
- **步骤:**
  1. **基线。** 提示词:*“Write a Python module for a seat-hold system for an event: users can hold seats for 10 minutes, then pay or let the hold expire.”* 把输出保存在一个 git 分支(一条独立的工作线;工具箱 T1)上。
  2. **自己设计。** 不用 AI,编写 `holds.py`,其中只包含带文档字符串的类型和签名:一个 `Hold` 值对象、一个 `HoldStatus` 枚举、一个 `Clock` 协议,以及一个带有 `place_hold`、`confirm`、`release_expired` 和 `seats_available` 的 `HoldManager` 类。在文档字符串中说明不变量(例如,“已保留与已售座位之和不超过容量”)。
  3. 用 pytest 函数编写至少 8 个测试用例(它们暂时会失败),包括恰好在 10:00 过期、重复确认、确认已过期的保留,以及容量的边界情况。使用一个假时钟(时间由你手动设置的测试对象)。**pytest** 是 Python 的测试工具:名为 `test_...` 的函数会被自动运行。
  4. 提示词:*“Implement the methods in holds.py so that all tests in test_holds.py pass. Do not change any signatures or tests.”*
  5. 运行测试。对照你的不变量评审实现。
- **观察要点:** 比较基线版本与接口优先版本。基线版本是否直接调用 `datetime.now()`(使其无法测试)?是否处理了过期边界?是否用字符串表示状态?第二个版本是否试图修改你的测试或签名?
- **交付物:** 你的接口文件、测试、两份实现,以及一张对比表(可测试性、不变量的强制保证、处理的边界情况、代码行数)。

### 实验 14.2:组合与继承

- **目标:** 看到继承带来的组合爆炸,并用组合来解决。
- **步骤:**
  1. 向一个小模型发出提示词:*“Design Python classes for event tickets: general, VIP, student-discounted, and early-bird tickets.”* 大多数模型会生成一个继承层级。
  2. 增加一个需求:*“Now support a student who buys an early-bird VIP ticket.”* 观察层级会发生什么。
  3. 追问:*“Redesign using composition: a Ticket has a Tier and a list of Discount rules. Discounts must be applied in a well-defined order.”* 评审这个重新设计。
  4. 编写三个基于属性(在许多生成的输入上检查某条规则)或表驱动(用一张输入与期望输出的表运行同一个测试)的测试,检查折扣顺序是确定的,并且价格永远不会为负。
- **交付物:** 两种设计、一段简短的论述说明哪种更好及其原因,以及你的测试。

### 实验 14.3:P2 的函数式核心

- **目标:** 把 P2 的预订决策提取为一个纯粹、经过穷尽测试的核心。
- **步骤:**
  1. 在你的 P2 仓库(项目 2 的代码仓库)中找到预订处理函数。标出每一行执行 I/O(数据库、网络、时钟、随机数)的代码。
  2. 写出一个纯函数 `decide_booking(...)` 的签名,它把所需的一切作为参数接收,并返回一个决策。
  3. 让智能体把逻辑提取到其中,不改变行为,并编写至少涵盖 10 种情况的表驱动测试。
  4. 确认处理函数现在是一个薄外壳。运行你现有的 P2 集成测试。
- **交付物:** diff、测试表,以及一段说明你在编写这些用例时发现了哪些缺陷(如果有的话)。

## 评审清单

- [ ] 这个类型有哪些不变量,有没有任何代码路径可以绕过它们?
- [ ] 无效状态是否可以被表示?(用自由格式字符串表示状态,实际上必需的字段被设为可选。)
- [ ] 金额、ID 和时间是否使用专门的类型,而不是裸的基本类型?
- [ ] 继承是否用于真正的、较浅的“是一种”关系?组合会不会更简单?
- [ ] 有没有子类违反了父类的契约?
- [ ] 时钟、随机数、配置和 I/O 是被注入的,而不是直接去获取的吗?
- [ ] 每个抽象或模式是否都有真实的、当前的需求作为依据?
- [ ] 决策逻辑是否与副作用分离,从而无需模拟对象就能测试?
- [ ] 实现是否与规定的接口完全一致(签名、返回类型、已记录的错误)?

## 练习

1. **不变量。** 对于 `BankAccount`、`Hold` 和 `DateRange`,列出每个类型的不变量,并说明哪些方法必须检查每一个不变量。
2. **不可表示的状态。** 一个预订有字段 `status: str`、`paid_at: datetime | None` 和 `refunded_at: datetime | None`。列出这种设计允许出现的三种无效组合。重新设计该类型,使它们不可能出现。
3. **里氏替换。** `Square` 继承 `Rectangle`,并重写 `set_width` 使其同时设置高度。写一个对任何 `Rectangle` 都有效、但传入 `Square` 时会出错的简短函数。
4. **SOLID 审查。** 给定一个 120 行的 `OrderManager` 类,找出它没有通过哪些 SOLID 提问,并提出拆分为更小类的方案。
5. **模式匹配。** 对六段简短的代码片段,说出它们属于哪种模式(策略、适配器、工厂、观察者、仓储或都不是),并说明使用是否合理。
6. **纯还是不纯?** 把十个函数分类为纯函数或非纯函数。对每个非纯函数,指出它的副作用或隐藏输入。
7. **注入。** 重写一个给定的类,它在内部调用 `datetime.now()` 和 `uuid4()`,使其行为在测试中是确定的。
8. ★ **接口设计。** 为已售罄的活动设计一个 `WaitlistService`(只写签名和文档字符串):加入、离开、在有座位空出时提升下一位排队者,以及让 15 分钟内未被接受的提升过期。然后列出 10 个测试用例。
9. ★ **评审一个 AI 设计。** 给定一份由 AI 生成的、含七个类的图书馆借阅系统类图,找出其中的过度设计和缺失的不变量,并提出更简单的设计。

## 关键要点

- 对象的存在是为了保护不变量。让无效状态无法被构造出来。
- 在边界处依赖接口,并注入协作者,包括时钟。
- 优先使用组合。谨慎、浅层地使用继承,并且要通过里氏替换测试。
- SOLID 和设计模式是降低预期变更成本的工具。过度应用就会增加成本。
- 纯函数式核心加薄命令式外壳,是最容易测试、也最容易委托的代码。
- 接口和测试由你自己设计,然后再委托实现。

## 延伸阅读

- Eric Freeman and Elisabeth Robson, *Head First Design Patterns*, 2nd ed. (2020). 对重要模式的平易近人的入门介绍。
- Gary Bernhardt, "Boundaries" (talk, 2012) and "Functional Core, Imperative Shell" (Destroy All Software screencast).
- Scott Wlaschin, *Domain Modeling Made Functional* (2018). “Make illegal states unrepresentable”的实际应用。
- Sandi Metz, *Practical Object-Oriented Design* (POODR), 2nd ed. (2018). 组合、依赖与变更成本。
- Python 文档:[`dataclasses`](https://docs.python.org/3/library/dataclasses.html)、[`typing.Protocol`](https://docs.python.org/3/library/typing.html#typing.Protocol)、[`enum`](https://docs.python.org/3/library/enum.html)。

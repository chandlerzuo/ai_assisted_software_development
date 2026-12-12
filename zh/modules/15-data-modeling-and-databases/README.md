# 模块 15:数据建模与数据库

> **幻灯片:** [讲座幻灯片](../../slides/15-data-modeling-and-databases/index.html),含动画可视化与演示
> **替代/压缩:** 本科数据库课程(关系模型、SQL、规范化、索引、事务),以及 NoSQL/数据系统选修课中的实用部分。
> **时间:** 约 1 周(2 次讲座、1 次实验、6–8 小时自主学习)
> **先修:** 07 核心数据结构(B 树和哈希表,概念层面)、10 操作系统(文件、持久性)、11 并发、14 面向对象与函数式设计。

## 为什么重要

代码容易修改;数据不容易。(**数据库(database)** 是永久存储数据、并让许多其他程序安全地读取和修改这些数据的程序。**模式(schema)** 是它的蓝图:存在哪些表和列,以及它们遵循哪些规则。)一个糟糕的函数可以在一个下午重写。而一个装有一千万行数据的糟糕模式,则需要经过谨慎的、持续数周的迁移,所有读取它的服务也都得跟着修改。数据库通常是系统中寿命最长、最关键的部分,大多数严重的生产事故都与它有关:缺失的**索引(index)**(使搜索变快的查找结构,第 4 节)在**负载(load)**(许多用户同时访问)下拖垮网站;**竞态条件(race condition)**(结果取决于两个重叠操作的不幸时序的缺陷,模块 11)导致同一个座位被卖出两次;**迁移(migration)**(对模式的脚本化修改,第 7 节)把一张表锁住一个小时。

AI 工具能流畅地生成 SQL(与关系数据库对话的语言)和 ORM 代码(**ORM**,即对象关系映射器,是一种让你把数据库的行当作对象使用、而无需编写 SQL 的库),而且这些代码通常在只有 50 行数据、一个用户的笔记本电脑上就能运行。失败出现在大规模和并发之下,而这恰恰是快速测试中看不到的地方。本模块让你具备判断力:能设计模式、读懂查询计划,并知道你的**事务(transaction)**(一组要么都成功、要么都失败的操作,第 5 节)能防止哪些并发异常(由重叠操作造成的缺陷),又防止不了哪些。最后这一点正是 P2 座位预订需求的核心。

## 学习目标

学完本模块后,学生能够:

- **建模:** 把一个领域建模为带有键、关系和约束的表,并通过规范化避免更新异常。
- **阅读并评审**涉及连接、聚合和子查询的 SQL 查询,并预测其结果。
- **解释** B 树索引如何加速查找,并为给定的查询负载**选择**索引(包括复合索引)。
- **阅读** `EXPLAIN` 计划,识别全表扫描和缺失的索引。
- **解释** ACID 和标准隔离级别,并**复现**丢失更新、不可重复读、幻读和写偏斜。
- 针对给定的竞争场景,**选择**并发控制方法(原子条件更新、行锁、乐观版本控制、约束、可串行化隔离)。
- **规划**向后兼容的模式迁移。
- **比较**关系型与非关系型存储,并针对给定的访问模式论证选择。

## 核心概念

### 1. 关系模型

关系数据库把数据存储在**表(table)**(关系)中,就像带有严格规则的电子表格。每一**行(row)** 是一条记录(一个活动、一次预订);每一**列(column)** 是一个有名字的字段,带有一个**类型**(文本、整数、时间戳)。三类约束承担了大部分工作:

- **主键(primary key):** 唯一标识一行(`events.id`)。
- **外键(foreign key):** 必须与另一张表中的主键匹配的列(`tickets.event_id → events.id`)。数据库会拒绝**孤儿记录**(指向不存在的活动的预订)。
- **检查、唯一和非空约束:** 数据库在每次**写入**(插入、更新或删除)时强制执行的规则,无论是哪条代码路径在写。

阅读下面的代码时可以这样理解:`CREATE TABLE` 定义一张表;`BIGSERIAL` 是由数据库自动编号的整数 ID;`TEXT`、`INTEGER`、`TIMESTAMPTZ` 是列类型(`TIMESTAMPTZ` 是带时区的日期和时间);`NOT NULL` 禁止空值;`DEFAULT` 在没有给出值时提供一个值;`REFERENCES events(id)` 声明一个外键。

```sql
CREATE TABLE events (
    id           BIGSERIAL PRIMARY KEY,
    name         TEXT        NOT NULL,
    starts_at    TIMESTAMPTZ NOT NULL,
    capacity     INTEGER     NOT NULL CHECK (capacity > 0),
    seats_sold   INTEGER     NOT NULL DEFAULT 0,
    CHECK (seats_sold >= 0 AND seats_sold <= capacity)
);

CREATE TABLE users (
    id     BIGSERIAL PRIMARY KEY,
    email  TEXT NOT NULL UNIQUE
);

CREATE TABLE bookings (
    id          BIGSERIAL PRIMARY KEY,
    event_id    BIGINT  NOT NULL REFERENCES events(id),
    user_id     BIGINT  NOT NULL REFERENCES users(id),
    qty         INTEGER NOT NULL CHECK (qty > 0),
    status      TEXT    NOT NULL CHECK (status IN ('held', 'paid', 'cancelled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

**约束是你的最后一道防线。** 应用代码会有缺陷,多个服务可能写同一张表,工程师也可能在凌晨 2 点手动修复数据。一个 `CHECK (seats_sold <= capacity)` 约束使超卖(卖出的座位多于实际存在的座位)*不可能发生*,无论代码做了什么。AI 生成的模式经常省略约束。请把它们加上。

关系有三种形态:

- **一对多:** 一个活动有许多预订。外键放在“多”的一侧。
- **多对多:** 用户可以收藏许多活动,活动也有许多粉丝。使用**连接表(join table)** `favorites(user_id, event_id)`(其行只是把两侧配对的表),并使用**复合**主键(由两列共同组成)。
- **一对一:** 少见;通常只是同一张表上多出的几列。

### 2. 实践中的规范化

**规范化(normalization)** 意味着每个事实只存储在恰好一个地方。这相当于数据层面的 DRY(模块 13)。众多副本中只要有一个是错的,就是*一致性*问题。如果把活动名称复制到每一行预订中,那么给活动改名就需要更新成千上万行,而且只要漏掉一次更新,数据就会自相矛盾(即*更新异常*)。

实用规则(大致相当于第三范式,3NF):**每个非键列都应该描述键、完整的键,而且只描述键。** `bookings.event_name` 描述的是活动而不是预订,所以它应该放在 `events` 中。

**反规范化(denormalization)**(有意复制数据)是一种合理的性能权衡,例如把 `seats_sold` 缓存在 `events` 上,而不是每次都对预订计算 `SUM(qty)`。当你这样做时,就承担了保持副本一致的责任:在同一个事务中更新两者,最好还有一个对账检查(一个定期比较各副本并标出差异的任务)。

### 3. 你需要流利阅读的 SQL

如何阅读这段 SQL:`SELECT` 列出你想要的列;`FROM` 指明表;`WHERE` 只保留匹配的行;`ORDER BY` 排序;`LIMIT` 限制行数;`JOIN ... ON` 在条件匹配的地方把两张表的行组合起来(`b`、`e`、`u` 是表的简短昵称,即别名);`GROUP BY` 把行折叠成组;`SUM`/`COUNT` 是聚合函数(为每组计算一个值);`HAVING` 过滤组;`COALESCE(x, 0)` 表示“x,如果 x 缺失则为 0”;`now()` 是当前时间。`--` 开始一段注释。

```sql
-- Filter, sort, limit
SELECT id, name, starts_at FROM events
WHERE starts_at > now() ORDER BY starts_at LIMIT 20;

-- Join: bookings with their event and user
SELECT b.id, e.name, u.email, b.qty
FROM bookings b
JOIN events e ON e.id = b.event_id
JOIN users  u ON u.id = b.user_id
WHERE b.status = 'paid';

-- Aggregate: seats sold per event, including events with no bookings
SELECT e.id, e.name, COALESCE(SUM(b.qty), 0) AS sold
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id AND b.status = 'paid'
GROUP BY e.id, e.name
HAVING COALESCE(SUM(b.qty), 0) < e.capacity;
```

评审时要留意:

- **`JOIN` 与 `LEFT JOIN`:** 内连接会悄悄丢掉没有预订的活动。这是有意为之吗?
- **`LEFT JOIN` 中过滤条件的位置:** 把 `b.status = 'paid'` 放在 `WHERE` 子句而不是 `ON` 子句中,会把左连接变回内连接。
- **`NULL` 语义:** `NULL = NULL` 不为真;请使用 `IS NULL`。`COUNT(column)` 会跳过空值;`COUNT(*)` 不会。
- **意外的扇出:** 同时连接两张一对多的表会使行数相乘,于是 `SUM` 会重复计数。
- **没有 `ORDER BY` 就没有保证的顺序,** 即使测试时结果看起来是有序的。

### 4. 索引

没有索引时,要找出匹配 `WHERE email = 'a@b.com'` 的行,需要读取每一行:即**全表扫描(full table scan)**(检查每一行),O(n)(时间与行数 n 成正比增长;模块 08)。**索引**是一个独立的数据结构,通常是 **B 树(B-tree)**(一种平衡的、很宽的搜索树,模块 07),把列值映射到行的位置。查找变成 O(log n),而且由于分支因子很高,十亿行的索引也只有大约 4–5 层深(**分支因子(branching factor)** 是树的每个节点有多少个子节点)。

索引还能让**范围查询**(`starts_at BETWEEN ...`)和**排序**变快,因为 B 树的条目是按顺序存放的。

**复合索引(composite index)** 建立在多个列上,排序方式像电话簿(先按姓,再按名)。建立在 `(event_id, status)` 上的索引,有助于只按 `event_id`、或同时按 `event_id` 和 `status` 过滤的查询,但*无助于*只按 `status` 过滤的查询。这就是**最左前缀规则**。

**索引不是免费的。** 每次插入和更新也必须更新每一个索引,而且索引会占用磁盘和内存。只为你实际运行的查询建索引。**范围查询**请求的是一段范围内的值。

**阅读查询计划:** *查询计划*是数据库回答查询时的分步策略,`EXPLAIN ANALYZE` 会把它打印出来(附带真实耗时)。每个严肃的数据库都能做到这一点。

```sql
EXPLAIN ANALYZE
SELECT * FROM bookings WHERE user_id = 42 AND status = 'paid';

-- Before an index:
--   Seq Scan on bookings  (actual time=0.02..183.4 rows=12 loops=1)
--     Filter: ((user_id = 42) AND (status = 'paid'))
--     Rows Removed by Filter: 999988
-- After CREATE INDEX ON bookings (user_id, status):
--   Index Scan using bookings_user_id_status_idx on bookings (actual time=0.03..0.05 rows=12)
```

在一个频繁执行的查询上出现“Seq Scan”并伴随数百万的“Rows Removed by Filter”,意味着缺少索引。

**在 PostgreSQL 中,外键不会自动建立索引。** 如果你要按活动查找预订(你一定会),`bookings.event_id` 就需要自己的索引。

**N+1 查询问题:** 像 `for event in events: event.bookings.count()` 这样的 ORM 循环,会为列表发出一次查询,然后为每一项各发出一次查询。有 1,000 个活动时,就是 1,001 次往返(每次都是向数据库发出的一个网络请求,模块 12)。可以用连接、聚合查询,或 ORM 的预加载选项(一种预先通过一次查询取回相关行的设置)来修复。AI 生成的 ORM 代码经常这样做。

### 5. 事务与 ACID

**事务**把一组操作组合起来,使它们要么一起成功,要么一起失败:

```sql
BEGIN;
UPDATE events SET seats_sold = seats_sold + 2 WHERE id = 7;
INSERT INTO bookings (event_id, user_id, qty, status) VALUES (7, 42, 2, 'held');
COMMIT;   -- or ROLLBACK on error
```

`BEGIN` 开始事务,`COMMIT` 把它的所有修改一起永久生效,`ROLLBACK` 则取消所有修改。

**ACID:**

- **原子性(Atomicity):** 要么全做,要么全不做。如果插入失败,更新会被撤销。
- **一致性(Consistency):** 每个已提交的事务之后,约束都成立。
- **隔离性(Isolation):** 并发的事务互不干扰,*干扰的程度由隔离级别决定*(见下文)。
- **持久性(Durability):** 一旦提交,数据就能在崩溃(断电、程序死亡)后保留。它通过预写日志(一种在应用变更之前先记录变更的文件)来实现,并刷新到磁盘(`fsync`,强制把数据写到永久存储的调用;模块 10)。

### 6. 隔离级别与异常

隔离是 AI 生成的代码和新手工程师最容易出错的地方。一次只运行一个事务(**串行**)会非常安全但很慢,所以数据库允许重叠,而这会允许某些**异常(anomaly)**:

| 异常 | 发生了什么 | 票务示例 |
|---|---|---|
| **脏读(Dirty read)** | T1 读到了 T2 尚未提交的写入(T1 和 T2 是同时运行的两个事务),然后 T2 回滚 | 你看到某些座位显示为已售出,而它们实际上从未被支付 |
| **不可重复读(Non-repeatable read)** | T1 把同一行读了两次却得到不同的值,因为 T2 在两次读取之间提交了 | 开始时核对的价格与结账时的价格不同 |
| **幻读(Phantom)** | T1 把一个查询运行了两次;T2 在中间插入了匹配该查询的行 | “这个活动的预订数量”在事务中途发生变化 |
| **丢失更新(Lost update)** | T1 和 T2 都读取一个值、计算、再写入;其中一次写入覆盖了另一次 | 两个买家都读到 `seats_sold = 99`,都写入 `100`:卖出了两个座位,却只记了一个 |
| **写偏斜(Write skew)** | T1 和 T2 读取重叠的数据,各自检查一个条件,然后各自写入一个*不同的*行;两者合起来违反了规则(很难发现,因为没有哪两个事务写了同一行) | 两个买家各自检查“座位 A12 是否空闲?”(是),然后各自为 A12 插入一行预订 |

**隔离级别**是一个设置,规定了重叠的事务可以看到彼此多少内容。标准级别,以及 PostgreSQL(Postgres,一种流行的开源数据库)如何实现它们:

| 级别 | 防止 | Postgres 说明 |
|---|---|---|
| Read Uncommitted(读未提交) | (不保证任何事) | 按 Read Committed 处理 |
| **Read Committed(读已提交)** | 脏读 | **Postgres 的默认级别。** 每条语句看到的是它开始之前已提交的数据 |
| Repeatable Read(可重复读) | + 不可重复读(SQL 标准在此级别仍允许幻读) | 快照隔离:事务看到一个**快照(snapshot)**(数据在其开始时刻的冻结视图),因此在 Postgres 中幻读也被防止了。对同一行的并发写入会导致**序列化错误**(数据库因为无法使重叠变得安全而中止其中一个事务)。**写偏斜仍然可能发生** |
| **Serializable(可串行化)** | 以上全部,包括写偏斜 | 表现得就像事务一次一个地运行;会以序列化错误中止一些事务,这些事务**必须由应用程序重试** |

其他数据库各不相同。MySQL InnoDB 的默认级别是 Repeatable Read,但锁定行为不同;SQLite(一种存储在单个文件中的小型数据库)同一时间只允许一个写入者。请务必查阅你所用数据库的文档,而不是想当然。

**应用代码中的丢失更新缺陷。** 这是 AI 在“预订座位”时产生的经典缺陷:

`db.execute(...)` 把 SQL 发送给数据库;`%s` 是一个占位符,数据库用单独传入的值来填充它(参见 SQL 注入,模块 18);`.fetchone()` 返回结果的第一行。

```python
# BUG: read-modify-write across two statements, at Read Committed
row = db.execute("SELECT seats_sold, capacity FROM events WHERE id = %s", (event_id,)).fetchone()
if row.seats_sold + qty <= row.capacity:
    db.execute("UPDATE events SET seats_sold = %s WHERE id = %s", (row.seats_sold + qty, event_id))
```

两个并发请求都读到 99,都通过检查,都写入 100。修复方法,从最简单到最通用:

1. **原子条件更新:** 让数据库在一条语句中完成检查和写入(*原子*意味着它不会被中途打断)。

   ```sql
   UPDATE events SET seats_sold = seats_sold + %(qty)s
   WHERE id = %(event_id)s AND seats_sold + %(qty)s <= capacity
   RETURNING seats_sold;
   -- 0 rows updated means sold out
   ```

   在 Postgres 中,第二个并发更新会等待第一个更新持有的**行锁(row lock)**(一个让其他写入者排队等待的标记),然后针对新值重新计算 `WHERE` 子句。

2. **悲观锁(Pessimistic locking)**(假设冲突一定会发生,所以先加锁):`SELECT ... FOR UPDATE` 会锁住该行直到事务结束,因此其他试图锁它的事务必须等待。
3. **乐观并发(Optimistic concurrency)**(假设冲突很少,事后再检测):增加一个 `version` 列;`UPDATE ... SET ..., version = version + 1 WHERE id = ? AND version = ?`。如果更新了零行,说明别人先修改了它:重新读取并重试。当冲突很少时,这种方式效果很好。
4. **为指定座位使用唯一约束:** 在座位分配表上加 `UNIQUE (event_id, seat_id)`,使得重复预订某个具体座位变得不可能,这会把写偏斜的情形变成一个你当作“座位已被占用”来处理的约束违反。
5. **可串行化隔离加重试:** 最通用的选项。数据库检测危险的交错执行,应用程序重试被中止的事务。

`CHECK (seats_sold <= capacity)` 约束是兜底:即使其他所有机制都有缺陷,数据库也会拒绝超卖。

### 7. 模式迁移

模式会演进。**迁移(migration)** 是一个带版本的脚本,用来修改模式(迁移工具:Alembic、Flyway、Prisma Migrate、Django migrations)。生产环境迁移的规则:

- **迁移就是代码:** 要提交入库、评审,并在接近生产形态的数据副本上测试。
- **在一次部署期间保持向后兼容。** 在滚动部署(逐步替换服务器而不是一次全部替换的发布方式)期间,新旧应用代码会同时针对同一个数据库运行(模块 20)。使用**扩展/收缩(expand/contract)**:
  1. *扩展:* 添加新列(可为空,或带默认值),并部署同时写入旧列和新列的代码。
  2. *回填(Backfill)*(为现有行填充新列),分小批进行。
  3. 把读取切换到新列。
  4. *收缩:* 一旦没有任何代码读取旧列,在后续的发布中删除它。
- **当心锁。** 有些操作会锁住或重写整张表(某些列类型的变更;在 Postgres 中不带 `CONCURRENTLY`(一个避免阻塞写入者的选项)就添加索引)。在大型热点表上,这就是一次宕机。
- **破坏性变更很难撤销。** 删除一列会删除数据。要做备份(数据的保存副本),并规划好**回滚**(如何撤销该变更)。

### 8. 关系型之外

| 存储类型 | 模型 | 适合 | 示例 |
|---|---|---|---|
| 关系型(SQL) | 表、连接、事务 | 大多数应用数据;默认选择 | PostgreSQL、MySQL、SQLite |
| 键值 | 按键 `get/put` | 缓存(快速的临时副本)、会话(被记住的登录)、极高吞吐量的简单查找 | Redis、DynamoDB |
| 文档 | 类 JSON 文档(嵌套的、带标签的数据,模块 12) | 作为一个自包含单元来读写的数据 | MongoDB、DynamoDB |
| 宽列 | 分区的行、列族 | 海量的、写入密集的时间序列负载 | Cassandra、Bigtable |
| 搜索 | 倒排索引(从词到包含该词的文档列表) | 全文搜索与排序(你在 P1 中构建过一个) | Elasticsearch、OpenSearch |
| 分析型(列式) | 面向列的存储(每一列存放在一起) | 对数十亿行的聚合 | BigQuery、ClickHouse、DuckDB |

**默认使用关系数据库,** 除非你能指出它无法满足的具体访问模式或规模需求。**NoSQL** 存储(非关系数据库)通常要求你**预先围绕访问模式进行设计**(例如 DynamoDB 的键设计),放弃连接,并且往往放弃多条目事务,或者提供较弱的一致性(读者可能短暂地看到陈旧数据;模块 23)。如果是经过深思熟虑才选择,这些权衡没有问题;如果只是因为“NoSQL 可扩展”而选择,那就会很痛苦。

## 我们跳过什么(以及原因)

- **关系代数和关系演算的记法。** 实践中你读到的是 SQL。
- **3NF 之外的形式范式**(BCNF、4NF、5NF)。在真实模式中很少成为决定因素。
- **存储引擎和查询优化器的内部实现**(决定查询如何运行的部分)(缓冲池管理、连接算法代价估算的细节)。我们讲到足以读懂计划,而不是去构建引擎。
- **手写大量 SQL 或 ORM 样板代码。** AI 擅长这件事;你需要的是评审它。
- **ER 图(实体-关系)记法的练习。** 一个带有表、键和箭头的简单图就足够了。

## AI 在这方面如何出错

| 失败模式 | 表现 | 如何检测/预防 |
|---|---|---|
| **读-改-写竞态** | `SELECT`,在 Python 中检查,然后 `UPDATE` | 寻找任何先检查后写入的代码;要求使用原子更新、锁或约束;运行并发测试 |
| **缺失约束** | 没有 `NOT NULL`、`UNIQUE`、`CHECK` 或外键 | 明确评审模式的 DDL(数据定义语言,即 `CREATE TABLE` 语句),而不只是 ORM 模型 |
| **缺失索引** | 按外键或邮箱查找却没有索引 | 在接近真实的数据规模下对主要查询执行 `EXPLAIN` |
| **N+1 查询** | 循环内访问 ORM 属性 | 在测试中记录每个请求的查询次数 |
| **SQL 注入**(攻击者的输入成为你 SQL 命令的一部分) | 字符串格式化:`f"... WHERE email = '{email}'"` | 要求处处使用参数化查询(值与 SQL 文本分开传递,因此输入不会被当作代码执行)(模块 18) |
| **错误的隔离假设** | “我们在事务里,所以是安全的” | 说出代码必须防止的异常,以及防止它的机制 |
| **用浮点数表示金额** | `price FLOAT`(不精确的小数,模块 09) | 使用整数美分或 `NUMERIC`(精确小数) |
| **时区缺陷** | 不带时区的 `TIMESTAMP`;数据库中存本地时间 | 存储 UTC(世界标准参考时间;`TIMESTAMPTZ`);在边缘处转换 |
| **不安全的迁移** | 删除并重建;在大表上执行非并发的索引创建;重命名导致运行中的代码出错 | 评审每个迁移的锁、可逆性,以及与新旧代码的兼容性 |
| **吞掉事务错误** | 捕获了异常却不回滚,或者不重新开始事务就重试 | 检查每个事务周围的错误处理路径 |

## 实验(开源 LLM)

所有实验都使用容器中的 PostgreSQL(工具箱 T6),仅绑定到 localhost(只能从你自己的机器访问,模块 12):

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -p 127.0.0.1:5432:5432 -d postgres:16
docker exec -it pg-lab psql -U postgres
```

通俗地说:第一条命令下载并在后台(`-d`)启动一个名为 `pg-lab` 的 Postgres 容器,设置管理员密码(`-e` 设置环境变量),并且只把它的 5432 端口发布到你机器的 `127.0.0.1` 上(`-p`)。第二条命令以用户 `postgres` 的身份在其中打开 `psql`,即 Postgres 的交互式终端(`-it` 使会话保持交互)。在其中输入 SQL;每条语句以 `;` 结尾。

### 实验 15.1:模式设计评审

- **目标:** 设计 P2 的模式,然后与 AI 的设计比较。
- **准备:** 任意 7B 以上的模型。
- **步骤:**
  1. 不用 AI,为 P2 设计表:用户、活动、座位或容量、预订或保留、支付。编写包含所有键和约束的 DDL。
  2. 把 P2 的需求交给模型,请它给出 PostgreSQL 模式。
  3. 对比两种设计。对每一处不同,判断谁对、为什么。特别检查缺失的约束、用浮点数表示金额、时区处理,以及没有一致性方案的反规范化。
  4. 把两个模式都加载到 Postgres 中,并尝试插入五种无效数据(负数量、超卖的活动、给不存在的用户的预订、重复的邮箱、未知的状态)。哪个模式拒绝得更多?
- **交付物:** 你的最终模式、对比,以及无效插入结果表。

### 实验 15.2:索引与查询计划

- **目标:** 在接近真实的规模下看到索引的效果。
- **步骤:**
  1. 请模型写一个脚本,使用 `generate_series`(Postgres 的一个函数,生成一个数字序列,适合制造假数据)生成 1,000 个活动、100,000 个用户和 2,000,000 个预订。运行之前先评审它。
  2. 编写(或让模型编写)P2 最常运行的五个查询:某用户的预订、某活动的剩余容量、即将举行的活动、某活动按状态统计的预订,以及按邮箱查找。
  3. 对每个查询运行 `EXPLAIN ANALYZE`。记录计划类型和耗时。
  4. 问模型应该添加哪些索引。在接受之前,先用最左前缀规则预测每个索引对哪些查询有帮助。添加索引,重新运行,并记录结果。
  5. 衡量代价:对比有索引和没有索引时批量插入 100,000 条预订的耗时。
- **观察要点:** 模型是否建议了冗余的索引(例如 `(event_id)` 和 `(event_id, status)`)?是否单独为低选择性的列建索引(不同取值很少的列,如 `status`,对它建索引几乎无法缩小搜索范围)?
- **交付物:** 一张计划与耗时的前后对比表,以及写入代价的测量结果。

### 实验 15.3:复现隔离异常

- **目标:** 让丢失更新和写偏斜发生,然后防止它们。
- **步骤:**
  1. 并排打开两个 `psql` 会话(两个终端窗口,各自连接到数据库)。在两个会话中都执行 `BEGIN;` 和 `SELECT seats_sold FROM events WHERE id = 1;`。然后在每个会话中把 `seats_sold` 更新为读到的值加 1 并 `COMMIT`。观察丢失更新。
  2. 在 `BEGIN ISOLATION LEVEL REPEATABLE READ;` 下重复。第二个会话得到什么错误?
  3. 构造一个写偏斜场景:一张没有唯一约束的 `seat_assignments(event_id, seat_label, booking_id)` 表。在 Repeatable Read 下的两个会话中,各自检查座位 A12 是否空闲,并为它插入一行。两者都成功。在 `SERIALIZABLE` 下重复,然后用 `UNIQUE (event_id, seat_label)` 正确修复。
  4. 请模型写一个 Python `book_seats(event_id, qty)` 函数。编写一个测试,针对容量为 10 的活动并发运行 50 个预订(线程,模块 11,每个线程使用自己的数据库连接)。它会超卖吗?用原子条件更新修复,然后重新运行。
- **交付物:** 每种异常的会话记录、并发测试,以及修复前后的超卖数量。把修复和测试带入 P2。

## 评审清单

- [ ] 每张表都有主键吗?关系是否用外键来强制保证?
- [ ] *必须*成立的业务规则是否由约束(`NOT NULL`、`UNIQUE`、`CHECK`)强制保证?
- [ ] 每个事实是否只存储一次?在反规范化的地方,是否在同一个事务中维护一致性?
- [ ] 金额使用整数或 `NUMERIC`;时间使用 UTC 的 `TIMESTAMPTZ`?
- [ ] 所有查询都是参数化的吗?
- [ ] 频繁的查询有支持它的索引吗(在接近真实的规模下用 `EXPLAIN` 检查过)?有没有未使用或冗余的索引?
- [ ] 有没有 N+1 查询模式?
- [ ] 对每个先检查后写入的地方:可能发生哪种异常,又是什么在防止它?
- [ ] 事务的错误路径会回滚吗,序列化失败会被重试吗?
- [ ] 每个迁移是否与正在运行的代码向后兼容、在大表上不加锁,并且可逆或已备份?

## 练习

1. **建模。** 为一个选课系统(学生、课程、班级、选课记录、候补名单)设计表,包含键和约束。
2. **规范化。** 给定一张单一的、很宽的 `orders` 表,其中重复存放客户和产品数据,列出它允许的更新异常,并把它拆分为规范化的表。
3. **预测结果。** 对一个提供的小数据集上的五个查询(连接、带过滤的 `LEFT JOIN`、`GROUP BY`/`HAVING`、`NULL` 比较),写出精确的结果行。
4. **找出扇出。** 一个查询把 `events` 同时连接到 `bookings` 和 `reviews`,并报告 `SUM(qty)`。解释为什么这个和是错的,并重写查询。
5. **选择索引。** 针对六个查询的列表,提出最小的索引集合,并说明每个索引服务于哪些查询。
6. **读懂计划。** 给定三份 `EXPLAIN ANALYZE` 输出,找出每份的瓶颈并提出修复。
7. **说出异常名称。** 针对两个事务的五种交错描述,说出异常名称(如果有的话),并给出能防止它的 Postgres 最弱隔离级别。
8. ★ **修复竞态。** 给定一个 AI 编写的 `transfer(from, to, amount)` 函数,它先读取两个余额再写入两个余额,解释其中两个不同的并发缺陷(包括死锁风险,即两个事务各自永远等待对方持有的锁),并修复它们。
9. ★ **规划迁移。** 在一张 5000 万行的表上,以零停机(服务全程持续响应)的方式把 `bookings.qty` 重命名为 `bookings.quantity`。写出扩展/收缩的步骤和部署顺序。
10. ★ **用 SQL 还是不用?** 针对三个所描述的系统(聊天应用的消息历史、电商订单系统、点击流分析管道),选择一种存储类型,并根据访问模式和一致性需求论证这一选择。

## 关键要点

- 数据比代码活得更久。谨慎设计模式,并用约束强制保证不变量。
- 批判性地阅读 SQL:连接类型、`NULL` 处理和扇出是产生悄然错误结果的常见来源。
- 索引以写入代价把 O(n) 的扫描变成 O(log n) 的查找。要在接近真实的规模下用 `EXPLAIN` 验证。
- “它在事务里”不是安全论据。要说出异常以及防止它的机制。
- 应用代码中先检查后写入,是 AI 生成的最常见的数据库缺陷。使用原子更新、锁、约束,或带重试的可串行化隔离。
- 迁移必须与部署期间仍在运行的代码向后兼容。
- 默认使用关系型。只为具体的、说得出名字的访问模式选择其他存储。

## 延伸阅读

- Martin Kleppmann, *Designing Data-Intensive Applications* (2017). 第 2、3 和 7 章(数据模型、存储与索引、事务)。第二版正在编写中;请使用最新可用的版本。
- PostgreSQL 文档:[Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html) 和 [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)。
- Markus Winand, [*Use The Index, Luke*](https://use-the-index-luke.com/). 关于 SQL 索引的最佳实用指南。
- Hal Berenson et al., "A Critique of ANSI SQL Isolation Levels" (1995). 定义这些异常的经典论文。
- Alex DeBrie, *The DynamoDB Book* (2020). 用于了解以访问模式优先的 NoSQL 设计有何不同。

# Схема бази даних «Кінотеатр»

База даних для продажу квитків у кінотеатрі: зали, фільми, сеанси, глядачі, бронювання, квитки та оплати.
СУБД — PostgreSQL, 7 таблиць, схема у третій нормальній формі (3НФ).

## 1. ER-діаграма

```mermaid
erDiagram
    HALL ||--o{ SCREENING : "має"
    MOVIE ||--o{ SCREENING : "показують на"
    CUSTOMER ||--o{ BOOKING : "робить"
    BOOKING ||--|{ TICKET : "містить"
    SCREENING ||--o{ TICKET : "продано на"
    BOOKING ||--o| PAYMENT : "оплачується"

    HALL {
        serial hall_id PK
        varchar name UK "NOT NULL"
        smallint rows_count "> 0"
        smallint seats_per_row "> 0"
    }
    MOVIE {
        serial movie_id PK
        varchar title "NOT NULL"
        smallint duration_min "> 0"
        timestamp updated_at "NOT NULL"
        timestamp deleted_at "NULL = у прокаті"
    }
    SCREENING {
        serial screening_id PK
        int movie_id FK
        int hall_id FK
        timestamp starts_at "UNIQUE разом з hall_id"
        numeric price "> 0"
    }
    CUSTOMER {
        serial customer_id PK
        varchar full_name "NOT NULL"
        varchar email UK "NOT NULL"
        timestamp created_at "NOT NULL"
    }
    BOOKING {
        serial booking_id PK
        int customer_id FK
        varchar status "pending / paid"
        int version "оптимістичне блокування"
        timestamp created_at "NOT NULL"
    }
    TICKET {
        serial ticket_id PK
        int booking_id FK "ON DELETE CASCADE"
        int screening_id FK
        smallint row_num "> 0"
        smallint seat_num "> 0"
        numeric price "> 0"
    }
    PAYMENT {
        serial payment_id PK
        int booking_id FK, UK
        numeric amount "> 0"
        varchar method "cash / card"
        timestamp paid_at "NOT NULL"
    }
```

Позначення: `||` — рівно один, `o{` — нуль або багато, `|{` — один або багато, `o|` — нуль або один.

## 2. Опис таблиць

Усі стовпці типу `TIMESTAMP` Prisma створює як `TIMESTAMP(3)`: дата й час з точністю до мілісекунд.

### Таблиця: `hall`

Призначення: зали кінотеатру та їхня місткість.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| hall_id | SERIAL | PRIMARY KEY | Ідентифікатор залу |
| name | VARCHAR(50) | NOT NULL, UNIQUE | Назва залу («Зал 1») |
| rows_count | SMALLINT | NOT NULL, CHECK (rows_count > 0) | Кількість рядів |
| seats_per_row | SMALLINT | NOT NULL, CHECK (seats_per_row > 0) | Кількість місць у ряду |

Зв'язки:
- Один-до-багатьох з `screening` (у залі багато сеансів).

### Таблиця: `movie`

Призначення: фільми, які показує кінотеатр. Підтримує м'яке видалення.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| movie_id | SERIAL | PRIMARY KEY | Ідентифікатор фільму |
| title | VARCHAR(200) | NOT NULL | Назва фільму |
| duration_min | SMALLINT | NOT NULL, CHECK (duration_min > 0) | Тривалість у хвилинах |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT now() | Час останньої зміни |
| deleted_at | TIMESTAMP | NULL | Мітка м'якого видалення: фільм знято з прокату |

М'яке видалення: фільм не видаляється фізично, а отримує `deleted_at`. Звичайні запити показують лише фільми з `deleted_at IS NULL`, а історія продажів зберігається.

Зв'язки:
- Один-до-багатьох з `screening` (фільм має багато сеансів).

### Таблиця: `screening`

Призначення: сеанси — показ конкретного фільму в конкретному залі в конкретний час.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| screening_id | SERIAL | PRIMARY KEY | Ідентифікатор сеансу |
| movie_id | INTEGER | NOT NULL, FK → movie, ON DELETE RESTRICT | Фільм |
| hall_id | INTEGER | NOT NULL, FK → hall, ON DELETE RESTRICT | Зал |
| starts_at | TIMESTAMP | NOT NULL | Дата й час початку |
| price | NUMERIC(8,2) | NOT NULL, CHECK (price > 0) | Поточна ціна квитка на сеанс |

Додаткові обмеження:
- `UNIQUE (hall_id, starts_at)` — у залі не може бути двох сеансів з однаковим часом початку.

Індекси:
- `idx_screening_starts_at` на `starts_at` — пошук розкладу на дату.

Зв'язки:
- Багато-до-одного з `movie` і `hall`.
- Один-до-багатьох з `ticket`.

### Таблиця: `customer`

Призначення: глядачі, які купують квитки.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| customer_id | SERIAL | PRIMARY KEY | Ідентифікатор глядача |
| full_name | VARCHAR(100) | NOT NULL | Ім'я та прізвище |
| email | VARCHAR(100) | NOT NULL, UNIQUE | Email |
| created_at | TIMESTAMP | NOT NULL, DEFAULT now() | Дата реєстрації |

Зв'язки:
- Один-до-багатьох з `booking`.

### Таблиця: `booking`

Призначення: бронювання («чек»), яке об'єднує квитки однієї покупки.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| booking_id | SERIAL | PRIMARY KEY | Ідентифікатор бронювання |
| customer_id | INTEGER | NOT NULL, FK → customer, ON DELETE RESTRICT | Хто купує |
| status | VARCHAR(10) | NOT NULL, DEFAULT 'pending', CHECK (status IN ('pending', 'paid')) | Очікує оплати / оплачено |
| version | INTEGER | NOT NULL, DEFAULT 0 | Номер версії рядка для оптимістичного блокування |
| created_at | TIMESTAMP | NOT NULL, DEFAULT now() | Час створення |

Індекси:
- `idx_booking_customer_id` на `customer_id` — історія бронювань глядача.

Зв'язки:
- Багато-до-одного з `customer`.
- Один-до-багатьох з `ticket` (ON DELETE CASCADE).
- Один-до-нуля-або-одного з `payment`.

### Таблиця: `ticket`

Призначення: квитки — одне місце на один сеанс.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| ticket_id | SERIAL | PRIMARY KEY | Ідентифікатор квитка |
| booking_id | INTEGER | NOT NULL, FK → booking, ON DELETE CASCADE | Бронювання, до якого належить квиток |
| screening_id | INTEGER | NOT NULL, FK → screening, ON DELETE RESTRICT | Сеанс |
| row_num | SMALLINT | NOT NULL, CHECK (row_num > 0) | Ряд |
| seat_num | SMALLINT | NOT NULL, CHECK (seat_num > 0) | Місце в ряду |
| price | NUMERIC(8,2) | NOT NULL, CHECK (price > 0) | Ціна на момент продажу |

Додаткові обмеження:
- `UNIQUE (screening_id, row_num, seat_num)` — одне місце на сеанс можна продати лише раз.

Індекси:
- `idx_ticket_booking_id` на `booking_id` — квитки бронювання (JOIN і каскадне видалення).

Зв'язки:
- Багато-до-одного з `booking` і `screening`.

### Таблиця: `payment`

Призначення: оплата бронювання.

| Стовпець | Тип | Обмеження | Опис |
|---|---|---|---|
| payment_id | SERIAL | PRIMARY KEY | Ідентифікатор оплати |
| booking_id | INTEGER | NOT NULL, UNIQUE, FK → booking, ON DELETE RESTRICT | Оплачене бронювання |
| amount | NUMERIC(8,2) | NOT NULL, CHECK (amount > 0) | Сплачена сума |
| method | VARCHAR(10) | NOT NULL, CHECK (method IN ('cash', 'card')) | Спосіб оплати |
| paid_at | TIMESTAMP | NOT NULL, DEFAULT now() | Час оплати |

Зв'язки:
- Один-до-одного з `booking` (UNIQUE на `booking_id`: на бронювання не більше однієї оплати).

## 3. Зв'язки

| Зв'язок | Тип | Зовнішній ключ | ON DELETE | Пояснення |
|---|---|---|---|---|
| hall → screening | 1 : N | `screening.hall_id` | RESTRICT | Не можна видалити зал, у якому є сеанси |
| movie → screening | 1 : N | `screening.movie_id` | RESTRICT | Фільми видаляються лише м'яко |
| customer → booking | 1 : N | `booking.customer_id` | RESTRICT | Історія покупок зберігається |
| booking → ticket | 1 : N | `ticket.booking_id` | CASCADE | Видалення неоплаченого бронювання видаляє його квитки і звільняє місця |
| screening → ticket | 1 : N | `ticket.screening_id` | RESTRICT | Не можна видалити сеанс із проданими квитками |
| booking → payment | 1 : 0..1 | `payment.booking_id` (UNIQUE) | RESTRICT | Оплачене бронювання видалити не можна |

Зв'язок M:N «глядач — сеанс» реалізовано через `booking` і `ticket`.

Для всіх зовнішніх ключів Prisma також задає `ON UPDATE CASCADE`: якщо зміниться первинний ключ батьківського рядка, посилання на нього оновляться автоматично. У цій схемі ключі `SERIAL` ніколи не змінюються, тому на роботу це не впливає.

## 4. Індекси

Створюються автоматично (PRIMARY KEY і UNIQUE):
- PK усіх таблиць;
- `hall(name)`, `customer(email)`, `payment(booking_id)`;
- `screening(hall_id, starts_at)`, `ticket(screening_id, row_num, seat_num)`.

Створені вручну:

| Індекс | Таблиця (стовпці) | Для якого запиту |
|---|---|---|
| `idx_screening_starts_at` | `screening(starts_at)` | Розклад сеансів на дату |
| `idx_booking_customer_id` | `booking(customer_id)` | Історія бронювань глядача |
| `idx_ticket_booking_id` | `ticket(booking_id)` | Квитки бронювання, каскадне видалення |

## 5. Рішення щодо дизайну

### 5.1. Чому така структура

Таблиці виділено з бізнес-правил кінотеатру:
- у кінотеатрі кілька залів із фіксованою кількістю рядів і місць;
- сеанс — це показ фільму в залі в певний час за певну ціну; один фільм має багато сеансів;
- глядач за одну покупку (бронювання) купує один або кілька квитків;
- квиток — одне місце на один сеанс, і одне місце продається лише раз;
- бронювання оплачується однією оплатою.

### 5.2. Нормалізація

**1НФ.** Усі значення атомарні: кожне місце — окремий рядок у `ticket`, а не список у одному полі.

**2НФ.** Усі первинні ключі складаються з одного стовпця, тому часткових залежностей від частини ключа немає.

**3НФ.** Немає транзитивних залежностей: кожен неключовий атрибут залежить лише від ключа.

Функціональні залежності:
- `hall`: hall_id → name, rows_count, seats_per_row; name → hall_id
- `movie`: movie_id → title, duration_min, updated_at, deleted_at
- `screening`: screening_id → movie_id, hall_id, starts_at, price; (hall_id, starts_at) → screening_id
- `customer`: customer_id → full_name, email, created_at; email → customer_id
- `booking`: booking_id → customer_id, status, version, created_at
- `ticket`: ticket_id → booking_id, screening_id, row_num, seat_num, price; (screening_id, row_num, seat_num) → ticket_id
- `payment`: payment_id → booking_id, amount, method, paid_at; booking_id → payment_id

У кожній залежності ліва частина є ключем (PRIMARY KEY або UNIQUE), тому схема в 3НФ.

**Чому `screening_id` зберігається в `ticket`, а не в `booking`.** Якби сеанс був у `booking`, то для захисту від подвійного продажу місця довелося б дублювати `screening_id` ще й у `ticket`. Тоді з'явилася б транзитивна залежність `ticket_id → booking_id → screening_id`. Зберігаючи сеанс лише в `ticket`, ми уникаємо дублювання і можемо задати `UNIQUE (screening_id, row_num, seat_num)` напряму.

**Чому `ticket.price` не порушує 3НФ.** Це ціна на момент продажу (історичний факт), а не копія `screening.price`. Ціну сеансу можуть змінити, а квитки на один сеанс можуть мати різну ціну, тому залежності `screening_id → ticket.price` немає. Так само `payment.amount` — фактично сплачена сума.

### 5.3. Компроміси

- **Немає окремої таблиці місць.** Місця однозначно задаються рядами та місцями залу. Окрема таблиця `seat` додала б восьму таблицю і складність. Перевірка, що ряд і місце існують у залі, виконується в сервісному шарі.
- **Правила, що залежать від інших таблиць, перевіряються в коді.** `CHECK` бачить лише значення одного рядка, тому правила «ряд не більший за кількість рядів залу» та «сума оплати дорівнює сумі цін квитків» перевіряються в сервісі перед записом.
- **Перетин сеансів.** `UNIQUE (hall_id, starts_at)` забороняє лише однаковий час початку, а частковий перетин сеансів (наприклад, 19:00 і 19:30 в одному залі) не перевіряється. Це свідоме спрощення моделі.
- **Видалення.** Фільми видаляються м'яко (`deleted_at`), щоб зберегти історію продажів. Неоплачені бронювання видаляються жорстко, і квитки видаляються каскадно, що звільняє місця.

### 5.4. Стратегія індексування

- PostgreSQL автоматично створює індекси для PRIMARY KEY і UNIQUE, але не для зовнішніх ключів. Тому індекси додано на FK, за якими виконуються JOIN і пошук: `booking(customer_id)`, `ticket(booking_id)`.
- Складений індекс використовується лише тоді, коли пошук починається з його першого стовпця. Індекс `(hall_id, starts_at)` не допомагає шукати лише за датою, тому додано окремий `idx_screening_starts_at`.
- Індекс `(screening_id, row_num, seat_num)` уже прискорює пошук квитків за сеансом, тому окремий індекс на `ticket.screening_id` не потрібен.
- Індекси не створюються на всі стовпці, бо кожен індекс сповільнює вставку й оновлення та займає місце.

### 5.5. Де задані обмеження

- Таблиці, первинні та зовнішні ключі, `UNIQUE` та індекси описані в `prisma/schema.prisma` (`@id`, `@relation`, `@unique`, `@@unique`, `@@index`) і створені міграцією `init`.
- `CHECK`-обмеження Prisma у схемі не підтримує, тому вони додані окремими SQL-міграціями: `add_schedule_checks` (зали, фільми, сеанси) та `add_sales_checks` (бронювання, квитки, оплати).
- Правила, що залежать від інших таблиць (місце існує в залі, сеанс ще не почався, на фільм немає майбутніх сеансів), перевіряються в сервісному шарі.

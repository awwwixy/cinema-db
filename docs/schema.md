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
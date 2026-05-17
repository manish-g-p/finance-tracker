# 💰 Finance Tracker

A full-stack personal finance web app built with **Node.js + Express + MySQL + Vanilla JS**.

## Features
- **Auth** — Register, login, JWT-based sessions (7-day tokens)
- **Transactions** — Add/edit/delete income & expenses with category + account tagging
- **Accounts** — Multiple accounts; balances auto-update on every transaction
- **Categories** — Custom categories with icon + color; seeded defaults on register
- **Dashboard** — Monthly income/expense stats, donut chart (by category), bar chart (6-month trend), recent transactions
- **Filters & Pagination** — Search, filter by type/category/date range, 20 per page

## Tech Stack
| Layer    | Technology              |
|----------|-------------------------|
| Frontend | HTML5, CSS3, Vanilla JS |
| Backend  | Node.js, Express.js     |
| Database | MySQL                   |
| Auth     | JWT + bcrypt            |
| Charts   | Chart.js (CDN)          |

## Quick Start

### 1. Clone & Install
```bash
cd finance-tracker
npm install
```

### 2. Create MySQL database
```sql
CREATE DATABASE finance_tracker;
```
Then run the schema:
```bash
mysql -u root -p finance_tracker < db/schema.sql
```

### 3. Configure environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials and a JWT secret
```

### 4. Run
```bash
npm run dev        # development (nodemon)
npm start          # production
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure
```
finance-tracker/
├── server.js              # Express entry point
├── .env                   # Environment variables
├── db/
│   ├── connection.js      # MySQL connection pool
│   └── schema.sql         # Database schema + seed
├── middleware/
│   └── auth.js            # JWT verification
├── routes/
│   ├── auth.js            # Register, login, /me
│   ├── transactions.js    # CRUD + balance management
│   ├── categories.js      # CRUD
│   ├── accounts.js        # CRUD
│   └── dashboard.js       # Aggregation queries
└── public/                # Frontend (served as static)
    ├── index.html         # Main app (dashboard, transactions, accounts, categories)
    ├── login.html
    ├── register.html
    ├── css/
    │   ├── app.css
    │   └── auth.css
    └── js/
        └── api.js         # Shared fetch wrapper
```

## API Reference
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login, get JWT |
| GET  | /api/auth/me | Get current user |
| GET  | /api/dashboard/summary | Dashboard stats (month/year params) |
| GET  | /api/transactions | List (paginated, filterable) |
| POST | /api/transactions | Create |
| PUT  | /api/transactions/:id | Update |
| DELETE | /api/transactions/:id | Delete |
| GET/POST/PUT/DELETE | /api/accounts | Account CRUD |
| GET/POST/PUT/DELETE | /api/categories | Category CRUD |

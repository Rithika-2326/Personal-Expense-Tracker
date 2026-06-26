# 💸 ExpenseWise — Personal Expense Tracker & Budget Management System

A **full-stack web application** for personal finance management built with Java Spring Boot, MySQL, and HTML/CSS/JavaScript.

---

## 📸 Project Overview

ExpenseWise helps users:
- Track income and expenses across 10 categories
- Set monthly budgets per category with real-time alerts
- Visualize spending with interactive charts (Pie, Bar, Line)
- Export transaction history to CSV and Excel
- Manage profiles with dark/light mode support

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3 (Custom Design System), Vanilla JavaScript |
| **Charts** | Chart.js 4.4 |
| **Icons** | Font Awesome 6 |
| **Backend** | Java 17 + Spring Boot 3.2 |
| **Authentication** | JWT (JJWT 0.11) + BCrypt |
| **Database** | MySQL 8 + Spring Data JPA + Hibernate |
| **Export** | Apache POI (Excel) + OpenCSV (CSV) |
| **Build** | Maven |

---

## 📁 Project Structure

```
Personal Expense Tracker/
├── backend/                    # Spring Boot Application
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/expensetracker/
│       │   ├── config/          # Security, CORS
│       │   ├── controller/      # REST Controllers
│       │   ├── dto/             # Data Transfer Objects
│       │   ├── exception/       # Error handling
│       │   ├── model/           # JPA Entities
│       │   ├── repository/      # Spring Data JPA
│       │   ├── security/        # JWT Filter & Utils
│       │   └── service/         # Business Logic
│       └── resources/
│           └── application.properties
│
└── frontend/                   # Static HTML/JS/CSS
    ├── index.html              # Home / Landing
    ├── about.html              # About page
    ├── login.html              # Login
    ├── register.html           # Registration
    ├── dashboard.html          # Main dashboard
    ├── transactions.html       # Transaction history
    ├── add-transaction.html    # Add/Edit transaction
    ├── budgets.html            # Budget management
    ├── reports.html            # Reports & Analytics
    ├── profile.html            # User profile
    ├── settings.html           # Settings
    ├── css/
    │   └── style.css           # Global design system
    └── js/
        ├── utils.js            # Shared helpers
        ├── auth.js             # Login/Register
        ├── dashboard.js        # Dashboard
        ├── transactions.js     # Transaction CRUD
        ├── add-transaction.js  # Add/Edit form
        ├── budgets.js          # Budget management
        ├── reports.js          # Chart.js reports
        ├── profile.js          # Profile
        └── settings.js         # Settings
```

---

## ⚙️ Setup & Installation

### Prerequisites

| Requirement | Version |
|---|---|
| Java JDK | 17 or higher |
| Apache Maven | 3.8+ |
| MySQL Server | 8.0+ |

---

### Step 1: MySQL Database Setup

1. Start your MySQL server
2. Open MySQL Workbench or the MySQL CLI
3. Run the following command — Spring Boot will auto-create all tables:

```sql
CREATE DATABASE IF NOT EXISTS expense_tracker;
```

The `application.properties` uses `spring.jpa.hibernate.ddl-auto=update` so tables are created automatically on first run.

---

### Step 2: Configure Database Password

Open `backend/src/main/resources/application.properties` and update:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/expense_tracker?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD    # ← Change this!
```

---

### Step 3: Run the Backend

```powershell
# Navigate to backend folder
cd "c:\Users\kanim\OneDrive\Documents\Personal Expense Tracker\backend"

# Build and run with Maven
mvn spring-boot:run
```

You should see:
```
========================================
  Personal Expense Tracker Started!
  API Base URL: http://localhost:8080/api
========================================
```

**Build only (no run):**
```powershell
mvn clean package -DskipTests
java -jar target/expense-tracker-1.0.0.jar
```

---

### Step 4: Open the Frontend

Open `frontend/index.html` in your browser, or use a Live Server extension in VS Code:

1. Install **Live Server** extension in VS Code
2. Right-click `frontend/index.html` → **Open with Live Server**

> **Note:** The frontend calls `http://localhost:8080/api`. Make sure the backend is running before using any authenticated pages.

---

## 🔌 REST API Endpoints

### Authentication (Public)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |

**Login Request:**
```json
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "yourpassword"
}
```

**Login Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "type": "Bearer",
  "id": 1,
  "name": "John Doe",
  "email": "user@example.com",
  "role": "USER"
}
```

### Transactions (JWT Required)

| Method | Endpoint | Params | Description |
|---|---|---|---|
| GET | `/api/transactions` | page, size, keyword, category, type, startDate, endDate, sortBy, sortDir | Paginated list with filters |
| GET | `/api/transactions/{id}` | — | Single transaction |
| POST | `/api/transactions` | body: TransactionDTO | Create |
| PUT | `/api/transactions/{id}` | body: TransactionDTO | Update |
| DELETE | `/api/transactions/{id}` | — | Delete |

### Budgets (JWT Required)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/budgets?month=6&year=2024` | List with spending status |
| GET | `/api/budgets/alerts` | Only 80%+ threshold budgets |
| POST | `/api/budgets` | Create budget |
| PUT | `/api/budgets/{id}` | Update budget |
| DELETE | `/api/budgets/{id}` | Delete budget |

### Dashboard & Reports (JWT Required)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard` | Full dashboard metrics |
| GET | `/api/reports/monthly?year=2024` | Monthly income/expense by month |
| GET | `/api/reports/category?month=6&year=2024` | Category breakdown |
| GET | `/api/reports/export/csv` | Download CSV |
| GET | `/api/reports/export/excel` | Download Excel |

### User Profile (JWT Required)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/profile` | Get profile |
| PUT | `/api/users/profile` | Update name, phone, currency |
| POST | `/api/users/change-password` | Change password |

---

## 🗃️ Database Schema

Tables are **auto-created by Hibernate** on first run. Schema:

```sql
-- Users
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('USER', 'ADMIN') DEFAULT 'USER',
    phone VARCHAR(20),
    currency VARCHAR(10) DEFAULT 'INR',
    created_at DATETIME
);

-- Transactions
CREATE TABLE transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    transaction_type ENUM('INCOME', 'EXPENSE') NOT NULL,
    category ENUM('FOOD','TRAVEL','SHOPPING','BILLS','HEALTH','EDUCATION','ENTERTAINMENT','SALARY','INVESTMENT','OTHER') NOT NULL,
    description VARCHAR(500),
    transaction_date DATE NOT NULL,
    created_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Budgets
CREATE TABLE budgets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    category ENUM('FOOD','TRAVEL','SHOPPING','BILLS','HEALTH','EDUCATION','ENTERTAINMENT','SALARY','INVESTMENT','OTHER') NOT NULL,
    budget_amount DECIMAL(15,2) NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    created_at DATETIME,
    UNIQUE KEY unique_budget (user_id, category, month, year),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## 🔐 Security

- **Passwords**: BCrypt with strength factor 10
- **Tokens**: JWT (HS256), 24-hour expiry, stored in `localStorage`
- **Ownership**: Every transaction and budget validates `user_id` ownership before modification
- **CORS**: Configured to allow frontend origin (update for production)
- **Validation**: `@Valid` + Jakarta Validation on all request bodies

---

## 📊 Features Summary

### Pages
1. **Home** (`index.html`) — Landing page with hero + features
2. **About** (`about.html`) — Tech stack + API docs
3. **Login** (`login.html`) — JWT authentication
4. **Register** (`register.html`) — User registration + password strength
5. **Dashboard** (`dashboard.html`) — Stats, charts, alerts, recent transactions
6. **Transactions** (`transactions.html`) — Full CRUD with filters, sort, pagination
7. **Add Transaction** (`add-transaction.html`) — Income/Expense form
8. **Budget Management** (`budgets.html`) — Monthly budgets with progress bars
9. **Reports** (`reports.html`) — Pie, Bar, Line charts + category table
10. **Profile** (`profile.html`) — Edit profile + change password
11. **Settings** (`settings.html`) — Theme, currency, preferences

### Budget Alerts
- **⚠️ Warning**: Category spending ≥ 80% of budget
- **🚨 Critical**: Category spending ≥ 100% of budget (exceeded)
- Displayed as banners on Dashboard and Budget pages

---

## 🔧 Development Notes

- Backend runs on **port 8080** by default
- JWT secret is in `application.properties` — change before production
- `ddl-auto=update` auto-creates/updates schema — change to `validate` in production
- CORS is configured to allow all origins for development — restrict in production

---

## 👨‍💻 Author

**ExpenseWise** — Personal Expense Tracker & Budget Management System  
Built with ❤️ using Spring Boot, MySQL, Chart.js, and Vanilla CSS  
© 2024 — Personal Portfolio / College Project

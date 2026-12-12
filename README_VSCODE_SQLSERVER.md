# Global Flight Route Intelligence System (GRIS)
## Visual Studio Code + Microsoft SQL Server (SSMS) + PHP Setup Guide

This project is structured to open and run directly in **Visual Studio Code (VS Code)** with a **Microsoft SQL Server (SSMS)** database connected via a **PHP (`PDO_SQLSRV`)** backend—without XAMPP, phpMyAdmin, MySQL, or Antigravity.

---

## 1. Complete VS Code Folder Structure

```text
global-flight-route-intelligence-system/
├── .vscode/
│   ├── extensions.json                  # Recommended VS Code extensions (PHP, SQL Server, ESLint)
│   └── tasks.json                       # One-click VS Code tasks to run PHP backend & frontend
├── sql-server/                          # Microsoft SQL Server T-SQL scripts for SSMS
│   ├── 01_create_database_and_tables.sql  # Creates GRIS_FlightDB + 10 tables, PKs, FKs, constraints
│   ├── 02_insert_sample_data.sql          # Inserts users, countries, airports, routes, flights, bookings
│   └── 03_ssms_demo_queries.sql           # Ready-to-run SELECT, JOIN, UPDATE, DELETE queries for SSMS
├── php-backend/                         # PHP backend connected to SQL Server (PDO_SQLSRV)
│   ├── config/
│   │   └── database.php                 # Separate PDO_SQLSRV SQL Server connection & helpers
│   ├── api/
│   │   ├── auth.php                     # User registration, login, and profile session endpoint
│   │   ├── airports.php                 # Fetch airports & countries from SQL Server
│   │   ├── flights.php                  # Fetch/search flights & save search logs
│   │   ├── bookings.php                 # Create booking + payment + ticket, list & cancel bookings
│   │   └── admin_flights.php            # Admin summary & Add / Update / Delete flights
│   └── router.php                       # Built-in PHP server router (php -S)
├── src/                                 # Frontend UI (React, TypeScript, Tailwind CSS, Three.js)
│   ├── components/
│   │   ├── Admin/AdminFlightsView.tsx   # Admin fleet management & reservation ledger
│   │   ├── Auth/AuthModal.tsx           # Passenger & Admin sign-in / registration modal
│   │   ├── Bookings/FlightBookingView.tsx # Ticket checkout, payments, e-tickets, cancellations
│   │   ├── Controls/BottomDock.tsx      # 3D globe layer & rotation controls
│   │   ├── FlightTracker/               # Live search, 2D vector radar, telemetry & add flight modal
│   │   ├── Globe3D/GlobeView.tsx        # 3D Earth globe with animated aircraft & sea routes
│   │   ├── Navigation/TopBar.tsx        # Main navigation header
│   │   └── Schedules/AirlinesSchedulesView.tsx # Airlines timetable & airport hub directory
│   ├── services/
│   │   ├── apiClient.ts                 # Frontend HTTP client calling /api/*.php
│   │   └── flightDatabase.ts            # Flight telemetry engine & API synchronization
│   ├── types/flight.ts                  # TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── vite.config.ts
└── .env.example
```

---

## 2. Step-by-Step Setup in SQL Server Management Studio (SSMS)

1. Open **Microsoft SQL Server Management Studio (SSMS)** and connect to your local SQL Server instance (for example: `localhost\SQLEXPRESS`, `localhost`, or `(localdb)\MSSQLLocalDB`).
2. Open and execute **`sql-server/01_create_database_and_tables.sql`**:
   - Creates `GRIS_FlightDB`.
   - Creates all 10 relational tables (`users`, `countries`, `airports`, `flight_routes`, `flights`, `tracking_logs`, `user_flight_queries`, `bookings`, `payments`, `tickets`) with Primary Keys (`PRIMARY KEY`), Foreign Keys (`FOREIGN KEY`), `UNIQUE` constraints, and `CHECK` constraints.
3. Open and execute **`sql-server/02_insert_sample_data.sql`**:
   - Populates 13 countries, 14 international airports, 9 flight routes, 9 active flights with ticket prices & seat inventory, sample users, bookings, payments, e-tickets, and search history.
4. To inspect tables, relationships, or run queries during a demo in SSMS:
   - Expand **`Databases -> GRIS_FlightDB -> Tables`** in SSMS Object Explorer.
   - Right-click **`Database Diagrams -> New Database Diagram`** and add all tables to visualize every Foreign Key relationship.
   - Open **`sql-server/03_ssms_demo_queries.sql`** to run `SELECT`, multi-table `INNER JOIN` / `LEFT JOIN`, `GROUP BY`, `UPDATE`, and `DELETE` queries directly against your live tables.

---

## 3. Configure PHP + Microsoft SQL Server Drivers (No XAMPP)

1. Install **PHP 8.2+ (NTS or TS for Windows)** and **Microsoft ODBC Driver 18 for SQL Server** (or ODBC Driver 17).
2. Download the official **Microsoft Drivers for PHP for SQL Server** (`php_sqlsrv` and `php_pdo_sqlsrv` `.dll` files matching your PHP version) and place them inside your PHP `ext/` folder.
3. Open your `php.ini` file and enable both extensions:
   ```ini
   extension=php_sqlsrv_82_ts_x64.dll
   extension=php_pdo_sqlsrv_82_ts_x64.dll
   ```
   *(Adjust the filename to match your downloaded PHP version.)*
4. Verify PHP sees SQL Server drivers in VS Code Terminal:
   ```bash
   php -m | findstr sqlsrv
   ```
   You should see `pdo_sqlsrv` and `sqlsrv`.
5. Open **`php-backend/config/database.php`** and verify the connection constants match your SSMS server name:
   ```php
   define('DB_SERVER', getenv('MSSQL_SERVER') ?: 'localhost\\SQLEXPRESS');
   define('DB_NAME',   getenv('MSSQL_DATABASE') ?: 'GRIS_FlightDB');
   define('DB_USER',   getenv('MSSQL_USER') ?: ''); // Leave blank for Windows Authentication
   define('DB_PASS',   getenv('MSSQL_PASS') ?: '');
   ```

---

## 4. Run the Project in Visual Studio Code

1. Open the project folder in **VS Code** (`File -> Open Folder...`).
2. Install frontend dependencies once:
   ```bash
   npm install
   ```
3. Build the production UI into `dist/` so PHP can serve the full application on a single server, **OR** run PHP + Vite side-by-side:

   ### Option A — Single Command Production Run (PHP serves both UI + SQL Server API)
   ```bash
   npm run build
   php -S localhost:8000 php-backend/router.php
   ```
   Open **http://localhost:8000** in your browser.

   ### Option B — Live Development Mode (Two VS Code Terminals)
   - **Terminal 1 (PHP + SQL Server Backend):**
     ```bash
     php -S localhost:8000 php-backend/router.php
     ```
   - **Terminal 2 (Vite Frontend with `/api` proxy to PHP):**
     Create a `.env` file (copied from `.env.example`) containing:
     ```env
     PHP_BACKEND_URL=http://127.0.0.1:8000
     ```
     Then start Vite:
     ```bash
     npx vite --port 3000
     ```
     Open **http://localhost:3000** in your browser. Every registration, login, search, ticket booking, payment, cancellation, and admin flight update executes live against your **SQL Server (`GRIS_FlightDB`)** database.

---

## 5. Demo Accounts (Seeded in `02_insert_sample_data.sql`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Airline Admin** | `admin@gris-air.com` | `Admin@123` |
| **Passenger** | `passenger@gris-air.com` | `Pass@123` |

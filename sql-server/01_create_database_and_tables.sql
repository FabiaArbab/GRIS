-- ============================================================================
-- GLOBAL FLIGHT ROUTE INTELLIGENCE SYSTEM (GRIS)
-- Microsoft SQL Server (T-SQL / SSMS) - Database & Schema Creation Script
-- ============================================================================
-- Execute this script in SQL Server Management Studio (SSMS) first.
-- ============================================================================

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'GRIS_FlightDB')
BEGIN
    CREATE DATABASE GRIS_FlightDB;
END
GO

USE GRIS_FlightDB;
GO

-- Drop existing tables in reverse dependency order if re-running cleanly
IF OBJECT_ID('dbo.tickets', 'U') IS NOT NULL DROP TABLE dbo.tickets;
IF OBJECT_ID('dbo.payments', 'U') IS NOT NULL DROP TABLE dbo.payments;
IF OBJECT_ID('dbo.bookings', 'U') IS NOT NULL DROP TABLE dbo.bookings;
IF OBJECT_ID('dbo.user_flight_queries', 'U') IS NOT NULL DROP TABLE dbo.user_flight_queries;
IF OBJECT_ID('dbo.tracking_logs', 'U') IS NOT NULL DROP TABLE dbo.tracking_logs;
IF OBJECT_ID('dbo.flights', 'U') IS NOT NULL DROP TABLE dbo.flights;
IF OBJECT_ID('dbo.flight_routes', 'U') IS NOT NULL DROP TABLE dbo.flight_routes;
IF OBJECT_ID('dbo.airports', 'U') IS NOT NULL DROP TABLE dbo.airports;
IF OBJECT_ID('dbo.countries', 'U') IS NOT NULL DROP TABLE dbo.countries;
IF OBJECT_ID('dbo.users', 'U') IS NOT NULL DROP TABLE dbo.users;
GO

-- ============================================================================
-- 1. USERS TABLE (Passengers & Administrators)
-- ============================================================================
CREATE TABLE dbo.users (
    user_id       INT IDENTITY(1,1) NOT NULL,
    full_name     NVARCHAR(120)     NOT NULL,
    email         NVARCHAR(150)     NOT NULL,
    password_hash NVARCHAR(255)     NOT NULL,
    phone         NVARCHAR(30)      NULL,
    role          NVARCHAR(20)      NOT NULL CONSTRAINT DF_users_role DEFAULT N'PASSENGER',
    created_at    DATETIME2         NOT NULL CONSTRAINT DF_users_created DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_users PRIMARY KEY (user_id),
    CONSTRAINT UQ_users_email UNIQUE (email),
    CONSTRAINT CHK_users_role CHECK (role IN (N'PASSENGER', N'ADMIN'))
);
GO

-- ============================================================================
-- 2. COUNTRIES TABLE
-- ============================================================================
CREATE TABLE dbo.countries (
    country_code CHAR(2)       NOT NULL,
    country_name NVARCHAR(100) NOT NULL,
    continent    NVARCHAR(50)  NOT NULL,
    created_at   DATETIME2     NOT NULL CONSTRAINT DF_countries_created DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_countries PRIMARY KEY (country_code),
    CONSTRAINT UQ_countries_name UNIQUE (country_name)
);
GO

-- ============================================================================
-- 3. AIRPORTS TABLE
-- ============================================================================
CREATE TABLE dbo.airports (
    airport_id   INT IDENTITY(1,1) NOT NULL,
    iata_code    CHAR(3)           NOT NULL,
    icao_code    CHAR(4)           NOT NULL,
    airport_name NVARCHAR(150)     NOT NULL,
    city         NVARCHAR(100)     NOT NULL,
    country_code CHAR(2)           NOT NULL,
    latitude     DECIMAL(9,6)      NOT NULL,
    longitude    DECIMAL(9,6)      NOT NULL,
    elevation_ft INT               NOT NULL CONSTRAINT DF_airports_elev DEFAULT 0,
    timezone     NVARCHAR(60)      NOT NULL,

    CONSTRAINT PK_airports PRIMARY KEY (airport_id),
    CONSTRAINT UQ_airports_iata UNIQUE (iata_code),
    CONSTRAINT UQ_airports_icao UNIQUE (icao_code),
    CONSTRAINT FK_airports_country FOREIGN KEY (country_code)
        REFERENCES dbo.countries(country_code)
        ON UPDATE CASCADE
        ON DELETE NO ACTION,
    CONSTRAINT CHK_airports_lat CHECK (latitude BETWEEN -90.000000 AND 90.000000),
    CONSTRAINT CHK_airports_lon CHECK (longitude BETWEEN -180.000000 AND 180.000000)
);
GO

-- ============================================================================
-- 4. FLIGHT ROUTES TABLE
-- ============================================================================
CREATE TABLE dbo.flight_routes (
    route_id                 INT IDENTITY(1,1) NOT NULL,
    route_code               NVARCHAR(32)      NOT NULL,
    origin_airport_id        INT               NOT NULL,
    destination_airport_id   INT               NOT NULL,
    distance_km              DECIMAL(9,2)      NOT NULL,
    distance_miles           DECIMAL(9,2)      NOT NULL,
    typical_duration_minutes INT               NOT NULL,
    is_active                BIT               NOT NULL CONSTRAINT DF_routes_active DEFAULT 1,

    CONSTRAINT PK_flight_routes PRIMARY KEY (route_id),
    CONSTRAINT UQ_flight_routes_code UNIQUE (route_code),
    CONSTRAINT FK_routes_origin FOREIGN KEY (origin_airport_id)
        REFERENCES dbo.airports(airport_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT FK_routes_destination FOREIGN KEY (destination_airport_id)
        REFERENCES dbo.airports(airport_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT CHK_routes_diff_airports CHECK (origin_airport_id <> destination_airport_id),
    CONSTRAINT CHK_routes_distance CHECK (distance_km > 0 AND distance_miles > 0),
    CONSTRAINT CHK_routes_duration CHECK (typical_duration_minutes > 0)
);
GO

-- ============================================================================
-- 5. FLIGHTS TABLE
-- ============================================================================
CREATE TABLE dbo.flights (
    flight_id                  INT IDENTITY(1,1) NOT NULL,
    flight_number              NVARCHAR(12)      NOT NULL,
    airline                    NVARCHAR(120)     NOT NULL,
    airline_code               NVARCHAR(10)      NOT NULL,
    aircraft_type              NVARCHAR(80)      NOT NULL,
    registration               NVARCHAR(20)      NOT NULL,
    route_id                   INT               NOT NULL,
    origin_airport_id          INT               NOT NULL,
    destination_airport_id     INT               NOT NULL,
    status                     NVARCHAR(20)      NOT NULL CONSTRAINT DF_flights_status DEFAULT N'IN_FLIGHT',
    ticket_price_usd           DECIMAL(10,2)     NOT NULL CONSTRAINT DF_flights_price DEFAULT 450.00,
    total_seats                INT               NOT NULL CONSTRAINT DF_flights_total_seats DEFAULT 240,
    available_seats            INT               NOT NULL CONSTRAINT DF_flights_avail_seats DEFAULT 180,
    progress_percent           DECIMAL(5,2)      NOT NULL CONSTRAINT DF_flights_progress DEFAULT 0.00,
    current_latitude           DECIMAL(9,6)      NOT NULL,
    current_longitude          DECIMAL(9,6)      NOT NULL,
    current_altitude_ft        INT               NOT NULL CONSTRAINT DF_flights_alt DEFAULT 35000,
    current_speed_kts          INT               NOT NULL CONSTRAINT DF_flights_spd DEFAULT 480,
    current_heading_deg        INT               NOT NULL CONSTRAINT DF_flights_hdg DEFAULT 0,
    distance_covered_km        DECIMAL(9,2)      NOT NULL CONSTRAINT DF_flights_cov DEFAULT 0.00,
    distance_remaining_km      DECIMAL(9,2)      NOT NULL CONSTRAINT DF_flights_rem DEFAULT 0.00,
    departure_time             DATETIME2         NOT NULL,
    arrival_time               DATETIME2         NOT NULL,
    terminal_departure         NVARCHAR(40)      NULL,
    gate_departure             NVARCHAR(20)      NULL,
    terminal_arrival           NVARCHAR(40)      NULL,
    gate_arrival               NVARCHAR(20)      NULL,
    baggage_belt               NVARCHAR(20)      NULL,
    updated_at                 DATETIME2         NOT NULL CONSTRAINT DF_flights_updated DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_flights PRIMARY KEY (flight_id),
    CONSTRAINT UQ_flights_number UNIQUE (flight_number),
    CONSTRAINT FK_flights_route FOREIGN KEY (route_id)
        REFERENCES dbo.flight_routes(route_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT FK_flights_origin FOREIGN KEY (origin_airport_id)
        REFERENCES dbo.airports(airport_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT FK_flights_destination FOREIGN KEY (destination_airport_id)
        REFERENCES dbo.airports(airport_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT CHK_flights_status CHECK (status IN (N'SCHEDULED', N'BOARDING', N'DEPARTED', N'IN_FLIGHT', N'APPROACHING', N'LANDED', N'DELAYED', N'DIVERTED', N'CANCELLED')),
    CONSTRAINT CHK_flights_progress CHECK (progress_percent BETWEEN 0.00 AND 100.00),
    CONSTRAINT CHK_flights_heading CHECK (current_heading_deg BETWEEN 0 AND 360),
    CONSTRAINT CHK_flights_seats CHECK (available_seats >= 0 AND available_seats <= total_seats),
    CONSTRAINT CHK_flights_price CHECK (ticket_price_usd > 0)
);
GO

-- ============================================================================
-- 6. TRACKING LOGS TABLE (Flight Telemetry History)
-- ============================================================================
CREATE TABLE dbo.tracking_logs (
    log_id           BIGINT IDENTITY(1,1) NOT NULL,
    flight_id        INT                  NOT NULL,
    latitude         DECIMAL(9,6)         NOT NULL,
    longitude        DECIMAL(9,6)         NOT NULL,
    altitude_ft      INT                  NOT NULL,
    ground_speed_kts INT                  NOT NULL,
    heading_deg      INT                  NOT NULL,
    recorded_at      DATETIME2            NOT NULL CONSTRAINT DF_tracking_recorded DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_tracking_logs PRIMARY KEY (log_id),
    CONSTRAINT FK_tracking_flight FOREIGN KEY (flight_id)
        REFERENCES dbo.flights(flight_id)
        ON UPDATE NO ACTION
        ON DELETE CASCADE
);
GO

CREATE INDEX IX_tracking_logs_flight_time ON dbo.tracking_logs(flight_id, recorded_at DESC);
GO

-- ============================================================================
-- 7. USER FLIGHT QUERIES TABLE (Search History)
-- ============================================================================
CREATE TABLE dbo.user_flight_queries (
    query_id              INT IDENTITY(1,1) NOT NULL,
    user_id               INT               NULL,
    query_term            NVARCHAR(100)     NOT NULL,
    matched_flight_number NVARCHAR(12)      NULL,
    searched_at           DATETIME2         NOT NULL CONSTRAINT DF_queries_searched DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_user_flight_queries PRIMARY KEY (query_id),
    CONSTRAINT FK_queries_user FOREIGN KEY (user_id)
        REFERENCES dbo.users(user_id)
        ON UPDATE NO ACTION
        ON DELETE SET NULL
);
GO

-- ============================================================================
-- 8. BOOKINGS TABLE
-- ============================================================================
CREATE TABLE dbo.bookings (
    booking_id        INT IDENTITY(1,1) NOT NULL,
    booking_reference NVARCHAR(12)      NOT NULL,
    user_id           INT               NOT NULL,
    flight_id         INT               NOT NULL,
    passenger_name    NVARCHAR(120)     NOT NULL,
    passenger_email   NVARCHAR(150)     NOT NULL,
    passenger_phone   NVARCHAR(30)      NOT NULL,
    passport_number   NVARCHAR(30)      NOT NULL,
    cabin_class       NVARCHAR(20)      NOT NULL CONSTRAINT DF_bookings_cabin DEFAULT N'ECONOMY',
    seat_number       NVARCHAR(6)       NOT NULL,
    passengers_count  INT               NOT NULL CONSTRAINT DF_bookings_pax DEFAULT 1,
    total_amount_usd  DECIMAL(10,2)     NOT NULL,
    booking_status    NVARCHAR(20)      NOT NULL CONSTRAINT DF_bookings_status DEFAULT N'CONFIRMED',
    booked_at         DATETIME2         NOT NULL CONSTRAINT DF_bookings_booked DEFAULT SYSUTCDATETIME(),
    cancelled_at      DATETIME2         NULL,

    CONSTRAINT PK_bookings PRIMARY KEY (booking_id),
    CONSTRAINT UQ_bookings_ref UNIQUE (booking_reference),
    CONSTRAINT FK_bookings_user FOREIGN KEY (user_id)
        REFERENCES dbo.users(user_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT FK_bookings_flight FOREIGN KEY (flight_id)
        REFERENCES dbo.flights(flight_id)
        ON UPDATE NO ACTION
        ON DELETE CASCADE,
    CONSTRAINT CHK_bookings_cabin CHECK (cabin_class IN (N'ECONOMY', N'BUSINESS', N'FIRST_CLASS')),
    CONSTRAINT CHK_bookings_status CHECK (booking_status IN (N'CONFIRMED', N'CANCELLED')),
    CONSTRAINT CHK_bookings_pax CHECK (passengers_count >= 1 AND passengers_count <= 9)
);
GO

-- ============================================================================
-- 9. PAYMENTS TABLE
-- ============================================================================
CREATE TABLE dbo.payments (
    payment_id      INT IDENTITY(1,1) NOT NULL,
    booking_id      INT               NOT NULL,
    transaction_ref NVARCHAR(32)      NOT NULL,
    amount_usd      DECIMAL(10,2)     NOT NULL,
    payment_method  NVARCHAR(30)      NOT NULL,
    card_last_four  CHAR(4)           NULL,
    payment_status  NVARCHAR(20)      NOT NULL CONSTRAINT DF_payments_status DEFAULT N'PAID',
    paid_at         DATETIME2         NOT NULL CONSTRAINT DF_payments_paid DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_payments PRIMARY KEY (payment_id),
    CONSTRAINT UQ_payments_booking UNIQUE (booking_id),
    CONSTRAINT UQ_payments_txref UNIQUE (transaction_ref),
    CONSTRAINT FK_payments_booking FOREIGN KEY (booking_id)
        REFERENCES dbo.bookings(booking_id)
        ON UPDATE NO ACTION
        ON DELETE CASCADE,
    CONSTRAINT CHK_payments_method CHECK (payment_method IN (N'CREDIT_CARD', N'DEBIT_CARD', N'BANK_TRANSFER', N'DIGITAL_WALLET')),
    CONSTRAINT CHK_payments_status CHECK (payment_status IN (N'PAID', N'REFUNDED', N'FAILED'))
);
GO

-- ============================================================================
-- 10. TICKETS TABLE
-- ============================================================================
CREATE TABLE dbo.tickets (
    ticket_id      INT IDENTITY(1,1) NOT NULL,
    booking_id     INT               NOT NULL,
    ticket_number  NVARCHAR(20)      NOT NULL,
    boarding_group NVARCHAR(10)      NOT NULL CONSTRAINT DF_tickets_group DEFAULT N'GROUP B',
    gate           NVARCHAR(20)      NOT NULL,
    terminal       NVARCHAR(40)      NOT NULL,
    ticket_status  NVARCHAR(20)      NOT NULL CONSTRAINT DF_tickets_status DEFAULT N'ACTIVE',
    issued_at      DATETIME2         NOT NULL CONSTRAINT DF_tickets_issued DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_tickets PRIMARY KEY (ticket_id),
    CONSTRAINT UQ_tickets_booking UNIQUE (booking_id),
    CONSTRAINT UQ_tickets_number UNIQUE (ticket_number),
    CONSTRAINT FK_tickets_booking FOREIGN KEY (booking_id)
        REFERENCES dbo.bookings(booking_id)
        ON UPDATE NO ACTION
        ON DELETE CASCADE,
    CONSTRAINT CHK_tickets_status CHECK (ticket_status IN (N'ACTIVE', N'BOARDED', N'VOID'))
);
GO

PRINT 'GRIS_FlightDB tables and constraints created successfully.';
GO

-- ============================================================================
-- GLOBAL FLIGHT ROUTE INTELLIGENCE SYSTEM (GRIS)
-- Microsoft SQL Server (SSMS) - Demonstration Queries (SELECT, JOIN, UPDATE, DELETE)
-- ============================================================================
-- Open and execute individual queries in SSMS to demonstrate live database
-- relationships, joins, transactions, and updates.
-- ============================================================================

USE GRIS_FlightDB;
GO

-- ============================================================================
-- 1. SELECT QUERIES: Inspect All Core Tables
-- ============================================================================
SELECT user_id, full_name, email, phone, role, created_at FROM dbo.users;
SELECT * FROM dbo.countries ORDER BY country_name;
SELECT airport_id, iata_code, icao_code, airport_name, city, country_code, latitude, longitude FROM dbo.airports;
SELECT flight_id, flight_number, airline, aircraft_type, status, ticket_price_usd, available_seats, progress_percent FROM dbo.flights;
SELECT * FROM dbo.bookings ORDER BY booked_at DESC;
SELECT * FROM dbo.payments ORDER BY paid_at DESC;
SELECT * FROM dbo.tickets ORDER BY issued_at DESC;
SELECT TOP 20 * FROM dbo.tracking_logs ORDER BY recorded_at DESC;
GO

-- ============================================================================
-- 2. MULTI-TABLE JOIN QUERY: Full Flight Schedule & International Route Details
-- ============================================================================
SELECT
    f.flight_number,
    f.airline,
    f.aircraft_type,
    f.status,
    orig.iata_code + N' (' + orig.city + N', ' + oc.country_name + N')' AS origin_hub,
    dest.iata_code + N' (' + dest.city + N', ' + dc.country_name + N')' AS destination_hub,
    r.distance_km,
    r.distance_miles,
    f.distance_covered_km,
    f.distance_remaining_km,
    f.progress_percent,
    f.ticket_price_usd,
    f.available_seats,
    f.gate_departure,
    f.terminal_departure
FROM dbo.flights f
INNER JOIN dbo.flight_routes r  ON f.route_id = r.route_id
INNER JOIN dbo.airports orig    ON f.origin_airport_id = orig.airport_id
INNER JOIN dbo.countries oc     ON orig.country_code = oc.country_code
INNER JOIN dbo.airports dest    ON f.destination_airport_id = dest.airport_id
INNER JOIN dbo.countries dc     ON dest.country_code = dc.country_code
ORDER BY f.flight_number;
GO

-- ============================================================================
-- 3. MULTI-TABLE JOIN QUERY: Passenger Bookings, Payments, Tickets & Routes
-- ============================================================================
SELECT
    b.booking_reference,
    u.full_name        AS account_holder,
    b.passenger_name,
    b.passport_number,
    f.flight_number,
    f.airline,
    orig.iata_code + N' -> ' + dest.iata_code AS route,
    b.cabin_class,
    b.seat_number,
    b.total_amount_usd,
    b.booking_status,
    p.transaction_ref,
    p.payment_method,
    p.payment_status,
    t.ticket_number,
    t.ticket_status,
    b.booked_at
FROM dbo.bookings b
INNER JOIN dbo.users u       ON b.user_id = u.user_id
INNER JOIN dbo.flights f     ON b.flight_id = f.flight_id
INNER JOIN dbo.airports orig ON f.origin_airport_id = orig.airport_id
INNER JOIN dbo.airports dest ON f.destination_airport_id = dest.airport_id
LEFT JOIN dbo.payments p     ON b.booking_id = p.booking_id
LEFT JOIN dbo.tickets t      ON b.booking_id = t.booking_id
ORDER BY b.booked_at DESC;
GO

-- ============================================================================
-- 4. AGGREGATE / ANALYTICAL QUERY: Airline Revenue & Seat Occupancy Summary
-- ============================================================================
SELECT
    f.airline,
    COUNT(DISTINCT f.flight_id)                                     AS active_flights,
    COUNT(b.booking_id)                                             AS total_bookings,
    SUM(CASE WHEN b.booking_status = N'CONFIRMED' THEN 1 ELSE 0 END) AS confirmed_bookings,
    SUM(CASE WHEN b.booking_status = N'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_bookings,
    ISNULL(SUM(CASE WHEN p.payment_status = N'PAID' THEN p.amount_usd ELSE 0 END), 0.00) AS net_revenue_usd
FROM dbo.flights f
LEFT JOIN dbo.bookings b ON f.flight_id = b.flight_id
LEFT JOIN dbo.payments p ON b.booking_id = p.booking_id
GROUP BY f.airline
ORDER BY net_revenue_usd DESC;
GO

-- ============================================================================
-- 5. UPDATE QUERY EXAMPLE: Admin Updating Flight Gate & Status
-- ============================================================================
UPDATE dbo.flights
SET
    gate_departure = N'Gate 9',
    status         = N'BOARDING',
    updated_at     = SYSUTCDATETIME()
WHERE flight_number = N'PK302';

SELECT flight_number, status, gate_departure, updated_at
FROM dbo.flights
WHERE flight_number = N'PK302';
GO

-- ============================================================================
-- 6. DELETE QUERY EXAMPLE: Removing Old Search Query Logs
-- ============================================================================
DELETE FROM dbo.user_flight_queries
WHERE searched_at < DATEADD(DAY, -90, SYSUTCDATETIME());
GO

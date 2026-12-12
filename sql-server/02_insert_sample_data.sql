-- ============================================================================
-- GLOBAL FLIGHT ROUTE INTELLIGENCE SYSTEM (GRIS)
-- Microsoft SQL Server (T-SQL / SSMS) - Sample Seed Data
-- ============================================================================
-- Execute AFTER 01_create_database_and_tables.sql in SSMS.
-- ============================================================================

USE GRIS_FlightDB;
GO

-- ============================================================================
-- 1. INSERT SAMPLE USERS (Admin + Passenger Demo Accounts)
-- Passwords for seeded accounts:
--   admin@gris-air.com     -> Admin@123
--   passenger@gris-air.com -> Pass@123
--   sara.khan@example.com  -> Pass@123
-- ============================================================================
INSERT INTO dbo.users (full_name, email, password_hash, phone, role) VALUES
(N'System Administrator', N'admin@gris-air.com',     CONVERT(NVARCHAR(64), HASHBYTES('SHA2_256', 'Admin@123'), 2), N'+92-300-1112233', N'ADMIN'),
(N'Dabeer Mirza',         N'passenger@gris-air.com', CONVERT(NVARCHAR(64), HASHBYTES('SHA2_256', 'Pass@123'),  2), N'+92-321-4455667', N'PASSENGER'),
(N'Sara Khan',            N'sara.khan@example.com',  CONVERT(NVARCHAR(64), HASHBYTES('SHA2_256', 'Pass@123'),  2), N'+971-50-8899001', N'PASSENGER');
GO

-- ============================================================================
-- 2. INSERT COUNTRIES
-- ============================================================================
INSERT INTO dbo.countries (country_code, country_name, continent) VALUES
('PK', N'Pakistan',             N'Asia'),
('AE', N'United Arab Emirates', N'Asia'),
('US', N'United States',        N'North America'),
('GB', N'United Kingdom',       N'Europe'),
('DE', N'Germany',              N'Europe'),
('QA', N'Qatar',                N'Asia'),
('SG', N'Singapore',            N'Asia'),
('FR', N'France',               N'Europe'),
('TR', N'Turkey',               N'Europe/Asia'),
('JP', N'Japan',                N'Asia'),
('AU', N'Australia',            N'Oceania'),
('SA', N'Saudi Arabia',         N'Asia'),
('CA', N'Canada',               N'North America');
GO

-- ============================================================================
-- 3. INSERT AIRPORTS (14 Global Hubs)
-- ============================================================================
INSERT INTO dbo.airports (iata_code, icao_code, airport_name, city, country_code, latitude, longitude, elevation_ft, timezone) VALUES
('KHI', 'OPKC', N'Jinnah International Airport',             N'Karachi',   'PK',  24.906500,   67.160800,  100, N'Asia/Karachi'),
('LHE', 'OPLA', N'Allama Iqbal International Airport',       N'Lahore',    'PK',  31.521600,   74.403600,  712, N'Asia/Karachi'),
('ISB', 'OPIS', N'Islamabad International Airport',          N'Islamabad', 'PK',  33.565100,   72.851700, 1765, N'Asia/Karachi'),
('DXB', 'OMDB', N'Dubai International Airport',              N'Dubai',     'AE',  25.253200,   55.365700,   62, N'Asia/Dubai'),
('DOH', 'OTHH', N'Hamad International Airport',              N'Doha',      'QA',  25.273100,   51.608100,   13, N'Asia/Qatar'),
('LHR', 'EGLL', N'London Heathrow Airport',                  N'London',    'GB',  51.470000,   -0.454300,   83, N'Europe/London'),
('JFK', 'KJFK', N'John F. Kennedy International Airport',    N'New York',  'US',  40.641300,  -73.778100,   13, N'America/New_York'),
('FRA', 'EDDF', N'Frankfurt am Main Airport',                N'Frankfurt', 'DE',  50.037900,    8.562200,  364, N'Europe/Berlin'),
('CDG', 'LFPG', N'Paris Charles de Gaulle Airport',          N'Paris',     'FR',  49.009700,    2.547900,  392, N'Europe/Paris'),
('IST', 'LTFM', N'Istanbul International Airport',           N'Istanbul',  'TR',  41.275300,   28.751900,  325, N'Europe/Istanbul'),
('SIN', 'WSSS', N'Singapore Changi Airport',                 N'Singapore', 'SG',   1.364400,  103.991500,   22, N'Asia/Singapore'),
('HND', 'RJTT', N'Tokyo Haneda International Airport',       N'Tokyo',     'JP',  35.549400,  139.779800,   35, N'Asia/Tokyo'),
('SYD', 'YSSY', N'Sydney Kingsford Smith Airport',           N'Sydney',    'AU', -33.939900,  151.175300,   21, N'Australia/Sydney'),
('RUH', 'OERK', N'King Khalid International Airport',        N'Riyadh',    'SA',  24.957600,   46.698800, 2049, N'Asia/Riyadh');
GO

-- ============================================================================
-- 4. INSERT FLIGHT ROUTES
-- ============================================================================
INSERT INTO dbo.flight_routes (route_code, origin_airport_id, destination_airport_id, distance_km, distance_miles, typical_duration_minutes)
SELECT 'RTE-KHI-LHE', a1.airport_id, a2.airport_id, 1024.00,  636.28, 105 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='KHI' AND a2.iata_code='LHE'
UNION ALL
SELECT 'RTE-KHI-DXB', a1.airport_id, a2.airport_id, 1188.00,  738.19, 130 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='KHI' AND a2.iata_code='DXB'
UNION ALL
SELECT 'RTE-LHR-JFK', a1.airport_id, a2.airport_id, 5541.00, 3443.02, 460 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='LHR' AND a2.iata_code='JFK'
UNION ALL
SELECT 'RTE-FRA-JFK', a1.airport_id, a2.airport_id, 6190.00, 3846.29, 510 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='FRA' AND a2.iata_code='JFK'
UNION ALL
SELECT 'RTE-DOH-LHR', a1.airport_id, a2.airport_id, 5243.00, 3257.85, 425 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='DOH' AND a2.iata_code='LHR'
UNION ALL
SELECT 'RTE-SIN-HND', a1.airport_id, a2.airport_id, 5305.00, 3296.38, 415 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='SIN' AND a2.iata_code='HND'
UNION ALL
SELECT 'RTE-IST-CDG', a1.airport_id, a2.airport_id, 2241.00, 1392.49, 215 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='IST' AND a2.iata_code='CDG'
UNION ALL
SELECT 'RTE-ISB-RUH', a1.airport_id, a2.airport_id, 2714.00, 1686.40, 240 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='ISB' AND a2.iata_code='RUH'
UNION ALL
SELECT 'RTE-DXB-SYD', a1.airport_id, a2.airport_id,12040.00, 7481.31, 840 FROM dbo.airports a1, dbo.airports a2 WHERE a1.iata_code='DXB' AND a2.iata_code='SYD';
GO

-- ============================================================================
-- 5. INSERT ACTIVE & SCHEDULED FLIGHTS
-- ============================================================================
INSERT INTO dbo.flights (
    flight_number, airline, airline_code, aircraft_type, registration,
    route_id, origin_airport_id, destination_airport_id,
    status, ticket_price_usd, total_seats, available_seats,
    progress_percent, current_latitude, current_longitude,
    current_altitude_ft, current_speed_kts, current_heading_deg,
    distance_covered_km, distance_remaining_km,
    departure_time, arrival_time,
    terminal_departure, gate_departure, terminal_arrival, gate_arrival, baggage_belt
)
SELECT
    N'PK302', N'Pakistan International Airlines', N'PIA', N'Boeing 777-200ER', N'AP-BHV',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 165.00, 320, 42,
    58.40, 28.750000, 71.300000,
    34000, 465, 42,
    598.02, 425.98,
    DATEADD(MINUTE, -60, SYSUTCDATETIME()), DATEADD(MINUTE, 45, SYSUTCDATETIME()),
    N'Jinnah Terminal', N'Gate 4', N'Main Terminal', N'Gate 2', N'Belt 3'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-KHI-LHE'
UNION ALL
SELECT
    N'EK501', N'Emirates', N'UAE', N'Airbus A380-800', N'A6-EEU',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 320.00, 480, 64,
    42.00, 25.120000, 62.100000,
    38000, 505, 272,
    498.96, 689.04,
    DATEADD(MINUTE, -55, SYSUTCDATETIME()), DATEADD(MINUTE, 75, SYSUTCDATETIME()),
    N'International Wing', N'Gate 11', N'Terminal 3', N'Gate B14', N'Belt 7'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-KHI-DXB'
UNION ALL
SELECT
    N'BA117', N'British Airways', N'BAW', N'Boeing 787-9 Dreamliner', N'G-ZBKF',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 780.00, 216, 28,
    65.50, 51.200000, -45.500000,
    39000, 495, 261,
    3629.36, 1911.64,
    DATEADD(MINUTE, -290, SYSUTCDATETIME()), DATEADD(MINUTE, 160, SYSUTCDATETIME()),
    N'Terminal 5', N'Gate A18', N'Terminal 7', N'Gate 3', N'Belt 5'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-LHR-JFK'
UNION ALL
SELECT
    N'LH400', N'Lufthansa', N'DLH', N'Boeing 747-8i', N'D-ABYT',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 810.00, 364, 51,
    31.00, 52.800000, -18.200000,
    36000, 510, 265,
    1918.90, 4271.10,
    DATEADD(MINUTE, -150, SYSUTCDATETIME()), DATEADD(MINUTE, 340, SYSUTCDATETIME()),
    N'Terminal 1', N'Gate Z54', N'Terminal 1', N'Gate 8', N'Belt 2'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-FRA-JFK'
UNION ALL
SELECT
    N'QR001', N'Qatar Airways', N'QTR', N'Airbus A350-1000', N'A7-ANA',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 745.00, 327, 39,
    78.00, 44.800000, 12.600000,
    40000, 502, 310,
    4089.54, 1153.46,
    DATEADD(MINUTE, -320, SYSUTCDATETIME()), DATEADD(MINUTE, 90, SYSUTCDATETIME()),
    N'Concourse C', N'Gate C12', N'Terminal 4', N'Gate 10', N'Belt 4'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-DOH-LHR'
UNION ALL
SELECT
    N'SQ632', N'Singapore Airlines', N'SIA', N'Airbus A350-900', N'9V-SMU',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 690.00, 253, 47,
    50.00, 18.400000, 121.900000,
    39000, 498, 46,
    2652.50, 2652.50,
    DATEADD(MINUTE, -200, SYSUTCDATETIME()), DATEADD(MINUTE, 210, SYSUTCDATETIME()),
    N'Terminal 3', N'Gate A4', N'Terminal 3', N'Gate 112', N'Belt 6'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-SIN-HND'
UNION ALL
SELECT
    N'TK1821', N'Turkish Airlines', N'THY', N'Airbus A330-300', N'TC-JNP',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 395.00, 289, 55,
    44.50, 45.200000, 16.400000,
    37000, 475, 294,
    997.25, 1243.75,
    DATEADD(MINUTE, -90, SYSUTCDATETIME()), DATEADD(MINUTE, 115, SYSUTCDATETIME()),
    N'Main Terminal', N'Gate D6', N'Terminal 1', N'Gate 42', N'Belt 9'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-IST-CDG'
UNION ALL
SELECT
    N'SV723', N'Saudia', N'SVA', N'Boeing 777-300ER', N'HZ-AK35',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 410.00, 380, 62,
    62.00, 28.400000, 56.800000,
    36000, 488, 251,
    1682.68, 1031.32,
    DATEADD(MINUTE, -140, SYSUTCDATETIME()), DATEADD(MINUTE, 90, SYSUTCDATETIME()),
    N'Main Terminal', N'Gate 9', N'Terminal 2', N'Gate 22', N'Belt 3'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-ISB-RUH'
UNION ALL
SELECT
    N'EK412', N'Emirates', N'UAE', N'Airbus A380-800', N'A6-EVM',
    r.route_id, r.origin_airport_id, r.destination_airport_id,
    N'IN_FLIGHT', 1290.00, 480, 34,
    24.00, 11.200000, 78.400000,
    37000, 512, 126,
    2889.60, 9150.40,
    DATEADD(MINUTE, -200, SYSUTCDATETIME()), DATEADD(MINUTE, 630, SYSUTCDATETIME()),
    N'Terminal 3', N'Gate A2', N'Terminal 1', N'Gate 56', N'Belt 8'
FROM dbo.flight_routes r WHERE r.route_code = 'RTE-DXB-SYD';
GO

-- ============================================================================
-- 6. INSERT TRACKING LOGS (Sample GPS Telemetry History)
-- ============================================================================
INSERT INTO dbo.tracking_logs (flight_id, latitude, longitude, altitude_ft, ground_speed_kts, heading_deg, recorded_at)
SELECT flight_id, 24.906500, 67.160800, 1200, 180, 42, DATEADD(MINUTE, -58, SYSUTCDATETIME()) FROM dbo.flights WHERE flight_number = N'PK302'
UNION ALL
SELECT flight_id, 26.820000, 69.210000, 34000, 465, 42, DATEADD(MINUTE, -30, SYSUTCDATETIME()) FROM dbo.flights WHERE flight_number = N'PK302'
UNION ALL
SELECT flight_id, 28.750000, 71.300000, 34000, 465, 42, SYSUTCDATETIME() FROM dbo.flights WHERE flight_number = N'PK302';
GO

-- ============================================================================
-- 7. INSERT SAMPLE BOOKINGS, PAYMENTS & E-TICKETS
-- ============================================================================
DECLARE @paxUserId INT = (SELECT TOP 1 user_id FROM dbo.users WHERE email = N'passenger@gris-air.com');
DECLARE @fltPkId   INT = (SELECT TOP 1 flight_id FROM dbo.flights WHERE flight_number = N'PK302');
DECLARE @fltEkId   INT = (SELECT TOP 1 flight_id FROM dbo.flights WHERE flight_number = N'EK501');

INSERT INTO dbo.bookings (
    booking_reference, user_id, flight_id, passenger_name, passenger_email,
    passenger_phone, passport_number, cabin_class, seat_number, passengers_count,
    total_amount_usd, booking_status
) VALUES
(N'PNR-88412A', @paxUserId, @fltPkId, N'Dabeer Mirza', N'passenger@gris-air.com', N'+92-321-4455667', N'PK9482710', N'BUSINESS', N'4A', 1, 297.00, N'CONFIRMED'),
(N'PNR-51904C', @paxUserId, @fltEkId, N'Dabeer Mirza', N'passenger@gris-air.com', N'+92-321-4455667', N'PK9482710', N'ECONOMY',  N'18C', 1, 320.00, N'CONFIRMED');

DECLARE @bk1 INT = (SELECT booking_id FROM dbo.bookings WHERE booking_reference = N'PNR-88412A');
DECLARE @bk2 INT = (SELECT booking_id FROM dbo.bookings WHERE booking_reference = N'PNR-51904C');

INSERT INTO dbo.payments (booking_id, transaction_ref, amount_usd, payment_method, card_last_four, payment_status) VALUES
(@bk1, N'TXN-SQL-901122', 297.00, N'CREDIT_CARD', '4242', N'PAID'),
(@bk2, N'TXN-SQL-901189', 320.00, N'DEBIT_CARD',  '8819', N'PAID');

INSERT INTO dbo.tickets (booking_id, ticket_number, boarding_group, gate, terminal, ticket_status) VALUES
(@bk1, N'TKT-214-8841201', N'GROUP A', N'Gate 4',  N'Jinnah Terminal',    N'ACTIVE'),
(@bk2, N'TKT-176-5190402', N'GROUP B', N'Gate 11', N'International Wing', N'ACTIVE');
GO

-- ============================================================================
-- 8. INSERT SAMPLE SEARCH QUERIES
-- ============================================================================
DECLARE @uId INT = (SELECT TOP 1 user_id FROM dbo.users WHERE email = N'passenger@gris-air.com');
INSERT INTO dbo.user_flight_queries (user_id, query_term, matched_flight_number) VALUES
(@uId, N'PK302', N'PK302'),
(@uId, N'EK501', N'EK501'),
(@uId, N'BA117', N'BA117');
GO

PRINT 'Sample records inserted successfully into GRIS_FlightDB.';
GO

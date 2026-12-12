<?php
require_once __DIR__ . '/../config/database.php';

setCorsHeaders();
$pdo = getSqlServerConnection();

$authUser = verifyBearerUser($pdo);
if (!$authUser || $authUser['role'] !== 'ADMIN') {
    sendJson(['success' => false, 'error' => 'Administrator access required.'], 403);
}

$method = $_SERVER['REQUEST_METHOD'];

// ============================================================================
// GET: Admin Operational Summary
// ============================================================================
if ($method === 'GET') {
    $summary = $pdo->query("
        SELECT
            (SELECT COUNT(*) FROM dbo.flights) AS total_flights,
            (SELECT COUNT(*) FROM dbo.bookings WHERE booking_status = N'CONFIRMED') AS confirmed_bookings,
            (SELECT COUNT(*) FROM dbo.bookings WHERE booking_status = N'CANCELLED') AS cancelled_bookings,
            (SELECT ISNULL(SUM(amount_usd), 0) FROM dbo.payments WHERE payment_status = N'PAID') AS total_revenue_usd,
            (SELECT COUNT(*) FROM dbo.users) AS total_users
    ")->fetch();

    sendJson([
        'success' => true,
        'summary' => $summary,
    ]);
}

// ============================================================================
// POST: Admin Add New Flight (Creates Route if Needed + Inserts Flight)
// ============================================================================
if ($method === 'POST') {
    $body = readJsonBody();

    $flightNumber = strtoupper(trim($body['flight_number'] ?? ''));
    $airline      = trim($body['airline'] ?? '');
    $airlineCode  = strtoupper(trim($body['airline_code'] ?? ''));
    $aircraft     = trim($body['aircraft'] ?? 'Boeing 777-300ER');
    $registration = strtoupper(trim($body['registration'] ?? 'AP-GR1'));
    $originCode   = strtoupper(trim($body['origin_code'] ?? ''));
    $destCode     = strtoupper(trim($body['dest_code'] ?? ''));
    $priceUsd     = max(50, (float) ($body['ticket_price_usd'] ?? 450));
    $totalSeats   = max(20, (int) ($body['total_seats'] ?? 280));
    $speedKts     = max(250, (int) ($body['speed_kts'] ?? 485));
    $altitudeFt   = max(10000, (int) ($body['altitude_ft'] ?? 36000));
    $progress     = max(0, min(100, (float) ($body['initial_progress'] ?? 15)));
    $gateDep      = trim($body['gate_departure'] ?? 'Gate 4');
    $termDep      = trim($body['terminal_departure'] ?? 'Main Terminal');

    if ($flightNumber === '' || $airline === '' || $originCode === '' || $destCode === '' || $originCode === $destCode) {
        sendJson(['success' => false, 'error' => 'Valid flight number, airline, and distinct origin/destination airports are required.'], 400);
    }

    try {
        $pdo->beginTransaction();

        $origStmt = $pdo->prepare('SELECT airport_id, CAST(latitude AS FLOAT) AS lat, CAST(longitude AS FLOAT) AS lon FROM dbo.airports WHERE iata_code = ?');
        $origStmt->execute([$originCode]);
        $orig = $origStmt->fetch();

        $destStmt = $pdo->prepare('SELECT airport_id, CAST(latitude AS FLOAT) AS lat, CAST(longitude AS FLOAT) AS lon FROM dbo.airports WHERE iata_code = ?');
        $destStmt->execute([$destCode]);
        $dest = $destStmt->fetch();

        if (!$orig || !$dest) {
            $pdo->rollBack();
            sendJson(['success' => false, 'error' => 'Origin or destination IATA code not found in database.'], 404);
        }

        // Find or insert flight route
        $rteStmt = $pdo->prepare('SELECT route_id, CAST(distance_km AS FLOAT) AS distance_km FROM dbo.flight_routes WHERE origin_airport_id = ? AND destination_airport_id = ?');
        $rteStmt->execute([(int) $orig['airport_id'], (int) $dest['airport_id']]);
        $route = $rteStmt->fetch();

        if (!$route) {
            $distKm = calculateHaversineKm((float) $orig['lat'], (float) $orig['lon'], (float) $dest['lat'], (float) $dest['lon']);
            $distMiles = round($distKm * 0.621371, 2);
            $durMin = max(45, (int) round(($distKm / ($speedKts * 1.852)) * 60));
            $routeCode = "RTE-{$originCode}-{$destCode}";

            $insRoute = $pdo->prepare('
                INSERT INTO dbo.flight_routes (route_code, origin_airport_id, destination_airport_id, distance_km, distance_miles, typical_duration_minutes)
                OUTPUT INSERTED.route_id, CAST(INSERTED.distance_km AS FLOAT) AS distance_km
                VALUES (?, ?, ?, ?, ?, ?)
            ');
            $insRoute->execute([$routeCode, (int) $orig['airport_id'], (int) $dest['airport_id'], $distKm, $distMiles, $durMin]);
            $route = $insRoute->fetch();
        }

        $totalKm = (float) $route['distance_km'];
        $frac = $progress / 100.0;
        $covKm = round($totalKm * $frac, 2);
        $remKm = round($totalKm - $covKm, 2);
        $currLat = round((float) $orig['lat'] + ((float) $dest['lat'] - (float) $orig['lat']) * $frac, 6);
        $currLon = round((float) $orig['lon'] + ((float) $dest['lon'] - (float) $orig['lon']) * $frac, 6);

        $insFlt = $pdo->prepare("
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
            OUTPUT INSERTED.flight_id
            VALUES (
                ?, ?, ?, ?, ?,
                ?, ?, ?,
                N'IN_FLIGHT', ?, ?, ?,
                ?, ?, ?,
                ?, ?, 90,
                ?, ?,
                SYSUTCDATETIME(), DATEADD(MINUTE, 180, SYSUTCDATETIME()),
                ?, ?, N'Arrival Terminal', N'Gate 8', N'Belt 2'
            )
        ");

        $insFlt->execute([
            $flightNumber,
            $airline,
            $airlineCode ?: substr(strtoupper($airline), 0, 3),
            $aircraft,
            $registration,
            (int) $route['route_id'],
            (int) $orig['airport_id'],
            (int) $dest['airport_id'],
            $priceUsd,
            $totalSeats,
            $totalSeats,
            $progress,
            $currLat,
            $currLon,
            $altitudeFt,
            $speedKts,
            $covKm,
            $remKm,
            $termDep,
            $gateDep
        ]);

        $newId = (int) $insFlt->fetch()['flight_id'];

        $pdo->prepare('
            INSERT INTO dbo.tracking_logs (flight_id, latitude, longitude, altitude_ft, ground_speed_kts, heading_deg)
            VALUES (?, ?, ?, ?, ?, 90)
        ')->execute([$newId, $currLat, $currLon, $altitudeFt, $speedKts]);

        $pdo->commit();

        sendJson([
            'success'   => true,
            'flight_id' => $newId,
            'message'   => "Flight {$flightNumber} saved to SQL Server."
        ], 201);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendJson(['success' => false, 'error' => 'Failed to add flight: ' . $e->getMessage()], 500);
    }
}

// ============================================================================
// PUT: Admin Update Flight Details
// ============================================================================
if ($method === 'PUT') {
    $body = readJsonBody();
    $flightNumber = strtoupper(trim($body['flight_number'] ?? ''));

    if ($flightNumber === '') {
        sendJson(['success' => false, 'error' => 'flight_number is required.'], 400);
    }

    $stmt = $pdo->prepare('
        UPDATE dbo.flights
        SET
            status             = COALESCE(?, status),
            ticket_price_usd   = COALESCE(?, ticket_price_usd),
            gate_departure     = COALESCE(?, gate_departure),
            terminal_departure = COALESCE(?, terminal_departure),
            current_altitude_ft = COALESCE(?, current_altitude_ft),
            current_speed_kts  = COALESCE(?, current_speed_kts),
            progress_percent   = COALESCE(?, progress_percent),
            updated_at         = SYSUTCDATETIME()
        WHERE flight_number = ?
    ');

    $stmt->execute([
        $body['status'] ?? null,
        isset($body['ticket_price_usd']) ? (float) $body['ticket_price_usd'] : null,
        $body['gate_departure'] ?? null,
        $body['terminal_departure'] ?? null,
        isset($body['current_altitude_ft']) ? (int) $body['current_altitude_ft'] : null,
        isset($body['current_speed_kts']) ? (int) $body['current_speed_kts'] : null,
        isset($body['progress_percent']) ? (float) $body['progress_percent'] : null,
        $flightNumber
    ]);

    if ($stmt->rowCount() === 0) {
        sendJson(['success' => false, 'error' => "Flight {$flightNumber} not found."], 404);
    }

    sendJson([
        'success' => true,
        'message' => "Flight {$flightNumber} updated in SQL Server."
    ]);
}

// ============================================================================
// DELETE: Admin Delete Flight
// ============================================================================
if ($method === 'DELETE') {
    $flightNumber = strtoupper(trim($_GET['flight_number'] ?? (readJsonBody()['flight_number'] ?? '')));
    if ($flightNumber === '') {
        sendJson(['success' => false, 'error' => 'flight_number is required.'], 400);
    }

    $stmt = $pdo->prepare('DELETE FROM dbo.flights WHERE flight_number = ?');
    $stmt->execute([$flightNumber]);

    if ($stmt->rowCount() === 0) {
        sendJson(['success' => false, 'error' => "Flight {$flightNumber} not found."], 404);
    }

    sendJson([
        'success' => true,
        'message' => "Flight {$flightNumber} deleted from SQL Server."
    ]);
}

sendJson(['success' => false, 'error' => 'Method not allowed'], 405);

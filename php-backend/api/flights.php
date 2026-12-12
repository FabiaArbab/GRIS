<?php
require_once __DIR__ . '/../config/database.php';

setCorsHeaders();
$pdo = getSqlServerConnection();

$method = $_SERVER['REQUEST_METHOD'];

function formatAirportRow(array $row, string $prefix): array {
    return [
        'id'          => 'apt-' . strtolower(trim($row[$prefix . '_iata'])),
        'dbId'        => (int) $row[$prefix . '_id'],
        'iataCode'    => trim($row[$prefix . '_iata']),
        'icaoCode'    => trim($row[$prefix . '_icao']),
        'name'        => $row[$prefix . '_name'],
        'city'        => $row[$prefix . '_city'],
        'countryCode' => trim($row[$prefix . '_country_code']),
        'countryName' => $row[$prefix . '_country_name'],
        'latitude'    => (float) $row[$prefix . '_lat'],
        'longitude'   => (float) $row[$prefix . '_lon'],
        'elevationFt' => (int) $row[$prefix . '_elev'],
        'timezone'    => $row[$prefix . '_tz'],
    ];
}

if ($method === 'GET') {
    $search = trim($_GET['search'] ?? '');
    $params = [];
    $whereClause = '';

    if ($search !== '') {
        $whereClause = 'WHERE (
            UPPER(f.flight_number) LIKE ?
            OR UPPER(f.airline) LIKE ?
            OR UPPER(orig.iata_code) LIKE ?
            OR UPPER(orig.city) LIKE ?
            OR UPPER(dest.iata_code) LIKE ?
            OR UPPER(dest.city) LIKE ?
        )';
        $like = '%' . strtoupper($search) . '%';
        $params = [$like, $like, $like, $like, $like, $like];
    }

    $sql = "
        SELECT
            f.flight_id,
            f.flight_number,
            f.airline,
            f.airline_code,
            f.aircraft_type,
            f.registration,
            f.status,
            CAST(f.ticket_price_usd AS FLOAT)      AS ticket_price_usd,
            f.total_seats,
            f.available_seats,
            CAST(f.progress_percent AS FLOAT)      AS progress_percent,
            CAST(f.current_latitude AS FLOAT)      AS current_latitude,
            CAST(f.current_longitude AS FLOAT)     AS current_longitude,
            f.current_altitude_ft,
            f.current_speed_kts,
            f.current_heading_deg,
            CAST(f.distance_covered_km AS FLOAT)   AS distance_covered_km,
            CAST(f.distance_remaining_km AS FLOAT) AS distance_remaining_km,
            FORMAT(f.departure_time, 'HH:mm')      AS dep_hhmm,
            FORMAT(f.arrival_time,   'HH:mm')      AS arr_hhmm,
            f.terminal_departure,
            f.gate_departure,
            f.terminal_arrival,
            f.gate_arrival,
            f.baggage_belt,
            f.updated_at,

            CAST(r.distance_km AS FLOAT)           AS total_distance_km,
            CAST(r.distance_miles AS FLOAT)        AS total_distance_miles,

            orig.airport_id   AS orig_id,
            orig.iata_code    AS orig_iata,
            orig.icao_code    AS orig_icao,
            orig.airport_name AS orig_name,
            orig.city         AS orig_city,
            orig.country_code AS orig_country_code,
            oc.country_name   AS orig_country_name,
            CAST(orig.latitude AS FLOAT)  AS orig_lat,
            CAST(orig.longitude AS FLOAT) AS orig_lon,
            orig.elevation_ft AS orig_elev,
            orig.timezone     AS orig_tz,

            dest.airport_id   AS dest_id,
            dest.iata_code    AS dest_iata,
            dest.icao_code    AS dest_icao,
            dest.airport_name AS dest_name,
            dest.city         AS dest_city,
            dest.country_code AS dest_country_code,
            dc.country_name   AS dest_country_name,
            CAST(dest.latitude AS FLOAT)  AS dest_lat,
            CAST(dest.longitude AS FLOAT) AS dest_lon,
            dest.elevation_ft AS dest_elev,
            dest.timezone     AS dest_tz
        FROM dbo.flights f
        INNER JOIN dbo.flight_routes r ON f.route_id = r.route_id
        INNER JOIN dbo.airports orig   ON f.origin_airport_id = orig.airport_id
        INNER JOIN dbo.countries oc    ON orig.country_code = oc.country_code
        INNER JOIN dbo.airports dest   ON f.destination_airport_id = dest.airport_id
        INNER JOIN dbo.countries dc    ON dest.country_code = dc.country_code
        $whereClause
        ORDER BY f.flight_id ASC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    // Log search query in dbo.user_flight_queries if search parameter passed
    if ($search !== '') {
        $authUser = verifyBearerUser($pdo);
        $matchedNum = count($rows) > 0 ? $rows[0]['flight_number'] : null;
        $logStmt = $pdo->prepare('
            INSERT INTO dbo.user_flight_queries (user_id, query_term, matched_flight_number)
            VALUES (?, ?, ?)
        ');
        $logStmt->execute([
            $authUser ? (int) $authUser['user_id'] : null,
            substr($search, 0, 100),
            $matchedNum
        ]);
    }

    $flights = [];
    foreach ($rows as $row) {
        $totalKm    = (float) $row['total_distance_km'];
        $totalMiles = (float) $row['total_distance_miles'];
        $covKm      = (float) $row['distance_covered_km'];
        $remKm      = (float) $row['distance_remaining_km'];
        $covMiles   = round($covKm * 0.621371, 2);
        $remMiles   = round($remKm * 0.621371, 2);
        $speedKmh   = max(200, (int) $row['current_speed_kts'] * 1.852);
        $remMinutes = $row['status'] === 'LANDED' ? 0 : max(1, (int) round(($remKm / $speedKmh) * 60));

        $flights[] = [
            'id'                       => 'flt-' . strtolower($row['flight_number']),
            'dbId'                     => (int) $row['flight_id'],
            'flightNumber'             => $row['flight_number'],
            'airline'                  => $row['airline'],
            'airlineCode'              => $row['airline_code'],
            'aircraft'                 => $row['aircraft_type'],
            'registration'             => $row['registration'],
            'originAirportId'          => 'apt-' . strtolower(trim($row['orig_iata'])),
            'destinationAirportId'     => 'apt-' . strtolower(trim($row['dest_iata'])),
            'origin'                   => formatAirportRow($row, 'orig'),
            'destination'              => formatAirportRow($row, 'dest'),
            'departureTimeScheduled'   => $row['dep_hhmm'],
            'departureTimeActual'      => $row['dep_hhmm'],
            'arrivalTimeScheduled'     => $row['arr_hhmm'],
            'arrivalTimeEstimated'     => $row['arr_hhmm'],
            'status'                   => $row['status'],
            'ticketPriceUsd'           => (float) $row['ticket_price_usd'],
            'totalSeats'               => (int) $row['total_seats'],
            'availableSeats'           => (int) $row['available_seats'],
            'progressPercent'          => (float) $row['progress_percent'],
            'totalDistanceKm'          => $totalKm,
            'totalDistanceMiles'       => $totalMiles,
            'distanceCoveredKm'        => $covKm,
            'distanceCoveredMiles'     => $covMiles,
            'distanceRemainingKm'      => $remKm,
            'distanceRemainingMiles'   => $remMiles,
            'currentLatitude'          => (float) $row['current_latitude'],
            'currentLongitude'         => (float) $row['current_longitude'],
            'currentAltitudeFt'        => (int) $row['current_altitude_ft'],
            'currentGroundSpeedKts'    => (int) $row['current_speed_kts'],
            'currentHeadingDeg'        => (int) $row['current_heading_deg'],
            'verticalSpeedFpm'         => 0,
            'squawkCode'               => str_pad((string) (1000 + ((int) $row['flight_id'] * 137) % 8000), 4, '0', STR_PAD_LEFT),
            'durationRemainingMinutes' => $remMinutes,
            'gateDeparture'            => $row['gate_departure'],
            'terminalDeparture'        => $row['terminal_departure'],
            'gateArrival'              => $row['gate_arrival'],
            'terminalArrival'          => $row['terminal_arrival'],
            'baggageBelt'              => $row['baggage_belt'],
            'updatedAt'                => $row['updated_at'],
        ];
    }

    sendJson([
        'success' => true,
        'flights' => $flights,
    ]);
}

if ($method === 'POST') {
    $body = readJsonBody();
    $action = $body['action'] ?? '';

    if ($action === 'log_query') {
        $authUser = verifyBearerUser($pdo);
        $term = trim($body['query_term'] ?? '');
        $matched = $body['matched_flight_number'] ?? null;

        if ($term !== '') {
            $stmt = $pdo->prepare('
                INSERT INTO dbo.user_flight_queries (user_id, query_term, matched_flight_number)
                VALUES (?, ?, ?)
            ');
            $stmt->execute([
                $authUser ? (int) $authUser['user_id'] : null,
                substr($term, 0, 100),
                $matched ? substr($matched, 0, 12) : null
            ]);
        }
        sendJson(['success' => true]);
    }
}

sendJson(['success' => false, 'error' => 'Invalid request'], 400);

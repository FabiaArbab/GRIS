<?php
require_once __DIR__ . '/../config/database.php';

setCorsHeaders();
$pdo = getSqlServerConnection();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJson(['success' => false, 'error' => 'Method not allowed'], 405);
}

$stmt = $pdo->query('
    SELECT
        a.airport_id,
        a.iata_code,
        a.icao_code,
        a.airport_name,
        a.city,
        a.country_code,
        c.country_name,
        c.continent,
        CAST(a.latitude AS FLOAT)  AS latitude,
        CAST(a.longitude AS FLOAT) AS longitude,
        a.elevation_ft,
        a.timezone
    FROM dbo.airports a
    INNER JOIN dbo.countries c ON a.country_code = c.country_code
    ORDER BY a.city ASC
');

$airports = [];
foreach ($stmt->fetchAll() as $row) {
    $airports[] = [
        'id'          => 'apt-' . strtolower(trim($row['iata_code'])),
        'dbId'        => (int) $row['airport_id'],
        'iataCode'    => trim($row['iata_code']),
        'icaoCode'    => trim($row['icao_code']),
        'name'        => $row['airport_name'],
        'city'        => $row['city'],
        'countryCode' => trim($row['country_code']),
        'countryName' => $row['country_name'],
        'latitude'    => (float) $row['latitude'],
        'longitude'   => (float) $row['longitude'],
        'elevationFt' => (int) $row['elevation_ft'],
        'timezone'    => $row['timezone'],
    ];
}

sendJson([
    'success'  => true,
    'airports' => $airports,
]);

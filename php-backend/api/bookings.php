<?php
require_once __DIR__ . '/../config/database.php';

setCorsHeaders();
$pdo = getSqlServerConnection();

$method = $_SERVER['REQUEST_METHOD'];

// ============================================================================
// GET: Retrieve Bookings (Joined with Flights, Airports, Payments & Tickets)
// ============================================================================
if ($method === 'GET') {
    $authUser = verifyBearerUser($pdo);
    $all = isset($_GET['all']) && $_GET['all'] === '1';

    $whereClause = '';
    $params = [];

    if ($authUser) {
        if ($authUser['role'] === 'ADMIN' && $all) {
            $whereClause = '';
        } else {
            $whereClause = 'WHERE b.user_id = ?';
            $params[] = (int) $authUser['user_id'];
        }
    } elseif (isset($_GET['email']) && trim($_GET['email']) !== '') {
        $whereClause = 'WHERE b.passenger_email = ?';
        $params[] = strtolower(trim($_GET['email']));
    } else {
        // Return empty list if guest without filter
        sendJson(['success' => true, 'bookings' => []]);
    }

    $sql = "
        SELECT
            b.booking_id,
            b.booking_reference,
            b.user_id,
            b.flight_id,
            b.passenger_name,
            b.passenger_email,
            b.passenger_phone,
            b.passport_number,
            b.cabin_class,
            b.seat_number,
            b.passengers_count,
            CAST(b.total_amount_usd AS FLOAT) AS total_amount_usd,
            b.booking_status,
            b.booked_at,
            b.cancelled_at,

            f.flight_number,
            f.airline,
            f.aircraft_type,
            f.status AS flight_status,
            FORMAT(f.departure_time, 'MMM dd, HH:mm') AS departure_formatted,
            FORMAT(f.arrival_time,   'MMM dd, HH:mm') AS arrival_formatted,
            orig.iata_code AS origin_iata,
            orig.city      AS origin_city,
            dest.iata_code AS dest_iata,
            dest.city      AS dest_city,

            p.transaction_ref,
            p.payment_method,
            p.card_last_four,
            p.payment_status,
            p.paid_at,

            t.ticket_number,
            t.boarding_group,
            t.gate,
            t.terminal,
            t.ticket_status
        FROM dbo.bookings b
        INNER JOIN dbo.flights f     ON b.flight_id = f.flight_id
        INNER JOIN dbo.airports orig ON f.origin_airport_id = orig.airport_id
        INNER JOIN dbo.airports dest ON f.destination_airport_id = dest.airport_id
        LEFT JOIN dbo.payments p     ON b.booking_id = p.booking_id
        LEFT JOIN dbo.tickets t      ON b.booking_id = t.booking_id
        $whereClause
        ORDER BY b.booked_at DESC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    sendJson([
        'success'  => true,
        'bookings' => $stmt->fetchAll(),
    ]);
}

// ============================================================================
// POST: Create Booking (+ Payment + Ticket) OR Cancel Booking
// ============================================================================
if ($method === 'POST') {
    $body = readJsonBody();
    $action = $body['action'] ?? 'create';
    $authUser = verifyBearerUser($pdo);

    if (!$authUser) {
        sendJson(['success' => false, 'error' => 'Please sign in first to book or manage tickets.'], 401);
    }

    if ($action === 'create') {
        $flightNumber   = strtoupper(trim($body['flight_number'] ?? ''));
        $passengerName  = trim($body['passenger_name'] ?? '');
        $passengerEmail = strtolower(trim($body['passenger_email'] ?? $authUser['email']));
        $passengerPhone = trim($body['passenger_phone'] ?? '');
        $passportNumber = strtoupper(trim($body['passport_number'] ?? ''));
        $cabinClass     = strtoupper(trim($body['cabin_class'] ?? 'ECONOMY'));
        $seatNumber     = strtoupper(trim($body['seat_number'] ?? '14A'));
        $paxCount       = max(1, min(9, (int) ($body['passengers_count'] ?? 1)));
        $paymentMethod  = strtoupper(trim($body['payment_method'] ?? 'CREDIT_CARD'));
        $cardLastFour   = preg_replace('/\D/', '', (string) ($body['card_last_four'] ?? '4242'));
        $cardLastFour   = substr(str_pad($cardLastFour, 4, '0', STR_PAD_LEFT), -4);

        if ($flightNumber === '' || $passengerName === '' || $passportNumber === '') {
            sendJson(['success' => false, 'error' => 'Flight, passenger name, and passport number are required.'], 400);
        }

        if (!in_array($cabinClass, ['ECONOMY', 'BUSINESS', 'FIRST_CLASS'], true)) {
            $cabinClass = 'ECONOMY';
        }
        if (!in_array($paymentMethod, ['CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'DIGITAL_WALLET'], true)) {
            $paymentMethod = 'CREDIT_CARD';
        }

        try {
            $pdo->beginTransaction();

            $fltStmt = $pdo->prepare('
                SELECT flight_id, ticket_price_usd, available_seats, gate_departure, terminal_departure
                FROM dbo.flights
                WHERE flight_number = ?
            ');
            $fltStmt->execute([$flightNumber]);
            $flight = $fltStmt->fetch();

            if (!$flight) {
                $pdo->rollBack();
                sendJson(['success' => false, 'error' => 'Selected flight not found in database.'], 404);
            }

            if ((int) $flight['available_seats'] < $paxCount) {
                $pdo->rollBack();
                sendJson(['success' => false, 'error' => 'Not enough available seats on this flight.'], 400);
            }

            $multiplier = $cabinClass === 'FIRST_CLASS' ? 2.6 : ($cabinClass === 'BUSINESS' ? 1.8 : 1.0);
            $totalAmount = round(((float) $flight['ticket_price_usd']) * $multiplier * $paxCount, 2);

            $pnr = 'PNR-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $txRef = 'TXN-' . strtoupper(substr(bin2hex(random_bytes(5)), 0, 10));
            $tktNum = 'TKT-' . random_int(100, 999) . '-' . random_int(1000000, 9999999);
            $boardingGrp = $cabinClass === 'FIRST_CLASS' ? 'PRIORITY' : ($cabinClass === 'BUSINESS' ? 'GROUP A' : 'GROUP B');

            // 1. Insert Booking
            $bkStmt = $pdo->prepare('
                INSERT INTO dbo.bookings (
                    booking_reference, user_id, flight_id, passenger_name, passenger_email,
                    passenger_phone, passport_number, cabin_class, seat_number, passengers_count,
                    total_amount_usd, booking_status
                )
                OUTPUT INSERTED.booking_id
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, N\'CONFIRMED\')
            ');
            $bkStmt->execute([
                $pnr,
                (int) $authUser['user_id'],
                (int) $flight['flight_id'],
                $passengerName,
                $passengerEmail,
                $passengerPhone ?: 'N/A',
                $passportNumber,
                $cabinClass,
                $seatNumber,
                $paxCount,
                $totalAmount
            ]);
            $bkRow = $bkStmt->fetch();
            $bookingId = (int) $bkRow['booking_id'];

            // 2. Insert Payment
            $payStmt = $pdo->prepare('
                INSERT INTO dbo.payments (booking_id, transaction_ref, amount_usd, payment_method, card_last_four, payment_status)
                VALUES (?, ?, ?, ?, ?, N\'PAID\')
            ');
            $payStmt->execute([$bookingId, $txRef, $totalAmount, $paymentMethod, $cardLastFour]);

            // 3. Insert Official Ticket
            $tktStmt = $pdo->prepare('
                INSERT INTO dbo.tickets (booking_id, ticket_number, boarding_group, gate, terminal, ticket_status)
                VALUES (?, ?, ?, ?, ?, N\'ACTIVE\')
            ');
            $tktStmt->execute([
                $bookingId,
                $tktNum,
                $boardingGrp,
                $flight['gate_departure'] ?: 'Gate 1',
                $flight['terminal_departure'] ?: 'Main Terminal'
            ]);

            // 4. Decrement Available Seats
            $updSeats = $pdo->prepare('
                UPDATE dbo.flights
                SET available_seats = available_seats - ?, updated_at = SYSUTCDATETIME()
                WHERE flight_id = ?
            ');
            $updSeats->execute([$paxCount, (int) $flight['flight_id']]);

            $pdo->commit();

            sendJson([
                'success'           => true,
                'booking_id'        => $bookingId,
                'booking_reference' => $pnr,
                'transaction_ref'   => $txRef,
                'ticket_number'     => $tktNum,
                'total_amount_usd'  => $totalAmount,
                'message'           => 'Booking confirmed, payment recorded, and e-ticket issued.'
            ], 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            sendJson(['success' => false, 'error' => 'Booking transaction failed: ' . $e->getMessage()], 500);
        }
    }

    if ($action === 'cancel') {
        $bookingId = (int) ($body['booking_id'] ?? 0);
        if ($bookingId <= 0) {
            sendJson(['success' => false, 'error' => 'Invalid booking ID.'], 400);
        }

        try {
            $pdo->beginTransaction();

            $check = $pdo->prepare('
                SELECT booking_id, user_id, flight_id, passengers_count, booking_status
                FROM dbo.bookings
                WHERE booking_id = ?
            ');
            $check->execute([$bookingId]);
            $bk = $check->fetch();

            if (!$bk) {
                $pdo->rollBack();
                sendJson(['success' => false, 'error' => 'Booking not found.'], 404);
            }

            if ($authUser['role'] !== 'ADMIN' && (int) $bk['user_id'] !== (int) $authUser['user_id']) {
                $pdo->rollBack();
                sendJson(['success' => false, 'error' => 'You are not authorized to cancel this booking.'], 403);
            }

            if ($bk['booking_status'] === 'CANCELLED') {
                $pdo->rollBack();
                sendJson(['success' => false, 'error' => 'Booking is already cancelled.'], 400);
            }

            // 1. Update booking status
            $pdo->prepare("
                UPDATE dbo.bookings
                SET booking_status = N'CANCELLED', cancelled_at = SYSUTCDATETIME()
                WHERE booking_id = ?
            ")->execute([$bookingId]);

            // 2. Mark payment refunded
            $pdo->prepare("
                UPDATE dbo.payments
                SET payment_status = N'REFUNDED'
                WHERE booking_id = ?
            ")->execute([$bookingId]);

            // 3. Void the ticket
            $pdo->prepare("
                UPDATE dbo.tickets
                SET ticket_status = N'VOID'
                WHERE booking_id = ?
            ")->execute([$bookingId]);

            // 4. Restore available seats on flight
            $pdo->prepare("
                UPDATE dbo.flights
                SET available_seats = CASE WHEN available_seats + ? > total_seats THEN total_seats ELSE available_seats + ? END,
                    updated_at = SYSUTCDATETIME()
                WHERE flight_id = ?
            ")->execute([(int) $bk['passengers_count'], (int) $bk['passengers_count'], (int) $bk['flight_id']]);

            $pdo->commit();

            sendJson([
                'success' => true,
                'message' => 'Booking cancelled, e-ticket voided, and refund processed.'
            ]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            sendJson(['success' => false, 'error' => 'Cancellation failed: ' . $e->getMessage()], 500);
        }
    }
}

sendJson(['success' => false, 'error' => 'Method not allowed'], 405);

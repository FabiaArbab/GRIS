import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const APP_SECRET = process.env.GRIS_APP_SECRET || 'GRIS_SERVER_TOKEN_KEY_2026';

app.use(express.json());

// =========================================================================
// PERSISTENT FILE STORE (Preview mirror of SQL Server GRIS_FlightDB)
// Note: In VS Code with Microsoft SQL Server, PHP PDO_SQLSRV handles these
// exact endpoints (/api/*.php) directly against SSMS.
// =========================================================================

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'gris_db.json');

interface DbUser {
  user_id: number;
  full_name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  role: 'PASSENGER' | 'ADMIN';
  created_at: string;
}

interface DbAirport {
  airport_id: number;
  iata_code: string;
  icao_code: string;
  airport_name: string;
  city: string;
  country_code: string;
  country_name: string;
  continent: string;
  latitude: number;
  longitude: number;
  elevation_ft: number;
  timezone: string;
}

interface DbFlight {
  flight_id: number;
  flight_number: string;
  airline: string;
  airline_code: string;
  aircraft_type: string;
  registration: string;
  origin_iata: string;
  dest_iata: string;
  status: string;
  ticket_price_usd: number;
  total_seats: number;
  available_seats: number;
  progress_percent: number;
  current_altitude_ft: number;
  current_speed_kts: number;
  terminal_departure: string;
  gate_departure: string;
  terminal_arrival: string;
  gate_arrival: string;
  baggage_belt: string;
  departure_time: string;
  arrival_time: string;
  updated_at: string;
}

interface DbBooking {
  booking_id: number;
  booking_reference: string;
  user_id: number;
  flight_id: number;
  flight_number: string;
  airline: string;
  aircraft_type: string;
  flight_status: string;
  origin_iata: string;
  origin_city: string;
  dest_iata: string;
  dest_city: string;
  departure_formatted: string;
  arrival_formatted: string;
  passenger_name: string;
  passenger_email: string;
  passenger_phone: string;
  passport_number: string;
  cabin_class: 'ECONOMY' | 'BUSINESS' | 'FIRST_CLASS';
  seat_number: string;
  passengers_count: number;
  total_amount_usd: number;
  booking_status: 'CONFIRMED' | 'CANCELLED';
  booked_at: string;
  cancelled_at: string | null;
  transaction_ref: string;
  payment_method: 'CREDIT_CARD' | 'DEBIT_CARD' | 'BANK_TRANSFER' | 'DIGITAL_WALLET';
  card_last_four: string;
  payment_status: 'PAID' | 'REFUNDED' | 'FAILED';
  paid_at: string;
  ticket_number: string;
  boarding_group: string;
  gate: string;
  terminal: string;
  ticket_status: 'ACTIVE' | 'BOARDED' | 'VOID';
}

interface DbQueryLog {
  query_id: number;
  user_id: number | null;
  query_term: string;
  matched_flight_number: string | null;
  searched_at: string;
}

interface PersistedState {
  nextUserId: number;
  nextFlightId: number;
  nextBookingId: number;
  nextQueryId: number;
  users: DbUser[];
  airports: DbAirport[];
  flights: DbFlight[];
  bookings: DbBooking[];
  queries: DbQueryLog[];
}

function sha256Hex(str: string): string {
  return crypto.createHash('sha256').update(str).digest('hex').toUpperCase();
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function interpolateLatLon(lat1: number, lon1: number, lat2: number, lon2: number, frac: number) {
  const f = Math.max(0, Math.min(1, frac));
  return {
    lat: Number((lat1 + (lat2 - lat1) * f).toFixed(4)),
    lon: Number((lon1 + (lon2 - lon1) * f).toFixed(4)),
  };
}

function createInitialDb(): PersistedState {
  const now = new Date();
  const fmtTime = (offsetMin: number) => {
    const d = new Date(now.getTime() + offsetMin * 60000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const fmtDateTime = (offsetMin: number) => {
    const d = new Date(now.getTime() + offsetMin * 60000);
    return d.toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const airports: DbAirport[] = [
    { airport_id: 1, iata_code: 'KHI', icao_code: 'OPKC', airport_name: 'Jinnah International Airport', city: 'Karachi', country_code: 'PK', country_name: 'Pakistan', continent: 'Asia', latitude: 24.9065, longitude: 67.1608, elevation_ft: 100, timezone: 'Asia/Karachi' },
    { airport_id: 2, iata_code: 'LHE', icao_code: 'OPLA', airport_name: 'Allama Iqbal International Airport', city: 'Lahore', country_code: 'PK', country_name: 'Pakistan', continent: 'Asia', latitude: 31.5216, longitude: 74.4036, elevation_ft: 712, timezone: 'Asia/Karachi' },
    { airport_id: 3, iata_code: 'ISB', icao_code: 'OPIS', airport_name: 'Islamabad International Airport', city: 'Islamabad', country_code: 'PK', country_name: 'Pakistan', continent: 'Asia', latitude: 33.5651, longitude: 72.8517, elevation_ft: 1765, timezone: 'Asia/Karachi' },
    { airport_id: 4, iata_code: 'DXB', icao_code: 'OMDB', airport_name: 'Dubai International Airport', city: 'Dubai', country_code: 'AE', country_name: 'United Arab Emirates', continent: 'Asia', latitude: 25.2532, longitude: 55.3657, elevation_ft: 62, timezone: 'Asia/Dubai' },
    { airport_id: 5, iata_code: 'DOH', icao_code: 'OTHH', airport_name: 'Hamad International Airport', city: 'Doha', country_code: 'QA', country_name: 'Qatar', continent: 'Asia', latitude: 25.2731, longitude: 51.6081, elevation_ft: 13, timezone: 'Asia/Qatar' },
    { airport_id: 6, iata_code: 'LHR', icao_code: 'EGLL', airport_name: 'London Heathrow Airport', city: 'London', country_code: 'GB', country_name: 'United Kingdom', continent: 'Europe', latitude: 51.47, longitude: -0.4543, elevation_ft: 83, timezone: 'Europe/London' },
    { airport_id: 7, iata_code: 'JFK', icao_code: 'KJFK', airport_name: 'John F. Kennedy International Airport', city: 'New York', country_code: 'US', country_name: 'United States', continent: 'North America', latitude: 40.6413, longitude: -73.7781, elevation_ft: 13, timezone: 'America/New_York' },
    { airport_id: 8, iata_code: 'FRA', icao_code: 'EDDF', airport_name: 'Frankfurt am Main Airport', city: 'Frankfurt', country_code: 'DE', country_name: 'Germany', continent: 'Europe', latitude: 50.0379, longitude: 8.5622, elevation_ft: 364, timezone: 'Europe/Berlin' },
    { airport_id: 9, iata_code: 'CDG', icao_code: 'LFPG', airport_name: 'Paris Charles de Gaulle Airport', city: 'Paris', country_code: 'FR', country_name: 'France', continent: 'Europe', latitude: 49.0097, longitude: 2.5479, elevation_ft: 392, timezone: 'Europe/Paris' },
    { airport_id: 10, iata_code: 'IST', icao_code: 'LTFM', airport_name: 'Istanbul International Airport', city: 'Istanbul', country_code: 'TR', country_name: 'Turkey', continent: 'Europe/Asia', latitude: 41.2753, longitude: 28.7519, elevation_ft: 325, timezone: 'Europe/Istanbul' },
    { airport_id: 11, iata_code: 'SIN', icao_code: 'WSSS', airport_name: 'Singapore Changi Airport', city: 'Singapore', country_code: 'SG', country_name: 'Singapore', continent: 'Asia', latitude: 1.3644, longitude: 103.9915, elevation_ft: 22, timezone: 'Asia/Singapore' },
    { airport_id: 12, iata_code: 'HND', icao_code: 'RJTT', airport_name: 'Tokyo Haneda International Airport', city: 'Tokyo', country_code: 'JP', country_name: 'Japan', continent: 'Asia', latitude: 35.5494, longitude: 139.7798, elevation_ft: 35, timezone: 'Asia/Tokyo' },
    { airport_id: 13, iata_code: 'SYD', icao_code: 'YSSY', airport_name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country_code: 'AU', country_name: 'Australia', continent: 'Oceania', latitude: -33.9399, longitude: 151.1753, elevation_ft: 21, timezone: 'Australia/Sydney' },
    { airport_id: 14, iata_code: 'RUH', icao_code: 'OERK', airport_name: 'King Khalid International Airport', city: 'Riyadh', country_code: 'SA', country_name: 'Saudi Arabia', continent: 'Asia', latitude: 24.9576, longitude: 46.6988, elevation_ft: 2049, timezone: 'Asia/Riyadh' },
  ];

  const users: DbUser[] = [
    { user_id: 1, full_name: 'System Administrator', email: 'admin@gris-air.com', password_hash: sha256Hex('Admin@123'), phone: '+92-300-1112233', role: 'ADMIN', created_at: now.toISOString() },
    { user_id: 2, full_name: 'Dabeer Mirza', email: 'passenger@gris-air.com', password_hash: sha256Hex('Pass@123'), phone: '+92-321-4455667', role: 'PASSENGER', created_at: now.toISOString() },
    { user_id: 3, full_name: 'Sara Khan', email: 'sara.khan@example.com', password_hash: sha256Hex('Pass@123'), phone: '+971-50-8899001', role: 'PASSENGER', created_at: now.toISOString() },
  ];

  const flights: DbFlight[] = [
    { flight_id: 1, flight_number: 'PK302', airline: 'Pakistan International Airlines', airline_code: 'PIA', aircraft_type: 'Boeing 777-200ER', registration: 'AP-BHV', origin_iata: 'KHI', dest_iata: 'LHE', status: 'IN_FLIGHT', ticket_price_usd: 165, total_seats: 320, available_seats: 42, progress_percent: 58.4, current_altitude_ft: 34000, current_speed_kts: 465, terminal_departure: 'Jinnah Terminal', gate_departure: 'Gate 4', terminal_arrival: 'Main Terminal', gate_arrival: 'Gate 2', baggage_belt: 'Belt 3', departure_time: fmtTime(-60), arrival_time: fmtTime(45), updated_at: now.toISOString() },
    { flight_id: 2, flight_number: 'EK501', airline: 'Emirates', airline_code: 'UAE', aircraft_type: 'Airbus A380-800', registration: 'A6-EEU', origin_iata: 'KHI', dest_iata: 'DXB', status: 'IN_FLIGHT', ticket_price_usd: 320, total_seats: 480, available_seats: 64, progress_percent: 42.0, current_altitude_ft: 38000, current_speed_kts: 505, terminal_departure: 'International Wing', gate_departure: 'Gate 11', terminal_arrival: 'Terminal 3', gate_arrival: 'Gate B14', baggage_belt: 'Belt 7', departure_time: fmtTime(-55), arrival_time: fmtTime(75), updated_at: now.toISOString() },
    { flight_id: 3, flight_number: 'BA117', airline: 'British Airways', airline_code: 'BAW', aircraft_type: 'Boeing 787-9 Dreamliner', registration: 'G-ZBKF', origin_iata: 'LHR', dest_iata: 'JFK', status: 'IN_FLIGHT', ticket_price_usd: 780, total_seats: 216, available_seats: 28, progress_percent: 65.5, current_altitude_ft: 39000, current_speed_kts: 495, terminal_departure: 'Terminal 5', gate_departure: 'Gate A18', terminal_arrival: 'Terminal 7', gate_arrival: 'Gate 3', baggage_belt: 'Belt 5', departure_time: fmtTime(-290), arrival_time: fmtTime(160), updated_at: now.toISOString() },
    { flight_id: 4, flight_number: 'LH400', airline: 'Lufthansa', airline_code: 'DLH', aircraft_type: 'Boeing 747-8i', registration: 'D-ABYT', origin_iata: 'FRA', dest_iata: 'JFK', status: 'IN_FLIGHT', ticket_price_usd: 810, total_seats: 364, available_seats: 51, progress_percent: 31.0, current_altitude_ft: 36000, current_speed_kts: 510, terminal_departure: 'Terminal 1', gate_departure: 'Gate Z54', terminal_arrival: 'Terminal 1', gate_arrival: 'Gate 8', baggage_belt: 'Belt 2', departure_time: fmtTime(-150), arrival_time: fmtTime(340), updated_at: now.toISOString() },
    { flight_id: 5, flight_number: 'QR001', airline: 'Qatar Airways', airline_code: 'QTR', aircraft_type: 'Airbus A350-1000', registration: 'A7-ANA', origin_iata: 'DOH', dest_iata: 'LHR', status: 'IN_FLIGHT', ticket_price_usd: 745, total_seats: 327, available_seats: 39, progress_percent: 78.0, current_altitude_ft: 40000, current_speed_kts: 502, terminal_departure: 'Concourse C', gate_departure: 'Gate C12', terminal_arrival: 'Terminal 4', gate_arrival: 'Gate 10', baggage_belt: 'Belt 4', departure_time: fmtTime(-320), arrival_time: fmtTime(90), updated_at: now.toISOString() },
    { flight_id: 6, flight_number: 'SQ632', airline: 'Singapore Airlines', airline_code: 'SIA', aircraft_type: 'Airbus A350-900', registration: '9V-SMU', origin_iata: 'SIN', dest_iata: 'HND', status: 'IN_FLIGHT', ticket_price_usd: 690, total_seats: 253, available_seats: 47, progress_percent: 50.0, current_altitude_ft: 39000, current_speed_kts: 498, terminal_departure: 'Terminal 3', gate_departure: 'Gate A4', terminal_arrival: 'Terminal 3', gate_arrival: 'Gate 112', baggage_belt: 'Belt 6', departure_time: fmtTime(-200), arrival_time: fmtTime(210), updated_at: now.toISOString() },
    { flight_id: 7, flight_number: 'TK1821', airline: 'Turkish Airlines', airline_code: 'THY', aircraft_type: 'Airbus A330-300', registration: 'TC-JNP', origin_iata: 'IST', dest_iata: 'CDG', status: 'IN_FLIGHT', ticket_price_usd: 395, total_seats: 289, available_seats: 55, progress_percent: 44.5, current_altitude_ft: 37000, current_speed_kts: 475, terminal_departure: 'Main Terminal', gate_departure: 'Gate D6', terminal_arrival: 'Terminal 1', gate_arrival: 'Gate 42', baggage_belt: 'Belt 9', departure_time: fmtTime(-90), arrival_time: fmtTime(115), updated_at: now.toISOString() },
    { flight_id: 8, flight_number: 'SV723', airline: 'Saudia', airline_code: 'SVA', aircraft_type: 'Boeing 777-300ER', registration: 'HZ-AK35', origin_iata: 'ISB', dest_iata: 'RUH', status: 'IN_FLIGHT', ticket_price_usd: 410, total_seats: 380, available_seats: 62, progress_percent: 62.0, current_altitude_ft: 36000, current_speed_kts: 488, terminal_departure: 'Main Terminal', gate_departure: 'Gate 9', terminal_arrival: 'Terminal 2', gate_arrival: 'Gate 22', baggage_belt: 'Belt 3', departure_time: fmtTime(-140), arrival_time: fmtTime(90), updated_at: now.toISOString() },
    { flight_id: 9, flight_number: 'EK412', airline: 'Emirates', airline_code: 'UAE', aircraft_type: 'Airbus A380-800', registration: 'A6-EVM', origin_iata: 'DXB', dest_iata: 'SYD', status: 'IN_FLIGHT', ticket_price_usd: 1290, total_seats: 480, available_seats: 34, progress_percent: 24.0, current_altitude_ft: 37000, current_speed_kts: 512, terminal_departure: 'Terminal 3', gate_departure: 'Gate A2', terminal_arrival: 'Terminal 1', gate_arrival: 'Gate 56', baggage_belt: 'Belt 8', departure_time: fmtTime(-200), arrival_time: fmtTime(630), updated_at: now.toISOString() },
  ];

  const bookings: DbBooking[] = [
    {
      booking_id: 1,
      booking_reference: 'PNR-88412A',
      user_id: 2,
      flight_id: 1,
      flight_number: 'PK302',
      airline: 'Pakistan International Airlines',
      aircraft_type: 'Boeing 777-200ER',
      flight_status: 'IN_FLIGHT',
      origin_iata: 'KHI',
      origin_city: 'Karachi',
      dest_iata: 'LHE',
      dest_city: 'Lahore',
      departure_formatted: fmtDateTime(40),
      arrival_formatted: fmtDateTime(145),
      passenger_name: 'Dabeer Mirza',
      passenger_email: 'passenger@gris-air.com',
      passenger_phone: '+92-321-4455667',
      passport_number: 'PK9482710',
      cabin_class: 'BUSINESS',
      seat_number: '4A',
      passengers_count: 1,
      total_amount_usd: 297.0,
      booking_status: 'CONFIRMED',
      booked_at: now.toISOString(),
      cancelled_at: null,
      transaction_ref: 'TXN-SQL-901122',
      payment_method: 'CREDIT_CARD',
      card_last_four: '4242',
      payment_status: 'PAID',
      paid_at: now.toISOString(),
      ticket_number: 'TKT-214-8841201',
      boarding_group: 'GROUP A',
      gate: 'Gate 4',
      terminal: 'Jinnah Terminal',
      ticket_status: 'ACTIVE',
    },
    {
      booking_id: 2,
      booking_reference: 'PNR-51904C',
      user_id: 2,
      flight_id: 2,
      flight_number: 'EK501',
      airline: 'Emirates',
      aircraft_type: 'Airbus A380-800',
      flight_status: 'IN_FLIGHT',
      origin_iata: 'KHI',
      origin_city: 'Karachi',
      dest_iata: 'DXB',
      dest_city: 'Dubai',
      departure_formatted: fmtDateTime(90),
      arrival_formatted: fmtDateTime(220),
      passenger_name: 'Dabeer Mirza',
      passenger_email: 'passenger@gris-air.com',
      passenger_phone: '+92-321-4455667',
      passport_number: 'PK9482710',
      cabin_class: 'ECONOMY',
      seat_number: '18C',
      passengers_count: 1,
      total_amount_usd: 320.0,
      booking_status: 'CONFIRMED',
      booked_at: now.toISOString(),
      cancelled_at: null,
      transaction_ref: 'TXN-SQL-901189',
      payment_method: 'DEBIT_CARD',
      card_last_four: '8819',
      payment_status: 'PAID',
      paid_at: now.toISOString(),
      ticket_number: 'TKT-176-5190402',
      boarding_group: 'GROUP B',
      gate: 'Gate 11',
      terminal: 'International Wing',
      ticket_status: 'ACTIVE',
    },
  ];

  return {
    nextUserId: 4,
    nextFlightId: 10,
    nextBookingId: 3,
    nextQueryId: 1,
    users,
    airports,
    flights,
    bookings,
    queries: [],
  };
}

function loadDb(): PersistedState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const init = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as PersistedState;
  } catch {
    const init = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
}

function saveDb(state: PersistedState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function signToken(user: DbUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      user_id: user.user_id,
      email: user.email,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 86400 * 7,
    })
  ).toString('base64');
  const sig = crypto.createHmac('sha256', APP_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function getAuthUser(req: express.Request, db: PersistedState): DbUser | null {
  const header = req.headers.authorization || '';
  const m = /^Bearer\s+(.+)$/i.exec(header);
  if (!m) return null;
  const parts = m[1].trim().split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = crypto.createHmac('sha256', APP_SECRET).update(payloadB64).digest('hex');
  if (expected !== sig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64').toString('utf-8'));
    if (!parsed.user_id || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return db.users.find((u) => u.user_id === parsed.user_id) || null;
  } catch {
    return null;
  }
}

function formatAirportClient(a: DbAirport) {
  return {
    id: `apt-${a.iata_code.toLowerCase()}`,
    dbId: a.airport_id,
    iataCode: a.iata_code,
    icaoCode: a.icao_code,
    name: a.airport_name,
    city: a.city,
    countryCode: a.country_code,
    countryName: a.country_name,
    latitude: a.latitude,
    longitude: a.longitude,
    elevationFt: a.elevation_ft,
    timezone: a.timezone,
  };
}

function formatFlightClient(f: DbFlight, airports: DbAirport[]) {
  const orig = airports.find((a) => a.iata_code === f.origin_iata) || airports[0];
  const dest = airports.find((a) => a.iata_code === f.dest_iata) || airports[1];
  const totalKm = haversineKm(orig.latitude, orig.longitude, dest.latitude, dest.longitude);
  const totalMiles = Math.round(totalKm * 0.621371 * 100) / 100;
  const frac = f.progress_percent / 100;
  const covKm = Math.round(totalKm * frac);
  const remKm = Math.max(0, Math.round(totalKm - covKm));
  const covMiles = Math.round(covKm * 0.621371);
  const remMiles = Math.round(remKm * 0.621371);
  const pos = interpolateLatLon(orig.latitude, orig.longitude, dest.latitude, dest.longitude, frac);
  const speedKmh = Math.max(200, f.current_speed_kts * 1.852);
  const remMin = f.status === 'LANDED' ? 0 : Math.max(1, Math.round((remKm / speedKmh) * 60));

  return {
    id: `flt-${f.flight_number.toLowerCase()}`,
    dbId: f.flight_id,
    flightNumber: f.flight_number,
    airline: f.airline,
    airlineCode: f.airline_code,
    aircraft: f.aircraft_type,
    registration: f.registration,
    originAirportId: `apt-${orig.iata_code.toLowerCase()}`,
    destinationAirportId: `apt-${dest.iata_code.toLowerCase()}`,
    origin: formatAirportClient(orig),
    destination: formatAirportClient(dest),
    departureTimeScheduled: f.departure_time,
    departureTimeActual: f.departure_time,
    arrivalTimeScheduled: f.arrival_time,
    arrivalTimeEstimated: f.arrival_time,
    status: f.status,
    ticketPriceUsd: f.ticket_price_usd,
    totalSeats: f.total_seats,
    availableSeats: f.available_seats,
    progressPercent: f.progress_percent,
    totalDistanceKm: totalKm,
    totalDistanceMiles: totalMiles,
    distanceCoveredKm: covKm,
    distanceCoveredMiles: covMiles,
    distanceRemainingKm: remKm,
    distanceRemainingMiles: remMiles,
    currentLatitude: pos.lat,
    currentLongitude: pos.lon,
    currentAltitudeFt: f.current_altitude_ft,
    currentGroundSpeedKts: f.current_speed_kts,
    currentHeadingDeg: 90,
    verticalSpeedFpm: 0,
    squawkCode: String(1000 + ((f.flight_id * 137) % 8000)),
    durationRemainingMinutes: remMin,
    gateDeparture: f.gate_departure,
    terminalDeparture: f.terminal_departure,
    gateArrival: f.gate_arrival,
    terminalArrival: f.terminal_arrival,
    baggageBelt: f.baggage_belt,
    waypoints: [],
    updatedAt: f.updated_at,
  };
}

// =========================================================================
// API ENDPOINTS (Mirrors php-backend/api/*.php identically)
// =========================================================================

// 1. AUTHENTICATION (/api/auth.php)
app.get('/api/auth.php', (req, res) => {
  const db = loadDb();
  const user = getAuthUser(req, db);
  if (!user) return res.status(401).json({ success: false, error: 'Unauthorized session' });
  const { password_hash: _, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
});

app.post('/api/auth.php', (req, res) => {
  const db = loadDb();
  const { action } = req.body || {};

  if (action === 'register') {
    const fullName = String(req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim() || null;

    if (!fullName || !email.includes('@') || password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Please provide full name, a valid email address, and a password of at least 6 characters.',
      });
    }

    if (db.users.some((u) => u.email === email)) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const newUser: DbUser = {
      user_id: db.nextUserId++,
      full_name: fullName,
      email,
      password_hash: sha256Hex(password),
      phone,
      role: 'PASSENGER',
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);

    const { password_hash: _, ...safeUser } = newUser;
    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token: signToken(newUser),
      user: safeUser,
    });
  }

  if (action === 'login') {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = db.users.find((u) => u.email === email);

    if (!user || user.password_hash !== sha256Hex(password)) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const { password_hash: _, ...safeUser } = user;
    return res.json({
      success: true,
      message: 'Signed in successfully.',
      token: signToken(user),
      user: safeUser,
    });
  }

  return res.status(400).json({ success: false, error: 'Invalid action specified.' });
});

// 2. AIRPORTS (/api/airports.php)
app.get('/api/airports.php', (req, res) => {
  const db = loadDb();
  res.json({
    success: true,
    airports: db.airports.map(formatAirportClient),
  });
});

// 3. FLIGHTS (/api/flights.php)
app.get('/api/flights.php', (req, res) => {
  const db = loadDb();
  const search = String(req.query.search || '').trim().toUpperCase();
  let rows = db.flights;

  if (search) {
    rows = rows.filter((f) => {
      const orig = db.airports.find((a) => a.iata_code === f.origin_iata);
      const dest = db.airports.find((a) => a.iata_code === f.dest_iata);
      return (
        f.flight_number.toUpperCase().includes(search) ||
        f.airline.toUpperCase().includes(search) ||
        f.origin_iata.includes(search) ||
        f.dest_iata.includes(search) ||
        (orig && orig.city.toUpperCase().includes(search)) ||
        (dest && dest.city.toUpperCase().includes(search))
      );
    });

    const authUser = getAuthUser(req, db);
    db.queries.unshift({
      query_id: db.nextQueryId++,
      user_id: authUser ? authUser.user_id : null,
      query_term: search,
      matched_flight_number: rows[0]?.flight_number || null,
      searched_at: new Date().toISOString(),
    });
    saveDb(db);
  }

  res.json({
    success: true,
    flights: rows.map((f) => formatFlightClient(f, db.airports)),
  });
});

app.post('/api/flights.php', (req, res) => {
  const db = loadDb();
  const { action, query_term, matched_flight_number } = req.body || {};
  if (action === 'log_query' && query_term) {
    const authUser = getAuthUser(req, db);
    db.queries.unshift({
      query_id: db.nextQueryId++,
      user_id: authUser ? authUser.user_id : null,
      query_term: String(query_term).trim().slice(0, 100),
      matched_flight_number: matched_flight_number || null,
      searched_at: new Date().toISOString(),
    });
    saveDb(db);
  }
  res.json({ success: true });
});

// 4. BOOKINGS, PAYMENTS, TICKETS & CANCELLATIONS (/api/bookings.php)
app.get('/api/bookings.php', (req, res) => {
  const db = loadDb();
  const authUser = getAuthUser(req, db);
  if (!authUser) return res.json({ success: true, bookings: [] });

  const all = req.query.all === '1';
  const rows = authUser.role === 'ADMIN' && all
    ? db.bookings
    : db.bookings.filter((b) => b.user_id === authUser.user_id);

  res.json({ success: true, bookings: rows });
});

app.post('/api/bookings.php', (req, res) => {
  const db = loadDb();
  const authUser = getAuthUser(req, db);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Please sign in first to book or manage tickets.' });
  }

  const body = req.body || {};
  const action = body.action || 'create';

  if (action === 'create') {
    const flightNumber = String(body.flight_number || '').trim().toUpperCase();
    const passengerName = String(body.passenger_name || '').trim();
    const passengerEmail = String(body.passenger_email || authUser.email).trim().toLowerCase();
    const passengerPhone = String(body.passenger_phone || '').trim() || 'N/A';
    const passportNumber = String(body.passport_number || '').trim().toUpperCase();
    const cabinClass = (['ECONOMY', 'BUSINESS', 'FIRST_CLASS'].includes(String(body.cabin_class).toUpperCase())
      ? String(body.cabin_class).toUpperCase()
      : 'ECONOMY') as DbBooking['cabin_class'];
    const seatNumber = String(body.seat_number || '14A').trim().toUpperCase();
    const paxCount = Math.max(1, Math.min(9, Number(body.passengers_count) || 1));
    const paymentMethod = (['CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'DIGITAL_WALLET'].includes(String(body.payment_method).toUpperCase())
      ? String(body.payment_method).toUpperCase()
      : 'CREDIT_CARD') as DbBooking['payment_method'];
    const cardLastFour = String(body.card_last_four || '4242').replace(/\D/g, '').slice(-4).padStart(4, '0');

    if (!flightNumber || !passengerName || !passportNumber) {
      return res.status(400).json({ success: false, error: 'Flight, passenger name, and passport number are required.' });
    }

    const flight = db.flights.find((f) => f.flight_number === flightNumber);
    if (!flight) {
      return res.status(404).json({ success: false, error: 'Selected flight not found.' });
    }
    if (flight.available_seats < paxCount) {
      return res.status(400).json({ success: false, error: 'Not enough available seats on this flight.' });
    }

    const mult = cabinClass === 'FIRST_CLASS' ? 2.6 : cabinClass === 'BUSINESS' ? 1.8 : 1.0;
    const totalAmount = Math.round(flight.ticket_price_usd * mult * paxCount * 100) / 100;
    const pnr = `PNR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const txRef = `TXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const tktNum = `TKT-${Math.floor(100 + Math.random() * 899)}-${Math.floor(1000000 + Math.random() * 8999999)}`;
    const boardingGrp = cabinClass === 'FIRST_CLASS' ? 'PRIORITY' : cabinClass === 'BUSINESS' ? 'GROUP A' : 'GROUP B';
    const orig = db.airports.find((a) => a.iata_code === flight.origin_iata);
    const dest = db.airports.find((a) => a.iata_code === flight.dest_iata);
    const nowIso = new Date().toISOString();

    const newBooking: DbBooking = {
      booking_id: db.nextBookingId++,
      booking_reference: pnr,
      user_id: authUser.user_id,
      flight_id: flight.flight_id,
      flight_number: flight.flight_number,
      airline: flight.airline,
      aircraft_type: flight.aircraft_type,
      flight_status: flight.status,
      origin_iata: flight.origin_iata,
      origin_city: orig?.city || flight.origin_iata,
      dest_iata: flight.dest_iata,
      dest_city: dest?.city || flight.dest_iata,
      departure_formatted: flight.departure_time,
      arrival_formatted: flight.arrival_time,
      passenger_name: passengerName,
      passenger_email: passengerEmail,
      passenger_phone: passengerPhone,
      passport_number: passportNumber,
      cabin_class: cabinClass,
      seat_number: seatNumber,
      passengers_count: paxCount,
      total_amount_usd: totalAmount,
      booking_status: 'CONFIRMED',
      booked_at: nowIso,
      cancelled_at: null,
      transaction_ref: txRef,
      payment_method: paymentMethod,
      card_last_four: cardLastFour,
      payment_status: 'PAID',
      paid_at: nowIso,
      ticket_number: tktNum,
      boarding_group: boardingGrp,
      gate: flight.gate_departure,
      terminal: flight.terminal_departure,
      ticket_status: 'ACTIVE',
    };

    flight.available_seats -= paxCount;
    flight.updated_at = nowIso;
    db.bookings.unshift(newBooking);
    saveDb(db);

    return res.status(201).json({
      success: true,
      booking_id: newBooking.booking_id,
      booking_reference: pnr,
      transaction_ref: txRef,
      ticket_number: tktNum,
      total_amount_usd: totalAmount,
      message: 'Booking confirmed, payment recorded, and e-ticket issued.',
    });
  }

  if (action === 'cancel') {
    const bookingId = Number(body.booking_id);
    const bk = db.bookings.find((b) => b.booking_id === bookingId);
    if (!bk) return res.status(404).json({ success: false, error: 'Booking not found.' });
    if (authUser.role !== 'ADMIN' && bk.user_id !== authUser.user_id) {
      return res.status(403).json({ success: false, error: 'Not authorized to cancel this booking.' });
    }
    if (bk.booking_status === 'CANCELLED') {
      return res.status(400).json({ success: false, error: 'Booking is already cancelled.' });
    }

    bk.booking_status = 'CANCELLED';
    bk.cancelled_at = new Date().toISOString();
    bk.payment_status = 'REFUNDED';
    bk.ticket_status = 'VOID';

    const flight = db.flights.find((f) => f.flight_id === bk.flight_id);
    if (flight) {
      flight.available_seats = Math.min(flight.total_seats, flight.available_seats + bk.passengers_count);
      flight.updated_at = new Date().toISOString();
    }

    saveDb(db);
    return res.json({ success: true, message: 'Booking cancelled, e-ticket voided, and refund processed.' });
  }

  return res.status(400).json({ success: false, error: 'Invalid booking action.' });
});

// 5. ADMIN FLIGHTS CRUD (/api/admin_flights.php)
app.all('/api/admin_flights.php', (req, res) => {
  const db = loadDb();
  const authUser = getAuthUser(req, db);
  if (!authUser || authUser.role !== 'ADMIN') {
    return res.status(403).json({ success: false, error: 'Administrator access required.' });
  }

  if (req.method === 'GET') {
    const confirmedBookings = db.bookings.filter((b) => b.booking_status === 'CONFIRMED').length;
    const cancelledBookings = db.bookings.filter((b) => b.booking_status === 'CANCELLED').length;
    const revenue = db.bookings
      .filter((b) => b.payment_status === 'PAID')
      .reduce((sum, b) => sum + b.total_amount_usd, 0);

    return res.json({
      success: true,
      summary: {
        total_flights: db.flights.length,
        confirmed_bookings: confirmedBookings,
        cancelled_bookings: cancelledBookings,
        total_revenue_usd: Math.round(revenue * 100) / 100,
        total_users: db.users.length,
      },
    });
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    const flightNumber = String(b.flight_number || '').trim().toUpperCase();
    const airline = String(b.airline || '').trim();
    const originIata = String(b.origin_code || '').trim().toUpperCase();
    const destIata = String(b.dest_code || '').trim().toUpperCase();

    if (!flightNumber || !airline || !originIata || !destIata || originIata === destIata) {
      return res.status(400).json({ success: false, error: 'Valid flight number, airline, and distinct airports are required.' });
    }

    const now = new Date();
    const fmt = (m: number) => new Date(now.getTime() + m * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newFlt: DbFlight = {
      flight_id: db.nextFlightId++,
      flight_number: flightNumber,
      airline,
      airline_code: String(b.airline_code || airline.slice(0, 3)).toUpperCase(),
      aircraft_type: String(b.aircraft || 'Boeing 777-300ER'),
      registration: String(b.registration || 'AP-GR1').toUpperCase(),
      origin_iata: originIata,
      dest_iata: destIata,
      status: 'IN_FLIGHT',
      ticket_price_usd: Math.max(50, Number(b.ticket_price_usd) || 450),
      total_seats: Math.max(20, Number(b.total_seats) || 280),
      available_seats: Math.max(20, Number(b.total_seats) || 280),
      progress_percent: Math.max(0, Math.min(100, Number(b.initial_progress) || 15)),
      current_altitude_ft: Number(b.altitude_ft) || 36000,
      current_speed_kts: Number(b.speed_kts) || 485,
      terminal_departure: String(b.terminal_departure || 'Main Terminal'),
      gate_departure: String(b.gate_departure || 'Gate 4'),
      terminal_arrival: 'Arrival Terminal',
      gate_arrival: 'Gate 8',
      baggage_belt: 'Belt 2',
      departure_time: fmt(0),
      arrival_time: fmt(180),
      updated_at: now.toISOString(),
    };

    db.flights = db.flights.filter((f) => f.flight_number !== flightNumber);
    db.flights.unshift(newFlt);
    saveDb(db);

    return res.status(201).json({
      success: true,
      flight_id: newFlt.flight_id,
      message: `Flight ${flightNumber} saved to database.`,
    });
  }

  if (req.method === 'PUT') {
    const b = req.body || {};
    const flightNumber = String(b.flight_number || '').trim().toUpperCase();
    const flt = db.flights.find((f) => f.flight_number === flightNumber);
    if (!flt) return res.status(404).json({ success: false, error: `Flight ${flightNumber} not found.` });

    if (b.status) flt.status = String(b.status);
    if (b.ticket_price_usd !== undefined) flt.ticket_price_usd = Number(b.ticket_price_usd);
    if (b.gate_departure) flt.gate_departure = String(b.gate_departure);
    if (b.terminal_departure) flt.terminal_departure = String(b.terminal_departure);
    if (b.current_altitude_ft !== undefined) flt.current_altitude_ft = Number(b.current_altitude_ft);
    if (b.current_speed_kts !== undefined) flt.current_speed_kts = Number(b.current_speed_kts);
    if (b.progress_percent !== undefined) flt.progress_percent = Number(b.progress_percent);
    flt.updated_at = new Date().toISOString();

    saveDb(db);
    return res.json({ success: true, message: `Flight ${flightNumber} updated in database.` });
  }

  if (req.method === 'DELETE') {
    const flightNumber = String(req.query.flight_number || req.body?.flight_number || '').trim().toUpperCase();
    const before = db.flights.length;
    db.flights = db.flights.filter((f) => f.flight_number !== flightNumber);
    if (db.flights.length === before) {
      return res.status(404).json({ success: false, error: `Flight ${flightNumber} not found.` });
    }
    saveDb(db);
    return res.json({ success: true, message: `Flight ${flightNumber} deleted from database.` });
  }

  return res.status(405).json({ success: false, error: 'Method not allowed.' });
});

// =========================================================================
// VITE DEV SERVER MIDDLEWARE INTEGRATION
// =========================================================================

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[GRIS Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

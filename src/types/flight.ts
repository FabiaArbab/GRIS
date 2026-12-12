/**
 * Live Flight Tracking & Aviation Route Intelligence System
 * Entity Type Definitions
 */

export type FlightStatus = 'SCHEDULED' | 'BOARDING' | 'DEPARTED' | 'IN_FLIGHT' | 'APPROACHING' | 'LANDED' | 'DELAYED' | 'DIVERTED';

export interface Country {
  code: string; // ISO 2-letter, e.g. "PK", "AE", "US", "GB", "DE"
  name: string;
  flagEmoji: string;
  continent: string;
}

export interface Airport {
  id: string;
  iataCode: string; // e.g. "KHI", "LHE", "DXB", "LHR", "JFK"
  icaoCode: string; // e.g. "OPKC", "OPLA", "OMDB", "EGLL", "KJFK"
  name: string;
  city: string;
  countryCode: string;
  countryName: string;
  latitude: number;
  longitude: number;
  elevationFt: number;
  timezone: string;
}

export interface FlightWaypoint {
  lat: number;
  lon: number;
  name?: string;
}

export interface Flight {
  id: string;
  flightNumber: string; // e.g. "PK302", "EK501", "BA117"
  airline: string;
  airlineCode: string;
  aircraft: string; // e.g. "Boeing 777-300ER", "Airbus A350-900", "Airbus A320"
  registration: string; // e.g. "AP-BHV", "A6-EQO"
  originAirportId: string;
  destinationAirportId: string;
  origin: Airport;
  destination: Airport;
  departureTimeScheduled: string;
  departureTimeActual: string;
  arrivalTimeScheduled: string;
  arrivalTimeEstimated: string;
  status: FlightStatus;
  progressPercent: number; // 0 - 100
  totalDistanceKm: number;
  totalDistanceMiles: number;
  distanceCoveredKm: number;
  distanceCoveredMiles: number;
  distanceRemainingKm: number;
  distanceRemainingMiles: number;
  currentLatitude: number;
  currentLongitude: number;
  currentAltitudeFt: number;
  currentGroundSpeedKts: number;
  currentHeadingDeg: number;
  verticalSpeedFpm: number;
  squawkCode: string;
  durationRemainingMinutes: number;
  gateDeparture?: string;
  terminalDeparture?: string;
  gateArrival?: string;
  terminalArrival?: string;
  baggageBelt?: string;
  ticketPriceUsd?: number;
  totalSeats?: number;
  availableSeats?: number;
  waypoints: FlightWaypoint[];
  updatedAt: string;
}

export interface TrackingLog {
  id: string;
  flightId: string;
  flightNumber: string;
  latitude: number;
  longitude: number;
  altitudeFt: number;
  groundSpeedKts: number;
  headingDeg: number;
  recordedAt: string;
}

export interface UserFlightQuery {
  id: string;
  queryTerm: string;
  matchedFlightNumber?: string;
  clientIp: string;
  timestamp: string;
}

export type AppUserRole = 'PASSENGER' | 'ADMIN';

export interface AppAccount {
  user_id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: AppUserRole;
  created_at?: string;
}

export type CabinClass = 'ECONOMY' | 'BUSINESS' | 'FIRST_CLASS';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'BANK_TRANSFER' | 'DIGITAL_WALLET';

export interface BookingRecord {
  booking_id: number;
  booking_reference: string;
  user_id: number;
  flight_id: number;
  passenger_name: string;
  passenger_email: string;
  passenger_phone: string;
  passport_number: string;
  cabin_class: CabinClass;
  seat_number: string;
  passengers_count: number;
  total_amount_usd: number;
  booking_status: 'CONFIRMED' | 'CANCELLED';
  booked_at: string;
  cancelled_at?: string | null;

  flight_number: string;
  airline: string;
  aircraft_type: string;
  flight_status: string;
  departure_formatted?: string;
  arrival_formatted?: string;
  origin_iata: string;
  origin_city: string;
  dest_iata: string;
  dest_city: string;

  transaction_ref?: string;
  payment_method?: PaymentMethod;
  card_last_four?: string;
  payment_status?: 'PAID' | 'REFUNDED' | 'FAILED';
  paid_at?: string;

  ticket_number?: string;
  boarding_group?: string;
  gate?: string;
  terminal?: string;
  ticket_status?: 'ACTIVE' | 'BOARDED' | 'VOID';
}

export interface AdminSummary {
  total_flights: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  total_revenue_usd: number;
  total_users: number;
}

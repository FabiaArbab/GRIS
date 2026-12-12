import { Airport, Country, Flight, FlightStatus, TrackingLog, UserFlightQuery } from '../types/flight';
import { apiClient } from './apiClient';

export const COUNTRIES: Country[] = [
  { code: 'PK', name: 'Pakistan', flagEmoji: '🇵🇰', continent: 'Asia' },
  { code: 'AE', name: 'United Arab Emirates', flagEmoji: '🇦🇪', continent: 'Asia' },
  { code: 'US', name: 'United States', flagEmoji: '🇺🇸', continent: 'North America' },
  { code: 'GB', name: 'United Kingdom', flagEmoji: '🇬🇧', continent: 'Europe' },
  { code: 'DE', name: 'Germany', flagEmoji: '🇩🇪', continent: 'Europe' },
  { code: 'QA', name: 'Qatar', flagEmoji: '🇶🇦', continent: 'Asia' },
  { code: 'SG', name: 'Singapore', flagEmoji: '🇸🇬', continent: 'Asia' },
  { code: 'FR', name: 'France', flagEmoji: '🇫🇷', continent: 'Europe' },
  { code: 'TR', name: 'Turkey', flagEmoji: '🇹🇷', continent: 'Europe/Asia' },
  { code: 'JP', name: 'Japan', flagEmoji: '🇯🇵', continent: 'Asia' },
  { code: 'AU', name: 'Australia', flagEmoji: '🇦🇺', continent: 'Oceania' },
  { code: 'SA', name: 'Saudi Arabia', flagEmoji: '🇸🇦', continent: 'Asia' },
  { code: 'CA', name: 'Canada', flagEmoji: '🇨🇦', continent: 'North America' },
];

export const INITIAL_AIRPORTS: Airport[] = [
  {
    id: 'apt-khi',
    iataCode: 'KHI',
    icaoCode: 'OPKC',
    name: 'Jinnah International Airport',
    city: 'Karachi',
    countryCode: 'PK',
    countryName: 'Pakistan',
    latitude: 24.9065,
    longitude: 67.1608,
    elevationFt: 100,
    timezone: 'Asia/Karachi',
  },
  {
    id: 'apt-lhe',
    iataCode: 'LHE',
    icaoCode: 'OPLA',
    name: 'Allama Iqbal International Airport',
    city: 'Lahore',
    countryCode: 'PK',
    countryName: 'Pakistan',
    latitude: 31.5216,
    longitude: 74.4036,
    elevationFt: 712,
    timezone: 'Asia/Karachi',
  },
  {
    id: 'apt-isb',
    iataCode: 'ISB',
    icaoCode: 'OPIS',
    name: 'Islamabad International Airport',
    city: 'Islamabad',
    countryCode: 'PK',
    countryName: 'Pakistan',
    latitude: 33.5651,
    longitude: 72.8517,
    elevationFt: 1765,
    timezone: 'Asia/Karachi',
  },
  {
    id: 'apt-dxb',
    iataCode: 'DXB',
    icaoCode: 'OMDB',
    name: 'Dubai International Airport',
    city: 'Dubai',
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    latitude: 25.2532,
    longitude: 55.3657,
    elevationFt: 62,
    timezone: 'Asia/Dubai',
  },
  {
    id: 'apt-lhr',
    iataCode: 'LHR',
    icaoCode: 'EGLL',
    name: 'London Heathrow Airport',
    city: 'London',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.4700,
    longitude: -0.4543,
    elevationFt: 83,
    timezone: 'Europe/London',
  },
  {
    id: 'apt-jfk',
    iataCode: 'JFK',
    icaoCode: 'KJFK',
    name: 'John F. Kennedy International Airport',
    city: 'New York',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 40.6413,
    longitude: -73.7781,
    elevationFt: 13,
    timezone: 'America/New_York',
  },
  {
    id: 'apt-fra',
    iataCode: 'FRA',
    icaoCode: 'EDDF',
    name: 'Frankfurt Airport',
    city: 'Frankfurt',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 50.0379,
    longitude: 8.5622,
    elevationFt: 364,
    timezone: 'Europe/Berlin',
  },
  {
    id: 'apt-doh',
    iataCode: 'DOH',
    icaoCode: 'OTHH',
    name: 'Hamad International Airport',
    city: 'Doha',
    countryCode: 'QA',
    countryName: 'Qatar',
    latitude: 25.2731,
    longitude: 51.6081,
    elevationFt: 13,
    timezone: 'Asia/Qatar',
  },
  {
    id: 'apt-sin',
    iataCode: 'SIN',
    icaoCode: 'WSSS',
    name: 'Singapore Changi Airport',
    city: 'Singapore',
    countryCode: 'SG',
    countryName: 'Singapore',
    latitude: 1.3644,
    longitude: 103.9915,
    elevationFt: 22,
    timezone: 'Asia/Singapore',
  },
  {
    id: 'apt-hnd',
    iataCode: 'HND',
    icaoCode: 'RJTT',
    name: 'Tokyo Haneda Airport',
    city: 'Tokyo',
    countryCode: 'JP',
    countryName: 'Japan',
    latitude: 35.5494,
    longitude: 139.7798,
    elevationFt: 21,
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'apt-ist',
    iataCode: 'IST',
    icaoCode: 'LTFM',
    name: 'Istanbul Airport',
    city: 'Istanbul',
    countryCode: 'TR',
    countryName: 'Turkey',
    latitude: 41.2753,
    longitude: 28.7519,
    elevationFt: 325,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'apt-sfo',
    iataCode: 'SFO',
    icaoCode: 'KSFO',
    name: 'San Francisco International Airport',
    city: 'San Francisco',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 37.6213,
    longitude: -122.3790,
    elevationFt: 13,
    timezone: 'America/Los_Angeles',
  },
  {
    id: 'apt-syd',
    iataCode: 'SYD',
    icaoCode: 'YSSY',
    name: 'Sydney Kingsford Smith Airport',
    city: 'Sydney',
    countryCode: 'AU',
    countryName: 'Australia',
    latitude: -33.9399,
    longitude: 151.1753,
    elevationFt: 21,
    timezone: 'Australia/Sydney',
  },
  {
    id: 'apt-jed',
    iataCode: 'JED',
    icaoCode: 'OEJN',
    name: 'King Abdulaziz International Airport',
    city: 'Jeddah',
    countryCode: 'SA',
    countryName: 'Saudi Arabia',
    latitude: 21.6796,
    longitude: 39.1565,
    elevationFt: 48,
    timezone: 'Asia/Riyadh',
  },
];

// Great-circle distance calculations
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function kmToMiles(km: number): number {
  return Math.round(km * 0.621371);
}

// True bearing in degrees from point 1 to point 2
export function calculateBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * toRad) * Math.cos(lat2 * toRad);
  const x =
    Math.cos(lat1 * toRad) * Math.sin(lat2 * toRad) -
    Math.sin(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.cos((lon2 - lon1) * toRad);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round((bearing + 360) % 360);
}

// Great-circle intermediate waypoint interpolation (fraction between 0 and 1)
export function interpolateGreatCircle(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  fraction: number
): { lat: number; lon: number } {
  if (fraction <= 0) return { lat: lat1, lon: lon1 };
  if (fraction >= 1) return { lat: lat2, lon: lon2 };

  const toRad = Math.PI / 180;
  const phi1 = lat1 * toRad;
  const lambda1 = lon1 * toRad;
  const phi2 = lat2 * toRad;
  const lambda2 = lon2 * toRad;

  const delta = 2 * Math.asin(
    Math.sqrt(
      Math.sin((phi2 - phi1) / 2) ** 2 +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin((lambda2 - lambda1) / 2) ** 2
    )
  );

  if (delta === 0) return { lat: lat1, lon: lon1 };

  const A = Math.sin((1 - fraction) * delta) / Math.sin(delta);
  const B = Math.sin(fraction * delta) / Math.sin(delta);

  const x = A * Math.cos(phi1) * Math.cos(lambda1) + B * Math.cos(phi2) * Math.cos(lambda2);
  const y = A * Math.cos(phi1) * Math.sin(lambda1) + B * Math.cos(phi2) * Math.sin(lambda2);
  const z = A * Math.sin(phi1) + B * Math.sin(phi2);

  const phi = Math.atan2(z, Math.sqrt(x * x + y * y));
  const lambda = Math.atan2(y, x);

  return {
    lat: Number(((phi * 180) / Math.PI).toFixed(4)),
    lon: Number(((lambda * 180) / Math.PI).toFixed(4)),
  };
}

// Generate intermediate waypoints for display
export function generateRouteWaypoints(
  origin: Airport,
  destination: Airport,
  numPoints = 20
): { lat: number; lon: number }[] {
  const points: { lat: number; lon: number }[] = [];
  for (let i = 0; i <= numPoints; i++) {
    const fraction = i / numPoints;
    points.push(interpolateGreatCircle(origin.latitude, origin.longitude, destination.latitude, destination.longitude, fraction));
  }
  return points;
}

// Seed Flights matching user requests (PK302, EK501, BA117, LH400, etc.)
function createSeedFlights(airports: Airport[]): Flight[] {
  const getApt = (code: string) => airports.find((a) => a.iataCode === code)!;

  const flightConfigs = [
    {
      flightNumber: 'PK302',
      airline: 'Pakistan International Airlines',
      airlineCode: 'PIA',
      aircraft: 'Boeing 777-200ER',
      registration: 'AP-BHV',
      originCode: 'KHI',
      destCode: 'LHE',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 58.4,
      altitudeFt: 34000,
      speedKts: 465,
      gateDep: 'Gate 4',
      termDep: 'Jinnah Terminal',
      gateArr: 'Gate 2',
      termArr: 'Main Terminal',
      baggage: 'Belt 3',
      squawk: '4212',
    },
    {
      flightNumber: 'EK501',
      airline: 'Emirates',
      airlineCode: 'UAE',
      aircraft: 'Boeing 777-300ER',
      registration: 'A6-EQO',
      originCode: 'KHI',
      destCode: 'DXB',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 74.2,
      altitudeFt: 36000,
      speedKts: 490,
      gateDep: 'Gate 8',
      termDep: 'Jinnah Intl',
      gateArr: 'Gate B14',
      termArr: 'Terminal 3',
      baggage: 'Belt 7',
      squawk: '3104',
    },
    {
      flightNumber: 'BA117',
      airline: 'British Airways',
      airlineCode: 'BAW',
      aircraft: 'Boeing 787-9 Dreamliner',
      registration: 'G-ZBKA',
      originCode: 'LHR',
      destCode: 'JFK',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 62.0,
      altitudeFt: 38000,
      speedKts: 510,
      gateDep: 'Gate B32',
      termDep: 'Terminal 5',
      gateArr: 'Gate 12',
      termArr: 'Terminal 7',
      baggage: 'Belt 4',
      squawk: '5521',
    },
    {
      flightNumber: 'LH400',
      airline: 'Lufthansa',
      airlineCode: 'DLH',
      aircraft: 'Airbus A340-300',
      registration: 'D-AIGP',
      originCode: 'FRA',
      destCode: 'JFK',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 41.5,
      altitudeFt: 35000,
      speedKts: 480,
      gateDep: 'Gate Z25',
      termDep: 'Terminal 1',
      gateArr: 'Gate 4',
      termArr: 'Terminal 1',
      baggage: 'Belt 2',
      squawk: '1240',
    },
    {
      flightNumber: 'QR001',
      airline: 'Qatar Airways',
      airlineCode: 'QTR',
      aircraft: 'Airbus A350-1000',
      registration: 'A7-ANA',
      originCode: 'DOH',
      destCode: 'LHR',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 82.0,
      altitudeFt: 39000,
      speedKts: 505,
      gateDep: 'Gate C12',
      termDep: 'Main Terminal',
      gateArr: 'Gate 34',
      termArr: 'Terminal 4',
      baggage: 'Belt 6',
      squawk: '6743',
    },
    {
      flightNumber: 'SQ321',
      airline: 'Singapore Airlines',
      airlineCode: 'SIA',
      aircraft: 'Boeing 777-300ER',
      registration: '9V-SWM',
      originCode: 'LHR',
      destCode: 'SIN',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 36.8,
      altitudeFt: 37000,
      speedKts: 515,
      gateDep: 'Gate B36',
      termDep: 'Terminal 2',
      gateArr: 'Gate B4',
      termArr: 'Terminal 3',
      baggage: 'Belt 5',
      squawk: '2105',
    },
    {
      flightNumber: 'TK001',
      airline: 'Turkish Airlines',
      airlineCode: 'THY',
      aircraft: 'Boeing 787-9',
      registration: 'TC-LLA',
      originCode: 'IST',
      destCode: 'JFK',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 49.0,
      altitudeFt: 36000,
      speedKts: 495,
      gateDep: 'Gate F08',
      termDep: 'Main Terminal',
      gateArr: 'Gate 9',
      termArr: 'Terminal 1',
      baggage: 'Belt 8',
      squawk: '7120',
    },
    {
      flightNumber: 'JL001',
      airline: 'Japan Airlines',
      airlineCode: 'JAL',
      aircraft: 'Airbus A350-1000',
      registration: 'JA01WJ',
      originCode: 'SFO',
      destCode: 'HND',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 70.5,
      altitudeFt: 40000,
      speedKts: 520,
      gateDep: 'Gate G94',
      termDep: 'International G',
      gateArr: 'Gate 112',
      termArr: 'Terminal 3',
      baggage: 'Belt 2',
      squawk: '4410',
    },
    {
      flightNumber: 'SV701',
      airline: 'Saudia',
      airlineCode: 'SVA',
      aircraft: 'Boeing 787-9',
      registration: 'HZ-ARF',
      originCode: 'KHI',
      destCode: 'JED',
      status: 'IN_FLIGHT' as FlightStatus,
      progressPercent: 28.0,
      altitudeFt: 33000,
      speedKts: 475,
      gateDep: 'Gate 6',
      termDep: 'Jinnah Terminal',
      gateArr: 'Gate 22',
      termArr: 'Terminal 1',
      baggage: 'Belt 11',
      squawk: '3514',
    },
  ];

  const now = new Date();

  return flightConfigs.map((cfg, idx) => {
    const origin = getApt(cfg.originCode);
    const dest = getApt(cfg.destCode);
    const totalDist = calculateDistanceKm(origin.latitude, origin.longitude, dest.latitude, dest.longitude);
    const totalMiles = kmToMiles(totalDist);
    const frac = cfg.progressPercent / 100;
    const coveredKm = Math.round(totalDist * frac);
    const coveredMiles = kmToMiles(coveredKm);
    const remKm = totalDist - coveredKm;
    const remMiles = totalMiles - coveredMiles;

    const currPos = interpolateGreatCircle(origin.latitude, origin.longitude, dest.latitude, dest.longitude, frac);
    const nextPos = interpolateGreatCircle(origin.latitude, origin.longitude, dest.latitude, dest.longitude, Math.min(1, frac + 0.01));
    const heading = calculateBearingDeg(currPos.lat, currPos.lon, nextPos.lat, nextPos.lon);

    // Calculate flight times
    const groundSpeedKmH = cfg.speedKts * 1.852;
    const totalHours = totalDist / groundSpeedKmH;
    const totalMinutes = Math.round(totalHours * 60);
    const remMinutes = Math.round((remKm / groundSpeedKmH) * 60);

    const depTime = new Date(now.getTime() - (totalMinutes - remMinutes) * 60000);
    const arrTime = new Date(now.getTime() + remMinutes * 60000);

    const waypoints = generateRouteWaypoints(origin, dest, 24);

    return {
      id: `flt-${cfg.flightNumber.toLowerCase()}`,
      flightNumber: cfg.flightNumber,
      airline: cfg.airline,
      airlineCode: cfg.airlineCode,
      aircraft: cfg.aircraft,
      registration: cfg.registration,
      originAirportId: origin.id,
      destinationAirportId: dest.id,
      origin,
      destination: dest,
      departureTimeScheduled: depTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      departureTimeActual: depTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      arrivalTimeScheduled: arrTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      arrivalTimeEstimated: arrTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: cfg.status,
      progressPercent: cfg.progressPercent,
      totalDistanceKm: totalDist,
      totalDistanceMiles: totalMiles,
      distanceCoveredKm: coveredKm,
      distanceCoveredMiles: coveredMiles,
      distanceRemainingKm: remKm,
      distanceRemainingMiles: remMiles,
      currentLatitude: currPos.lat,
      currentLongitude: currPos.lon,
      currentAltitudeFt: cfg.altitudeFt,
      currentGroundSpeedKts: cfg.speedKts,
      currentHeadingDeg: heading,
      verticalSpeedFpm: 0,
      squawkCode: cfg.squawk,
      durationRemainingMinutes: remMinutes,
      gateDeparture: cfg.gateDep,
      terminalDeparture: cfg.termDep,
      gateArrival: cfg.gateArr,
      terminalArrival: cfg.termArr,
      baggageBelt: cfg.baggage,
      ticketPriceUsd: Math.max(165, Math.round(totalDist * 0.12)),
      totalSeats: 320,
      availableSeats: 48,
      waypoints,
      updatedAt: now.toISOString(),
    };
  });
}

class FlightDatabaseService {
  private airports: Airport[] = [];
  private flights: Flight[] = [];
  private trackingLogs: TrackingLog[] = [];
  private userQueries: UserFlightQuery[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadFromStorage();
    this.startSimulationEngine();
    void this.syncFromServer();
  }

  public async syncFromServer(): Promise<void> {
    try {
      const [aptRes, fltRes] = await Promise.all([
        apiClient.fetchAirports(),
        apiClient.fetchFlights(),
      ]);

      if (aptRes.airports && aptRes.airports.length > 0) {
        this.airports = aptRes.airports;
      }
      if (fltRes.flights && fltRes.flights.length > 0) {
        this.flights = fltRes.flights.map((f) => ({
          ...f,
          waypoints:
            f.waypoints && f.waypoints.length > 0
              ? f.waypoints
              : generateRouteWaypoints(f.origin, f.destination, 24),
        }));
      }
      this.saveToStorage();
    } catch {
      // Keep local data if server is momentarily unavailable
    }
  }

  private loadFromStorage() {
    try {
      const storedApts = localStorage.getItem('gris_airports');
      const storedFlts = localStorage.getItem('gris_flights');
      const storedLogs = localStorage.getItem('gris_flight_logs');
      const storedQueries = localStorage.getItem('gris_flight_queries');

      this.airports = storedApts ? JSON.parse(storedApts) : INITIAL_AIRPORTS;
      this.flights = storedFlts ? JSON.parse(storedFlts) : createSeedFlights(this.airports);
      this.trackingLogs = storedLogs ? JSON.parse(storedLogs) : [];
      this.userQueries = storedQueries ? JSON.parse(storedQueries) : [];
    } catch {
      this.airports = INITIAL_AIRPORTS;
      this.flights = createSeedFlights(this.airports);
      this.trackingLogs = [];
      this.userQueries = [];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem('gris_airports', JSON.stringify(this.airports));
      localStorage.setItem('gris_flights', JSON.stringify(this.flights));
      localStorage.setItem('gris_flight_logs', JSON.stringify(this.trackingLogs.slice(0, 100)));
      localStorage.setItem('gris_flight_queries', JSON.stringify(this.userQueries.slice(0, 50)));
    } catch {
      // LocalStorage fallback
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  public getAirports(): Airport[] {
    return [...this.airports];
  }

  public getFlights(): Flight[] {
    return [...this.flights];
  }

  public getFlightByNumber(flightNumber: string): Flight | undefined {
    const clean = flightNumber.trim().toUpperCase().replace(/\s+/g, '');
    return this.flights.find(
      (f) =>
        f.flightNumber.toUpperCase() === clean ||
        f.flightNumber.toUpperCase().replace(/\s+/g, '') === clean
    );
  }

  public getTrackingLogs(): TrackingLog[] {
    return [...this.trackingLogs];
  }

  public getUserQueries(): UserFlightQuery[] {
    return [...this.userQueries];
  }

  public recordUserQuery(term: string, matchedFlight?: string) {
    const newQuery: UserFlightQuery = {
      id: `query-${Date.now().toString(36)}`,
      queryTerm: term.trim().toUpperCase(),
      matchedFlightNumber: matchedFlight,
      clientIp: 'Active Session',
      timestamp: new Date().toISOString(),
    };
    this.userQueries.unshift(newQuery);
    if (this.userQueries.length > 50) this.userQueries.pop();
    this.saveToStorage();
    void apiClient.logFlightQuery(term.trim().toUpperCase(), matchedFlight).catch(() => {});
  }

  public updateFlightLocal(flightNumber: string, updates: Partial<Flight>) {
    this.flights = this.flights.map((f) =>
      f.flightNumber.toUpperCase() === flightNumber.toUpperCase()
        ? { ...f, ...updates, updatedAt: new Date().toISOString() }
        : f
    );
    this.saveToStorage();
  }

  public deleteFlightLocal(flightNumber: string) {
    this.flights = this.flights.filter(
      (f) => f.flightNumber.toUpperCase() !== flightNumber.toUpperCase()
    );
    this.saveToStorage();
  }

  public addAirport(airportData: Omit<Airport, 'id'>): Airport {
    const id = `apt-${airportData.iataCode.toLowerCase()}`;
    const newApt: Airport = {
      ...airportData,
      id,
    };
    this.airports.push(newApt);
    this.saveToStorage();
    return newApt;
  }

  public addFlight(params: {
    flightNumber: string;
    airline: string;
    airlineCode: string;
    aircraft: string;
    registration: string;
    originCode: string;
    destCode: string;
    speedKts?: number;
    altitudeFt?: number;
    initialProgress?: number;
  }): Flight {
    const origin = this.airports.find((a) => a.iataCode === params.originCode.toUpperCase());
    const dest = this.airports.find((a) => a.iataCode === params.destCode.toUpperCase());

    if (!origin || !dest) {
      throw new Error(`Invalid airport codes: origin (${params.originCode}) or dest (${params.destCode}) not found.`);
    }

    const totalDist = calculateDistanceKm(origin.latitude, origin.longitude, dest.latitude, dest.longitude);
    const totalMiles = kmToMiles(totalDist);
    const progress = params.initialProgress ?? 15;
    const frac = progress / 100;
    const coveredKm = Math.round(totalDist * frac);
    const coveredMiles = kmToMiles(coveredKm);
    const remKm = totalDist - coveredKm;
    const remMiles = totalMiles - coveredMiles;

    const currPos = interpolateGreatCircle(origin.latitude, origin.longitude, dest.latitude, dest.longitude, frac);
    const nextPos = interpolateGreatCircle(origin.latitude, origin.longitude, dest.latitude, dest.longitude, Math.min(1, frac + 0.01));
    const heading = calculateBearingDeg(currPos.lat, currPos.lon, nextPos.lat, nextPos.lon);

    const speed = params.speedKts || 480;
    const groundSpeedKmH = speed * 1.852;
    const remMinutes = Math.round((remKm / groundSpeedKmH) * 60);

    const now = new Date();
    const arrTime = new Date(now.getTime() + remMinutes * 60000);

    const newFlight: Flight = {
      id: `flt-${params.flightNumber.toLowerCase()}`,
      flightNumber: params.flightNumber.toUpperCase(),
      airline: params.airline,
      airlineCode: params.airlineCode.toUpperCase(),
      aircraft: params.aircraft,
      registration: params.registration,
      originAirportId: origin.id,
      destinationAirportId: dest.id,
      origin,
      destination: dest,
      departureTimeScheduled: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      departureTimeActual: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      arrivalTimeScheduled: arrTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      arrivalTimeEstimated: arrTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'IN_FLIGHT',
      progressPercent: progress,
      totalDistanceKm: totalDist,
      totalDistanceMiles: totalMiles,
      distanceCoveredKm: coveredKm,
      distanceCoveredMiles: coveredMiles,
      distanceRemainingKm: remKm,
      distanceRemainingMiles: remMiles,
      currentLatitude: currPos.lat,
      currentLongitude: currPos.lon,
      currentAltitudeFt: params.altitudeFt || 35000,
      currentGroundSpeedKts: speed,
      currentHeadingDeg: heading,
      verticalSpeedFpm: 0,
      squawkCode: `${Math.floor(1000 + Math.random() * 8999)}`,
      durationRemainingMinutes: remMinutes,
      gateDeparture: 'Gate 3',
      terminalDeparture: 'Main Terminal',
      gateArrival: 'Gate 7',
      terminalArrival: 'Arrival Terminal',
      baggageBelt: 'Belt 1',
      ticketPriceUsd: Math.max(180, Math.round(totalDist * 0.12)),
      totalSeats: 280,
      availableSeats: 280,
      waypoints: generateRouteWaypoints(origin, dest, 24),
      updatedAt: now.toISOString(),
    };

    // Remove existing with same flight number if any
    this.flights = this.flights.filter((f) => f.flightNumber !== newFlight.flightNumber);
    this.flights.unshift(newFlight);
    this.saveToStorage();
    return newFlight;
  }

  // Simulation loop: advances planes along their great-circle trajectory in real-time
  private startSimulationEngine() {
    setInterval(() => {
      let modified = false;
      const now = new Date();

      this.flights = this.flights.map((flight) => {
        if (flight.status !== 'IN_FLIGHT') return flight;

        // Advance progress by ~0.08% each tick (~2.5s)
        const nextProgress = flight.progressPercent + 0.08;
        if (nextProgress >= 100) {
          modified = true;
          return {
            ...flight,
            status: 'LANDED' as FlightStatus,
            progressPercent: 100,
            distanceCoveredKm: flight.totalDistanceKm,
            distanceCoveredMiles: flight.totalDistanceMiles,
            distanceRemainingKm: 0,
            distanceRemainingMiles: 0,
            currentLatitude: flight.destination.latitude,
            currentLongitude: flight.destination.longitude,
            durationRemainingMinutes: 0,
            currentAltitudeFt: 0,
            currentGroundSpeedKts: 0,
            updatedAt: now.toISOString(),
          };
        }

        const frac = nextProgress / 100;
        const coveredKm = Math.round(flight.totalDistanceKm * frac);
        const coveredMiles = kmToMiles(coveredKm);
        const remKm = flight.totalDistanceKm - coveredKm;
        const remMiles = flight.totalDistanceMiles - coveredMiles;

        const currPos = interpolateGreatCircle(
          flight.origin.latitude,
          flight.origin.longitude,
          flight.destination.latitude,
          flight.destination.longitude,
          frac
        );
        const nextPos = interpolateGreatCircle(
          flight.origin.latitude,
          flight.origin.longitude,
          flight.destination.latitude,
          flight.destination.longitude,
          Math.min(1, frac + 0.005)
        );
        const heading = calculateBearingDeg(currPos.lat, currPos.lon, nextPos.lat, nextPos.lon);

        const groundSpeedKmH = flight.currentGroundSpeedKts * 1.852;
        const remMinutes = Math.max(1, Math.round((remKm / groundSpeedKmH) * 60));

        modified = true;

        // Occasionally push to tracking log
        if (Math.random() < 0.2) {
          this.trackingLogs.unshift({
            id: `log-${Date.now().toString(36)}`,
            flightId: flight.id,
            flightNumber: flight.flightNumber,
            latitude: currPos.lat,
            longitude: currPos.lon,
            altitudeFt: flight.currentAltitudeFt,
            groundSpeedKts: flight.currentGroundSpeedKts,
            headingDeg: heading,
            recordedAt: now.toISOString(),
          });
          if (this.trackingLogs.length > 100) this.trackingLogs.pop();
        }

        return {
          ...flight,
          progressPercent: parseFloat(nextProgress.toFixed(2)),
          distanceCoveredKm: coveredKm,
          distanceCoveredMiles: coveredMiles,
          distanceRemainingKm: remKm,
          distanceRemainingMiles: remMiles,
          currentLatitude: currPos.lat,
          currentLongitude: currPos.lon,
          currentHeadingDeg: heading,
          durationRemainingMinutes: remMinutes,
          updatedAt: now.toISOString(),
        };
      });

      if (modified) {
        this.notify();
      }
    }, 2500);
  }
}

export const flightDb = new FlightDatabaseService();

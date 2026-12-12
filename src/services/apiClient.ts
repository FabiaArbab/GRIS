import { AdminSummary, AppAccount, Airport, BookingRecord, CabinClass, Flight, PaymentMethod } from '../types/flight';

const TOKEN_KEY = 'gris_session_token';
const USER_KEY = 'gris_session_user';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredAccount(): AppAccount | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AppAccount) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: AppAccount): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage issues
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage issues
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response' }));

  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data as T;
}

export const apiClient = {
  // Authentication
  async register(params: { full_name: string; email: string; password: string; phone?: string }) {
    const data = await apiRequest<{ success: true; token: string; user: AppAccount; message: string }>(
      '/api/auth.php',
      {
        method: 'POST',
        body: JSON.stringify({ action: 'register', ...params }),
      }
    );
    saveSession(data.token, data.user);
    return data;
  },

  async login(params: { email: string; password: string }) {
    const data = await apiRequest<{ success: true; token: string; user: AppAccount; message: string }>(
      '/api/auth.php',
      {
        method: 'POST',
        body: JSON.stringify({ action: 'login', ...params }),
      }
    );
    saveSession(data.token, data.user);
    return data;
  },

  async fetchMe() {
    const data = await apiRequest<{ success: true; user: AppAccount }>('/api/auth.php', {
      method: 'GET',
    });
    const token = getStoredToken();
    if (token) saveSession(token, data.user);
    return data.user;
  },

  // Airports & Flights
  async fetchAirports() {
    return apiRequest<{ success: true; airports: Airport[] }>('/api/airports.php');
  },

  async fetchFlights(search?: string) {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return apiRequest<{ success: true; flights: Flight[] }>(`/api/flights.php${qs}`);
  },

  async logFlightQuery(queryTerm: string, matchedFlightNumber?: string) {
    return apiRequest<{ success: true }>('/api/flights.php', {
      method: 'POST',
      body: JSON.stringify({
        action: 'log_query',
        query_term: queryTerm,
        matched_flight_number: matchedFlightNumber,
      }),
    });
  },

  // Bookings, Payments, Tickets & Cancellations
  async fetchBookings(allForAdmin = false) {
    const qs = allForAdmin ? '?all=1' : '';
    return apiRequest<{ success: true; bookings: BookingRecord[] }>(`/api/bookings.php${qs}`);
  },

  async createBooking(payload: {
    flight_number: string;
    passenger_name: string;
    passenger_email: string;
    passenger_phone: string;
    passport_number: string;
    cabin_class: CabinClass;
    seat_number: string;
    passengers_count: number;
    payment_method: PaymentMethod;
    card_last_four: string;
  }) {
    return apiRequest<{
      success: true;
      booking_id: number;
      booking_reference: string;
      transaction_ref: string;
      ticket_number: string;
      total_amount_usd: number;
      message: string;
    }>('/api/bookings.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'create', ...payload }),
    });
  },

  async cancelBooking(bookingId: number) {
    return apiRequest<{ success: true; message: string }>('/api/bookings.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel', booking_id: bookingId }),
    });
  },

  // Admin Operations
  async fetchAdminSummary() {
    return apiRequest<{ success: true; summary: AdminSummary }>('/api/admin_flights.php');
  },

  async adminAddFlight(payload: {
    flight_number: string;
    airline: string;
    airline_code: string;
    aircraft: string;
    registration: string;
    origin_code: string;
    dest_code: string;
    ticket_price_usd: number;
    total_seats: number;
    speed_kts: number;
    altitude_ft: number;
    initial_progress: number;
    gate_departure?: string;
    terminal_departure?: string;
  }) {
    return apiRequest<{ success: true; flight_id: number; message: string }>('/api/admin_flights.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async adminUpdateFlight(payload: {
    flight_number: string;
    status?: string;
    ticket_price_usd?: number;
    gate_departure?: string;
    terminal_departure?: string;
    current_altitude_ft?: number;
    current_speed_kts?: number;
    progress_percent?: number;
  }) {
    return apiRequest<{ success: true; message: string }>('/api/admin_flights.php', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async adminDeleteFlight(flightNumber: string) {
    return apiRequest<{ success: true; message: string }>(
      `/api/admin_flights.php?flight_number=${encodeURIComponent(flightNumber)}`,
      {
        method: 'DELETE',
      }
    );
  },
};

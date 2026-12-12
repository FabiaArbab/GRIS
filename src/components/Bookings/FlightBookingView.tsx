import React, { useEffect, useMemo, useState } from 'react';
import {
  Ticket,
  CreditCard,
  Plane,
  Calendar,
  User,
  Mail,
  Phone,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ArrowRight,
  Luggage,
  Armchair,
  ShieldCheck,
} from 'lucide-react';
import {
  AppAccount,
  BookingRecord,
  CabinClass,
  Flight,
  PaymentMethod,
} from '../../types/flight';
import { apiClient } from '../../services/apiClient';

interface FlightBookingViewProps {
  flights: Flight[];
  account: AppAccount | null;
  selectedFlight?: Flight;
  onOpenAuth: () => void;
  onBookingUpdated: () => Promise<void>;
  onSelectFlightForTracking: (flight: Flight) => void;
}

const CABIN_MULTIPLIER: Record<CabinClass, { label: string; factor: number }> = {
  ECONOMY: { label: 'Economy Class', factor: 1.0 },
  BUSINESS: { label: 'Business Class', factor: 1.8 },
  FIRST_CLASS: { label: 'First Class', factor: 2.6 },
};

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'CREDIT_CARD', label: 'Credit Card (Visa / Mastercard)' },
  { value: 'DEBIT_CARD', label: 'Debit Card' },
  { value: 'DIGITAL_WALLET', label: 'Digital Wallet' },
  { value: 'BANK_TRANSFER', label: 'Direct Bank Transfer' },
];

export const FlightBookingView: React.FC<FlightBookingViewProps> = ({
  flights,
  account,
  selectedFlight,
  onOpenAuth,
  onBookingUpdated,
  onSelectFlightForTracking,
}) => {
  const [flightFilter, setFlightFilter] = useState('');
  const [chosenFlightNumber, setChosenFlightNumber] = useState<string>(
    selectedFlight?.flightNumber || flights[0]?.flightNumber || ''
  );

  // Passenger & Payment form state
  const [passengerName, setPassengerName] = useState(account?.full_name || '');
  const [passengerEmail, setPassengerEmail] = useState(account?.email || '');
  const [passengerPhone, setPassengerPhone] = useState(account?.phone || '+92-300-1234567');
  const [passportNumber, setPassportNumber] = useState('');
  const [cabinClass, setCabinClass] = useState<CabinClass>('ECONOMY');
  const [seatNumber, setSeatNumber] = useState('14A');
  const [passengersCount, setPassengersCount] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CREDIT_CARD');
  const [cardLastFour, setCardLastFour] = useState('4242');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    booking_reference: string;
    ticket_number: string;
    transaction_ref: string;
    total_amount_usd: number;
  } | null>(null);

  // Bookings list & cancellation state
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  useEffect(() => {
    if (selectedFlight?.flightNumber) {
      setChosenFlightNumber(selectedFlight.flightNumber);
    }
  }, [selectedFlight?.flightNumber]);

  useEffect(() => {
    if (account) {
      if (!passengerName) setPassengerName(account.full_name);
      if (!passengerEmail) setPassengerEmail(account.email);
      if (account.phone && passengerPhone === '+92-300-1234567') {
        setPassengerPhone(account.phone);
      }
      void loadBookings();
    } else {
      setBookings([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.user_id]);

  const loadBookings = async () => {
    if (!account) return;
    setLoadingBookings(true);
    try {
      const res = await apiClient.fetchBookings(false);
      setBookings(res.bookings || []);
    } catch {
      // Keep current list on transient fetch errors
    } finally {
      setLoadingBookings(false);
    }
  };

  const filteredFlights = useMemo(() => {
    const q = flightFilter.trim().toLowerCase();
    if (!q) return flights;
    return flights.filter(
      (f) =>
        f.flightNumber.toLowerCase().includes(q) ||
        f.airline.toLowerCase().includes(q) ||
        f.origin.city.toLowerCase().includes(q) ||
        f.destination.city.toLowerCase().includes(q) ||
        f.origin.iataCode.toLowerCase().includes(q) ||
        f.destination.iataCode.toLowerCase().includes(q)
    );
  }, [flights, flightFilter]);

  const activeFlight = useMemo(
    () => flights.find((f) => f.flightNumber === chosenFlightNumber) || flights[0],
    [flights, chosenFlightNumber]
  );

  const baseFare = activeFlight?.ticketPriceUsd ?? 240;
  const totalEstimate = Number(
    (baseFare * CABIN_MULTIPLIER[cabinClass].factor * passengersCount).toFixed(2)
  );

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmation(null);

    if (!account) {
      onOpenAuth();
      return;
    }

    if (!activeFlight) {
      setError('Please select a flight first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.createBooking({
        flight_number: activeFlight.flightNumber,
        passenger_name: passengerName.trim(),
        passenger_email: passengerEmail.trim(),
        passenger_phone: passengerPhone.trim(),
        passport_number: passportNumber.trim().toUpperCase(),
        cabin_class: cabinClass,
        seat_number: seatNumber.trim().toUpperCase(),
        passengers_count: passengersCount,
        payment_method: paymentMethod,
        card_last_four: cardLastFour.replace(/\D/g, '').slice(-4).padStart(4, '0'),
      });

      setConfirmation({
        booking_reference: res.booking_reference,
        ticket_number: res.ticket_number,
        transaction_ref: res.transaction_ref,
        total_amount_usd: res.total_amount_usd,
      });

      await Promise.all([loadBookings(), onBookingUpdated()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    setCancellingId(bookingId);
    setError(null);
    try {
      await apiClient.cancelBooking(bookingId);
      setConfirmCancelId(null);
      await Promise.all([loadBookings(), onBookingUpdated()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-7xl w-full mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <Ticket className="w-5 h-5 text-cyan-400" />
            <span>Flight Reservations, Payments & Boarding Passes</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Select an international flight, reserve your cabin seat, complete payment, and manage your e-tickets.
          </p>
        </div>

        {!account ? (
          <button
            onClick={onOpenAuth}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors self-start md:self-auto"
          >
            Sign In to Book & View Tickets
          </button>
        ) : (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-300">
              Signed in as <strong className="text-white">{account.full_name}</strong>
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 text-xs text-rose-300 bg-rose-950/60 border border-rose-800/80 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {confirmation && (
        <div className="p-5 bg-emerald-950/40 border border-emerald-700/70 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-emerald-300">
                Booking Confirmed & E-Ticket Issued
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Booking Reference (PNR):{' '}
                <strong className="font-mono text-white">{confirmation.booking_reference}</strong> ·
                Ticket No:{' '}
                <strong className="font-mono text-cyan-300">{confirmation.ticket_number}</strong> ·
                Payment Ref:{' '}
                <strong className="font-mono text-slate-200">{confirmation.transaction_ref}</strong>
              </p>
            </div>
          </div>
          <div className="text-left md:text-right">
            <div className="text-[11px] text-slate-400">Total Paid</div>
            <div className="text-lg font-bold font-mono text-emerald-400">
              ${confirmation.total_amount_usd.toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Main Split: Flight Selector + Booking Checkout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Available Flights Selection */}
        <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100">1. Choose Your Flight</h2>
            <span className="text-[11px] text-slate-400">{filteredFlights.length} flights</span>
          </div>

          <input
            type="text"
            value={flightFilter}
            onChange={(e) => setFlightFilter(e.target.value)}
            placeholder="Filter by flight number, city, or airport code..."
            className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredFlights.map((f) => {
              const isSelected = activeFlight?.flightNumber === f.flightNumber;
              const avail = f.availableSeats ?? 48;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setChosenFlightNumber(f.flightNumber)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-500/80 shadow-md'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-cyan-400">
                        {f.flightNumber}
                      </span>
                      <span className="text-xs font-semibold text-slate-200">{f.airline}</span>
                    </div>
                    <span className="font-mono font-bold text-sm text-emerald-400">
                      ${(f.ticketPriceUsd ?? 240).toFixed(0)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-2 text-xs text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-white">{f.origin.iataCode}</span>
                      <span className="text-slate-400">{f.origin.city}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-mono font-bold text-white">{f.destination.iataCode}</span>
                      <span className="text-slate-400">{f.destination.city}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                    <span>
                      Dep {f.departureTimeScheduled} · Arr {f.arrivalTimeEstimated}
                    </span>
                    <span className={avail > 10 ? 'text-emerald-400' : 'text-amber-400'}>
                      {avail} seats left
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Passenger Info & Payment Checkout */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
          {activeFlight && (
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-cyan-400 font-semibold uppercase tracking-wide">
                  Selected Itinerary
                </div>
                <div className="text-sm font-bold text-white mt-0.5 flex items-center gap-2">
                  <span>{activeFlight.flightNumber}</span>
                  <span className="text-slate-500">·</span>
                  <span>
                    {activeFlight.origin.city} ({activeFlight.origin.iataCode}) →{' '}
                    {activeFlight.destination.city} ({activeFlight.destination.iataCode})
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {activeFlight.airline} · {activeFlight.aircraft} ·{' '}
                  {activeFlight.terminalDeparture || 'Main Terminal'} ({activeFlight.gateDeparture || 'Gate 4'})
                </div>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-[11px] text-slate-400">Estimated Total</div>
                <div className="text-2xl font-bold font-mono text-emerald-400">
                  ${totalEstimate.toFixed(2)}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleBookSubmit} className="space-y-4">
            <h2 className="text-sm font-bold text-slate-100">2. Passenger Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Passenger Full Name
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    placeholder="Full name as on passport"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Email for E-Ticket
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={passengerEmail}
                    onChange={(e) => setPassengerEmail(e.target.value)}
                    placeholder="passenger@example.com"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                    placeholder="+92-300-1234567"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Passport Number
                </label>
                <div className="relative">
                  <FileCheck2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={passportNumber}
                    onChange={(e) => setPassportNumber(e.target.value)}
                    placeholder="e.g. PK8831042"
                    className="w-full pl-8 pr-3 py-2 text-xs font-mono uppercase bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            </div>

            {/* Cabin, Seat & Passengers */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Cabin Class
                </label>
                <select
                  value={cabinClass}
                  onChange={(e) => setCabinClass(e.target.value as CabinClass)}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  <option value="ECONOMY">Economy (1.0x)</option>
                  <option value="BUSINESS">Business (1.8x)</option>
                  <option value="FIRST_CLASS">First Class (2.6x)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Preferred Seat
                </label>
                <div className="relative">
                  <Armchair className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={seatNumber}
                    onChange={(e) => setSeatNumber(e.target.value)}
                    placeholder="14A"
                    className="w-full pl-8 pr-3 py-2 text-xs font-mono uppercase bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Passengers
                </label>
                <input
                  type="number"
                  min={1}
                  max={9}
                  value={passengersCount}
                  onChange={(e) =>
                    setPassengersCount(Math.min(9, Math.max(1, parseInt(e.target.value) || 1)))
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Payment Details */}
            <h2 className="text-sm font-bold text-slate-100 pt-2">3. Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Payment Option
                </label>
                <div className="relative">
                  <CreditCard className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {PAYMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Card / Account Last 4 Digits
                </label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={cardLastFour}
                  onChange={(e) => setCardLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4242"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {!account
                  ? 'Sign In & Confirm Booking'
                  : submitting
                    ? 'Processing Booking & Payment...'
                    : `Pay $${totalEstimate.toFixed(2)} & Issue Boarding Pass`}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* My Bookings & Boarding Passes */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Luggage className="w-4 h-4 text-cyan-400" />
              <span>My Bookings & E-Tickets ({bookings.length})</span>
            </h2>
            <p className="text-xs text-slate-400">
              View confirmed reservations, boarding pass details, payment receipts, or cancel a trip.
            </p>
          </div>
          {account && (
            <button
              onClick={() => void loadBookings()}
              className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-colors"
            >
              Refresh List
            </button>
          )}
        </div>

        {!account ? (
          <div className="p-8 text-center bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
            <p className="text-xs text-slate-400">
              Sign in to view your saved flight reservations, payment receipts, and boarding passes.
            </p>
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
            >
              Sign In / Register
            </button>
          </div>
        ) : loadingBookings ? (
          <div className="p-6 text-center text-xs text-slate-400">Loading your reservations...</div>
        ) : bookings.length === 0 ? (
          <div className="p-8 text-center bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400">
            No bookings found yet. Select a flight above to reserve your ticket.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookings.map((b) => {
              const isCancelled = b.booking_status === 'CANCELLED';
              const matchingFlight = flights.find((f) => f.flightNumber === b.flight_number);

              return (
                <div
                  key={b.booking_id}
                  className={`rounded-2xl border p-5 space-y-4 ${
                    isCancelled
                      ? 'bg-slate-950/50 border-slate-800/80 opacity-80'
                      : 'bg-slate-950/90 border-slate-700/80'
                  }`}
                >
                  {/* Ticket Top Strip */}
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-cyan-400">
                          {b.flight_number}
                        </span>
                        <span className="text-xs font-semibold text-slate-200">{b.airline}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        PNR: <strong className="font-mono text-white">{b.booking_reference}</strong>
                        {b.ticket_number && (
                          <>
                            {' '}
                            · E-Ticket:{' '}
                            <strong className="font-mono text-cyan-300">{b.ticket_number}</strong>
                          </>
                        )}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                        isCancelled
                          ? 'bg-rose-950 text-rose-300 border border-rose-800/70'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-700/70'
                      }`}
                    >
                      {b.booking_status}
                    </span>
                  </div>

                  {/* Route */}
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <div className="text-lg font-bold font-mono text-white">{b.origin_iata}</div>
                      <div className="text-slate-400">{b.origin_city}</div>
                    </div>
                    <div className="flex flex-col items-center text-slate-500">
                      <Plane className="w-4 h-4 text-cyan-400" />
                      <span className="text-[10px] mt-0.5">{b.cabin_class.replace('_', ' ')}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold font-mono text-emerald-400">
                        {b.dest_iata}
                      </div>
                      <div className="text-slate-400">{b.dest_city}</div>
                    </div>
                  </div>

                  {/* Boarding Pass Details Grid */}
                  <div className="grid grid-cols-4 gap-2 bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Passenger</span>
                      <span className="text-slate-200 font-semibold truncate block">
                        {b.passenger_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Seat</span>
                      <span className="font-mono text-cyan-300 font-bold">{b.seat_number}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Gate / Group</span>
                      <span className="text-slate-200 font-semibold">
                        {b.gate || 'Gate 4'} · {b.boarding_group || 'Group A'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block">Payment</span>
                      <span
                        className={`font-semibold ${
                          b.payment_status === 'REFUNDED' ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        ${b.total_amount_usd.toFixed(0)} ({b.payment_status || 'PAID'})
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Booked {new Date(b.booked_at).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {matchingFlight && (
                        <button
                          type="button"
                          onClick={() => onSelectFlightForTracking(matchingFlight)}
                          className="px-2.5 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg border border-slate-700 transition-colors"
                        >
                          Track Flight
                        </button>
                      )}

                      {!isCancelled &&
                        (confirmCancelId === b.booking_id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={cancellingId === b.booking_id}
                              onClick={() => void handleCancelBooking(b.booking_id)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors"
                            >
                              {cancellingId === b.booking_id ? 'Cancelling...' : 'Confirm Cancel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="px-2 py-1 text-[11px] bg-slate-800 text-slate-300 rounded-lg"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(b.booking_id)}
                            className="px-2.5 py-1 text-[11px] font-medium bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 rounded-lg border border-rose-800/70 transition-colors flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel Ticket</span>
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

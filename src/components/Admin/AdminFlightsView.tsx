import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Plane,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  DollarSign,
  Users,
  Ticket,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  AdminSummary,
  AppAccount,
  BookingRecord,
  Flight,
  FlightStatus,
} from '../../types/flight';
import { apiClient } from '../../services/apiClient';

interface AdminFlightsViewProps {
  account: AppAccount | null;
  flights: Flight[];
  onOpenAuth: () => void;
  onOpenAddFlight: () => void;
  onFlightsChanged: () => Promise<void>;
}

const FLIGHT_STATUSES: FlightStatus[] = [
  'SCHEDULED',
  'BOARDING',
  'DEPARTED',
  'IN_FLIGHT',
  'APPROACHING',
  'LANDED',
  'DELAYED',
  'DIVERTED',
];

export const AdminFlightsView: React.FC<AdminFlightsViewProps> = ({
  account,
  flights,
  onOpenAuth,
  onOpenAddFlight,
  onFlightsChanged,
}) => {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [allBookings, setAllBookings] = useState<BookingRecord[]>([]);
  const [editingFlightNumber, setEditingFlightNumber] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<string>('IN_FLIGHT');
  const [editPrice, setEditPrice] = useState<number>(250);
  const [editGate, setEditGate] = useState<string>('Gate 1');
  const [editTerminal, setEditTerminal] = useState<string>('Main Terminal');
  const [editProgress, setEditProgress] = useState<number>(50);

  const [confirmDeleteFlight, setConfirmDeleteFlight] = useState<string | null>(null);
  const [confirmCancelBookingId, setConfirmCancelBookingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isAdmin = account?.role === 'ADMIN';

  const loadAdminData = async () => {
    if (!isAdmin) return;
    try {
      const [sumRes, bkgRes] = await Promise.all([
        apiClient.fetchAdminSummary(),
        apiClient.fetchBookings(true),
      ]);
      setSummary(sumRes.summary);
      setAllBookings(bkgRes.bookings || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load operations overview.');
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, flights.length]);

  const startEditing = (f: Flight) => {
    setEditingFlightNumber(f.flightNumber);
    setEditStatus(f.status);
    setEditPrice(f.ticketPriceUsd ?? 240);
    setEditGate(f.gateDeparture || 'Gate 1');
    setEditTerminal(f.terminalDeparture || 'Main Terminal');
    setEditProgress(Math.round(f.progressPercent));
    setError(null);
    setNotice(null);
  };

  const handleSaveEdit = async (flightNumber: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.adminUpdateFlight({
        flight_number: flightNumber,
        status: editStatus,
        ticket_price_usd: Number(editPrice),
        gate_departure: editGate.trim(),
        terminal_departure: editTerminal.trim(),
        progress_percent: Math.min(100, Math.max(0, Number(editProgress))),
      });
      setEditingFlightNumber(null);
      setNotice(`Flight ${flightNumber} updated.`);
      await Promise.all([onFlightsChanged(), loadAdminData()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update flight.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFlight = async (flightNumber: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.adminDeleteFlight(flightNumber);
      setConfirmDeleteFlight(null);
      setNotice(`Flight ${flightNumber} removed.`);
      await Promise.all([onFlightsChanged(), loadAdminData()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete flight.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminCancelBooking = async (bookingId: number) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.cancelBooking(bookingId);
      setConfirmCancelBookingId(null);
      setNotice('Reservation cancelled and passenger seat restored.');
      await Promise.all([onFlightsChanged(), loadAdminData()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-950/70 border border-amber-700/60 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
          </div>
          <h2 className="text-lg font-bold text-slate-100">Airline Operations Portal</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sign in with an Airline Administrator account to add new flights, adjust fares and gate assignments, update flight status, and oversee passenger bookings.
          </p>
          <button
            onClick={onOpenAuth}
            className="w-full py-2.5 px-4 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors"
          >
            Sign In as Administrator
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-7xl w-full mx-auto space-y-6">
      {/* Header */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span>Airline Operations & Fleet Administration</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Add new flights, update schedules, adjust fares & gates, and monitor passenger reservations.
          </p>
        </div>

        <button
          onClick={onOpenAddFlight}
          className="px-4 py-2 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors flex items-center gap-1.5 self-start md:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add New Flight</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 text-xs text-rose-300 bg-rose-950/60 border border-rose-800/80 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3.5 text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-800/80 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Operations KPI Summary */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Active Flights</span>
              <Plane className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-1">
              {summary.total_flights}
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Confirmed Bookings</span>
              <Ticket className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
              {summary.confirmed_bookings}
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Cancelled Bookings</span>
              <XCircle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-rose-300 mt-1">
              {summary.cancelled_bookings}
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Net Revenue</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-300 mt-1">
              ${summary.total_revenue_usd.toLocaleString()}
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Registered Accounts</span>
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-100 mt-1">
              {summary.total_users}
            </div>
          </div>
        </div>
      )}

      {/* Fleet Management Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Fleet & Flight Schedule Management</h2>
            <p className="text-xs text-slate-400">
              Update flight status, fares, gate assignments, or remove flights from service.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Flight</th>
                <th className="px-4 py-3 font-semibold">Airline & Route</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Terminal & Gate</th>
                <th className="px-4 py-3 font-semibold text-right">Base Fare ($)</th>
                <th className="px-4 py-3 font-semibold text-right">Progress (%)</th>
                <th className="px-4 py-3 font-semibold text-right">Seats</th>
                <th className="px-4 py-3 font-semibold text-right">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {flights.map((f) => {
                const isEditing = editingFlightNumber === f.flightNumber;
                return (
                  <tr key={f.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-cyan-400">{f.flightNumber}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-100">{f.airline}</div>
                      <div className="text-[11px] text-slate-400">
                        {f.origin.iataCode} → {f.destination.iataCode} ({f.origin.city} to{' '}
                        {f.destination.city})
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {isEditing ? (
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="px-2 py-1 text-xs bg-slate-950 border border-cyan-500 rounded text-slate-100"
                        >
                          {FLIGHT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[11px] font-semibold text-emerald-400">
                          {f.status.replace('_', ' ')}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div className="flex flex-col gap-1">
                          <input
                            type="text"
                            value={editTerminal}
                            onChange={(e) => setEditTerminal(e.target.value)}
                            className="px-2 py-1 text-[11px] bg-slate-950 border border-slate-700 rounded text-slate-100 w-28"
                            placeholder="Terminal"
                          />
                          <input
                            type="text"
                            value={editGate}
                            onChange={(e) => setEditGate(e.target.value)}
                            className="px-2 py-1 text-[11px] bg-slate-950 border border-slate-700 rounded text-slate-100 w-28"
                            placeholder="Gate"
                          />
                        </div>
                      ) : (
                        <div>
                          <div className="text-slate-200">{f.terminalDeparture || 'Main Terminal'}</div>
                          <div className="text-[11px] text-slate-400">
                            {f.gateDeparture || 'Gate 1'}
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min={50}
                          value={editPrice}
                          onChange={(e) => setEditPrice(parseFloat(e.target.value) || 200)}
                          className="px-2 py-1 text-xs bg-slate-950 border border-cyan-500 rounded text-slate-100 w-20 text-right"
                        />
                      ) : (
                        <span className="text-emerald-400 font-bold">
                          ${(f.ticketPriceUsd ?? 240).toFixed(0)}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={editProgress}
                          onChange={(e) => setEditProgress(parseFloat(e.target.value) || 0)}
                          className="px-2 py-1 text-xs bg-slate-950 border border-cyan-500 rounded text-slate-100 w-16 text-right"
                        />
                      ) : (
                        <span>{f.progressPercent.toFixed(1)}%</span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-mono text-slate-300">
                      {f.availableSeats ?? 48}/{f.totalSeats ?? 320}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSaveEdit(f.flightNumber)}
                            className="p-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-md"
                            title="Save changes"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingFlightNumber(null)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md"
                            title="Cancel editing"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : confirmDeleteFlight === f.flightNumber ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteFlight(f.flightNumber)}
                            className="px-2 py-1 text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFlight(null)}
                            className="px-2 py-1 text-[11px] bg-slate-800 text-slate-300 rounded"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditing(f)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-md border border-slate-700"
                            title="Edit Flight"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFlight(f.flightNumber)}
                            className="p-1.5 bg-rose-950/70 hover:bg-rose-900 text-rose-300 rounded-md border border-rose-800/70"
                            title="Remove Flight"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Passenger Bookings & Revenue Ledger */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              All Passenger Reservations ({allBookings.length})
            </h2>
            <p className="text-xs text-slate-400">
              Review customer bookings, payment receipts, issued tickets, and cancellations.
            </p>
          </div>
          <button
            onClick={() => void loadAdminData()}
            className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-colors"
          >
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold">PNR & Ticket</th>
                <th className="px-4 py-3 font-semibold">Passenger</th>
                <th className="px-4 py-3 font-semibold">Flight & Route</th>
                <th className="px-4 py-3 font-semibold">Cabin / Seat</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Booking Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {allBookings.map((b) => (
                <tr key={b.booking_id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-cyan-400">{b.booking_reference}</div>
                    <div className="text-[11px] text-slate-400">{b.ticket_number || '—'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-100">{b.passenger_name}</div>
                    <div className="text-[11px] text-slate-400">{b.passenger_email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-slate-200">{b.flight_number}</div>
                    <div className="text-[11px] text-slate-400">
                      {b.origin_iata} → {b.dest_iata}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{b.cabin_class.replace('_', ' ')}</div>
                    <div className="text-[11px] font-mono text-cyan-300">
                      Seat {b.seat_number} · {b.passengers_count} pax
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                    ${b.total_amount_usd.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[11px] font-semibold ${
                        b.payment_status === 'REFUNDED' ? 'text-amber-300' : 'text-emerald-400'
                      }`}
                    >
                      {b.payment_status || 'PAID'}
                    </span>
                    <div className="text-[10px] font-mono text-slate-500">
                      {b.transaction_ref || ''}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        b.booking_status === 'CANCELLED'
                          ? 'bg-rose-950 text-rose-300'
                          : 'bg-emerald-950 text-emerald-300'
                      }`}
                    >
                      {b.booking_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {b.booking_status !== 'CANCELLED' &&
                      (confirmCancelBookingId === b.booking_id ? (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdminCancelBooking(b.booking_id)}
                            className="px-2 py-1 text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelBookingId(null)}
                            className="px-2 py-1 text-[11px] bg-slate-800 text-slate-300 rounded"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelBookingId(b.booking_id)}
                          className="px-2.5 py-1 text-[11px] bg-rose-950/60 hover:bg-rose-900 text-rose-300 rounded border border-rose-800/70"
                        >
                          Cancel
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

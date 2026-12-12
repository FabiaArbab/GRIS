import React, { useState } from 'react';
import { X, Plane, Check } from 'lucide-react';
import { Airport } from '../../types/flight';
import { flightDb } from '../../services/flightDatabase';
import { apiClient } from '../../services/apiClient';

interface AddFlightModalProps {
  isOpen: boolean;
  onClose: () => void;
  airports: Airport[];
  onFlightCreated: (flightNumber: string) => void;
  isAdmin?: boolean;
}

export const AddFlightModal: React.FC<AddFlightModalProps> = ({
  isOpen,
  onClose,
  airports,
  onFlightCreated,
  isAdmin = false,
}) => {
  const [flightNumber, setFlightNumber] = useState('PK781');
  const [airline, setAirline] = useState('Pakistan International Airlines');
  const [airlineCode, setAirlineCode] = useState('PIA');
  const [aircraft, setAircraft] = useState('Boeing 777-200ER');
  const [registration, setRegistration] = useState('AP-BGL');
  const [originCode, setOriginCode] = useState('ISB');
  const [destCode, setDestCode] = useState('LHR');
  const [ticketPriceUsd, setTicketPriceUsd] = useState(520);
  const [totalSeats, setTotalSeats] = useState(280);
  const [speedKts, setSpeedKts] = useState(485);
  const [altitudeFt, setAltitudeFt] = useState(38000);
  const [initialProgress, setInitialProgress] = useState(35);
  const [gateDeparture, setGateDeparture] = useState('Gate 6');
  const [terminalDeparture, setTerminalDeparture] = useState('International Wing');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (originCode === destCode) {
      setError('Origin and destination airport cannot be identical.');
      return;
    }

    setSubmitting(true);
    try {
      const fNum = flightNumber.trim().toUpperCase();

      if (isAdmin) {
        await apiClient.adminAddFlight({
          flight_number: fNum,
          airline: airline.trim(),
          airline_code: airlineCode.trim().toUpperCase(),
          aircraft: aircraft.trim(),
          registration: registration.trim().toUpperCase(),
          origin_code: originCode,
          dest_code: destCode,
          ticket_price_usd: Number(ticketPriceUsd),
          total_seats: Number(totalSeats),
          speed_kts: Number(speedKts),
          altitude_ft: Number(altitudeFt),
          initial_progress: Number(initialProgress),
          gate_departure: gateDeparture.trim(),
          terminal_departure: terminalDeparture.trim(),
        });
        await flightDb.syncFromServer();
      } else {
        flightDb.addFlight({
          flightNumber: fNum,
          airline: airline.trim(),
          airlineCode: airlineCode.trim().toUpperCase(),
          aircraft: aircraft.trim(),
          registration: registration.trim().toUpperCase(),
          originCode,
          destCode,
          speedKts: Number(speedKts),
          altitudeFt: Number(altitudeFt),
          initialProgress: Number(initialProgress),
        });
      }

      onFlightCreated(fNum);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to save flight.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <Plane className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-slate-100">Add International Flight</h2>
              <p className="text-xs text-slate-400">Create a new flight schedule, route, and fare</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 text-xs text-rose-300 bg-rose-950/50 border border-rose-800/80 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Flight Number <span className="text-cyan-400 font-mono">(e.g. PK781)</span>
              </label>
              <input
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Airline Name</label>
              <input
                type="text"
                value={airline}
                onChange={(e) => setAirline(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Airline Code</label>
              <input
                type="text"
                value={airlineCode}
                onChange={(e) => setAirlineCode(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Aircraft Type</label>
              <input
                type="text"
                value={aircraft}
                onChange={(e) => setAircraft(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tail Registration</label>
              <input
                type="text"
                value={registration}
                onChange={(e) => setRegistration(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Origin and Destination Airports */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Origin Airport</label>
              <select
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                {airports.map((apt) => (
                  <option key={apt.id} value={apt.iataCode}>
                    {apt.iataCode} - {apt.city}, {apt.countryName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Destination Airport</label>
              <select
                value={destCode}
                onChange={(e) => setDestCode(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                {airports.map((apt) => (
                  <option key={apt.id} value={apt.iataCode}>
                    {apt.iataCode} - {apt.city}, {apt.countryName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Base Fare ($)</label>
              <input
                type="number"
                min="50"
                value={ticketPriceUsd}
                onChange={(e) => setTicketPriceUsd(parseFloat(e.target.value) || 450)}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Total Seats</label>
              <input
                type="number"
                min="20"
                value={totalSeats}
                onChange={(e) => setTotalSeats(parseInt(e.target.value) || 280)}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Gate</label>
              <input
                type="text"
                value={gateDeparture}
                onChange={(e) => setGateDeparture(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Terminal</label>
              <input
                type="text"
                value={terminalDeparture}
                onChange={(e) => setTerminalDeparture(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Cruising Speed (kts)</label>
              <input
                type="number"
                value={speedKts}
                onChange={(e) => setSpeedKts(parseInt(e.target.value) || 450)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Cruising Altitude (ft)</label>
              <input
                type="number"
                value={altitudeFt}
                onChange={(e) => setAltitudeFt(parseInt(e.target.value) || 35000)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Initial Progress (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={initialProgress}
                onChange={(e) => setInitialProgress(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-md shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{submitting ? 'Saving...' : 'Save & Launch Flight'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

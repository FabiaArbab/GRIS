import React, { useMemo, useState } from 'react';
import { CalendarClock, Plane, MapPin, ArrowRight, Luggage, Ticket, Compass } from 'lucide-react';
import { Airport, Flight } from '../../types/flight';

interface AirlinesSchedulesViewProps {
  flights: Flight[];
  airports: Airport[];
  onTrackFlight: (flight: Flight) => void;
  onBookFlight: (flight: Flight) => void;
}

export const AirlinesSchedulesView: React.FC<AirlinesSchedulesViewProps> = ({
  flights,
  airports,
  onTrackFlight,
  onBookFlight,
}) => {
  const [airlineFilter, setAirlineFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const airlines = useMemo(
    () => Array.from(new Set(flights.map((f) => f.airline))).sort(),
    [flights]
  );

  const statuses = useMemo(
    () => Array.from(new Set(flights.map((f) => f.status))).sort(),
    [flights]
  );

  const filteredFlights = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return flights.filter((f) => {
      if (airlineFilter !== 'ALL' && f.airline !== airlineFilter) return false;
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.flightNumber.toLowerCase().includes(q) ||
        f.airline.toLowerCase().includes(q) ||
        f.origin.city.toLowerCase().includes(q) ||
        f.destination.city.toLowerCase().includes(q) ||
        f.origin.iataCode.toLowerCase().includes(q) ||
        f.destination.iataCode.toLowerCase().includes(q)
      );
    });
  }, [flights, airlineFilter, statusFilter, searchTerm]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-7xl w-full mx-auto space-y-6">
      {/* Header */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <CalendarClock className="w-5 h-5 text-cyan-400" />
            <span>Airlines, Flight Schedules & Airport Hubs</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Browse real-time departure & arrival boards, terminal gates, baggage claim belts, and fares across {airports.length} international airports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search flight, city, IATA..."
            className="px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <select
            value={airlineFilter}
            onChange={(e) => setAirlineFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            <option value="ALL">All Airlines</option>
            {airlines.map((air) => (
              <option key={air} value={air}>
                {air}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            <option value="ALL">All Statuses</option>
            {statuses.map((st) => (
              <option key={st} value={st}>
                {st.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Departures & Arrivals Timetable */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Plane className="w-4 h-4 text-cyan-400" />
            <span>Live Flight Timetable ({filteredFlights.length} Scheduled & Active)</span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Flight</th>
                <th className="px-4 py-3 font-semibold">Airline & Aircraft</th>
                <th className="px-4 py-3 font-semibold">Route</th>
                <th className="px-4 py-3 font-semibold">Dep / Arr</th>
                <th className="px-4 py-3 font-semibold">Terminal & Gate</th>
                <th className="px-4 py-3 font-semibold">Baggage</th>
                <th className="px-4 py-3 font-semibold text-right">Fare / Seats</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredFlights.map((f) => (
                <tr key={f.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-cyan-400">{f.flightNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-100">{f.airline}</div>
                    <div className="text-[11px] text-slate-400">{f.aircraft}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-cyan-300">{f.origin.iataCode}</span>
                      <span className="text-slate-400 text-[11px]">{f.origin.city}</span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                      <span className="font-mono font-bold text-emerald-300">
                        {f.destination.iataCode}
                      </span>
                      <span className="text-slate-400 text-[11px]">{f.destination.city}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    <div className="text-slate-200">Dep: {f.departureTimeScheduled}</div>
                    <div className="text-emerald-400 text-[11px]">ETA: {f.arrivalTimeEstimated}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-200">{f.terminalDeparture || 'Main Terminal'}</div>
                    <div className="text-[11px] text-slate-400">{f.gateDeparture || 'Gate 1'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                      <Luggage className="w-3.5 h-3.5 text-slate-400" />
                      {f.baggageBelt || 'Belt 1'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <div className="font-bold text-emerald-400">
                      ${(f.ticketPriceUsd ?? 240).toFixed(0)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {f.availableSeats ?? 48} / {f.totalSeats ?? 320} open
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {f.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTrackFlight(f)}
                        className="px-2.5 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded border border-slate-700 transition-colors flex items-center gap-1"
                      >
                        <Compass className="w-3 h-3" />
                        <span>Track</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookFlight(f)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded transition-colors flex items-center gap-1"
                      >
                        <Ticket className="w-3 h-3" />
                        <span>Book</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* International Airport Hubs Directory */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-cyan-400" />
          <span>Connected International Airport Hubs ({airports.length})</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {airports.map((apt) => (
            <div
              key={apt.id}
              className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-800/70 font-mono font-bold text-xs text-cyan-300">
                  {apt.iataCode}
                </span>
                <span className="font-mono text-[11px] text-slate-500">{apt.icaoCode}</span>
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100">{apt.city}</div>
                <div className="text-xs text-slate-400 line-clamp-1">{apt.name}</div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800/70">
                <span>{apt.countryName}</span>
                <span className="font-mono">{apt.timezone}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

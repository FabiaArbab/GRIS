import React, { useState } from 'react';
import { Search, Plane, Compass, Sparkles, AlertCircle } from 'lucide-react';
import { Flight } from '../../types/flight';
import { flightDb } from '../../services/flightDatabase';

interface FlightSearchHeroProps {
  flights: Flight[];
  selectedFlight: Flight;
  onSelectFlight: (flight: Flight) => void;
  onOpenAddFlight: () => void;
}

export const FlightSearchHero: React.FC<FlightSearchHeroProps> = ({
  flights,
  selectedFlight,
  onSelectFlight,
  onOpenAddFlight,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);

    const term = searchInput.trim().toUpperCase();
    if (!term) return;

    const matched = flightDb.getFlightByNumber(term);
    flightDb.recordUserQuery(term, matched ? matched.flightNumber : undefined);

    if (matched) {
      onSelectFlight(matched);
      setSearchInput('');
    } else {
      setSearchError(`No active flight found for "${term}". Try presets like PK302, EK501, or BA117.`);
    }
  };

  const handlePresetClick = (flightNumber: string) => {
    setSearchError(null);
    const flt = flightDb.getFlightByNumber(flightNumber);
    if (flt) {
      flightDb.recordUserQuery(flightNumber, flt.flightNumber);
      onSelectFlight(flt);
    }
  };

  return (
    <div className="w-full bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Plane className="w-5 h-5 text-cyan-400" />
            <span>Live International Flight Tracker</span>
          </h2>
          <p className="text-xs text-slate-400">
            Real-time great-circle navigation, live GPS coordinates, distance calculations, and ETA
          </p>
        </div>

        <button
          onClick={onOpenAddFlight}
          className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-sm transition-colors whitespace-nowrap self-start md:self-auto flex items-center gap-1.5"
        >
          <span>+ Add Custom Flight Path</span>
        </button>
      </div>

      {/* Flight Search Input Form */}
      <form onSubmit={handleSearch} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Enter Flight Number (e.g. PK302, EK501, BA117, LH400, QR001)..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs font-mono bg-slate-950 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors shrink-0"
        >
          Track Flight
        </button>
      </form>

      {searchError && (
        <div className="p-2.5 text-xs text-rose-300 bg-rose-950/50 border border-rose-800/80 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Quick Flight Number Presets */}
      <div className="flex items-center gap-2 text-xs overflow-x-auto pt-1">
        <span className="text-slate-500 text-[11px] whitespace-nowrap flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Popular Flights:
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {flights.map((f) => (
            <button
              key={f.id}
              onClick={() => handlePresetClick(f.flightNumber)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors border whitespace-nowrap ${
                selectedFlight.id === f.id
                  ? 'bg-cyan-950 border-cyan-500/80 text-cyan-300 font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span className="font-semibold">{f.flightNumber}</span>
              <span className="text-slate-500 font-sans ml-1 text-[11px]">
                ({f.origin.iataCode}→{f.destination.iataCode})
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

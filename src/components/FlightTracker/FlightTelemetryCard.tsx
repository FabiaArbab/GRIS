import React from 'react';
import { Flight } from '../../types/flight';
import { Plane, Clock, Navigation, MapPin, Calendar, Luggage, ShieldCheck, ArrowRight } from 'lucide-react';

interface FlightTelemetryCardProps {
  flight: Flight;
}

export const FlightTelemetryCard: React.FC<FlightTelemetryCardProps> = ({ flight }) => {
  // Format remaining duration into "X hr Y min"
  const hours = Math.floor(flight.durationRemainingMinutes / 60);
  const minutes = flight.durationRemainingMinutes % 60;
  const durationStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      {/* Route Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        {/* Origin */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-950/60 border border-cyan-800/80 flex items-center justify-center text-cyan-400 font-mono font-bold text-lg">
            {flight.origin.iataCode}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-100">{flight.origin.city}</div>
            <div className="text-xs text-slate-400">{flight.origin.name}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Dep: {flight.departureTimeActual}</div>
          </div>
        </div>

        {/* Status & Central Plane Indicator */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-3">
            <span className="h-0.5 w-12 bg-slate-700 hidden sm:block" />
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950/60 border border-emerald-700/60 rounded-full text-xs font-semibold text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{flight.status.replace('_', ' ')}</span>
            </div>
            <span className="h-0.5 w-12 bg-slate-700 hidden sm:block" />
          </div>
          <div className="text-[11px] font-mono text-cyan-400 mt-1">
            Flight {flight.flightNumber} · {flight.aircraft}
          </div>
        </div>

        {/* Destination */}
        <div className="flex items-center gap-4 md:text-right">
          <div>
            <div className="text-sm font-bold text-slate-100">{flight.destination.city}</div>
            <div className="text-xs text-slate-400">{flight.destination.name}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Est. Arr: {flight.arrivalTimeEstimated}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-950/60 border border-emerald-800/80 flex items-center justify-center text-emerald-400 font-mono font-bold text-lg">
            {flight.destination.iataCode}
          </div>
        </div>
      </div>

      {/* Flight Progress Slider Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Departed {flight.origin.city}</span>
          <span className="font-mono text-cyan-400 font-semibold">{flight.progressPercent.toFixed(1)}% Completed</span>
          <span>Arriving {flight.destination.city}</span>
        </div>

        <div className="relative w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full transition-all duration-700 ease-out"
            style={{ width: `${Math.min(100, Math.max(2, flight.progressPercent))}%` }}
          />
        </div>
      </div>

      {/* Distance & ETA Core Calculation Strip (User Prompt Explicit Requirements) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Distance Covered */}
        <div className="bg-slate-950/80 border border-slate-800/80 p-4 rounded-xl">
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
            <span>Distance Covered</span>
            <Navigation className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-300 tabular-nums">
            {flight.distanceCoveredKm.toLocaleString()} <span className="text-xs font-normal text-slate-400">km</span>
          </div>
          <div className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
            {flight.distanceCoveredMiles.toLocaleString()} miles
          </div>
        </div>

        {/* Metric 2: Distance Remaining */}
        <div className="bg-slate-950/80 border border-slate-800/80 p-4 rounded-xl">
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
            <span>Distance Remaining</span>
            <MapPin className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
            {flight.distanceRemainingKm.toLocaleString()} <span className="text-xs font-normal text-slate-400">km</span>
          </div>
          <div className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
            {flight.distanceRemainingMiles.toLocaleString()} miles
          </div>
        </div>

        {/* Metric 3: Total Route Distance */}
        <div className="bg-slate-950/80 border border-slate-800/80 p-4 rounded-xl">
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
            <span>Total Route Distance</span>
            <Plane className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-100 tabular-nums">
            {flight.totalDistanceKm.toLocaleString()} <span className="text-xs font-normal text-slate-400">km</span>
          </div>
          <div className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
            {flight.totalDistanceMiles.toLocaleString()} miles
          </div>
        </div>

        {/* Metric 4: ETA & Remaining Duration */}
        <div className="bg-slate-950/80 border border-slate-800/80 p-4 rounded-xl">
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
            <span>Estimated Arrival (ETA)</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
            {flight.arrivalTimeEstimated}
          </div>
          <div className="text-xs text-emerald-500/90 font-medium mt-0.5">
            {durationStr} flight time remaining
          </div>
        </div>
      </div>

      {/* Terminal & Airport Operational Details */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-950/50 p-4 rounded-xl border border-slate-800">
        <div>
          <span className="text-slate-500 block text-[11px]">Departure Terminal</span>
          <span className="font-semibold text-slate-200">{flight.terminalDeparture || 'Main'}</span>
          <span className="text-slate-400 text-[11px] block">{flight.gateDeparture || 'Gate 1'}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[11px]">Arrival Terminal</span>
          <span className="font-semibold text-slate-200">{flight.terminalArrival || 'Main'}</span>
          <span className="text-slate-400 text-[11px] block">{flight.gateArrival || 'Gate 12'}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[11px]">Baggage Claim</span>
          <span className="font-semibold text-cyan-300 font-mono">{flight.baggageBelt || 'Belt 4'}</span>
          <span className="text-slate-400 text-[11px] block">Carousel Ready</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[11px]">Aircraft Registration</span>
          <span className="font-semibold text-amber-300 font-mono">{flight.registration}</span>
          <span className="text-slate-400 text-[11px] block">Squawk {flight.squawkCode}</span>
        </div>
      </div>
    </div>
  );
};

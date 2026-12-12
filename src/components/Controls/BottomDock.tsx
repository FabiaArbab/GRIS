import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCw, Plane, Ship, Globe2, Navigation, Eye } from 'lucide-react';
import { Flight } from '../../types/flight';

interface BottomDockProps {
  showAtmosphere: boolean;
  setShowAtmosphere: (show: boolean) => void;
  showRoutes: boolean;
  setShowRoutes: (show: boolean) => void;
  showAirplanes: boolean;
  setShowAirplanes: (show: boolean) => void;
  showCargoShips: boolean;
  setShowCargoShips: (show: boolean) => void;
  autoRotateSpeed: number;
  setAutoRotateSpeed: (speed: number) => void;
  cameraMode: 'ORBIT' | 'FOLLOW_PLANE';
  setCameraMode: (mode: 'ORBIT' | 'FOLLOW_PLANE') => void;
  flights: Flight[];
  selectedFlight: Flight;
  onSelectFlight: (flight: Flight) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  showAtmosphere,
  setShowAtmosphere,
  showRoutes,
  setShowRoutes,
  showAirplanes,
  setShowAirplanes,
  showCargoShips,
  setShowCargoShips,
  autoRotateSpeed,
  setAutoRotateSpeed,
  cameraMode,
  setCameraMode,
  flights,
  selectedFlight,
  onSelectFlight,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-[900px] pointer-events-auto transition-transform duration-300">
      {/* Collapse/Expand Toggle Pill pinned to top of dock */}
      <div className="flex justify-center -mb-2">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-1.5 px-3 py-1 bg-slate-900 border border-slate-700/80 rounded-t-lg text-[11px] font-medium text-slate-300 hover:text-white shadow-lg transition-colors"
        >
          {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{isCollapsed ? 'Show 3D Flight Controls' : 'Hide Controls (Cinema View)'}</span>
        </button>
      </div>

      {/* Dock Container */}
      {!isCollapsed && (
        <div className="bg-slate-900/95 border border-slate-700/80 rounded-xl p-3 shadow-2xl backdrop-blur-md text-xs text-slate-200 divide-y divide-slate-800 space-y-2.5">
          {/* Active Plane Quick HUD */}
          {selectedFlight && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-700/60 flex items-center justify-center text-cyan-400">
                  <Plane className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-cyan-400 text-sm">{selectedFlight.flightNumber}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-semibold text-slate-100">{selectedFlight.airline}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono text-emerald-400 font-semibold">{selectedFlight.origin.iataCode} → {selectedFlight.destination.iataCode}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-3 mt-0.5">
                    <span>Altitude: <strong className="font-mono text-slate-200 tabular-nums">{selectedFlight.currentAltitudeFt.toLocaleString()} ft</strong></span>
                    <span>·</span>
                    <span>Speed: <strong className="font-mono text-slate-200 tabular-nums">{selectedFlight.currentGroundSpeedKts} kts</strong></span>
                    <span>·</span>
                    <span>ETA: <strong className="font-mono text-emerald-400 tabular-nums">{selectedFlight.arrivalTimeEstimated}</strong></span>
                  </div>
                </div>
              </div>

              {/* Camera Mode Switcher (Orbit vs Chase Follow Plane) */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-lg text-[11px] border border-slate-800 shrink-0">
                <button
                  onClick={() => setCameraMode('ORBIT')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors ${
                    cameraMode === 'ORBIT'
                      ? 'bg-slate-800 text-cyan-300 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Orbital Free Cam
                </button>
                <button
                  onClick={() => setCameraMode('FOLLOW_PLANE')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
                    cameraMode === 'FOLLOW_PLANE'
                      ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Navigation className="w-3 h-3 text-cyan-400" />
                  <span>Chase Plane Cam</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick Flight Selectors & Layers */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Quick Flight Pills */}
            <div className="flex items-center gap-1 overflow-x-auto text-[11px]">
              <span className="text-slate-400 mr-1 flex items-center gap-1 font-medium">
                <Plane className="w-3 h-3 text-cyan-400" />
                Track:
              </span>
              {flights.map((f) => (
                <button
                  key={f.id}
                  onClick={() => onSelectFlight(f)}
                  className={`px-2 py-0.5 rounded font-mono transition-colors border ${
                    selectedFlight.id === f.id
                      ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold'
                      : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.flightNumber}
                </button>
              ))}
            </div>

            {/* 3D Layers Toggles */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowAirplanes(!showAirplanes)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors border flex items-center gap-1 ${
                  showAirplanes
                    ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <Plane className="w-3 h-3" />
                <span>3D Planes</span>
              </button>
              <button
                onClick={() => setShowCargoShips(!showCargoShips)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors border flex items-center gap-1 ${
                  showCargoShips
                    ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <Ship className="w-3 h-3" />
                <span>Cargo Ships</span>
              </button>
              <button
                onClick={() => setShowRoutes(!showRoutes)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors border ${
                  showRoutes
                    ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                Route Arcs
              </button>
            </div>

            {/* Rotation Control */}
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <RotateCw className="w-3 h-3 text-slate-400" />
                Speed:
              </span>
              {[
                { label: 'Off', val: 0 },
                { label: 'Slow', val: 0.5 },
                { label: 'Normal', val: 1.15 },
                { label: 'Fast', val: 1.8 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => setAutoRotateSpeed(opt.val)}
                  className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                    autoRotateSpeed === opt.val
                      ? 'bg-slate-700 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Global Flight Route Intelligence System (GRIS)
 * 3D Dynamic Global Flight Tracking, Bookings & Operations Platform
 */

import { useState, useEffect } from 'react';
import { flightDb } from './services/flightDatabase';
import { apiClient, clearSession, getStoredAccount, getStoredToken } from './services/apiClient';
import { Flight, Airport, AppAccount } from './types/flight';
import { TopBar, ActiveAppTab } from './components/Navigation/TopBar';
import { GlobeView } from './components/Globe3D/GlobeView';
import { BottomDock } from './components/Controls/BottomDock';
import { AuthModal } from './components/Auth/AuthModal';
import { LiveFlightMap } from './components/FlightTracker/LiveFlightMap';
import { FlightTelemetryCard } from './components/FlightTracker/FlightTelemetryCard';
import { FlightSearchHero } from './components/FlightTracker/FlightSearchHero';
import { AddFlightModal } from './components/FlightTracker/AddFlightModal';
import { FlightBookingView } from './components/Bookings/FlightBookingView';
import { AirlinesSchedulesView } from './components/Schedules/AirlinesSchedulesView';
import { AdminFlightsView } from './components/Admin/AdminFlightsView';
import { Plane, History, ArrowRight, Globe, Map, Ticket } from 'lucide-react';

export default function App() {
  // Account state
  const [account, setAccount] = useState<AppAccount | null>(getStoredAccount());

  // Flight Tracking states
  const [flights, setFlights] = useState<Flight[]>(flightDb.getFlights());
  const [airports, setAirports] = useState<Airport[]>(flightDb.getAirports());
  const [selectedFlightId, setSelectedFlightId] = useState<string>(flights[0]?.id || 'flt-pk302');
  const [userQueries, setUserQueries] = useState(flightDb.getUserQueries());

  // Map view toggle: '3d-globe' (default) vs '2d-radar'
  const [flightMapMode, setFlightMapMode] = useState<'3d-globe' | '2d-radar'>('3d-globe');

  // Navigation View Tab: default to 'flight'
  const [activeTab, setActiveTab] = useState<ActiveAppTab>('flight');

  // Modals
  const [isAddFlightOpen, setIsAddFlightOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // 3D Visual Layer Controls (slightly faster default rotation speed: 1.15)
  const [showAtmosphere, setShowAtmosphere] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showAirplanes, setShowAirplanes] = useState(true);
  const [showCargoShips, setShowCargoShips] = useState(true);
  const [autoRotateSpeed, setAutoRotateSpeed] = useState(1.15);
  const [cameraMode, setCameraMode] = useState<'ORBIT' | 'FOLLOW_PLANE'>('ORBIT');

  // Subscribe to Flight Service & verify persisted session
  useEffect(() => {
    const unsubscribeFlights = flightDb.subscribe(() => {
      setFlights(flightDb.getFlights());
      setAirports(flightDb.getAirports());
      setUserQueries(flightDb.getUserQueries());
    });

    if (getStoredToken()) {
      apiClient
        .fetchMe()
        .then((user) => setAccount(user))
        .catch(() => {
          clearSession();
          setAccount(null);
        });
    }

    return () => {
      unsubscribeFlights();
    };
  }, []);

  // Selected Flight
  const selectedFlight = flights.find((f) => f.id === selectedFlightId) || flights[0];

  const handleSelectFlight = (flight: Flight) => {
    setSelectedFlightId(flight.id);
  };

  const handleBookFromAnywhere = (flight: Flight) => {
    setSelectedFlightId(flight.id);
    setActiveTab('bookings');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackFromAnywhere = (flight: Flight) => {
    setSelectedFlightId(flight.id);
    setActiveTab('flight');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-x-hidden selection:bg-cyan-500/20 selection:text-cyan-200">
      {/* Clean Real-World Flight Platform Header */}
      <TopBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAddFlight={() => {
          if (account?.role === 'ADMIN') {
            setIsAddFlightOpen(true);
          } else {
            setIsAuthOpen(true);
          }
        }}
        onOpenAuth={() => setIsAuthOpen(true)}
        account={account}
      />

      {/* Main View Area */}
      <main className="flex-1 relative overflow-hidden flex flex-col">
        {/* TAB 1: LIVE FLIGHT TRACKING & 3D GLOBE ROUTE VISUALIZATION */}
        {activeTab === 'flight' && (
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6 max-w-7xl w-full mx-auto">
            {/* Search Hero with Flight Number Input & Presets */}
            <FlightSearchHero
              flights={flights}
              selectedFlight={selectedFlight}
              onSelectFlight={handleSelectFlight}
              onOpenAddFlight={() => {
                if (account?.role === 'ADMIN') {
                  setIsAddFlightOpen(true);
                } else {
                  setActiveTab('admin');
                }
              }}
            />

            {/* View Mode Switcher: 3D Globe vs 2D Radar */}
            <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 p-3 rounded-2xl">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFlightMapMode('3d-globe')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                    flightMapMode === '3d-globe'
                      ? 'bg-cyan-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>3D Rotating Flight Globe</span>
                </button>

                <button
                  onClick={() => setFlightMapMode('2d-radar')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                    flightMapMode === '2d-radar'
                      ? 'bg-cyan-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                  }`}
                >
                  <Map className="w-4 h-4" />
                  <span>2D Vector Radar Map</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                {selectedFlight && (
                  <>
                    <div className="text-xs text-slate-400 hidden sm:flex items-center gap-2 font-mono">
                      <span>
                        Active Track: <strong className="text-cyan-400">{selectedFlight.flightNumber}</strong>
                      </span>
                      <span className="text-slate-600">|</span>
                      <span>
                        {selectedFlight.origin.iataCode} → {selectedFlight.destination.iataCode}
                      </span>
                    </div>
                    <button
                      onClick={() => handleBookFromAnywhere(selectedFlight)}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-colors flex items-center gap-1.5"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Book This Flight</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Display Selected Map Mode */}
            {flightMapMode === '3d-globe' && selectedFlight ? (
              <div className="relative w-full h-[580px] bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
                <GlobeView
                  flights={flights}
                  selectedFlightId={selectedFlight.id}
                  onSelectFlight={(id) => setSelectedFlightId(id)}
                  showAtmosphere={showAtmosphere}
                  showRoutes={showRoutes}
                  showAirplanes={showAirplanes}
                  showCargoShips={showCargoShips}
                  autoRotateSpeed={autoRotateSpeed}
                  cameraMode={cameraMode}
                />

                <BottomDock
                  showAtmosphere={showAtmosphere}
                  setShowAtmosphere={setShowAtmosphere}
                  showRoutes={showRoutes}
                  setShowRoutes={setShowRoutes}
                  showAirplanes={showAirplanes}
                  setShowAirplanes={setShowAirplanes}
                  showCargoShips={showCargoShips}
                  setShowCargoShips={setShowCargoShips}
                  autoRotateSpeed={autoRotateSpeed}
                  setAutoRotateSpeed={setAutoRotateSpeed}
                  cameraMode={cameraMode}
                  setCameraMode={setCameraMode}
                  flights={flights}
                  selectedFlight={selectedFlight}
                  onSelectFlight={handleSelectFlight}
                />
              </div>
            ) : selectedFlight ? (
              <LiveFlightMap flight={selectedFlight} />
            ) : null}

            {/* Distance Covered, Distance Remaining, and ETA Telemetry Card */}
            {selectedFlight && <FlightTelemetryCard flight={selectedFlight} />}

            {/* Active Flights Directory Table */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <Plane className="w-4 h-4 text-cyan-400" />
                    <span>Active Global Flights ({flights.length})</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Live flight telemetry, route distances, estimated arrivals, and ticket availability
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('schedules')}
                  className="px-3 py-1.5 text-xs text-cyan-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
                >
                  View Full Schedules
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Flight No.</th>
                      <th className="px-4 py-3 font-semibold">Airline & Aircraft</th>
                      <th className="px-4 py-3 font-semibold">Route (Origin → Destination)</th>
                      <th className="px-4 py-3 font-semibold text-right">Distance Covered</th>
                      <th className="px-4 py-3 font-semibold text-right">Remaining</th>
                      <th className="px-4 py-3 font-semibold text-right">Progress</th>
                      <th className="px-4 py-3 font-semibold text-right">ETA</th>
                      <th className="px-4 py-3 font-semibold text-right">Fare</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                    {flights.map((f) => (
                      <tr
                        key={f.id}
                        className={`transition-colors ${
                          selectedFlight?.id === f.id ? 'bg-cyan-950/40' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-4 py-3 font-bold text-cyan-400">{f.flightNumber}</td>
                        <td className="px-4 py-3 font-sans">
                          <div className="text-slate-200 font-semibold">{f.airline}</div>
                          <div className="text-[11px] text-slate-400">{f.aircraft}</div>
                        </td>
                        <td className="px-4 py-3 font-sans">
                          <div className="flex items-center gap-1.5 text-slate-200">
                            <span className="font-mono text-cyan-400 font-bold">{f.origin.iataCode}</span>
                            <span className="text-[11px] text-slate-400">({f.origin.city})</span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                            <span className="font-mono text-emerald-400 font-bold">
                              {f.destination.iataCode}
                            </span>
                            <span className="text-[11px] text-slate-400">({f.destination.city})</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {f.distanceCoveredKm.toLocaleString()} km
                          <span className="block text-[10px] text-slate-500">
                            {f.distanceCoveredMiles.toLocaleString()} mi
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                          {f.distanceRemainingKm.toLocaleString()} km
                          <span className="block text-[10px] text-slate-500">
                            {f.distanceRemainingMiles.toLocaleString()} mi
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="tabular-nums font-semibold text-emerald-400">
                            {f.progressPercent.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                          {f.arrivalTimeEstimated}
                          <span className="block text-[10px] text-slate-500">
                            {f.durationRemainingMinutes}m left
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-400 font-bold">
                          ${(f.ticketPriceUsd ?? 240).toFixed(0)}
                        </td>
                        <td className="px-4 py-3 font-sans">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            {f.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-sans">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                handleSelectFlight(f);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-cyan-900/60 text-cyan-300 hover:text-white rounded border border-slate-700 transition-colors"
                            >
                              Track
                            </button>
                            <button
                              onClick={() => handleBookFromAnywhere(f)}
                              className="px-2.5 py-1 text-xs font-semibold bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded transition-colors"
                            >
                              Book
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Clean Recent Searches Strip */}
            {userQueries.length > 0 && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-xs">
                <div className="flex items-center gap-2 text-slate-400 font-semibold mb-2">
                  <History className="w-4 h-4 text-cyan-400" />
                  <span>Recent Flight Searches ({userQueries.length})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {userQueries.slice(0, 8).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        const match = flightDb.getFlightByNumber(q.matchedFlightNumber || q.queryTerm);
                        if (match) {
                          handleSelectFlight(match);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[11px] transition-colors"
                    >
                      <strong className="text-cyan-400">{q.queryTerm}</strong>
                      {q.matchedFlightNumber ? ` · ${q.matchedFlightNumber}` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FULL-SCREEN 3D GLOBE VIEW */}
        {activeTab === 'globe' && selectedFlight && (
          <div className="relative w-full h-[calc(100vh-61px)]">
            <GlobeView
              flights={flights}
              selectedFlightId={selectedFlight.id}
              onSelectFlight={(id) => setSelectedFlightId(id)}
              showAtmosphere={showAtmosphere}
              showRoutes={showRoutes}
              showAirplanes={showAirplanes}
              showCargoShips={showCargoShips}
              autoRotateSpeed={autoRotateSpeed}
              cameraMode={cameraMode}
            />

            <BottomDock
              showAtmosphere={showAtmosphere}
              setShowAtmosphere={setShowAtmosphere}
              showRoutes={showRoutes}
              setShowRoutes={setShowRoutes}
              showAirplanes={showAirplanes}
              setShowAirplanes={setShowAirplanes}
              showCargoShips={showCargoShips}
              setShowCargoShips={setShowCargoShips}
              autoRotateSpeed={autoRotateSpeed}
              setAutoRotateSpeed={setAutoRotateSpeed}
              cameraMode={cameraMode}
              setCameraMode={setCameraMode}
              flights={flights}
              selectedFlight={selectedFlight}
              onSelectFlight={handleSelectFlight}
            />
          </div>
        )}

        {/* TAB 3: FLIGHT BOOKINGS, PAYMENTS & E-TICKETS */}
        {activeTab === 'bookings' && (
          <FlightBookingView
            flights={flights}
            account={account}
            selectedFlight={selectedFlight}
            onOpenAuth={() => setIsAuthOpen(true)}
            onBookingUpdated={async () => {
              await flightDb.syncFromServer();
            }}
            onSelectFlightForTracking={handleTrackFromAnywhere}
          />
        )}

        {/* TAB 4: AIRLINES & SCHEDULES */}
        {activeTab === 'schedules' && (
          <AirlinesSchedulesView
            flights={flights}
            airports={airports}
            onTrackFlight={handleTrackFromAnywhere}
            onBookFlight={handleBookFromAnywhere}
          />
        )}

        {/* TAB 5: ADMIN OPERATIONS PORTAL */}
        {activeTab === 'admin' && (
          <AdminFlightsView
            account={account}
            flights={flights}
            onOpenAuth={() => setIsAuthOpen(true)}
            onOpenAddFlight={() => setIsAddFlightOpen(true)}
            onFlightsChanged={async () => {
              await flightDb.syncFromServer();
            }}
          />
        )}
      </main>

      {/* Add Flight Modal (Admin) */}
      <AddFlightModal
        isOpen={isAddFlightOpen}
        onClose={() => setIsAddFlightOpen(false)}
        airports={airports}
        isAdmin={account?.role === 'ADMIN'}
        onFlightCreated={(fNum) => {
          const flt = flightDb.getFlightByNumber(fNum);
          if (flt) setSelectedFlightId(flt.id);
        }}
      />

      {/* Sign In / Register / Profile Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        account={account}
        onAuthChanged={(nextAccount) => setAccount(nextAccount)}
      />
    </div>
  );
}

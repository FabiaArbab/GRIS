import React, { useMemo } from 'react';
import { Flight } from '../../types/flight';
import { Plane, Navigation, Compass, Gauge, ArrowUpRight, Radio } from 'lucide-react';

interface LiveFlightMapProps {
  flight: Flight;
}

export const LiveFlightMap: React.FC<LiveFlightMapProps> = ({ flight }) => {
  // Map dimensions
  const width = 1000;
  const height = 520;
  const padding = 70;

  // Compute map bounding box encompassing origin, destination, and current plane position
  const bounds = useMemo(() => {
    const lats = [flight.origin.latitude, flight.destination.latitude, flight.currentLatitude];
    const lons = [flight.origin.longitude, flight.destination.longitude, flight.currentLongitude];

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    // Padding in degrees
    const latSpan = Math.max(8, maxLat - minLat);
    const lonSpan = Math.max(12, maxLon - minLon);

    return {
      minLat: minLat - latSpan * 0.25,
      maxLat: maxLat + latSpan * 0.25,
      minLon: minLon - lonSpan * 0.25,
      maxLon: maxLon + lonSpan * 0.25,
    };
  }, [flight]);

  // Project geographic coordinates (lat, lon) to SVG canvas (x, y) via Equirectangular projection
  const project = (lat: number, lon: number): [number, number] => {
    const x = padding + ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * (width - 2 * padding);
    const y = height - padding - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * (height - 2 * padding);
    return [Math.round(x), Math.round(y)];
  };

  const [originX, originY] = project(flight.origin.latitude, flight.origin.longitude);
  const [destX, destY] = project(flight.destination.latitude, flight.destination.longitude);
  const [planeX, planeY] = project(flight.currentLatitude, flight.currentLongitude);

  // Generate SVG path through great-circle waypoints
  const waypointsProjected = useMemo(() => {
    return flight.waypoints.map((wp) => project(wp.lat, wp.lon));
  }, [flight.waypoints, bounds]);

  const fullPathD = useMemo(() => {
    if (waypointsProjected.length === 0) return '';
    return waypointsProjected.reduce((acc, [x, y], idx) => {
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [waypointsProjected]);

  // Calculate waypoint slice for covered path vs remaining path
  const splitIndex = Math.floor((flight.progressPercent / 100) * waypointsProjected.length);

  const coveredPathD = useMemo(() => {
    const coveredPoints = [...waypointsProjected.slice(0, splitIndex), [planeX, planeY]];
    if (coveredPoints.length < 2) return '';
    return coveredPoints.reduce((acc, [x, y], idx) => {
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [waypointsProjected, splitIndex, planeX, planeY]);

  const remainingPathD = useMemo(() => {
    const remainingPoints = [[planeX, planeY], ...waypointsProjected.slice(splitIndex)];
    if (remainingPoints.length < 2) return '';
    return remainingPoints.reduce((acc, [x, y], idx) => {
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [waypointsProjected, splitIndex, planeX, planeY]);

  return (
    <div className="relative w-full bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Top Map Telemetry Bar */}
      <div className="px-5 py-3.5 bg-slate-900/90 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-bold text-cyan-400">{flight.flightNumber}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">{flight.airline}</span>
          </div>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="text-slate-400 hidden sm:inline">{flight.aircraft} ({flight.registration})</span>
        </div>

        {/* Live Cockpit Quick Stats */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1 text-slate-300">
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            <span>ALT: <strong className="text-white tabular-nums">{flight.currentAltitudeFt.toLocaleString()} ft</strong></span>
          </div>
          <div className="flex items-center gap-1 text-slate-300">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>SPD: <strong className="text-white tabular-nums">{flight.currentGroundSpeedKts} kts</strong></span>
          </div>
          <div className="flex items-center gap-1 text-slate-300">
            <Navigation className="w-3.5 h-3.5 text-emerald-400" />
            <span>HDG: <strong className="text-white tabular-nums">{flight.currentHeadingDeg}°</strong></span>
          </div>
        </div>
      </div>

      {/* Interactive Flight Radar Vector Canvas */}
      <div className="relative w-full h-[480px] bg-[#030712] select-none flex items-center justify-center overflow-hidden">
        {/* Radar Concentric Rings & Range Markers */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <svg className="w-full h-full">
            <defs>
              <pattern id="radar-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(56, 189, 248, 0.15)" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#radar-grid)" />
          </svg>
        </div>

        {/* Main Flight Path SVG */}
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full relative z-10"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Glowing filter for active flight corridor */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            {/* Aeroplane Icon Symbol */}
            <g id="airplane-symbol">
              <path
                d="M 0 -18 L 4 -8 L 18 2 L 18 5 L 4 2 L 3 12 L 8 16 L 8 18 L 0 16 L -8 18 L -8 16 L -3 12 L -4 2 L -18 5 L -18 2 L -4 -8 Z"
                fill="#38bdf8"
                stroke="#0284c7"
                strokeWidth="1.5"
                filter="url(#glow)"
              />
            </g>
          </defs>

          {/* Planned / Remaining Flight Route (Dashed Slate) */}
          <path
            d={remainingPathD}
            fill="none"
            stroke="rgba(100, 116, 139, 0.45)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />

          {/* Distance Covered Flight Route (Solid Glowing Cyan) */}
          <path
            d={coveredPathD}
            fill="none"
            stroke="#06b6d4"
            strokeWidth="3.2"
            filter="url(#glow)"
          />

          {/* Intermediate Waypoint Dots */}
          {waypointsProjected.map(([wx, wy], i) => (
            <circle
              key={i}
              cx={wx}
              cy={wy}
              r={i % 4 === 0 ? 2.5 : 1.5}
              fill={i < splitIndex ? '#22d3ee' : '#475569'}
              opacity={0.8}
            />
          ))}

          {/* Origin Airport Marker */}
          <g transform={`translate(${originX}, ${originY})`}>
            <circle r="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
            <circle r="2.5" fill="#38bdf8" />
            <text
              x="0"
              y="22"
              textAnchor="middle"
              className="fill-cyan-300 font-mono text-[13px] font-bold"
            >
              {flight.origin.iataCode}
            </text>
            <text
              x="0"
              y="35"
              textAnchor="middle"
              className="fill-slate-400 font-sans text-[11px]"
            >
              {flight.origin.city}
            </text>
          </g>

          {/* Destination Airport Marker */}
          <g transform={`translate(${destX}, ${destY})`}>
            <circle r="7" fill="#0f172a" stroke="#10b981" strokeWidth="2.5" />
            <circle r="2.5" fill="#10b981" />
            <text
              x="0"
              y="22"
              textAnchor="middle"
              className="fill-emerald-300 font-mono text-[13px] font-bold"
            >
              {flight.destination.iataCode}
            </text>
            <text
              x="0"
              y="35"
              textAnchor="middle"
              className="fill-slate-400 font-sans text-[11px]"
            >
              {flight.destination.city}
            </text>
          </g>

          {/* Dynamic Animated Aeroplane Icon Positioned at Live Coordinates */}
          <g
            transform={`translate(${planeX}, ${planeY}) rotate(${flight.currentHeadingDeg})`}
            className="transition-all duration-700 ease-linear cursor-pointer"
          >
            {/* Plane pulse ring */}
            <circle r="22" fill="none" stroke="rgba(56, 189, 248, 0.4)" strokeWidth="1.2">
              <animate
                attributeName="r"
                values="14; 28; 14"
                dur="2.5s"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values="0.8; 0.1; 0.8"
                dur="2.5s"
                repeatCount="indefinite"
              />
            </circle>

            {/* Jet Silhouette Vector */}
            <use href="#airplane-symbol" />
          </g>
        </svg>

        {/* Live Coordinate Badge Overlay (Bottom Left) */}
        <div className="absolute bottom-4 left-4 z-20 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 backdrop-blur-md text-xs font-mono text-slate-300 shadow-xl">
          <div className="text-[10px] text-slate-500 font-sans font-semibold">GPS TELEMETRY FIX</div>
          <div className="flex items-center gap-3 mt-0.5">
            <span>LAT: <strong className="text-cyan-300 tabular-nums">{flight.currentLatitude.toFixed(4)}°</strong></span>
            <span>LON: <strong className="text-cyan-300 tabular-nums">{flight.currentLongitude.toFixed(4)}°</strong></span>
            <span>SQUAWK: <strong className="text-amber-300 tabular-nums">{flight.squawkCode}</strong></span>
          </div>
        </div>

        {/* Flight Progress Percentage Chip (Bottom Right) */}
        <div className="absolute bottom-4 right-4 z-20 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 backdrop-blur-md text-xs font-mono text-slate-300 shadow-xl flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 ring-4 ring-emerald-500/20" />
          <span className="text-slate-400 font-sans">Flight Progress:</span>
          <span className="text-emerald-400 font-bold tabular-nums text-sm">{flight.progressPercent.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
};

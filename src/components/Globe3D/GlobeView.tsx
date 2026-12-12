import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Flight, Airport } from '../../types/flight';
import { generateProceduralEarthTexture, createGreatCircleCurve, latLonToSphereXYZ } from './proceduralEarth';
import { create3DAirplaneModel, create3DCargoShipModel } from './proceduralModels';

interface GlobeViewProps {
  flights: Flight[];
  selectedFlightId?: string;
  onSelectFlight?: (flightId: string) => void;
  showAtmosphere?: boolean;
  showRoutes?: boolean;
  showAirplanes?: boolean;
  showCargoShips?: boolean;
  autoRotateSpeed?: number;
  cameraMode?: 'ORBIT' | 'FOLLOW_PLANE';
}

export const GlobeView: React.FC<GlobeViewProps> = ({
  flights,
  selectedFlightId,
  onSelectFlight,
  showAtmosphere = true,
  showRoutes = true,
  showAirplanes = true,
  showCargoShips = true,
  autoRotateSpeed = 1.15,
  cameraMode = 'ORBIT',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredAirport, setHoveredAirport] = useState<Airport | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  // References for stable ThreeJS lifecycle without re-mounting
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const routesGroupRef = useRef<THREE.Group>(new THREE.Group());
  const planesGroupRef = useRef<THREE.Group>(new THREE.Group());
  const airportsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const shipsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const pulseRingsRef = useRef<THREE.Mesh[]>([]);

  // Flight curve cache for smooth 3D airplane travel
  const flightCurvesRef = useRef<
    Map<
      string,
      {
        flight: Flight;
        curve: THREE.CatmullRomCurve3;
        airplaneMesh: THREE.Group;
        contrailMesh?: THREE.Line;
      }
    >
  >(new Map());

  // 1. Initialize 3D Engine, Sunset Lighting, Earth & Ships
  useEffect(() => {
    if (!mountRef.current) return;

    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020713);
    scene.fog = new THREE.FogExp2(0x020713, 0.05);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.8, 5.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.autoRotate = autoRotateSpeed > 0;
    controls.autoRotateSpeed = autoRotateSpeed;
    controlsRef.current = controls;

    // --- Sunset Golden-Hour Lighting Rig matching Reference Image ---
    // Warm golden directional sun from top-left horizon
    const sunsetSun = new THREE.DirectionalLight(0xf59e0b, 2.8);
    sunsetSun.position.set(-6, 5, 4);
    scene.add(sunsetSun);

    // Warm peach specular highlight
    const horizonGlow = new THREE.DirectionalLight(0xfb923c, 1.4);
    horizonGlow.position.set(5, 3, -4);
    scene.add(horizonGlow);

    // Cool deep-sea ambient illumination
    const ambientLight = new THREE.AmbientLight(0x0e2746, 1.9);
    scene.add(ambientLight);

    // Starfield particles in deep space
    const starCount = 800;
    const starGeom = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPos[i] = (Math.random() - 0.5) * 60;
      starPos[i + 1] = (Math.random() - 0.5) * 60;
      starPos[i + 2] = (Math.random() - 0.5) * 60;
    }
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.06,
      transparent: true,
      opacity: 0.6,
    });
    scene.add(new THREE.Points(starGeom, starMat));

    // --- 3D Earth Globe ---
    const earthRadius = 2.0;
    const earthGeom = new THREE.SphereGeometry(earthRadius, 64, 64);
    const earthTexture = generateProceduralEarthTexture();
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.38,
      metalness: 0.42,
    });
    const earth = new THREE.Mesh(earthGeom, earthMat);
    scene.add(earth);

    // Atmospheric Glow Outer Shell
    const atmosGeom = new THREE.SphereGeometry(earthRadius * 1.05, 48, 48);
    const atmosMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide,
    });
    const atmosphere = new THREE.Mesh(atmosGeom, atmosMat);
    atmosphere.name = 'atmosphere';
    scene.add(atmosphere);

    // Group hierarchies
    scene.add(routesGroupRef.current);
    scene.add(planesGroupRef.current);
    scene.add(airportsGroupRef.current);
    scene.add(shipsGroupRef.current);

    // --- Maritime Cargo Container Ships on Oceans (Matching Image) ---
    const shipLocations = [
      { lat: -34.5, lon: 18.5, heading: 110 }, // South of Africa (Cape of Good Hope)
      { lat: 24.5, lon: -40.0, heading: 45 },  // North Atlantic
      { lat: 10.0, lon: 60.0, heading: 85 },   // Indian Ocean / Arabian Sea
      { lat: 15.0, lon: 115.0, heading: 30 },  // South China Sea
      { lat: -25.0, lon: 110.0, heading: 150 },// Indian Ocean off Western Australia
    ];

    shipLocations.forEach((s) => {
      const ship = create3DCargoShipModel(0.04);
      const [x, y, z] = latLonToSphereXYZ(s.lat, s.lon, earthRadius * 1.008);
      ship.position.set(x, y, z);

      const normal = new THREE.Vector3(x, y, z).normalize();
      ship.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      ship.rotateY((s.heading * Math.PI) / 180);
      shipsGroupRef.current.add(ship);
    });

    // Resize Handler
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Raycaster for Airport Hover
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (e: MouseEvent) => {
      if (!mountRef.current || !cameraRef.current) return;
      const rect = mountRef.current.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, cameraRef.current);
      const intersects = raycaster.intersectObjects(airportsGroupRef.current.children, true);

      if (intersects.length > 0) {
        let obj: THREE.Object3D | null = intersects[0].object;
        while (obj && !obj.userData?.airport && obj.parent) {
          obj = obj.parent;
        }
        if (obj?.userData?.airport) {
          setHoveredAirport(obj.userData.airport as Airport);
          setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          mountRef.current.style.cursor = 'pointer';
          return;
        }
      }
      setHoveredAirport(null);
      setTooltipPos(null);
      mountRef.current.style.cursor = 'default';
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousemove', onPointerMove);

    // --- Animation Loop ---
    let frameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Update Controls
      if (controlsRef.current) {
        controlsRef.current.update();
      }

      // Animate Airport Pulsating Radar Waves
      pulseRingsRef.current.forEach((ring, idx) => {
        const scale = 1 + ((elapsed * 1.6 + idx * 0.4) % 1.6);
        ring.scale.set(scale, scale, scale);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 0.75 - (scale - 1) * 0.7);
      });

      // Animate 3D Airplanes Along Their Great-Circle Curves
      flightCurvesRef.current.forEach(({ flight, curve, airplaneMesh }) => {
        const progressFrac = flight.progressPercent / 100;
        const currentPt = curve.getPointAt(progressFrac);
        const nextPt = curve.getPointAt(Math.min(1, progressFrac + 0.01));

        airplaneMesh.position.copy(currentPt);

        // Orient 3D airplane tangent to the curve and normal to Earth sphere
        const tangent = new THREE.Vector3().subVectors(nextPt, currentPt).normalize();
        const up = currentPt.clone().normalize();
        const matrix = new THREE.Matrix4().lookAt(currentPt, currentPt.clone().add(tangent), up);
        airplaneMesh.quaternion.setFromRotationMatrix(matrix);

        // Smooth Follow-Plane Camera if active
        if (cameraMode === 'FOLLOW_PLANE' && flight.id === selectedFlightId && cameraRef.current && controlsRef.current) {
          const camOffset = up.clone().multiplyScalar(0.7).add(tangent.clone().multiplyScalar(-0.9));
          const targetCamPos = currentPt.clone().add(camOffset);
          cameraRef.current.position.lerp(targetCamPos, 0.08);
          controlsRef.current.target.lerp(currentPt, 0.08);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('mousemove', onPointerMove);
      controls.dispose();
      renderer.dispose();
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update atmosphere & ships visibility
  useEffect(() => {
    if (sceneRef.current) {
      const atmos = sceneRef.current.getObjectByName('atmosphere');
      if (atmos) atmos.visible = showAtmosphere;
    }
    shipsGroupRef.current.visible = showCargoShips;
  }, [showAtmosphere, showCargoShips]);

  // Update auto-rotation
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotateSpeed > 0 && cameraMode !== 'FOLLOW_PLANE';
      controlsRef.current.autoRotateSpeed = autoRotateSpeed;
    }
  }, [autoRotateSpeed, cameraMode]);

  // 2. Re-render 3D Flight Route Arcs, 3D Airplanes, and Airport Hubs
  useEffect(() => {
    const routesGroup = routesGroupRef.current;
    const planesGroup = planesGroupRef.current;
    const airportsGroup = airportsGroupRef.current;

    // Clear previous
    while (routesGroup.children.length > 0) {
      const obj = routesGroup.children[0];
      routesGroup.remove(obj);
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
    }
    while (planesGroup.children.length > 0) {
      const obj = planesGroup.children[0];
      planesGroup.remove(obj);
    }
    while (airportsGroup.children.length > 0) {
      const obj = airportsGroup.children[0];
      airportsGroup.remove(obj);
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
    }

    flightCurvesRef.current.clear();
    pulseRingsRef.current = [];

    const earthRadius = 2.0;

    // Track unique airports for glowing beacons
    const uniqueAirports = new Map<string, Airport>();

    flights.forEach((flt) => {
      uniqueAirports.set(flt.origin.id, flt.origin);
      uniqueAirports.set(flt.destination.id, flt.destination);

      if (!showRoutes) return;

      const [sx, sy, sz] = latLonToSphereXYZ(flt.origin.latitude, flt.origin.longitude, earthRadius);
      const [dx, dy, dz] = latLonToSphereXYZ(flt.destination.latitude, flt.destination.longitude, earthRadius);

      const vStart = new THREE.Vector3(sx, sy, sz);
      const vEnd = new THREE.Vector3(dx, dy, dz);

      const isSelected = flt.id === selectedFlightId;

      // Create 3D Great-Circle Arc Spline
      const arcPoints = createGreatCircleCurve(vStart, vEnd, 0.35, 72);
      const curve = new THREE.CatmullRomCurve3(arcPoints);

      // 3D Tube Mesh for Route Arc
      const tubeRadius = isSelected ? 0.014 : 0.007;
      const tubeGeom = new THREE.TubeGeometry(curve, 54, tubeRadius, 6, false);
      const tubeColor = isSelected ? 0x00f0ff : 0x38bdf8;
      const tubeMat = new THREE.MeshBasicMaterial({
        color: tubeColor,
        transparent: true,
        opacity: isSelected ? 0.95 : 0.6,
      });
      const tubeMesh = new THREE.Mesh(tubeGeom, tubeMat);
      routesGroup.add(tubeMesh);

      // Create 3D Procedural Airplane Model for this flight
      if (showAirplanes) {
        const airplaneScale = isSelected ? 0.055 : 0.04;
        const airplane = create3DAirplaneModel(airplaneScale, isSelected ? 0xffffff : 0xe2e8f0);

        // Add to planes group
        planesGroup.add(airplane);

        flightCurvesRef.current.set(flt.id, {
          flight: flt,
          curve,
          airplaneMesh: airplane,
        });
      }
    });

    // Render Glowing Golden Airport Hub Beacons (Matching Reference Image)
    uniqueAirports.forEach((apt) => {
      const [x, y, z] = latLonToSphereXYZ(apt.latitude, apt.longitude, earthRadius);
      const pos = new THREE.Vector3(x, y, z);
      const normal = pos.clone().normalize();

      const hubGroup = new THREE.Group();
      hubGroup.userData = { airport: apt };

      // 1. Golden Surface Pad
      const padGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16);
      const padMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b, // Amber gold
        metalness: 0.8,
        roughness: 0.2,
      });
      const pad = new THREE.Mesh(padGeom, padMat);
      pad.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      pad.position.copy(pos);
      hubGroup.add(pad);

      // 2. Glowing Golden Light Spike
      const pinGeom = new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8);
      const pinMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
      });
      const pin = new THREE.Mesh(pinGeom, pinMat);
      pin.position.copy(pos.clone().add(normal.clone().multiplyScalar(0.08)));
      pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      hubGroup.add(pin);

      // 3. Glowing Jewel Beacon
      const gemGeom = new THREE.SphereGeometry(0.04, 12, 12);
      const gemMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const gem = new THREE.Mesh(gemGeom, gemMat);
      gem.position.copy(pos.clone().add(normal.clone().multiplyScalar(0.18)));
      hubGroup.add(gem);

      // 4. Expanding Radar Ring
      const ringGeom = new THREE.RingGeometry(0.05, 0.07, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.position.copy(pos.clone().add(normal.clone().multiplyScalar(0.01)));
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      hubGroup.add(ring);
      pulseRingsRef.current.push(ring);

      airportsGroup.add(hubGroup);
    });
  }, [flights, selectedFlightId, showRoutes, showAirplanes]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Airport Hover Tooltip */}
      {hoveredAirport && tooltipPos && (
        <div
          className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-amber-500/60 shadow-2xl backdrop-blur-md transition-all text-xs"
          style={{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y}px` }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-amber-400 ring-4 ring-amber-500/20" />
            <span className="font-mono text-amber-300 font-bold">{hoveredAirport.iataCode}</span>
            <span className="text-slate-400">·</span>
            <span className="font-semibold text-slate-100">{hoveredAirport.city}</span>
          </div>
          <div className="text-slate-300 text-[11px]">{hoveredAirport.name}</div>
          <div className="text-[10px] text-slate-400 mt-1 font-mono">
            Elev: {hoveredAirport.elevationFt} ft · {hoveredAirport.countryName}
          </div>
        </div>
      )}

      {/* 3D HUD Badge */}
      <div className="absolute top-4 left-4 pointer-events-none z-10 flex items-center gap-3 text-xs text-slate-300 bg-slate-950/75 border border-slate-800 rounded-lg px-3.5 py-2 backdrop-blur-md shadow-xl">
        <span className="text-cyan-400 font-mono font-bold flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          3D FLIGHT GLOBE
        </span>
        <span className="text-slate-600">|</span>
        <span>Active Flights: <strong className="text-slate-100 font-mono tabular-nums">{flights.length}</strong></span>
        <span className="text-slate-600">|</span>
        <span>Global Hubs: <strong className="text-amber-400 font-mono tabular-nums">14 Airports</strong></span>
      </div>
    </div>
  );
};

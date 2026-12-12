import * as THREE from 'three';

/**
 * Procedural 3D Composite Aircraft Model (8-part THREE.Group)
 * Compliant with Three.js Skill Directives:
 * - Primary silhouette: Fuselage + nose cone
 * - Secondary read: Swept-back wings + twin jet engines + tail fin
 * - Accent details: Cockpit glass visor + wingtip navigation strobe beacons
 */
export function create3DAirplaneModel(scale = 0.045, liveryColor = 0xf8fafc): THREE.Group {
  const airplane = new THREE.Group();

  // 1. Main Cylindrical Fuselage
  const fuselageGeom = new THREE.CylinderGeometry(0.35, 0.32, 3.2, 16);
  const fuselageMat = new THREE.MeshStandardMaterial({
    color: liveryColor,
    metalness: 0.75,
    roughness: 0.22,
  });
  const fuselage = new THREE.Mesh(fuselageGeom, fuselageMat);
  fuselage.rotation.x = Math.PI / 2;
  airplane.add(fuselage);

  // 2. Aerodynamic Cockpit Nose Cone
  const noseGeom = new THREE.ConeGeometry(0.35, 1.0, 16);
  const noseMat = new THREE.MeshStandardMaterial({
    color: liveryColor,
    metalness: 0.75,
    roughness: 0.22,
  });
  const nose = new THREE.Mesh(noseGeom, noseMat);
  nose.position.z = 1.95;
  nose.rotation.x = Math.PI / 2;
  airplane.add(nose);

  // 3. Dark Tinted Cockpit Windshield Visor
  const visorGeom = new THREE.BoxGeometry(0.38, 0.16, 0.45);
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.95,
    roughness: 0.08,
  });
  const visor = new THREE.Mesh(visorGeom, visorMat);
  visor.position.set(0, 0.2, 1.6);
  airplane.add(visor);

  // 4. Main Swept-back Wings
  const wingGeom = new THREE.BoxGeometry(4.6, 0.06, 0.95);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.65,
    roughness: 0.28,
  });
  const wings = new THREE.Mesh(wingGeom, wingMat);
  wings.position.set(0, -0.05, 0.1);
  airplane.add(wings);

  // 5 & 6. Twin Turbofan Jet Engines
  const engineGeom = new THREE.CylinderGeometry(0.2, 0.18, 0.85, 12);
  const engineMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.2,
  });
  const leftEngine = new THREE.Mesh(engineGeom, engineMat);
  leftEngine.rotation.x = Math.PI / 2;
  leftEngine.position.set(-1.1, -0.22, 0.1);
  airplane.add(leftEngine);

  const rightEngine = new THREE.Mesh(engineGeom, engineMat);
  rightEngine.rotation.x = Math.PI / 2;
  rightEngine.position.set(1.1, -0.22, 0.1);
  airplane.add(rightEngine);

  // 7. Vertical Stabilizer / Tail Fin
  const finGeom = new THREE.BoxGeometry(0.08, 0.9, 0.65);
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7, // Airline accent blue
    metalness: 0.7,
    roughness: 0.25,
  });
  const fin = new THREE.Mesh(finGeom, finMat);
  fin.position.set(0, 0.52, -1.35);
  fin.rotation.x = -Math.PI / 8;
  airplane.add(fin);

  // 8. Horizontal Tail Stabilizers
  const tailWingGeom = new THREE.BoxGeometry(1.5, 0.04, 0.45);
  const tailWings = new THREE.Mesh(tailWingGeom, wingMat);
  tailWings.position.set(0, 0.12, -1.45);
  airplane.add(tailWings);

  // 9. Navigation Strobes (Port Red, Starboard Green)
  const strobeGeom = new THREE.SphereGeometry(0.06, 8, 8);
  const portStrobe = new THREE.Mesh(
    strobeGeom,
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  portStrobe.position.set(-2.3, -0.05, 0.1);
  airplane.add(portStrobe);

  const stbdStrobe = new THREE.Mesh(
    strobeGeom,
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  stbdStrobe.position.set(2.3, -0.05, 0.1);
  airplane.add(stbdStrobe);

  airplane.scale.set(scale, scale, scale);
  return airplane;
}

/**
 * Procedural 3D Maritime Cargo Container Ship
 * Matching the ocean vessels from user reference image
 */
export function create3DCargoShipModel(scale = 0.035): THREE.Group {
  const ship = new THREE.Group();

  // 1. Main Hull
  const hullGeom = new THREE.BoxGeometry(0.65, 0.25, 2.4);
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.35,
  });
  const hull = new THREE.Mesh(hullGeom, hullMat);
  hull.position.y = 0.08;
  ship.add(hull);

  // 2. Cargo Containers (Stacked colored blocks: Blue, Red, Orange, Teal)
  const containerColors = [0xef4444, 0x0284c7, 0xf59e0b, 0x0d9488];
  for (let z = -0.6; z <= 0.6; z += 0.4) {
    for (let x = -0.16; x <= 0.16; x += 0.32) {
      const cColor = containerColors[Math.floor(Math.random() * containerColors.length)];
      const cGeom = new THREE.BoxGeometry(0.26, 0.22, 0.35);
      const cMat = new THREE.MeshStandardMaterial({
        color: cColor,
        roughness: 0.4,
        metalness: 0.3,
      });
      const cMesh = new THREE.Mesh(cGeom, cMat);
      cMesh.position.set(x, 0.28, z);
      ship.add(cMesh);
    }
  }

  // 3. Bridge Superstructure (Stern)
  const bridgeGeom = new THREE.BoxGeometry(0.55, 0.45, 0.4);
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.4,
  });
  const bridge = new THREE.Mesh(bridgeGeom, bridgeMat);
  bridge.position.set(0, 0.38, -0.9);
  ship.add(bridge);

  // 4. White Ocean Wake Ribbon
  const wakeGeom = new THREE.PlaneGeometry(0.8, 1.8);
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
  });
  const wake = new THREE.Mesh(wakeGeom, wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.01, -1.8);
  ship.add(wake);

  ship.scale.set(scale, scale, scale);
  return ship;
}

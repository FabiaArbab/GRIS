import * as THREE from 'three';

/**
 * Procedurally generates a high-resolution 3D Earth texture matching the reference image:
 * - Deep navy abyss ocean with subtle bathymetric coastal luminescence
 * - Glowing electric cyan/blue landmass contours
 * - Golden/amber metropolitan night light clusters (major global cities & aviation hubs)
 * - Equator, tropic, and navigation latitude/longitude coordinate grid
 * 100% procedural with zero 404 external network dependencies.
 */
export function generateProceduralEarthTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // 1. Deep Ocean Floor with Subtle Gradient
  const oceanGrad = ctx.createRadialGradient(width / 2, height / 2, 100, width / 2, height / 2, width);
  oceanGrad.addColorStop(0, '#06132b');
  oceanGrad.addColorStop(0.5, '#040b1c');
  oceanGrad.addColorStop(1, '#020612');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Latitude & Longitude Navigation Telemetry Grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;

  for (let lat = -80; lat <= 80; lat += 20) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // 3. Procedural Continents (Accurate Spherical Coordinates)
  const continentPolygons: [number, number][][] = [
    // North America
    [
      [-168, 65], [-140, 70], [-105, 74], [-75, 75], [-60, 60], [-65, 45], [-75, 35], [-80, 25],
      [-95, 18], [-105, 20], [-117, 32], [-124, 48], [-140, 58], [-168, 65]
    ],
    // South America
    [
      [-75, 12], [-60, 10], [-35, -5], [-38, -15], [-50, -35], [-65, -55], [-75, -50],
      [-70, -25], [-80, -5], [-78, 5], [-75, 12]
    ],
    // Europe
    [
      [-10, 36], [0, 44], [10, 54], [25, 70], [40, 68], [35, 52], [25, 40],
      [15, 38], [-5, 36], [-10, 36]
    ],
    // Africa
    [
      [-17, 15], [-5, 35], [10, 37], [25, 32], [32, 30], [42, 12], [51, 12],
      [40, -5], [35, -25], [20, -35], [18, -34], [12, -5], [-17, 15]
    ],
    // Eurasia / Middle East / Asia Core
    [
      [35, 52], [50, 65], [80, 72], [130, 70], [170, 65], [160, 50], [140, 45],
      [130, 35], [120, 22], [105, 10], [90, 22], [75, 28], [60, 25], [45, 38], [35, 52]
    ],
    // Indian Subcontinent & Pakistan
    [
      [64, 25], [68, 35], [74, 34], [80, 28], [88, 22], [82, 10], [77, 8], [72, 18], [64, 25]
    ],
    // Southeast Asia
    [
      [98, 18], [108, 12], [105, 2], [100, 5], [98, 18]
    ],
    // Australia
    [
      [115, -22], [130, -12], [142, -10], [153, -28], [148, -38], [135, -35],
      [115, -34], [113, -25], [115, -22]
    ],
    // Japan
    [
      [130, 32], [136, 35], [142, 44], [140, 36], [132, 33], [130, 32]
    ],
    // British Isles
    [
      [-8, 52], [-2, 58], [2, 52], [-4, 50], [-8, 52]
    ],
    // Scandinavia
    [
      [5, 58], [15, 65], [28, 70], [20, 60], [12, 56], [5, 58]
    ]
  ];

  // Draw Continent Base Fill (Rich Navy/Electric Slate with Glowing Cyan Coastlines)
  continentPolygons.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const x = ((lon + 180) / 360) * width;
      const y = ((90 - lat) / 180) * height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    // Continent dark cyan surface
    ctx.fillStyle = 'rgba(10, 28, 56, 0.92)';
    ctx.fill();

    // Glowing bright cyan shoreline (matches reference image)
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Reset shadow
    ctx.shadowBlur = 0;
  });

  // 4. Fine Dot-Matrix Terrain Texture
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  for (let x = 12; x < width; x += 12) {
    for (let y = 12; y < height; y += 12) {
      const pixel = ctx.getImageData(x, y, 1, 1).data;
      if (pixel[0] > 8 && pixel[2] > 35) {
        ctx.beginPath();
        ctx.arc(x, y, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Golden / Amber Night Metropolitan City Light Clusters (Matches image reference)
  // Major flight hub coordinates [lon, lat, size, intensity]
  const cityClusters: [number, number, number, number][] = [
    // South Asia & Middle East
    [67.16, 24.90, 14, 1.0], // Karachi (KHI)
    [74.40, 31.52, 12, 0.9], // Lahore (LHE)
    [72.85, 33.56, 10, 0.8], // Islamabad (ISB)
    [55.36, 25.25, 18, 1.0], // Dubai (DXB)
    [51.60, 25.27, 12, 0.9], // Doha (DOH)
    [39.15, 21.67, 10, 0.8], // Jeddah (JED)
    [72.87, 19.07, 16, 0.9], // Mumbai (BOM)
    [77.20, 28.61, 15, 0.9], // Delhi (DEL)

    // Europe
    [-0.12, 51.50, 20, 1.0], // London (LHR)
    [8.68, 50.11, 16, 1.0],  // Frankfurt (FRA)
    [2.35, 48.85, 18, 1.0],  // Paris (CDG)
    [28.75, 41.27, 14, 0.9], // Istanbul (IST)
    [4.90, 52.36, 12, 0.8],  // Amsterdam (AMS)

    // North America
    [-74.00, 40.71, 24, 1.0], // New York (JFK)
    [-118.24, 34.05, 22, 1.0],// Los Angeles (LAX)
    [-87.62, 41.87, 18, 0.9], // Chicago (ORD)
    [-122.38, 37.62, 16, 0.9],// San Francisco (SFO)
    [-79.38, 43.65, 14, 0.8], // Toronto (YYZ)

    // Asia & Pacific
    [103.99, 1.36, 16, 1.0],  // Singapore (SIN)
    [139.77, 35.54, 24, 1.0], // Tokyo (HND/NRT)
    [114.16, 22.31, 16, 0.9], // Hong Kong (HKG)
    [126.97, 37.56, 16, 0.9], // Seoul (ICN)
    [151.17, -33.93, 14, 0.8],// Sydney (SYD)
    [-46.63, -23.55, 15, 0.8],// São Paulo (GRU)
    [28.04, -26.20, 12, 0.7], // Johannesburg (JNB)
  ];

  cityClusters.forEach(([lon, lat, radius, intensity]) => {
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;

    // Outer warm gold halo
    const halo = ctx.createRadialGradient(x, y, 1, x, y, radius * 2.2);
    halo.addColorStop(0, `rgba(251, 191, 36, ${0.9 * intensity})`);
    halo.addColorStop(0.35, `rgba(245, 158, 11, ${0.5 * intensity})`);
    halo.addColorStop(0.7, `rgba(217, 119, 6, ${0.2 * intensity})`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Bright intense core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Converts latitude and longitude to 3D Cartesian coordinates on sphere of given radius
 */
export function latLonToSphereXYZ(lat: number, lon: number, radius = 2.0): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}

/**
 * Creates 3D great circle arc points between two geographic spherical points
 */
export function createGreatCircleCurve(
  vStart: THREE.Vector3,
  vEnd: THREE.Vector3,
  elevationScale = 0.38,
  pointsCount = 64
): THREE.Vector3[] {
  const p0 = vStart.clone().normalize();
  const p1 = vEnd.clone().normalize();
  const radius = vStart.length();

  const angle = p0.angleTo(p1);
  const midPoint = new THREE.Vector3().addVectors(p0, p1).normalize();
  
  // Arch height proportional to distance, peaking at orbital cruising altitude
  const maxElevation = Math.sin(angle / 2) * elevationScale * radius;
  const controlPoint = midPoint.multiplyScalar(radius + maxElevation);

  const curve = new THREE.QuadraticBezierCurve3(
    vStart,
    controlPoint,
    vEnd
  );

  return curve.getPoints(pointsCount);
}

import * as THREE from 'three';

export const GLOBE_RADIUS = 100;

/**
 * Exact spherical projection aligned with Three.js SphereGeometry UV mapping
 * and Equirectangular CanvasTexture (flipY = true).
 */
export function latLngToVector3(lat: number, lng: number, radius: number = GLOBE_RADIUS): THREE.Vector3 {
  const polar = THREE.MathUtils.degToRad(90 - lat);
  const azimuth = THREE.MathUtils.degToRad(lng + 180);
  const x = -radius * Math.cos(azimuth) * Math.sin(polar);
  const y = radius * Math.cos(polar);
  const z = radius * Math.sin(azimuth) * Math.sin(polar);
  return new THREE.Vector3(x, y, z);
}

/**
 * Computes camera position aligned to a country's lat/lng at given viewing distance.
 */
export function getCameraPositionForLatLng(
  lat: number,
  lng: number,
  distance: number = 415,
): THREE.Vector3 {
  // Clamp latitude slightly so polar views don't lock OrbitControls
  const clampedLat = Math.max(-58, Math.min(58, lat));
  return latLngToVector3(clampedLat, lng, distance);
}

/**
 * Scales camera viewing distance for portrait mobile/tablet aspect ratios so
 * the entire 3D sphere + atmosphere + arcs fit inside narrow screens.
 */
export function getResponsiveCameraDistance(baseDistance: number, aspect: number): number {
  if (aspect >= 1.05) return baseDistance;
  const factor = Math.min(1.85, Math.max(1.0, 1.04 / Math.max(0.5, aspect)));
  return Math.round(baseDistance * factor);
}

/**
 * Generates a spherical great-circle arc curve above the globe surface
 * so even antipodal paths never clip through the Earth.
 */
export function createGreatCircleArc(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  radius: number = GLOBE_RADIUS,
  segments: number = 64,
): THREE.CatmullRomCurve3 {
  const u0 = latLngToVector3(startLat, startLng, 1).normalize();
  const u1 = latLngToVector3(endLat, endLng, 1).normalize();

  const dot = THREE.MathUtils.clamp(u0.dot(u1), -1, 1);
  const omega = Math.acos(dot);

  // Determine rotation axis for spherical slerp
  let axis = new THREE.Vector3().crossVectors(u0, u1);
  if (axis.lengthSq() < 1e-6) {
    // Near-antipodal or identical points fallback
    axis = new THREE.Vector3().crossVectors(u0, new THREE.Vector3(0, 1, 0));
    if (axis.lengthSq() < 1e-6) {
      axis = new THREE.Vector3(1, 0, 0);
    }
  }
  axis.normalize();

  const points: THREE.Vector3[] = [];
  const maxArcLift = radius * (0.09 + 0.3 * (omega / Math.PI));

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const dir = u0.clone().applyAxisAngle(axis, omega * t);
    const altitude = radius * 1.006 + maxArcLift * Math.sin(Math.PI * t);
    points.push(dir.multiplyScalar(altitude));
  }

  return new THREE.CatmullRomCurve3(points);
}

export interface GeoFeature {
  id?: string | number;
  geometry: {
    type: string;
    coordinates: unknown;
  };
}

/**
 * Paints an offline equirectangular world map texture onto an offscreen canvas.
 * Properly breaks rings crossing the +/-180° antimeridian to prevent horizontal streaks.
 */
export function createEarthCanvasTexture(
  features: GeoFeature[],
  trackedIsoSet: Set<string>,
  selectedIsoNumeric: string | null,
  compactTexture: boolean = false,
): THREE.CanvasTexture {
  const width = compactTexture ? 2048 : 4096;
  const height = compactTexture ? 1024 : 2048;
  const lineScale = compactTexture ? 0.6 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // 1. Deep oceanic midnight gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#040a16');
  oceanGrad.addColorStop(0.5, '#071326');
  oceanGrad.addColorStop(1, '#040a16');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle institutional graticule grid (every 15 deg)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
  ctx.lineWidth = 1.5;
  for (let lng = -180; lng <= 180; lng += 15) {
    const x = ((lng + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Equator accent
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();

  const drawRing = (ring: number[][]) => {
    if (!ring || ring.length === 0) return;
    let prevLng = ring[0][0];
    ctx.moveTo(((prevLng + 180) / 360) * width, ((90 - ring[0][1]) / 180) * height);

    for (let i = 1; i < ring.length; i++) {
      const [lng, lat] = ring[i];
      const x = ((lng + 180) / 360) * width;
      const y = ((90 - lat) / 180) * height;
      // Antimeridian jump guard
      if (Math.abs(lng - prevLng) > 180) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      prevLng = lng;
    }
  };

  const drawPolygonRings = (rings: number[][][]) => {
    ctx.beginPath();
    for (const ring of rings) {
      drawRing(ring);
    }
  };

  for (const feat of features) {
    const iso = feat.id !== undefined ? String(feat.id).padStart(3, '0') : '';
    const isTracked = trackedIsoSet.has(iso);
    const isSelected = selectedIsoNumeric !== null && iso === selectedIsoNumeric;

    let fill = '#13294b';
    let stroke = 'rgba(110, 150, 200, 0.42)';
    let lineWidth = 1.4;

    if (isSelected) {
      fill = '#185970';
      stroke = '#fbbf24';
      lineWidth = 3.2;
    } else if (isTracked) {
      fill = '#1d4b7a';
      stroke = 'rgba(56, 189, 248, 0.78)';
      lineWidth = 2.0;
    }

    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth * lineScale;

    const geom = feat.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      drawPolygonRings(geom.coordinates as number[][][]);
      ctx.fill();
      ctx.stroke();
    } else if (geom.type === 'MultiPolygon') {
      const polys = geom.coordinates as number[][][][];
      for (const poly of polys) {
        drawPolygonRings(poly);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

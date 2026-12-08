import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as topojson from 'topojson-client';
import countries110m from 'world-atlas/countries-110m.json';
import { RotateCcw, Play, Pause, Compass } from 'lucide-react';
import {
  ArcVisualizationMode,
  GlobeLensMode,
  PensionEntity,
  PlanType,
  RegionKey,
  SponsorType,
} from '../../types/pension';
import { SPONSOR_META } from '../../data/pensionTaxonomy';
import {
  GLOBE_RADIUS,
  GeoFeature,
  createEarthCanvasTexture,
  createGreatCircleArc,
  getCameraPositionForLatLng,
  getResponsiveCameraDistance,
  latLngToVector3,
} from '../../utils/globeMath';
import {
  OUTBOUND_REGIONS,
  REGION_MAP,
  getOutboundTargetCoords,
} from '../../data/regions';
import {
  computeGlobalCountryAggregate,
  formatAumUsd,
  getSnapshotForYear,
} from '../../utils/analytics';

interface PensionGlobe3DProps {
  entities: PensionEntity[];
  selectedCountryId: string; // 'GLOBAL' | countryId
  selectedEntity: PensionEntity | null;
  currentYear: number;
  arcMode: ArcVisualizationMode;
  globeLens: GlobeLensMode;
  sponsorFilter: 'ALL' | SponsorType;
  planFilter: 'ALL' | PlanType;
  autoRotate: boolean;
  resetSignal: number;
  onToggleAutoRotate: () => void;
  onChangeArcMode: (mode: ArcVisualizationMode) => void;
  onSelectCountry: (countryId: string) => void;
  onSelectCountryAndEntity: (countryId: string, entityId: string) => void;
}

interface ArcItem {
  id: string;
  labelCn: string;
  subLabel: string;
  color: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  weightPct: number;
  deltaVs2015: number;
  amountUsdBillion: number;
  isPrimaryHub: boolean;
}

interface AnimatedPulse {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
}

interface HudAnchor {
  id: string;
  pos: THREE.Vector3;
  isDestination?: boolean;
}

export const PensionGlobe3D: React.FC<PensionGlobe3DProps> = ({
  entities,
  selectedCountryId,
  selectedEntity,
  currentYear,
  arcMode,
  globeLens,
  sponsorFilter,
  planFilter,
  autoRotate,
  resetSignal,
  onToggleAutoRotate,
  onChangeArcMode,
  onSelectCountry,
  onSelectCountryAndEntity,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const destRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const selectedRef = useRef({ selectedCountryId, selectedEntity });
  selectedRef.current = { selectedCountryId, selectedEntity };

  const onSelectCountryRef = useRef(onSelectCountry);
  onSelectCountryRef.current = onSelectCountry;

  const onSelectEntityRef = useRef(onSelectCountryAndEntity);
  onSelectEntityRef.current = onSelectCountryAndEntity;

  const countries = useMemo(
    () => entities.filter((e) => e.level === 'country'),
    [entities],
  );

  const showTop50Beacons =
    globeLens === 'top50' || sponsorFilter !== 'ALL' || planFilter !== 'ALL';

  const matchingTop50 = useMemo(() => {
    return entities
      .filter((e) => {
        if (e.level !== 'institution') return false;
        if (sponsorFilter !== 'ALL' && e.sponsorType !== sponsorFilter) return false;
        if (planFilter !== 'ALL' && e.planType !== planFilter) return false;
        return true;
      })
      .sort((a, b) => (a.top50Rank ?? 999) - (b.top50Rank ?? 999));
  }, [entities, sponsorFilter, planFilter]);

  // Entities whose 3D beacons & pillars are rendered on the globe
  const beaconEntities = useMemo(() => {
    if (showTop50Beacons) return matchingTop50;
    return [...countries].sort(
      (a, b) =>
        getSnapshotForYear(b, currentYear).aumUsdBillion -
        getSnapshotForYear(a, currentYear).aumUsdBillion,
    );
  }, [showTop50Beacons, matchingTop50, countries, currentYear]);

  // Cap floating HTML labels to Top 12 + currently selected entity to keep the globe uncluttered
  const labeledEntities = useMemo(() => {
    const top12 = beaconEntities.slice(0, 12);
    const ids = new Set(top12.map((e) => e.id));
    if (selectedEntity && beaconEntities.some((e) => e.id === selectedEntity.id)) {
      if (!ids.has(selectedEntity.id)) top12.push(selectedEntity);
    } else if (selectedCountryId !== 'GLOBAL' && !showTop50Beacons) {
      const c = countries.find((item) => item.countryId === selectedCountryId);
      if (c && !ids.has(c.id)) top12.push(c);
    }
    return top12;
  }, [beaconEntities, selectedEntity, selectedCountryId, showTop50Beacons, countries]);

  const trackedIsoSet = useMemo(
    () => new Set(countries.map((c) => c.isoNumeric)),
    [countries],
  );

  const selectedIsoNumeric = useMemo(() => {
    if (selectedCountryId === 'GLOBAL') return null;
    const c = countries.find((item) => item.countryId === selectedCountryId);
    return c?.isoNumeric || null;
  }, [countries, selectedCountryId]);

  const activeArcs = useMemo<ArcItem[]>(() => {
    if (selectedCountryId === 'GLOBAL' || !selectedEntity) {
      const globalAgg = computeGlobalCountryAggregate(
        entities,
        currentYear,
        showTop50Beacons ? matchingTop50 : undefined,
      );
      return globalAgg.topCrossBorderCorridors.map((c, idx) => {
        const target = getOutboundTargetCoords(c.fromEntity.countryId, c.regionKey);
        const isGain = c.deltaVs2015 >= 0;
        const color =
          arcMode === 'delta'
            ? isGain
              ? '#10b981'
              : '#f43f5e'
            : idx < 5
              ? '#fbbf24'
              : '#22d3ee';

        return {
          id: `global-${c.fromEntity.id}-${c.regionKey}`,
          labelCn: `${c.fromEntity.shortName} → ${REGION_MAP[c.regionKey].shortCn}`,
          subLabel: `${c.weightPct.toFixed(1)}% · $${c.amountUsdBillion.toFixed(0)}B`,
          color,
          startLat: c.fromEntity.lat,
          startLng: c.fromEntity.lng,
          endLat: target.lat,
          endLng: target.lng,
          weightPct: c.weightPct,
          deltaVs2015: c.deltaVs2015,
          amountUsdBillion: c.amountUsdBillion,
          isPrimaryHub: idx === 0,
        };
      });
    }

    const snap = getSnapshotForYear(selectedEntity, currentYear);
    const base2015 = getSnapshotForYear(selectedEntity, 2015);
    const list: ArcItem[] = [];

    let maxWeight = 0;
    for (const r of OUTBOUND_REGIONS) {
      const w = snap.regionalAllocation[r.key as Exclude<RegionKey, 'domestic'>];
      if (w > maxWeight) maxWeight = w;
    }

    for (const r of OUTBOUND_REGIONS) {
      const regKey = r.key as Exclude<RegionKey, 'domestic'>;
      const weight = snap.regionalAllocation[regKey];
      if (weight < 0.3) continue;
      const delta = Math.round((weight - base2015.regionalAllocation[regKey]) * 10) / 10;
      const amount = Math.round(((weight / 100) * snap.aumUsdBillion) * 10) / 10;
      const target = getOutboundTargetCoords(selectedEntity.countryId, regKey);
      const isLargest = Math.abs(weight - maxWeight) < 0.01;

      const color =
        arcMode === 'delta'
          ? delta >= 0.2
            ? '#10b981'
            : delta <= -0.2
              ? '#f43f5e'
              : '#94a3b8'
          : isLargest
            ? '#fbbf24'
            : r.color;

      list.push({
        id: `dest-${regKey}`,
        labelCn: target.hubNameCn,
        subLabel:
          arcMode === 'delta'
            ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}pp (当前 ${weight.toFixed(1)}%)`
            : `${weight.toFixed(1)}% · ${formatAumUsd(amount)}`,
        color,
        startLat: selectedEntity.lat,
        startLng: selectedEntity.lng,
        endLat: target.lat,
        endLng: target.lng,
        weightPct: weight,
        deltaVs2015: delta,
        amountUsdBillion: amount,
        isPrimaryHub: isLargest,
      });
    }

    return list;
  }, [entities, selectedCountryId, selectedEntity, currentYear, arcMode]);

  // Persistent Three.js scene references
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    globeMesh: THREE.Mesh;
    pillarsGroup: THREE.Group;
    arcsGroup: THREE.Group;
    beaconMeshes: THREE.Mesh[];
    pulses: AnimatedPulse[];
    hudAnchors: HudAnchor[];
    targetCameraPos: THREE.Vector3 | null;
    geoFeatures: GeoFeature[];
  } | null>(null);

  // 1. Initialize WebGL Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 2500);
    // Initial view pulled back so the entire globe fits cleanly on both desktop and portrait mobile
    camera.position.copy(
      getCameraPositionForLatLng(22, 18, getResponsiveCameraDistance(415, aspect)),
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 195;
    controls.maxDistance = 1150;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.9;

    // Lighting
    const ambient = new THREE.AmbientLight('#b8d4ff', 1.45);
    scene.add(ambient);

    const dirLight1 = new THREE.DirectionalLight('#ffffff', 1.65);
    dirLight1.position.set(220, 160, 260);
    scene.add(dirLight1);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    rimLight.position.set(-220, -100, -180);
    scene.add(rimLight);

    // Subtle Starfield
    const starCount = 1100;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 480 + Math.random() * 520;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#93c5fd',
      size: 1.4,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // Convert offline world-atlas TopoJSON
    const worldAny = countries110m as unknown as Parameters<typeof topojson.feature>[0] & {
      objects: { countries: Parameters<typeof topojson.feature>[1] };
    };
    const featureCollection = topojson.feature(
      worldAny,
      worldAny.objects.countries,
    ) as unknown as { features: GeoFeature[] };
    const geoFeatures = featureCollection.features;

    // Globe sphere
    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 96, 64);
    const compactTex = window.innerWidth < 768;
    const initialTex = createEarthCanvasTexture(
      geoFeatures,
      trackedIsoSet,
      selectedIsoNumeric,
      compactTex,
    );
    const globeMat = new THREE.MeshPhongMaterial({
      map: initialTex,
      specular: new THREE.Color('#1e3a5f'),
      shininess: 14,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globeMesh);

    // Crisp 3D vector coastline/border overlay
    const meshData = topojson.mesh(
      worldAny,
      worldAny.objects.countries as unknown as Parameters<typeof topojson.mesh>[1],
    );
    const borderPositions: number[] = [];
    for (const line of meshData.coordinates) {
      for (let i = 0; i < line.length - 1; i++) {
        const [lng1, lat1] = line[i];
        const [lng2, lat2] = line[i + 1];
        if (Math.abs(lng2 - lng1) > 180) continue;
        const v1 = latLngToVector3(lat1, lng1, GLOBE_RADIUS * 1.0018);
        const v2 = latLngToVector3(lat2, lng2, GLOBE_RADIUS * 1.0018);
        borderPositions.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      }
    }
    const borderGeo = new THREE.BufferGeometry();
    borderGeo.setAttribute('position', new THREE.Float32BufferAttribute(borderPositions, 3));
    const borderMat = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.18,
    });
    scene.add(new THREE.LineSegments(borderGeo, borderMat));

    // Atmospheric Fresnel Glow Shell
    const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.095, 64, 64);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(0.14, 0.68, 0.96, 1.0) * intensity * 0.85;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmosGeo, atmosMat));

    const pillarsGroup = new THREE.Group();
    const arcsGroup = new THREE.Group();
    scene.add(pillarsGroup);
    scene.add(arcsGroup);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      globeMesh,
      pillarsGroup,
      arcsGroup,
      beaconMeshes: [],
      pulses: [],
      hudAnchors: [],
      targetCameraPos: null,
      geoFeatures,
    };

    // Raycasting on clean click (< 5px drag)
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos.x = ev.clientX;
      pointerDownPos.y = ev.clientY;
      // Stop camera auto-fly if user manually grabs globe
      if (sceneRef.current) {
        sceneRef.current.targetCameraPos = null;
      }
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 5 || !sceneRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(sceneRef.current.beaconMeshes, false);
      if (hits.length > 0) {
        const { countryId: cid, entityId: eid, level } = hits[0].object.userData as {
          countryId?: string;
          entityId?: string;
          level?: 'country' | 'institution';
        };
        if (cid && eid && level === 'institution') {
          onSelectEntityRef.current(cid, eid);
        } else if (cid) {
          onSelectCountryRef.current(cid);
        }
      }
    };

    const handleWheel = () => {
      if (sceneRef.current) {
        sceneRef.current.targetCameraPos = null;
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: true });

    // ResizeObserver
    let lastAspect = aspect;
    const resizeObs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          const nextAspect = w / h;
          camera.aspect = nextAspect;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          if (Math.abs(nextAspect - lastAspect) > 0.15 && sceneRef.current) {
            lastAspect = nextAspect;
            const { selectedCountryId: cid, selectedEntity: ent } = selectedRef.current;
            sceneRef.current.targetCameraPos =
              cid === 'GLOBAL' || !ent
                ? getCameraPositionForLatLng(22, 18, getResponsiveCameraDistance(415, nextAspect))
                : getCameraPositionForLatLng(
                    ent.lat,
                    ent.lng,
                    getResponsiveCameraDistance(325, nextAspect),
                  );
          }
        }
      }
    });
    resizeObs.observe(container);

    // Main animation loop
    const clock = new THREE.Clock();
    const tempVec = new THREE.Vector3();
    const camToAnchor = new THREE.Vector3();
    const normalVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const state = sceneRef.current;
      if (!state) return;

      const elapsed = clock.getElapsedTime();

      // Smooth camera fly-to (compute currentDist BEFORE normalizing camera.position in-place)
      if (state.targetCameraPos) {
        controls.autoRotate = false;
        const currentDist = camera.position.length();
        const targetDist = state.targetCameraPos.length();
        const nextDist = THREE.MathUtils.lerp(currentDist, targetDist, 0.08);
        camera.position.lerp(state.targetCameraPos, 0.08).normalize().multiplyScalar(nextDist);
        if (
          camera.position.distanceTo(state.targetCameraPos) < 1.5 &&
          Math.abs(nextDist - targetDist) < 1.0
        ) {
          camera.position.copy(state.targetCameraPos);
          state.targetCameraPos = null;
        }
      } else if (autoRotateRef.current) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.42;
      } else {
        controls.autoRotate = false;
      }

      controls.update();

      // Update animated capital flow pulse beads along flight arcs
      for (const p of state.pulses) {
        const t = (elapsed * p.speed + p.offset) % 1;
        const pt = p.curve.getPointAt(t);
        p.mesh.position.copy(pt);
      }

      renderer.render(scene, camera);

      // Update 60fps DOM-ref HTML HUD pins without React setState
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      for (const anchor of state.hudAnchors) {
        const el = anchor.isDestination
          ? destRefs.current.get(anchor.id)
          : labelRefs.current.get(anchor.id);
        if (!el) continue;

        normalVec.copy(anchor.pos).normalize();
        camToAnchor.copy(camera.position).sub(anchor.pos).normalize();
        const facing = normalVec.dot(camToAnchor);

        if (facing < 0.1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        tempVec.copy(anchor.pos).project(camera);
        if (tempVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const screenX = (tempVec.x * 0.5 + 0.5) * w;
        const screenY = (-tempVec.y * 0.5 + 0.5) * h;

        el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = facing < 0.25 ? ((facing - 0.1) / 0.15).toFixed(2) : '1';
        el.style.pointerEvents = anchor.isDestination ? 'none' : 'auto';
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      controls.dispose();
      globeGeo.dispose();
      globeMat.dispose();
      initialTex.dispose();
      borderGeo.dispose();
      borderMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  // 2. Update Earth canvas texture highlight when selected country changes
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    const mat = state.globeMesh.material as THREE.MeshPhongMaterial;
    const oldTex = mat.map;
    const newTex = createEarthCanvasTexture(
      state.geoFeatures,
      trackedIsoSet,
      selectedIsoNumeric,
      window.innerWidth < 768,
    );
    mat.map = newTex;
    mat.needsUpdate = true;
    oldTex?.dispose();
  }, [trackedIsoSet, selectedIsoNumeric]);

  // 3. Smooth camera fly-to when selected country/entity changes or resetSignal fires
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    const w = state.renderer.domElement.clientWidth || window.innerWidth;
    const h = state.renderer.domElement.clientHeight || window.innerHeight;
    const aspect = w / h;
    const desiredPos =
      selectedCountryId === 'GLOBAL' || !selectedEntity
        ? getCameraPositionForLatLng(22, 18, getResponsiveCameraDistance(415, aspect))
        : getCameraPositionForLatLng(
            selectedEntity.lat,
            selectedEntity.lng,
            getResponsiveCameraDistance(325, aspect),
          );

    if (state.camera.position.distanceTo(desiredPos) < 1.5) {
      state.targetCameraPos = null;
    } else {
      state.targetCameraPos = desiredPos;
    }
  }, [selectedCountryId, selectedEntity, resetSignal]);

  // 4. Rebuild 3D AUM pillars, beacons, flight arcs & pulse spheres when data/year/mode changes
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;

    // Dispose old pillars & beacons
    while (state.pillarsGroup.children.length > 0) {
      const obj = state.pillarsGroup.children[0] as THREE.Mesh;
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material?.dispose();
      state.pillarsGroup.remove(obj);
    }

    // Dispose old arcs & pulses
    while (state.arcsGroup.children.length > 0) {
      const obj = state.arcsGroup.children[0] as THREE.Mesh;
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material?.dispose();
      state.arcsGroup.remove(obj);
    }

    state.beaconMeshes = [];
    state.pulses = [];
    const nextAnchors: HudAnchor[] = [];

    const labeledIdSet = new Set(labeledEntities.map((e) => e.id));

    // AUM Pillars + Clickable Beacons (either 22 Countries or matching Top 50 Funds)
    for (const item of beaconEntities) {
      const snap = getSnapshotForYear(item, currentYear);
      const isSelected = showTop50Beacons
        ? selectedEntity?.id === item.id
        : selectedCountryId === item.countryId;
      const surfacePos = latLngToVector3(item.lat, item.lng, GLOBE_RADIUS * 1.003);
      const normal = surfacePos.clone().normalize();
      const baseColor = showTop50Beacons ? SPONSOR_META[item.sponsorType].color : '#22d3ee';

      // Pillar height scales smoothly with sqrt(AUM)
      const scaleFactor = showTop50Beacons ? 0.42 : 0.14;
      const pillarHeight = Math.max(3.5, Math.min(28, Math.sqrt(snap.aumUsdBillion) * scaleFactor));
      const pillarGeo = new THREE.CylinderGeometry(
        isSelected ? 0.85 : 0.48,
        isSelected ? 1.2 : 0.72,
        pillarHeight,
        12,
      );
      const pillarMat = new THREE.MeshBasicMaterial({
        color: isSelected ? '#fbbf24' : baseColor,
        transparent: true,
        opacity: isSelected ? 0.95 : 0.68,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.copy(surfacePos).addScaledVector(normal, pillarHeight / 2);
      pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      state.pillarsGroup.add(pillar);

      // Clickable beacon sphere at pillar tip
      const beaconGeo = new THREE.SphereGeometry(isSelected ? 2.4 : 1.55, 16, 16);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: isSelected ? '#fde047' : baseColor,
      });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      const tipPos = surfacePos.clone().addScaledVector(normal, pillarHeight + 0.5);
      beacon.position.copy(tipPos);
      beacon.userData = {
        countryId: item.countryId,
        entityId: item.id,
        level: item.level,
      };
      state.pillarsGroup.add(beacon);
      state.beaconMeshes.push(beacon);

      // Base ring halo on surface
      const ringGeo = new THREE.RingGeometry(
        isSelected ? 2.8 : 1.4,
        isSelected ? 4.2 : 2.1,
        32,
      );
      const ringMat = new THREE.MeshBasicMaterial({
        color: isSelected ? '#fbbf24' : baseColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isSelected ? 0.85 : 0.4,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(surfacePos).addScaledVector(normal, 0.35);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      state.pillarsGroup.add(ring);

      if (labeledIdSet.has(item.id)) {
        nextAnchors.push({
          id: item.id,
          pos: tipPos.clone().addScaledVector(normal, 2.2),
        });
      }
    }

    // Domestic retention ring if focused on a specific entity
    if (selectedCountryId !== 'GLOBAL' && selectedEntity) {
      const originPos = latLngToVector3(
        selectedEntity.lat,
        selectedEntity.lng,
        GLOBE_RADIUS * 1.006,
      );
      const originNormal = originPos.clone().normalize();
      const haloGeo = new THREE.RingGeometry(5.0, 6.2, 48);
      const haloMat = new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.copy(originPos);
      halo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), originNormal);
      state.arcsGroup.add(halo);
    }

    // Flight Arcs + Animated Pulses
    const pulseGeoBase = new THREE.SphereGeometry(
      selectedCountryId === 'GLOBAL' ? 1.05 : 1.3,
      12,
      12,
    );

    activeArcs.forEach((arc, index) => {
      const curve = createGreatCircleArc(
        arc.startLat,
        arc.startLng,
        arc.endLat,
        arc.endLng,
        GLOBE_RADIUS,
        64,
      );
      const tubeRadius =
        selectedCountryId === 'GLOBAL'
          ? Math.max(0.24, Math.min(0.68, 0.2 + arc.weightPct * 0.011))
          : Math.max(0.32, Math.min(0.95, 0.25 + arc.weightPct * 0.015));

      const tubeGeo = new THREE.TubeGeometry(curve, 64, tubeRadius, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: arc.color,
        transparent: true,
        opacity: selectedCountryId === 'GLOBAL' ? 0.55 : 0.78,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      state.arcsGroup.add(tube);

      // Destination marker dot
      const endPos = latLngToVector3(arc.endLat, arc.endLng, GLOBE_RADIUS * 1.008);
      const dotGeo = new THREE.SphereGeometry(
        selectedCountryId === 'GLOBAL' ? 1.15 : 1.7,
        14,
        14,
      );
      const dotMat = new THREE.MeshBasicMaterial({ color: arc.color });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.position.copy(endPos);
      state.arcsGroup.add(dotMesh);

      // Add destination HUD label in focused mode
      if (selectedCountryId !== 'GLOBAL') {
        const endNormal = endPos.clone().normalize();
        nextAnchors.push({
          id: arc.id,
          pos: endPos.clone().addScaledVector(endNormal, 3.2),
          isDestination: true,
        });
      }

      // 2 animated pulse beads per arc
      const beadCount = selectedCountryId === 'GLOBAL' ? 1 : 2;
      for (let b = 0; b < beadCount; b++) {
        const pMat = new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.95,
        });
        const pMesh = new THREE.Mesh(pulseGeoBase.clone(), pMat);
        state.arcsGroup.add(pMesh);
        state.pulses.push({
          mesh: pMesh,
          curve,
          speed: 0.22 + (arc.weightPct / 100) * 0.16,
          offset: (index * 0.17 + b * 0.5) % 1,
        });
      }
    });

    pulseGeoBase.dispose();
    state.hudAnchors = nextAnchors;
  }, [
    beaconEntities,
    labeledEntities,
    showTop50Beacons,
    selectedCountryId,
    selectedEntity,
    currentYear,
    activeArcs,
  ]);

  const handleResetCamera = () => {
    const state = sceneRef.current;
    if (!state) return;
    const w = state.renderer.domElement.clientWidth || window.innerWidth;
    const h = state.renderer.domElement.clientHeight || window.innerHeight;
    const aspect = w / h;
    if (selectedCountryId !== 'GLOBAL' && selectedEntity) {
      state.targetCameraPos = getCameraPositionForLatLng(
        selectedEntity.lat,
        selectedEntity.lng,
        getResponsiveCameraDistance(325, aspect),
      );
    } else {
      state.targetCameraPos = getCameraPositionForLatLng(
        22,
        18,
        getResponsiveCameraDistance(415, aspect),
      );
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Radial ambient glow backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(14, 116, 144, 0.16) 0%, rgba(4, 9, 20, 0.92) 68%)',
        }}
      />

      {/* WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

      {/* Floating Top-Center Globe Controls (Desktop/Tablet) */}
      <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 hidden md:flex flex-wrap items-center justify-center gap-2">
        <div className="pointer-events-auto glass-panel rounded-full p-1 flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => onChangeArcMode('weight')}
            className={`px-3 py-1.5 rounded-full font-medium transition cursor-pointer ${
              arcMode === 'weight'
                ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            当前配置权重 (% / $B)
          </button>
          <button
            type="button"
            onClick={() => onChangeArcMode('delta')}
            className={`px-3 py-1.5 rounded-full font-medium transition cursor-pointer ${
              arcMode === 'delta'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            十年增减配流向 (vs 2015)
          </button>
        </div>

        <div className="pointer-events-auto glass-panel rounded-full p-1 flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={onToggleAutoRotate}
            title={autoRotate ? '暂停地球自转' : '开启地球自转'}
            className={`px-2.5 py-1.5 rounded-full flex items-center gap-1.5 transition cursor-pointer ${
              autoRotate
                ? 'bg-slate-700/60 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoRotate ? '自转中' : '已定格'}</span>
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            title="复位观察视角"
            className="px-2.5 py-1.5 rounded-full text-slate-300 hover:text-cyan-300 hover:bg-slate-700/40 flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">复位视角</span>
          </button>
        </div>
      </div>

      {/* Mode Legend Pill (Bottom-Center above TimelineDock) */}
      <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-10 hidden md:flex items-center gap-4 px-3.5 py-1.5 rounded-full glass-panel text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Compass className="w-3.5 h-3.5 text-cyan-400" />
          拖拽旋转 · 滚轮缩放 · 点击国家光柱下钻机构
        </span>
        {arcMode === 'weight' ? (
          <span className="flex items-center gap-2 border-l border-slate-700 pl-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> 首要投向通道
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400" /> 跨境配置飞线
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2 border-l border-slate-700 pl-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> 较2015增配 (+pp)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> 较2015减配 (-pp)
            </span>
          </span>
        )}
      </div>

      {/* 3D Projected HTML Country / Top 50 Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {labeledEntities.map((item) => {
          const snap = getSnapshotForYear(item, currentYear);
          const isSelected = showTop50Beacons
            ? selectedEntity?.id === item.id
            : selectedCountryId === item.countryId;
          return (
            <div
              key={item.id}
              ref={(el) => {
                if (el) labelRefs.current.set(item.id, el);
                else labelRefs.current.delete(item.id);
              }}
              onClick={() => {
                if (item.level === 'institution') {
                  onSelectCountryAndEntity(item.countryId, item.id);
                } else {
                  onSelectCountry(item.countryId);
                }
              }}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className={`absolute top-0 left-0 cursor-pointer rounded-md px-2 py-1 text-[11px] leading-tight transition-colors border backdrop-blur-md shadow-lg ${
                isSelected
                  ? 'bg-amber-500/25 border-amber-400/80 text-amber-100 ring-1 ring-amber-400/40'
                  : 'bg-slate-900/78 border-cyan-500/35 text-slate-200 hover:border-cyan-300 hover:bg-slate-800/90'
              }`}
            >
              <div className="flex items-center gap-1 whitespace-nowrap font-semibold">
                {item.top50Rank && (
                  <span className="text-[9px] text-amber-300 font-bold">#{item.top50Rank}</span>
                )}
                <span>{item.flag}</span>
                <span>{item.shortName.replace('整体', '')}</span>
                <span
                  className={`${
                    isSelected ? 'inline' : 'hidden sm:inline'
                  } tabular-nums text-[10px] text-cyan-300 font-normal`}
                >
                  {formatAumUsd(snap.aumUsdBillion)}
                </span>
              </div>
            </div>
          );
        })}

        {/* Outbound Destination Labels in Focused Mode */}
        {selectedCountryId !== 'GLOBAL' &&
          activeArcs.map((arc) => (
            <div
              key={arc.id}
              ref={(el) => {
                if (el) destRefs.current.set(arc.id, el);
                else destRefs.current.delete(arc.id);
              }}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className="absolute top-0 left-0 rounded-md px-2 py-1 text-[10px] leading-tight bg-slate-950/85 border border-slate-600/60 backdrop-blur-md shadow-xl whitespace-nowrap"
            >
              <div className="flex items-center gap-1.5 font-medium text-slate-100">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: arc.color }}
                />
                <span>{arc.labelCn}</span>
              </div>
              <div className="tabular-nums text-[10px] text-cyan-300 mt-0.5">
                {arc.subLabel}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};

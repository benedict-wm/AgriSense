import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* ── Procedural geological canvas texture generators (zero external downloads) ── */

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makeNoiseCanvas(baseHex, accentHex, mode = 'rock', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (mode === 'porous') {
    // Sedimentary sandstone / phosphate pores & warm mineral layering
    for (let i = 0; i < 2200; i++) {
      const x = seeded(i * 3) * size;
      const y = seeded(i * 7) * size;
      const r = 0.8 + seeded(i * 11) * 3.8;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(42, 28, 16, 0.28)' : 'rgba(218, 194, 152, 0.16)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 0; y < size; y += 14) {
      ctx.fillStyle = y % 28 === 0 ? 'rgba(84, 58, 32, 0.16)' : 'rgba(220, 192, 146, 0.12)';
      ctx.fillRect(0, y + Math.sin(y * 0.2) * 3, size, 4);
    }
  } else if (mode === 'veined') {
    // Dark basalt/slate stone with fine subtle mossy-teal mineral veins
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(24, 28, 28, 0.34)' : 'rgba(104, 114, 112, 0.14)';
      ctx.fillRect(seeded(i * 5) * size, seeded(i * 13) * size, 2, 2);
    }
    ctx.strokeStyle = accentHex;
    ctx.lineCap = 'round';
    for (let v = 0; v < 9; v++) {
      let vx = seeded(v * 31) * size;
      let vy = 0;
      ctx.globalAlpha = 0.32 + seeded(v * 17) * 0.34;
      ctx.lineWidth = 0.8 + seeded(v * 19) * 2.2;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      for (let s = 1; s <= 12; s++) {
        vx += (seeded(v * 43 + s * 7) - 0.5) * 36;
        vy = (s / 12) * size;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (mode === 'potash') {
    // Layered terracotta-rose & off-white sylvite crystal cleavage bands
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(235, 228, 220, 0.24)' : 'rgba(148, 92, 78, 0.24)';
      ctx.fillRect(seeded(i * 11) * size, seeded(i * 19) * size, 3, 2);
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(238, 232, 226, 0.28)' : 'rgba(156, 98, 84, 0.22)';
      ctx.fillRect(0, seeded(i * 29) * size, size, 2 + seeded(i * 7) * 6);
    }
  } else {
    // Frosted crystalline quartz micro-striations
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 240, 228, 0.14)' : 'rgba(62, 88, 74, 0.12)';
      ctx.fillRect(seeded(i * 9) * size, seeded(i * 17) * size, 1.5, 4);
    }
    ctx.strokeStyle = 'rgba(230, 245, 236, 0.22)';
    for (let y = 0; y < size; y += 10) {
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y + (seeded(y) - 0.5) * 4);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function makeBumpCanvas(mode = 'rock', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const count = mode === 'porous' ? 2400 : 1800;
  for (let i = 0; i < count; i++) {
    const x = seeded(i * 7 + 3) * size;
    const y = seeded(i * 13 + 5) * size;
    const r = mode === 'porous' ? 1 + seeded(i * 19) * 4.2 : 0.8 + seeded(i * 11) * 2.5;
    const lum = mode === 'porous' && i % 2 === 0 ? 40 : Math.round(70 + seeded(i * 23) * 145);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createDisplacedStone(radius, detail, seed, flattenY = 0.72, roughnessAmp = 0.24) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = Math.sin(v.x * 5.2 + seed * 2.1) * Math.cos(v.y * 4.8 - seed * 1.4);
    const n2 = Math.sin(v.z * 7.6 + seed * 3.7) * Math.cos(v.x * 6.3 + seed * 0.9);
    const n3 = Math.sin((v.x + v.y + v.z) * 12.0 + seed * 5.1) * 0.28;
    const disp = 1 + (n1 * 0.55 + n2 * 0.35 + n3) * roughnessAmp;
    v.multiplyScalar(disp);
    v.y *= flattenY;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ── 1. N — Nitrogen: Frosted crystalline quartz-like sage-emerald shard cluster ── */
function NitrogenCrystalCluster({ position }) {
  const groupRef = useRef();
  const { map, bump, baseGeo, shards } = useMemo(() => {
    const m = makeNoiseCanvas('#98b8a4', '#d8ebe0', 'crystal');
    const b = makeBumpCanvas('crystal');
    const base = createDisplacedStone(0.46, 3, 2, 0.44, 0.26);
    const list = [
      { pos: [0, 0.26, 0], rot: [0.06, 0.2, 0.08], h: 0.95, r: 0.17 },
      { pos: [-0.22, 0.18, 0.08], rot: [0.18, 0.8, 0.48], h: 0.72, r: 0.13 },
      { pos: [0.22, 0.16, -0.06], rot: [-0.22, 1.4, -0.52], h: 0.68, r: 0.125 },
      { pos: [0.05, 0.14, 0.22], rot: [0.58, -0.3, 0.15], h: 0.54, r: 0.105 },
      { pos: [-0.14, 0.12, -0.20], rot: [-0.52, 0.6, 0.28], h: 0.52, r: 0.1 },
      { pos: [0.18, 0.08, 0.16], rot: [0.46, 0.4, -0.62], h: 0.42, r: 0.085 },
    ];
    return { map: m, bump: b, baseGeo: base, shards: list };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    groupRef.current.rotation.y = t * 0.18 + 0.3;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.65) * 0.05;
  });

  return (
    <group ref={groupRef} position={position} scale={0.92}>
      <mesh geometry={baseGeo} position={[0, -0.18, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#343a36" bumpMap={bump} bumpScale={0.045} roughness={0.92} />
      </mesh>
      {shards.map((s, i) => (
        <group key={i} position={s.pos} rotation={s.rot}>
          {/* Hexagonal quartz prism shaft */}
          <mesh position={[0, s.h * 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[s.r * 0.88, s.r, s.h, 6]} />
            <meshPhysicalMaterial
              map={map}
              bumpMap={bump}
              bumpScale={0.025}
              color={i % 2 === 0 ? '#a9c7b4' : '#8ead9a'}
              roughness={0.38}
              metalness={0.04}
              transmission={0.34}
              thickness={0.75}
              ior={1.54}
            />
          </mesh>
          {/* Natural hexagonal terminated crystal tip */}
          <mesh position={[0, s.h * 0.9 + s.r * 0.72, 0]} castShadow>
            <coneGeometry args={[s.r * 0.88, s.r * 1.48, 6]} />
            <meshPhysicalMaterial
              map={map}
              bumpMap={bump}
              bumpScale={0.02}
              color="#c4dbcc"
              roughness={0.32}
              metalness={0.05}
              transmission={0.38}
              thickness={0.65}
              ior={1.54}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ── 2. P — Phosphorus: Porous sedimentary ochre-amber phosphate rock cluster ── */
function PhosphorusRockCluster({ position }) {
  const groupRef = useRef();
  const { map, bump, rocks } = useMemo(() => {
    const m = makeNoiseCanvas('#b8986c', '#6e5230', 'porous');
    const b = makeBumpCanvas('porous');
    return {
      map: m,
      bump: b,
      rocks: [
        { geo: createDisplacedStone(0.46, 4, 11, 0.76, 0.25), pos: [0, 0.04, 0], col: '#b8976b' },
        { geo: createDisplacedStone(0.28, 3, 23, 0.72, 0.28), pos: [-0.34, -0.10, 0.14], col: '#9e7f56' },
        { geo: createDisplacedStone(0.22, 3, 37, 0.68, 0.24), pos: [0.30, -0.14, -0.12], col: '#c7aa7e' },
      ],
    };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    groupRef.current.rotation.y = t * 0.16 - 0.6;
    groupRef.current.rotation.x = Math.sin(t * 0.32) * 0.06;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.62 + 1.4) * 0.05;
  });

  return (
    <group ref={groupRef} position={position} scale={0.94}>
      {rocks.map((r, i) => (
        <mesh key={i} geometry={r.geo} position={r.pos} castShadow receiveShadow>
          <meshStandardMaterial
            map={map}
            bumpMap={bump}
            bumpScale={0.075}
            color={r.col}
            roughness={0.92}
            metalness={0.02}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ── 3. K — Potassium: Jagged earthy terracotta-rose & off-white potash/sylvite cluster ── */
function PotassiumCrystalCluster({ position }) {
  const groupRef = useRef();
  const { map, bump, blocks, matrixGeo } = useMemo(() => {
    const m = makeNoiseCanvas('#c49f92', '#ebe4dd', 'potash');
    const b = makeBumpCanvas('rock');
    const mat = createDisplacedStone(0.45, 3, 41, 0.56, 0.28);
    // Natural sheared cubic/rhombic sylvite wedges
    const list = [
      { pos: [-0.04, 0.16, 0.04], rot: [0.22, 0.45, 0.18], s: [0.42, 0.46, 0.38], col: '#c9a395' },
      { pos: [0.22, 0.08, -0.06], rot: [-0.32, 0.9, 0.35], s: [0.34, 0.38, 0.32], col: '#dcd4cb' },
      { pos: [-0.26, 0.04, -0.10], rot: [0.4, -0.5, -0.28], s: [0.30, 0.34, 0.28], col: '#b88d7f' },
      { pos: [0.06, 0.34, -0.12], rot: [0.18, 1.1, -0.2], s: [0.26, 0.30, 0.24], col: '#e3dcd4' },
      { pos: [0.08, -0.02, 0.24], rot: [-0.25, 0.3, 0.45], s: [0.25, 0.22, 0.28], col: '#c49888' },
    ];
    return { map: m, bump: b, blocks: list, matrixGeo: mat };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    groupRef.current.rotation.y = t * 0.17 + 1.1;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.68 + 2.7) * 0.05;
  });

  return (
    <group ref={groupRef} position={position} scale={0.94}>
      <mesh geometry={matrixGeo} position={[0, -0.18, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#4f3e38" bumpMap={bump} bumpScale={0.05} roughness={0.9} />
      </mesh>
      {blocks.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={b.rot} scale={b.s} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            map={map}
            bumpMap={bump}
            bumpScale={0.042}
            color={b.col}
            roughness={0.58}
            metalness={0.08}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ── 4. pH — Soil Balance: Smooth-worn dark basalt/slate pebbles with mossy-teal veins ── */
function PhBasaltPebbleCluster({ position }) {
  const groupRef = useRef();
  const { map, bump, stones } = useMemo(() => {
    const m = makeNoiseCanvas('#3e4543', '#6ba092', 'veined');
    const b = makeBumpCanvas('rock');
    return {
      map: m,
      bump: b,
      stones: [
        { geo: createDisplacedStone(0.48, 4, 53, 0.56, 0.13), pos: [0, -0.14, 0], rot: [0.06, 0.4, 0.04] },
        { geo: createDisplacedStone(0.30, 4, 67, 0.54, 0.12), pos: [0.08, 0.16, 0.06], rot: [-0.08, 1.2, -0.1] },
        { geo: createDisplacedStone(0.20, 4, 79, 0.52, 0.11), pos: [-0.24, 0.08, -0.16], rot: [0.12, 0.8, 0.18] },
      ],
    };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    groupRef.current.rotation.y = t * 0.14 + 2.2;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.58 + 4.1) * 0.045;
  });

  return (
    <group ref={groupRef} position={position} scale={0.96}>
      {stones.map((s, i) => (
        <mesh key={i} geometry={s.geo} position={s.pos} rotation={s.rot} castShadow receiveShadow>
          <meshStandardMaterial
            map={map}
            bumpMap={bump}
            bumpScale={0.032}
            roughness={0.72}
            metalness={0.08}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Dark-studio 3D mineral showcase rendered inside pure #000000 underground space on Page 4.
 * ZERO glossy balls, ZERO neon glow, ZERO external HDR fetches.
 */
export default function NutrientMineralsScene({ visible = false }) {
  return (
    <div
      className="fixed inset-0 z-[3] pointer-events-none transition-opacity duration-700"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.15, 6.2], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        {/* Soft realistic dark-studio key + cool subterranean rim lighting */}
        <ambientLight intensity={0.28} color="#d4ddd8" />
        <hemisphereLight args={['#e8dec8', '#141a18', 0.48]} />
        {/* Warm muted overhead key light */}
        <directionalLight
          position={[3.5, 6.5, 5]}
          intensity={2.4}
          color="#f2e5cb"
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        {/* Faint cool subterranean rim light carving crisp mineral silhouettes */}
        <directionalLight position={[-5.5, 2.2, -4.5]} intensity={1.15} color="#8fb1bd" />
        <pointLight position={[0, -3.5, 2.5]} intensity={0.55} color="#6c7d78" distance={10} />

        <Suspense fallback={null}>
          {/* 4 geological nutrient formations neatly spaced in the 4 quadrants */}
          <NitrogenCrystalCluster position={[-1.95, 0.92, 0]} />
          <PhosphorusRockCluster position={[1.95, 0.92, 0]} />
          <PotassiumCrystalCluster position={[-1.95, -0.92, 0]} />
          <PhBasaltPebbleCluster position={[1.95, -0.92, 0]} />
        </Suspense>
      </Canvas>
    </div>
  );
}

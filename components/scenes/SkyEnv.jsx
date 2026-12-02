'use client';

import { Sky, Cloud, Clouds, Stars } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useApp } from '@/lib/store';

function seeded(n) {
  // deterministic pseudo-random so clouds don't jump between renders
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

// How each time of day and weather changes the scene.
const TIMES = {
  day: { sun: 0.4, light: 1 },
  dusk: { sun: 0.03, light: 0.75 },
  night: { sun: -0.2, light: 0.28 },
};
const WEATHER = {
  clear: { clouds: 1, light: 1, fog: 1, grey: 0 },
  cloudy: { clouds: 2.2, light: 0.7, fog: 0.75, grey: 0.45 },
  rain: { clouds: 2.6, light: 0.5, fog: 0.5, grey: 0.75 },
  snow: { clouds: 2.4, light: 0.65, fog: 0.45, grey: 0.6 },
};

// ---------- rain and snow that follow the camera ----------

const precipVert = /* glsl */ `
attribute vec3 seed;
uniform float uTime;
uniform float uSpeed;
uniform float uBox;
uniform float uLen;
uniform float uWind;
uniform vec3 uCam;
varying float vA;
void main() {
  vec3 p = seed * uBox;
  p.y -= uTime * uSpeed;
  p.x += uTime * uWind + sin(uTime * 0.7 + seed.z * 40.0) * uWind * 0.6;
  p = mod(p, uBox) - uBox * 0.5;
  p += uCam;
  // rain: the second vertex of each streak trails behind the fall direction
  p.y += position.y * uLen;
  p.x -= position.y * uLen * uWind / max(uSpeed, 0.01);
  vA = 1.0 - position.y * 0.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 140.0 / -mv.z;
}`;
const precipFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uPoints;
varying float vA;
void main() {
  float a = uOpacity * vA;
  if (uPoints > 0.5) {
    vec2 c = gl_PointCoord - 0.5;
    a *= smoothstep(0.5, 0.1, length(c));
  }
  gl_FragColor = vec4(uColor, a);
}`;

function Precipitation({ kind, box }) {
  const { camera } = useThree();
  const snow = kind === 'snow';
  const n = snow ? 2600 : 3600;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const per = snow ? 1 : 2;
    const pos = new Float32Array(n * per * 3);
    const seed = new Float32Array(n * per * 3);
    for (let i = 0; i < n; i++) {
      const s = [seeded(i * 3 + 1), seeded(i * 3 + 2), seeded(i * 3 + 3)];
      for (let k = 0; k < per; k++) {
        const j = (i * per + k) * 3;
        pos[j + 1] = k; // 0 = head, 1 = tail of the streak
        seed.set(s, j);
      }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
    if (!snow) {
      const idx = [];
      for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1);
      g.setIndex(idx);
    }
    return g;
  }, [n, snow]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: snow ? box * 0.06 : box * 0.9 },
          uBox: { value: box },
          uLen: { value: snow ? 0 : box * 0.025 },
          uWind: { value: snow ? box * 0.02 : box * 0.08 },
          uCam: { value: new THREE.Vector3() },
          uColor: { value: new THREE.Color(snow ? '#ffffff' : '#b8c6d6') },
          uOpacity: { value: snow ? 0.85 : 0.35 },
          uPoints: { value: snow ? 1 : 0 },
        },
        vertexShader: precipVert,
        fragmentShader: precipFrag,
        transparent: true,
        depthWrite: false,
      }),
    [snow, box],
  );
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uCam.value.copy(camera.position);
  });
  return snow ? (
    <points geometry={geo} material={mat} frustumCulled={false} />
  ) : (
    <lineSegments geometry={geo} material={mat} frustumCulled={false} />
  );
}

// Scales every light the scene added itself (sun, fill, moon) for night and
// bad weather, without each scene having to know about the environment.
function LightDimmer({ factor }) {
  const { scene } = useThree();
  const tick = useRef(1);
  useFrame((_, dt) => {
    tick.current += dt;
    if (tick.current < 0.4) return;
    tick.current = 0;
    scene.traverse((o) => {
      if (!o.isLight || o.userData.env) return;
      if (o.userData.baseIntensity === undefined) o.userData.baseIntensity = o.intensity;
      o.intensity = o.userData.baseIntensity * factor;
    });
  });
  return null;
}

export default function SkyEnv({
  count = 12,
  spread = 900,
  night = false,
  sunElevation = 0.18,
  fogNear = 250,
  fogFar = 1400,
  cloudY = -60,
  cloudScale = 1,
  skyDistance = 4500,
  env = false,
  precipBox = 60,
}) {
  const envTime = useApp((s) => s.envTime);
  const envWeather = useApp((s) => s.envWeather);
  const time = env && envTime !== 'auto' ? TIMES[envTime] : null;
  const weather = WEATHER[env ? envWeather : 'clear'];
  const isNight = night || envTime === 'night' && env;
  const sun = time ? time.sun : sunElevation;
  const factor = (time ? time.light : 1) * weather.light;
  const cloudCount = count > 0 ? Math.min(Math.round(count * weather.clouds), 40) : 0;

  const clouds = useMemo(
    () =>
      Array.from({ length: cloudCount }, (_, i) => ({
        pos: [
          (seeded(i + 1) - 0.5) * spread,
          cloudY - seeded(i + 7) * 90,
          (seeded(i + 13) - 0.5) * spread * 2.4,
        ],
        scale: (1.6 + seeded(i + 21) * 2.4) * cloudScale,
      })),
    [cloudCount, spread, cloudY, cloudScale],
  );

  const sunPos = useMemo(() => {
    const phi = THREE.MathUtils.degToRad(90 - Math.max(sun, 0.005) * 90);
    const theta = THREE.MathUtils.degToRad(200);
    return new THREE.Vector3().setFromSphericalCoords(1, phi, theta).toArray();
  }, [sun]);

  const fogColor = useMemo(() => {
    if (isNight) return new THREE.Color('#04070d').lerp(new THREE.Color('#1a2230'), weather.grey * 0.6);
    const base = new THREE.Color(sun < 0.08 ? '#c7a48c' : '#a9c3dc');
    return base.lerp(new THREE.Color(envWeather === 'snow' && env ? '#d8dde3' : '#8a939c'), weather.grey);
  }, [isNight, sun, weather.grey, envWeather, env]);

  const cloudColor = isNight ? '#2a3344' : new THREE.Color('#ffffff').lerp(new THREE.Color('#7d858e'), weather.grey).getStyle();
  const greySky = env && envWeather !== 'clear' && !isNight;

  return (
    <>
      {isNight ? (
        <>
          <color attach="background" args={[fogColor]} />
          {weather.grey < 0.5 && <Stars radius={Math.min(skyDistance * 0.4, 2000)} depth={60} count={2500} factor={4} fade speed={0.3} />}
          <directionalLight position={[200, 300, -150]} intensity={0.85} color="#8fa8d8" userData={{ env: true }} />
        </>
      ) : greySky ? (
        <color attach="background" args={[fogColor]} />
      ) : (
        <Sky distance={skyDistance} sunPosition={sunPos} turbidity={6} rayleigh={1.4} mieCoefficient={0.005} mieDirectionalG={0.85} />
      )}
      <fog attach="fog" args={[fogColor, fogNear * weather.fog, fogFar * weather.fog]} />
      <hemisphereLight
        args={[isNight ? '#25324a' : '#d8e8ff', isNight ? '#05070a' : '#5a6a55', (isNight ? 0.35 : 0.9) * weather.light]}
        userData={{ env: true }}
      />
      <directionalLight
        position={[sunPos[0] * 300, Math.max(sunPos[1], 0.2) * 300, sunPos[2] * 300]}
        intensity={isNight ? 0 : 2.2 * factor}
        color={sun < 0.08 ? '#ffc08a' : '#ffffff'}
        userData={{ env: true }}
      />
      {env && <LightDimmer factor={factor} />}
      {env && (envWeather === 'rain' || envWeather === 'snow') && <Precipitation kind={envWeather} box={precipBox} />}
      {cloudCount > 0 && (
        <Clouds material={THREE.MeshLambertMaterial} limit={cloudCount * 20} texture="/textures/cloud.png">
          {clouds.map((c, i) => (
            <Cloud
              key={i}
              position={c.pos}
              scale={c.scale}
              bounds={[30, 6, 30]}
              segments={18}
              volume={20}
              opacity={isNight ? 0.25 : 0.8}
              color={cloudColor}
              fade={200}
              seed={i + 1}
            />
          ))}
        </Clouds>
      )}
    </>
  );
}

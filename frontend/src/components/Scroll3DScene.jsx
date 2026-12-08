import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useTheme } from "../context/ThemeContext";

function makeRadialGlowTexture(innerRgba, midRgba) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function makeStudioEnvTexture(darkMode) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  if (darkMode) {
    grad.addColorStop(0, "#050406");
    grad.addColorStop(0.4, "#241620");
    grad.addColorStop(0.52, "#f8c2d6");
    grad.addColorStop(0.62, "#140d12");
    grad.addColorStop(1, "#000000");
  } else {
    grad.addColorStop(0, "#f9eff3");
    grad.addColorStop(0.44, "#ffffff");
    grad.addColorStop(0.56, "#e8cbd6");
    grad.addColorStop(1, "#6f5b65");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = darkMode ? "rgba(255, 224, 236, 0.8)" : "rgba(255, 255, 255, 0.92)";
  ctx.fillRect(28, 18, 92, 12);
  ctx.fillRect(156, 24, 68, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createProceduralFallbackCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: 0xf4b0c8,
    roughness: 0.18,
    metalness: 0.58,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x0c0a0d,
    roughness: 0.06,
    metalness: 0.25,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.54, 3.8), paint);
  body.position.y = 0.52;
  car.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 2.05), glass);
  cabin.position.set(0, 0.96, 0.1);
  car.add(cabin);
  return car;
}

const SKY_DAY_TOP = new THREE.Color(0x285699);
const SKY_DAY_MID = new THREE.Color(0x5c91c9);
const SKY_DAY_HORIZON = new THREE.Color(0xf7cade);

const SKY_SUNSET_TOP = new THREE.Color(0x130812);
const SKY_SUNSET_MID = new THREE.Color(0x6c213f);
const SKY_SUNSET_HORIZON = new THREE.Color(0xf58fa8);

const SKY_NIGHT_TOP = new THREE.Color(0x000000);
const SKY_NIGHT_MID = new THREE.Color(0x030206);
const SKY_NIGHT_HORIZON = new THREE.Color(0x160a13);

const LIGHT_SKY_DAY_TOP = new THREE.Color(0x6995cb);
const LIGHT_SKY_DAY_HORIZON = new THREE.Color(0xfde8ef);

const SUN_DAY_COL = new THREE.Color(0xfff1d6);
const SUN_SET_COL = new THREE.Color(0xff9a85);

const KEY_DAY_COL = new THREE.Color(0xfff5ea);
const KEY_SET_COL = new THREE.Color(0xffa794);
const KEY_NIGHT_COL = new THREE.Color(0xd2d8ff);

const FOG_DAY = new THREE.Color(0x4a6994);
const FOG_SUNSET = new THREE.Color(0x240f1b);
const FOG_NIGHT = new THREE.Color(0x000000);
const FOG_LIGHT_DAY = new THREE.Color(0xf6e9ee);

const CLOUD_DAY_COL = new THREE.Color(0xfdf2f6);
const CLOUD_SUNSET_COL = new THREE.Color(0xf5a1b6);
const CLOUD_NIGHT_COL = new THREE.Color(0x241c2c);

export default function Scroll3DScene({ scrollProgress = 0, className = "", compact = false }) {
  const containerRef = useRef(null);
  const targetProgressRef = useRef(scrollProgress);
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    targetProgressRef.current = Math.max(0, Math.min(1, scrollProgress));
  }, [scrollProgress]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return undefined;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = "";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.maxWidth = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050407, 0.01);

    let envTex = makeStudioEnvTexture(isDarkRef.current);
    scene.environment = envTex;

    const skyUniforms = {
      uTopColor: { value: new THREE.Color(0x1f365c) },
      uMidColor: { value: new THREE.Color(0x52739e) },
      uHorizonColor: { value: new THREE.Color(0xf6cedc) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.55, -0.7).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1d6) },
      uSunIntensity: { value: 1.0 },
      uMoonDir: { value: new THREE.Vector3(-0.45, 0.2, -0.8).normalize() },
      uMoonOpacity: { value: 0.0 },
      uNightFactor: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(110, 40, 24),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uSunIntensity;
          uniform vec3 uMoonDir;
          uniform float uMoonOpacity;
          uniform float uNightFactor;
          uniform float uTime;
          varying vec3 vWorldDir;

          float hash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          float noise2(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
              mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);

            vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
            sky = mix(sky, uTopColor, smoothstep(0.18, 0.78, h));

            // Atmospheric sunset/day cloud wisps
            if (dir.y > 0.02) {
              vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.45 + vec2(uTime * 0.014, 0.0);
              float c1 = noise2(cloudUv * 1.6);
              float c2 = noise2(cloudUv * 3.4 - vec2(uTime * 0.009, 1.2));
              float cloud = smoothstep(0.52, 0.82, c1 * 0.68 + c2 * 0.32);
              float cloudMask = cloud * smoothstep(0.02, 0.2, dir.y) * (1.0 - uNightFactor * 0.85);
              vec3 cloudCol = mix(uHorizonColor, uSunColor, 0.55);
              sky = mix(sky, cloudCol, cloudMask * 0.42);
            }

            // Sun halo & disc
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float sunHalo = pow(sunDot, 10.0) * 0.45 * uSunIntensity;
            float sunCore = smoothstep(0.9965, 0.9992, sunDot) * 1.4 * uSunIntensity;
            sky += uSunColor * (sunHalo + sunCore);

            // Moon glow & disc during twilight / night
            float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
            float moonGlow = pow(moonDot, 42.0) * 0.35 * uMoonOpacity;
            float moonDisc = smoothstep(0.9982, 0.9994, moonDot) * 1.15 * uMoonOpacity;
            sky += vec3(0.98, 0.86, 0.92) * (moonGlow + moonDisc);

            // Twinkling procedural starfield at night
            if (uNightFactor > 0.05 && dir.y > 0.05) {
              vec2 starUv = floor(dir.xz / (dir.y + 0.35) * 110.0);
              float starSeed = hash21(starUv);
              if (starSeed > 0.991) {
                float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + starSeed * 60.0);
                sky += vec3(0.99, 0.88, 0.93) * twinkle * uNightFactor * smoothstep(0.05, 0.24, dir.y);
              }
            }

            gl_FragColor = vec4(sky, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      })
    );
    scene.add(skyDome);

    // Physical pinpoint star points dome for depth on night arrival
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.84);
      const r = 92;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfde2ec,
      size: 0.42,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // Sculpted stylized low-poly 3D cloud bands inspired by architectural dusk illustration
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xfdf2f6,
      transparent: true,
      opacity: 0.75,
      fog: false,
    });
    const cloudGroup = new THREE.Group();
    const cloudDefs = [
      { x: -18, y: 11.2, z: -18, s: 1.4, spd: 0.18 },
      { x: -6, y: 13.0, z: -22, s: 1.65, spd: 0.12 },
      { x: 9, y: 10.6, z: -19, s: 1.35, spd: 0.2 },
      { x: 22, y: 12.4, z: -24, s: 1.7, spd: 0.15 },
      { x: -25, y: 9.8, z: -15, s: 1.2, spd: 0.22 },
      { x: 3, y: 11.6, z: -16, s: 1.15, spd: 0.17 },
    ];
    const cloudPuffs = [];
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);
    cloudDefs.forEach((c) => {
      const cluster = new THREE.Group();
      [
        [0, 0.15, 0, 1.55, 0.42, 0.75],
        [-1.05, -0.05, 0.1, 1.1, 0.34, 0.65],
        [1.1, -0.04, -0.08, 1.15, 0.35, 0.65],
      ].forEach(([px, py, pz, sx, sy, sz]) => {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        m.position.set(px, py, pz);
        m.scale.set(sx, sy, sz);
        cluster.add(m);
      });
      cluster.position.set(c.x, c.y, c.z);
      cluster.scale.setScalar(c.s);
      cloudGroup.add(cluster);
      cloudPuffs.push({ cluster, baseX: c.x, speed: c.spd });
    });
    scene.add(cloudGroup);

    const camera = new THREE.PerspectiveCamera(compact ? 45 : 40, width / height, 0.1, 240);
    camera.position.set(-14.5, compact ? 3.6 : 2.35, compact ? 15.0 : 14.2);

    const hemiLight = new THREE.HemisphereLight(0xfde2ec, 0x09070a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.2);
    keyLight.position.set(18, 28, 20);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.045;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 85;
    keyLight.shadow.camera.left = -32;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf4a8c5, 1.35);
    rimLight.position.set(-20, 12, -16);
    scene.add(rimLight);

    const routePoints = [
      new THREE.Vector3(-19.0, 0.08, 4.6),
      new THREE.Vector3(-12.0, 0.56, 1.2),
      new THREE.Vector3(-4.5, 1.52, -2.5),
      new THREE.Vector3(2.8, 1.58, -0.3),
      new THREE.Vector3(10.2, 0.76, 2.6),
      new THREE.Vector3(19.0, 0.16, -1.5),
    ];
    const routeCurve = new THREE.CatmullRomCurve3(routePoints);

    const segments = 200;
    const roadHalfWidth = 1.28;
    const deckHalfWidth = 1.5;
    const roadPos = [];
    const roadIdx = [];
    const deckPos = [];
    const deckIdx = [];
    const leftRailPts = [];
    const rightRailPts = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();

      const lRoad = pt.clone().addScaledVector(side, roadHalfWidth);
      const rRoad = pt.clone().addScaledVector(side, -roadHalfWidth);
      roadPos.push(lRoad.x, lRoad.y, lRoad.z, rRoad.x, rRoad.y, rRoad.z);

      const lDeck = pt.clone().addScaledVector(side, deckHalfWidth);
      const rDeck = pt.clone().addScaledVector(side, -deckHalfWidth);
      deckPos.push(lDeck.x, lDeck.y - 0.07, lDeck.z, rDeck.x, rDeck.y - 0.07, rDeck.z);

      if (i % 4 === 0) {
        leftRailPts.push(
          pt
            .clone()
            .addScaledVector(side, 1.38)
            .add(new THREE.Vector3(0, 0.24, 0))
        );
        rightRailPts.push(
          pt
            .clone()
            .addScaledVector(side, -1.38)
            .add(new THREE.Vector3(0, 0.24, 0))
        );
      }

      if (i < segments) {
        const b = i * 2;
        roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        deckIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x111115,
      roughness: 0.78,
      metalness: 0.12,
      envMapIntensity: 0.25,
      side: THREE.DoubleSide,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const deckGeo = new THREE.BufferGeometry();
    deckGeo.setAttribute("position", new THREE.Float32BufferAttribute(deckPos, 3));
    deckGeo.setIndex(deckIdx);
    deckGeo.computeVertexNormals();
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x1b141a,
      roughness: 0.55,
      metalness: 0.28,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide,
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    scene.add(deckMesh);

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: 0x9c8e96,
      roughness: 0.35,
      metalness: 0.8,
      envMapIntensity: 0.6,
    });
    [leftRailPts, rightRailPts].forEach((pts) => {
      const railCurve = new THREE.CatmullRomCurve3(pts);
      const railMesh = new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 120, 0.032, 6, false),
        railSteelMat
      );
      railMesh.castShadow = true;
      scene.add(railMesh);
    });

    const postGeo = new THREE.BoxGeometry(0.05, 0.3, 0.05);
    for (let i = 2; i < 60; i += 1) {
      const t = i / 60;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();
      [-1.38, 1.38].forEach((offsetSign) => {
        const p = pt.clone().addScaledVector(side, offsetSign);
        const post = new THREE.Mesh(postGeo, railSteelMat);
        post.position.set(p.x, p.y + 0.12, p.z);
        post.rotation.y = Math.atan2(tan.x, tan.z);
        scene.add(post);
      });
    }

    const pierMat = new THREE.MeshStandardMaterial({
      color: 0x19151a,
      roughness: 0.82,
      metalness: 0.1,
      envMapIntensity: 0.2,
    });
    [0.24, 0.36, 0.48, 0.6, 0.72].forEach((t) => {
      const pt = routeCurve.getPointAt(t);
      const pierH = Math.max(0.65, pt.y + 0.75);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, pierH, 2.05), pierMat);
      const tan = routeCurve.getTangentAt(t);
      pier.position.set(pt.x, pt.y - pierH / 2 - 0.28, pt.z);
      pier.rotation.y = Math.atan2(tan.x, tan.z);
      pier.castShadow = true;
      pier.receiveShadow = true;
      scene.add(pier);
    });

    // Clean architectural pink trim rails along viaduct deck (unobstructed horizon view)
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xf4b0c8,
      roughness: 0.28,
      metalness: 0.72,
      emissive: 0x4b1830,
      emissiveIntensity: 0.42,
      envMapIntensity: 0.75,
    });
    [-1.44, 1.44].forEach((sideOffset) => {
      const curbPts = [];
      for (let k = 0; k <= 36; k += 1) {
        const t = k / 36;
        const pt = routeCurve.getPointAt(t);
        const tan = routeCurve.getTangentAt(t).normalize();
        const side = new THREE.Vector3().crossVectors(up, tan).normalize();
        const basePt = pt.clone().addScaledVector(side, sideOffset);
        curbPts.push(new THREE.Vector3(basePt.x, basePt.y + 0.34, basePt.z));
      }
      const curbCurve = new THREE.CatmullRomCurve3(curbPts);
      const curbMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curbCurve, 96, 0.036, 6, false),
        archMat
      );
      scene.add(curbMesh);
    });

    const dashGeo = new THREE.BoxGeometry(0.08, 0.025, 0.52);
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      emissive: 0xf472b6,
      emissiveIntensity: 0.78,
      roughness: 0.32,
    });
    for (let i = 1; i < 52; i += 1) {
      const t = i / 52;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t);
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.position.set(pt.x, pt.y + 0.015, pt.z);
      dash.rotation.y = Math.atan2(tan.x, tan.z);
      scene.add(dash);
    }

    const fallbackGroundMat = new THREE.MeshStandardMaterial({
      color: 0x060508,
      roughness: 0.96,
      envMapIntensity: 0.1,
    });
    const fallbackGround = new THREE.Mesh(new THREE.PlaneGeometry(130, 95), fallbackGroundMat);
    fallbackGround.rotation.x = -Math.PI / 2;
    fallbackGround.position.y = -0.45;
    fallbackGround.receiveShadow = true;
    scene.add(fallbackGround);

    const particleCount = 85;
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      pPos[i * 3] = (Math.random() - 0.5) * 56;
      pPos[i * 3 + 1] = 1.0 + Math.random() * 7.2;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xf9c5d8,
      size: 0.085,
      transparent: true,
      opacity: 0.36,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const carRig = new THREE.Group();
    const carBodyPivot = new THREE.Group();
    carRig.add(carBodyPivot);

    const fallbackCar = createProceduralFallbackCar();
    carBodyPivot.add(fallbackCar);

    const contactShadowTex = makeRadialGlowTexture("rgba(0,0,0,0.72)", "rgba(0,0,0,0.22)");
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 2.6),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.025, 0);
    carRig.add(contactShadow);

    const headTex = makeRadialGlowTexture("rgba(255,244,248,0.52)", "rgba(248,187,208,0.18)");
    const headDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 4.2),
      new THREE.MeshBasicMaterial({
        map: headTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    headDecal.rotation.x = -Math.PI / 2;
    headDecal.position.set(0, 0.036, 3.1);
    carRig.add(headDecal);

    const tailTex = makeRadialGlowTexture("rgba(244,63,94,0.48)", "rgba(225,29,72,0.15)");
    const tailDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.4),
      new THREE.MeshBasicMaterial({
        map: tailTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    tailDecal.rotation.x = -Math.PI / 2;
    tailDecal.position.set(0, 0.036, -1.65);
    carRig.add(tailDecal);

    const headSpotLight = new THREE.PointLight(0xffeef4, 2.2, 9.0);
    headSpotLight.position.set(0, 0.65, 2.1);
    carRig.add(headSpotLight);

    scene.add(carRig);

    const lampGlowTex = makeRadialGlowTexture("rgba(253,213,228,0.85)", "rgba(245,182,206,0.18)");
    const lampHaloSprites = [];
    const lampPointLights = [];

    const wheelNodes = [];
    const trafficRigs = [];
    let townBeacon = null;
    let campusBeacon = null;
    let campusGlassMat = null;
    let valleyTerrain = null;

    const tuneMatteEnv = (obj, intensity = 0.14) => {
      obj.traverse((c) => {
        if (c.isMesh && c.material) {
          c.material.envMapIntensity = intensity;
        }
      });
    };

    const loader = new GLTFLoader();
    let disposed = false;
    loader.load(
      "/models/covoit_route.glb?v=3",
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const bodyNode = root.getObjectByName("HeroCarBody");
        const townNode = root.getObjectByName("TownBeacon");
        const campusNode = root.getObjectByName("CampusBeacon");
        const terrainNode = root.getObjectByName("ValleyTerrain");
        const lampNode = root.getObjectByName("StreetLamp");
        const gantryNode = root.getObjectByName("OverheadGantry");
        const pineNode = root.getObjectByName("CypressTree");
        const broadleafNode = root.getObjectByName("BroadleafTree");
        const blossomNode = root.getObjectByName("BlossomTree");
        const palmNode = root.getObjectByName("PalmTree");
        const trafficNode = root.getObjectByName("TrafficCar");

        const carScale = 0.54;
        if (bodyNode) {
          carBodyPivot.remove(fallbackCar);
          bodyNode.position.set(0, 0, 0);
          bodyNode.rotation.set(0, Math.PI, 0);
          bodyNode.scale.setScalar(carScale);
          bodyNode.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material) c.material.envMapIntensity = 1.35;
            }
          });
          carBodyPivot.add(bodyNode);

          ["WheelFL", "WheelFR", "WheelRL", "WheelRR"].forEach((wName) => {
            const w = root.getObjectByName(wName);
            if (w) {
              const bx = w.position.x * carScale;
              const by = w.position.y * carScale;
              const bz = w.position.z * carScale;
              const hub = new THREE.Group();
              hub.position.set(-bx, by, bz);
              w.position.set(0, 0, 0);
              w.rotation.set(0, Math.PI, 0);
              w.scale.setScalar(carScale);
              w.traverse((c) => {
                if (c.isMesh) {
                  c.castShadow = true;
                  c.receiveShadow = true;
                  if (c.material) c.material.envMapIntensity = 0.9;
                }
              });
              hub.add(w);
              carRig.add(hub);
              wheelNodes.push(hub);
            }
          });
        }

        if (townNode) {
          townBeacon = townNode;
          townBeacon.position.set(routePoints[0].x - 4.4, -0.08, routePoints[0].z - 3.6);
          townBeacon.scale.setScalar(0.64);
          tuneMatteEnv(townBeacon, 0.22);
          townBeacon.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          scene.add(townBeacon);
        }

        if (campusNode) {
          campusBeacon = campusNode;
          const endPt = routePoints[routePoints.length - 1];
          campusBeacon.position.set(endPt.x + 1.4, -0.02, endPt.z - 2.4);
          campusBeacon.rotation.y = -0.35;
          campusBeacon.scale.setScalar(1.06);
          tuneMatteEnv(campusBeacon, 0.28);
          campusBeacon.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material?.name === "CampusGlass") {
                c.material.emissive = new THREE.Color(0xd9a173);
                c.material.emissiveIntensity = 0.25;
                campusGlassMat = c.material;
              } else if (c.material?.name === "CampusWater") {
                c.material.roughness = 0.14;
                c.material.metalness = 0.45;
                c.material.envMapIntensity = 0.9;
              } else if (c.material?.name === "CampusLED") {
                c.material.emissive = new THREE.Color(0xf5b6ce);
                c.material.emissiveIntensity = 1.1;
              }
            }
          });
          scene.add(campusBeacon);
        }

        if (lampNode) {
          [0.12, 0.24, 0.42, 0.62, 0.78, 0.9].forEach((t, idx) => {
            const pt = routeCurve.getPointAt(t);
            const tan = routeCurve.getTangentAt(t).normalize();
            const side = new THREE.Vector3().crossVectors(up, tan).normalize();
            const lampClone = lampNode.clone();
            const offset = pt.clone().addScaledVector(side, -1.62);
            lampClone.position.set(offset.x, pt.y - 0.04, offset.z);
            lampClone.scale.setScalar(0.76);
            lampClone.rotation.y = Math.atan2(tan.x, tan.z) - Math.PI / 2;
            tuneMatteEnv(lampClone, 0.35);
            lampClone.traverse((c) => {
              if (c.isMesh) c.castShadow = true;
            });
            scene.add(lampClone);

            const haloMat = new THREE.SpriteMaterial({
              map: lampGlowTex,
              color: 0xfad4e3,
              transparent: true,
              opacity: 0.25,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            });
            const halo = new THREE.Sprite(haloMat);
            halo.position.set(offset.x, pt.y + 2.45, offset.z);
            halo.scale.set(2.2, 2.2, 1);
            scene.add(halo);
            lampHaloSprites.push(halo);

            if (idx % 2 === 0) {
              const pLight = new THREE.PointLight(0xf8bfd4, 0.6, 8.5);
              pLight.position.set(offset.x, pt.y + 2.3, offset.z);
              scene.add(pLight);
              lampPointLights.push(pLight);
            }
          });
        }

        if (gantryNode) {
          [0.2, 0.74].forEach((t) => {
            const pt = routeCurve.getPointAt(t);
            const tan = routeCurve.getTangentAt(t).normalize();
            const gClone = gantryNode.clone();
            gClone.position.set(pt.x, pt.y - 0.05, pt.z);
            gClone.scale.set(1.12, 0.95, 1.0);
            gClone.rotation.y = Math.atan2(tan.x, tan.z);
            tuneMatteEnv(gClone, 0.35);
            gClone.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                if (c.material?.name === "GantryBoard") {
                  c.material.color.setHex(0x100d13);
                } else if (c.material?.name === "GantryLED") {
                  c.material.color.setHex(0xf9c5d8);
                  if (c.material.emissive) c.material.emissive.setHex(0xf5b6ce);
                }
              }
            });
            scene.add(gClone);
          });
        }

        // Rich multi-species Blender forest along the corridor (Broadleaf, Cypress, Blossom, Palm)
        const speciesTemplates = [broadleafNode, pineNode, blossomNode, palmNode].filter(Boolean);
        if (speciesTemplates.length > 0) {
          const treePlacements = [
            [-18.8, 2.4, 1.18, 3, 0.4],
            [-16.2, -3.2, 1.05, 1, 1.2],
            [-14.2, -4.6, 1.12, 2, 2.1],
            [-11.2, -4.8, 1.22, 0, 0.9],
            [-9.5, -5.6, 0.98, 1, 1.7],
            [-8.4, -6.5, 1.28, 2, 2.6],
            [-5.8, -4.9, 1.1, 0, 0.5],
            [-5.2, -7.8, 1.38, 1, 1.3],
            [-3.4, -5.8, 1.18, 2, 2.0],
            [-1.2, -5.6, 1.22, 3, 2.3],
            [0.4, -5.4, 1.12, 1, 2.9],
            [4.8, -7.2, 1.35, 2, 2.4],
            [6.4, -4.8, 1.15, 1, 0.2],
            [7.5, -5.6, 1.24, 3, 0.8],
            [9.8, -5.6, 1.08, 2, 2.7],
            [11.6, -4.2, 1.16, 1, 0.8],
            [14.2, -6.8, 1.34, 0, 2.3],
            [16.0, -4.8, 1.12, 1, 1.0],
            [17.2, -5.8, 1.22, 3, 0.6],
            [24.4, -5.2, 1.3, 3, 0.2],
            [23.2, -0.4, 1.22, 3, 1.1],
            [17.4, -5.4, 1.2, 2, 2.8],
            [-17.2, -5.8, 1.25, 1, 0.7],
            [-12.2, -7.8, 1.32, 2, 1.4],
            [13.4, -9.0, 1.38, 1, 1.8],
          ];
          treePlacements.forEach(([tx, tz, sc, speciesIdx, rotY]) => {
            const tmpl = speciesTemplates[speciesIdx % speciesTemplates.length];
            const tClone = tmpl.clone();
            tClone.position.set(tx, -0.18, tz);
            tClone.rotation.y = rotY;
            tClone.scale.setScalar(sc);
            tuneMatteEnv(tClone, 0.12);
            tClone.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
              }
            });
            scene.add(tClone);
          });
        }

        if (trafficNode) {
          [0.25, 0.56, 0.85].forEach((startT, idx) => {
            const rig = new THREE.Group();
            const clone = trafficNode.clone();
            clone.position.set(0, 0, 0);
            clone.rotation.set(0, Math.PI, 0);
            clone.scale.setScalar(0.5);
            tuneMatteEnv(clone, 0.95);
            clone.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
              }
            });
            rig.add(clone);
            scene.add(rig);
            trafficRigs.push({ rig, offsetT: startT, speed: 0.02 + idx * 0.004 });
          });
        }

        if (terrainNode) {
          valleyTerrain = terrainNode;
          valleyTerrain.position.set(0, -0.32, 0);
          valleyTerrain.scale.set(1.25, 0.56, 1.35);
          tuneMatteEnv(valleyTerrain, 0.08);
          valleyTerrain.traverse((c) => {
            if (c.isMesh) c.receiveShadow = true;
          });
          scene.remove(fallbackGround);
          scene.add(valleyTerrain);
          applyThemePalette(isDarkRef.current);
        }
      },
      undefined,
      () => {}
    );

    const applyThemePalette = (darkMode) => {
      if (envTex) envTex.dispose();
      envTex = makeStudioEnvTexture(darkMode);
      scene.environment = envTex;

      if (darkMode) {
        fallbackGroundMat.color.setHex(0x060508);
        roadMat.color.setHex(0x111115);
        deckMat.color.setHex(0x1a1319);
        pierMat.color.setHex(0x19151a);
        particleMat.color.setHex(0xf9c5d8);
        if (valleyTerrain) {
          valleyTerrain.traverse((c) => {
            if (c.isMesh && c.material) c.material.color.setHex(0x08070a);
          });
        }
      } else {
        fallbackGroundMat.color.setHex(0xe8dde2);
        roadMat.color.setHex(0x282328);
        deckMat.color.setHex(0x3a2531);
        pierMat.color.setHex(0x8e7c85);
        particleMat.color.setHex(0xc24e7c);
        if (valleyTerrain) {
          valleyTerrain.traverse((c) => {
            if (c.isMesh && c.material) c.material.color.setHex(0xdfd1d7);
          });
        }
      }
    };
    applyThemePalette(isDarkRef.current);

    let pointerX = 0;
    let pointerY = 0;
    let dragYaw = 0;
    let dragging = false;
    let lastClientX = 0;

    const onPointerDown = (e) => {
      if (prefersReducedMotion) return;
      dragging = true;
      lastClientX = e.clientX;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onPointerMove = (e) => {
      if (prefersReducedMotion) return;
      if (dragging) {
        dragYaw += (e.clientX - lastClientX) * 0.008;
        dragYaw = Math.max(-1.05, Math.min(1.05, dragYaw));
        lastClientX = e.clientX;
      }
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointermove", onPointerMove);

    let smoothProgress = prefersReducedMotion ? 0.35 : targetProgressRef.current;
    let prevProgress = smoothProgress;
    let wheelAngle = 0;
    let lastDark = isDarkRef.current;
    const clock = new THREE.Clock();
    let rafId = 0;

    const updateSkyAndLighting = (t, elapsed, darkMode) => {
      skyUniforms.uTime.value = elapsed;

      // Scroll drives continuous time-of-day:
      // 0.00 - 0.36: Crisp Morning -> Warm Afternoon
      // 0.36 - 0.68: Golden Rose Sunset
      // 0.68 - 1.00: Pitch-Black Starry Night
      const sunsetMix = THREE.MathUtils.smoothstep(t, 0.22, 0.52);
      const nightMix = THREE.MathUtils.smoothstep(t, 0.56, 0.86);

      if (darkMode) {
        skyUniforms.uTopColor.value
          .copy(SKY_DAY_TOP)
          .lerp(SKY_SUNSET_TOP, sunsetMix)
          .lerp(SKY_NIGHT_TOP, nightMix);
        skyUniforms.uMidColor.value
          .copy(SKY_DAY_MID)
          .lerp(SKY_SUNSET_MID, sunsetMix)
          .lerp(SKY_NIGHT_MID, nightMix);
        skyUniforms.uHorizonColor.value
          .copy(SKY_DAY_HORIZON)
          .lerp(SKY_SUNSET_HORIZON, sunsetMix)
          .lerp(SKY_NIGHT_HORIZON, nightMix);
        scene.fog.color.copy(FOG_DAY).lerp(FOG_SUNSET, sunsetMix).lerp(FOG_NIGHT, nightMix);
      } else {
        skyUniforms.uTopColor.value
          .copy(LIGHT_SKY_DAY_TOP)
          .lerp(SKY_SUNSET_TOP, sunsetMix * 0.85)
          .lerp(SKY_NIGHT_TOP, nightMix);
        skyUniforms.uMidColor.value
          .copy(SKY_DAY_MID)
          .lerp(SKY_SUNSET_MID, sunsetMix * 0.9)
          .lerp(SKY_NIGHT_MID, nightMix);
        skyUniforms.uHorizonColor.value
          .copy(LIGHT_SKY_DAY_HORIZON)
          .lerp(SKY_SUNSET_HORIZON, sunsetMix)
          .lerp(SKY_NIGHT_HORIZON, nightMix);
        scene.fog.color.copy(FOG_LIGHT_DAY).lerp(FOG_SUNSET, sunsetMix).lerp(FOG_NIGHT, nightMix);
      }

      // Sun arcs across daytime sky cleanly into the sunset horizon
      const sunElev = THREE.MathUtils.lerp(0.24, -0.14, THREE.MathUtils.smoothstep(t, 0.04, 0.78));
      const sunAzim = THREE.MathUtils.lerp(0.52, -0.45, t);
      skyUniforms.uSunDir.value.set(sunAzim, sunElev, -0.84).normalize();
      skyUniforms.uSunColor.value.copy(SUN_DAY_COL).lerp(SUN_SET_COL, sunsetMix);
      skyUniforms.uSunIntensity.value = (1.0 - nightMix) * (1.0 + sunsetMix * 0.45);

      // Moon & stars rise cleanly as night settles
      const moonElev = THREE.MathUtils.lerp(-0.18, 0.44, nightMix);
      skyUniforms.uMoonDir.value.set(-0.42, moonElev, -0.82).normalize();
      skyUniforms.uMoonOpacity.value = nightMix;
      skyUniforms.uNightFactor.value = nightMix;
      starMat.opacity = nightMix * 0.88;

      // Key light tracks celestial body
      keyLight.position.set(
        skyUniforms.uSunDir.value.x * 32,
        Math.max(8, skyUniforms.uSunDir.value.y * 36 + 10),
        18
      );
      keyLight.color.copy(KEY_DAY_COL).lerp(KEY_SET_COL, sunsetMix).lerp(KEY_NIGHT_COL, nightMix);
      keyLight.intensity = darkMode
        ? THREE.MathUtils.lerp(2.2, 1.35, nightMix)
        : THREE.MathUtils.lerp(2.5, 1.45, nightMix);
      hemiLight.intensity = THREE.MathUtils.lerp(darkMode ? 0.95 : 1.2, 0.48, nightMix);
      rimLight.intensity = THREE.MathUtils.lerp(1.05, 1.65, nightMix);

      // Car beams, pavilion windows & streetlamps wake up cleanly from Sunset -> Night
      const glowLevel = Math.max(sunsetMix * 0.55, nightMix);
      if (campusGlassMat) {
        campusGlassMat.emissiveIntensity = THREE.MathUtils.lerp(0.16, 1.05, glowLevel);
      }
      cloudMat.color
        .copy(CLOUD_DAY_COL)
        .lerp(CLOUD_SUNSET_COL, sunsetMix)
        .lerp(CLOUD_NIGHT_COL, nightMix);
      cloudMat.opacity = THREE.MathUtils.lerp(0.75, 0.32, nightMix);
      headDecal.material.opacity = THREE.MathUtils.lerp(0.18, 0.86, glowLevel);
      tailDecal.material.opacity = THREE.MathUtils.lerp(0.2, 0.72, glowLevel);
      headSpotLight.intensity = THREE.MathUtils.lerp(0.5, 3.2, glowLevel);
      lampHaloSprites.forEach((sp) => {
        sp.material.opacity = THREE.MathUtils.lerp(0.12, 0.82, glowLevel);
      });
      lampPointLights.forEach((pl) => {
        pl.intensity = THREE.MathUtils.lerp(0.15, 1.35, glowLevel);
      });
    };

    const updateFrame = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();

      if (lastDark !== isDarkRef.current) {
        lastDark = isDarkRef.current;
        applyThemePalette(lastDark);
      }

      if (prefersReducedMotion) {
        smoothProgress = 0.35;
      } else {
        const desired = targetProgressRef.current;
        smoothProgress += (desired - smoothProgress) * 0.11;
      }

      const deltaP = smoothProgress - prevProgress;
      prevProgress = smoothProgress;
      wheelAngle += deltaP * 115 + (prefersReducedMotion ? 0 : 0.015);
      wheelNodes.forEach((w) => {
        w.rotation.x = wheelAngle;
      });

      const clampedT = Math.max(0.03, Math.min(0.97, smoothProgress));
      updateSkyAndLighting(clampedT, elapsed, isDarkRef.current);

      const basePt = routeCurve.getPointAt(clampedT);
      const lookAheadT = Math.min(0.996, clampedT + 0.02);
      const baseLookPt = routeCurve.getPointAt(lookAheadT);
      const tangent = routeCurve.getTangentAt(clampedT).normalize();
      const nextTangent = routeCurve.getTangentAt(lookAheadT).normalize();
      const sideVec = new THREE.Vector3().crossVectors(up, tangent).normalize();
      const turnRate = tangent.x * nextTangent.z - tangent.z * nextTangent.x;

      const carPos = basePt.clone().addScaledVector(sideVec, 0.55);
      const lookTarget = baseLookPt.clone().addScaledVector(sideVec, 0.55);

      carRig.position.set(carPos.x, carPos.y, carPos.z);
      carRig.lookAt(lookTarget.x, lookTarget.y, lookTarget.z);
      carBodyPivot.rotation.z = THREE.MathUtils.lerp(
        carBodyPivot.rotation.z,
        Math.max(-0.07, Math.min(0.07, turnRate * 4.5)),
        0.12
      );
      carBodyPivot.position.y = prefersReducedMotion ? 0 : Math.sin(elapsed * 4.2) * 0.008;

      trafficRigs.forEach((item) => {
        const tCur =
          (1 + ((item.offsetT - (prefersReducedMotion ? 0 : elapsed * item.speed)) % 1)) % 1;
        const safeT = Math.max(0.04, Math.min(0.96, tCur));
        const tBack = Math.max(0.01, safeT - 0.02);
        const ptA = routeCurve.getPointAt(safeT);
        const ptB = routeCurve.getPointAt(tBack);
        const tanA = routeCurve.getTangentAt(safeT).normalize();
        const sideA = new THREE.Vector3().crossVectors(up, tanA).normalize();
        const lanePt = ptA.clone().addScaledVector(sideA, -0.58);
        const laneTarget = ptB.clone().addScaledVector(sideA, -0.58);
        item.rig.position.set(lanePt.x, lanePt.y, lanePt.z);
        item.rig.lookAt(laneTarget.x, laneTarget.y, laneTarget.z);
      });

      const desiredCamPos = new THREE.Vector3();
      const desiredLookAt = new THREE.Vector3();

      const endCampusPt = routePoints[routePoints.length - 1];
      const kf1 = new THREE.Vector3(-13.8, compact ? 3.5 : 2.35, compact ? 14.8 : 14.2);
      const kf2 = carPos
        .clone()
        .addScaledVector(tangent, -5.4)
        .addScaledVector(sideVec, 2.8)
        .add(new THREE.Vector3(0, compact ? 2.6 : 1.95, 0));
      const kf3 = carPos
        .clone()
        .addScaledVector(sideVec, 6.2)
        .addScaledVector(tangent, 1.4)
        .add(new THREE.Vector3(0, compact ? 2.4 : 1.85, 0));
      const kf4 = new THREE.Vector3(
        endCampusPt.x - 8.2,
        compact ? 3.4 : 2.5,
        endCampusPt.z + (compact ? 11.2 : 9.4)
      );

      if (clampedT < 0.28) {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.05, 0.28);
        desiredCamPos.lerpVectors(kf1, kf2, b);
      } else if (clampedT < 0.62) {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.3, 0.62);
        desiredCamPos.lerpVectors(kf2, kf3, b);
      } else {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.64, 0.92);
        desiredCamPos.lerpVectors(kf3, kf4, b);
      }

      if (Math.abs(dragYaw) > 0.001) {
        const rel = desiredCamPos.clone().sub(carPos);
        rel.applyAxisAngle(up, dragYaw);
        desiredCamPos.copy(carPos.clone().add(rel));
      }
      desiredCamPos.x += pointerX * 0.72;
      desiredCamPos.y -= pointerY * 0.36;

      const heroLiftWeight = 1 - THREE.MathUtils.smoothstep(clampedT, 0.05, 0.32);
      const heroSkyLift = compact ? 0.65 : THREE.MathUtils.lerp(0.85, 1.38, heroLiftWeight);
      desiredLookAt.copy(carPos).lerp(lookTarget, 0.35);
      if (!compact) {
        desiredLookAt.x -= 0.85 * heroLiftWeight;
      }
      desiredLookAt.y += heroSkyLift;

      camera.position.lerp(desiredCamPos, 0.11);
      camera.lookAt(desiredLookAt);

      if (!prefersReducedMotion) {
        particles.rotation.y = elapsed * 0.015;
        starPoints.rotation.y = elapsed * 0.004;
        cloudPuffs.forEach((cp) => {
          cp.cluster.position.x = ((cp.baseX + elapsed * cp.speed + 35) % 70) - 35;
        });
      }

      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(updateFrame);
      }
    };

    updateFrame();

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointermove", onPointerMove);
      if (envTex) envTex.dispose();
      contactShadowTex.dispose();
      headTex.dispose();
      tailTex.dispose();
      lampGlowTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      puffGeo.dispose();
      cloudMat.dispose();
      renderer.dispose();
    };
  }, [compact]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {webglReady ? (
        <div
          ref={containerRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D carpooling valley diorama"
        />
      ) : (
        <div className="bg-architectural-grid flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <p className="font-heading text-base font-bold text-charcoal">
            Inter-Municipality 3D Route Preview
          </p>
        </div>
      )}
    </div>
  );
}

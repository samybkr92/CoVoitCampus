import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { dayCycle } from "../lib/dayCycle";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

function makeRadialGlowTexture(innerRgba, outerRgba) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.38, outerRgba);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStudioEnvTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#1c1322");
  grad.addColorStop(0.45, "#0d0911");
  grad.addColorStop(0.55, "#421e33");
  grad.addColorStop(1, "#000000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "rgba(248, 187, 208, 0.55)";
  ctx.fillRect(72, 28, 175, 24);
  ctx.fillStyle = "rgba(255, 214, 232, 0.42)";
  ctx.fillRect(300, 36, 130, 18);
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFallbackFastback() {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: 0xf5b6ce,
    roughness: 0.2,
    metalness: 0.6,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x0b0c10,
    roughness: 0.08,
    metalness: 0.35,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 4.1), paint);
  body.position.y = 0.5;
  car.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.46, 2.2), glass);
  cabin.position.set(0, 0.94, 0.08);
  car.add(cabin);
  return car;
}

const SKY_DAY_TOP = new THREE.Color(0x4a7bc0);
const SKY_DAY_MID = new THREE.Color(0x9cb8e0);
const SKY_DAY_HORIZON = new THREE.Color(0xfbe0e8);

const SKY_SUNSET_TOP = new THREE.Color(0x2c1740);
const SKY_SUNSET_MID = new THREE.Color(0x691e3c);
const SKY_SUNSET_HORIZON = new THREE.Color(0xf59eb8);

const SKY_NIGHT_TOP = new THREE.Color(0x000000);
const SKY_NIGHT_MID = new THREE.Color(0x020104);
const SKY_NIGHT_HORIZON = new THREE.Color(0x10050c);

const SUN_DAY_COL = new THREE.Color(0xfff1d6);
const SUN_SET_COL = new THREE.Color(0xff9a85);

const KEY_DAY_COL = new THREE.Color(0xfff5ea);
const KEY_SET_COL = new THREE.Color(0xffa794);
const KEY_NIGHT_COL = new THREE.Color(0xd2d8ff);

const FOG_DAY = new THREE.Color(0xb9cfe6);
const FOG_SUNSET = new THREE.Color(0x6a2c48);
const FOG_NIGHT = new THREE.Color(0x000000);

const CLOUD_DAY_COL = new THREE.Color(0xfdf2f6);
const CLOUD_SUNSET_COL = new THREE.Color(0xf5a1b6);
const CLOUD_NIGHT_COL = new THREE.Color(0x1b1521);

export default function Scroll3DScene({ scrollProgress = 0, className = "", compact = false }) {
  const containerRef = useRef(null);
  const targetProgressRef = useRef(scrollProgress);
  const [webglReady, setWebglReady] = useState(true);
  const [loadPct, setLoadPct] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    targetProgressRef.current = Math.max(0, Math.min(1, scrollProgress));
  }, [scrollProgress]);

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
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.maxWidth = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050407, 0.0085);

    const envTex = makeStudioEnvTexture();
    scene.environment = envTex;

    const skyUniforms = {
      uTopColor: { value: new THREE.Color(0x285ba3) },
      uMidColor: { value: new THREE.Color(0x649bd4) },
      uHorizonColor: { value: new THREE.Color(0xf9d6e4) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.35, -0.82).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1d6) },
      uSunIntensity: { value: 1.0 },
      uMoonDir: { value: new THREE.Vector3(-0.45, 0.25, -0.82).normalize() },
      uMoonOpacity: { value: 0.0 },
      uNightFactor: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(150, 44, 28),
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

            vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.25, h));
            sky = mix(sky, uTopColor, smoothstep(0.16, 0.72, h));

            // Atmospheric wind wisps
            if (dir.y > 0.02) {
              vec2 cloudUv = dir.xz / (dir.y + 0.24) * 1.45 + vec2(uTime * 0.012, 0.0);
              float c1 = noise2(cloudUv * 1.5);
              float c2 = noise2(cloudUv * 3.1 - vec2(uTime * 0.008, 1.1));
              float cloud = smoothstep(0.54, 0.84, c1 * 0.68 + c2 * 0.32);
              float cloudMask = cloud * smoothstep(0.02, 0.18, dir.y) * (1.0 - uNightFactor * 0.9);
              vec3 cloudCol = mix(uHorizonColor, uSunColor, 0.55);
              sky = mix(sky, cloudCol, cloudMask * 0.36);
            }

            // Sun disc & glow
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float sunHalo = pow(sunDot, 12.0) * 0.44 * uSunIntensity;
            float sunCore = smoothstep(0.9968, 0.9993, sunDot) * 1.35 * uSunIntensity;
            sky += uSunColor * (sunHalo + sunCore);

            // Crisp geometric Crescent Moon + subtle atmospheric halo during night/twilight
            float moonDot = dot(dir, normalize(uMoonDir));
            float moonFront = step(0.0, moonDot);
            vec3 mCenter = normalize(uMoonDir);
            vec3 mWorldUp = abs(mCenter.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
            vec3 mRight = normalize(cross(mWorldUp, mCenter));
            vec3 mUp = cross(mCenter, mRight);
            float mdx = dot(dir, mRight);
            float mdy = dot(dir, mUp);
            float outerDisc = (1.0 - smoothstep(0.0355, 0.0385, length(vec2(mdx, mdy)))) * moonFront;
            float innerMask = 1.0 - smoothstep(0.0315, 0.0345, length(vec2(mdx - 0.0155, mdy - 0.0125)));
            float moonCrescent = clamp(outerDisc - innerMask, 0.0, 1.0) * uMoonOpacity;
            float moonGlow = pow(max(moonDot, 0.0), 64.0) * 0.22 * uMoonOpacity;
            sky += vec3(0.99, 0.90, 0.94) * (moonCrescent * 1.38 + moonGlow);

            gl_FragColor = vec4(sky, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      })
    );
    scene.add(skyDome);

    // Fine pinpoint WebGL starfield (using round additive glow texture so stars never look blocky)
    const starCount = 520;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.84);
      const r = 128;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starDotTex = makeRadialGlowTexture("rgba(255,235,244,0.95)", "rgba(248,187,208,0.22)");
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: starDotTex,
      size: 0.95,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // Sculpted drifting 3D cloud clusters
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xfdf2f6,
      transparent: true,
      opacity: 0.74,
      fog: false,
    });
    const cloudGroup = new THREE.Group();
    const cloudDefs = [
      { x: -28, y: 12.2, z: -22, s: 1.65, spd: 0.16 },
      { x: -12, y: 14.0, z: -26, s: 1.9, spd: 0.11 },
      { x: 6, y: 11.4, z: -21, s: 1.5, spd: 0.19 },
      { x: 24, y: 13.4, z: -25, s: 1.8, spd: 0.14 },
      { x: -34, y: 10.6, z: -18, s: 1.35, spd: 0.21 },
      { x: 14, y: 12.6, z: -19, s: 1.3, spd: 0.15 },
    ];
    const cloudPuffs = [];
    const puffGeo = new THREE.SphereGeometry(1, 12, 9);
    cloudDefs.forEach((c) => {
      const cluster = new THREE.Group();
      [
        [0, 0.15, 0, 1.6, 0.42, 0.78],
        [-1.08, -0.05, 0.1, 1.15, 0.34, 0.65],
        [1.12, -0.04, -0.08, 1.18, 0.35, 0.65],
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

    const camera = new THREE.PerspectiveCamera(compact ? 45 : 40, width / height, 0.1, 300);
    camera.position.set(-29.5, compact ? 4.4 : 3.2, compact ? 13.0 : 11.4);

    const hemiLight = new THREE.HemisphereLight(0xfde2ec, 0x09070a, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.2);
    keyLight.position.set(18, 28, 20);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.045;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 110;
    keyLight.shadow.camera.left = -46;
    keyLight.shadow.camera.right = 46;
    keyLight.shadow.camera.top = 34;
    keyLight.shadow.camera.bottom = -34;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf4a8c5, 1.35);
    rimLight.position.set(-24, 14, -18);
    scene.add(rimLight);

    // =========================================================================
    // GROUND-LEVEL 4-LANE DIVIDED AUTOROUTE (ZERO BRIDGE / ZERO FLOATING DECK)
    // =========================================================================
    const routePoints = [];
    for (let i = 0; i <= 24; i += 1) {
      const x = -36 + (i / 24) * 72;
      const z = -Math.sin(x * 0.08) * 3.2;
      routePoints.push(new THREE.Vector3(x, 0.0, z));
    }
    const routeCurve = new THREE.CatmullRomCurve3(routePoints);

    const segments = 240;
    const roadHalfWidth = 3.15; // Wide 4-lane Autoroute with shoulders
    const shoulderHalfWidth = 3.65;
    const roadPos = [];
    const roadIdx = [];
    const apronPos = [];
    const apronIdx = [];
    const leftBarrierPts = [];
    const rightBarrierPts = [];
    const centerMedianPts = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();

      const rl = pt.clone().addScaledVector(side, roadHalfWidth);
      const rr = pt.clone().addScaledVector(side, -roadHalfWidth);
      roadPos.push(rl.x, 0.015, rl.z, rr.x, 0.015, rr.z);

      const al = pt.clone().addScaledVector(side, shoulderHalfWidth);
      const ar = pt.clone().addScaledVector(side, -shoulderHalfWidth);
      apronPos.push(al.x, 0.005, al.z, ar.x, 0.005, ar.z);

      if (i % 4 === 0) {
        centerMedianPts.push(new THREE.Vector3(pt.x, 0.21, pt.z));
        const lb = pt.clone().addScaledVector(side, roadHalfWidth + 0.14);
        const rb = pt.clone().addScaledVector(side, -(roadHalfWidth + 0.14));
        leftBarrierPts.push(new THREE.Vector3(lb.x, 0.34, lb.z));
        rightBarrierPts.push(new THREE.Vector3(rb.x, 0.34, rb.z));
      }

      if (i < segments) {
        const b = i * 2;
        roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        apronIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0e0e12,
      roughness: 0.76,
      metalness: 0.12,
      envMapIntensity: 0.28,
      side: THREE.DoubleSide,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const apronGeo = new THREE.BufferGeometry();
    apronGeo.setAttribute("position", new THREE.Float32BufferAttribute(apronPos, 3));
    apronGeo.setIndex(apronIdx);
    apronGeo.computeVertexNormals();
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x171218,
      roughness: 0.88,
      metalness: 0.08,
      envMapIntensity: 0.15,
      side: THREE.DoubleSide,
    });
    const apronMesh = new THREE.Mesh(apronGeo, apronMat);
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    // Concrete center New-Jersey Autoroute median barrier + glowing pink cat's eyes
    const medianMat = new THREE.MeshStandardMaterial({
      color: 0x262229,
      roughness: 0.72,
      metalness: 0.18,
    });
    const medianCurve = new THREE.CatmullRomCurve3(centerMedianPts);
    const medianMesh = new THREE.Mesh(
      new THREE.TubeGeometry(medianCurve, 180, 0.18, 6, false),
      medianMat
    );
    medianMesh.scale.y = 1.15;
    medianMesh.castShadow = true;
    medianMesh.receiveShadow = true;
    scene.add(medianMesh);

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: 0x8e848d,
      roughness: 0.34,
      metalness: 0.78,
      envMapIntensity: 0.65,
    });
    const trimGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf4b0c8,
      emissive: 0xf5b6ce,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    [leftBarrierPts, rightBarrierPts].forEach((pts) => {
      const barCurve = new THREE.CatmullRomCurve3(pts);
      const barMesh = new THREE.Mesh(
        new THREE.TubeGeometry(barCurve, 160, 0.055, 6, false),
        railSteelMat
      );
      barMesh.castShadow = true;
      scene.add(barMesh);
    });

    const postGeo = new THREE.BoxGeometry(0.06, 0.38, 0.06);
    for (let i = 2; i < 84; i += 1) {
      const t = i / 84;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();
      [-(roadHalfWidth + 0.14), roadHalfWidth + 0.14].forEach((offsetSign) => {
        const p = pt.clone().addScaledVector(side, offsetSign);
        const post = new THREE.Mesh(postGeo, railSteelMat);
        post.position.set(p.x, 0.18, p.z);
        post.rotation.y = Math.atan2(tan.x, tan.z);
        scene.add(post);
      });
    }

    // Dual lane broken lines (+1.45 & -1.45) + continuous edge shoulder lines (±2.65)
    const dashGeo = new THREE.BoxGeometry(0.09, 0.015, 0.72);
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: 0xf472b6,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    for (let i = 1; i < 82; i += 1) {
      const t = i / 82;
      const pt = routeCurve.getPointAt(t);
      const tan = routeCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();
      [-1.42, 1.42].forEach((laneOff) => {
        const dp = pt.clone().addScaledVector(side, laneOff);
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.set(dp.x, 0.024, dp.z);
        dash.rotation.y = Math.atan2(tan.x, tan.z);
        scene.add(dash);
      });

      if (i % 3 === 0) {
        const stud = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.18), trimGlowMat);
        stud.position.set(pt.x, 0.42, pt.z);
        stud.rotation.y = Math.atan2(tan.x, tan.z);
        scene.add(stud);
      }
    }

    [-2.7, 2.7].forEach((edgeOff) => {
      const edgePts = [];
      for (let i = 0; i <= 72; i += 1) {
        const t = i / 72;
        const pt = routeCurve.getPointAt(t);
        const tan = routeCurve.getTangentAt(t).normalize();
        const side = new THREE.Vector3().crossVectors(up, tan).normalize();
        const ep = pt.clone().addScaledVector(side, edgeOff);
        edgePts.push(new THREE.Vector3(ep.x, 0.022, ep.z));
      }
      const edgeLine = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts), 140, 0.032, 4, false),
        trimGlowMat
      );
      scene.add(edgeLine);
    });

    const fallbackGroundGeo = new THREE.PlaneGeometry(160, 120);
    const fallbackGroundMat = new THREE.MeshStandardMaterial({
      color: 0x060508,
      roughness: 0.96,
      metalness: 0.02,
    });
    const fallbackGround = new THREE.Mesh(fallbackGroundGeo, fallbackGroundMat);
    fallbackGround.rotation.x = -Math.PI / 2;
    fallbackGround.position.y = -0.04;
    fallbackGround.receiveShadow = true;
    scene.add(fallbackGround);

    // Subtle floating atmosphere dust motes
    const particleCount = 75;
    const particleGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      pPositions[i * 3] = (Math.random() - 0.5) * 68;
      pPositions[i * 3 + 1] = Math.random() * 8 + 0.6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xf9c5d8,
      map: starDotTex,
      size: 0.14,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Hero Fastback Rig + Fallback
    const carRig = new THREE.Group();
    const carBodyPivot = new THREE.Group();
    carRig.add(carBodyPivot);

    const fallbackCar = createFallbackFastback();
    carBodyPivot.add(fallbackCar);

    const contactShadowTex = makeRadialGlowTexture("rgba(0,0,0,0.88)", "rgba(0,0,0,0.35)");
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 4.3),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.026, 0);
    carRig.add(contactShadow);

    const headTex = makeRadialGlowTexture("rgba(255,244,248,0.58)", "rgba(248,187,208,0.22)");
    const headDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 5.2),
      new THREE.MeshBasicMaterial({
        map: headTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    headDecal.rotation.x = -Math.PI / 2;
    headDecal.position.set(0, 0.036, 3.6);
    carRig.add(headDecal);

    const tailTex = makeRadialGlowTexture("rgba(244,63,94,0.48)", "rgba(225,29,72,0.16)");
    const tailDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.5),
      new THREE.MeshBasicMaterial({
        map: tailTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    tailDecal.rotation.x = -Math.PI / 2;
    tailDecal.position.set(0, 0.036, -1.85);
    carRig.add(tailDecal);

    const headSpotLight = new THREE.PointLight(0xffeef4, 2.2, 11.0);
    headSpotLight.position.set(0, 0.72, 2.3);
    carRig.add(headSpotLight);

    scene.add(carRig);

    const lampGlowTex = makeRadialGlowTexture("rgba(253,213,228,0.88)", "rgba(245,182,206,0.20)");
    const lampHaloSprites = [];
    const lampPointLights = [];

    const wheelNodes = [];
    const trafficRigs = [];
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

    const texLoader = new THREE.TextureLoader();
    const wordmarkTex = texLoader.load("/textures/hero_wordmark.png?v=4");
    wordmarkTex.colorSpace = THREE.SRGBColorSpace;
    wordmarkTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const wordmarkGeo = new THREE.PlaneGeometry(30.4, 8.05);
    const wordmarkMat = new THREE.MeshBasicMaterial({
      map: wordmarkTex,
      transparent: true,
      opacity: 0.99,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    const wordmarkMesh = new THREE.Mesh(wordmarkGeo, wordmarkMat);
    wordmarkMesh.position.set(-25.0, compact ? 6.35 : 5.55, -10.5);
    let currentViewW = width;
    let currentViewH = height;
    scene.add(wordmarkMesh);

    const loader = new GLTFLoader();
    let disposed = false;
    loader.load(
      "/models/covoit_route.glb?v=8",
      (gltf) => {
        if (disposed) return;
        setLoadPct(100);
        window.setTimeout(() => {
          if (!disposed) setSceneReady(true);
        }, 250);
        const root = gltf.scene;
        const bodyNode = root.getObjectByName("HeroCarBody");
        const campusNode = root.getObjectByName("CampusBeacon");
        const terrainNode = root.getObjectByName("ValleyTerrain");
        const lampNode = root.getObjectByName("StreetLamp");
        const cypressNode = root.getObjectByName("CypressTree");
        const palmNode = root.getObjectByName("PalmTree");
        const trafficNode = root.getObjectByName("TrafficCar");

        const carScale = 0.62;
        if (bodyNode) {
          carBodyPivot.remove(fallbackCar);
          bodyNode.position.set(0, 0, 0);
          bodyNode.rotation.set(0, Math.PI, 0);
          bodyNode.scale.setScalar(carScale);
          bodyNode.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material) c.material.envMapIntensity = 1.4;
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
              hub.position.set(-bx, by, -bz);
              w.position.set(0, 0, 0);
              w.rotation.set(0, Math.PI, 0);
              w.scale.setScalar(carScale);
              w.traverse((c) => {
                if (c.isMesh) {
                  c.castShadow = true;
                  c.receiveShadow = true;
                  if (c.material) c.material.envMapIntensity = 1.5;
                }
              });
              hub.add(w);
              carRig.add(hub);
              wheelNodes.push(hub);
            }
          });
        }

        // Act IV Destination: Modernist Algerian Campus Arrival Pavilion positioned at East highway plaza (never blocks Act I title)
        if (campusNode) {
          campusBeacon = campusNode;
          campusBeacon.position.set(27.8, 0.02, -7.8);
          campusBeacon.rotation.y = -0.18;
          campusBeacon.scale.setScalar(0.96);
          tuneMatteEnv(campusBeacon, 0.3);
          campusBeacon.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material?.name === "CampusGlass") {
                c.material.emissive = new THREE.Color(0xd9a173);
                c.material.emissiveIntensity = 0.25;
                campusGlassMat = c.material;
              } else if (c.material?.name === "CampusWater") {
                c.material.roughness = 0.12;
                c.material.metalness = 0.55;
                c.material.envMapIntensity = 0.95;
              } else if (c.material?.name === "GantryLED") {
                c.material.emissive = new THREE.Color(0xf5b6ce);
                c.material.emissiveIntensity = 1.25;
              }
            }
          });
          scene.add(campusBeacon);
        }

        // Twin-arm Autoroute median mast lights flanking pavilion cleanly without blocking center facade
        if (lampNode) {
          [0.06, 0.24, 0.39, 0.54, 0.69, 0.84, 0.96].forEach((t, idx) => {
            const pt = routeCurve.getPointAt(t);
            const tan = routeCurve.getTangentAt(t).normalize();
            const lampClone = lampNode.clone();
            lampClone.position.set(pt.x, 0.0, pt.z);
            lampClone.scale.setScalar(0.88);
            // Cross-arms align perpendicular to road tangent
            lampClone.rotation.y = Math.atan2(tan.x, tan.z);
            tuneMatteEnv(lampClone, 0.38);
            lampClone.traverse((c) => {
              if (c.isMesh) c.castShadow = true;
            });
            scene.add(lampClone);

            [-1.08, 1.08].forEach((armOff) => {
              const side = new THREE.Vector3().crossVectors(up, tan).normalize();
              const hp = pt.clone().addScaledVector(side, armOff);
              const haloMat = new THREE.SpriteMaterial({
                map: lampGlowTex,
                color: 0xfad4e3,
                transparent: true,
                opacity: 0.2,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              });
              const halo = new THREE.Sprite(haloMat);
              halo.position.set(hp.x, 3.55, hp.z);
              halo.scale.set(2.3, 2.3, 1);
              scene.add(halo);
              lampHaloSprites.push(halo);
            });

            if (idx % 2 === 0) {
              const pLight = new THREE.PointLight(0xf8bfd4, 0.6, 12.0);
              pLight.position.set(pt.x, 3.4, pt.z);
              scene.add(pLight);
              lampPointLights.push(pLight);
            }
          });
        }

        // Tall Mediterranean palms & cypress spires framing COVOITCAMPUS cleanly behind trees ("derrière les arbres")
        const speciesTemplates = [cypressNode, palmNode].filter(Boolean);
        if (speciesTemplates.length > 0) {
          const treePlacements = [
            [-33.6, -6.2, 1.4, 1, 0.4],
            [-30.0, -7.2, 1.24, 0, 0.9],
            [-26.2, -6.6, 1.18, 0, 1.5],
            [-22.2, -6.0, 1.4, 1, 2.1],
            [-18.0, -7.0, 1.24, 0, 1.1],
            [-15.2, -6.3, 1.32, 1, 0.5],
            [-11.2, -8.0, 1.2, 0, 1.4],
            [-7.4, -6.4, 1.16, 1, 0.6],
            [-3.8, -7.8, 1.28, 0, 2.0],
            [0.4, -6.8, 1.22, 1, 1.8],
            [4.8, -8.0, 1.28, 0, 0.5],
            [9.6, -7.0, 1.15, 0, 2.4],
            [14.4, -6.4, 1.22, 1, 0.7],
            [18.8, -8.2, 1.3, 0, 1.7],
            [22.4, -6.8, 1.24, 1, 0.3],
            [33.6, -7.0, 1.28, 1, 1.5],
            [36.4, -9.2, 1.22, 0, 0.8],
          ];
          treePlacements.forEach(([tx, tz, sc, speciesIdx, rotY]) => {
            const tmpl = speciesTemplates[speciesIdx % speciesTemplates.length];
            const tClone = tmpl.clone();
            tClone.position.set(tx, -0.02, tz);
            tClone.rotation.y = rotY;
            tClone.scale.setScalar(sc);
            tuneMatteEnv(tClone, 0.14);
            tClone.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
              }
            });
            scene.add(tClone);
          });
        }

        // Westbound (far lanes +sideVec) & Eastbound (near right lane) companion traffic
        if (trafficNode) {
          [
            { t: 0.24, lane: 1.45, dir: -1, speed: 0.018 },
            { t: 0.56, lane: 1.95, dir: -1, speed: 0.024 },
            { t: 0.84, lane: 1.25, dir: -1, speed: 0.02 },
            { t: 0.44, lane: -2.15, dir: 1, speed: 0.014 },
          ].forEach((cfg) => {
            const rig = new THREE.Group();
            const clone = trafficNode.clone();
            clone.position.set(0, 0, 0);
            clone.rotation.set(0, Math.PI, 0);
            clone.scale.setScalar(0.56);
            tuneMatteEnv(clone, 1.0);
            clone.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
              }
            });
            rig.add(clone);
            scene.add(rig);
            trafficRigs.push({ rig, ...cfg });
          });
        }

        if (terrainNode) {
          valleyTerrain = terrainNode;
          valleyTerrain.position.set(0, 0.0, 0);
          valleyTerrain.scale.set(1.0, 0.72, 1.0);
          tuneMatteEnv(valleyTerrain, 0.08);
          valleyTerrain.traverse((c) => {
            if (c.isMesh) c.receiveShadow = true;
          });
          scene.remove(fallbackGround);
          scene.add(valleyTerrain);
          applyPalette();
        }
      },
      (evt) => {
        if (!disposed && evt.lengthComputable) {
          setLoadPct(Math.round((evt.loaded / evt.total) * 100));
        }
      },
      () => {
        if (!disposed) setSceneReady(true);
      }
    );

    const GROUND = {
      terrain: [0x6e8452, 0x4a2c3a, 0x14121b],
      fallback: [0x6e8452, 0x3a2230, 0x060508],
      road: [0x3b3d44, 0x241f2a, 0x0e0e12],
      apron: [0x9a9486, 0x3a2a33, 0x171218],
      median: [0xa4a4aa, 0x4a3a44, 0x262229],
    };
    const tmpColorA = new THREE.Color();
    const tmpColorB = new THREE.Color();
    const toneColor = (target, triple, sunset, night) => {
      tmpColorA.setHex(triple[0]).lerp(tmpColorB.setHex(triple[1]), sunset);
      target.copy(tmpColorA).lerp(tmpColorB.setHex(triple[2]), night);
    };
    const applyPalette = (sunset = 0, night = 0) => {
      toneColor(fallbackGroundMat.color, GROUND.fallback, sunset, night);
      toneColor(roadMat.color, GROUND.road, sunset, night);
      toneColor(apronMat.color, GROUND.apron, sunset, night);
      toneColor(medianMat.color, GROUND.median, sunset, night);
      particleMat.color.setHex(0xf9c5d8);
      if (valleyTerrain) {
        valleyTerrain.traverse((c) => {
          if (c.isMesh && c.material) toneColor(c.material.color, GROUND.terrain, sunset, night);
        });
      }
    };
    applyPalette(0, 0);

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
    const clock = new THREE.Clock();
    let rafId = 0;
    let lastElapsed = 0;
    let firstFrame = true;
    let heroVisible = true;
    let perfFrames = 0;
    let perfTime = 0;
    let currentDpr = renderer.getPixelRatio();

    // Do not burn the GPU while the hero is scrolled out of view or the tab is hidden
    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              heroVisible = entry.isIntersecting;
            },
            { threshold: 0 }
          )
        : null;
    visibilityObserver?.observe(container);

    const updateSkyAndLighting = (t, elapsed) => {
      skyUniforms.uTime.value = elapsed;

      // Campus (bright day) -> Autoroute (golden sunset) -> Home (night)
      const cycle = dayCycle(t);
      const sunsetMix = cycle.sunset;
      const nightMix = cycle.night;
      const dayBlend = cycle.day;
      const warmGlow = sunsetMix;

      applyPalette(sunsetMix, nightMix);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.98, 1.16, nightMix);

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
      scene.fog.color.copy(FOG_DAY).lerp(FOG_SUNSET, warmGlow).lerp(FOG_NIGHT, nightMix);

      // sun starts high over the campus, sinks through sunset, is gone by night
      const sunElev =
        THREE.MathUtils.lerp(0.34, 0.03, THREE.MathUtils.smoothstep(t, 0.08, 0.62)) -
        nightMix * 0.26;
      const sunAzim = THREE.MathUtils.lerp(-0.46, 0.42, t);
      skyUniforms.uSunDir.value.set(sunAzim, sunElev, -0.86).normalize();
      skyUniforms.uSunColor.value.copy(SUN_SET_COL).lerp(SUN_DAY_COL, dayBlend);
      skyUniforms.uSunIntensity.value = (1.0 - nightMix) * (0.95 + sunsetMix * 0.55);

      const isPortraitView = currentViewW / Math.max(currentViewH, 1) < 0.85;
      skyUniforms.uMoonDir.value
        .set(
          isPortraitView ? 0.055 : 0.27,
          THREE.MathUtils.lerp(0.16, isPortraitView ? 0.3 : 0.39, nightMix),
          -0.88
        )
        .normalize();
      skyUniforms.uMoonOpacity.value = nightMix;
      skyUniforms.uNightFactor.value = nightMix;
      starMat.opacity = Math.max(nightMix, sunsetMix * 0.26);

      keyLight.position.set(
        skyUniforms.uSunDir.value.x * 36,
        Math.max(10, skyUniforms.uSunDir.value.y * 36 + 12),
        22
      );
      keyLight.color.copy(KEY_DAY_COL).lerp(KEY_SET_COL, sunsetMix).lerp(KEY_NIGHT_COL, nightMix);
      keyLight.intensity = THREE.MathUtils.lerp(2.6, 1.35, Math.max(nightMix, sunsetMix * 0.45));
      hemiLight.intensity = THREE.MathUtils.lerp(1.35, 0.44, Math.max(nightMix, sunsetMix * 0.5));
      rimLight.intensity = THREE.MathUtils.lerp(0.55, 1.72, Math.max(nightMix, sunsetMix * 0.6));

      const glowLevel = Math.max(sunsetMix * 0.65, nightMix);
      if (campusGlassMat) {
        campusGlassMat.emissiveIntensity = THREE.MathUtils.lerp(0.04, 1.35, glowLevel);
      }
      cloudMat.color
        .copy(CLOUD_DAY_COL)
        .lerp(CLOUD_SUNSET_COL, sunsetMix)
        .lerp(CLOUD_NIGHT_COL, nightMix);
      cloudMat.opacity = THREE.MathUtils.lerp(0.64, 0.0, Math.min(1.0, nightMix * 1.2));
      headDecal.material.opacity = THREE.MathUtils.lerp(0.02, 0.88, glowLevel);
      tailDecal.material.opacity = THREE.MathUtils.lerp(0.1, 0.72, glowLevel);
      headSpotLight.intensity = THREE.MathUtils.lerp(0.0, 3.2, glowLevel);
      lampHaloSprites.forEach((sp) => {
        sp.material.opacity = THREE.MathUtils.lerp(0.0, 0.78, glowLevel);
      });
      lampPointLights.forEach((pl) => {
        pl.intensity = THREE.MathUtils.lerp(0.0, 1.35, glowLevel);
      });
    };

    const updateFrame = () => {
      if (disposed) return;
      if (!heroVisible || document.hidden) {
        if (!prefersReducedMotion) rafId = window.requestAnimationFrame(updateFrame);
        return;
      }
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(0.25, Math.max(0, elapsed - lastElapsed));
      lastElapsed = elapsed;

      if (prefersReducedMotion) {
        smoothProgress = 0.35;
      } else {
        const desired = targetProgressRef.current;
        smoothProgress += (desired - smoothProgress) * (1 - Math.exp(-dt * 5.5));
      }

      const deltaP = smoothProgress - prevProgress;
      prevProgress = smoothProgress;
      wheelAngle += deltaP * 145 + (prefersReducedMotion ? 0 : 0.02);
      wheelNodes.forEach((w) => {
        w.rotation.x = wheelAngle;
      });

      const clampedT = Math.max(0.03, Math.min(0.97, smoothProgress));
      updateSkyAndLighting(clampedT, elapsed);

      const basePt = routeCurve.getPointAt(clampedT);
      const lookAheadT = Math.min(0.996, clampedT + 0.02);
      const baseLookPt = routeCurve.getPointAt(lookAheadT);
      const tangent = routeCurve.getTangentAt(clampedT).normalize();
      const nextTangent = routeCurve.getTangentAt(lookAheadT).normalize();
      const sideVec = new THREE.Vector3().crossVectors(up, tangent).normalize();
      const turnRate = tangent.x * nextTangent.z - tangent.z * nextTangent.x;

      // Fastback cruises in near Eastbound lane (-sideVec is unobstructed +Z highway side)
      const carPos = basePt.clone().addScaledVector(sideVec, -1.18);
      const lookTarget = baseLookPt.clone().addScaledVector(sideVec, -1.18);

      carRig.position.set(carPos.x, carPos.y, carPos.z);
      carRig.lookAt(lookTarget.x, lookTarget.y, lookTarget.z);
      carBodyPivot.rotation.z = THREE.MathUtils.lerp(
        carBodyPivot.rotation.z,
        Math.max(-0.07, Math.min(0.07, turnRate * 4.5)),
        0.12
      );
      carBodyPivot.position.y = prefersReducedMotion ? 0 : Math.sin(elapsed * 4.2) * 0.008;

      trafficRigs.forEach((item) => {
        const rawT =
          (1 + ((item.t + item.dir * (prefersReducedMotion ? 0 : elapsed * item.speed)) % 1)) % 1;
        const safeT = Math.max(0.03, Math.min(0.97, rawT));
        const targetStep = THREE.MathUtils.clamp(safeT + item.dir * 0.02, 0.01, 0.99);
        const ptA = routeCurve.getPointAt(safeT);
        const ptB = routeCurve.getPointAt(targetStep);
        const tanA = routeCurve.getTangentAt(safeT).normalize();
        const sideA = new THREE.Vector3().crossVectors(up, tanA).normalize();
        const lanePt = ptA.clone().addScaledVector(sideA, item.lane);
        const laneTarget = ptB.clone().addScaledVector(sideA, item.lane);
        item.rig.position.set(lanePt.x, lanePt.y, lanePt.z);
        item.rig.lookAt(laneTarget.x, laneTarget.y, laneTarget.z);
      });

      // 4-Act Panoramic Autoroute Camera Framing:
      // Act I opens straight onto the illuminated Campus Pavilion, Cypress/Palms, Crescent Moon & massive COVOITCAMPUS behind foliage
      const isNarrow = currentViewW < 768;
      const endCampusPt = routePoints[routePoints.length - 1];
      const act1Pos = new THREE.Vector3(
        isNarrow ? -25.4 : -26.2,
        isNarrow ? 3.1 : 2.6,
        isNarrow ? 19.8 : 13.4
      );
      const act2Pos = carPos
        .clone()
        .addScaledVector(tangent, -7.8)
        .addScaledVector(sideVec, -4.6)
        .add(new THREE.Vector3(0, isNarrow ? 2.9 : 2.3, 0));
      const act3Pos = carPos
        .clone()
        .addScaledVector(sideVec, -8.8)
        .addScaledVector(tangent, -0.5)
        .add(new THREE.Vector3(0, isNarrow ? 2.6 : 2.0, 0));
      const act4Pos = new THREE.Vector3(
        endCampusPt.x - 19.5,
        isNarrow ? 3.5 : 2.85,
        endCampusPt.z + (isNarrow ? 14.5 : 11.4)
      );

      const act1Target = new THREE.Vector3(-25.0, isNarrow ? 2.95 : 3.25, -7.8);
      const act2Target = carPos
        .clone()
        .lerp(lookTarget, 0.48)
        .add(new THREE.Vector3(0, isNarrow ? 1.45 : 1.85, -1.4));
      const act3Target = carPos.clone().add(new THREE.Vector3(0, isNarrow ? 1.4 : 1.85, -1.6));
      const act4Target = new THREE.Vector3(
        endCampusPt.x - 10.5,
        isNarrow ? 2.1 : 2.4,
        endCampusPt.z - 3.8
      );

      const desiredCamPos = new THREE.Vector3();
      const desiredLookAt = new THREE.Vector3();

      if (clampedT < 0.32) {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.14, 0.32);
        desiredCamPos.lerpVectors(act1Pos, act2Pos, b);
        desiredLookAt.lerpVectors(act1Target, act2Target, b);
      } else if (clampedT < 0.6) {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.36, 0.6);
        desiredCamPos.lerpVectors(act2Pos, act3Pos, b);
        desiredLookAt.lerpVectors(act2Target, act3Target, b);
      } else {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.66, 0.9);
        desiredCamPos.lerpVectors(act3Pos, act4Pos, b);
        desiredLookAt.lerpVectors(act3Target, act4Target, b);
      }

      if (Math.abs(dragYaw) > 0.001) {
        const rel = desiredCamPos.clone().sub(carPos);
        rel.applyAxisAngle(up, dragYaw);
        desiredCamPos.copy(carPos.clone().add(rel));
      }
      desiredCamPos.x += pointerX * 0.68;
      desiredCamPos.y -= pointerY * 0.34;

      if (firstFrame) {
        camera.position.copy(desiredCamPos);
        firstFrame = false;
      } else {
        camera.position.lerp(desiredCamPos, 1 - Math.exp(-dt * 6.5));
      }
      camera.lookAt(desiredLookAt);

      // Fixed architectural wordmark anchored behind Act I palms & cypresses (does not follow the moving car)
      const fixedDistZ = Math.max(8, act1Pos.z - -10.5);
      const visH = 2 * fixedDistZ * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const visW = visH * (currentViewW / Math.max(currentViewH, 1));
      const targetScale = isNarrow
        ? THREE.MathUtils.clamp((visW * 0.88) / 30.4, 0.32, 1.0)
        : THREE.MathUtils.clamp((visW * 0.94) / 30.4, 0.4, 1.04);

      wordmarkMesh.scale.setScalar(targetScale);
      wordmarkMesh.position.set(-25.0, isNarrow ? 6.35 : 5.55, -10.5);
      wordmarkMat.opacity = THREE.MathUtils.clamp(
        1.0 - THREE.MathUtils.smoothstep(clampedT, 0.22, 0.52),
        0.0,
        0.99
      );

      if (!prefersReducedMotion) {
        particles.rotation.y = elapsed * 0.012;
        starPoints.rotation.y = elapsed * 0.0035;
        cloudPuffs.forEach((cp) => {
          cp.cluster.position.x = ((cp.baseX + elapsed * cp.speed + 42) % 84) - 42;
        });
      }

      renderer.render(scene, camera);

      // Adaptive resolution: step the pixel ratio down on slower GPUs instead of stuttering
      perfFrames += 1;
      perfTime += dt;
      if (perfFrames >= 45) {
        const avg = perfTime / perfFrames;
        if (avg > 0.034 && currentDpr > 1) {
          currentDpr = Math.max(1, currentDpr - 0.25);
          renderer.setPixelRatio(currentDpr);
          renderer.setSize(currentViewW, currentViewH);
        }
        perfFrames = 0;
        perfTime = 0;
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(updateFrame);
      }
    };

    updateFrame();

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 220);
      currentViewW = w;
      currentViewH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      window.cancelAnimationFrame(rafId);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointermove", onPointerMove);
      wordmarkGeo.dispose();
      wordmarkMat.dispose();
      wordmarkTex.dispose();
      if (envTex) envTex.dispose();
      contactShadowTex.dispose();
      headTex.dispose();
      tailTex.dispose();
      lampGlowTex.dispose();
      starDotTex.dispose();
      roadGeo.dispose();
      apronGeo.dispose();
      postGeo.dispose();
      dashGeo.dispose();
      fallbackGroundGeo.dispose();
      particleGeo.dispose();
      starGeo.dispose();
      puffGeo.dispose();
      cloudMat.dispose();
      renderer.dispose();
    };
  }, [compact]);

  if (!webglReady) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#0e0c12] to-[#000000] text-center text-white ${className}`}
      >
        <div className="max-w-md px-6 py-12">
          <p className="font-mono text-xs uppercase tracking-widest text-campus">
            Autoroute Est-Ouest · Algeria
          </p>
          <p className="mt-3 font-heading text-2xl font-bold">
            Interactive 3D Corridor Ready in Supported Browsers
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      <div
        ref={containerRef}
        className="absolute inset-0 cursor-grab select-none active:cursor-grabbing"
        aria-label="Interactive 3D Autoroute Est-Ouest and Algeria university corridor"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black transition-opacity duration-700 ${
          sceneReady ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="h-[3px] w-44 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#F8C2D6] transition-[width] duration-300"
            style={{ width: `${Math.max(8, loadPct)}%` }}
          />
        </div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-white/40">
          {Math.max(0, loadPct)}%
        </p>
      </div>
    </div>
  );
}

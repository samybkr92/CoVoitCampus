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

  // Sky -> horizon -> ground reflection gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  if (darkMode) {
    grad.addColorStop(0, "#0b1713");
    grad.addColorStop(0.42, "#245444");
    grad.addColorStop(0.52, "#86efac");
    grad.addColorStop(0.6, "#10211b");
    grad.addColorStop(1, "#050907");
  } else {
    grad.addColorStop(0, "#eef4f0");
    grad.addColorStop(0.42, "#ffffff");
    grad.addColorStop(0.54, "#cbd9cf");
    grad.addColorStop(1, "#7b8f84");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Overhead studio softbox strip streaks for crisp car paint & glass highlights
  ctx.fillStyle = darkMode ? "rgba(236, 253, 245, 0.72)" : "rgba(255, 255, 255, 0.9)";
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
    color: 0x0d5c45,
    roughness: 0.16,
    metalness: 0.72,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x061013,
    roughness: 0.05,
    metalness: 0.2,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.54, 3.8), paint);
  body.position.y = 0.52;
  car.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 2.05), glass);
  cabin.position.set(0, 0.96, 0.1);
  car.add(cabin);
  return car;
}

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
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.maxWidth = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x08100d, 0.017);

    // Zero-stall studio equirectangular reflection texture
    let envTex = makeStudioEnvTexture(isDarkRef.current);
    scene.environment = envTex;

    const skyUniforms = {
      uTopColor: { value: new THREE.Color(0x060b09) },
      uHorizonColor: { value: new THREE.Color(0x132c24) },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(normalize(vWorldPos).y * 1.8, 0.0, 1.0);
            gl_FragColor = vec4(mix(uHorizonColor, uTopColor, pow(h, 0.65)), 1.0);
          }
        `,
      })
    );
    scene.add(skyDome);

    const camera = new THREE.PerspectiveCamera(compact ? 45 : 38, width / height, 0.1, 220);
    camera.position.set(-16, 8, 16);

    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x0c1713, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.25);
    keyLight.position.set(18, 28, 20);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.045;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 82;
    keyLight.shadow.camera.left = -30;
    keyLight.shadow.camera.right = 30;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -26;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 1.35);
    rimLight.position.set(-20, 12, -16);
    scene.add(rimLight);

    const routePoints = [
      new THREE.Vector3(-18.5, 0.08, 4.6),
      new THREE.Vector3(-11.8, 0.58, 1.2),
      new THREE.Vector3(-4.5, 1.55, -2.6),
      new THREE.Vector3(2.8, 1.62, -0.3),
      new THREE.Vector3(10.2, 0.78, 2.7),
      new THREE.Vector3(18.5, 0.16, -1.5),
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
      color: 0x151c19,
      roughness: 0.78,
      metalness: 0.1,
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
      color: 0x1a4437,
      roughness: 0.55,
      metalness: 0.25,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide,
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    scene.add(deckMesh);

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: 0x9fb0a8,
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
      color: 0x24322d,
      roughness: 0.82,
      metalness: 0.08,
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

    const archMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.3,
      metalness: 0.72,
      emissive: 0x0d4f3b,
      emissiveIntensity: 0.4,
      envMapIntensity: 0.7,
    });
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5d0,
      roughness: 0.38,
      metalness: 0.82,
    });
    [-1.42, 1.42].forEach((sideOffset) => {
      const archPts = [];
      for (let k = 0; k <= 24; k += 1) {
        const u = k / 24;
        const t = 0.28 + u * 0.32;
        const pt = routeCurve.getPointAt(t);
        const tan = routeCurve.getTangentAt(t).normalize();
        const side = new THREE.Vector3().crossVectors(up, tan).normalize();
        const arcHeight = Math.sin(u * Math.PI) * 3.1;
        const basePt = pt.clone().addScaledVector(side, sideOffset);
        archPts.push(new THREE.Vector3(basePt.x, basePt.y + arcHeight, basePt.z));

        if (k > 2 && k < 22 && k % 3 === 0) {
          const cable = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.018, Math.max(0.2, arcHeight), 6),
            cableMat
          );
          cable.position.set(basePt.x, basePt.y + arcHeight / 2, basePt.z);
          scene.add(cable);
        }
      }
      const archCurve = new THREE.CatmullRomCurve3(archPts);
      const archMesh = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 48, 0.085, 8, false),
        archMat
      );
      archMesh.castShadow = true;
      scene.add(archMesh);
    });

    const dashGeo = new THREE.BoxGeometry(0.08, 0.025, 0.52);
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.35,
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
      color: 0x0c1411,
      roughness: 0.96,
      envMapIntensity: 0.1,
    });
    const fallbackGround = new THREE.Mesh(new THREE.PlaneGeometry(120, 90), fallbackGroundMat);
    fallbackGround.rotation.x = -Math.PI / 2;
    fallbackGround.position.y = -0.45;
    fallbackGround.receiveShadow = true;
    scene.add(fallbackGround);

    const particleCount = 90;
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      pPos[i * 3] = (Math.random() - 0.5) * 56;
      pPos[i * 3 + 1] = 1.0 + Math.random() * 7.2;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x6ee7b7,
      size: 0.08,
      transparent: true,
      opacity: 0.4,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const carRig = new THREE.Group();
    const carBodyPivot = new THREE.Group();
    carRig.add(carBodyPivot);

    const fallbackCar = createProceduralFallbackCar();
    carBodyPivot.add(fallbackCar);

    const contactShadowTex = makeRadialGlowTexture("rgba(0,0,0,0.68)", "rgba(0,0,0,0.22)");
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

    const headTex = makeRadialGlowTexture("rgba(255,248,220,0.45)", "rgba(253,230,138,0.14)");
    const headDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 4.0),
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

    const tailTex = makeRadialGlowTexture("rgba(248,113,113,0.42)", "rgba(220,38,38,0.12)");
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

    const headSpotLight = new THREE.PointLight(0xfef3c7, 2.2, 8.5);
    headSpotLight.position.set(0, 0.65, 2.1);
    carRig.add(headSpotLight);

    scene.add(carRig);

    const wheelNodes = [];
    const trafficRigs = [];
    let townBeacon = null;
    let campusBeacon = null;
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
      "/models/covoit_route.glb",
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const bodyNode = root.getObjectByName("HeroCarBody");
        const townNode = root.getObjectByName("TownBeacon");
        const campusNode = root.getObjectByName("CampusBeacon");
        const terrainNode = root.getObjectByName("ValleyTerrain");
        const lampNode = root.getObjectByName("StreetLamp");
        const gantryNode = root.getObjectByName("OverheadGantry");
        const treeNode = root.getObjectByName("CypressTree");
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
          townBeacon.position.set(routePoints[0].x - 1.7, -0.05, routePoints[0].z - 1.3);
          townBeacon.scale.setScalar(0.92);
          tuneMatteEnv(townBeacon, 0.2);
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
          campusBeacon.position.set(endPt.x + 1.9, -0.02, endPt.z - 0.8);
          campusBeacon.scale.setScalar(0.95);
          tuneMatteEnv(campusBeacon, 0.28);
          campusBeacon.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          scene.add(campusBeacon);
        }

        if (lampNode) {
          [0.12, 0.24, 0.42, 0.62, 0.78, 0.9].forEach((t) => {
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
              if (c.isMesh) c.castShadow = true;
            });
            scene.add(gClone);
          });
        }

        if (treeNode) {
          const placements = [
            [-14.5, -3.5, 1.0],
            [-12.2, 4.6, 0.85],
            [-9.5, -4.4, 1.15],
            [-7.8, 3.8, 0.9],
            [-3.5, -6.4, 1.2],
            [0.4, -5.8, 1.0],
            [3.2, 4.6, 0.95],
            [6.8, -4.5, 1.1],
            [8.5, 6.2, 1.05],
            [12.4, -3.6, 0.95],
            [14.2, 5.4, 1.15],
            [16.0, -5.4, 1.0],
            [-16.2, 8.2, 1.2],
            [-6.0, -8.2, 1.3],
            [4.5, -8.5, 1.25],
            [11.8, -7.8, 1.15],
          ];
          placements.forEach(([tx, tz, sc]) => {
            const tClone = treeNode.clone();
            tClone.position.set(tx, -0.15, tz);
            tClone.scale.setScalar(sc);
            tuneMatteEnv(tClone, 0.08);
            tClone.traverse((c) => {
              if (c.isMesh) c.castShadow = true;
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
          valleyTerrain.position.set(0, -0.22, 0);
          valleyTerrain.scale.set(1.25, 1.0, 1.35);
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
        scene.fog.color.setHex(0x08100d);
        skyUniforms.uTopColor.value.setHex(0x050a08);
        skyUniforms.uHorizonColor.value.setHex(0x133027);
        fallbackGroundMat.color.setHex(0x09120f);
        roadMat.color.setHex(0x121916);
        deckMat.color.setHex(0x183c30);
        pierMat.color.setHex(0x1f2d28);
        hemiLight.intensity = 0.78;
        keyLight.intensity = 2.05;
        rimLight.intensity = 1.4;
        headDecal.material.opacity = 0.72;
        tailDecal.material.opacity = 0.62;
        headSpotLight.intensity = 2.4;
        particleMat.color.setHex(0x6ee7b7);
        if (valleyTerrain) {
          valleyTerrain.traverse((c) => {
            if (c.isMesh && c.material) c.material.color.setHex(0x0d1814);
          });
        }
      } else {
        scene.fog.color.setHex(0xeef2ec);
        skyUniforms.uTopColor.value.setHex(0xdbe5dc);
        skyUniforms.uHorizonColor.value.setHex(0xf4f6f0);
        fallbackGroundMat.color.setHex(0xdfe7de);
        roadMat.color.setHex(0x232f2a);
        deckMat.color.setHex(0x125a45);
        pierMat.color.setHex(0x889990);
        hemiLight.intensity = 1.15;
        keyLight.intensity = 2.3;
        rimLight.intensity = 0.85;
        headDecal.material.opacity = 0.22;
        tailDecal.material.opacity = 0.18;
        headSpotLight.intensity = 0.5;
        particleMat.color.setHex(0x0c3f31);
        if (valleyTerrain) {
          valleyTerrain.traverse((c) => {
            if (c.isMesh && c.material) c.material.color.setHex(0xcfdccf);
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
      const desktopShift = compact
        ? 0
        : -2.2 * (1 - THREE.MathUtils.smoothstep(clampedT, 0.08, 0.45));

      const kf1 = new THREE.Vector3(-13.8, compact ? 8.2 : 6.6, 16.5);
      const kf2 = carPos
        .clone()
        .addScaledVector(tangent, -5.2)
        .addScaledVector(sideVec, 2.8)
        .add(new THREE.Vector3(0, compact ? 3.2 : 2.5, 0));
      const kf3 = carPos
        .clone()
        .addScaledVector(sideVec, 6.2)
        .addScaledVector(tangent, 1.4)
        .add(new THREE.Vector3(0, compact ? 2.9 : 2.2, 0));
      const kf4 = carPos
        .clone()
        .addScaledVector(tangent, -5.4)
        .addScaledVector(sideVec, 6.2)
        .add(new THREE.Vector3(0, compact ? 5.6 : 4.8, 0));

      if (clampedT < 0.28) {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.06, 0.28);
        desiredCamPos.lerpVectors(kf1, kf2, b);
      } else if (clampedT < 0.6) {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.3, 0.6);
        desiredCamPos.lerpVectors(kf2, kf3, b);
      } else {
        const b = THREE.MathUtils.smoothstep(clampedT, 0.62, 0.9);
        desiredCamPos.lerpVectors(kf3, kf4, b);
      }

      if (Math.abs(dragYaw) > 0.001) {
        const rel = desiredCamPos.clone().sub(carPos);
        rel.applyAxisAngle(up, dragYaw);
        desiredCamPos.copy(carPos.clone().add(rel));
      }
      desiredCamPos.x += pointerX * 0.75;
      desiredCamPos.y -= pointerY * 0.38;

      desiredLookAt.copy(carPos).lerp(lookTarget, 0.35);
      desiredLookAt.x += desktopShift;
      desiredLookAt.y += 0.65;

      camera.position.lerp(desiredCamPos, 0.11);
      camera.lookAt(desiredLookAt);

      if (!prefersReducedMotion) {
        particles.rotation.y = elapsed * 0.015;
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

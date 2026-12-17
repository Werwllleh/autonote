import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import {
  buildBmwLineSilhouette,
  buildContinuousLineWorld,
} from "./bmw-line-silhouette"

interface HeroCar3DProps {
  /** Tall outer container spanning Hero + Statement + 4 Full-Viewport Chapters */
  scrollContainerRef: React.RefObject<HTMLElement | null>
  /** Active chapter badge 0 = hidden (Hero/Statement), 1..4 = Chapters 01..04 */
  activeChapter: number
}

interface BmwPinDef {
  id: string
  zone: "engine" | "brakes" | "tires" | "passport"
  pos: [number, number, number]
  labelTop: string
  labelBottom: string
  rows: Array<{ caption: string; value: string }>
  accent: "coral" | "cyan"
  cardSide: "left" | "right"
}

const BMW_PINS: BmwPinDef[] = [
  {
    id: "engine",
    zone: "engine",
    pos: [1.48, 0.96, 0.45],
    labelTop: "ДВС и",
    labelBottom: "Регламент ТО",
    rows: [
      { caption: "Допуск масла", value: "BMW LL-04" },
      { caption: "До замены", value: "600 км" },
    ],
    accent: "coral",
    cardSide: "left",
  },
  {
    id: "brakes",
    zone: "brakes",
    pos: [1.06, 0.58, 0.96],
    labelTop: "Тормоза",
    labelBottom: "и OEM-склад",
    rows: [
      { caption: "Колодки", value: "Brembo Ceramic" },
      { caption: "Подбор Autodoc", value: "100% OEM" },
    ],
    accent: "cyan",
    cardSide: "left",
  },
  {
    id: "tires",
    zone: "tires",
    pos: [-0.82, 0.56, 0.96],
    labelTop: "Сезонные",
    labelBottom: "шины",
    rows: [
      { caption: "Протектор", value: "6.8 / 7.2 мм" },
      { caption: "Учёт пробега", value: "Активен" },
    ],
    accent: "cyan",
    cardSide: "right",
  },
  {
    id: "passport",
    zone: "passport",
    pos: [-0.52, 1.24, 0.72],
    labelTop: "PDF-паспорт",
    labelBottom: "и чеки WebP",
    rows: [
      { caption: "Сервисная история", value: "Подтверждена" },
      { caption: "К цене продажи", value: "+15%" },
    ],
    accent: "coral",
    cardSide: "left",
  },
]

interface WavePinView {
  id: string
  labelTop: string
  labelBottom: string
  metric: string
}

const WAVE_PINS_META: WavePinView[] = [
  { id: "wave-oil", labelTop: "Допуск масла", labelBottom: "BMW LL-04", metric: "Замена через 600 км" },
  { id: "wave-odo", labelTop: "Одометр", labelBottom: "112 450 км", metric: "Контроль расхода" },
  { id: "wave-oem", labelTop: "Подбор OEM", labelBottom: "Autodoc 100%", metric: "MAHLE · Brembo" },
  { id: "wave-to", labelTop: "Регламент ТО", labelBottom: "100+ марок", metric: "Иваныч напомнит" },
]

interface CameraKeyframe {
  t: number
  pos: [number, number, number]
  lookAt: [number, number, number]
}

/**
 * Continuous 3D camera choreography through all 6 glowing line-art zones:
 *   0.00..0.09 -> Zone 0: Parked line-art BMW M5 + sweeping double-lane neon highway
 *   0.09..0.19 -> Zone 1: Statement S-curve luminous road
 *   0.19..0.28 -> Zone 2A: Chapter 01 Intro — Soaring 3D Gaussian waves + 4 live curve pins
 *   0.28..0.46 -> Zone 2B: Chapter 01 Cards 1A & 1B — Waves framed cleanly on left half
 *   0.46..0.54 -> Zone 3A: Chapter 02 Intro — 3D Isometric wireframe Smartphone + orbital arc
 *   0.54..0.66 -> Zone 3B: Chapter 02 Card — Smartphone framed cleanly on left half
 *   0.66..0.73 -> Zone 4A: Chapter 03 Intro — Glowing 4-way X-crossroad
 *   0.73..0.84 -> Zone 4B: Chapter 03 Card — X-crossroad + 12 concentric orange rings on left
 *   0.84..0.91 -> Zone 5A: Chapter 04 Intro — Twin high-speed diagonal neon highway
 *   0.91..1.00 -> Zone 5B: Chapter 04 Card — 14 sweeping parallel ascending light streams
 */
const DESKTOP_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [2.85, 1.38, 5.45], lookAt: [0.22, 0.56, 0.0] },
  { t: 0.06, pos: [5.4, 1.68, 2.8], lookAt: [2.2, 0.42, -2.5] },
  { t: 0.115, pos: [3.2, 2.3, -4.8], lookAt: [-1.4, 0.25, -14.8] },
  { t: 0.155, pos: [-0.85, 2.35, -9.2], lookAt: [-2.25, 0.25, -22.0] },
  { t: 0.205, pos: [-1.25, 2.35, -25.0], lookAt: [-0.35, 1.62, -37.0] },
  { t: 0.265, pos: [2.85, 2.1, -25.6], lookAt: [2.45, 1.55, -37.0] },
  { t: 0.34, pos: [3.65, 2.3, -26.5], lookAt: [2.95, 1.5, -37.2] },
  { t: 0.415, pos: [3.4, 2.75, -33.5], lookAt: [1.4, 1.0, -47.0] },
  { t: 0.495, pos: [-1.15, 6.25, -49.5], lookAt: [0.2, 0.12, -59.0] },
  { t: 0.545, pos: [3.15, 5.55, -50.2], lookAt: [2.55, 0.12, -59.0] },
  { t: 0.615, pos: [2.6, 6.2, -59.5], lookAt: [1.4, 0.1, -72.0] },
  { t: 0.695, pos: [0.0, 9.2, -73.2], lookAt: [0.0, 0.05, -84.0] },
  { t: 0.745, pos: [4.1, 8.2, -74.0], lookAt: [3.25, 0.05, -84.0] },
  { t: 0.82, pos: [2.1, 5.4, -84.0], lookAt: [1.6, 0.35, -96.0] },
  { t: 0.895, pos: [-0.75, 2.45, -94.2], lookAt: [1.75, 0.75, -106.5] },
  { t: 0.955, pos: [-2.15, 2.35, -98.8], lookAt: [2.85, 2.4, -112.0] },
  { t: 1.0, pos: [-1.45, 2.6, -101.0], lookAt: [3.65, 2.85, -114.5] },
]

const MOBILE_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [3.4, 1.72, 6.65], lookAt: [0.0, 0.54, 0.0] },
  { t: 0.08, pos: [4.8, 1.9, 3.6], lookAt: [0.8, 0.45, -2.0] },
  { t: 0.15, pos: [-0.6, 2.7, -9.0], lookAt: [-1.8, 0.2, -21.5] },
  { t: 0.25, pos: [-0.4, 2.6, -24.5], lookAt: [0.0, 1.65, -37.0] },
  { t: 0.42, pos: [0.8, 2.5, -26.0], lookAt: [0.4, 1.55, -37.0] },
  { t: 0.55, pos: [0.2, 6.8, -48.5], lookAt: [0.0, 0.1, -59.0] },
  { t: 0.73, pos: [0.0, 10.2, -72.5], lookAt: [0.0, 0.05, -84.0] },
  { t: 0.88, pos: [-0.4, 2.7, -94.0], lookAt: [1.2, 0.9, -106.5] },
  { t: 1.0, pos: [-1.4, 2.7, -99.5], lookAt: [2.4, 2.5, -112.5] },
]

/**
 * C1-continuous time-parameterized Catmull-Rom cubic Hermite interpolation:
 * Zero velocity stops, zero sharp corners between chapters, while staying 100% locked
 * to every chapter's exact scroll timestamp `t`!
 */
function evalCatmull1D(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t0: number,
  t1: number,
  t2: number,
  t3: number,
  u: number
): number {
  const dt = t2 - t1 || 1
  const m1 = ((p2 - p0) / (t2 - t0 || 1)) * dt * 0.75
  const m2 = ((p3 - p1) / (t3 - t1 || 1)) * dt * 0.75
  const u2 = u * u
  const u3 = u2 * u
  return (
    (2 * u3 - 3 * u2 + 1) * p1 +
    (u3 - 2 * u2 + u) * m1 +
    (-2 * u3 + 3 * u2) * p2 +
    (u3 - u2) * m2
  )
}

function sampleKeyframes(
  keyframes: CameraKeyframe[],
  t: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3
) {
  const clamped = Math.max(0, Math.min(1, t))
  const last = keyframes.length - 1
  let i = 0
  while (i < last - 1 && clamped > keyframes[i + 1].t) {
    i++
  }
  const k0 = keyframes[Math.max(0, i - 1)]
  const k1 = keyframes[i]
  const k2 = keyframes[Math.min(last, i + 1)]
  const k3 = keyframes[Math.min(last, i + 2)]

  const span = k2.t - k1.t || 1
  const u = Math.max(0, Math.min(1, (clamped - k1.t) / span))
  const t0 = i === 0 ? k1.t - span : k0.t
  const t3 = i + 1 >= last ? k2.t + span : k3.t

  outPos.set(
    evalCatmull1D(k0.pos[0], k1.pos[0], k2.pos[0], k3.pos[0], t0, k1.t, k2.t, t3, u),
    evalCatmull1D(k0.pos[1], k1.pos[1], k2.pos[1], k3.pos[1], t0, k1.t, k2.t, t3, u),
    evalCatmull1D(k0.pos[2], k1.pos[2], k2.pos[2], k3.pos[2], t0, k1.t, k2.t, t3, u)
  )
  outLook.set(
    evalCatmull1D(k0.lookAt[0], k1.lookAt[0], k2.lookAt[0], k3.lookAt[0], t0, k1.t, k2.t, t3, u),
    evalCatmull1D(k0.lookAt[1], k1.lookAt[1], k2.lookAt[1], k3.lookAt[1], t0, k1.t, k2.t, t3, u),
    evalCatmull1D(k0.lookAt[2], k1.lookAt[2], k2.lookAt[2], k3.lookAt[2], t0, k1.t, k2.t, t3, u)
  )
}

function checkWebglSupport(): boolean {
  if (typeof window === "undefined") return false
  try {
    const c = document.createElement("canvas")
    return Boolean(
      window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))
    )
  } catch {
    return false
  }
}

export function HeroCar3D({ scrollContainerRef, activeChapter }: HeroCar3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const bmwPinElsRef = useRef<Array<HTMLDivElement | null>>([])
  const wavePinElsRef = useRef<Array<HTMLDivElement | null>>([])
  const hoveredBmwZoneRef = useRef<string | null>(null)
  const hoveredWavePinRef = useRef<string | null>(null)

  const [hasWebgl] = useState<boolean>(() => checkWebglSupport())
  const [hoveredBmwPinId, setHoveredBmwPinId] = useState<string | null>(null)
  const [hoveredWavePinId, setHoveredWavePinId] = useState<string | null>(null)

  useEffect(() => {
    const activePin = BMW_PINS.find((p) => p.id === hoveredBmwPinId)
    hoveredBmwZoneRef.current = activePin ? activePin.zone : null
  }, [hoveredBmwPinId])

  useEffect(() => {
    hoveredWavePinRef.current = hoveredWavePinId
  }, [hoveredWavePinId])

  useEffect(() => {
    if (!hasWebgl) return
    const canvas = canvasRef.current
    const host = hostRef.current
    if (!canvas || !host) return

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const isMobile = window.innerWidth < 768

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      })
    } catch {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    renderer.setClearColor(0x040736, 1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x040736)
    scene.fog = new THREE.Fog(0x040736, 9.5, 31.0)

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 48 : 37,
      host.clientWidth / Math.max(1, host.clientHeight),
      0.1,
      140
    )

    // Post-processing UnrealBloomPass on desktop WebGL2 with MSAA render target for razor-crisp glowing lines!
    let composer: EffectComposer | null = null
    let renderTarget: THREE.WebGLRenderTarget | null = null
    let bloomPass: UnrealBloomPass | null = null
    const useBloom = !isMobile && !prefersReducedMotion && renderer.capabilities.isWebGL2

    if (useBloom) {
      try {
        renderTarget = new THREE.WebGLRenderTarget(
          Math.max(1, host.clientWidth * dpr),
          Math.max(1, host.clientHeight * dpr),
          {
            type: THREE.HalfFloatType,
            samples: 4,
          }
        )
        composer = new EffectComposer(renderer, renderTarget)
        composer.setPixelRatio(dpr)
        composer.setSize(host.clientWidth, host.clientHeight)
        composer.addPass(new RenderPass(scene, camera))
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(host.clientWidth, host.clientHeight),
          0.34, // refined neon glow: zero white-out blowout on thin CAD lines!
          0.28, // crisp tight halo radius
          0.66 // only bright traveling pulses bloom softly
        )
        composer.addPass(bloomPass)
        composer.addPass(new OutputPass())
      } catch {
        composer = null
      }
    }

    // Build continuous 5-act world of glowing neon lines (Hero tracks -> S-curve -> Waves -> Phone -> Crossroad -> Streams)
    const world = buildContinuousLineWorld(scene, isMobile)

    // Build razor-sharp architectural 3D line-art BMW M5 silhouette immediately (instant render — zero loading flash!)
    const bmwRoot = new THREE.Group()
    scene.add(bmwRoot)
    const bmwLines = buildBmwLineSilhouette(
      isMobile,
      world.materials,
      world.disposables,
      world.bmwZoneMaterials
    )
    bmwRoot.add(bmwLines)

    // Load real bmw-m5.glb strictly as an UNLIT dark depth-occluder (100% Madar truck-5.glb technique!)
    // Zero lights, zero specular glare, zero plastic triangles — ONLY clean hidden-line removal!
    const occluderBaseColor = new THREE.Color(0x040736)
    const occluderHoverColor = new THREE.Color(0x0c1b68)
    const occluderMat = new THREE.MeshBasicMaterial({
      color: occluderBaseColor.clone(),
      polygonOffset: true,
      polygonOffsetFactor: 2.5,
      polygonOffsetUnits: 2.5,
    })
    world.disposables.push(occluderMat)

    const loader = new GLTFLoader()
    let disposed = false
    loader.load(
      "/models/bmw-m5.glb",
      (gltf) => {
        if (disposed) return
        const model = gltf.scene
        const rawBox = new THREE.Box3().setFromObject(model)
        const rawSize = rawBox.getSize(new THREE.Vector3())

        const wrapper = new THREE.Group()
        wrapper.add(model)
        if (rawSize.z > rawSize.x) {
          wrapper.rotation.y = Math.PI / 2
        }

        const targetLen = 4.85
        const maxHorizontal = Math.max(rawSize.x, rawSize.z) || 1
        // 97.5% inner depth-occluder: hides ALL far-side lines cleanly while NEVER clipping near-side CAD curves!
        wrapper.scale.setScalar((targetLen / maxHorizontal) * 0.975)
        wrapper.updateMatrixWorld(true)

        const normBox = new THREE.Box3().setFromObject(wrapper)
        const normCenter = normBox.getCenter(new THREE.Vector3())
        wrapper.position.set(-normCenter.x, -normBox.min.y + 0.015, -normCenter.z)

        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.material = occluderMat
            obj.castShadow = false
            obj.receiveShadow = false
          }
        })

        bmwRoot.add(wrapper)
      },
      undefined,
      () => {
        // Line-art silhouette renders cleanly even if GLB occluder fails to stream
      }
    )

    let targetScroll = 0
    let currentScroll = 0
    let mouseX = 0
    let mouseY = 0
    let smoothMouseX = 0
    let smoothMouseY = 0
    let isVisible = true
    let isTabVisible = !document.hidden
    let rafId = 0
    let lastTime = performance.now()
    let elapsedSec = 0

    const camPos = new THREE.Vector3()
    const camLook = new THREE.Vector3()
    const projVec = new THREE.Vector3()

    const bmwZoneHoverLevel: Record<string, number> = {
      engine: 0,
      brakes: 0,
      tires: 0,
      passport: 0,
      body: 0,
    }
    const wavePinHoverLevel: Record<string, number> = {}

    const computeScrollProgress = () => {
      const container = scrollContainerRef.current
      if (!container) return 0
      const rect = container.getBoundingClientRect()
      const maxScroll = Math.max(1, container.offsetHeight - window.innerHeight)
      return Math.max(0, Math.min(1, -rect.top / maxScroll))
    }

    const onScroll = () => {
      targetScroll = computeScrollProgress()
    }

    const onPointerMove = (e: PointerEvent) => {
      if (isMobile || prefersReducedMotion) return
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2
    }

    const onResize = () => {
      if (!host) return
      const w = host.clientWidth
      const h = Math.max(1, host.clientHeight)
      const nextDpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.75)
      camera.aspect = w / h
      camera.fov = w < 768 ? 48 : 37
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(nextDpr)
      renderer.setSize(w, h, false)
      if (composer) {
        composer.setPixelRatio(nextDpr)
        composer.setSize(w, h)
      }
      if (bloomPass) {
        bloomPass.setSize(w, h)
      }
    }

    const animate = (now: number) => {
      rafId = 0
      if (!isVisible || !isTabVisible) return

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      if (!prefersReducedMotion) {
        elapsedSec += dt
      }

      // Silky camera follow paired with Lenis inertia (zero sluggish double-lag!)
      currentScroll +=
        (targetScroll - currentScroll) * (prefersReducedMotion ? 1 : Math.min(1, dt * 10.5))
      smoothMouseX += (mouseX - smoothMouseX) * Math.min(1, dt * 4.5)
      smoothMouseY += (mouseY - smoothMouseY) * Math.min(1, dt * 4.5)

      const keyframes = host.clientWidth < 768 ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES
      sampleKeyframes(keyframes, currentScroll, camPos, camLook)

      if (!isMobile && !prefersReducedMotion) {
        camPos.x += smoothMouseX * 0.24
        camPos.y -= smoothMouseY * 0.14
      }

      camera.position.copy(camPos)
      camera.lookAt(camLook)

      // 1. Update traveling light pulses across all neon line shaders
      for (let i = 0; i < world.materials.length; i++) {
        world.materials[i].uniforms.uTime.value = elapsedSec
      }

      // 2. Smooth hover glow on BMW contour zones & subtle dark-blue occluder reaction
      const activeBmwZone = hoveredBmwZoneRef.current
      let anyBmwHover = 0
      for (const zone of Object.keys(bmwZoneHoverLevel)) {
        const goal = activeBmwZone === zone ? 1 : 0
        bmwZoneHoverLevel[zone] += (goal - bmwZoneHoverLevel[zone]) * Math.min(1, dt * 9)
        if (bmwZoneHoverLevel[zone] > anyBmwHover) anyBmwHover = bmwZoneHoverLevel[zone]
        const mats = world.bmwZoneMaterials[zone]
        if (mats) {
          for (let m = 0; m < mats.length; m++) {
            mats[m].uniforms.uHover.value = bmwZoneHoverLevel[zone]
          }
        }
      }
      occluderMat.color.copy(occluderBaseColor).lerp(occluderHoverColor, anyBmwHover * 0.55)

      // 3. Gentle breathing on Chapter 01 Gaussian wave curves + hover glow on individual curve pins
      if (!prefersReducedMotion) {
        world.waveGroup.scale.y = 0.94 + Math.sin(elapsedSec * 0.75) * 0.06
      }
      const activeWavePin = hoveredWavePinRef.current
      for (let i = 0; i < world.wavePinAnchors.length; i++) {
        const anchor = world.wavePinAnchors[i]
        const cur = wavePinHoverLevel[anchor.id] ?? 0
        const next = cur + ((activeWavePin === anchor.id ? 1 : 0) - cur) * Math.min(1, dt * 9)
        wavePinHoverLevel[anchor.id] = next
        anchor.material.uniforms.uHover.value = next
      }

      // 4. Sequential scroll reveal of Chapter 03 concentric coral-orange crossroad rings (frame_018!)
      for (let i = 0; i < world.crossroadRings.length; i++) {
        const ringBand = Math.floor(i / 4) // 0, 1, 2
        const start = 0.705 + ringBand * 0.018
        const end = start + 0.038
        const a = THREE.MathUtils.smoothstep(currentScroll, start, end)
        world.crossroadRings[i].uniforms.uAlpha.value = a * 0.92
      }

      // Render frame (with crisp MSAA UnrealBloomPass on desktop!)
      if (composer) {
        composer.render()
      } else {
        renderer.render(scene, camera)
      }

      // 5. Project interactive 3D pins onto viewport coordinates
      const w = host.clientWidth
      const h = host.clientHeight

      // 5A. BMW Hero Pins (visible at t = 0.00..0.075)
      const bmwPinVis = Math.max(0, 1 - THREE.MathUtils.smoothstep(currentScroll, 0.045, 0.085))
      for (let idx = 0; idx < BMW_PINS.length; idx++) {
        const el = bmwPinElsRef.current[idx]
        if (!el) continue
        if (bmwPinVis < 0.02) {
          el.style.opacity = "0"
          el.style.pointerEvents = "none"
          continue
        }
        const p = BMW_PINS[idx]
        projVec.set(p.pos[0], p.pos[1], p.pos[2])
        projVec.project(camera)
        if (projVec.z > 1) {
          el.style.opacity = "0"
          el.style.pointerEvents = "none"
          continue
        }
        const sx = (projVec.x * 0.5 + 0.5) * w
        const sy = (-projVec.y * 0.5 + 0.5) * h
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
        el.style.opacity = bmwPinVis.toFixed(2)
        el.style.pointerEvents = "auto"
      }

      // 5B. Chapter 01 Wave Curve Pins (visible during Chapter 01 Intro beat t = 0.175..0.255, exact frame_009!)
      const wavePinVis =
        THREE.MathUtils.smoothstep(currentScroll, 0.175, 0.20) *
        (1 - THREE.MathUtils.smoothstep(currentScroll, 0.235, 0.26))
      for (let idx = 0; idx < world.wavePinAnchors.length; idx++) {
        const el = wavePinElsRef.current[idx]
        if (!el) continue
        if (wavePinVis < 0.02) {
          el.style.opacity = "0"
          el.style.pointerEvents = "none"
          continue
        }
        const anchor = world.wavePinAnchors[idx]
        projVec.set(
          anchor.point.x,
          anchor.point.y * world.waveGroup.scale.y,
          anchor.point.z
        )
        projVec.project(camera)
        if (projVec.z > 1) {
          el.style.opacity = "0"
          el.style.pointerEvents = "none"
          continue
        }
        const sx = (projVec.x * 0.5 + 0.5) * w
        const sy = (-projVec.y * 0.5 + 0.5) * h
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
        el.style.opacity = wavePinVis.toFixed(2)
        el.style.pointerEvents = "auto"
      }

      rafId = window.requestAnimationFrame(animate)
    }

    const startLoop = () => {
      if (!rafId && isVisible && isTabVisible) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(animate)
      }
    }

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true
        if (isVisible) startLoop()
        else stopLoop()
      },
      { threshold: 0 }
    )
    io.observe(host)

    const onVisChange = () => {
      isTabVisible = !document.hidden
      if (isTabVisible) startLoop()
      else stopLoop()
    }

    const ro = new ResizeObserver(onResize)
    ro.observe(host)

    targetScroll = computeScrollProgress()
    currentScroll = targetScroll
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    document.addEventListener("visibilitychange", onVisChange)

    canvas.style.opacity = "1"
    startLoop()

    return () => {
      disposed = true
      stopLoop()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("visibilitychange", onVisChange)
      world.disposables.forEach((d) => d.dispose())
      composer?.dispose()
      renderTarget?.dispose()
      renderer.dispose()
    }
  }, [hasWebgl, scrollContainerRef])

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden bg-[#040736]">
      {/* Deep cobalt zenith -> midnight abyss atmosphere matching Madar frame_001 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 60% at 52% 0%, rgba(16,44,162,0.52) 0%, rgba(6,13,78,0.18) 54%, rgba(3,5,36,0) 100%)",
        }}
      />

      {/* Full-viewport 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full opacity-0 transition-opacity duration-700"
      />

      {/* Crisp SVG line-art fallback if a headless/legacy browser lacks WebGL */}
      {!hasWebgl && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
        >
          <defs>
            <linearGradient id="fbBlue" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1A6DFF" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#1A6DFF" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="fbCoral" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF4B20" stopOpacity="0.2" />
              <stop offset="55%" stopColor="#FFB84D" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FF4B20" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <path d="M-80 650 Q 480 560 880 570 T 1540 690" fill="none" stroke="url(#fbBlue)" strokeWidth="2.5" />
          <path d="M-80 680 Q 490 585 895 600 T 1540 740" fill="none" stroke="url(#fbCoral)" strokeWidth="2.5" />
          <path d="M-40 760 Q 420 675 780 715 T 1540 860" fill="none" stroke="url(#fbBlue)" strokeWidth="2" />
          <path d="M-40 795 Q 420 710 780 755 T 1540 900" fill="none" stroke="url(#fbCoral)" strokeWidth="2" />
          {/* Clean minimalist BMW fastback line silhouette */}
          <path
            d="M365 515 L435 450 Q555 395 725 398 L855 462 L1025 480 Q1075 495 1085 538 L1075 568 L985 568 M845 568 L535 568 M395 568 L350 558 Z"
            fill="#040736"
            stroke="#2575FF"
            strokeWidth="2.2"
          />
          <path d="M465 455 Q585 415 715 418 L815 465 L455 468 Z" fill="none" stroke="#38BDF8" strokeWidth="1.6" />
          <circle cx="465" cy="565" r="56" fill="#040736" stroke="#2575FF" strokeWidth="2.2" />
          <circle cx="465" cy="565" r="36" fill="none" stroke="#38BDF8" strokeWidth="1.5" />
          <circle cx="915" cy="565" r="56" fill="#040736" stroke="#2575FF" strokeWidth="2.2" />
          <circle cx="915" cy="565" r="36" fill="none" stroke="#FF5A36" strokeWidth="1.5" />
          <path d="M1040 505 L1080 515 L1078 545 L1035 540 Z" fill="none" stroke="#FF5A36" strokeWidth="2.2" />
          <path d="M356 492 L412 496 L406 516 L352 512 Z" fill="none" stroke="#FF5A36" strokeWidth="2.2" />
        </svg>
      )}

      {/* 1. Interactive 3D-Projected Hover Pins on Line-Art BMW M5 (Hero Act) */}
      {hasWebgl && (
        <div className="pointer-events-none absolute inset-0 hidden md:block overflow-hidden z-20">
          {BMW_PINS.map((pin, idx) => {
            const isHovered = hoveredBmwPinId === pin.id
            const popupPosition =
              pin.cardSide === "left"
                ? "right-[calc(100%+24px)] bottom-[calc(100%-8px)]"
                : "left-[calc(100%+24px)] bottom-[calc(100%-8px)]"

            return (
              <div
                key={pin.id}
                ref={(el) => {
                  bmwPinElsRef.current[idx] = el
                }}
                style={{ opacity: 0, pointerEvents: "none" }}
                onMouseEnter={() => setHoveredBmwPinId(pin.id)}
                onMouseLeave={() => setHoveredBmwPinId((cur) => (cur === pin.id ? null : cur))}
                className="group absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
              >
                <div className="relative flex items-center cursor-pointer">
                  <button
                    type="button"
                    onClick={() => setHoveredBmwPinId((cur) => (cur === pin.id ? null : pin.id))}
                    aria-label={`${pin.labelTop} ${pin.labelBottom}`}
                    className={`relative flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#0C1954]/50 backdrop-blur-sm transition-transform duration-300 ${
                      isHovered ? "scale-110 border-white/60 bg-[#172C7A]/70" : "hover:scale-105"
                    }`}
                  >
                    <svg
                      viewBox="0 0 40 40"
                      fill="none"
                      aria-hidden="true"
                      className={`absolute inset-0 h-full w-full transition-transform duration-500 ${
                        isHovered ? "rotate-45" : ""
                      }`}
                    >
                      <path
                        d="M25.05 38.84C28.35 37.95 31.37 36.21 33.79 33.79C36.21 31.37 37.95 28.35 38.84 25.05"
                        stroke="white"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M14.95 1.16C11.65 2.05 8.63 3.79 6.21 6.21C3.79 8.63 2.05 11.65 1.16 14.95"
                        stroke="white"
                        strokeWidth="1.4"
                      />
                    </svg>
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${
                        isHovered
                          ? pin.accent === "coral"
                            ? "bg-[#FF5A36]"
                            : "bg-sky-300"
                          : "bg-white"
                      }`}
                    />
                  </button>

                  <div className="ml-2.5 text-[12px] font-light leading-[1.22] text-white/92 drop-shadow-[0_2px_10px_rgba(3,5,32,0.95)] whitespace-nowrap select-none">
                    <div>{pin.labelTop}</div>
                    <div>{pin.labelBottom}</div>
                  </div>

                  {/* Frosted telemetry card with coral/cyan accent bar */}
                  <div
                    className={`pointer-events-none absolute ${popupPosition} w-[220px] rounded-none border border-white/15 bg-[#0A1754]/80 p-4 backdrop-blur-2xl shadow-[0_18px_42px_rgba(2,5,24,0.6)] transition-all duration-300 ease-out ${
                      isHovered
                        ? "opacity-100 translate-y-0 scale-100"
                        : "opacity-0 translate-y-2 scale-95"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-0 bottom-0 left-0 w-[2px] ${
                        pin.accent === "coral" ? "bg-[#FF5A36]" : "bg-sky-400"
                      }`}
                    />
                    <div className="space-y-3">
                      {pin.rows.map((row) => (
                        <div key={row.caption}>
                          <div className="text-[11px] font-light text-white/55">{row.caption}</div>
                          <div className="mt-0.5 text-[15px] font-normal tracking-tight text-white">
                            {row.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 2. Interactive 3D-Projected Hover Pins Perched Directly on Chapter 01 Wave Peaks (Exact frame_009!) */}
      {hasWebgl && (
        <div className="pointer-events-none absolute inset-0 hidden md:block overflow-hidden z-20">
          {WAVE_PINS_META.map((wp, idx) => {
            const isHovered = hoveredWavePinId === wp.id
            return (
              <div
                key={wp.id}
                ref={(el) => {
                  wavePinElsRef.current[idx] = el
                }}
                style={{ opacity: 0, pointerEvents: "none" }}
                onMouseEnter={() => setHoveredWavePinId(wp.id)}
                onMouseLeave={() => setHoveredWavePinId((cur) => (cur === wp.id ? null : cur))}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
              >
                <div className="relative flex flex-col items-center cursor-pointer">
                  <div
                    className={`mb-2 whitespace-nowrap px-2.5 py-1 text-[11px] font-light tracking-wide transition-all duration-250 ${
                      isHovered
                        ? "border border-white/20 bg-[#0D1E66]/85 text-white backdrop-blur-xl -translate-y-0.5"
                        : "text-white/75"
                    }`}
                  >
                    <span className="font-normal text-white">{wp.labelTop}</span>{" "}
                    <span className="text-sky-300">{wp.labelBottom}</span>
                    {isHovered && (
                      <div className="mt-0.5 font-mono text-[10px] text-[#FF5A36]">{wp.metric}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setHoveredWavePinId((cur) => (cur === wp.id ? null : wp.id))}
                    aria-label={`${wp.labelTop} ${wp.labelBottom}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-300 ${
                      isHovered
                        ? "scale-125 border-white bg-[#FF5A36]/80 shadow-[0_0_24px_rgba(255,90,54,0.8)]"
                        : "border-white/40 bg-[#14256B]/65 backdrop-blur-sm hover:border-white/80"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Exact Madar bottom-left 01 | 04 square translucent chapter badge */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-5 left-5 hidden lg:grid grid-cols-2 items-center border border-white/12 bg-[#142058]/55 backdrop-blur-xl font-mono text-[11px] transition-opacity duration-500 ${
          activeChapter > 0 ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="px-2.5 py-1.5 text-white border-r border-white/12">
          0{activeChapter || 1}
        </div>
        <div className="px-2.5 py-1.5 text-white/45 pt-3">04</div>
      </div>
    </div>
  )
}

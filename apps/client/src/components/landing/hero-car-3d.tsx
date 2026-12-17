import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

interface HeroCar3DProps {
  /** Tall outer container spanning Hero + Statement + 4 Full-Height Wipe Chapters */
  scrollContainerRef: React.RefObject<HTMLElement | null>
  /** Active stage: 0 = Hero BMW, 1 = Statement, 2..5 = Chapters 01..04 */
  activeStage: number
}

interface Pin3DDef {
  id: string
  pos: [number, number, number]
  title: string
  metric: string
  accent: "coral" | "cyan"
}

const BMW_PINS: Pin3DDef[] = [
  {
    id: "engine",
    pos: [1.45, 0.92, 0.25],
    title: "ДВС и регламент ТО",
    metric: "BMW LL-04 · 600 км",
    accent: "coral",
  },
  {
    id: "brakes",
    pos: [1.38, 0.42, 0.96],
    title: "Тормоза и OEM",
    metric: "Brembo · Autodoc",
    accent: "cyan",
  },
  {
    id: "tires",
    pos: [-1.42, 0.42, 0.96],
    title: "Сезонные шины",
    metric: "Протектор 6.8 мм",
    accent: "cyan",
  },
  {
    id: "passport",
    pos: [-0.2, 1.42, 0.0],
    title: "PDF-паспорт и чеки",
    metric: "QR · +15% к цене",
    accent: "coral",
  },
]

interface CameraKeyframe {
  t: number
  pos: [number, number, number]
  lookAt: [number, number, number]
}

// Long cinematic scroll choreography matching Madar's rhythm:
// 0.00 - 0.16: Dramatic BMW M5 Hero 3/4 orbit -> aggressive low front-hood close-up -> side profile
// 0.16 - 0.34: Smooth glide into glowing 3D telemetry spline curves (Statement screen, Ref #3)
// 0.34 - 0.85: Glowing 3D telemetry waves dancing on the left half while right glass slides wipe up (Ref #4 & #5)
// 0.85 - 1.00: Dramatic return of BMW M5 silhouette departing along neon highway streaks
const DESKTOP_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [4.65, 1.48, 4.15], lookAt: [0.1, 0.58, 0.0] },
  { t: 0.1, pos: [3.2, 1.15, 2.75], lookAt: [0.65, 0.56, -0.1] },
  { t: 0.2, pos: [0.25, 1.05, 4.55], lookAt: [0.2, 0.55, 0.0] },
  { t: 0.32, pos: [-2.8, 2.25, 5.8], lookAt: [0.8, 0.65, -0.6] },
  { t: 0.52, pos: [-1.4, 1.65, 6.4], lookAt: [1.65, 0.85, -0.4] },
  { t: 0.72, pos: [0.8, 2.15, 6.1], lookAt: [1.7, 0.85, -0.5] },
  { t: 0.88, pos: [-4.4, 1.45, 3.85], lookAt: [0.5, 0.58, -0.3] },
  { t: 1.0, pos: [-5.3, 1.75, 3.45], lookAt: [0.35, 0.55, -0.2] },
]

const MOBILE_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [5.5, 1.85, 5.2], lookAt: [0.0, 0.55, 0.0] },
  { t: 0.12, pos: [3.9, 1.5, 3.8], lookAt: [0.2, 0.55, 0.0] },
  { t: 0.24, pos: [0.2, 1.35, 5.8], lookAt: [0.0, 0.5, 0.0] },
  { t: 0.45, pos: [-2.0, 2.2, 6.8], lookAt: [0.0, 0.75, 0.0] },
  { t: 0.75, pos: [0.6, 2.3, 6.6], lookAt: [0.0, 0.75, 0.0] },
  { t: 1.0, pos: [-5.2, 1.85, 4.7], lookAt: [0.0, 0.55, 0.0] },
]

function sampleKeyframes(
  keyframes: CameraKeyframe[],
  t: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3
) {
  const clamped = Math.max(0, Math.min(1, t))
  let i = 0
  while (i < keyframes.length - 2 && clamped > keyframes[i + 1].t) {
    i++
  }
  const a = keyframes[i]
  const b = keyframes[i + 1]
  const span = b.t - a.t || 1
  const raw = Math.max(0, Math.min(1, (clamped - a.t) / span))
  const k = raw * raw * (3 - 2 * raw)

  outPos.set(
    a.pos[0] + (b.pos[0] - a.pos[0]) * k,
    a.pos[1] + (b.pos[1] - a.pos[1]) * k,
    a.pos[2] + (b.pos[2] - a.pos[2]) * k
  )
  outLook.set(
    a.lookAt[0] + (b.lookAt[0] - a.lookAt[0]) * k,
    a.lookAt[1] + (b.lookAt[1] - a.lookAt[1]) * k,
    a.lookAt[2] + (b.lookAt[2] - a.lookAt[2]) * k
  )
}

function checkWebglSupport(): boolean {
  if (typeof window === "undefined") return false
  try {
    const c = document.createElement("canvas")
    return Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")))
  } catch {
    return false
  }
}

interface WaveRibbon {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  phase: number
  amp: number
  freq: number
  baseZ: number
  baseY: number
  peakShift: number
}

// Creates Madar's signature flowing 3D glowing multi-color wave curves (Ref #3 & #4)
function buildTelemetryWaves(isMobile: boolean) {
  const waveGroup = new THREE.Group()
  const ribbons: WaveRibbon[] = []
  const configs = [
    { color: 0x38bdf8, radius: 0.022, amp: 1.85, freq: 0.42, z: -0.9, y: 0.1, peak: -1.1, phase: 0.0 },
    { color: 0xff5a36, radius: 0.024, amp: 2.35, freq: 0.36, z: -0.35, y: 0.06, peak: -0.35, phase: 1.1 },
    { color: 0xffb347, radius: 0.022, amp: 1.55, freq: 0.48, z: 0.25, y: 0.04, peak: 0.55, phase: 2.2 },
    { color: 0x60a5fa, radius: 0.018, amp: 2.05, freq: 0.38, z: -1.45, y: 0.08, peak: 0.15, phase: 3.1 },
    { color: 0xfb441a, radius: 0.015, amp: 1.3, freq: 0.52, z: 0.75, y: 0.02, peak: -1.5, phase: 4.3 },
    { color: 0x93c5fd, radius: 0.014, amp: 1.65, freq: 0.44, z: -0.05, y: 0.05, peak: 1.15, phase: 5.0 },
  ]

  const count = isMobile ? 4 : configs.length
  const segs = isMobile ? 48 : 80

  for (let idx = 0; idx < count; idx++) {
    const cfg = configs[idx]
    const pts: THREE.Vector3[] = []
    for (let s = 0; s <= segs; s++) {
      const u = s / segs
      const x = (u - 0.5) * 15
      // Gaussian telemetry mountain peak + sweeping road curve
      const dist = x - cfg.peak
      const bell = Math.exp(-(dist * dist) / 2.2) * cfg.amp
      const y = cfg.y + bell
      const z = cfg.z + Math.sin(u * Math.PI * 2.1 + cfg.phase) * 0.95
      pts.push(new THREE.Vector3(x, y, z))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const geo = new THREE.TubeGeometry(curve, segs, cfg.radius, 6, false)
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.0,
    })
    const mesh = new THREE.Mesh(geo, mat)
    waveGroup.add(mesh)
    ribbons.push({
      mesh,
      mat,
      phase: cfg.phase,
      amp: cfg.amp,
      freq: cfg.freq,
      baseZ: cfg.z,
      baseY: cfg.y,
      peakShift: cfg.peak,
    })
  }

  return { waveGroup, ribbons }
}

export function HeroCar3D({ scrollContainerRef, activeStage }: HeroCar3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const pinElsRef = useRef<Array<HTMLDivElement | null>>([])
  const loaderElRef = useRef<HTMLDivElement>(null)
  const [hasWebgl] = useState<boolean>(() => checkWebglSupport())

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
        antialias: !isMobile,
        alpha: false,
        powerPreference: "default",
      })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5))
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    renderer.setClearColor(0x060a3d, 1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.18

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x060a3d)
    scene.fog = new THREE.FogExp2(0x060a3d, 0.038)

    // Baked studio reflections (PMREM RoomEnvironment) — makes real BMW clearcoat & chrome gleam at 60fps!
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 46 : 36,
      host.clientWidth / Math.max(1, host.clientHeight),
      0.1,
      90
    )

    // Crisp studio lighting (zero shadow maps = 60fps on Intel UHD & mobile)
    scene.add(new THREE.AmbientLight(0x5274c7, 0.85))
    const keyLight = new THREE.DirectionalLight(0xcbe2ff, 2.4)
    keyLight.position.set(6, 9, 7)
    scene.add(keyLight)

    const cyanRim = new THREE.DirectionalLight(0x38bdf8, 2.1)
    cyanRim.position.set(-7, 4, -5)
    scene.add(cyanRim)

    const coralRim = new THREE.PointLight(0xff5a36, 4.5, 14)
    coralRim.position.set(-3.4, 1.3, 1.8)
    scene.add(coralRim)

    // Root container for real BMW M5 3D model
    const bmwAnchor = new THREE.Group()
    scene.add(bmwAnchor)
    let bmwLoaded = false

    // Subtle dark reflective studio floor disc under BMW
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x050930,
      roughness: 0.32,
      metalness: 0.65,
      transparent: true,
      opacity: 0.92,
    })
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(14, 48), floorMat)
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.position.y = -0.005
    scene.add(floorMesh)

    // Subtle precision perspective grid on studio floor
    const grid = new THREE.GridHelper(34, 34, 0x1e3f86, 0x0d1d52)
    grid.position.y = 0.001
    scene.add(grid)

    // Glowing high-speed horizontal light streaks (Ref #2 background streaks shining behind frosted glass!)
    const streakCount = isMobile ? 16 : 34
    const streaks: Array<{ mesh: THREE.Mesh; speed: number; span: number; mat: THREE.MeshBasicMaterial }> = []
    const streakColors = [0x38bdf8, 0xff5a36, 0xffb347, 0x60a5fa]
    for (let i = 0; i < streakCount; i++) {
      const len = 1.6 + (i % 5) * 1.1
      const geo = new THREE.BoxGeometry(len, 0.016, 0.026)
      const mat = new THREE.MeshBasicMaterial({
        color: streakColors[i % streakColors.length],
        transparent: true,
        opacity: 0.62,
      })
      const mesh = new THREE.Mesh(geo, mat)
      const side = i % 2 === 0 ? 1 : -1
      const z = side * (1.5 + ((i * 0.85) % 6.2))
      const x = ((i * 2.4) % 30) - 15
      const y = 0.04 + (i % 4) * 0.14
      mesh.position.set(x, y, z)
      scene.add(mesh)
      streaks.push({ mesh, speed: 5.5 + (i % 4) * 1.8, span: 30, mat })
    }

    // Madar 3D glowing multi-color telemetry wave curves (Ref #3 & #4)
    const { waveGroup, ribbons } = buildTelemetryWaves(isMobile)
    scene.add(waveGroup)

    // Load real 2018 BMW M5 GLB asynchronously
    const loader = new GLTFLoader()
    let disposed = false
    loader.load(
      "/models/bmw-m5.glb",
      (gltf) => {
        if (disposed) return
        const root = gltf.scene

        // Measure raw bounding box to normalize scale & orient car along X axis
        const rawBox = new THREE.Box3().setFromObject(root)
        const rawSize = rawBox.getSize(new THREE.Vector3())

        const wrapper = new THREE.Group()
        wrapper.add(root)

        // Align car length along +X axis
        if (rawSize.z > rawSize.x) {
          wrapper.rotation.y = Math.PI / 2
        }

        const targetLen = 4.85
        const maxHorizontal = Math.max(rawSize.x, rawSize.z) || 1
        const s = targetLen / maxHorizontal
        wrapper.scale.setScalar(s)

        wrapper.updateMatrixWorld(true)
        const normBox = new THREE.Box3().setFromObject(wrapper)
        const normCenter = normBox.getCenter(new THREE.Vector3())
        wrapper.position.set(-normCenter.x, -normBox.min.y, -normCenter.z)

        // Polish PBR materials for dramatic midnight-navy studio reflections & emissive BMW optics
        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return
          const mat = obj.material
          if (!mat) return
          const mats = Array.isArray(mat) ? mat : [mat]
          for (const m of mats) {
            if (!(m instanceof THREE.MeshStandardMaterial)) continue
            const n = (m.name || "").toLowerCase()
            if (n.includes("carpaint") && !n.includes("trim")) {
              // Deep BMW Marina Bay / Midnight Sapphire metallic clearcoat
              m.color.setHex(0x16326e)
              m.metalness = 0.85
              m.roughness = 0.2
              m.envMapIntensity = 1.65
            } else if (n.includes("emis") || n.includes("clear_low")) {
              m.emissive = new THREE.Color(0xbfe7ff)
              m.emissiveIntensity = 1.35
            } else if (n.includes("outerred") || n.includes("lightglass_red")) {
              m.emissive = new THREE.Color(0xff421c)
              m.emissiveIntensity = 1.6
            } else if (n.includes("rim") || n.includes("chrome") || n.includes("nickel")) {
              m.metalness = 0.92
              m.roughness = 0.16
              m.envMapIntensity = 1.6
            } else {
              m.envMapIntensity = 1.15
            }
          }
        })

        bmwAnchor.add(wrapper)
        bmwLoaded = true
        if (loaderElRef.current) {
          loaderElRef.current.style.opacity = "0"
        }
      },
      undefined,
      () => {
        if (loaderElRef.current) {
          loaderElRef.current.style.opacity = "0"
        }
      }
    )

    // Scroll & animation state (zero React state churn during animation!)
    let targetScroll = 0
    let currentScroll = 0
    let mouseX = 0
    let mouseY = 0
    let isVisible = true
    let isTabVisible = !document.hidden
    let rafId = 0
    let lastTime = performance.now()

    const camPos = new THREE.Vector3()
    const camLook = new THREE.Vector3()
    const pinWorld = new THREE.Vector3()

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
      camera.aspect = w / h
      camera.fov = w < 768 ? 46 : 36
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.5))
      renderer.setSize(w, h, false)
    }

    const animate = (now: number) => {
      rafId = 0
      if (!isVisible || !isTabVisible) return

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      currentScroll += (targetScroll - currentScroll) * (prefersReducedMotion ? 1 : Math.min(1, dt * 7.5))

      const keyframes = host.clientWidth < 768 ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES
      sampleKeyframes(keyframes, currentScroll, camPos, camLook)

      if (!isMobile && !prefersReducedMotion) {
        camPos.x += mouseX * 0.24
        camPos.y -= mouseY * 0.12
      }

      camera.position.copy(camPos)
      camera.lookAt(camLook)

      // Act transition math:
      // 0.00..0.24 = BMW Hero & orbit; 0.24..0.82 = Glowing 3D telemetry wave curves; 0.82..1.00 = BMW returns
      const bmwHeroPresence = 1 - THREE.MathUtils.smoothstep(currentScroll, 0.19, 0.29)
      const bmwReturnPresence = THREE.MathUtils.smoothstep(currentScroll, 0.78, 0.88)
      const bmwPresence = Math.max(bmwHeroPresence, bmwReturnPresence)
      const wavePresence =
        THREE.MathUtils.smoothstep(currentScroll, 0.18, 0.3) *
        (1 - THREE.MathUtils.smoothstep(currentScroll, 0.82, 0.94))

      // Move BMW smoothly forward out of frame when transitioning into telemetry waves, then glide back in
      bmwAnchor.visible = bmwLoaded && bmwPresence > 0.02
      if (bmwAnchor.visible) {
        const slideOffset =
          currentScroll < 0.5
            ? (1 - bmwHeroPresence) * 6.5
            : -(1 - bmwReturnPresence) * 5.5
        bmwAnchor.position.set(slideOffset, prefersReducedMotion ? 0 : Math.sin(now * 0.002) * 0.008, 0)
        bmwAnchor.scale.setScalar(0.88 + bmwPresence * 0.12)
      }

      // Grid & floor fade gently when pure waves take center stage
      floorMesh.visible = bmwPresence > 0.05
      floorMat.opacity = 0.92 * bmwPresence
      grid.visible = bmwPresence > 0.05

      // Animate flowing horizontal light streaks (always subtly alive behind frosted glass!)
      if (!prefersReducedMotion) {
        for (const s of streaks) {
          s.mesh.position.x -= dt * s.speed
          if (s.mesh.position.x < -15) s.mesh.position.x += s.span
          s.mat.opacity = 0.28 + bmwPresence * 0.4
        }
        grid.position.x = -((now * 0.0028) % 1)
      }

      // Animate Madar 3D glowing wave ribbons cleanly via rotation/scale breathing (zero buffer reallocation!)
      waveGroup.visible = wavePresence > 0.01
      if (waveGroup.visible) {
        const tSec = now * 0.0006
        for (let idx = 0; idx < ribbons.length; idx++) {
          const r = ribbons[idx]
          r.mat.opacity = wavePresence * (idx < 3 ? 0.92 : 0.62)
          if (!prefersReducedMotion) {
            r.mesh.position.y = Math.sin(tSec * 1.4 + r.phase) * 0.14
            r.mesh.scale.y = 0.78 + Math.sin(tSec + r.phase + currentScroll * 6.0) * 0.28
          }
        }
        waveGroup.rotation.y = (currentScroll - 0.5) * 0.45
      }

      renderer.render(scene, camera)

      // Project BMW 3D pins into screen coordinates during BMW Hero phase (0.00..0.20)
      const w = host.clientWidth
      const h = host.clientHeight
      const pinOpacity = bmwLoaded ? Math.max(0, 1 - THREE.MathUtils.smoothstep(currentScroll, 0.12, 0.2)) : 0
      for (let idx = 0; idx < BMW_PINS.length; idx++) {
        const el = pinElsRef.current[idx]
        if (!el) continue
        if (pinOpacity < 0.02) {
          el.style.opacity = "0"
          continue
        }
        const p = BMW_PINS[idx]
        pinWorld.set(p.pos[0] + bmwAnchor.position.x, p.pos[1], p.pos[2])
        pinWorld.project(camera)
        const sx = (pinWorld.x * 0.5 + 0.5) * w
        const sy = (-pinWorld.y * 0.5 + 0.5) * h
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
        el.style.opacity = pinOpacity.toFixed(2)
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
      envTex.dispose()
      pmrem.dispose()
      floorMat.dispose()
      renderer.dispose()
    }
  }, [hasWebgl, scrollContainerRef])

  const chapterNum = activeStage >= 2 ? Math.min(4, activeStage - 1) : 0

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden bg-[#060A3D]">
      {/* Subtle static deep-midnight horizon glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 72% 48% at 48% 96%, rgba(166,93,180,0.30) 0%, rgba(255,90,54,0.10) 34%, rgba(6,10,61,0) 74%)",
        }}
      />

      {/* Full-viewport 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full opacity-0 transition-opacity duration-700"
      />

      {/* Minimal loading pill while 3D BMW GLB streams in */}
      {hasWebgl && (
        <div
          ref={loaderElRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-500"
        >
          <div className="border border-white/15 bg-[#081042]/70 px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-white/70 backdrop-blur-md">
            Загрузка 3D BMW M5...
          </div>
        </div>
      )}

      {/* 3D-Projected Madar Telemetry Pins (sharp 0px glass labels, zero rounded bubbles!) */}
      {hasWebgl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block overflow-hidden">
          {BMW_PINS.map((pin, idx) => (
            <div
              key={pin.id}
              ref={(el) => {
                pinElsRef.current[idx] = el
              }}
              style={{ opacity: 0 }}
              className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="relative flex items-center">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                    pin.accent === "coral"
                      ? "border-[#FF5A36]/80 bg-[#FF5A36]/15"
                      : "border-sky-400/80 bg-sky-400/15"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      pin.accent === "coral" ? "bg-[#FF5A36]" : "bg-sky-300"
                    }`}
                  />
                </span>
                <div className="ml-2 flex items-center gap-2">
                  <span className="h-px w-7 bg-white/30" />
                  <div className="border border-white/12 bg-[#081042]/65 px-2.5 py-1.5 backdrop-blur-xl">
                    <div className="text-[11px] font-medium text-white whitespace-nowrap">
                      {pin.title}
                    </div>
                    <div className="font-mono text-[10px] text-sky-300 whitespace-nowrap">
                      {pin.metric}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Exact Madar bottom-left 01 / 04 square frosted badge (Ref #4 bottom-left!) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-5 left-5 hidden lg:grid grid-cols-2 items-center border border-white/10 bg-[#142058]/55 backdrop-blur-xl font-mono text-[11px] transition-opacity duration-500 ${
          chapterNum > 0 ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="px-3 py-2 text-white font-semibold">
          {String(Math.max(1, chapterNum)).padStart(2, "0")}
        </span>
        <span className="border-l border-white/10 px-3 py-2 text-white/45">04</span>
      </div>
    </div>
  )
}

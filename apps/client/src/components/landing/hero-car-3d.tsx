import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

interface HeroCar3DProps {
  /** Tall outer container spanning Hero + Statement + 4 Full-Height Wipe Chapters */
  scrollContainerRef: React.RefObject<HTMLElement | null>
  /** Active stage: 0 = Hero BMW, 1 = Statement, 2..5 = Chapters 01..04 */
  activeStage: number
}

interface Pin3DDef {
  id: string
  pos: [number, number, number]
  labelTop: string
  labelBottom: string
  rows: Array<{ caption: string; value: string }>
  accent: "coral" | "cyan"
  cardSide: "left" | "right"
}

const BMW_PINS: Pin3DDef[] = [
  {
    id: "engine",
    pos: [1.35, 0.96, 0.25],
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
    pos: [1.32, 0.42, 0.92],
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
    pos: [-1.38, 0.42, 0.92],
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
    pos: [-0.22, 1.42, 0.0],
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

interface CameraKeyframe {
  t: number
  pos: [number, number, number]
  lookAt: [number, number, number]
}

const DESKTOP_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [4.75, 1.42, 4.25], lookAt: [0.05, 0.56, 0.0] },
  { t: 0.1, pos: [3.3, 1.18, 2.9], lookAt: [0.55, 0.54, -0.08] },
  { t: 0.2, pos: [0.35, 1.08, 4.65], lookAt: [0.15, 0.52, 0.0] },
  { t: 0.32, pos: [-2.75, 2.25, 5.8], lookAt: [0.85, 0.65, -0.6] },
  { t: 0.52, pos: [-1.35, 1.68, 6.4], lookAt: [1.65, 0.85, -0.4] },
  { t: 0.72, pos: [0.8, 2.15, 6.1], lookAt: [1.7, 0.85, -0.5] },
  { t: 0.88, pos: [-4.4, 1.45, 3.85], lookAt: [0.5, 0.56, -0.3] },
  { t: 1.0, pos: [-5.25, 1.72, 3.5], lookAt: [0.35, 0.54, -0.2] },
]

const MOBILE_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [5.5, 1.82, 5.2], lookAt: [0.0, 0.54, 0.0] },
  { t: 0.12, pos: [3.95, 1.48, 3.8], lookAt: [0.2, 0.54, 0.0] },
  { t: 0.24, pos: [0.2, 1.32, 5.8], lookAt: [0.0, 0.5, 0.0] },
  { t: 0.45, pos: [-2.0, 2.2, 6.8], lookAt: [0.0, 0.75, 0.0] },
  { t: 0.75, pos: [0.6, 2.3, 6.6], lookAt: [0.0, 0.75, 0.0] },
  { t: 1.0, pos: [-5.2, 1.85, 4.7], lookAt: [0.0, 0.54, 0.0] },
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

// Soft realistic ground contact shadow under the stationary BMW M5 (grounds all 4 tires firmly — zero floating!)
function createGroundShadowTexture(): THREE.CanvasTexture {
  const size = 512
  const c = document.createElement("canvas")
  c.width = size
  c.height = size
  const ctx = c.getContext("2d")
  if (ctx) {
    ctx.clearRect(0, 0, size, size)
    // Broad soft ambient occlusion chassis shadow
    const grad = ctx.createRadialGradient(size / 2, size / 2, 24, size / 2, size / 2, size * 0.48)
    grad.addColorStop(0, "rgba(1, 3, 18, 0.96)")
    grad.addColorStop(0.52, "rgba(2, 5, 28, 0.72)")
    grad.addColorStop(0.82, "rgba(4, 8, 42, 0.22)")
    grad.addColorStop(1, "rgba(6, 10, 61, 0)")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // 4 tight dark tire-contact shadow spots
    const wheels = [
      [size * 0.24, size * 0.25],
      [size * 0.76, size * 0.25],
      [size * 0.24, size * 0.75],
      [size * 0.76, size * 0.75],
    ]
    for (const [wx, wy] of wheels) {
      const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, 54)
      wg.addColorStop(0, "rgba(0, 1, 10, 0.98)")
      wg.addColorStop(0.6, "rgba(0, 2, 16, 0.55)")
      wg.addColorStop(1, "rgba(0, 2, 16, 0)")
      ctx.fillStyle = wg
      ctx.beginPath()
      ctx.arc(wx, wy, 54, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

interface WaveRibbon {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  phase: number
}

// Madar's iconic glowing multi-color 3D spline wave curves (Ref #3 & #4)
function buildTelemetryWaves(isMobile: boolean) {
  const waveGroup = new THREE.Group()
  const ribbons: WaveRibbon[] = []
  const configs = [
    { color: 0x38bdf8, radius: 0.022, amp: 1.85, z: -0.9, y: 0.1, peak: -1.1, phase: 0.0 },
    { color: 0xff5a36, radius: 0.024, amp: 2.35, z: -0.35, y: 0.06, peak: -0.35, phase: 1.1 },
    { color: 0xffb347, radius: 0.022, amp: 1.55, z: 0.25, y: 0.04, peak: 0.55, phase: 2.2 },
    { color: 0x60a5fa, radius: 0.018, amp: 2.05, z: -1.45, y: 0.08, peak: 0.15, phase: 3.1 },
    { color: 0xfb441a, radius: 0.015, amp: 1.3, z: 0.75, y: 0.02, peak: -1.5, phase: 4.3 },
    { color: 0x93c5fd, radius: 0.014, amp: 1.65, z: -0.05, y: 0.05, peak: 1.15, phase: 5.0 },
  ]

  const count = isMobile ? 4 : configs.length
  const segs = isMobile ? 48 : 80

  for (let idx = 0; idx < count; idx++) {
    const cfg = configs[idx]
    const pts: THREE.Vector3[] = []
    for (let s = 0; s <= segs; s++) {
      const u = s / segs
      const x = (u - 0.5) * 15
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
    ribbons.push({ mesh, mat, phase: cfg.phase })
  }

  return { waveGroup, ribbons }
}

// Static graceful glowing ambient backdrop ribbons behind the parked BMW (NO fake treadmill floor movement!)
function buildStaticHeroLines(isMobile: boolean) {
  const group = new THREE.Group()
  const mats: THREE.MeshBasicMaterial[] = []
  const defs = [
    { color: 0x38bdf8, y: 0.02, z: -1.9, spread: 14, curveZ: -0.9, opacity: 0.55 },
    { color: 0xff5a36, y: 0.03, z: -2.6, spread: 15, curveZ: 0.6, opacity: 0.65 },
    { color: 0xffb347, y: 0.02, z: 2.1, spread: 14, curveZ: 0.8, opacity: 0.45 },
    { color: 0x60a5fa, y: 0.02, z: 2.9, spread: 16, curveZ: -0.7, opacity: 0.35 },
  ]
  const count = isMobile ? 3 : defs.length
  for (let i = 0; i < count; i++) {
    const d = defs[i]
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-d.spread * 0.5, d.y, d.z),
      new THREE.Vector3(-d.spread * 0.16, d.y + 0.01, d.z + d.curveZ * 0.5),
      new THREE.Vector3(d.spread * 0.18, d.y + 0.02, d.z - d.curveZ * 0.4),
      new THREE.Vector3(d.spread * 0.5, d.y, d.z + d.curveZ * 0.3),
    ])
    const geo = new THREE.TubeGeometry(curve, 48, 0.014, 5, false)
    const mat = new THREE.MeshBasicMaterial({
      color: d.color,
      transparent: true,
      opacity: d.opacity,
    })
    mats.push(mat)
    group.add(new THREE.Mesh(geo, mat))
  }
  return { group, mats }
}

export function HeroCar3D({ scrollContainerRef, activeStage }: HeroCar3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const pinElsRef = useRef<Array<HTMLDivElement | null>>([])
  const loaderElRef = useRef<HTMLDivElement>(null)
  const [hasWebgl] = useState<boolean>(() => checkWebglSupport())
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null)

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
    renderer.toneMappingExposure = 1.05

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x060a3d)
    scene.fog = new THREE.FogExp2(0x060a3d, 0.042)

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 46 : 36,
      host.clientWidth / Math.max(1, host.clientHeight),
      0.1,
      90
    )

    // Sculpted dark-midnight studio lighting (NO washed-out gray RoomEnvironment glare on hood!)
    scene.add(new THREE.AmbientLight(0x2a4594, 0.85))
    scene.add(new THREE.HemisphereLight(0x4b74d6, 0x050826, 0.7))

    const keyLight = new THREE.DirectionalLight(0x7fb4ff, 2.2)
    keyLight.position.set(5, 7, 6)
    scene.add(keyLight)

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 2.0)
    rimCyan.position.set(-7, 3.5, -5)
    scene.add(rimCyan)

    const coralRim = new THREE.PointLight(0xff5a36, 4.2, 13)
    coralRim.position.set(-3.2, 1.1, 1.9)
    scene.add(coralRim)

    // Root container for real grounded BMW M5
    const bmwAnchor = new THREE.Group()
    scene.add(bmwAnchor)
    let bmwLoaded = false

    // Soft realistic contact shadow grounded right under the 4 BMW tires (attached to bmwAnchor so it always aligns!)
    const shadowTex = createGroundShadowTexture()
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.9), shadowMat)
    shadowPlane.rotation.x = -Math.PI / 2
    shadowPlane.position.set(0, 0.004, 0)
    bmwAnchor.add(shadowPlane)

    // Subtle static dark floor aura ring under car (NO moving treadmill grid!)
    const heroLines = buildStaticHeroLines(isMobile)
    scene.add(heroLines.group)

    // Madar 3D glowing wave curves for Statement & Chapters (Ref #3 & #4)
    const { waveGroup, ribbons } = buildTelemetryWaves(isMobile)
    scene.add(waveGroup)

    // Load real BMW M5 GLB and stylize in Madar's sleek midnight-navy + glowing blue/coral contour aesthetic!
    const loader = new GLTFLoader()
    let disposed = false
    const edgeDisposables: Array<{ dispose: () => void }> = []

    const contourBlueMat = new THREE.LineBasicMaterial({
      color: 0x3b8eff,
      transparent: true,
      opacity: 0.62,
    })
    const contourCoralMat = new THREE.LineBasicMaterial({
      color: 0xff5a36,
      transparent: true,
      opacity: 0.85,
    })
    edgeDisposables.push(contourBlueMat, contourCoralMat)

    loader.load(
      "/models/bmw-m5.glb",
      (gltf) => {
        if (disposed) return
        const root = gltf.scene

        const rawBox = new THREE.Box3().setFromObject(root)
        const rawSize = rawBox.getSize(new THREE.Vector3())

        const wrapper = new THREE.Group()
        wrapper.add(root)

        if (rawSize.z > rawSize.x) {
          wrapper.rotation.y = Math.PI / 2
        }

        const targetLen = 4.85
        const maxHorizontal = Math.max(rawSize.x, rawSize.z) || 1
        wrapper.scale.setScalar(targetLen / maxHorizontal)

        wrapper.updateMatrixWorld(true)
        const normBox = new THREE.Box3().setFromObject(wrapper)
        const normCenter = normBox.getCenter(new THREE.Vector3())
        // Plant tires flush at y = 0 (slightly -0.015 so contact shadow grips rubber cleanly!)
        wrapper.position.set(-normCenter.x, -normBox.min.y - 0.015, -normCenter.z)

        // Stylize materials into Madar deep-midnight holographic automotive look + crisp edge contours
        const meshesToOutline: Array<{ mesh: THREE.Mesh; coral: boolean }> = []

        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return
          const mat = obj.material
          if (!mat) return
          const mats = Array.isArray(mat) ? mat : [mat]
          let isBodyOrTrim = false
          let isCoralAccent = false

          for (const m of mats) {
            if (!(m instanceof THREE.MeshStandardMaterial)) continue
            const n = (m.name || "").toLowerCase()

            if (n.includes("carpaint") && !n.includes("trim")) {
              // Deep midnight-navy satin body (matches Madar's #08124D sculpted volume without gray washout!)
              m.color.setHex(0x0b1a56)
              m.metalness = 0.52
              m.roughness = 0.42
              isBodyOrTrim = true
            } else if (n.includes("glass")) {
              m.color.setHex(0x060d30)
              m.metalness = 0.75
              m.roughness = 0.18
            } else if (n.includes("emis") || n.includes("clear_low") || n.includes("lightbucket")) {
              m.color.setHex(0xbae6fd)
              m.emissive = new THREE.Color(0x7dd3fc)
              m.emissiveIntensity = 1.65
            } else if (n.includes("outerred") || n.includes("lightglass_red")) {
              m.color.setHex(0xff5a36)
              m.emissive = new THREE.Color(0xff421c)
              m.emissiveIntensity = 2.0
              isCoralAccent = true
            } else if (n.includes("grille") || n.includes("trim") || n.includes("carbon")) {
              m.color.setHex(0x070f38)
              m.metalness = 0.45
              m.roughness = 0.5
              isBodyOrTrim = true
            } else if (n.includes("rim") || n.includes("disk") || n.includes("chrome")) {
              m.color.setHex(0x284d99)
              m.metalness = 0.72
              m.roughness = 0.3
            } else if (n.includes("wheel") || n.includes("rubber")) {
              m.color.setHex(0x060a24)
              m.metalness = 0.15
              m.roughness = 0.82
            } else {
              m.color.setHex(0x08123d)
              m.metalness = 0.35
              m.roughness = 0.55
            }
          }

          if ((isBodyOrTrim || isCoralAccent) && !isMobile) {
            meshesToOutline.push({ mesh: obj, coral: isCoralAccent })
          }
        })

        // Add crisp Madar-style glowing blue & coral wireframe edge contours directly onto the BMW body panels!
        for (const { mesh, coral } of meshesToOutline) {
          if (!mesh.geometry) continue
          const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, coral ? 20 : 28)
          edgeDisposables.push(edgesGeo)
          const lineSeg = new THREE.LineSegments(edgesGeo, coral ? contourCoralMat : contourBlueMat)
          mesh.add(lineSeg)
        }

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
        camPos.x += mouseX * 0.2
        camPos.y -= mouseY * 0.1
      }

      camera.position.copy(camPos)
      camera.lookAt(camLook)

      // Act transitions:
      // 0.00..0.24 = Grounded stationary BMW M5 with smooth camera orbit (NO vertical bobbing, NO sliding floor!)
      // 0.24..0.82 = Glowing 3D telemetry wave curves on left half
      // 0.82..1.00 = BMW M5 silhouette smoothly returns
      const bmwHeroPresence = 1 - THREE.MathUtils.smoothstep(currentScroll, 0.19, 0.29)
      const bmwReturnPresence = THREE.MathUtils.smoothstep(currentScroll, 0.78, 0.88)
      const bmwPresence = Math.max(bmwHeroPresence, bmwReturnPresence)
      const wavePresence =
        THREE.MathUtils.smoothstep(currentScroll, 0.18, 0.3) *
        (1 - THREE.MathUtils.smoothstep(currentScroll, 0.82, 0.94))

      bmwAnchor.visible = bmwLoaded && bmwPresence > 0.02
      if (bmwAnchor.visible) {
        // Stay planted at y=0 (zero floating bounce!); slide gently only during crossfade out/in
        const slideOffset =
          currentScroll < 0.5
            ? (1 - bmwHeroPresence) * 4.5
            : -(1 - bmwReturnPresence) * 4.5
        bmwAnchor.position.set(slideOffset, 0, 0)
        shadowMat.opacity = 0.95 * bmwPresence
        contourBlueMat.opacity = 0.58 * bmwPresence
        contourCoralMat.opacity = 0.85 * bmwPresence
      }

      // Static hero backdrop lines fade gently as telemetry waves take over
      heroLines.group.visible = bmwPresence > 0.04
      for (const m of heroLines.mats) {
        m.opacity = 0.45 * bmwPresence
      }

      // Madar 3D glowing wave ribbons
      waveGroup.visible = wavePresence > 0.01
      if (waveGroup.visible) {
        const tSec = now * 0.00055
        for (let idx = 0; idx < ribbons.length; idx++) {
          const r = ribbons[idx]
          r.mat.opacity = wavePresence * (idx < 3 ? 0.92 : 0.6)
          if (!prefersReducedMotion) {
            r.mesh.position.y = Math.sin(tSec * 1.3 + r.phase) * 0.12
            r.mesh.scale.y = 0.82 + Math.sin(tSec + r.phase + currentScroll * 5.5) * 0.24
          }
        }
        waveGroup.rotation.y = (currentScroll - 0.5) * 0.42
      }

      renderer.render(scene, camera)

      // Project interactive 3D pins onto screen coordinates during BMW Hero phase
      const w = host.clientWidth
      const h = host.clientHeight
      const pinVis = bmwLoaded ? Math.max(0, 1 - THREE.MathUtils.smoothstep(currentScroll, 0.13, 0.21)) : 0
      for (let idx = 0; idx < BMW_PINS.length; idx++) {
        const el = pinElsRef.current[idx]
        if (!el) continue
        if (pinVis < 0.02) {
          el.style.opacity = "0"
          el.style.pointerEvents = "none"
          continue
        }
        const p = BMW_PINS[idx]
        pinWorld.set(p.pos[0] + bmwAnchor.position.x, p.pos[1], p.pos[2])
        pinWorld.project(camera)
        const sx = (pinWorld.x * 0.5 + 0.5) * w
        const sy = (-pinWorld.y * 0.5 + 0.5) * h
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
        el.style.opacity = pinVis.toFixed(2)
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
      shadowTex.dispose()
      shadowMat.dispose()
      edgeDisposables.forEach((d) => d.dispose())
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
            "radial-gradient(ellipse 72% 48% at 48% 96%, rgba(166,93,180,0.28) 0%, rgba(255,90,54,0.09) 34%, rgba(6,10,61,0) 74%)",
        }}
      />

      {/* Full-viewport 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full opacity-0 transition-opacity duration-700"
      />

      {/* Minimal loading pill while BMW GLB streams in */}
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

      {/* Interactive Madar 3D-Projected Hover Pins (Exact Ref #3: split-arc ring + hover frosted telemetry card!) */}
      {hasWebgl && (
        <div className="pointer-events-none absolute inset-0 hidden md:block overflow-hidden z-20">
          {BMW_PINS.map((pin, idx) => {
            const isHovered = hoveredPinId === pin.id
            const popupPosition =
              pin.cardSide === "left"
                ? "right-[calc(100%+26px)] bottom-[calc(100%-8px)]"
                : "left-[calc(100%+26px)] bottom-[calc(100%-8px)]"

            return (
              <div
                key={pin.id}
                ref={(el) => {
                  pinElsRef.current[idx] = el
                }}
                style={{ opacity: 0, pointerEvents: "none" }}
                onMouseEnter={() => setHoveredPinId(pin.id)}
                onMouseLeave={() => setHoveredPinId((cur) => (cur === pin.id ? null : cur))}
                className="group absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
              >
                <div className="relative flex items-center cursor-pointer">
                  {/* Madar 44px translucent circle with crisp white split-arc brackets & center dot */}
                  <button
                    type="button"
                    onClick={() => setHoveredPinId((cur) => (cur === pin.id ? null : pin.id))}
                    aria-label={`${pin.labelTop} ${pin.labelBottom}`}
                    className={`relative flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#12205A]/45 backdrop-blur-sm transition-transform duration-300 ${
                      isHovered ? "scale-110 border-white/50 bg-[#1A2B72]/65" : "hover:scale-105"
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

                  {/* Clean two-line label next to ring (Exact Ref #3: Shipment / Efficiency) */}
                  <div className="ml-2.5 text-[12px] font-light leading-[1.2] text-white/90 drop-shadow-sm whitespace-nowrap select-none">
                    <div>{pin.labelTop}</div>
                    <div>{pin.labelBottom}</div>
                  </div>

                  {/* Interactive Hover Telemetry Card with diagonal leader line & coral left bracket (Exact Ref #3!) */}
                  <div
                    className={`pointer-events-none absolute ${popupPosition} w-[216px] rounded-[2px] border border-white/15 bg-[#101C5C]/76 p-4 backdrop-blur-2xl shadow-[0_18px_42px_rgba(2,5,24,0.55)] transition-all duration-300 ease-out ${
                      isHovered
                        ? "opacity-100 translate-y-0 scale-100"
                        : "opacity-0 translate-y-2 scale-95"
                    }`}
                  >
                    {/* Coral-orange left corner accent bracket */}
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

      {/* Exact Madar bottom-left 01 | 04 square frosted badge */}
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

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"

interface HeroCar3DProps {
  /** Ref to the tall outer scroll container spanning Hero + 4 Chapters */
  scrollContainerRef: React.RefObject<HTMLElement | null>
  /** Active chapter 0 (Hero) .. 4 */
  activeChapter: number
}

interface Pin3DDef {
  id: string
  pos: [number, number, number]
  title: string
  metric: string
  accent: "coral" | "cyan"
  /** Chapters where this pin is prominently highlighted */
  chapters: number[]
}

const PINS_3D: Pin3DDef[] = [
  {
    id: "engine",
    pos: [1.55, 0.86, 0.35],
    title: "ДВС и регламент ТО",
    metric: "Масло 5W-30 · 600 км",
    accent: "coral",
    chapters: [0, 1],
  },
  {
    id: "front-wheel",
    pos: [1.4, 0.42, 0.96],
    title: "Тормоза и OEM",
    metric: "Brembo · Autodoc",
    accent: "cyan",
    chapters: [0, 2],
  },
  {
    id: "rear-wheel",
    pos: [-1.4, 0.42, 0.96],
    title: "Сезонные шины",
    metric: "Протектор 6.8 мм",
    accent: "cyan",
    chapters: [2],
  },
  {
    id: "passport",
    pos: [-0.15, 1.38, 0.0],
    title: "PDF-паспорт авто",
    metric: "QR · +15% к цене",
    accent: "coral",
    chapters: [3, 4],
  },
]

interface CameraKeyframe {
  t: number
  pos: [number, number, number]
  lookAt: [number, number, number]
}

// Desktop camera keyframes (car offset subtly to left on chapters 1..4 so right glass cards breathe)
const DESKTOP_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [4.85, 1.55, 4.35], lookAt: [0.15, 0.55, 0.0] }, // Hero 100vh dramatic 3/4
  { t: 0.25, pos: [3.35, 1.38, 2.75], lookAt: [1.35, 0.58, -0.55] }, // Ch 01 Engine / Ivanych
  { t: 0.52, pos: [0.65, 1.02, 4.35], lookAt: [1.05, 0.46, -0.35] }, // Ch 02 Side / Wheels / Stock
  { t: 0.78, pos: [-2.1, 3.65, 3.95], lookAt: [0.9, 0.35, -0.45] }, // Ch 03 High Isometric X-Ray PDF
  { t: 1.0, pos: [-4.6, 1.65, 3.7], lookAt: [0.55, 0.52, -0.3] }, // Ch 04 Rear 3/4 Departure PWA
]

// Mobile camera keyframes (centered cleanly for narrow 390px viewports)
const MOBILE_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [5.4, 1.9, 5.2], lookAt: [0.0, 0.45, 0.0] },
  { t: 0.25, pos: [4.2, 1.75, 3.8], lookAt: [0.4, 0.55, 0.0] },
  { t: 0.52, pos: [0.5, 1.35, 5.6], lookAt: [0.0, 0.45, 0.0] },
  { t: 0.78, pos: [-2.4, 4.2, 4.8], lookAt: [0.0, 0.35, 0.0] },
  { t: 1.0, pos: [-5.2, 1.95, 4.6], lookAt: [0.0, 0.5, 0.0] },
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
  // Smoothstep easing for silky camera glide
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

function buildSculptedCar(isMobile: boolean) {
  const carGroup = new THREE.Group()
  const wheels: THREE.Group[] = []

  // 1. Main lower fastback body silhouette (side profile extruded across width)
  const bodyShape = new THREE.Shape()
  bodyShape.moveTo(-2.22, 0.38)
  bodyShape.lineTo(-2.12, 0.28)
  bodyShape.lineTo(-1.82, 0.25)
  bodyShape.quadraticCurveTo(-1.4, 0.72, -0.96, 0.25) // rear wheel arch cutout
  bodyShape.lineTo(0.96, 0.25)
  bodyShape.quadraticCurveTo(1.4, 0.72, 1.82, 0.25) // front wheel arch cutout
  bodyShape.lineTo(2.18, 0.29)
  bodyShape.quadraticCurveTo(2.34, 0.44, 2.26, 0.66) // aggressive low front nose
  bodyShape.quadraticCurveTo(1.75, 0.84, 1.05, 0.92) // sculpted long hood
  bodyShape.lineTo(-1.38, 0.98) // beltline
  bodyShape.quadraticCurveTo(-2.02, 0.94, -2.26, 0.76) // fastback tail ducktail
  bodyShape.quadraticCurveTo(-2.32, 0.56, -2.22, 0.38)

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.08,
    bevelSegments: isMobile ? 2 : 4,
    curveSegments: isMobile ? 10 : 18,
  })
  bodyGeo.translate(0, 0, -0.78)

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0e1d52,
    metalness: 0.72,
    roughness: 0.28,
    envMapIntensity: 1.0,
  })
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat)
  carGroup.add(bodyMesh)

  // Glowing cyan contour wireframe on main body (Madar holographic signature!)
  const bodyEdges = new THREE.EdgesGeometry(bodyGeo, 24)
  const bodyWireMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.52,
  })
  const bodyWire = new THREE.LineSegments(bodyEdges, bodyWireMat)
  carGroup.add(bodyWire)

  // 2. Sculpted tapered fastback greenhouse / cabin
  const cabinShape = new THREE.Shape()
  cabinShape.moveTo(-1.55, 0.88)
  cabinShape.quadraticCurveTo(-0.82, 1.36, -0.05, 1.38) // fastback sloping roofline
  cabinShape.quadraticCurveTo(0.55, 1.38, 1.12, 0.88) // raked windshield
  cabinShape.closePath()

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.07,
    bevelSegments: isMobile ? 2 : 3,
    curveSegments: isMobile ? 10 : 16,
  })
  cabinGeo.translate(0, 0, -0.62)

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x071336,
    metalness: 0.9,
    roughness: 0.1,
  })
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat)
  carGroup.add(cabinMesh)

  const cabinEdges = new THREE.EdgesGeometry(cabinGeo, 20)
  const cabinWireMat = new THREE.LineBasicMaterial({
    color: 0x89aeff,
    transparent: true,
    opacity: 0.78,
  })
  const cabinWire = new THREE.LineSegments(cabinEdges, cabinWireMat)
  carGroup.add(cabinWire)

  // 3. Side mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.09, 0.16)
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(mirrorGeo, bodyMat)
    mirror.position.set(0.68, 0.96, side * 0.92)
    carGroup.add(mirror)
  }

  // 4. Glowing LED DRL Headlights + Front Light Cones
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const drlGeo = new THREE.BoxGeometry(0.12, 0.06, 0.42)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const beamGeo = new THREE.ConeGeometry(0.65, 3.2, 16, 1, true)
  beamGeo.rotateZ(Math.PI / 2)

  for (const side of [-1, 1]) {
    const drl = new THREE.Mesh(drlGeo, drlMat)
    drl.position.set(2.26, 0.62, side * 0.58)
    drl.rotation.y = side * -0.22
    carGroup.add(drl)

    const beam = new THREE.Mesh(beamGeo, beamMat)
    beam.position.set(3.85, 0.5, side * 0.58)
    carGroup.add(beam)
  }

  // 5. Full-width Coral-Orange Rear Lightbar (#FF5A36)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 })
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 1.54), tailMat)
  tailBar.position.set(-2.27, 0.72, 0)
  carGroup.add(tailBar)

  // Subtle coral underglow strip under rear diffuser
  const underGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff5a36,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  })
  const underGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.8), underGlowMat)
  underGlow.rotation.x = -Math.PI / 2
  underGlow.position.set(0, 0.02, 0)
  carGroup.add(underGlow)

  // 6. Four 3D Wheels + Glowing Cyan Rims + Coral Brake Calipers
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, isMobile ? 16 : 24)
  tireGeo.rotateX(Math.PI / 2)
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x050819,
    roughness: 0.85,
    metalness: 0.15,
  })
  const rimRingGeo = new THREE.TorusGeometry(0.24, 0.018, 8, isMobile ? 16 : 24)
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const spokeGeo = new THREE.BoxGeometry(0.44, 0.024, 0.02)
  const spokeMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd })
  const caliperGeo = new THREE.BoxGeometry(0.11, 0.14, 0.08)
  const caliperMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 })

  const wheelPositions: Array<[number, number, number]> = [
    [1.4, 0.36, 0.86],
    [1.4, 0.36, -0.86],
    [-1.4, 0.36, 0.86],
    [-1.4, 0.36, -0.86],
  ]

  for (const [wx, wy, wz] of wheelPositions) {
    const wheelHolder = new THREE.Group()
    wheelHolder.position.set(wx, wy, wz)

    // Non-rotating brake caliper
    const caliper = new THREE.Mesh(caliperGeo, caliperMat)
    caliper.position.set(wx > 0 ? -0.14 : 0.14, 0.06, wz > 0 ? 0.04 : -0.04)
    wheelHolder.add(caliper)

    // Rotating tire + rim + spokes
    const spinner = new THREE.Group()
    spinner.add(new THREE.Mesh(tireGeo, tireMat))

    const rim = new THREE.Mesh(rimRingGeo, rimMat)
    rim.position.z = wz > 0 ? 0.125 : -0.125
    spinner.add(rim)

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, spokeMat)
      spoke.rotation.z = (s * Math.PI) / 5
      spoke.position.z = wz > 0 ? 0.12 : -0.12
      spinner.add(spoke)
    }

    wheelHolder.add(spinner)
    carGroup.add(wheelHolder)
    wheels.push(spinner)
  }

  return { carGroup, wheels, bodyWireMat, cabinWireMat }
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

export function HeroCar3D({ scrollContainerRef, activeChapter }: HeroCar3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const pinElsRef = useRef<Array<HTMLDivElement | null>>([])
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
        alpha: true,
        powerPreference: "default",
      })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5))
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    renderer.setClearColor(0x060a3d, 1)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x060a3d, 0.042)

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 48 : 38,
      host.clientWidth / Math.max(1, host.clientHeight),
      0.1,
      80
    )

    // Clean, fast studio 3-point lighting (no expensive shadow maps)
    scene.add(new THREE.AmbientLight(0x4b6cb7, 1.35))
    const keyLight = new THREE.DirectionalLight(0x89aeff, 2.2)
    keyLight.position.set(5, 8, 6)
    scene.add(keyLight)

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 1.8)
    rimCyan.position.set(-6, 4, -5)
    scene.add(rimCyan)

    const accentCoral = new THREE.PointLight(0xff5a36, 3.2, 12)
    accentCoral.position.set(-3.2, 1.2, 1.4)
    scene.add(accentCoral)

    // Build sculpted 3D fastback
    const { carGroup, wheels, bodyWireMat, cabinWireMat } = buildSculptedCar(isMobile)
    scene.add(carGroup)

    // Ground subtle perspective grid
    const grid = new THREE.GridHelper(36, 36, 0x22468a, 0x102259)
    grid.position.y = 0
    scene.add(grid)

    // Madar-style flowing 3D highway light lines (cyan & coral streaks)
    const lineCount = isMobile ? 18 : 36
    const roadLines: Array<{ mesh: THREE.Mesh; speed: number; span: number }> = []
    const cyanLineMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
    })
    const coralLineMat = new THREE.MeshBasicMaterial({
      color: 0xff5a36,
      transparent: true,
      opacity: 0.55,
    })

    for (let i = 0; i < lineCount; i++) {
      const len = 1.2 + (i % 5) * 0.7
      const geo = new THREE.BoxGeometry(len, 0.012, 0.025)
      const isCoral = i % 5 === 0
      const mesh = new THREE.Mesh(geo, isCoral ? coralLineMat : cyanLineMat)
      const laneSide = i % 2 === 0 ? 1 : -1
      const zPos = laneSide * (1.35 + ((i * 0.73) % 7.5))
      const xPos = ((i * 2.17) % 28) - 14
      const yPos = isCoral ? 0.04 + (i % 3) * 0.22 : 0.02
      mesh.position.set(xPos, yPos, zPos)
      scene.add(mesh)
      roadLines.push({ mesh, speed: 4.5 + (i % 4) * 1.4, span: 28 })
    }

    // Lightweight 3D ambient telemetry particles (Points)
    const pCount = isMobile ? 55 : 130
    const pPositions = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 20
      pPositions[i * 3 + 1] = 0.2 + Math.random() * 4.5
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 14
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3))
    const pMat = new THREE.PointsMaterial({
      color: 0x89aeff,
      size: 0.045,
      transparent: true,
      opacity: 0.55,
    })
    const particles = new THREE.Points(pGeo, pMat)
    scene.add(particles)

    // State refs (zero React re-renders during scroll/animation!)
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
      camera.fov = w < 768 ? 48 : 38
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.5))
      renderer.setSize(w, h, false)
    }

    const animate = (now: number) => {
      rafId = 0
      if (!isVisible || !isTabVisible) return

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      // Smoothly damp scroll progress
      currentScroll += (targetScroll - currentScroll) * (prefersReducedMotion ? 1 : Math.min(1, dt * 6.5))

      const keyframes = host.clientWidth < 768 ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES
      sampleKeyframes(keyframes, currentScroll, camPos, camLook)

      // Subtle mouse parallax on desktop
      if (!isMobile && !prefersReducedMotion) {
        camPos.x += mouseX * 0.25
        camPos.y -= mouseY * 0.14
      }

      camera.position.copy(camPos)
      camera.lookAt(camLook)

      // Subtle automotive breathing & wheel rotation + flowing road lines
      if (!prefersReducedMotion) {
        carGroup.position.y = Math.sin(now * 0.0022) * 0.012
        for (const w of wheels) {
          w.rotation.z -= dt * 3.8
        }
        for (const line of roadLines) {
          line.mesh.position.x -= dt * line.speed
          if (line.mesh.position.x < -14) {
            line.mesh.position.x += line.span
          }
        }
        grid.position.x = -((now * 0.0025) % 1)
        particles.rotation.y += dt * 0.025
      }

      // Brighten holographic wireframe edges in Chapter 3 (X-Ray / PDF passport zone)
      const xrayBoost = Math.max(0, 1 - Math.abs(currentScroll - 0.76) * 4.2)
      bodyWireMat.opacity = 0.48 + xrayBoost * 0.45
      cabinWireMat.opacity = 0.72 + xrayBoost * 0.25

      renderer.render(scene, camera)

      // Project 3D pins into screen space directly via DOM transforms (zero React re-renders)
      const w = host.clientWidth
      const h = host.clientHeight
      for (let idx = 0; idx < PINS_3D.length; idx++) {
        const el = pinElsRef.current[idx]
        if (!el) continue
        const p = PINS_3D[idx]
        pinWorld.set(p.pos[0], p.pos[1] + carGroup.position.y, p.pos[2])
        pinWorld.project(camera)
        const sx = (pinWorld.x * 0.5 + 0.5) * w
        const sy = (-pinWorld.y * 0.5 + 0.5) * h
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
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
      stopLoop()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("visibilitychange", onVisChange)
      pGeo.dispose()
      pMat.dispose()
      renderer.dispose()
    }
  }, [hasWebgl, scrollContainerRef])

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden bg-[#060A3D]">
      {/* Subtle static ambient horizon glow behind 3D canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 48% at 50% 94%, rgba(166,93,180,0.34) 0%, rgba(255,90,54,0.12) 34%, rgba(6,10,61,0) 74%)",
        }}
      />

      {/* Full-viewport 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full block opacity-0 transition-opacity duration-700"
      />

      {/* Graceful fallback if WebGL is unavailable on device */}
      {!hasWebgl && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-50">
          <div className="h-64 w-64 rounded-full bg-[#38BDF8]/10 blur-3xl" />
        </div>
      )}

      {/* 3D-Projected Madar Telemetry Pins (desktop & tablet; cleanly hidden on tiny screens where they'd crowd cards) */}
      {hasWebgl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block overflow-hidden">
          {PINS_3D.map((pin, idx) => {
            const highlighted = pin.chapters.includes(activeChapter)
            return (
              <div
                key={pin.id}
                ref={(el) => {
                  pinElsRef.current[idx] = el
                }}
                className={`absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 ${
                  highlighted ? "opacity-100" : "opacity-25"
                }`}
              >
                <div className="relative flex items-center">
                  {/* Madar circular split-ring pin dot */}
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                      pin.accent === "coral"
                        ? "border-[#FF5A36]/80 bg-[#FF5A36]/15"
                        : "border-sky-400/80 bg-sky-400/15"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        pin.accent === "coral" ? "bg-[#FF5A36]" : "bg-sky-300"
                      }`}
                    />
                  </span>

                  {/* Diagonal leader hairline + glass label */}
                  <div className="ml-2 flex items-center gap-2">
                    <span className="h-px w-6 bg-white/30" />
                    <div className="rounded border border-white/15 bg-[#081042]/80 px-2.5 py-1 backdrop-blur-sm">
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
            )
          })}
        </div>
      )}

      {/* Madar bottom-center / bottom-left subtle 01 / 04 chapter counter when inside chapters */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-6 left-6 hidden lg:flex items-baseline gap-2 font-mono text-xs transition-opacity duration-500 ${
          activeChapter > 0 ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="text-white font-semibold">
          {String(Math.max(1, activeChapter)).padStart(2, "0")}
        </span>
        <span className="text-white/30">/</span>
        <span className="text-white/45">04</span>
      </div>
    </div>
  )
}

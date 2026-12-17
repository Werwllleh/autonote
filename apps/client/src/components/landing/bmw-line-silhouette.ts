import * as THREE from "three"

/**
 * Custom GLSL traveling-light-pulse shader tuned for Madar's razor-sharp neon line aesthetic:
 * Crisp thin architectural blue/coral tubes with gentle traveling energy highlights,
 * smooth faded ends, hover brightness response, and seamless deep-navy fog integration.
 */
const LINE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vPulse;
  uniform float uTime;
  uniform float uFreq;
  uniform float uSpeed;
  uniform float uPhase;

  #include <fog_pars_vertex>

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vPulse = smoothstep(-0.55, 0.55, sin(vUv.x * uFreq - uTime * uSpeed + uPhase));
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const LINE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHotColor;
  uniform float uPulseStrength;
  uniform float uAlpha;
  uniform float uHover;
  uniform float uHideEnds;
  varying vec2 vUv;
  varying float vPulse;

  #include <fog_pars_fragment>

  void main() {
    float ends = uHideEnds > 0.5
      ? smoothstep(0.0, 0.07, vUv.x) * smoothstep(1.0, 0.93, vUv.x)
      : 1.0;

    vec3 baseCol = mix(uColor, uHotColor, vPulse * uPulseStrength);
    vec3 finalCol = mix(baseCol, vec3(0.95, 0.97, 1.0) * 1.25, uHover * 0.65);
    float alpha = uAlpha * ends;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(finalCol, alpha);
    #include <fog_fragment>
  }
`

export type NeonPaletteKey = "blue" | "deepBlue" | "cyan" | "coral" | "amber" | "white"

const PALETTE: Record<NeonPaletteKey, { base: number; hot: number }> = {
  blue: { base: 0x1b6eff, hot: 0x60b8ff },
  deepBlue: { base: 0x1348b8, hot: 0x2f82ff },
  cyan: { base: 0x26b0ff, hot: 0xa8e6ff },
  coral: { base: 0xff4b1f, hot: 0xffa042 },
  amber: { base: 0xf97b1e, hot: 0xffd27a },
  white: { base: 0xa6c4ff, hot: 0xebf3ff },
}

export interface NeonSceneHandle {
  materials: THREE.ShaderMaterial[]
  disposables: Array<{ dispose: () => void }>
  bmwZoneMaterials: Record<string, THREE.ShaderMaterial[]>
  wavePinAnchors: Array<{
    id: string
    point: THREE.Vector3
    material: THREE.ShaderMaterial
    labelTop: string
    labelBottom: string
    metric: string
  }>
  crossroadRings: THREE.ShaderMaterial[]
  waveGroup: THREE.Group
}

export function createNeonLineMaterial(
  palette: NeonPaletteKey,
  opts?: {
    freq?: number
    speed?: number
    phase?: number
    pulseStrength?: number
    alpha?: number
    hideEnds?: boolean
    darken?: number
    depthWrite?: boolean
  }
): THREE.ShaderMaterial {
  const colors = PALETTE[palette]
  const darken = opts?.darken ?? 1.0
  const baseColor = new THREE.Color(colors.base).multiplyScalar(darken)
  const hotColor = new THREE.Color(colors.hot).multiplyScalar(darken)

  return new THREE.ShaderMaterial({
    vertexShader: LINE_VERTEX_SHADER,
    fragmentShader: LINE_FRAGMENT_SHADER,
    transparent: true,
    fog: true,
    depthTest: true,
    depthWrite: opts?.depthWrite ?? true,
    blending: THREE.NormalBlending,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uColor: { value: baseColor },
        uHotColor: { value: hotColor },
        uTime: { value: 0 },
        uFreq: { value: opts?.freq ?? 7.0 },
        uSpeed: { value: opts?.speed ?? 1.2 },
        uPhase: { value: opts?.phase ?? 0.0 },
        uPulseStrength: { value: opts?.pulseStrength ?? 0.65 },
        uAlpha: { value: opts?.alpha ?? 1.0 },
        uHover: { value: 0.0 },
        uHideEnds: { value: opts?.hideEnds ? 1.0 : 0.0 },
      },
    ]),
  })
}

function addTubeCurve(
  parent: THREE.Object3D,
  pts: Array<[number, number, number]>,
  radius: number,
  segments: number,
  radialSegments: number,
  mat: THREE.ShaderMaterial,
  disposables: Array<{ dispose: () => void }>,
  closed = false,
  curveType: "centripetal" | "catmullrom" = "centripetal",
  tension = 0.4
): { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3 } {
  const vectors = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const curve = new THREE.CatmullRomCurve3(vectors, closed, curveType, tension)
  const geo = new THREE.TubeGeometry(curve, segments, radius, radialSegments, closed)
  disposables.push(geo)
  const mesh = new THREE.Mesh(geo, mat)
  parent.add(mesh)
  return { mesh, curve }
}

/**
 * Refined glowing highway ribbon + ultra-delicate dark-cobalt ground reflection.
 * Reflection uses NormalBlending + darkened color so Bloom NEVER blows out to white!
 */
function addRoadWithReflection(
  parent: THREE.Object3D,
  pts: Array<[number, number, number]>,
  palette: NeonPaletteKey,
  radius: number,
  segments: number,
  phase: number,
  isMobile: boolean,
  materials: THREE.ShaderMaterial[],
  disposables: Array<{ dispose: () => void }>,
  hideEnds = true,
  withReflection = true
) {
  const mat = createNeonLineMaterial(palette, {
    freq: 6.5,
    speed: 1.45,
    phase,
    pulseStrength: 0.75,
    alpha: 0.94,
    hideEnds,
  })
  materials.push(mat)
  disposables.push(mat)

  const res = addTubeCurve(
    parent,
    pts,
    radius,
    segments,
    isMobile ? 4 : 6,
    mat,
    disposables,
    false,
    "centripetal"
  )

  // Subtle dark-glass floor reflection (never additive white blowout!)
  if (!isMobile && withReflection) {
    const reflPts: Array<[number, number, number]> = pts.map(([x, y, z]) => [x, -y * 0.9 - 0.035, z])
    const reflMat = createNeonLineMaterial(palette, {
      freq: 6.5,
      speed: 1.45,
      phase,
      pulseStrength: 0.35,
      alpha: 0.16,
      darken: 0.42,
      hideEnds,
      depthWrite: false,
    })
    materials.push(reflMat)
    disposables.push(reflMat)
    addTubeCurve(
      parent,
      reflPts,
      radius * 2.4,
      Math.max(24, Math.floor(segments * 0.6)),
      4,
      reflMat,
      disposables,
      false,
      "centripetal"
    )
  }

  return { ...res, mat }
}

function makeRoundedRectPoints(
  cx: number,
  cy: number,
  cz: number,
  w: number,
  l: number,
  r: number,
  cornerSteps = 8
): Array<[number, number, number]> {
  const hw = w * 0.5
  const hl = l * 0.5
  const cr = Math.min(r, hw * 0.85, hl * 0.85)
  const pts: Array<[number, number, number]> = []
  const corners: Array<{ x: number; z: number; a0: number; a1: number }> = [
    { x: hw - cr, z: hl - cr, a0: 0, a1: Math.PI * 0.5 },
    { x: -hw + cr, z: hl - cr, a0: Math.PI * 0.5, a1: Math.PI },
    { x: -hw + cr, z: -hl + cr, a0: Math.PI, a1: Math.PI * 1.5 },
    { x: hw - cr, z: -hl + cr, a0: Math.PI * 1.5, a1: Math.PI * 2 },
  ]
  for (const c of corners) {
    for (let i = 0; i <= cornerSteps; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / cornerSteps
      pts.push([cx + c.x + Math.cos(a) * cr, cy, cz + c.z + Math.sin(a) * cr])
    }
  }
  return pts
}

/**
 * Precision CAD-grade 3D neon line-art silhouette of our BMW M5.
 * Every contour is razor-thin (1.5-2.5px on screen), cleanly connected at every junction,
 * with zero protruding stubs, silky 64-segment circular wheels, and sits cleanly outside
 * the 97.5%-scaled dark unlit bmw-m5.glb depth-occluder so zero near-side lines ever clip!
 */
export function buildBmwLineSilhouette(
  isMobile: boolean,
  materials: THREE.ShaderMaterial[],
  disposables: Array<{ dispose: () => void }>,
  bmwZoneMaterials: Record<string, THREE.ShaderMaterial[]>
): THREE.Group {
  const group = new THREE.Group()
  const radSegs = isMobile ? 4 : 6

  // Razor-thin CAD blueprint radii (matches Madar's ultra-crisp 1.5-2px vehicle wireframe!)
  const rMain = isMobile ? 0.0052 : 0.0038
  const rThin = isMobile ? 0.0038 : 0.0026
  const rAccent = isMobile ? 0.0058 : 0.0044

  const makeZoneMat = (
    zone: string,
    palette: NeonPaletteKey,
    phase: number,
    speed = 0.65,
    pulse = 0.35,
    alpha = 0.94
  ) => {
    const m = createNeonLineMaterial(palette, {
      freq: 4.5,
      speed,
      phase,
      pulseStrength: pulse,
      alpha,
      hideEnds: false,
    })
    materials.push(m)
    disposables.push(m)
    if (!bmwZoneMaterials[zone]) bmwZoneMaterials[zone] = []
    bmwZoneMaterials[zone].push(m)
    return m
  }

  const bodyBlue = makeZoneMat("body", "blue", 0.2, 0.55, 0.28, 0.92)
  const detailBlue = makeZoneMat("body", "deepBlue", 0.9, 0.45, 0.22, 0.8)
  const cabinBlue = makeZoneMat("passport", "blue", 1.1, 0.6, 0.32, 0.94)
  const engineBlue = makeZoneMat("engine", "blue", 1.8, 0.7, 0.36, 0.92)
  const engineCoral = makeZoneMat("engine", "coral", 0.4, 0.95, 0.52, 0.96)
  const trimCoral = makeZoneMat("body", "coral", 1.5, 0.85, 0.45, 0.94)
  const tailCoral = makeZoneMat("passport", "coral", 2.3, 0.9, 0.48, 0.96)
  const frontWheelBlue = makeZoneMat("brakes", "blue", 0.7, 0.65, 0.3, 0.94)
  const frontRimCyan = makeZoneMat("brakes", "cyan", 1.2, 0.75, 0.35, 0.85)
  const frontCaliperCoral = makeZoneMat("brakes", "coral", 1.6, 0.85, 0.4, 0.9)
  const rearWheelBlue = makeZoneMat("tires", "blue", 2.1, 0.65, 0.3, 0.94)
  const rearRimCyan = makeZoneMat("tires", "cyan", 2.7, 0.75, 0.35, 0.85)

  // Shared exact anchor junctions so every curve meets cleanly with ZERO gaps or overshoots!
  const hoodTipX = 2.39
  const hoodTipY = 0.74
  const trunkLipX = -2.41
  const trunkLipY = 1.055

  // 1. Centerline spine (trunk lip -> rear glass -> roof -> windshield -> hood -> nose)
  addTubeCurve(
    group,
    [
      [trunkLipX, trunkLipY, 0],
      [-1.92, 1.135, 0],
      [-1.36, 1.385, 0],
      [-0.62, 1.495, 0],
      [-0.08, 1.472, 0],
      [0.32, 1.392, 0],
      [0.98, 1.032, 0],
      [1.66, 0.962, 0],
      [2.16, 0.86, 0],
      [hoodTipX, hoodTipY, 0],
    ],
    rThin,
    64,
    radSegs,
    detailBlue,
    disposables
  )

  for (const s of [1, -1]) {
    // 2. Smooth continuous roof rail / C-pillar / A-pillar / hood edge / front nose corner
    addTubeCurve(
      group,
      [
        [-2.37, 1.035, s * 0.69],
        [-1.88, 1.115, s * 0.77],
        [-1.35, 1.32, s * 0.68],
        [-0.76, 1.435, s * 0.625],
        [-0.22, 1.45, s * 0.618],
        [0.24, 1.375, s * 0.658],
        [0.84, 1.055, s * 0.785],
        [1.46, 0.96, s * 0.835],
        [2.02, 0.87, s * 0.79],
        [2.34, 0.74, s * 0.56],
      ],
      rMain,
      72,
      radSegs,
      cabinBlue,
      disposables
    )

    // 3. Clean closed BMW Side Window Greenhouse Loop with smooth Hofmeister kink
    addTubeCurve(
      group,
      [
        [0.72, 0.985, s * 0.815],
        [0.52, 1.15, s * 0.735],
        [0.26, 1.34, s * 0.648],
        [-0.24, 1.398, s * 0.625],
        [-0.75, 1.385, s * 0.635],
        [-1.16, 1.28, s * 0.685],
        [-1.31, 1.165, s * 0.74],
        [-1.14, 1.072, s * 0.785],
        [-0.24, 1.035, s * 0.81],
        [0.45, 0.995, s * 0.815],
      ],
      rMain,
      64,
      radSegs,
      cabinBlue,
      disposables,
      true,
      "centripetal"
    )

    // B-pillar & rear quarter window divider (exact top-to-bottom joins inside greenhouse loop!)
    addTubeCurve(
      group,
      [
        [-0.24, 1.035, s * 0.81],
        [-0.24, 1.398, s * 0.625],
      ],
      rThin,
      10,
      radSegs,
      cabinBlue,
      disposables
    )
    addTubeCurve(
      group,
      [
        [-1.06, 1.07, s * 0.785],
        [-1.14, 1.285, s * 0.685],
      ],
      rThin,
      10,
      radSegs,
      cabinBlue,
      disposables
    )

    // 4. Primary BMW Character Shoulder Beltline (smoothly connects rear corner -> headlight outer tip!)
    addTubeCurve(
      group,
      [
        [-2.35, 0.94, s * 0.785],
        [-1.88, 1.01, s * 0.895],
        [-1.32, 1.015, s * 0.93],
        [-0.36, 0.985, s * 0.925],
        [0.58, 0.952, s * 0.92],
        [1.38, 0.915, s * 0.948],
        [1.92, 0.835, s * 0.912],
        [2.26, 0.745, s * 0.74],
      ],
      rMain,
      64,
      radSegs,
      bodyBlue,
      disposables
    )

    // 5. Sculpted Hood Power-Dome Crease (terminates cleanly ON the front hood edge!)
    addTubeCurve(
      group,
      [
        [0.92, 1.035, s * 0.54],
        [1.48, 0.975, s * 0.47],
        [2.0, 0.885, s * 0.41],
        [2.375, 0.74, s * 0.375],
      ],
      rThin,
      32,
      radSegs,
      engineBlue,
      disposables
    )

    // 6. Clean Door Shut-Lines (strictly bounded between rocker y=0.215 and beltline y=0.95..0.985 — ZERO overshoots!)
    addTubeCurve(
      group,
      [
        [0.72, 0.215, s * 0.928],
        [0.74, 0.56, s * 0.94],
        [0.72, 0.948, s * 0.918],
      ],
      rThin,
      16,
      radSegs,
      detailBlue,
      disposables
    )
    addTubeCurve(
      group,
      [
        [-0.24, 0.22, s * 0.928],
        [-0.24, 0.58, s * 0.938],
        [-0.24, 0.982, s * 0.924],
      ],
      rThin,
      16,
      radSegs,
      detailBlue,
      disposables
    )
    addTubeCurve(
      group,
      [
        [-0.94, 0.23, s * 0.932],
        [-0.98, 0.62, s * 0.936],
        [-1.06, 1.008, s * 0.926],
      ],
      rThin,
      16,
      radSegs,
      detailBlue,
      disposables
    )

    // 7. Lower Rocker Sill (clean coral accent joining rear wheel arch bottom -> front wheel arch bottom!)
    addTubeCurve(
      group,
      [
        [-0.92, 0.22, s * 0.938],
        [-0.18, 0.21, s * 0.938],
        [0.52, 0.205, s * 0.938],
        [1.15, 0.20, s * 0.942],
      ],
      rAccent,
      32,
      radSegs,
      trimCoral,
      disposables
    )
    // Lower side sculpted door reflection crease (strictly between wheel arches, zero crossing overhang!)
    addTubeCurve(
      group,
      [
        [-0.88, 0.405, s * 0.945],
        [-0.08, 0.388, s * 0.942],
        [0.72, 0.408, s * 0.944],
        [1.11, 0.432, s * 0.948],
      ],
      rThin,
      28,
      radSegs,
      detailBlue,
      disposables
    )

    // 8. Razor-Smooth 40-Segment Wheel Arch Flares (joining cleanly to rocker & lower bumper skirts!)
    const arches: Array<{
      cx: number
      cy: number
      rx: number
      ry: number
      z: number
      aStart: number
      aEnd: number
      mat: THREE.ShaderMaterial
    }> = [
      {
        cx: 1.577,
        cy: 0.344,
        rx: 0.425,
        ry: 0.415,
        z: s * 0.955,
        aStart: -0.105 * Math.PI,
        aEnd: 1.115 * Math.PI,
        mat: frontWheelBlue,
      },
      {
        cx: -1.35,
        cy: 0.352,
        rx: 0.43,
        ry: 0.42,
        z: s * 0.946,
        aStart: -0.10 * Math.PI,
        aEnd: 1.095 * Math.PI,
        mat: rearWheelBlue,
      },
    ]
    for (const arch of arches) {
      const aPts: Array<[number, number, number]> = []
      const steps = isMobile ? 24 : 38
      for (let i = 0; i <= steps; i++) {
        const ang = arch.aStart + (i / steps) * (arch.aEnd - arch.aStart)
        const ax = arch.cx + Math.cos(ang) * arch.rx
        const ay = Math.max(0.195, arch.cy + Math.sin(ang) * arch.ry)
        aPts.push([ax, ay, arch.z])
      }
      addTubeCurve(group, aPts, rMain, steps, radSegs, arch.mat, disposables)
    }

    // 9. COMPLETE CLOSED REAR FASCIA & BUMPER CONTOUR (fixes awkward floating rear tail!)
    // Rear lower skirt: rear wheel arch -> rear corner
    addTubeCurve(
      group,
      [
        [-1.78, 0.24, s * 0.935],
        [-2.14, 0.285, s * 0.875],
        [-2.38, 0.335, s * 0.725],
      ],
      rAccent,
      20,
      radSegs,
      trimCoral,
      disposables
    )
    // Rear corner vertical fascia sweep connecting rear lower skirt -> taillight -> trunk deck corner!
    addTubeCurve(
      group,
      [
        [-2.38, 0.335, s * 0.725],
        [-2.40, 0.58, s * 0.76],
        [-2.36, 0.84, s * 0.78],
        [-2.37, 1.035, s * 0.69],
      ],
      rMain,
      20,
      radSegs,
      bodyBlue,
      disposables
    )

    // 10. COMPLETE CLOSED FRONT BUMPER & SPLITTER CONTOUR (fixes awkward nose gap!)
    // Front lower splitter: front wheel arch -> nose corner
    addTubeCurve(
      group,
      [
        [2.0, 0.195, s * 0.925],
        [2.26, 0.195, s * 0.80],
        [2.435, 0.20, s * 0.44],
      ],
      rAccent,
      22,
      radSegs,
      engineCoral,
      disposables
    )
    // Front bumper corner sweep connecting front splitter -> side intake -> headlight corner -> hood edge!
    addTubeCurve(
      group,
      [
        [2.435, 0.20, s * 0.44],
        [2.41, 0.38, s * 0.56],
        [2.365, 0.58, s * 0.56],
        [2.34, 0.735, s * 0.56],
      ],
      rThin,
      20,
      radSegs,
      engineBlue,
      disposables
    )
    // Sleek angular M5 front lower air-curtain intake frame (parallel to front splitter)
    addTubeCurve(
      group,
      [
        [2.12, 0.255, s * 0.84],
        [2.34, 0.26, s * 0.565],
        [2.32, 0.375, s * 0.575],
        [2.11, 0.355, s * 0.845],
      ],
      rThin,
      28,
      radSegs,
      engineBlue,
      disposables,
      true,
      "centripetal"
    )

    // 11. RAZOR-CRISP BMW TWIN KIDNEY GRILLE (clean double hexagonal coral-orange nostrils!)
    addTubeCurve(
      group,
      [
        [2.448, 0.695, s * 0.042],
        [2.422, 0.708, s * 0.355],
        [2.392, 0.608, s * 0.415],
        [2.42, 0.51, s * 0.335],
        [2.455, 0.512, s * 0.046],
      ],
      rAccent,
      40,
      radSegs,
      engineCoral,
      disposables,
      true,
      "centripetal"
    )

    // 13. SLEEK BMW LASER HEADLIGHT + TWIN L-SHAPED DRL (clean closed housing!)
    addTubeCurve(
      group,
      [
        [2.34, 0.715, s * 0.455],
        [2.24, 0.755, s * 0.745],
        [1.98, 0.768, s * 0.875],
        [2.08, 0.635, s * 0.85],
        [2.32, 0.62, s * 0.555],
      ],
      rMain,
      36,
      radSegs,
      engineBlue,
      disposables,
      true,
      "centripetal"
    )
    // Iconic double-L BMW DRL signature inside headlight
    addTubeCurve(
      group,
      [
        [2.31, 0.675, s * 0.515],
        [2.285, 0.645, s * 0.61],
        [2.23, 0.66, s * 0.66],
      ],
      rThin * 1.15,
      14,
      radSegs,
      engineCoral,
      disposables
    )
    addTubeCurve(
      group,
      [
        [2.23, 0.66, s * 0.675],
        [2.195, 0.652, s * 0.765],
        [2.13, 0.71, s * 0.825],
      ],
      rThin * 1.15,
      14,
      radSegs,
      engineCoral,
      disposables
    )

    // 14. CLOSED BMW L-SHAPED TAILLIGHT (cleanly anchored to rear fascia!)
    addTubeCurve(
      group,
      [
        [-2.375, 0.87, s * 0.35],
        [-2.355, 0.85, s * 0.745],
        [-2.14, 0.88, s * 0.855],
        [-1.98, 0.965, s * 0.865],
        [-2.24, 0.975, s * 0.77],
        [-2.37, 0.945, s * 0.45],
      ],
      rAccent,
      36,
      radSegs,
      tailCoral,
      disposables,
      true,
      "centripetal"
    )

    // 15. SILKY 64-SEGMENT MULTI-RING BMW M5 ALLOY WHEELS (zero polygonal edges, crisp thin hubs!)
    const wheelSpecs = [
      {
        cx: 1.577,
        cy: 0.344,
        rOuter: 0.344,
        rRim: 0.268,
        rInnerLip: 0.238,
        rHub: 0.056,
        zOut: s * 0.952,
        zIn: s * 0.655,
        tireMat: frontWheelBlue,
        rimMat: frontRimCyan,
        hubMat: frontCaliperCoral,
      },
      {
        cx: -1.35,
        cy: 0.352,
        rOuter: 0.35,
        rRim: 0.272,
        rInnerLip: 0.242,
        rHub: 0.056,
        zOut: s * 0.938,
        zIn: s * 0.625,
        tireMat: rearWheelBlue,
        rimMat: rearRimCyan,
        hubMat: rearRimCyan,
      },
    ]

    const circleSteps = isMobile ? 36 : 64
    for (const w of wheelSpecs) {
      const rings: Array<{ r: number; z: number; m: THREE.ShaderMaterial; thick: number }> = [
        { r: w.rOuter, z: w.zOut, m: w.tireMat, thick: rMain },
        { r: w.rRim, z: w.zOut - s * 0.012, m: w.rimMat, thick: rThin * 1.05 },
        { r: w.rInnerLip, z: w.zOut - s * 0.028, m: detailBlue, thick: rThin * 0.8 },
        { r: w.rHub, z: w.zOut - s * 0.025, m: w.hubMat, thick: rThin * 0.9 },
        { r: w.rOuter * 0.98, z: w.zIn, m: detailBlue, thick: rThin * 0.85 },
      ]
      for (const ring of rings) {
        const cPts: Array<[number, number, number]> = []
        for (let i = 0; i < circleSteps; i++) {
          const a = (i / circleSteps) * Math.PI * 2
          cPts.push([w.cx + Math.cos(a) * ring.r, w.cy + Math.sin(a) * ring.r, ring.z])
        }
        addTubeCurve(group, cPts, ring.thick, circleSteps, 4, ring.m, disposables, true, "centripetal")
      }

      // 5 sleek M5 Y-split twin-spokes (razor-thin!)
      if (!isMobile) {
        for (let k = 0; k < 5; k++) {
          const baseAng = (k / 5) * Math.PI * 2 + 0.25
          for (const dAng of [-0.14, 0.14]) {
            const a0 = baseAng + dAng * 0.45
            const a1 = baseAng + dAng
            addTubeCurve(
              group,
              [
                [w.cx + Math.cos(a0) * w.rHub, w.cy + Math.sin(a0) * w.rHub, w.zOut - s * 0.024],
                [w.cx + Math.cos(a1) * w.rRim, w.cy + Math.sin(a1) * w.rRim, w.zOut - s * 0.014],
              ],
              rThin * 0.72,
              4,
              4,
              w.tireMat,
              disposables
            )
          }
        }
      }
    }
  }

  // 16. Clean Transverse Bridges (windshield, rear glass, hood nose edge, trunk lip, front & rear splitters)
  const crossLines: Array<{
    pts: Array<[number, number, number]>
    mat: THREE.ShaderMaterial
    r: number
  }> = [
    // Windshield top & bottom headers
    {
      pts: [
        [0.24, 1.375, -0.658],
        [0.32, 1.392, 0],
        [0.24, 1.375, 0.658],
      ],
      mat: cabinBlue,
      r: rMain,
    },
    {
      pts: [
        [0.84, 1.055, -0.785],
        [0.98, 1.032, 0],
        [0.84, 1.055, 0.785],
      ],
      mat: cabinBlue,
      r: rThin,
    },
    // Front hood leading edge bridging left & right headlights smoothly over the kidney grilles!
    {
      pts: [
        [2.34, 0.735, -0.56],
        [2.375, 0.74, -0.375],
        [hoodTipX, hoodTipY, 0],
        [2.375, 0.74, 0.375],
        [2.34, 0.735, 0.56],
      ],
      mat: engineBlue,
      r: rMain,
    },
    // Rear window top & trunk lip
    {
      pts: [
        [-1.35, 1.32, -0.68],
        [-1.36, 1.385, 0],
        [-1.35, 1.32, 0.68],
      ],
      mat: cabinBlue,
      r: rMain,
    },
    {
      pts: [
        [-2.37, 1.035, -0.69],
        [trunkLipX, trunkLipY, 0],
        [-2.37, 1.035, 0.69],
      ],
      mat: tailCoral,
      r: rAccent,
    },
    // Front lower splitter & rear lower diffuser bridges
    {
      pts: [
        [2.435, 0.20, -0.44],
        [2.455, 0.20, 0],
        [2.435, 0.20, 0.44],
      ],
      mat: engineCoral,
      r: rAccent,
    },
    {
      pts: [
        [-2.38, 0.335, -0.725],
        [-2.43, 0.32, 0],
        [-2.38, 0.335, 0.725],
      ],
      mat: trimCoral,
      r: rAccent,
    },
  ]
  for (const cl of crossLines) {
    addTubeCurve(group, cl.pts, cl.r, 24, radSegs, cl.mat, disposables)
  }

  return group
}

/**
 * Builds ONE UNBROKEN CONTINUOUS 5-Act 3D world of smooth glowing Madar-style neon lines:
 *   Zone 0 (z ~ 0)    : Sweeping highway tracks framing parked line-art BMW M5
 *   Zone 1 (z -3..-30): Graceful continuous S-curve luminous highway (Statement)
 *   Zone 2 (z ~ -37)  : 8 Soaring 3D Gaussian telemetry waves + 4 live curve pins (Chapter 01)
 *   Zone 3 (z ~ -59)  : 3D Isometric wireframe Smartphone + orbital arc (Chapter 02)
 *   Zone 4 (z ~ -84)  : 4-way Neon X-Crossroad + 12 concentric orange rings (Chapter 03)
 *   Zone 5 (z ~ -108) : 14 Sweeping parallel ascending light streams (Chapter 04)
 * Plus continuous spine highway lines linking EVERY single zone seamlessly so transitions never break!
 */
export function buildContinuousLineWorld(scene: THREE.Scene, isMobile: boolean): NeonSceneHandle {
  const materials: THREE.ShaderMaterial[] = []
  const disposables: Array<{ dispose: () => void }> = []
  const bmwZoneMaterials: Record<string, THREE.ShaderMaterial[]> = {}
  const wavePinAnchors: NeonSceneHandle["wavePinAnchors"] = []
  const crossroadRings: THREE.ShaderMaterial[] = []

  // Refined thin ribbon radii (no bloated white-out bars!)
  const rRoad = isMobile ? 0.013 : 0.0095
  const rThin = isMobile ? 0.0085 : 0.0062

  // =========================================================================
  // ZONE 0 & ZONE 1: HERO SWEEPING TRACKS -> UNBROKEN CONTINUOUS S-CURVE ROAD
  // =========================================================================
  const heroAndRoadGroup = new THREE.Group()
  scene.add(heroAndRoadGroup)

  const heroTrackDefs: Array<{
    pts: Array<[number, number, number]>
    palette: NeonPaletteKey
    phase: number
    r: number
  }> = [
    // Far-side twin highway tracks cleanly behind BMW sweeping smoothly off toward far right
    {
      pts: [
        [-14.0, 0.025, -2.35],
        [-5.2, 0.025, -2.1],
        [0.8, 0.025, -1.85],
        [6.8, 0.025, -1.55],
        [15.5, 0.025, -0.9],
      ],
      palette: "blue",
      phase: 0.0,
      r: rRoad,
    },
    {
      pts: [
        [-14.0, 0.025, -2.65],
        [-5.0, 0.025, -2.4],
        [1.0, 0.025, -2.15],
        [7.0, 0.025, -1.85],
        [15.5, 0.025, -1.2],
      ],
      palette: "coral",
      phase: 1.2,
      r: rRoad,
    },
    // Foreground twin tracks gliding right beneath BMW tires & curving smoothly toward viewer-right
    {
      pts: [
        [-13.0, 0.025, 1.38],
        [-4.5, 0.025, 1.32],
        [1.4, 0.025, 1.26],
        [4.6, 0.025, 1.55],
        [8.0, 0.025, 2.55],
        [14.5, 0.025, 4.2],
      ],
      palette: "cyan",
      phase: 2.1,
      r: rRoad,
    },
    {
      pts: [
        [-13.0, 0.025, 1.66],
        [-4.2, 0.025, 1.6],
        [1.8, 0.025, 1.62],
        [5.2, 0.025, 2.12],
        [8.8, 0.025, 3.25],
        [15.0, 0.025, 5.0],
      ],
      palette: "amber",
      phase: 3.4,
      r: rRoad,
    },
    // Soft wide foreground sweep passing gently behind the bottom-left glass card (frame_005!)
    {
      pts: [
        [-9.8, 0.025, 3.45],
        [-3.2, 0.025, 2.85],
        [1.2, 0.025, 2.7],
        [5.2, 0.025, 3.4],
        [12.5, 0.025, 5.4],
      ],
      palette: "coral",
      phase: 4.5,
      r: rRoad * 1.05,
    },
    {
      pts: [
        [-9.8, 0.025, 3.1],
        [-3.0, 0.025, 2.5],
        [1.4, 0.025, 2.35],
        [5.5, 0.025, 3.05],
        [12.8, 0.025, 4.95],
      ],
      palette: "blue",
      phase: 5.3,
      r: rThin,
    },
  ]

  for (const t of heroTrackDefs) {
    addRoadWithReflection(
      heroAndRoadGroup,
      t.pts,
      t.palette,
      t.r,
      isMobile ? 48 : 80,
      t.phase,
      isMobile,
      materials,
      disposables,
      true,
      true
    )
  }

  // UNBROKEN CONTINUOUS HIGHWAY SPINE flowing smoothly from Hero -> Statement S-curve -> Waves -> Phone -> Crossroad -> Streams!
  const spineLanes: Array<{ dx: number; palette: NeonPaletteKey; phase: number; r: number }> = [
    { dx: -1.45, palette: "blue", phase: 0.3, r: rRoad },
    { dx: -1.12, palette: "coral", phase: 1.4, r: rRoad },
    { dx: -0.78, palette: "cyan", phase: 2.5, r: rThin },
    { dx: 0.85, palette: "cyan", phase: 3.2, r: rRoad },
    { dx: 1.22, palette: "amber", phase: 4.1, r: rRoad },
    { dx: 1.56, palette: "coral", phase: 5.0, r: rThin },
  ]
  for (const lane of spineLanes) {
    // Sweeps off cleanly to the far right past the BMW nose (zero clutter behind hood in Hero!)
    // then loops smoothly into the S-curve Statement highway & straight into Chapter 01 waves!
    const pts: Array<[number, number, number]> = [
      [8.2 + lane.dx * 0.55, 0.025, -1.9],
      [6.4 + lane.dx * 0.75, 0.025, -6.4],
      [-2.6 + lane.dx, 0.025, -13.0],
      [-4.8 + lane.dx, 0.025, -18.5],
      [-1.3 + lane.dx, 0.025, -24.5],
      [0.8 + lane.dx * 0.9, 0.025, -31.5],
      [1.6 + lane.dx * 0.85, 0.025, -45.0],
      [0.4 + lane.dx * 0.8, 0.025, -52.5],
    ]
    addRoadWithReflection(
      heroAndRoadGroup,
      pts,
      lane.palette,
      lane.r,
      isMobile ? 64 : 112,
      lane.phase,
      isMobile,
      materials,
      disposables,
      true,
      true
    )
  }

  // Seamless bridge tracks connecting Phone (z=-65) -> X-Crossroad (z=-76) -> Diagonal Streams (z=-96)
  const bridgeTracks: Array<{ dx: number; palette: NeonPaletteKey; phase: number }> = [
    { dx: -0.8, palette: "cyan", phase: 0.5 },
    { dx: -0.45, palette: "coral", phase: 1.9 },
    { dx: 0.55, palette: "blue", phase: 3.1 },
    { dx: 0.92, palette: "amber", phase: 4.4 },
  ]
  for (const bt of bridgeTracks) {
    addRoadWithReflection(
      heroAndRoadGroup,
      [
        [bt.dx * 1.1, 0.025, -63.0],
        [bt.dx * 1.6 - 1.2, 0.025, -70.5],
        [bt.dx * 1.3, 0.025, -77.5],
      ],
      bt.palette,
      rThin * 1.1,
      isMobile ? 28 : 48,
      bt.phase,
      isMobile,
      materials,
      disposables,
      true,
      false
    )
  }

  // =========================================================================
  // ZONE 2: CHAPTER 01 — SOARING 3D GAUSSIAN TELEMETRY WAVES (frame_009..013)
  // =========================================================================
  const waveGroup = new THREE.Group()
  waveGroup.position.set(0, 0, -37)
  scene.add(waveGroup)

  const waveDefs: Array<{
    palette: NeonPaletteKey
    peakX: number
    amp: number
    sigma: number
    zBase: number
    zCurve: number
    radius: number
    phase: number
    pin?: { id: string; u: number; labelTop: string; labelBottom: string; metric: string }
  }> = [
    {
      palette: "coral",
      peakX: -0.35,
      amp: 4.05,
      sigma: 1.5,
      zBase: -0.8,
      zCurve: 0.75,
      radius: isMobile ? 0.015 : 0.012,
      phase: 0.2,
      pin: {
        id: "wave-oil",
        u: 0.44,
        labelTop: "Допуск масла",
        labelBottom: "BMW LL-04",
        metric: "Замена через 600 км",
      },
    },
    {
      palette: "cyan",
      peakX: -1.55,
      amp: 3.1,
      sigma: 1.8,
      zBase: 0.65,
      zCurve: -0.6,
      radius: isMobile ? 0.014 : 0.0115,
      phase: 1.3,
      pin: {
        id: "wave-odo",
        u: 0.36,
        labelTop: "Одометр",
        labelBottom: "112 450 км",
        metric: "Контроль расхода",
      },
    },
    {
      palette: "amber",
      peakX: 1.15,
      amp: 2.5,
      sigma: 1.55,
      zBase: 1.45,
      zCurve: 0.55,
      radius: isMobile ? 0.013 : 0.0105,
      phase: 2.4,
      pin: {
        id: "wave-oem",
        u: 0.57,
        labelTop: "Подбор OEM",
        labelBottom: "Autodoc 100%",
        metric: "MAHLE · Brembo",
      },
    },
    {
      palette: "blue",
      peakX: 0.72,
      amp: 3.45,
      sigma: 1.4,
      zBase: -1.7,
      zCurve: -0.8,
      radius: isMobile ? 0.014 : 0.011,
      phase: 3.5,
      pin: {
        id: "wave-to",
        u: 0.66,
        labelTop: "Регламент ТО",
        labelBottom: "100+ марок",
        metric: "Иваныч напомнит",
      },
    },
    {
      palette: "coral",
      peakX: -2.45,
      amp: 2.15,
      sigma: 1.5,
      zBase: -0.1,
      zCurve: 0.45,
      radius: rThin,
      phase: 4.4,
    },
    {
      palette: "blue",
      peakX: 2.35,
      amp: 1.85,
      sigma: 1.4,
      zBase: 0.3,
      zCurve: -0.5,
      radius: rThin,
      phase: 5.1,
    },
    {
      palette: "amber",
      peakX: -0.95,
      amp: 2.75,
      sigma: 1.65,
      zBase: 2.1,
      zCurve: -0.35,
      radius: rThin * 1.1,
      phase: 5.8,
    },
    {
      palette: "cyan",
      peakX: 1.75,
      amp: 2.05,
      sigma: 1.7,
      zBase: -2.4,
      zCurve: 0.65,
      radius: rThin,
      phase: 0.9,
    },
  ]

  const waveCount = isMobile ? 5 : waveDefs.length
  const waveSegs = isMobile ? 64 : 112
  for (let i = 0; i < waveCount; i++) {
    const d = waveDefs[i]
    const pts: Array<[number, number, number]> = []
    for (let s = 0; s <= waveSegs; s++) {
      const u = s / waveSegs
      const x = -7.4 + u * 19.2
      const dx = x - d.peakX
      const bell = Math.exp(-(dx * dx) / (2 * d.sigma * d.sigma)) * d.amp
      const tailRipple = Math.sin(u * Math.PI * 2.5 + d.phase) * 0.07 * (1 - u * 0.4)
      const y = 0.08 + bell + Math.max(0, tailRipple)
      const z = d.zBase + Math.sin(u * Math.PI * 1.8 + d.phase) * d.zCurve
      pts.push([x, y, z])
    }
    const mat = createNeonLineMaterial(d.palette, {
      freq: 6.0,
      speed: 1.4,
      phase: d.phase,
      pulseStrength: 0.8,
      alpha: 0.95,
      hideEnds: true,
    })
    materials.push(mat)
    disposables.push(mat)
    const { curve } = addTubeCurve(
      waveGroup,
      pts,
      d.radius,
      waveSegs,
      isMobile ? 4 : 6,
      mat,
      disposables,
      false,
      "centripetal"
    )

    if (d.pin) {
      const worldPt = curve.getPointAt(d.pin.u).add(waveGroup.position)
      wavePinAnchors.push({
        id: d.pin.id,
        point: worldPt,
        material: mat,
        labelTop: d.pin.labelTop,
        labelBottom: d.pin.labelBottom,
        metric: d.pin.metric,
      })
    }
  }

  // Sweeping foreground orange-cyan base highway looping cleanly underneath the waves (frame_009!)
  addRoadWithReflection(
    waveGroup,
    [
      [-9.5, 0.025, 5.2],
      [-2.0, 0.025, 4.4],
      [3.5, 0.025, 3.2],
      [4.2, 0.025, 1.4],
      [0.4, 0.025, -0.8],
      [1.8, 0.025, -13.0],
    ],
    "coral",
    rRoad * 1.15,
    isMobile ? 44 : 76,
    0.7,
    isMobile,
    materials,
    disposables,
    true,
    true
  )

  // =========================================================================
  // ZONE 3: CHAPTER 02 — 3D ISOMETRIC WIREFRAME SMARTPHONE + ORBITAL ARC (frame_014..016)
  // =========================================================================
  const phoneGroup = new THREE.Group()
  phoneGroup.position.set(0, 0, -59)
  phoneGroup.rotation.y = -0.44
  scene.add(phoneGroup)

  const phoneRad = isMobile ? 4 : 6
  const pOrange = createNeonLineMaterial("amber", {
    freq: 5.0,
    speed: 1.25,
    phase: 0.4,
    pulseStrength: 0.72,
    alpha: 0.96,
  })
  const pBlue = createNeonLineMaterial("cyan", {
    freq: 6.0,
    speed: 1.35,
    phase: 1.6,
    pulseStrength: 0.75,
    alpha: 0.94,
  })
  const pWhite = createNeonLineMaterial("white", {
    freq: 4.0,
    speed: 0.9,
    phase: 2.2,
    pulseStrength: 0.45,
    alpha: 0.88,
  })
  materials.push(pOrange, pBlue, pWhite)
  disposables.push(pOrange, pBlue, pWhite)

  addTubeCurve(
    phoneGroup,
    makeRoundedRectPoints(0, 0.24, 0, 2.75, 5.35, 0.42),
    rRoad * 0.95,
    88,
    phoneRad,
    pOrange,
    disposables,
    true,
    "centripetal"
  )
  addTubeCurve(
    phoneGroup,
    makeRoundedRectPoints(0, 0.08, 0, 2.75, 5.35, 0.42),
    rThin * 0.85,
    76,
    phoneRad,
    pBlue,
    disposables,
    true,
    "centripetal"
  )
  addTubeCurve(
    phoneGroup,
    makeRoundedRectPoints(0, 0.25, -1.55, 2.25, 1.38, 0.16, 6),
    rThin * 0.85,
    56,
    phoneRad,
    pOrange,
    disposables,
    true,
    "centripetal"
  )
  addTubeCurve(
    phoneGroup,
    makeRoundedRectPoints(-0.58, 0.25, -0.35, 1.04, 0.68, 0.14, 6),
    rThin * 0.8,
    44,
    phoneRad,
    pWhite,
    disposables,
    true,
    "centripetal"
  )
  addTubeCurve(
    phoneGroup,
    makeRoundedRectPoints(0.58, 0.25, -0.35, 1.04, 0.68, 0.14, 6),
    rThin * 0.8,
    44,
    phoneRad,
    pWhite,
    disposables,
    true,
    "centripetal"
  )
  for (let row = 0; row < 4; row++) {
    const rz = 0.48 + row * 0.48
    addTubeCurve(
      phoneGroup,
      [
        [-1.08, 0.25, rz],
        [1.08, 0.25, rz],
      ],
      rThin * 0.72,
      12,
      4,
      pBlue,
      disposables
    )
  }

  const phoneRoads: Array<{
    pts: Array<[number, number, number]>
    palette: NeonPaletteKey
    phase: number
  }> = [
    {
      pts: [
        [-12.0, 0.03, -1.7],
        [-2.2, 0.03, -1.7],
        [-1.7, 0.03, -2.6],
        [-1.7, 0.03, -13.0],
      ],
      palette: "cyan",
      phase: 0.2,
    },
    {
      pts: [
        [-12.0, 0.03, -1.2],
        [-2.0, 0.03, -1.2],
        [-1.7, 0.03, -0.4],
        [-1.7, 0.03, 12.5],
      ],
      palette: "amber",
      phase: 1.5,
    },
    {
      pts: [
        [12.0, 0.03, 1.7],
        [2.2, 0.03, 1.7],
        [1.7, 0.03, 2.5],
        [1.7, 0.03, 12.5],
      ],
      palette: "amber",
      phase: 2.3,
    },
    {
      pts: [
        [12.0, 0.03, 1.15],
        [2.2, 0.03, 1.15],
        [1.7, 0.03, -0.5],
        [1.7, 0.03, -13.0],
      ],
      palette: "blue",
      phase: 3.6,
    },
    {
      pts: [
        [0, 0.03, 2.7],
        [0, 0.03, 12.5],
      ],
      palette: "cyan",
      phase: 4.2,
    },
    {
      pts: [
        [0.55, 0.03, -2.75],
        [0.55, 0.03, -13.0],
      ],
      palette: "coral",
      phase: 5.0,
    },
  ]
  for (const pr of phoneRoads) {
    addRoadWithReflection(
      phoneGroup,
      pr.pts,
      pr.palette,
      rRoad,
      isMobile ? 40 : 68,
      pr.phase,
      isMobile,
      materials,
      disposables,
      true,
      false
    )
  }

  const arcPts: Array<[number, number, number]> = []
  for (let i = 0; i <= 48; i++) {
    const a = -0.35 * Math.PI + (i / 48) * (1.35 * Math.PI)
    arcPts.push([-4.7 + Math.cos(a) * 2.55, 0.04, 2.1 + Math.sin(a) * 2.55])
  }
  addRoadWithReflection(
    phoneGroup,
    arcPts,
    "cyan",
    rRoad * 0.9,
    56,
    2.9,
    isMobile,
    materials,
    disposables,
    true,
    false
  )

  // =========================================================================
  // ZONE 4: CHAPTER 03 — GLOWING X-CROSSROAD + 12 CONCENTRIC ORANGE RINGS (frame_017..018)
  // =========================================================================
  const crossGroup = new THREE.Group()
  crossGroup.position.set(0, 0, -84)
  scene.add(crossGroup)

  const cornerConfigs: Array<{ sx: number; sz: number }> = [
    { sx: 1, sz: 1 },
    { sx: -1, sz: 1 },
    { sx: 1, sz: -1 },
    { sx: -1, sz: -1 },
  ]
  for (let c = 0; c < cornerConfigs.length; c++) {
    const { sx, sz } = cornerConfigs[c]
    addRoadWithReflection(
      crossGroup,
      [
        [sx * 13.5, 0.04, sz * 7.2],
        [sx * 4.4, 0.04, sz * 2.4],
        [sx * 1.45, 0.04, sz * 1.3],
        [sx * 2.4, 0.04, sz * 4.4],
        [sx * 7.2, 0.04, sz * 13.5],
      ],
      "blue",
      rRoad * 1.05,
      isMobile ? 44 : 76,
      c * 1.1,
      isMobile,
      materials,
      disposables,
      true,
      false
    )
    addRoadWithReflection(
      crossGroup,
      [
        [sx * 13.8, 0.04, sz * 7.8],
        [sx * 4.7, 0.04, sz * 2.8],
        [sx * 1.8, 0.04, sz * 1.65],
        [sx * 2.8, 0.04, sz * 4.7],
        [sx * 7.8, 0.04, sz * 13.8],
      ],
      "coral",
      rRoad,
      isMobile ? 44 : 76,
      c * 1.1 + 0.6,
      isMobile,
      materials,
      disposables,
      true,
      false
    )
    addRoadWithReflection(
      crossGroup,
      [
        [sx * 12.5, 0.04, sz * 10.2],
        [sx * 6.4, 0.04, sz * 5.4],
        [sx * 5.4, 0.04, sz * 6.4],
        [sx * 10.2, 0.04, sz * 12.5],
      ],
      "amber",
      rThin,
      isMobile ? 32 : 52,
      c * 1.4 + 2.0,
      isMobile,
      materials,
      disposables,
      true,
      false
    )
  }

  const ringRadii = [2.6, 4.3, 6.2]
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const rad = ringRadii[ri]
    for (let q = 0; q < 4; q++) {
      const a0 = q * (Math.PI * 0.5) + 0.16
      const a1 = (q + 1) * (Math.PI * 0.5) - 0.16
      const rPts: Array<[number, number, number]> = []
      const steps = isMobile ? 20 : 32
      for (let s = 0; s <= steps; s++) {
        const a = a0 + ((a1 - a0) * s) / steps
        rPts.push([Math.cos(a) * rad, 0.05, Math.sin(a) * rad])
      }
      const rMat = createNeonLineMaterial(ri === 1 ? "amber" : "coral", {
        freq: 4.5,
        speed: 1.15,
        phase: ri * 1.3 + q * 0.7,
        pulseStrength: 0.7,
        alpha: 0.0,
        hideEnds: true,
      })
      materials.push(rMat)
      disposables.push(rMat)
      crossroadRings.push(rMat)
      addTubeCurve(crossGroup, rPts, rThin, steps, 4, rMat, disposables, false, "centripetal")
    }
  }

  // =========================================================================
  // ZONE 5: CHAPTER 04 — 14 SWEEPING PARALLEL ASCENDING LIGHT STREAMS (frame_019..020)
  // =========================================================================
  const streamGroup = new THREE.Group()
  streamGroup.position.set(0, 0, -108)
  scene.add(streamGroup)

  const entryDefs: Array<{ dx: number; palette: NeonPaletteKey; phase: number }> = [
    { dx: -1.15, palette: "blue", phase: 0.0 },
    { dx: -0.92, palette: "coral", phase: 0.8 },
    { dx: 0.92, palette: "cyan", phase: 1.6 },
    { dx: 1.15, palette: "amber", phase: 2.4 },
  ]
  for (const ed of entryDefs) {
    addRoadWithReflection(
      streamGroup,
      [
        [-2.8 + ed.dx, 0.03, 18.0],
        [-0.4 + ed.dx, 0.03, 8.5],
        [2.4 + ed.dx, 0.03, 1.5],
        [4.5 + ed.dx, 0.3, -4.0],
      ],
      ed.palette,
      rRoad * 1.05,
      isMobile ? 40 : 68,
      ed.phase,
      isMobile,
      materials,
      disposables,
      true,
      false
    )
  }

  const streamCount = isMobile ? 8 : 14
  for (let i = 0; i < streamCount; i++) {
    const frac = i / Math.max(1, streamCount - 1)
    const palette: NeonPaletteKey =
      i % 3 === 0 ? "coral" : i % 3 === 1 ? "blue" : i % 2 === 0 ? "amber" : "cyan"
    const spreadY = 0.25 + frac * 6.4
    const spreadZ = -1.5 - frac * 8.5
    const startY = 0.08 + (1 - frac) * 1.1
    const mat = createNeonLineMaterial(palette, {
      freq: 5.5 + (i % 4),
      speed: 1.45 + (i % 3) * 0.22,
      phase: i * 0.65,
      pulseStrength: 0.8,
      alpha: i % 4 === 3 ? 0.55 : 0.92,
      hideEnds: true,
    })
    materials.push(mat)
    disposables.push(mat)
    addTubeCurve(
      streamGroup,
      [
        [-13.5, startY + 0.95, spreadZ + 3.2],
        [-5.2, 0.25 + frac * 0.45, spreadZ + 1.4],
        [1.5, 0.55 + frac * 1.45, spreadZ],
        [8.5, 1.5 + spreadY * 0.62, spreadZ - 1.5],
        [17.0, 2.4 + spreadY * 1.12, spreadZ - 3.0],
      ],
      i % 4 === 3 ? rThin * 0.78 : rRoad * 0.88,
      isMobile ? 48 : 80,
      isMobile ? 4 : 5,
      mat,
      disposables,
      false,
      "centripetal"
    )
  }

  return {
    materials,
    disposables,
    bmwZoneMaterials,
    wavePinAnchors,
    crossroadRings,
    waveGroup,
  }
}

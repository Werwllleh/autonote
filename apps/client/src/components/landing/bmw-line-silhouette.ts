import * as THREE from "three"

/**
 * Custom GLSL traveling-light-pulse shader inspired by Madar's WebGL lines:
 * Razor-crisp glowing neon tubes with smooth traveling energy pulses,
 * faded ends, hover brightness boost, and seamless deep-navy fog integration.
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
      ? smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
      : 1.0;

    vec3 baseCol = mix(uColor, uHotColor, vPulse * uPulseStrength);
    vec3 finalCol = mix(baseCol, vec3(1.0, 0.96, 0.92) * 1.45, uHover * 0.72);
    float alpha = uAlpha * ends;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(finalCol, alpha);
    #include <fog_fragment>
  }
`

export type NeonPaletteKey = "blue" | "cyan" | "coral" | "amber" | "white"

const PALETTE: Record<NeonPaletteKey, { base: number; hot: number }> = {
  blue: { base: 0x1a6dff, hot: 0x7dd3fc },
  cyan: { base: 0x22b8ff, hot: 0xd8f5ff },
  coral: { base: 0xff4b20, hot: 0xffc057 },
  amber: { base: 0xff8c24, hot: 0xffe49e },
  white: { base: 0xc2d8ff, hot: 0xffffff },
}

export interface NeonLineEntry {
  mesh: THREE.Mesh
  material: THREE.ShaderMaterial
  tag?: string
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
    blending?: THREE.Blending
    depthWrite?: boolean
  }
): THREE.ShaderMaterial {
  const colors = PALETTE[palette]
  return new THREE.ShaderMaterial({
    vertexShader: LINE_VERTEX_SHADER,
    fragmentShader: LINE_FRAGMENT_SHADER,
    transparent: true,
    fog: true,
    depthTest: true,
    depthWrite: opts?.depthWrite ?? true,
    blending: opts?.blending ?? THREE.NormalBlending,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uColor: { value: new THREE.Color(colors.base) },
        uHotColor: { value: new THREE.Color(colors.hot) },
        uTime: { value: 0 },
        uFreq: { value: opts?.freq ?? 8.0 },
        uSpeed: { value: opts?.speed ?? 1.4 },
        uPhase: { value: opts?.phase ?? 0.0 },
        uPulseStrength: { value: opts?.pulseStrength ?? 0.85 },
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
  tension = 0.45
): { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3 } {
  const vectors = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const curve = new THREE.CatmullRomCurve3(vectors, closed, "catmullrom", tension)
  const geo = new THREE.TubeGeometry(curve, segments, radius, radialSegments, closed)
  disposables.push(geo)
  const mesh = new THREE.Mesh(geo, mat)
  parent.add(mesh)
  return { mesh, curve }
}

/**
 * Soft wide reflection ribbon sitting slightly below y = 0 under major road tracks
 * to reproduce Madar's subtle glossy dark-floor reflection without heavy reflector render passes.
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
  hideEnds = true
) {
  const mat = createNeonLineMaterial(palette, {
    freq: 7.5,
    speed: 1.75,
    phase,
    pulseStrength: 0.95,
    alpha: 0.96,
    hideEnds,
  })
  materials.push(mat)
  disposables.push(mat)

  const res = addTubeCurve(parent, pts, radius, segments, isMobile ? 4 : 6, mat, disposables, false)

  // Subtle floor mirror glow underneath (zero extra render pass, locked 60fps!)
  if (!isMobile) {
    const reflPts: Array<[number, number, number]> = pts.map(([x, y, z]) => [x, -y * 0.65 - 0.04, z])
    const reflMat = createNeonLineMaterial(palette, {
      freq: 7.5,
      speed: 1.75,
      phase,
      pulseStrength: 0.7,
      alpha: 0.14,
      hideEnds,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    materials.push(reflMat)
    disposables.push(reflMat)
    addTubeCurve(parent, reflPts, radius * 4.2, Math.max(24, Math.floor(segments * 0.6)), 4, reflMat, disposables, false)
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
  cornerSteps = 6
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
 * Builds razor-crisp architectural 3D neon line-art silhouette precision-fitted
 * to the measured coordinates of apps/client/public/models/bmw-m5.glb:
 *   Length X: [-2.425 .. +2.425] (front = +X, rear = -X)
 *   Height Y: [0.000 .. 1.491]
 *   Width  Z: [-0.94  .. +0.94]
 *   Front Axle: x = 1.577, y = 0.344, r = 0.344
 *   Rear  Axle: x = -1.350, y = 0.352, r = 0.350
 */
export function buildBmwLineSilhouette(
  isMobile: boolean,
  materials: THREE.ShaderMaterial[],
  disposables: Array<{ dispose: () => void }>,
  bmwZoneMaterials: Record<string, THREE.ShaderMaterial[]>
): THREE.Group {
  const group = new THREE.Group()
  const radSegs = isMobile ? 4 : 5
  const rMain = isMobile ? 0.011 : 0.0095
  const rThin = isMobile ? 0.0085 : 0.0072
  const rAccent = isMobile ? 0.012 : 0.0105

  const makeZoneMat = (zone: string, palette: NeonPaletteKey, phase: number, speed = 0.9, pulse = 0.55) => {
    const m = createNeonLineMaterial(palette, {
      freq: 5.5,
      speed,
      phase,
      pulseStrength: pulse,
      alpha: 0.96,
      hideEnds: false,
    })
    materials.push(m)
    disposables.push(m)
    if (!bmwZoneMaterials[zone]) bmwZoneMaterials[zone] = []
    bmwZoneMaterials[zone].push(m)
    return m
  }

  const bodyBlue = makeZoneMat("body", "blue", 0.2, 0.7, 0.45)
  const cabinBlue = makeZoneMat("passport", "blue", 1.1, 0.85, 0.55)
  const engineBlue = makeZoneMat("engine", "blue", 2.0, 1.0, 0.65)
  const engineCoral = makeZoneMat("engine", "coral", 0.4, 1.35, 0.85)
  const trimCoral = makeZoneMat("body", "coral", 1.7, 1.15, 0.72)
  const tailCoral = makeZoneMat("passport", "coral", 2.6, 1.2, 0.8)
  const frontWheelBlue = makeZoneMat("brakes", "blue", 0.8, 0.95, 0.55)
  const frontBrakeCoral = makeZoneMat("brakes", "coral", 1.5, 1.3, 0.78)
  const rearWheelBlue = makeZoneMat("tires", "blue", 2.4, 0.95, 0.55)
  const rearWheelCyan = makeZoneMat("tires", "cyan", 3.1, 1.15, 0.65)

  // 1. Centerline spine (fastback roof -> windshield -> hood -> nose)
  addTubeCurve(
    group,
    [
      [-2.43, 1.06, 0],
      [-1.92, 1.14, 0],
      [-1.38, 1.38, 0],
      [-0.65, 1.495, 0],
      [-0.08, 1.47, 0],
      [0.32, 1.39, 0],
      [0.98, 1.03, 0],
      [1.65, 0.965, 0],
      [2.16, 0.865, 0],
      [2.44, 0.745, 0],
    ],
    rThin,
    56,
    radSegs,
    cabinBlue,
    disposables
  )

  // Symmetric left & right side curves (s = +1 right side facing camera, s = -1 far side)
  for (const s of [1, -1]) {
    // 2. Sculpted outer roof arch + A-pillar + C-pillar continuous shoulder line
    addTubeCurve(
      group,
      [
        [-2.39, 1.02, s * 0.68],
        [-1.88, 1.11, s * 0.76],
        [-1.36, 1.31, s * 0.68],
        [-0.78, 1.43, s * 0.625],
        [-0.22, 1.445, s * 0.615],
        [0.24, 1.37, s * 0.655],
        [0.82, 1.06, s * 0.785],
        [1.45, 0.96, s * 0.84],
        [2.04, 0.88, s * 0.81],
        [2.38, 0.73, s * 0.56],
      ],
      rMain,
      64,
      radSegs,
      cabinBlue,
      disposables
    )

    // 3. BMW Side Window Greenhouse Loop with iconic Hofmeister kink!
    addTubeCurve(
      group,
      [
        [0.72, 0.99, s * 0.805],
        [0.28, 1.335, s * 0.645],
        [-0.24, 1.395, s * 0.62],
        [-0.74, 1.38, s * 0.63],
        [-1.18, 1.275, s * 0.68],
        [-1.32, 1.155, s * 0.735], // Hofmeister kink forward bend
        [-1.12, 1.07, s * 0.785],
        [-0.3, 1.035, s * 0.805],
        [0.45, 0.995, s * 0.812],
        [0.72, 0.99, s * 0.805],
      ],
      rMain,
      52,
      radSegs,
      cabinBlue,
      disposables,
      false,
      0.28
    )

    // B-pillar + rear quarter glass vertical divider
    addTubeCurve(
      group,
      [
        [-0.22, 1.035, s * 0.805],
        [-0.24, 1.395, s * 0.625],
      ],
      rThin,
      8,
      radSegs,
      cabinBlue,
      disposables
    )
    addTubeCurve(
      group,
      [
        [-1.04, 1.068, s * 0.785],
        [-1.12, 1.29, s * 0.675],
      ],
      rThin,
      8,
      radSegs,
      cabinBlue,
      disposables
    )

    // 4. Primary BMW Character Shoulder Beltline (taillight -> door crease -> front fender -> headlight)
    addTubeCurve(
      group,
      [
        [-2.35, 0.93, s * 0.79],
        [-1.88, 1.01, s * 0.895],
        [-1.32, 1.015, s * 0.925],
        [-0.4, 0.985, s * 0.92],
        [0.58, 0.955, s * 0.915],
        [1.36, 0.92, s * 0.945],
        [1.92, 0.84, s * 0.91],
        [2.28, 0.73, s * 0.78],
      ],
      rMain,
      56,
      radSegs,
      bodyBlue,
      disposables
    )

    // 5. Sculpted Hood Power-Dome Crease (windshield base -> kidney grille)
    addTubeCurve(
      group,
      [
        [0.92, 1.035, s * 0.56],
        [1.45, 0.975, s * 0.48],
        [1.98, 0.895, s * 0.42],
        [2.37, 0.74, s * 0.38],
      ],
      rThin,
      24,
      radSegs,
      engineBlue,
      disposables
    )

    // 6. Door vertical shut-lines & M5 side gill accent
    addTubeCurve(
      group,
      [
        [0.74, 0.24, s * 0.918],
        [0.76, 0.66, s * 0.935],
        [0.72, 0.96, s * 0.895],
      ],
      rThin,
      14,
      radSegs,
      bodyBlue,
      disposables
    )
    addTubeCurve(
      group,
      [
        [-0.24, 0.23, s * 0.915],
        [-0.24, 0.66, s * 0.93],
        [-0.24, 0.985, s * 0.91],
      ],
      rThin,
      14,
      radSegs,
      bodyBlue,
      disposables
    )

    // 7. Lower Rocker Sill (CORAL-ORANGE signature chassis highlight like Madar's truck rail!)
    addTubeCurve(
      group,
      [
        [-0.9, 0.215, s * 0.93],
        [-0.15, 0.205, s * 0.932],
        [0.55, 0.20, s * 0.932],
        [1.13, 0.195, s * 0.93],
      ],
      rAccent,
      24,
      radSegs,
      trimCoral,
      disposables
    )
    // Lower side body crease just above rocker
    addTubeCurve(
      group,
      [
        [-0.92, 0.39, s * 0.94],
        [0.12, 0.37, s * 0.935],
        [1.12, 0.44, s * 0.945],
      ],
      rThin,
      24,
      radSegs,
      bodyBlue,
      disposables
    )

    // 8. Front & Rear Wheel Arch Flares
    const arches: Array<{ cx: number; cy: number; rx: number; ry: number; z: number; mat: THREE.ShaderMaterial }> = [
      { cx: 1.577, cy: 0.344, rx: 0.415, ry: 0.41, z: s * 0.948, mat: frontWheelBlue },
      { cx: -1.35, cy: 0.352, rx: 0.42, ry: 0.415, z: s * 0.938, mat: rearWheelBlue },
    ]
    for (const arch of arches) {
      const aPts: Array<[number, number, number]> = []
      for (let i = 0; i <= 18; i++) {
        const ang = -0.14 * Math.PI + (i / 18) * (1.28 * Math.PI)
        const ax = arch.cx + Math.cos(ang) * arch.rx
        const ay = Math.max(0.18, arch.cy + Math.sin(ang) * arch.ry)
        aPts.push([ax, ay, arch.z])
      }
      addTubeCurve(group, aPts, rMain, 26, radSegs, arch.mat, disposables)
    }

    // 9. Rear bumper lower skirt & front bumper lower lip (coral accent!)
    addTubeCurve(
      group,
      [
        [-2.39, 0.32, s * 0.72],
        [-2.22, 0.28, s * 0.87],
        [-1.8, 0.25, s * 0.925],
      ],
      rAccent,
      16,
      radSegs,
      trimCoral,
      disposables
    )
    addTubeCurve(
      group,
      [
        [2.02, 0.185, s * 0.91],
        [2.28, 0.185, s * 0.79],
        [2.43, 0.195, s * 0.44],
      ],
      rAccent,
      16,
      radSegs,
      engineCoral,
      disposables
    )

    // 10. Side Mirror Contour Frame
    addTubeCurve(
      group,
      [
        [0.54, 0.99, s * 0.86],
        [0.58, 1.02, s * 1.035],
        [0.54, 1.11, s * 1.03],
        [0.50, 1.06, s * 0.87],
        [0.54, 0.99, s * 0.86],
      ],
      rThin,
      18,
      radSegs,
      bodyBlue,
      disposables
    )

    // 11. BMW SIGNATURE TWIN KIDNEY GRILLE (Glowing Coral-Orange!)
    addTubeCurve(
      group,
      [
        [2.425, 0.695, s * 0.04],
        [2.415, 0.705, s * 0.38],
        [2.375, 0.61, s * 0.43],
        [2.405, 0.505, s * 0.35],
        [2.435, 0.51, s * 0.045],
        [2.425, 0.695, s * 0.04],
      ],
      rAccent,
      24,
      radSegs,
      engineCoral,
      disposables,
      false,
      0.22
    )

    // 12. BMW ANGEL-EYE HEADLIGHT + DRL SIGNATURE (Coral + Crisp White-Blue)
    addTubeCurve(
      group,
      [
        [2.34, 0.71, s * 0.45],
        [2.24, 0.755, s * 0.74],
        [1.98, 0.77, s * 0.86],
        [2.08, 0.63, s * 0.84],
        [2.31, 0.615, s * 0.56],
        [2.34, 0.71, s * 0.45],
      ],
      rMain,
      24,
      radSegs,
      engineBlue,
      disposables,
      false,
      0.25
    )
    // Iconic BMW double-L DRL accent inside headlight
    addTubeCurve(
      group,
      [
        [2.31, 0.665, s * 0.52],
        [2.29, 0.635, s * 0.63],
        [2.22, 0.645, s * 0.74],
        [2.16, 0.695, s * 0.79],
      ],
      rAccent,
      16,
      radSegs,
      engineCoral,
      disposables
    )

    // 13. BMW SIGNATURE L-SHAPED TAILLIGHTS (Glowing Coral-Orange!)
    addTubeCurve(
      group,
      [
        [-2.37, 0.86, s * 0.36],
        [-2.34, 0.835, s * 0.75],
        [-2.14, 0.87, s * 0.84],
        [-1.96, 0.965, s * 0.855],
        [-2.24, 0.98, s * 0.77],
        [-2.35, 0.955, s * 0.48],
      ],
      rAccent,
      24,
      radSegs,
      tailCoral,
      disposables,
      false,
      0.22
    )

    // 14. CONCENTRIC MULTI-RING WHEELS (Exact Madar multi-ring look!)
    const wheelSpecs = [
      { cx: 1.577, cy: 0.344, rOuter: 0.344, rRim: 0.265, rHub: 0.088, zOut: s * 0.945, zIn: s * 0.655, mat: frontWheelBlue, brakeMat: frontBrakeCoral },
      { cx: -1.35, cy: 0.352, rOuter: 0.35, rRim: 0.268, rHub: 0.088, zOut: s * 0.93, zIn: s * 0.625, mat: rearWheelBlue, brakeMat: rearWheelCyan },
    ]
    for (const w of wheelSpecs) {
      const rings: Array<{ r: number; z: number; m: THREE.ShaderMaterial; thick: number }> = [
        { r: w.rOuter, z: w.zOut, m: w.mat, thick: rMain },
        { r: w.rRim, z: w.zOut - s * 0.015, m: w.mat, thick: rThin },
        { r: w.rHub, z: w.zOut - s * 0.03, m: w.brakeMat, thick: rThin },
        { r: w.rOuter * 0.98, z: w.zIn, m: w.mat, thick: rThin },
      ]
      for (const ring of rings) {
        const cPts: Array<[number, number, number]> = []
        const steps = isMobile ? 20 : 28
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2
          cPts.push([w.cx + Math.cos(a) * ring.r, w.cy + Math.sin(a) * ring.r, ring.z])
        }
        addTubeCurve(group, cPts, ring.thick, steps, 4, ring.m, disposables, true)
      }
      // 5 clean M-spoke radial lines on the outer face
      if (!isMobile) {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + 0.3
          addTubeCurve(
            group,
            [
              [w.cx + Math.cos(a) * w.rHub, w.cy + Math.sin(a) * w.rHub, w.zOut - s * 0.025],
              [w.cx + Math.cos(a) * w.rRim, w.cy + Math.sin(a) * w.rRim, w.zOut - s * 0.015],
            ],
            rThin * 0.8,
            4,
            4,
            w.mat,
            disposables
          )
        }
      }
    }
  }

  // 15. Transverse front & rear horizontal frame lines (windshield, rear glass, trunk lip, front splitter)
  const crossLines: Array<{ pts: Array<[number, number, number]>; mat: THREE.ShaderMaterial; r: number }> = [
    // Windshield top & bottom headers
    {
      pts: [[0.24, 1.37, -0.655], [0.32, 1.39, 0], [0.24, 1.37, 0.655]],
      mat: cabinBlue,
      r: rMain,
    },
    {
      pts: [[0.82, 1.06, -0.785], [0.98, 1.03, 0], [0.82, 1.06, 0.785]],
      mat: cabinBlue,
      r: rThin,
    },
    // Rear window top & trunk deck edge
    {
      pts: [[-1.36, 1.31, -0.68], [-1.38, 1.38, 0], [-1.36, 1.31, 0.68]],
      mat: cabinBlue,
      r: rMain,
    },
    {
      pts: [[-2.39, 1.02, -0.68], [-2.43, 1.06, 0], [-2.39, 1.02, 0.68]],
      mat: tailCoral,
      r: rAccent,
    },
    // Front bumper lower splitter bridge
    {
      pts: [[2.43, 0.195, -0.44], [2.46, 0.195, 0], [2.43, 0.195, 0.44]],
      mat: engineCoral,
      r: rAccent,
    },
    // Rear lower diffuser bridge
    {
      pts: [[-2.39, 0.32, -0.72], [-2.44, 0.30, 0], [-2.39, 0.32, 0.72]],
      mat: trimCoral,
      r: rMain,
    },
  ]
  for (const cl of crossLines) {
    addTubeCurve(group, cl.pts, cl.r, 16, radSegs, cl.mat, disposables)
  }

  return group
}

/**
 * Builds the full continuous 5-Act 3D world of glowing Madar-style neon lines:
 *   Zone 0 (z ~ 0)    : Sweeping highway tracks around parked BMW M5
 *   Zone 1 (z -8..-26): Graceful S-curve luminous highway (Statement)
 *   Zone 2 (z ~ -36)  : 8 Soaring 3D Gaussian telemetry waves + 4 interactive curve pins (Chapter 01)
 *   Zone 3 (z ~ -58)  : 3D Isometric wireframe Smartphone / Garage Terminal + orbital arc (Chapter 02)
 *   Zone 4 (z ~ -82)  : 4-way Neon X-Crossroad + 12 scroll-revealing concentric orange rings (Chapter 03)
 *   Zone 5 (z ~ -108) : 14 High-speed ascending parallel blue & orange light streams (Chapter 04)
 */
export function buildContinuousLineWorld(scene: THREE.Scene, isMobile: boolean): NeonSceneHandle {
  const materials: THREE.ShaderMaterial[] = []
  const disposables: Array<{ dispose: () => void }> = []
  const bmwZoneMaterials: Record<string, THREE.ShaderMaterial[]> = {}
  const wavePinAnchors: NeonSceneHandle["wavePinAnchors"] = []
  const crossroadRings: THREE.ShaderMaterial[] = []

  const rRoad = isMobile ? 0.022 : 0.017
  const rThin = isMobile ? 0.014 : 0.0105

  // =========================================================================
  // ZONE 0 & ZONE 1: HERO SWEEPING HIGHWAY TRACKS -> STATEMENT S-CURVE ROAD
  // =========================================================================
  const heroAndRoadGroup = new THREE.Group()
  scene.add(heroAndRoadGroup)

  // Sweeping horizontal tracks framing the parked BMW M5 (exact frame_001 & frame_005!)
  const heroTrackDefs: Array<{
    pts: Array<[number, number, number]>
    palette: NeonPaletteKey
    phase: number
    r: number
  }> = [
    // Far-side lane behind BMW sweeping away into right distance
    {
      pts: [
        [-13.5, 0.03, -1.55],
        [-5.2, 0.03, -1.45],
        [0.5, 0.03, -1.35],
        [5.8, 0.03, -1.25],
        [14.5, 0.03, -0.9],
      ],
      palette: "blue",
      phase: 0.0,
      r: rRoad,
    },
    {
      pts: [
        [-13.5, 0.03, -1.85],
        [-5.0, 0.03, -1.75],
        [0.6, 0.03, -1.65],
        [5.9, 0.03, -1.55],
        [14.5, 0.03, -1.2],
      ],
      palette: "coral",
      phase: 1.2,
      r: rRoad,
    },
    // Foreground lane sweeping right beneath BMW tires & curving gracefully toward viewer-right (frame_001!)
    {
      pts: [
        [-12.5, 0.03, 1.38],
        [-4.5, 0.03, 1.32],
        [1.2, 0.03, 1.26],
        [4.2, 0.03, 1.48],
        [7.2, 0.03, 2.35],
        [13.5, 0.03, 3.8],
      ],
      palette: "cyan",
      phase: 2.1,
      r: rRoad,
    },
    {
      pts: [
        [-12.5, 0.03, 1.68],
        [-4.2, 0.03, 1.62],
        [1.6, 0.03, 1.62],
        [5.0, 0.03, 2.05],
        [8.4, 0.03, 3.1],
        [14.2, 0.03, 4.7],
      ],
      palette: "amber",
      phase: 3.4,
      r: rRoad,
    },
    // Graceful foreground S-sweep passing behind bottom-left frosted intro card (frame_005!)
    {
      pts: [
        [-9.2, 0.03, 3.65],
        [-3.4, 0.03, 2.95],
        [0.8, 0.03, 2.75],
        [4.8, 0.03, 3.45],
        [11.8, 0.03, 5.4],
      ],
      palette: "coral",
      phase: 4.5,
      r: rRoad * 1.15,
    },
    {
      pts: [
        [-9.2, 0.03, 3.25],
        [-3.2, 0.03, 2.55],
        [1.1, 0.03, 2.35],
        [5.2, 0.03, 3.05],
        [12.0, 0.03, 4.9],
      ],
      palette: "blue",
      phase: 5.3,
      r: rRoad * 0.95,
    },
  ]

  for (const t of heroTrackDefs) {
    addRoadWithReflection(heroAndRoadGroup, t.pts, t.palette, t.r, isMobile ? 44 : 72, t.phase, isMobile, materials, disposables, true)
  }

  // Sweeping S-CURVE HIGHWAY connecting Zone 0 -> Zone 1 (Statement, frame_007!) -> Zone 2 (Waves)
  const sCurveLanes: Array<{ dx: number; palette: NeonPaletteKey; phase: number; r: number }> = [
    { dx: -1.45, palette: "blue", phase: 0.3, r: rRoad },
    { dx: -1.12, palette: "coral", phase: 1.4, r: rRoad * 1.1 },
    { dx: -0.78, palette: "cyan", phase: 2.5, r: rThin },
    { dx: 0.85, palette: "cyan", phase: 3.2, r: rRoad },
    { dx: 1.22, palette: "amber", phase: 4.1, r: rRoad * 1.15 },
    { dx: 1.56, palette: "coral", phase: 5.0, r: rThin },
  ]
  for (const lane of sCurveLanes) {
    const pts: Array<[number, number, number]> = [
      [3.2 + lane.dx * 0.7, 0.03, -2.5],
      [1.2 + lane.dx, 0.03, -7.2],
      [-3.8 + lane.dx, 0.03, -13.0],
      [-5.1 + lane.dx, 0.03, -18.2],
      [-1.4 + lane.dx, 0.03, -24.0],
      [0.6 + lane.dx * 0.9, 0.03, -29.5],
    ]
    addRoadWithReflection(heroAndRoadGroup, pts, lane.palette, lane.r, isMobile ? 48 : 80, lane.phase, isMobile, materials, disposables, true)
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
      amp: 4.15,
      sigma: 1.45,
      zBase: -0.8,
      zCurve: 0.75,
      radius: isMobile ? 0.024 : 0.020,
      phase: 0.2,
      pin: { id: "wave-oil", u: 0.44, labelTop: "Допуск масла", labelBottom: "BMW LL-04", metric: "Замена через 600 км" },
    },
    {
      palette: "cyan",
      peakX: -1.55,
      amp: 3.15,
      sigma: 1.8,
      zBase: 0.65,
      zCurve: -0.6,
      radius: isMobile ? 0.023 : 0.019,
      phase: 1.3,
      pin: { id: "wave-odo", u: 0.36, labelTop: "Одометр", labelBottom: "112 450 км", metric: "Контроль расхода" },
    },
    {
      palette: "amber",
      peakX: 1.15,
      amp: 2.55,
      sigma: 1.55,
      zBase: 1.45,
      zCurve: 0.55,
      radius: isMobile ? 0.021 : 0.017,
      phase: 2.4,
      pin: { id: "wave-oem", u: 0.57, labelTop: "Подбор OEM", labelBottom: "Autodoc 100%", metric: "MAHLE · Brembo" },
    },
    {
      palette: "blue",
      peakX: 0.72,
      amp: 3.55,
      sigma: 1.35,
      zBase: -1.7,
      zCurve: -0.8,
      radius: isMobile ? 0.022 : 0.018,
      phase: 3.5,
      pin: { id: "wave-to", u: 0.66, labelTop: "Регламент ТО", labelBottom: "100+ марок", metric: "Иваныч напомнит" },
    },
    {
      palette: "coral",
      peakX: -2.45,
      amp: 2.2,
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
      amp: 2.85,
      sigma: 1.65,
      zBase: 2.1,
      zCurve: -0.35,
      radius: rThin * 1.15,
      phase: 5.8,
    },
    {
      palette: "cyan",
      peakX: 1.75,
      amp: 2.1,
      sigma: 1.7,
      zBase: -2.4,
      zCurve: 0.65,
      radius: rThin,
      phase: 0.9,
    },
  ]

  const waveCount = isMobile ? 5 : waveDefs.length
  const waveSegs = isMobile ? 56 : 96
  for (let i = 0; i < waveCount; i++) {
    const d = waveDefs[i]
    const pts: Array<[number, number, number]> = []
    for (let s = 0; s <= waveSegs; s++) {
      const u = s / waveSegs
      // Asymmetric sweeping ribbon extending gracefully right behind the frosted cards (frame_011!)
      const x = -7.2 + u * 18.8
      const dx = x - d.peakX
      const bell = Math.exp(-(dx * dx) / (2 * d.sigma * d.sigma)) * d.amp
      const tailRipple = Math.sin(u * Math.PI * 2.5 + d.phase) * 0.08 * (1 - u * 0.4)
      const y = 0.08 + bell + Math.max(0, tailRipple)
      const z = d.zBase + Math.sin(u * Math.PI * 1.8 + d.phase) * d.zCurve
      pts.push([x, y, z])
    }
    const mat = createNeonLineMaterial(d.palette, {
      freq: 6.5,
      speed: 1.55,
      phase: d.phase,
      pulseStrength: 0.95,
      alpha: 0.95,
      hideEnds: true,
    })
    materials.push(mat)
    disposables.push(mat)
    const { curve } = addTubeCurve(waveGroup, pts, d.radius, waveSegs, isMobile ? 4 : 6, mat, disposables, false)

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
      [-9.5, 0.03, 5.2],
      [-2.0, 0.03, 4.4],
      [3.5, 0.03, 3.2],
      [4.2, 0.03, 1.4],
      [0.2, 0.03, -0.5],
      [2.2, 0.03, -10.0],
    ],
    "coral",
    rRoad * 1.25,
    isMobile ? 40 : 68,
    0.7,
    isMobile,
    materials,
    disposables,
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
  const pOrange = createNeonLineMaterial("amber", { freq: 5.0, speed: 1.35, phase: 0.4, pulseStrength: 0.9, alpha: 0.98 })
  const pBlue = createNeonLineMaterial("cyan", { freq: 6.0, speed: 1.45, phase: 1.6, pulseStrength: 0.9, alpha: 0.95 })
  const pWhite = createNeonLineMaterial("white", { freq: 4.0, speed: 1.0, phase: 2.2, pulseStrength: 0.6, alpha: 0.9 })
  materials.push(pOrange, pBlue, pWhite)
  disposables.push(pOrange, pBlue, pWhite)

  // Outer sleek rounded smartphone bezel (top coral-gold rim + bottom cyan-blue depth rim!)
  addTubeCurve(phoneGroup, makeRoundedRectPoints(0, 0.24, 0, 2.75, 5.35, 0.42), rRoad * 1.15, 72, phoneRad, pOrange, disposables, true, 0.2)
  addTubeCurve(phoneGroup, makeRoundedRectPoints(0, 0.08, 0, 2.75, 5.35, 0.42), rThin, 64, phoneRad, pBlue, disposables, true, 0.2)

  // Inner top dashboard card box (coral-orange)
  addTubeCurve(phoneGroup, makeRoundedRectPoints(0, 0.25, -1.55, 2.25, 1.38, 0.16, 4), rThin, 44, phoneRad, pOrange, disposables, true, 0.15)
  // Twin rounded pill tiles in middle (crisp white-cyan — exact frame_015!)
  addTubeCurve(phoneGroup, makeRoundedRectPoints(-0.58, 0.25, -0.35, 1.04, 0.68, 0.14, 4), rThin, 36, phoneRad, pWhite, disposables, true, 0.15)
  addTubeCurve(phoneGroup, makeRoundedRectPoints(0.58, 0.25, -0.35, 1.04, 0.68, 0.14, 4), rThin, 36, phoneRad, pWhite, disposables, true, 0.15)
  // 4 clean glowing receipt/service checklist rows in lower half
  for (let row = 0; row < 4; row++) {
    const rz = 0.48 + row * 0.48
    addTubeCurve(phoneGroup, [[-1.08, 0.25, rz], [1.08, 0.25, rz]], rThin * 0.85, 12, 4, pBlue, disposables)
  }

  // Sweeping multi-lane road corridors hugging the smartphone perimeter (exact frame_014 & frame_015!)
  const phoneRoads: Array<{ pts: Array<[number, number, number]>; palette: NeonPaletteKey; phase: number }> = [
    { pts: [[-11.5, 0.04, -1.7], [-2.2, 0.04, -1.7], [-1.7, 0.04, -2.6], [-1.7, 0.04, -11.5]], palette: "cyan", phase: 0.2 },
    { pts: [[-11.5, 0.04, -1.2], [-2.0, 0.04, -1.2], [-1.7, 0.04, -0.4], [-1.7, 0.04, 11.0]], palette: "amber", phase: 1.5 },
    { pts: [[11.5, 0.04, 1.7], [2.2, 0.04, 1.7], [1.7, 0.04, 2.5], [1.7, 0.04, 11.5]], palette: "amber", phase: 2.3 },
    { pts: [[11.5, 0.04, 1.15], [2.2, 0.04, 1.15], [1.7, 0.04, -0.5], [1.7, 0.04, -11.5]], palette: "blue", phase: 3.6 },
    { pts: [[0, 0.04, 2.7], [0, 0.04, 11.8]], palette: "cyan", phase: 4.2 },
    { pts: [[0.55, 0.04, -2.75], [0.55, 0.04, -11.5]], palette: "coral", phase: 5.0 },
  ]
  for (const pr of phoneRoads) {
    addRoadWithReflection(phoneGroup, pr.pts, pr.palette, rRoad, isMobile ? 36 : 56, pr.phase, isMobile, materials, disposables, true)
  }

  // Sweeping luminous cyan orbital arc beside the phone (exact frame_014 & frame_015!)
  const arcPts: Array<[number, number, number]> = []
  for (let i = 0; i <= 36; i++) {
    const a = -0.35 * Math.PI + (i / 36) * (1.35 * Math.PI)
    arcPts.push([-4.7 + Math.cos(a) * 2.55, 0.05, 2.1 + Math.sin(a) * 2.55])
  }
  addRoadWithReflection(phoneGroup, arcPts, "cyan", rRoad * 0.95, 44, 2.9, isMobile, materials, disposables, true)

  // =========================================================================
  // ZONE 4: CHAPTER 03 — GLOWING X-CROSSROAD + 12 CONCENTRIC ORANGE RINGS (frame_017..018)
  // =========================================================================
  const crossGroup = new THREE.Group()
  crossGroup.position.set(0, 0, -84)
  scene.add(crossGroup)

  // 4 symmetric sweeping hyperbolic highway corners forming the iconic Madar X-intersection!
  const cornerConfigs: Array<{ sx: number; sz: number }> = [
    { sx: 1, sz: 1 },
    { sx: -1, sz: 1 },
    { sx: 1, sz: -1 },
    { sx: -1, sz: -1 },
  ]
  for (let c = 0; c < cornerConfigs.length; c++) {
    const { sx, sz } = cornerConfigs[c]
    // Inner blue sharp-curved track
    addRoadWithReflection(
      crossGroup,
      [
        [sx * 12.5, 0.05, sz * 6.8],
        [sx * 4.2, 0.05, sz * 2.3],
        [sx * 1.4, 0.05, sz * 1.25],
        [sx * 2.3, 0.05, sz * 4.2],
        [sx * 6.8, 0.05, sz * 12.5],
      ],
      "blue",
      rRoad * 1.1,
      isMobile ? 40 : 64,
      c * 1.1,
      isMobile,
      materials,
      disposables,
      true
    )
    // Mid coral-orange track hugging the blue curve
    addRoadWithReflection(
      crossGroup,
      [
        [sx * 12.8, 0.05, sz * 7.35],
        [sx * 4.5, 0.05, sz * 2.7],
        [sx * 1.75, 0.05, sz * 1.6],
        [sx * 2.7, 0.05, sz * 4.5],
        [sx * 7.35, 0.05, sz * 12.8],
      ],
      "coral",
      rRoad * 1.05,
      isMobile ? 40 : 64,
      c * 1.1 + 0.6,
      isMobile,
      materials,
      disposables,
      true
    )
    // Outer soft wide sweeping amber/orange arc (frame_017!)
    addRoadWithReflection(
      crossGroup,
      [
        [sx * 12.0, 0.05, sz * 9.8],
        [sx * 6.2, 0.05, sz * 5.2],
        [sx * 5.2, 0.05, sz * 6.2],
        [sx * 9.8, 0.05, sz * 12.0],
      ],
      "amber",
      rThin,
      isMobile ? 28 : 44,
      c * 1.4 + 2.0,
      isMobile,
      materials,
      disposables,
      true
    )
  }

  // 12 concentric glowing coral-orange ripple arcs that fade in sequentially on scroll (frame_018!)
  const ringRadii = [2.6, 4.3, 6.2]
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const rad = ringRadii[ri]
    for (let q = 0; q < 4; q++) {
      const a0 = q * (Math.PI * 0.5) + 0.16
      const a1 = (q + 1) * (Math.PI * 0.5) - 0.16
      const rPts: Array<[number, number, number]> = []
      const steps = isMobile ? 16 : 24
      for (let s = 0; s <= steps; s++) {
        const a = a0 + ((a1 - a0) * s) / steps
        rPts.push([Math.cos(a) * rad, 0.06, Math.sin(a) * rad])
      }
      const rMat = createNeonLineMaterial(ri === 1 ? "amber" : "coral", {
        freq: 4.5,
        speed: 1.25,
        phase: ri * 1.3 + q * 0.7,
        pulseStrength: 0.85,
        alpha: 0.0,
        hideEnds: true,
      })
      materials.push(rMat)
      disposables.push(rMat)
      crossroadRings.push(rMat)
      addTubeCurve(crossGroup, rPts, rThin * 1.15, steps, 4, rMat, disposables, false)
    }
  }

  // =========================================================================
  // ZONE 5: CHAPTER 04 — 14 SWEEPING PARALLEL ASCENDING LIGHT STREAMS (frame_019..020)
  // =========================================================================
  const streamGroup = new THREE.Group()
  streamGroup.position.set(0, 0, -108)
  scene.add(streamGroup)

  // Entry twin high-speed diagonal tracks (frame_019!)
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
        [-2.8 + ed.dx, 0.04, 15.0],
        [-0.4 + ed.dx, 0.04, 8.0],
        [2.4 + ed.dx, 0.04, 1.5],
        [4.5 + ed.dx, 0.3, -4.0],
      ],
      ed.palette,
      rRoad * 1.15,
      isMobile ? 36 : 56,
      ed.phase,
      isMobile,
      materials,
      disposables,
      true
    )
  }

  // 14 dramatic sweeping parallel blue & coral-orange curves arching up across the sky (frame_020!)
  const streamCount = isMobile ? 8 : 14
  for (let i = 0; i < streamCount; i++) {
    const frac = i / Math.max(1, streamCount - 1) // 0..1
    const palette: NeonPaletteKey = i % 3 === 0 ? "coral" : i % 3 === 1 ? "blue" : i % 2 === 0 ? "amber" : "cyan"
    const spreadY = 0.25 + frac * 6.4
    const spreadZ = -1.5 - frac * 8.5
    const startY = 0.08 + (1 - frac) * 1.1
    const mat = createNeonLineMaterial(palette, {
      freq: 6.0 + (i % 4),
      speed: 1.65 + (i % 3) * 0.25,
      phase: i * 0.65,
      pulseStrength: 0.95,
      alpha: i % 4 === 3 ? 0.58 : 0.95,
      hideEnds: true,
    })
    materials.push(mat)
    disposables.push(mat)
    addTubeCurve(
      streamGroup,
      [
        [-13.0, startY + 0.95, spreadZ + 3.2],
        [-5.2, 0.25 + frac * 0.45, spreadZ + 1.4],
        [1.5, 0.55 + frac * 1.45, spreadZ],
        [8.5, 1.5 + spreadY * 0.62, spreadZ - 1.5],
        [16.5, 2.4 + spreadY * 1.12, spreadZ - 3.0],
      ],
      i % 4 === 3 ? rThin * 0.8 : rRoad * 0.95,
      isMobile ? 42 : 68,
      isMobile ? 4 : 5,
      mat,
      disposables,
      false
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

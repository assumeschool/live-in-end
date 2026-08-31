/**
 * Geometry for a trapezoidal-rib Insulated Metal Panel (IMP).
 *
 * The cross-section profile is a chain of straight steel segments. Cold-formed
 * steel does not gain length when you pull it - the folds simply UNFOLD.
 * So every segment keeps a constant length and only its angle relaxes toward 0
 * as `strain` goes 0 -> 1. That is the whole point of the demonstration:
 * the developed length of the sheet never changes.
 */

export const RIBS = 4
export const VALLEY = 40 // pan (flat between ribs)
export const CROWN = 22 // rib top
export const RIB_H = 24 // rib height at rest
export const RIB_RUN = 11 // horizontal run of a rib web
export const RETURN = 10 // bent-down edge flange
export const PANEL_LEN = 240 // extrusion length (along the ribs)
export const CORE_T = 26 // insulation core thickness at rest

/** 1 scene unit = 2.5 mm, so cover width reads as a real 940 mm panel. */
export const MM = 2.5

const SLOPE = Math.hypot(RIB_H, RIB_RUN)
const THETA = (Math.atan2(RIB_H, RIB_RUN) * 180) / Math.PI

export type FacetKind = 'pan' | 'crown' | 'web-up' | 'web-down' | 'return'

type Seg = { len: number; ang: number; kind: FacetKind }

/** Screen-plane angle in degrees: negative = rising, positive = falling. */
const SEGMENTS: Seg[] = (() => {
  const s: Seg[] = [{ len: RETURN, ang: -90, kind: 'return' }]
  for (let i = 0; i < RIBS; i++) {
    s.push({ len: VALLEY, ang: 0, kind: 'pan' })
    s.push({ len: SLOPE, ang: -THETA, kind: 'web-up' })
    s.push({ len: CROWN, ang: 0, kind: 'crown' })
    s.push({ len: SLOPE, ang: THETA, kind: 'web-down' })
  }
  s.push({ len: VALLEY, ang: 0, kind: 'pan' })
  s.push({ len: RETURN, ang: 90, kind: 'return' })
  return s
})()

/** Total steel in the cross-section. Constant. Always. */
export const DEVELOPED = SEGMENTS.reduce((a, s) => a + s.len, 0)

export type Facet = {
  /** left end of the facet, in profile coords (u across, v up) */
  u: number
  v: number
  len: number
  /** screen-plane rotation in degrees */
  ang: number
  kind: FacetKind
  /** 0..1 lambert term for this facet's current orientation */
  light: number
}

export type Profile = {
  facets: Facet[]
  width: number
  ribHeight: number
  coreThickness: number
  strain: number
}

// light from upper-left-front, in CSS space (y points down)
const LX = -0.42
const LY = -1
const LZ = 0.52
const LN = Math.hypot(LX, LY, LZ)

function lambert(angDeg: number) {
  const a = (angDeg * Math.PI) / 180
  // facet normal after rotateZ(a) rotateX(90deg) is (sin a, -cos a, 0)
  const nx = Math.sin(a)
  const ny = -Math.cos(a)
  return Math.max(0, (nx * LX + ny * LY) / LN)
}

export function buildProfile(rawStrain: number): Profile {
  const strain = Math.min(1, Math.max(0, rawStrain))
  const relax = 1 - strain

  const facets: Facet[] = []
  let u = 0
  let v = 0

  for (const seg of SEGMENTS) {
    const ang = seg.ang * relax
    const rad = (ang * Math.PI) / 180
    facets.push({ u, v, len: seg.len, ang, kind: seg.kind, light: lambert(ang) })
    u += seg.len * Math.cos(rad)
    v += -seg.len * Math.sin(rad)
  }

  // put the pan (valley) level at v = 0
  const panLevel = facets[1].v
  for (const f of facets) f.v -= panLevel

  return {
    facets,
    width: u,
    ribHeight: ribHeightAt(strain),
    coreThickness: CORE_T * (1 - 0.82 * strain),
    strain,
  }
}

/** Rib height (crown above pan) at a given strain. */
export function ribHeightAt(strain: number) {
  const s = Math.min(1, Math.max(0, strain))
  const rad = (THETA * (1 - s) * Math.PI) / 180
  return SLOPE * Math.sin(rad)
}

export const WIDTH_AT_REST = buildProfile(0).width
export const WIDTH_FLAT = DEVELOPED
export const EXTENSION = WIDTH_FLAT - WIDTH_AT_REST

/** Steel colour for a facet, driven purely by its orientation. */
export function steel(light: number, tint = 0) {
  const l = 0.4 + 0.55 * light + tint
  return `oklch(${l.toFixed(3)} var(--steel-c) var(--steel-h))`
}

/** Project a 3D point through the same camera the CSS scene uses. */
export function project(
  p: { x: number; y: number; z: number },
  rotXDeg: number,
  rotYDeg: number,
  perspective: number,
) {
  const ax = (rotXDeg * Math.PI) / 180
  const ay = (rotYDeg * Math.PI) / 180
  // rotateY first, then rotateX (matches `rotateX(...) rotateY(...)`)
  const x1 = p.x * Math.cos(ay) + p.z * Math.sin(ay)
  const z1 = -p.x * Math.sin(ay) + p.z * Math.cos(ay)
  const y2 = p.y * Math.cos(ax) - z1 * Math.sin(ax)
  const z2 = p.y * Math.sin(ax) + z1 * Math.cos(ax)
  const f = perspective / Math.max(1, perspective - z2)
  return { x: x1 * f, y: y2 * f }
}

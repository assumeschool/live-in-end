import { CORE_T, PANEL_LEN, WIDTH_AT_REST, steel, type Profile } from '@/lib/imp-geometry'

const X0 = -WIDTH_AT_REST / 2 // fixed left end: the panel grows to the right
const HALF_L = PANEL_LEN / 2

/** One desire per rib, in rib order. */
const DESIRES = ['Job', 'SP', 'Promotion', 'House']

/**
 * The IMP itself, built entirely from CSS 3D planes.
 * Top skin = one plane per profile facet. Core = a slab of 5 planes.
 * Bottom liner = one plane. No canvas, no WebGL.
 */
export function ImpPanel({ profile }: { profile: Profile }) {
  const { facets, width, coreThickness: T, strain } = profile
  const coreFade = Math.max(0, 1 - strain * 1.15)

  return (
    <>
      {/* cast shadow on the deck */}
      <div
        className="scene-face"
        style={{
          width: width + 90,
          height: PANEL_LEN + 90,
          transform: `translate3d(${X0 - 45}px, ${T + 10}px, ${-HALF_L - 45}px) rotateX(90deg)`,
          background:
            'radial-gradient(ellipse at 50% 50%, oklch(0.3 0.03 250 / 0.3), transparent 62%)',
          filter: 'blur(9px)',
        }}
      />

      {/* dark cavity floor: what you see down inside the ribs */}
      <div
        className="scene-face"
        style={{
          width,
          height: PANEL_LEN,
          transform: `translate3d(${X0}px, 0px, ${-HALF_L}px) rotateX(90deg)`,
          background: `linear-gradient(to bottom, oklch(0.45 0.015 250), oklch(0.33 0.02 252))`,
        }}
      />

      {/* insulation core: front / back / left / right */}
      <div
        className="core-face scene-face"
        style={{
          width,
          height: T,
          opacity: coreFade,
          transform: `translate3d(${X0}px, 0px, ${HALF_L}px)`,
        }}
      />
      <div
        className="core-face scene-face"
        style={{
          width,
          height: T,
          opacity: coreFade,
          filter: 'brightness(0.72)',
          transform: `translate3d(${X0}px, 0px, ${-HALF_L}px)`,
        }}
      />
      <div
        className="core-face scene-face"
        style={{
          width: PANEL_LEN,
          height: T,
          opacity: coreFade,
          filter: 'brightness(0.86)',
          transform: `translate3d(${X0}px, 0px, ${HALF_L}px) rotateY(90deg)`,
        }}
      />
      <div
        className="core-face scene-face"
        style={{
          width: PANEL_LEN,
          height: T,
          opacity: coreFade,
          filter: 'brightness(1.06)',
          transform: `translate3d(${X0 + width}px, 0px, ${HALF_L}px) rotateY(90deg)`,
        }}
      />

      {/* bottom liner sheet */}
      <div
        className="scene-face"
        style={{
          width,
          height: PANEL_LEN,
          transform: `translate3d(${X0}px, ${T}px, ${-HALF_L}px) rotateX(90deg)`,
          background: `linear-gradient(to bottom, ${steel(0.42)}, ${steel(0.3)})`,
          boxShadow: 'inset 0 0 0 1px oklch(0.3 0.02 250 / 0.45)',
        }}
      />

      {/* ---- top steel skin ---- */}
      {facets.map((f, i) => {
        const isFlat = f.kind === 'pan' || f.kind === 'crown'
        return (
          <div
            key={i}
            className="skin-face skin-edge scene-face"
            style={{
              width: f.len + 0.6,
              height: PANEL_LEN,
              transform: `translate3d(${X0 + f.u}px, ${-f.v}px, ${-HALF_L}px) rotateZ(${f.ang}deg) rotateX(90deg)`,
              background: `linear-gradient(to right, ${steel(f.light, 0.035)}, ${steel(f.light)} 30%, ${steel(f.light, -0.03)} 74%, ${steel(f.light, 0.015)})`,
              boxShadow: isFlat
                ? 'inset 1px 0 0 oklch(1 0 0 / 0.4), inset -1px 0 0 oklch(0.3 0.02 250 / 0.28)'
                : 'inset 0 0 0 0.5px oklch(0.35 0.02 250 / 0.22)',
            }}
          />
        )
      })}

      {/* every rib is a desire - etched onto its crown */}
      {facets
        .filter((f) => f.kind === 'crown')
        .map((f, i) => (
          <div
            key={`lbl-${i}`}
            className="scene-face flex items-center justify-center"
            style={{
              width: f.len,
              height: PANEL_LEN,
              transform: `translate3d(${X0 + f.u}px, ${-f.v - 1}px, ${-HALF_L}px) rotateX(90deg)`,
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                transform: 'rotate(-90deg)',
                whiteSpace: 'nowrap',
                fontSize: 9,
                fontWeight: 600,
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                fontFamily: 'var(--font-mono)',
                color: strain > 0.55 ? 'var(--primary)' : 'oklch(0.28 0.02 250 / 0.72)',
                textShadow: strain > 0.55 ? 'none' : '0 1px 0 oklch(1 0 0 / 0.35)',
                transition: 'color 260ms linear',
              }}
            >
              {DESIRES[i] ?? ''}
            </span>
          </div>
        ))}

      {/* rib crown highlight lines - the sharp specular edges on real panels */}
      {facets
        .filter((f) => f.kind === 'crown')
        .map((f, i) => (
          <div
            key={`hl-${i}`}
            className="scene-face"
            style={{
              width: f.len,
              height: PANEL_LEN,
              opacity: 0.5 * (1 - strain),
              transform: `translate3d(${X0 + f.u}px, ${-f.v - 0.5}px, ${-HALF_L}px) rotateX(90deg)`,
              background:
                'linear-gradient(to right, oklch(1 0 0 / 0.75) 0 1.5px, transparent 1.5px calc(100% - 1.5px), oklch(1 0 0 / 0.75) calc(100% - 1.5px))',
              pointerEvents: 'none',
            }}
          />
        ))}
    </>
  )
}

export { X0 as PANEL_X0, HALF_L as PANEL_HALF_LEN, CORE_T }

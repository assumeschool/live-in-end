'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ImpPanel, PANEL_HALF_LEN, PANEL_X0 } from '@/components/imp-panel'
import { LawReadout, YIELD } from '@/components/law-readout'
import {
  buildProfile,
  EXTENSION,
  PANEL_LEN,
  project,
  WIDTH_AT_REST,
  WIDTH_FLAT,
} from '@/lib/imp-geometry'

const PERSPECTIVE = 1500
const PULL_PX = 340 // pointer travel for a full unfold, at scale 1
const LAW_ROT_X = -13
const LAW_ROT_Y = -26

type Mode = 'orbit' | 'law'
type Outcome = 'idle' | 'holding' | 'let-go' | 'manifested'

export function ImpLab({ onFocusChange }: { onFocusChange?: (focused: boolean) => void }) {
  const stageRef = useRef<HTMLDivElement>(null)

  const [mode, setMode] = useState<Mode>('orbit')
  const [manifested, setManifested] = useState(false)
  const [outcome, setOutcome] = useState<Outcome>('idle')
  const [showData, setShowData] = useState(false)
  const [box, setBox] = useState({ w: 640, h: 340 })

  // rendered camera + material state, refreshed once per frame
  const [view, setView] = useState({ strain: 0, rotX: -22, rotY: -34, scale: 1, offX: 0 })

  const sim = useRef({
    strain: 0,
    vel: 0,
    target: 0,
    rest: 0,
    rotX: -22,
    rotY: -34,
    scale: 1,
    offX: 0,
  })
  const orbitDrag = useRef<{ x: number; y: number; rotX: number; rotY: number } | null>(null)
  const pull = useRef<{ x: number; scale: number } | null>(null)
  const keyHold = useRef(false)
  const modeRef = useRef<Mode>('orbit')
  modeRef.current = mode

  /* ---------- fit the scene to the stage ---------- */
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setBox({ w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /* ---------- focus mode: tell the page to step back, lock the page scroll ---------- */
  useEffect(() => {
    const focused = mode === 'law'
    onFocusChange?.(focused)
    if (!focused) return

    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMode('orbit')
        setOutcome('idle')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [mode, onFocusChange])

  const fit = useCallback(
    (m: Mode) => {
      // the rotated panel occupies its cover width PLUS a share of its depth
      const skew = m === 'orbit' ? PANEL_LEN * 0.62 : PANEL_LEN * 0.5
      const needW = (m === 'orbit' ? WIDTH_AT_REST : WIDTH_FLAT) + skew + 90
      const needH = PANEL_LEN * 0.95
      return Math.max(0.28, Math.min(1.2, Math.min(box.w / needW, box.h / needH)))
    },
    [box.w, box.h],
  )

  /* ---------- one animation loop: spring + camera easing ---------- */
  useEffect(() => {
    let raf = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(2.4, (now - last) / 16.667)
      last = now
      const s = sim.current
      const inLaw = modeRef.current === 'law'

      if (keyHold.current) {
        s.target = Math.min(1, s.target + 0.022 * dt)
        if (s.target >= YIELD) setManifested(true)
      }

      // spring: stiffer while being pulled, springy on release
      const dragging = pull.current !== null || keyHold.current
      const k = dragging ? 0.3 : 0.11
      const damp = dragging ? 0.72 : 0.86
      s.vel += (s.target - s.strain) * k * dt
      s.vel *= Math.pow(damp, dt)
      s.strain += s.vel * dt
      if (s.strain < 0) {
        s.strain = 0
        s.vel *= -0.28
      }
      if (s.strain > 1) {
        s.strain = 1
        s.vel *= -0.18
      }

      // camera
      if (inLaw) {
        s.rotX += (LAW_ROT_X - s.rotX) * 0.07 * dt
        const dy = ((((LAW_ROT_Y - s.rotY) % 360) + 540) % 360) - 180
        s.rotY += dy * 0.07 * dt
      } else if (!orbitDrag.current) {
        s.rotY += 0.22 * dt
        s.rotX += (-22 - s.rotX) * 0.05 * dt
      }

      const scaleGoal = fit(modeRef.current)
      const offGoal = inLaw ? -EXTENSION / 2 - 12 : 0
      s.scale += (scaleGoal - s.scale) * 0.09 * dt
      s.offX += (offGoal - s.offX) * 0.09 * dt

      setView({ strain: s.strain, rotX: s.rotX, rotY: s.rotY, scale: s.scale, offX: s.offX })
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [fit])

  /* ---------- pointer: orbit in 360 mode, stretch in law mode ---------- */
  const beginPull = useCallback((clientX: number) => {
    pull.current = { x: clientX, scale: sim.current.scale }
    setOutcome('holding')
  }, [])

  const onStagePointerDown = (e: React.PointerEvent) => {
    if (modeRef.current === 'orbit') {
      orbitDrag.current = { x: e.clientX, y: e.clientY, rotX: sim.current.rotX, rotY: sim.current.rotY }
    } else {
      beginPull(e.clientX)
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const o = orbitDrag.current
      if (o) {
        sim.current.rotY = o.rotY + (e.clientX - o.x) * 0.42
        sim.current.rotX = Math.max(-72, Math.min(24, o.rotX + (e.clientY - o.y) * -0.3))
        return
      }
      const p = pull.current
      if (p) {
        const r = Math.max(0, Math.min(1, (e.clientX - p.x) / (PULL_PX * p.scale)))
        const s = 1 - Math.pow(1 - r, 1.7)
        sim.current.target = Math.max(sim.current.rest, s)
        if (s >= YIELD) {
          sim.current.rest = 1
          setManifested(true)
        }
      }
    }
    const up = () => {
      orbitDrag.current = null
      if (pull.current) {
        pull.current = null
        const rest = sim.current.rest
        const reached = sim.current.target
        sim.current.target = rest
        setOutcome(rest >= 1 ? 'manifested' : reached > 0.12 ? 'let-go' : 'idle')
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [])

  const onHandleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      keyHold.current = true
      setOutcome('holding')
    }
  }
  const onHandleKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
      keyHold.current = false
      const reached = sim.current.target
      sim.current.target = sim.current.rest
      setOutcome(sim.current.rest >= 1 ? 'manifested' : reached > 0.12 ? 'let-go' : 'idle')
    }
  }

  const startLaw = () => {
    setMode('law')
    setOutcome('idle')
  }
  const backTo360 = () => {
    setMode('orbit')
    setOutcome('idle')
    setShowData(false)
  }
  const reset = () => {
    sim.current.rest = 0
    sim.current.target = 0
    keyHold.current = false
    pull.current = null
    setManifested(false)
    setOutcome('idle')
  }

  /* ---------- geometry + projected UI anchors ---------- */
  const profile = buildProfile(view.strain)
  const cx = box.w / 2
  const cy = box.h * 0.47
  const anchorZ = PANEL_HALF_LEN * 0.2

  const toScreen = (x: number, y: number, z: number) => {
    const p = project({ x, y, z }, view.rotX, view.rotY, PERSPECTIVE)
    return { left: cx + view.scale * (p.x + view.offX), top: cy + view.scale * p.y }
  }
  const freeEnd = toScreen(PANEL_X0 + profile.width, -profile.ribHeight * 0.5, anchorZ)
  const fixedEnd = toScreen(PANEL_X0, -profile.ribHeight * 0.5, anchorZ)

  const inLaw = mode === 'law'
  const pulling = outcome === 'holding'

  return (
    <div className="flex flex-col gap-3">
      {/* ---------------- stage ---------------- */}
      <div
        className={
          inLaw
            ? 'fixed inset-0 z-50 overflow-hidden bg-card'
            : 'relative overflow-hidden rounded-md border border-border bg-card'
        }
      >
        <div className="grid-paper absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 90% at 30% 0%, oklch(1 0 0 / 0.7), transparent 60%)',
          }}
          aria-hidden
        />

        <div
          ref={stageRef}
          onPointerDown={onStagePointerDown}
          className={`relative touch-none select-none ${
            inLaw
              ? 'h-dvh cursor-ew-resize'
              : 'h-[320px] cursor-grab active:cursor-grabbing sm:h-[360px]'
          }`}
          role="application"
          aria-label={
            inLaw
              ? 'Insulated metal panel laid flat. Drag right to hold the assumption and unfold the ribs.'
              : 'Insulated metal panel in 360 degree view. Drag to orbit.'
          }
        >
          <div className="absolute left-1/2 h-0 w-0" style={{ top: '47%' }}>
            <div
              className="absolute"
              style={{
                transform: `scale(${view.scale}) translateX(${view.offX}px)`,
                transformOrigin: '0 0',
              }}
            >
              <div className="absolute h-0 w-0" style={{ perspective: `${PERSPECTIVE}px` }}>
                <div
                  className="absolute h-0 w-0"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: `rotateX(${view.rotX}deg) rotateY(${view.rotY}deg)`,
                  }}
                >
                  <ImpPanel profile={profile} />
                </div>
              </div>
            </div>
          </div>

          {/* corner tag */}
          <div
            className={`pointer-events-none absolute top-2.5 left-3 flex items-center gap-2 transition-opacity duration-500 ${
              pulling ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span className="font-mono text-[9px] tracking-[0.16em] text-muted-foreground uppercase">
              {inLaw ? 'Fig. 02 — Linear · one end fixed' : 'Fig. 01 — Specimen · 360°'}
            </span>
          </div>

          {inLaw && (
            <>
              {/* fixed end: hatched restraint */}
              <div
                className="pointer-events-none absolute"
                style={{
                  left: fixedEnd.left,
                  top: fixedEnd.top,
                  transform: 'translate(-100%, -50%)',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[9px] tracking-[0.12em] text-muted-foreground uppercase">
                    fixed
                  </span>
                  <div
                    className="h-14 w-2.5"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(135deg, var(--foreground) 0 1px, transparent 1px 4px)',
                      opacity: 0.55,
                    }}
                  />
                  <div className="h-16 w-px bg-foreground/60" />
                </div>
              </div>

              {/* free end: the grip you pull */}
              <div
                className="absolute touch-none"
                style={{ left: freeEnd.left, top: freeEnd.top, transform: 'translate(-4px, -50%)' }}
              >
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Pull and hold the free end"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(view.strain * 100)}
                  aria-valuetext={`${Math.round(view.strain * 100)} percent held`}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    beginPull(e.clientX)
                    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
                  }}
                  onKeyDown={onHandleKeyDown}
                  onKeyUp={onHandleKeyUp}
                  className={`flex cursor-ew-resize items-center gap-1 rounded-sm border px-1.5 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                    pulling
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-primary/70 bg-card text-primary hover:bg-primary/10'
                  }`}
                >
                  <span className="font-mono text-[9px] leading-none font-semibold tracking-[0.1em] uppercase [writing-mode:vertical-rl]">
                    pull
                  </span>
                  <div className="flex flex-col gap-[3px]">
                    <span className="block h-3.5 w-px bg-current opacity-70" />
                    <span className="block h-3.5 w-px bg-current opacity-70" />
                  </div>
                </div>
              </div>
            </>
          )}

          {manifested && (
            <div
              className="stamp-in pointer-events-none absolute top-1/2 left-1/2 rounded-sm border-2 border-primary/70 bg-card/85 px-3 py-1 backdrop-blur-[2px]"
              style={{ transform: 'translate(-50%, -50%) rotate(-9deg)' }}
            >
              <span className="font-mono text-[13px] font-semibold tracking-[0.22em] text-primary uppercase">
                set · in the end
              </span>
            </div>
          )}

          {/* focus-mode chrome: recedes entirely while you are holding */}
          {inLaw && (
            <div
              className={`absolute inset-0 transition-opacity duration-500 ${
                pulling ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              <div className="pointer-events-auto absolute top-2 right-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowData((v) => !v)}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-pressed={showData}
                  className={`rounded-sm px-2.5 py-1.5 font-mono text-[9px] tracking-[0.14em] uppercase transition-colors hover:bg-muted hover:text-foreground ${
                    showData ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  Data
                </button>
                <button
                  type="button"
                  onClick={reset}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[9px] tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Restart the simulation"
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={backTo360}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[9px] tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Back to home and the 360 degree view"
                >
                  Back to home
                </button>
              </div>

              <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-[0.16em] text-muted-foreground/70 uppercase">
                Click · hold · drag right
              </p>

              {showData && (
                <div className="pointer-events-none absolute bottom-9 left-1/2 w-full max-w-xl -translate-x-1/2 px-4">
                  <LawReadout
                    strain={view.strain}
                    ribHeight={profile.ribHeight}
                    width={profile.width}
                    manifested={manifested}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ---------------- controls + instruments (360° view only) ---------------- */}
      {!inLaw && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={startLaw}
              className="rounded-sm bg-primary px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.16em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
            >
              Start the Law
            </button>
            <p className="font-mono text-[9.5px] leading-relaxed tracking-[0.06em] text-muted-foreground uppercase">
              Drag to orbit · releases to auto-spin
            </p>
          </div>

          <LawReadout
            strain={view.strain}
            ribHeight={profile.ribHeight}
            width={profile.width}
            manifested={manifested}
          />

          <p className="max-w-prose text-[13.5px] leading-relaxed text-pretty text-foreground/80">
            Four ribs, rolled into a single sheet of steel. Every rib is a desire, still folded up in
            your imagination.
          </p>
        </>
      )}
    </div>
  )
}

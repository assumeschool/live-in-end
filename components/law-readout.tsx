import { DEVELOPED, MM, WIDTH_AT_REST, WIDTH_FLAT } from '@/lib/imp-geometry'

export const YIELD = 0.85

function Cell({
  label,
  value,
  unit,
  hint,
  strong,
}: {
  label: string
  value: string
  unit?: string
  hint?: string
  strong?: boolean
}) {
  return (
    <div className="flex flex-col gap-0.5 border-l border-border pl-2.5">
      <span className="font-mono text-[9px] leading-none tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </span>
      <span
        className={`font-mono text-[15px] leading-tight tabular-nums ${strong ? 'text-primary' : 'text-foreground'}`}
      >
        {value}
        {unit ? <span className="text-[10px] text-muted-foreground"> {unit}</span> : null}
      </span>
      {hint ? (
        <span className="font-mono text-[8px] leading-none tracking-[0.1em] text-muted-foreground uppercase">
          {hint}
        </span>
      ) : null}
    </div>
  )
}

export function LawReadout({
  strain,
  ribHeight,
  width,
  manifested,
}: {
  strain: number
  ribHeight: number
  width: number
  manifested: boolean
}) {
  const pct = Math.round(Math.min(1, strain) * 100)
  const unfold = (width - WIDTH_AT_REST) / (WIDTH_FLAT - WIDTH_AT_REST)

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-y-3 sm:grid-cols-4">
        <Cell label="Assumption held" value={`${pct}`} unit="%" strong />
        <Cell label="Rib height" value={(ribHeight * MM).toFixed(1)} unit="mm" />
        <Cell label="Cover width" value={Math.round(width * MM).toLocaleString()} unit="mm" />
        <Cell
          label="Developed length"
          value={Math.round(DEVELOPED * MM).toLocaleString()}
          unit="mm"
          hint="unchanged"
        />
      </div>

      {/* the signature instrument: cover width closing on a fixed developed length */}
      <div className="flex flex-col gap-4">
        <div className="relative h-6 rounded-sm border border-border bg-muted/60">
          <div
            className="absolute inset-y-0 left-0 rounded-l-sm bg-primary/85"
            style={{ width: `${18 + unfold * 82}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-px bg-foreground/45"
            style={{ left: `${18 + YIELD * 82}%` }}
            aria-hidden
          />
          <span
            className="absolute top-full mt-1 -translate-x-1/2 font-mono text-[8px] tracking-[0.12em] text-foreground/60 uppercase"
            style={{ left: `${18 + YIELD * 82}%` }}
            aria-hidden
          >
            yield
          </span>
          <span className="absolute inset-y-0 right-2 flex items-center font-mono text-[9px] tracking-[0.12em] text-muted-foreground uppercase">
            developed length
          </span>
        </div>
        <p className="font-mono text-[9.5px] leading-relaxed tracking-[0.04em] text-muted-foreground uppercase">
          {manifested
            ? 'Set past yield · the folds do not return'
            : 'No steel is added when you pull · the folds only unfold'}
        </p>
      </div>
    </div>
  )
}

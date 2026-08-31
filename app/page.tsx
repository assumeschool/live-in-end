'use client'

import { useCallback, useState } from 'react'
import { ImpLab } from '@/components/imp-lab'

export default function Page() {
  const [focused, setFocused] = useState(false)
  const onFocusChange = useCallback((f: boolean) => setFocused(f), [])

  // everything but the panel window steps back once the Law begins
  const recede = focused ? 'pointer-events-none opacity-0' : 'opacity-100'

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-5 px-4 py-7 sm:px-6">
      <header
        className={`flex flex-col gap-2.5 transition-opacity duration-500 ${recede}`}
        aria-hidden={focused}
      >
        <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
          <span className="font-mono text-[9.5px] tracking-[0.2em] text-primary uppercase">
            Demonstration · sheet 01
          </span>
          <span className="font-mono text-[9.5px] tracking-[0.2em] text-muted-foreground uppercase">
            IMP · trapezoidal rib · 4 ribs
          </span>
        </div>
        <h1 className="text-3xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-4xl">
          The Law of Assumption,
          <span className="block text-muted-foreground">taught on a roof panel.</span>
        </h1>
        <p className="max-w-prose text-[14px] leading-relaxed text-pretty text-foreground/80">
          Nobody flattens a ribbed steel panel one rib at a time. You fix one end, go straight to the
          other end, and hold it. Every rib gives way at once. Neville said the same thing about your
          life: live in the end.
        </p>
      </header>

      <ImpLab onFocusChange={onFocusChange} />

      <section
        className={`mt-1 grid gap-4 border-t border-border pt-4 transition-opacity duration-500 sm:grid-cols-3 ${recede}`}
        aria-hidden={focused}
      >
        {[
          {
            n: '01',
            t: 'Many ribs, one sheet',
            d: 'The ribs look separate. They are folds in a single piece of steel — as your desires are folds in a single assumption about yourself.',
          },
          {
            n: '02',
            t: 'Go to the end',
            d: 'Working rib by rib is endless. Pulling the far end is one act, and it acts on every rib at the same instant.',
          },
          {
            n: '03',
            t: 'Hold past yield',
            d: 'Release early and the steel springs back. Hold the assumption past the yield point and the new shape is simply what the panel is.',
          },
        ].map((s) => (
          <article key={s.n} className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] tracking-[0.18em] text-primary">{s.n}</span>
            <h2 className="text-[15px] font-semibold tracking-tight">{s.t}</h2>
            <p className="text-[13px] leading-relaxed text-pretty text-muted-foreground">{s.d}</p>
          </article>
        ))}
      </section>

      <footer
        className={`mt-auto border-t border-border pt-3 transition-opacity duration-500 ${recede}`}
        aria-hidden={focused}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
          <p className="font-mono text-[9px] tracking-[0.16em] text-muted-foreground uppercase">
            Cover width 940 mm · core 65 mm mineral wool · developed length constant
          </p>
          <p className="font-mono text-[9px] tracking-[0.16em] text-muted-foreground uppercase">
            By{' '}
            <a
              href="https://assumeschool.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-primary/60 underline-offset-2 transition-colors hover:text-primary"
            >
              Assume School
            </a>{' '}
            (
            <a
              href="https://furqaankhazi.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-primary/60 underline-offset-2 transition-colors hover:text-primary"
            >
              Furqaan Khazi
            </a>
            )
          </p>
        </div>
      </footer>
    </main>
  )
}

import { useEffect, useState } from 'react'

/** The seven course modules, in teaching order (BrewForge.Domain ModuleType). The first four are generated from the released recipe. */
const MODULES: { title: string; desc: string; auto: boolean }[] = [
  { title: 'Product overview', desc: 'What the drink is, who orders it and how it should taste when it leaves the bar.', auto: true },
  { title: 'Ingredients', desc: 'Every ingredient of the released version, with doses and shelf life checks.', auto: true },
  { title: 'Equipment', desc: 'Machines and settings from the shared equipment standard, the same in every branch.', auto: true },
  { title: 'SOP', desc: 'The ordered steps, one card per step, exactly as R&D released them.', auto: true },
  { title: 'Technique', desc: 'The gates a barista has to show by hand: extraction time, milk texture, layering.', auto: false },
  { title: 'Common mistakes', desc: 'What goes wrong on a busy shift, and how to spot it before the cup is served.', auto: false },
  { title: 'Exception handling', desc: 'Out of stock, a machine down, a guest who wants it different: what the standard allows.', auto: false },
]

function Bean({ last }: { last: boolean }) {
  // A coffee bean that fills with crema as you reach it; the seventh turns into the skill badge.
  return last ? (
    <svg viewBox="0 0 48 48" className="jbean jbean-badge" aria-hidden="true">
      <circle cx="24" cy="24" r="21" className="jbean-shell" />
      <path d="M15 24.5l6 6 12-13" className="jbean-tick" />
    </svg>
  ) : (
    <svg viewBox="0 0 48 48" className="jbean" aria-hidden="true">
      <ellipse cx="24" cy="24" rx="15" ry="20" transform="rotate(-28 24 24)" className="jbean-shell" />
      <path d="M17 9c8 6 6 24 14 30" className="jbean-seam" />
    </svg>
  )
}

export function JourneyScene() {
  return (
    <section className="journey pad" id="journey" aria-labelledby="journey-title">
      <div className="sec-grid">
        <div><span className="vlabel mono"><i className="sq"></i>The path</span></div>
        <div>
          <h2 className="h2" id="journey-title" data-split>Seven modules between a released recipe and the counter</h2>
          <p className="sub" data-r>
            Four are generated from the released recipe, so what is taught is what is sold. Three are written by the trainer from the bar.
          </p>
        </div>
      </div>
      <ol className="journey-track">
        {MODULES.map((m, i) => (
          <li key={m.title} className="jstep" style={{ ['--i' as string]: i }}>
            <span className="jstep-no mono">{String(i + 1).padStart(2, '0')}</span>
            <span className="jstep-mark"><Bean last={i === MODULES.length - 1} /></span>
            <div className="jstep-body">
              <h3>{m.title}</h3>
              <p>{m.desc}</p>
              <span className={`jstep-src mono${m.auto ? '' : ' is-trainer'}`}>{m.auto ? 'Generated from the recipe' : 'Written by the trainer'}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

type Seat = { name: string; state: 'focus' | 'away' | 'done'; strikes: number; beat: number }
const START: Seat[] = [
  { name: 'Minh Anh', state: 'focus', strikes: 0, beat: 4 },
  { name: 'Quốc Bảo', state: 'focus', strikes: 1, beat: 9 },
  { name: 'Thu Hà', state: 'focus', strikes: 0, beat: 2 },
  { name: 'Gia Huy', state: 'done', strikes: 0, beat: 13 },
]

/** Illustration only: a scripted loop that shows how the trainer's live room reads, not live data. */
function advance(list: Seat[], tick: number): Seat[] {
  return list.map((seat, i) => {
    const beat = (seat.beat + 3) % 15
    if (seat.state === 'done') return { ...seat, beat }
    // Seat 2 drifts off the tab every fourth beat and comes back: that is what a strike looks like.
    if (i === 1 && seat.strikes >= 3) return { ...START[1], beat }
    if (i === 1 && tick % 4 === 1) return { ...seat, state: 'away', strikes: seat.strikes + 1, beat: 0 }
    if (i === 1 && seat.state === 'away') return { ...seat, state: 'focus', beat }
    return { ...seat, beat }
  })
}

function LiveRoom() {
  const [seats, setSeats] = useState(START)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tick = 0
    const id = window.setInterval(() => {
      tick += 1
      setSeats((list) => advance(list, tick))
    }, 2400)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="lroom" role="img" aria-label="Illustration of the live exam room: four trainees, their focus state, strikes and last heartbeat.">
      <div className="lroom-head mono">
        <span className="lroom-live"><i /> Live exam room</span>
        <span>Espresso · Practical theory</span>
      </div>
      <ul className="lroom-list">
        {seats.map((seat) => (
          <li key={seat.name} className={`lroom-row is-${seat.state}`}>
            <span className="lroom-av" aria-hidden="true">{seat.name.split(' ').map((p) => p[0]).join('')}</span>
            <span className="lroom-name">{seat.name}</span>
            <span className="lroom-state mono">{seat.state === 'focus' ? 'In focus' : seat.state === 'away' ? 'Left the tab' : 'Submitted'}</span>
            <span className="lroom-strikes" aria-hidden="true">{[0, 1, 2].map((k) => <i key={k} className={k < seat.strikes ? 'on' : ''} />)}</span>
            <span className="lroom-beat mono">{seat.beat}s</span>
          </li>
        ))}
      </ul>
      <p className="lroom-note mono">Illustration · heartbeat every 15 s</p>
    </div>
  )
}

export function CertificateScene() {
  const [flipped, setFlipped] = useState(false)
  return (
    <section className="proof pad" aria-labelledby="proof-title">
      <div className="sec-grid">
        <div><span className="vlabel mono"><i className="sq"></i>Proof</span></div>
        <div>
          <h2 className="h2" id="proof-title" data-split>Watched live, signed by version</h2>
          <p className="sub" data-r>
            Trainers see every seat during the exam. A pass becomes a certificate that names the exact recipe version it covers, so a recipe change flags it instead of hiding it.
          </p>
        </div>
      </div>
      <div className="proof-grid">
        <LiveRoom />
        <div className="cert3d-stage">
          <div className="cert3d-scroll">
            <button
              type="button"
              className={`cert3d${flipped ? ' is-flipped' : ''}`}
              onClick={() => setFlipped((v) => !v)}
              aria-pressed={flipped}
              aria-label={flipped ? 'Show the front of the certificate' : 'Turn the certificate over to see what it certifies'}
            >
              <span className="cert3d-face cert3d-front">
                <span className="cert3d-top mono"><span>BrewForge Academy</span><span>No. 0426</span></span>
                <span className="cert3d-seal" aria-hidden="true">
                  <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" /><path d="M15 24.5l6 6 12-13" /></svg>
                </span>
                <span className="cert3d-kicker mono">Certificate of skill</span>
                <span className="cert3d-name">Nguyễn Minh Anh</span>
                <span className="cert3d-skill">Espresso &amp; milk texture</span>
                <span className="cert3d-foot mono"><span>Recipe v2 · Released</span><span>Turn over ↻</span></span>
              </span>
              <span className="cert3d-face cert3d-back">
                <span className="cert3d-top mono"><span>What this certifies</span><span>↺</span></span>
                <dl className="cert3d-facts">
                  <div><dt className="mono">Recipe</dt><dd>Espresso 18 g in · 36 g out · 25–30 s</dd></div>
                  <div><dt className="mono">Quiz</dt><dd>92% · pass mark 80%</dd></div>
                  <div><dt className="mono">Practical</dt><dd>All critical items passed</dd></div>
                  <div><dt className="mono">Valid while</dt><dd>Recipe v2 stays released</dd></div>
                </dl>
                <span className="cert3d-qr" aria-hidden="true">{Array.from({ length: 49 }, (_, k) => <i key={k} className={(k * 7 + (k % 5) * 3) % 4 === 0 || [0, 1, 7, 8, 5, 6, 12, 13, 35, 36, 42, 43].includes(k) ? 'on' : ''} />)}</span>
              </span>
            </button>
          </div>
          <p className="cert3d-hint mono">Sample certificate · tap to turn over</p>
        </div>
      </div>
    </section>
  )
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/**
 * Landing page explains PassIt to first-time visitors.
 * Interactive: animated hero, live "swap" demo, scroll-reveal sections,
 * tilt-on-hover cards, animated counters, and an interactive college map.
 */

/* ---------- scroll reveal hook ---------- */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setShown(true),
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, shown };
}

/* ---------- animated counter ---------- */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const { ref, shown } = useReveal<HTMLSpanElement>();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!shown) return;
    const start = performance.now();
    const dur = 1200;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / dur, 1);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shown, to]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

/* ---------- floating item chips in hero ---------- */
const HERO_ITEMS = [
  { emoji: "👔", label: "Corporate shirt", x: "8%", delay: "0s" },
  { emoji: "🔬", label: "Microscope", x: "26%", delay: "1.2s" },
  { emoji: "📸", label: "Tripod", x: "58%", delay: "0.6s" },
  { emoji: "🎓", label: "Graduation gown", x: "76%", delay: "1.8s" },
  { emoji: "🎮", label: "Switch console", x: "88%", delay: "0.9s" },
];

/* ---------- how it works steps ---------- */
const STEPS = [
  {
    emoji: "🔍",
    title: "Find it",
    body: "Search the feed for what you need, then filter by your college, category, or price. Someone on campus almost certainly has it.",
  },
  {
    emoji: "💬",
    title: "Text them",
    body: "One tap opens WhatsApp, Telegram, SMS or email with a ready-made message. No in-app chat to babysit.",
  },
  {
    emoji: "🤝",
    title: "Borrow & return",
    body: "Meet up, borrow it, return it. The lender earns a little, you spend almost nothing. Everyone wins.",
  },
];

/* ---------- college logos strip (interactive) ---------- */
const COLLEGE_LOGOS = [
  { id: "kc", name: "Kolej Canselor" },
  { id: "k14", name: "Kolej Empat Belas" },
  { id: "kpz", name: "Kolej Pendeta Za'ba" },
  { id: "ktdi", name: "Kolej Tun Dr Ismail" },
  { id: "upms", name: "Kolej Sri Rajang" },
  { id: "kosass", name: "Kolej KOSASS" },
  { id: "k12", name: "Kolej Dua Belas" },
  { id: "ktag", name: "Kolej KTAG" },
  { id: "k10", name: "Kolej Sepuluh" },
  { id: "kmb", name: "Kolej KMB" },
];

function CollegeStrip() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="landing-college-strip">
      {COLLEGE_LOGOS.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`landing-college${active === c.id ? " active" : ""}`}
          onMouseEnter={() => setActive(c.id)}
          onMouseLeave={() => setActive(null)}
          onClick={() => setActive(active === c.id ? null : c.id)}
        >
          <img src={`/colleges/${c.id}.png`} alt={c.name} />
          {active === c.id && <span className="landing-college-tip">{c.name}</span>}
        </button>
      ))}
    </div>
  );
}

export default function LandingPage() {
  const [swapStep, setSwapStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSwapStep((s) => (s + 1) % 4), 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="landing">
      {/* ---------- HERO ---------- */}
      <section className="landing-hero">
        <div className="landing-hero-items" aria-hidden>
          {HERO_ITEMS.map((it) => (
            <span key={it.label} className="landing-chip" style={{ left: it.x, animationDelay: it.delay }}>
              <span className="landing-chip-emoji">{it.emoji}</span>
              <span className="landing-chip-label">{it.label}</span>
            </span>
          ))}
        </div>

        <p className="landing-badge">For UPM students, by UPM students</p>
        <h1 className="landing-title">
          Why buy it for one day
          <br />
          when you can <span className="landing-highlight">PassIt</span>?
        </h1>
        <p className="landing-sub">
          The campus borrowing marketplace. Lend the things you rarely use,
          borrow the things you only need once, straight from students around you.
        </p>
        <div className="landing-cta-row">
          <Link href="/feed" className="button landing-cta">
            Start borrowing →
          </Link>
          <Link href="/listings/new" className="button secondary landing-cta">
            List an item
          </Link>
        </div>
        <p className="landing-note">✓ UPM student emails only &nbsp;·&nbsp; ✓ No payments, you text the lender directly</p>
      </section>

      {/* ---------- LIVE SWAP DEMO ---------- */}
      <section className="landing-demo">
        <h2 className="landing-h2">See it happen</h2>
        <div className="landing-swap" aria-live="polite">
          <div className={`landing-swap-card${swapStep >= 1 ? " out" : ""}`}>
            <span className="landing-swap-emoji">🧳</span>
            <p>Sara has a suitcase she uses twice a year</p>
            <span className="landing-tag">lender</span>
          </div>
          <div className={`landing-swap-arrow${swapStep >= 2 ? " zoom" : ""}`}>
            <span>PassIt</span>
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </div>
          <div className={`landing-swap-card${swapStep >= 3 ? " in" : ""}`}>
            <span className="landing-swap-emoji">✈️</span>
            <p>Aiman needs it for one flight home</p>
            <span className="landing-tag borrower">borrower</span>
          </div>
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="landing-steps">
        <h2 className="landing-h2">How it works</h2>
        <div className="landing-step-grid">
          {STEPS.map((s, i) => (
            <LandingStep key={s.title} step={s} n={i + 1} />
          ))}
        </div>
      </section>

      {/* ---------- NUMBERS ---------- */}
      <section className="landing-numbers">
        <div>
          <strong>
            <Counter to={10} />
          </strong>
          <span>colleges covered</span>
        </div>
        <div>
          <strong>
            <Counter to={100} suffix="%" />
          </strong>
          <span>UPM students only</span>
        </div>
        <div>
          <strong>RM0</strong>
          <span>platform fees, ever</span>
        </div>
      </section>

      {/* ---------- COLLEGES ---------- */}
      <section className="landing-colleges">
        <h2 className="landing-h2">All 10 colleges, one campus</h2>
        <p className="landing-sub-sm">Hover or tap a crest, borrowing works across every residential college.</p>
        <CollegeStrip />
      </section>

      {/* ---------- FINAL CTA ---------- */}
      <section className="landing-final">
        <h2>
          Got something gathering dust?
        </h2>
        <p>Turn it into side income while it waits for its next adventure.</p>
        <div className="landing-cta-row">
          <Link href="/feed" className="button landing-cta">
            Browse the feed
          </Link>
          <Link href="/listings/new" className="button secondary landing-cta">
            List your first item
          </Link>
        </div>
      </section>
    </div>
  );
}

function LandingStep({ step, n }: { step: (typeof STEPS)[number]; n: number }) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`landing-step${shown ? " shown" : ""}`}>
      <span className="landing-step-n">{n}</span>
      <span className="landing-step-emoji">{step.emoji}</span>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
    </div>
  );
}

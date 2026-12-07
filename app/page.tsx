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

/* ---------- inline SVG icons (stroke style, like the rest of the app) ---------- */
function Icon({ d, size = 26 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

const ICON_PATHS = {
  shirt:
    "M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z",
  microscope:
    "M6 18h8 M3 22h18 M14 22a7 7 0 1 0 0-14h-1 M9 14h2 M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3",
  camera:
    "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z M15 12.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  cap:
    "M22 10v6M2 10l10-5 10 5-10 5z M6 12v5c3 3 9 3 12 0v-5",
  gamepad:
    "M6 12h4 M8 10v4 M15 13h.01 M18 11h.01 M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z",
  search:
    "M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z m10 18-4.35-4.35",
  chat:
    "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  handshake:
    "M11 17 7 13l2-2 3 3 4-4 2 2-5 5z M2 8l4-4 5 2 5-2 6 4v8l-4 4",
  suitcase:
    "M6 8h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z M9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3 M6 12v6 M18 12v6",
  plane:
    "M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z",
};

/* ---------- floating item chips in hero ---------- */
const HERO_ITEMS = [
  { icon: "shirt", label: "Corporate shirt", x: "8%", delay: "0s" },
  { icon: "microscope", label: "Microscope", x: "26%", delay: "1.2s" },
  { icon: "camera", label: "Tripod", x: "58%", delay: "0.6s" },
  { icon: "cap", label: "Graduation gown", x: "76%", delay: "1.8s" },
  { icon: "gamepad", label: "Switch console", x: "88%", delay: "0.9s" },
];

/* ---------- how it works steps ---------- */
const STEPS = [
  {
    icon: "search",
    title: "Find it",
    body: "Search the feed for what you need, then filter by your college, category, or price. Someone on campus almost certainly has it.",
  },
  {
    icon: "chat",
    title: "Text them",
    body: "One tap opens WhatsApp, Telegram, SMS or email with a ready-made message. No in-app chat to babysit.",
  },
  {
    icon: "handshake",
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
              <span className="landing-chip-emoji">
                <Icon d={ICON_PATHS[it.icon as keyof typeof ICON_PATHS]} />
              </span>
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
            <span className="landing-swap-emoji">
              <Icon d={ICON_PATHS.shirt} size={40} />
            </span>
            <p>Sara has a blazer she only wears for presentations</p>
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
            <span className="landing-swap-emoji">
              <Icon d={ICON_PATHS.handshake} size={40} />
            </span>
            <p>Aiman needs one for his internship interview tomorrow</p>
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
      <span className="landing-step-emoji">
        <Icon d={ICON_PATHS[step.icon as keyof typeof ICON_PATHS]} size={34} />
      </span>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
    </div>
  );
}

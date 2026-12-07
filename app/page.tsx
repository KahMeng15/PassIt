"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Camera,
  GraduationCap,
  Handshake,
  MessageCircle,
  Microscope,
  Search,
  Shirt,
  Briefcase,
  Plane,
} from "lucide-react";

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

/* ---------- icon map (all from lucide-react, no hand-drawn SVG) ---------- */
const ICONS: Record<
  string,
  React.ComponentType<{ size?: number; strokeWidth?: number }>
> = {
  shirt: Shirt,
  microscope: Microscope,
  camera: Camera,
  cap: GraduationCap,
  search: Search,
  chat: MessageCircle,
  handshake: Handshake,
  suitcase: Briefcase,
  plane: Plane,
  book: BookOpen,
  calculator: Calculator,
  hat: GraduationCap,
  jersey: Shirt,
};

/* ---------- floating item chips in hero (split left/right to surround the heading) ---------- */
const HERO_ITEMS_LEFT = [
  { icon: "hat", label: "Hat", delay: "2.6s" },
  { icon: "shirt", label: "Corporate shirt", delay: "0s" },
  { icon: "microscope", label: "Microscope", delay: "1.2s" },
];

const HERO_ITEMS_RIGHT = [
  { icon: "book", label: "Textbooks", delay: "0.5s" },
  { icon: "jersey", label: "Sports jersey", delay: "1.4s" },
  { icon: "camera", label: "Tripod", delay: "0.6s" },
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
          <img src={`/colleges/${c.id}.webp`} alt={c.name} />
          {active === c.id && (
            <span className="landing-college-tip">{c.name}</span>
          )}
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
          <div className="landing-hero-side left">
            {HERO_ITEMS_LEFT.map((it) => (
              <span
                key={it.label}
                className="landing-chip"
                style={{ animationDelay: it.delay }}
              >
                <span className="landing-chip-emoji">
                  {(() => {
                    const Cmp = ICONS[it.icon];
                    return Cmp ? <Cmp size={26} strokeWidth={1.8} /> : null;
                  })()}
                </span>
                <span className="landing-chip-label">{it.label}</span>
              </span>
            ))}
          </div>
          <div className="landing-hero-side right">
            {HERO_ITEMS_RIGHT.map((it) => (
              <span
                key={it.label}
                className="landing-chip"
                style={{ animationDelay: it.delay }}
              >
                <span className="landing-chip-emoji">
                  {(() => {
                    const Cmp = ICONS[it.icon];
                    return Cmp ? <Cmp size={26} strokeWidth={1.8} /> : null;
                  })()}
                </span>
                <span className="landing-chip-label">{it.label}</span>
              </span>
            ))}
          </div>
        </div>

        <h1 className="landing-title">
          Why buy it for one day
          <br />
          when you can <span className="landing-highlight">PassIt</span>?
        </h1>
        <p className="landing-sub">
          The campus borrowing marketplace. Lend the things you rarely use,
          borrow the things you only need once, straight from students around
          you.
        </p>
        <div className="landing-cta-row">
          <Link href="/browse" className="button landing-cta">
            Start borrowing →
          </Link>
          <Link href="/listings/new" className="button secondary landing-cta">
            List an item
          </Link>
        </div>
        <p className="landing-note">
          ✓ UPM student emails only
          <br />✓ No payments, you text the lender directly
        </p>
      </section>

      {/* ---------- LIVE SWAP DEMO ---------- */}
      <section className="landing-demo">
        <h2 className="landing-h2">See it happen</h2>
        <div className="landing-swap" aria-live="polite">
          <div className={`landing-swap-card${swapStep >= 1 ? " out" : ""}`}>
            <span className="landing-swap-emoji">
              <Shirt size={40} strokeWidth={1.8} />
            </span>
            <p>Danial has a blazer he only wears for presentations</p>
            <span className="landing-tag">lender</span>
          </div>
          <div className={`landing-swap-arrow${swapStep >= 2 ? " zoom" : ""}`}>
            <span>PassIt</span>
            <ArrowRight size={42} strokeWidth={2} aria-hidden />
          </div>
          <div className={`landing-swap-card${swapStep >= 3 ? " in" : ""}`}>
            <span className="landing-swap-emoji">
              <Handshake size={40} strokeWidth={1.8} />
            </span>
            <p>Aiman needs a blazer for his internship interview tomorrow</p>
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
        <p className="landing-sub-sm">
          Hover or tap a crest, borrowing works across every residential
          college.
        </p>
        <CollegeStrip />
      </section>

      {/* ---------- FINAL CTA ---------- */}
      <section className="landing-final">
        <h2>Got something gathering dust?</h2>
        <p>Turn it into side income while it waits for its next adventure.</p>
        <div className="landing-cta-row">
          <Link href="/browse" className="button landing-cta">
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
        {(() => {
          const Cmp = ICONS[step.icon];
          return Cmp ? <Cmp size={34} strokeWidth={1.8} /> : null;
        })()}
      </span>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
    </div>
  );
}

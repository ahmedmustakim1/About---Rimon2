import React, { useRef, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { motion, useScroll, useTransform } from "framer-motion";
import htm from "htm";

const html = htm.bind(React.createElement);

/* ---------- FadeIn (reusable) ---------- */
const motionCache = {};
const getMotion = (tag) => (motionCache[tag] ||= motion.create(tag));

function FadeIn({ delay = 0, duration = 0.7, x = 0, y = 30, className, style, as = "div", children, ...rest }) {
  const Comp = getMotion(as);
  const variants = {
    hidden: { opacity: 0, x, y },
    visible: { opacity: 1, x: 0, y: 0 },
  };
  return html`<${Comp}
    className=${className}
    style=${style}
    variants=${variants}
    initial="hidden"
    whileInView="visible"
    viewport=${{ once: true, margin: "50px", amount: 0 }}
    transition=${{ duration, delay, ease: [0.25, 0.1, 0.25, 1] }}
    ...${rest}
  >${children}<//>`;
}

/* ---------- Scroll-driven character reveal ---------- */
function Char({ ch, index, total, progress }) {
  const p = index / total;
  const start = Math.max(0, p - 0.1);
  const end = Math.min(1, p + 0.05);
  const opacity = useTransform(progress, [start, end], [0.2, 1]);
  const display = ch === " " ? "\u00A0" : ch;
  return html`<span style=${{ position: "relative", display: "inline-block" }}>
    <span style=${{ opacity: 0 }} aria-hidden="true">${display}</span>
    <motion.span style=${{ position: "absolute", left: 0, top: 0, opacity }}>${display}</motion.span>
  </span>`;
}

function AnimatedText({ text, className, style }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.2"] });
  const total = text.length;
  // group characters into words so lines only wrap at spaces
  const tokens = useMemo(() => {
    const out = []; let word = []; let idx = 0;
    for (const ch of text) {
      if (ch === " ") {
        if (word.length) { out.push({ type: "word", chars: word }); word = []; }
        out.push({ type: "space", index: idx });
      } else word.push({ ch, index: idx });
      idx++;
    }
    if (word.length) out.push({ type: "word", chars: word });
    return out;
  }, [text]);

  return html`<p ref=${ref} className=${className} style=${style} aria-label=${text}>
    ${tokens.map((t, i) =>
      t.type === "space"
        ? html`<${Char} key=${i} ch=" " index=${t.index} total=${total} progress=${scrollYProgress} />`
        : html`<span key=${i} style=${{ display: "inline-block", whiteSpace: "nowrap" }}>
            ${t.chars.map((c) => html`<${Char} key=${c.index} ch=${c.ch} index=${c.index} total=${total} progress=${scrollYProgress} />`)}
          </span>`
    )}
  </p>`;
}

/* ---------- Hero: man whose head follows the cursor ---------- */
const FRAME_COUNT = 125;          // frames/000.webp ... 124.webp, ordered looking-left -> looking-right
const LAST = FRAME_COUNT - 1;
const CENTER = LAST / 2;
const frameSrc = (i) => `./assets/frames/${String(i).padStart(3, "0")}.webp`;

function Hero() {
  const baseRef = useRef(null);
  const topRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    // preload every frame so switching is instant
    for (let i = 0; i < FRAME_COUNT; i++) { const im = new Image(); im.src = frameSrc(i); }

    let target = CENTER, current = CENTER, lo = -1, hi = -1, raf;

    const onMove = (e) => {
      const rect = wrapRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const half = Math.max(window.innerWidth / 2, 1);
      let n = Math.max(-1, Math.min(1, (e.clientX - cx) / (half * 0.9)));
      n = Math.sign(n) * Math.pow(Math.abs(n), 0.75); // easier to reach full turn
      target = CENTER + n * CENTER;
    };
    const onLeave = () => { target = CENTER; };

    const tick = () => {
      current += (target - current) * 0.16;           // smooth head turn
      const l = Math.max(0, Math.min(LAST, Math.floor(current)));
      const h = Math.min(LAST, l + 1);
      const t = current - l;
      // blend between two neighbouring frames -> continuous motion
      if (l !== lo) { baseRef.current.src = frameSrc(l); lo = l; }
      if (h !== hi) { topRef.current.src = frameSrc(h); hi = h; }
      topRef.current.style.opacity = h === l ? 0 : Math.max(0, Math.min(1, t));
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  const imgStyle = { height: "min(78vh, 640px)", maxWidth: "92vw", objectFit: "contain" };

  return html`<section className="relative min-h-screen w-full flex items-end justify-center overflow-hidden px-5">
    <${FadeIn} y=${40} className="hero-heading absolute top-[14%] left-0 right-0 z-0 text-center font-black uppercase leading-none tracking-tight select-none"
      style=${{ fontSize: "clamp(4rem, 22vw, 340px)" }}>Rimon<//>
    <${FadeIn} y=${60} delay=${0.2} duration=${1} className="relative z-10 flex justify-center">
      <div ref=${wrapRef} className="man-mask relative">
        <img ref=${baseRef} src=${frameSrc(Math.round(CENTER))} alt="Rimon" draggable="false" className="block w-auto select-none" style=${imgStyle} />
        <img ref=${topRef} src=${frameSrc(Math.round(CENTER))} alt="" aria-hidden="true" draggable="false" className="absolute inset-0 w-auto select-none" style=${{ ...imgStyle, opacity: 0 }} />
      </div>
    <//>
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 text-[#BBCCD7]/60 text-xs uppercase tracking-[0.3em] animate-pulse">Scroll</div>
  </section>`;
}

/* ---------- About section (from the original prompt) ---------- */
const BASE = "https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/";
const decor = [
  { src: "moon_icon.11395d36.png", cls: "top-[4%] left-[1%] sm:left-[2%] md:left-[4%] w-[120px] sm:w-[160px] md:w-[210px]", delay: 0.1, x: -80 },
  { src: "p59_1.4659672e.png", cls: "bottom-[8%] left-[3%] sm:left-[6%] md:left-[10%] w-[100px] sm:w-[140px] md:w-[180px]", delay: 0.25, x: -80 },
  { src: "lego_icon-1.703bb594.png", cls: "top-[4%] right-[1%] sm:right-[2%] md:right-[4%] w-[120px] sm:w-[160px] md:w-[210px]", delay: 0.15, x: 80 },
  { src: "Group_134-1.2e04f3ce.png", cls: "bottom-[8%] right-[3%] sm:right-[6%] md:right-[10%] w-[130px] sm:w-[170px] md:w-[220px]", delay: 0.3, x: 80 },
];

const ABOUT_TEXT =
  "With more than five years of experience in design, i focus on branding, web design, and user experience, i truly enjoy working with businesses that aim to stand out and present their best image. Let's build something incredible together!";

function About() {
  return html`<section id="about" className="relative min-h-screen w-full flex flex-col items-center justify-center px-5 sm:px-8 md:px-10 py-20">
    ${decor.map((d) => html`<${FadeIn} key=${d.src} as="img" src=${BASE + d.src} alt="" aria-hidden="true"
      delay=${d.delay} x=${d.x} y=${0} duration=${0.9}
      className=${`absolute z-0 h-auto pointer-events-none ${d.cls}`} />`)}

    <div className="relative z-10 max-w-4xl w-full mx-auto flex flex-col items-center gap-16 sm:gap-20 md:gap-24">
      <div className="flex flex-col items-center gap-10 sm:gap-14 md:gap-16">
        <${FadeIn} as="h2" delay=${0} y=${40}
          className="hero-heading font-black uppercase leading-none tracking-tight text-center"
          style=${{ fontSize: "clamp(3rem, 12vw, 160px)" }}>About me<//>
        <${AnimatedText} text=${ABOUT_TEXT}
          className="text-[#D7E2EA] font-medium text-center leading-relaxed max-w-[560px]"
          style=${{ fontSize: "clamp(1rem, 2vw, 1.35rem)" }} />
      </div>

      <${FadeIn} delay=${0.3} y=${20}>
        <a href="#contact"
          className="inline-block rounded-full px-8 py-3 sm:px-10 sm:py-3.5 md:px-12 md:py-4 text-white font-medium uppercase tracking-widest text-xs sm:text-sm md:text-base opacity-100 hover:opacity-90 active:opacity-75 transition-opacity duration-200"
          style=${{
            background: "linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)",
            boxShadow: "0px 4px 4px rgba(181, 1, 167, 0.25), 4px 4px 12px #7721B1 inset",
            outline: "2px solid #E3E3E3",
            outlineOffset: "-3px",
          }}>Contact Me</a>
      <//>
    </div>
  </section>`;
}

function App() {
  return html`<main><${Hero} /><${About} /><div id="contact" style=${{ height: 1 }}></div></main>`;
}

createRoot(document.getElementById("root")).render(html`<${App} />`);

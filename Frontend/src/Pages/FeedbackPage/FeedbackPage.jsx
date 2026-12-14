import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getFeedback, getTargets } from "./feedbackApi";
import AddFeedbackModal from "./AddFeedbackModal";

/* ============================================================
   SETTINGS
   ============================================================ */

const SLOT_COUNT = 4; // user media shown at once on desktop and tablet
const ROTATE_MS = 3500; // desktop + tablet: one tile is swapped this often
const STORY_MS = 4500; // mobile: each moment stays this long, like a story
const TRANSITION_MS = { desktop: 900, tablet: 900, mobile: 650 }; // also drives the CSS (--dur)

const TYPES = [
  { id: "All", label: "All" },
  { id: "Trip", label: "Trips" },
  { id: "Event", label: "Events" },
];

// Desktop only: where each tile floats around the trip card, and how much it tilts
const SLOT_POS = [
  "left-[2%] top-[2%] h-[36%] w-[23%]",
  "right-[2%] top-[6%] h-[40%] w-[22%]",
  "left-[8%] bottom-[2%] h-[40%] w-[21%]",
  "right-[9%] bottom-0 h-[34%] w-[23%]",
];
const TILT = [-2, 1.5, 1.5, -1.5];

const PADDING = { desktop: "px-12 pb-24 pt-24", tablet: "px-6 pb-24 pt-24", mobile: "" };

/* ============================================================
   LOOK: colors and animations (same palette as the landing page)
   ============================================================ */

const STYLES = `
.fb-root {
  --ink: #0b2b33; --muted: #52666d; --teal: #0f9d8a; --coral: #ff6b4a; --paper: #f6faf9;
  --ease: cubic-bezier(.65, 0, .2, 1);
  color: var(--ink);
  touch-action: none; /* swipes are handled in useTripScroll, so the browser must not pan or pull-to-refresh */
}
.fb-root button { -webkit-tap-highlight-color: transparent; }

/* surfaces */
.fb-paper   { background: var(--paper); }
.fb-dots    { background-image: radial-gradient(rgba(11, 43, 51, .08) 1px, transparent 1px); background-size: 22px 22px; }
.fb-surface { background: #fff; border: 1px solid rgba(11, 43, 51, .07); box-shadow: 0 22px 44px -22px rgba(11, 43, 51, .32), 0 2px 6px rgba(11, 43, 51, .05); }
.fb-pill    { background: rgba(255, 255, 255, .9); backdrop-filter: blur(14px); border: 1px solid rgba(11, 43, 51, .07); box-shadow: 0 12px 30px -14px rgba(11, 43, 51, .3); }
.fb-chip    { background: #eaf2f0; }
.fb-chip:hover { background: #dfece9; }
.fb-coral   { background: var(--coral); color: #fff; box-shadow: 0 12px 24px -10px rgba(255, 107, 74, .7); }
.fb-coral:hover { filter: brightness(1.06); }
.fb-bg-teal { background: var(--teal); color: #fff; }
.fb-teal    { color: var(--teal); }
.fb-muted   { color: var(--muted); }

/* trip to trip: desktop and tablet wipe, mobile slides like a reel */
@keyframes fb-wipe-up    { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } }
@keyframes fb-wipe-down  { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0); } }
@keyframes fb-slide-up   { from { transform: translateY(100%); } to { transform: none; } }
@keyframes fb-slide-down { from { transform: translateY(-100%); } to { transform: none; } }
@keyframes fb-leave      { to { transform: translateY(calc(var(--d) * var(--shift) * -1)) scale(.94); opacity: .3; } }
@keyframes fb-fade       { from { opacity: 0; } to { opacity: 1; } }

.fb-wipe-up    { animation: fb-wipe-up var(--dur) var(--ease) both; }
.fb-wipe-down  { animation: fb-wipe-down var(--dur) var(--ease) both; }
.fb-slide-up   { animation: fb-slide-up var(--dur) var(--ease) both; }
.fb-slide-down { animation: fb-slide-down var(--dur) var(--ease) both; }
.fb-leave      { animation: fb-leave var(--dur) var(--ease) both; pointer-events: none; }
.fb-fade       { animation: fb-fade .8s ease both; }

/* inside a trip */
@keyframes fb-rise     { from { opacity: 0; transform: translateY(36px) scale(.92); } to { opacity: 1; transform: none; } }
@keyframes fb-float    { 50% { transform: translateY(-8px); } }
@keyframes fb-kenburns { to { transform: scale(1.08); } }
@keyframes fb-in       { from { opacity: 0; transform: scale(1.08); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes fb-out      { to { opacity: 0; } }
@keyframes fb-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes fb-bounce   { 50% { transform: translateY(5px); } }

.fb-rise     { animation: fb-rise .7s cubic-bezier(.2, .7, .2, 1) both; animation-delay: var(--delay, 0s); }
.fb-float    { animation: fb-float 6s ease-in-out infinite; animation-delay: var(--delay, 0s); }
.fb-kenburns { animation: fb-kenburns 20s ease-in-out infinite alternate; }
.fb-in       { animation: fb-in .9s ease both; }
.fb-out      { animation: fb-out .9s ease both; }
.fb-progress { animation: fb-progress linear both; }
.fb-bounce   { animation: fb-bounce 1.6s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .fb-root * { animation-duration: .01ms !important; animation-iteration-count: 1 !important; animation-delay: 0s !important; }
}
`;

/* ============================================================
   HELPERS
   ============================================================ */

// "mobile" | "tablet" | "desktop". Each one gets its own design, not a squeezed copy of the desktop.
const QUERIES = {
  desktop: "(min-width: 1024px) and (min-height: 600px) and (orientation: landscape)",
  tablet: "(min-width: 768px) and (min-height: 600px)",
};

function currentLayout() {
  if (window.matchMedia(QUERIES.desktop).matches) return "desktop";
  if (window.matchMedia(QUERIES.tablet).matches) return "tablet";
  return "mobile";
}

function useLayout() {
  const [layout, setLayout] = useState(currentLayout);
  useEffect(() => {
    const lists = Object.values(QUERIES).map((q) => window.matchMedia(q));
    const update = () => setLayout(currentLayout());
    lists.forEach((l) => l.addEventListener("change", update));
    return () => lists.forEach((l) => l.removeEventListener("change", update));
  }, []);
  return layout;
}

/* ============================================================
   SCROLL: wheel, trackpad, touch and keyboard all end up in go()
   ============================================================ */

const WHEEL_THRESHOLD = 40; // px of scrolling (added up) that means "next trip". Lower = more sensitive
const WHEEL_IDLE_MS = 120; // a pause this long means the scroll gesture is over
const SWIPE_DISTANCE = 45; // px of finger travel that counts as a swipe
const FLICK_DISTANCE = 20; // a quick flick can be shorter...
const FLICK_SPEED = 0.4; // ...if it is faster than this (px per ms)

// Some mice (Firefox) report lines or pages instead of pixels
function wheelPixels(e) {
  if (e.deltaMode === 1) return e.deltaY * 40;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight;
  return e.deltaY;
}

function useTripScroll({ go, index, busy, enabled }) {
  const wheel = useRef({ sum: 0, last: 0, lastSize: 0, settling: false });

  useEffect(() => {
    if (!enabled) return;
    const w = wheel.current;
    let touch = null;

    // Mouse wheel and trackpad. A trackpad sends many tiny events, and keeps sending shrinking ones
    // after the fingers lift. So we add the movement up, and then ignore the tail of the same swipe.
    function onWheel(e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // pinch zoom or sideways swipe
      const size = wheelPixels(e);
      const gap = e.timeStamp - w.last;
      const reversed = w.lastSize !== 0 && Math.sign(size) !== Math.sign(w.lastSize);
      const speedingUp = Math.abs(size) > Math.abs(w.lastSize) + 8; // a new swipe starts strong
      w.last = e.timeStamp;
      w.lastSize = size;

      if (busy.current) return; // a transition is playing
      if (gap > WHEEL_IDLE_MS || reversed) w.sum = 0;

      if (w.settling) {
        if (gap <= WHEEL_IDLE_MS && !reversed && !speedingUp) return; // still the tail of the last swipe
        w.settling = false;
        w.sum = 0;
      }

      w.sum += size;
      if (Math.abs(w.sum) >= WHEEL_THRESHOLD) {
        if (go(index + Math.sign(w.sum))) w.settling = true;
        w.sum = 0;
      }
    }

    // Touch: the trip changes while the finger is still moving, so it feels instant
    function onTouchStart(e) {
      const t = e.touches[0];
      touch = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, time: e.timeStamp, done: false } : null;
    }
    function onTouchMove(e) {
      if (!touch || touch.done || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - touch.x;
      const dy = touch.y - e.touches[0].clientY;
      // Only mostly-vertical movement counts, so sideways swipes can be used inside a trip
      if (Math.abs(dy) > SWIPE_DISTANCE && Math.abs(dy) > Math.abs(dx)) {
        touch.done = true;
        go(index + (dy > 0 ? 1 : -1));
      }
    }
    function onTouchEnd(e) {
      if (touch && !touch.done) {
        const dx = e.changedTouches[0].clientX - touch.x;
        const dy = touch.y - e.changedTouches[0].clientY;
        const speed = Math.abs(dy) / Math.max(1, e.timeStamp - touch.time);
        if (Math.abs(dy) > FLICK_DISTANCE && Math.abs(dy) > Math.abs(dx) && speed > FLICK_SPEED) go(index + (dy > 0 ? 1 : -1));
      }
      touch = null;
    }

    function onKey(e) {
      if (e.key === "ArrowDown" || e.key === "PageDown") go(index + 1);
      if (e.key === "ArrowUp" || e.key === "PageUp") go(index - 1);
    }

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [go, index, busy, enabled]);
}

// Cloudinary can give a still frame of a video if we ask for .jpg
function posterOf(url) {
  return url.replace(/\.[^./]+$/, ".jpg");
}

const thumb = (m) => (m.mediaType === "video" ? posterOf(m.url) : m.url);

// The trip's own image is the hero. If it has none, use the first user photo.
const coverOf = (group) => group.image || thumb(group.media[0]);

// One group per trip/event, holding ALL media of that trip so galleries never mix
function groupByTarget(items) {
  const groups = new Map();
  items.forEach((f) => {
    const key = `${f.targetType}:${f.targetId}`;
    if (!groups.has(key)) {
      groups.set(key, { key, type: f.targetType, name: f.targetName, image: f.targetImage, media: [] });
    }
    f.media.forEach((m) => groups.get(key).media.push({ ...m, user: f.user, title: f.title }));
  });
  return [...groups.values()].filter((g) => g.media.length > 0);
}

// Which media sits in a slot after `tick` swaps. Swaps go slot 0, 1, 2, 3, 0, 1... each taking the next media.
function poolIndexOf(size, slot, tick) {
  if (slot >= size) return null; // trip has fewer media than slots
  const swaps = Math.ceil(Math.max(0, tick - slot) / SLOT_COUNT);
  return (slot + swaps * SLOT_COUNT) % size;
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/* ============================================================
   BUILDING BLOCKS: media layers, tiles, trip card
   ============================================================ */

// One image or video poster, with who shared it
function Layer({ item, out }) {
  const label = item.title ? `${item.user.name}: ${item.title}` : item.user.name;
  return (
    <div className={`absolute inset-0 ${out ? "fb-out" : "fb-in"}`}>
      <img src={thumb(item)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      {item.mediaType === "video" && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="fb-pill grid h-11 w-11 place-items-center rounded-full pl-0.5">▶</span>
        </span>
      )}
      <span className="absolute bottom-2 left-2 max-w-[70%] truncate rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold shadow-sm">
        {label}
      </span>
    </div>
  );
}

// When the media changes, the old one fades out while the new one fades in
function Crossfade({ item }) {
  const [shown, setShown] = useState(item);
  const [before, setBefore] = useState(null);
  if (item.url !== shown.url) {
    setBefore(shown);
    setShown(item);
  }
  return (
    <>
      {before && <Layer key={before.url} item={before} out />}
      <Layer key={shown.url} item={shown} />
    </>
  );
}

// Small framed photo, used on desktop and tablet
function Tile({ item, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${item.mediaType} by ${item.user.name}`}
      className="group fb-surface block h-full w-full rounded-2xl p-1.5"
    >
      <span className="fb-chip relative block h-full w-full overflow-hidden rounded-xl">
        <Crossfade item={item} />
      </span>
    </button>
  );
}

function TripInfo({ group, summary, ruled }) {
  return (
    <>
      <p className="fb-teal flex items-center gap-2 text-sm font-semibold">
        <span className="h-px w-6 bg-current" />
        {group.type}
      </p>
      <h2 className="mt-1 text-2xl font-bold leading-tight tracking-tight xl:text-3xl">{group.name}</h2>
      <p className={`fb-muted mt-2 flex items-center gap-2 text-sm ${ruled ? "mt-3 border-t border-black/10 pt-3" : ""}`}>
        <span className="fb-bg-teal h-1.5 w-1.5 rounded-full" />
        {summary}
      </p>
    </>
  );
}

// Trip image in a white card, same style as the cards on the landing page
function TripCard({ group, summary, className }) {
  return (
    <div className={`fb-rise fb-surface flex flex-col rounded-[2rem] p-3 ${className}`} style={{ "--delay": "250ms" }}>
      <div className="fb-chip relative min-h-0 flex-1 overflow-hidden rounded-3xl">
        <img src={coverOf(group)} alt={group.name} className="fb-kenburns absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="px-2 pb-1 pt-4">
        <TripInfo group={group} summary={summary} ruled />
      </div>
    </div>
  );
}

/* ============================================================
   THREE STAGES: one design per device size
   ============================================================ */

// DESKTOP: trip card in the center, photos float around it and swap slowly
function DesktopStage({ group, summary, tiles }) {
  return (
    <div className="relative flex h-full items-center justify-center">
      <TripCard group={group} summary={summary} className="aspect-[4/5] h-[92%]" />
      {tiles.map(
        (tile, i) =>
          tile && (
            <div key={i} className={`fb-rise absolute ${SLOT_POS[i]}`} style={{ "--delay": `${400 + i * 100}ms` }}>
              <div className="fb-float h-full w-full" style={{ rotate: `${TILT[i]}deg` }}>
                {tile}
              </div>
            </div>
          )
      )}
    </div>
  );
}

// TABLET: trip card plus a 2x2 mosaic of bigger photos. Side by side when held wide, stacked when held tall.
function TabletStage({ group, summary, tiles }) {
  return (
    <div className="flex h-full flex-col gap-4 landscape:flex-row">
      <TripCard group={group} summary={summary} className="min-h-0 flex-[1.1] landscape:flex-[0_0_42%]" />
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-4">
        {tiles.map(
          (tile, i) =>
            tile && (
              <div key={i} className="fb-rise min-h-0" style={{ "--delay": `${350 + i * 100}ms`, rotate: `${TILT[i] / 2}deg` }}>
                {tile}
              </div>
            )
        )}
      </div>
    </div>
  );
}

// MOBILE: big trip photo on top, traveler moments play below like stories.
// Tap right or swipe left = next, tap left or swipe right = previous. Vertical swipe changes the trip.
function MobileStage({ group, summary, pool, paused, onOpenMedia }) {
  const [story, setStory] = useState(0);
  const [touchX, setTouchX] = useState(null);
  const item = pool[story];

  const step = (n) => setStory((s) => (s + n + pool.length) % pool.length);

  // Auto-advance. The timer restarts after every change, so a manual tap gets the full time too.
  useEffect(() => {
    if (paused || pool.length < 2) return;
    const id = setTimeout(() => setStory((s) => (s + 1) % pool.length), STORY_MS);
    return () => clearTimeout(id);
  }, [story, paused, pool.length]);

  function handleTouchEnd(e) {
    if (touchX === null) return;
    const distance = e.changedTouches[0].clientX - touchX;
    if (Math.abs(distance) > 40) step(distance < 0 ? 1 : -1);
    setTouchX(null);
  }

  return (
    <div className="flex h-full flex-col landscape:flex-row">
      <div className="fb-rise relative h-[40%] shrink-0 overflow-hidden rounded-b-[2rem] shadow-xl landscape:h-full landscape:w-[42%] landscape:rounded-b-none landscape:rounded-r-[2rem]">
        <img src={coverOf(group)} alt={group.name} className="fb-kenburns absolute inset-0 h-full w-full object-cover" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-24 pt-4">
        <div className="fb-rise" style={{ "--delay": "200ms" }}>
          <TripInfo group={group} summary={summary} />
        </div>

        <div
          className="fb-rise fb-surface relative min-h-0 flex-1 rounded-3xl p-1.5"
          style={{ "--delay": "350ms" }}
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={handleTouchEnd}
        >
          <div className="fb-chip relative h-full overflow-hidden rounded-[1.1rem]">
            <Crossfade item={item} />

            {pool.length > 1 && (
              <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-black/25">
                  <span
                    key={story}
                    className="fb-progress block h-full origin-left rounded-full bg-white"
                    style={{ animationDuration: `${STORY_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                  />
                </span>
                <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                  {story + 1}/{pool.length}
                </span>
              </div>
            )}

            <button type="button" aria-label="Previous moment" onClick={() => step(-1)} className="absolute inset-y-0 left-0 w-1/3" />
            <button type="button" aria-label="Next moment" onClick={() => step(1)} className="absolute inset-y-0 right-0 w-2/3" />

            <button
              type="button"
              onClick={() => onOpenMedia(pool, story)}
              className="fb-pill absolute bottom-3 right-3 z-10 rounded-full px-3.5 py-2 text-xs font-semibold"
            >
              {item.mediaType === "video" ? "▶ Play" : "View full"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   SCENE: one trip. It picks the stage for the current device.
   ============================================================ */

function Scene({ group, dir, layout, leaving, onOpenMedia }) {
  const [tick, setTick] = useState(0);
  const pool = group.media;
  const mobile = layout === "mobile";

  // Desktop and tablet: swap one tile every few seconds (only if the trip has more media than tiles)
  useEffect(() => {
    if (mobile || leaving || pool.length <= SLOT_COUNT) return;
    const id = setInterval(() => setTick((t) => t + 1), ROTATE_MS);
    return () => clearInterval(id);
  }, [mobile, leaving, pool.length]);

  const tiles = mobile
    ? []
    : Array.from({ length: SLOT_COUNT }, (_, i) => {
        const poolIndex = poolIndexOf(pool.length, i, tick);
        if (poolIndex === null) return null;
        return <Tile item={pool[poolIndex]} onOpen={() => onOpenMedia(pool, poolIndex)} />;
      });

  const travelers = new Set(pool.map((m) => m.user.name)).size;
  const summary = `${pool.length} ${pool.length === 1 ? "moment" : "moments"} from ${travelers} ${travelers === 1 ? "traveler" : "travelers"}`;

  // Going down reveals the next trip from the bottom, going up reveals it from the top
  const style = mobile ? "slide" : "wipe";
  const enter = dir === 0 ? "fb-fade" : `fb-${style}-${dir === 1 ? "up" : "down"} z-10`;

  return (
    <section
      className={`fb-paper absolute inset-0 overflow-hidden ${leaving ? "fb-leave" : enter}`}
      style={{ "--d": dir, "--shift": mobile ? "30%" : "12%", "--dur": `${TRANSITION_MS[layout]}ms` }}
    >
      {/* Soft tint of the trip image: every trip gets its own gentle color */}
      <img src={coverOf(group)} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150" />
      <div className="fb-dots absolute inset-0" />

      <div className={`relative h-full ${PADDING[layout]}`}>
        {layout === "desktop" && <DesktopStage group={group} summary={summary} tiles={tiles} />}
        {layout === "tablet" && <TabletStage group={group} summary={summary} tiles={tiles} />}
        {mobile && <MobileStage group={group} summary={summary} pool={pool} paused={leaving} onOpenMedia={onOpenMedia} />}
      </div>
    </section>
  );
}

/* ============================================================
   VIEWER: full-screen preview of one trip's images and videos
   ============================================================ */

function MediaViewer({ media, startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const [touchStartX, setTouchStartX] = useState(null);
  const item = media[index];
  const many = media.length > 1;

  function goNext() {
    setIndex((i) => (i + 1) % media.length);
  }
  function goPrev() {
    setIndex((i) => (i - 1 + media.length) % media.length);
  }

  // Keyboard: Esc closes, arrows move
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % media.length);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + media.length) % media.length);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [media.length, onClose]);

  // Swipe on phones
  function handleTouchEnd(e) {
    if (touchStartX === null) return;
    const distance = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 50) distance < 0 ? goNext() : goPrev();
    setTouchStartX(null);
  }

  const stop = (e) => e.stopPropagation();
  const arrow = "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/25 sm:grid";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b2b33]/95 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true">
      <div className="flex items-center justify-between p-4 text-white" onClick={stop}>
        <span className="text-sm">
          {index + 1} of {media.length}, by {item.user.name}
        </span>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-white/15 px-3 py-1 text-lg hover:bg-white/25">
          ✕
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6 sm:px-16"
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={handleTouchEnd}
      >
        {many && (
          <button type="button" aria-label="Previous" className={`${arrow} left-3`} onClick={(e) => { stop(e); goPrev(); }}>
            ‹
          </button>
        )}

        {item.mediaType === "video" ? (
          <video key={item.url} src={item.url} poster={posterOf(item.url)} controls autoPlay playsInline onClick={stop} className="max-h-full max-w-full rounded-2xl" />
        ) : (
          <img key={item.url} src={item.url} alt="" onClick={stop} className="max-h-full max-w-full rounded-2xl object-contain" />
        )}

        {many && (
          <button type="button" aria-label="Next" className={`${arrow} right-3`} onClick={(e) => { stop(e); goNext(); }}>
            ›
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   EXPLORE PANEL: the one place for filter + search + jump
   (a bottom sheet on phones, a centered card elsewhere)
   ============================================================ */

function ExplorePanel({ trips, typeFilter, onType, onPick, onClose }) {
  const [query, setQuery] = useState("");
  const rows = trips
    .map((group, index) => ({ group, index }))
    .filter(({ group }) => group.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-[#0b2b33]/30 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="fb-rise fb-surface w-full max-w-lg rounded-3xl p-4" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a trip or event"
          className="fb-chip w-full rounded-xl px-4 py-3 outline-none placeholder:text-[#52666d]/70 focus:ring-2 focus:ring-[#0f9d8a]/50"
        />

        <div className="mt-3 flex gap-2">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onType(t.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${typeFilter === t.id ? "fb-bg-teal" : "fb-chip"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <ul className="mt-3 max-h-[45vh] space-y-1 overflow-y-auto">
          {rows.map(({ group, index }) => (
            <li key={group.key}>
              <button type="button" onClick={() => onPick(index)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-black/5">
                <img src={coverOf(group)} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{group.name}</span>
                  <span className="fb-muted text-xs">
                    {group.type}, {group.media.length} {group.media.length === 1 ? "moment" : "moments"}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="fb-muted p-4 text-center text-sm">Nothing found</li>}
        </ul>
      </div>
    </div>
  );
}

/* ============================================================
   NAVIGATION: top pill (like the site navbar) + a next-trip peek on mobile
   ============================================================ */

function TopBar({ layout, position, total, filtered, onSearch, onShare }) {
  const mobile = layout === "mobile";
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 p-3 sm:p-4">
      <div className="fb-pill pointer-events-auto mx-auto flex max-w-6xl items-center gap-2 rounded-full p-1.5">
        {/* Using react-router? Swap this <a> for <Link to="/"> */}
        <a href="/" className={`flex items-center gap-2 rounded-full py-1 pl-1 font-semibold hover:bg-black/5 ${mobile ? "pr-1" : "pr-4"}`}>
          <span className="fb-chip fb-teal grid h-9 w-9 place-items-center rounded-full">←</span>
          <span className={mobile ? "sr-only" : ""}>Home</span>
        </a>

        <p className="flex-1 text-center text-sm font-semibold tabular-nums">{mobile ? `${position} / ${total}` : "What travelers say"}</p>

        <button type="button" onClick={onSearch} aria-label="Search and filter" className="fb-chip relative flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold">
          <SearchIcon />
          {!mobile && "Explore"}
          {filtered && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#ff6b4a] ring-2 ring-white" />}
        </button>

        <button type="button" onClick={onShare} className="fb-coral rounded-full px-4 py-2.5 text-sm font-semibold">
          {mobile ? "Share" : "Share your experience"}
        </button>
      </div>
    </header>
  );
}

// Mobile: shows the trip waiting below, so people know a swipe up is coming and can tap it too
function NextPeek({ peek, hint, onGo }) {
  return (
    <button type="button" onClick={() => onGo(peek.to)} className="fb-pill absolute inset-x-3 bottom-3 z-30 flex items-center gap-3 rounded-full p-2 pr-3 text-left">
      <img src={coverOf(peek.group)} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
      <span className="min-w-0 flex-1">
        <span className="fb-muted block text-xs">{peek.label}</span>
        <span className="block truncate font-semibold">{peek.group.name}</span>
      </span>
      <span className={`fb-bg-teal grid h-9 w-9 place-items-center rounded-full ${hint ? "fb-bounce" : ""}`}>↑</span>
    </button>
  );
}

/* ============================================================
   PAGE
   ============================================================ */

export default function FeedbackPage() {
  const layout = useLayout();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [reloadKey, setReloadKey] = useState(0);
  const [targets, setTargets] = useState([]); // only needed by the Add feedback form

  const [typeFilter, setTypeFilter] = useState("All");
  const [index, setIndex] = useState(0); // which trip is on screen
  const [leaving, setLeaving] = useState(null); // trip that is animating out
  const [dir, setDir] = useState(0); // 1 = going down, -1 = going up
  const busy = useRef(false); // blocks scroll while a transition plays

  const [modalOpen, setModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewer, setViewer] = useState(null); // { media, index }
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getTargets()
      .then(setTargets)
      .catch((error) => console.error("Could not load feedback targets:", error));
  }, []);

  // Photos and videos only. Page 1 shows right away, the rest loads quietly in the background
  // so search can find every trip. (For thousands of trips, switch to loading near the end.)
  useEffect(() => {
    let ignore = false;
    getFeedback({ feedbackType: "SPECIAL", page })
      .then((result) => {
        if (ignore) return;
        setItems((old) => (page === 1 ? result.items : [...old, ...result.items]));
        setStatus("ready");
        if (page < result.totalPages) setPage(page + 1);
      })
      .catch(() => !ignore && setStatus("error"));
    return () => {
      ignore = true;
    };
  }, [page, reloadKey]);

  // The page is full screen, so the browser page behind it should not scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
    };
  }, []);

  const visible = useMemo(() => {
    const groups = groupByTarget(items);
    return typeFilter === "All" ? groups : groups.filter((g) => g.type === typeFilter);
  }, [items, typeFilter]);

  const current = visible[index];
  const scenes = leaving ? [leaving, current] : [current];

  // Move to another trip. Ignored while a transition is playing.
  const go = useCallback(
    (to) => {
      if (busy.current || to < 0 || to >= visible.length || to === index) return false;
      busy.current = true;
      setDir(to > index ? 1 : -1);
      setLeaving(visible[index]);
      setIndex(to);
      setTimeout(() => {
        setLeaving(null);
        busy.current = false;
      }, TRANSITION_MS[layout]);
      return true;
    },
    [index, visible, layout]
  );

  // Wheel, trackpad, touch swipe and arrow keys all go to the next or previous trip
  const overlayOpen = Boolean(modalOpen || searchOpen || viewer);
  useTripScroll({ go, index, busy, enabled: !overlayOpen });

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") setSearchOpen(false);
      if (e.key === "/" && !overlayOpen) {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlayOpen]);

  function changeType(id) {
    setTypeFilter(id);
    setIndex(0);
    setLeaving(null);
    setDir(0);
  }

  function pickTrip(i) {
    setSearchOpen(false);
    go(i);
  }

  function retry() {
    setStatus("loading");
    setItems([]);
    setPage(1);
    setReloadKey((k) => k + 1);
  }

  function handleSuccess(kind) {
    setModalOpen(false);
    showNotice(kind === "normal" ? "Thanks! Your review is live." : "Thanks! Your photos and videos will appear after admin approval.");
  }

  function showNotice(text) {
    setNotice(text);
    setTimeout(() => setNotice(""), 5000);
  }

  // Mobile: the trip waiting below (or a way back to the start from the last one)
  const peek =
    visible.length < 2
      ? null
      : index < visible.length - 1
        ? { group: visible[index + 1], label: "Next trip", to: index + 1 }
        : { group: visible[0], label: "Back to the first trip", to: 0 };

  const stepBtn = "grid h-9 w-9 place-items-center rounded-full hover:bg-black/5 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <>
      <div className="fb-root fb-paper fixed inset-0 z-40 overflow-hidden overscroll-none">
        <style>{STYLES}</style>

        {/* Trips: the one leaving stays mounted until the new one has finished revealing */}
        {scenes.filter(Boolean).map((group) => (
          <Scene
            key={group.key}
            group={group}
            dir={dir}
            layout={layout}
            leaving={group === leaving}
            onOpenMedia={(media, i) => setViewer({ media, index: i })}
          />
        ))}

        {/* Nothing to show yet */}
        {!current && (
          <div className="grid h-full place-items-center p-6 text-center">
            {status === "loading" && <div className="fb-chip h-72 w-56 animate-pulse rounded-3xl" />}
            {status === "error" && (
              <div>
                <p>We could not load the gallery.</p>
                <button type="button" onClick={retry} className="fb-teal mt-2 font-semibold underline">
                  Try again
                </button>
              </div>
            )}
            {status === "ready" && (
              <div>
                <p className="text-lg font-bold">No photos or videos here yet</p>
                <p className="fb-muted mt-1 text-sm">Went on this trip? Be the first to share.</p>
              </div>
            )}
          </div>
        )}

        <TopBar
          layout={layout}
          position={visible.length ? index + 1 : 0}
          total={visible.length}
          filtered={typeFilter !== "All"}
          onSearch={() => setSearchOpen(true)}
          onShare={() => setModalOpen(true)}
        />

        {/* Desktop and tablet: previous / next */}
        {layout !== "mobile" && (
          <nav className="absolute inset-x-0 bottom-4 z-30 flex justify-center px-4">
            <div className="fb-pill flex items-center gap-1 rounded-full p-1.5 text-sm font-semibold">
              <button type="button" aria-label="Previous trip" disabled={index === 0} onClick={() => go(index - 1)} className={stepBtn}>
                ↑
              </button>
              <span className="min-w-16 text-center tabular-nums">
                {visible.length ? index + 1 : 0} / {visible.length}
              </span>
              <button type="button" aria-label="Next trip" disabled={index >= visible.length - 1} onClick={() => go(index + 1)} className={stepBtn}>
                ↓
              </button>
            </div>
          </nav>
        )}

        {/* Desktop only: side dots for a quick jump when there are a few trips */}
        {layout === "desktop" && visible.length > 1 && visible.length <= 12 && (
          <div className="absolute right-5 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-2">
            {visible.map((group, i) => (
              <button
                key={group.key}
                type="button"
                aria-label={`Go to ${group.name}`}
                onClick={() => go(i)}
                className={`w-1.5 rounded-full transition-all duration-500 ${i === index ? "fb-bg-teal h-8" : "h-1.5 bg-black/15 hover:bg-black/30"}`}
              />
            ))}
          </div>
        )}

        {layout !== "mobile" && index === 0 && visible.length > 1 && (
          <p className="fb-muted pointer-events-none absolute inset-x-0 bottom-20 z-30 text-center text-xs">
            {layout === "desktop" ? "Scroll to explore" : "Swipe up to explore"}
          </p>
        )}

        {layout === "mobile" && peek && <NextPeek peek={peek} hint={index === 0} onGo={go} />}

        {searchOpen && (
          <ExplorePanel trips={visible} typeFilter={typeFilter} onType={changeType} onPick={pickTrip} onClose={() => setSearchOpen(false)} />
        )}

        {viewer && <MediaViewer media={viewer.media} startIndex={viewer.index} onClose={() => setViewer(null)} />}

        {notice && (
          <p role="status" className="fb-pill fixed bottom-24 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full px-5 py-3 text-sm font-medium">
            {notice}
          </p>
        )}
      </div>

      {/* Outside the page wrapper, so the form keeps its own look */}
      {modalOpen && <AddFeedbackModal targets={targets} onClose={() => setModalOpen(false)} onSuccess={handleSuccess} />}
    </>
  );
}
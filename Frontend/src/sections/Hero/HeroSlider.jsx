import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiComponents from "../../apis/apiComponents";
import useReducedMotion from "../../Components/Animations/useReducedMotion";

const API_URL = "/get-trips";

// ---------------------------------------------
// Repeated styles
// ---------------------------------------------

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-orange-400";

// Orange button ("Book a seat")
const primaryBtn = `rounded-full bg-orange-500 px-[22px] py-3 text-base font-semibold text-white shadow-lg shadow-orange-500/30 transition hover:-translate-y-0.5 hover:bg-orange-600 md:px-9 md:py-[19px] md:text-lg ${focusRing}`;

// White outline button ("Explore")
const ghostBtn = `rounded-full border border-white/70 px-[22px] py-3 text-base font-semibold text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/15 md:px-9 md:py-[19px] md:text-lg ${focusRing}`;

// Round arrow buttons
const arrowBtn = `grid h-11 w-11 place-items-center rounded-full border border-white/60 bg-black/25 text-lg text-white backdrop-blur-md transition hover:border-orange-500 hover:bg-orange-500 md:h-[54px] md:w-[54px] md:text-2xl ${focusRing}`;

// Same side space for the content and the controls
const sidePadding = "px-5 sm:px-10 lg:px-[4%]";
const sideInset = "inset-x-5 sm:inset-x-10 lg:inset-x-[4%]";

// Buttons on the empty screen
const emptyPrimary = `min-h-12 rounded-full bg-orange-500 px-[1.35rem] py-3 font-bold text-white shadow-lg shadow-orange-500/30 transition hover:-translate-y-0.5 hover:bg-orange-600 ${focusRing}`;
const emptySecondary = `min-h-12 rounded-full border border-white/45 bg-white/5 px-[1.35rem] py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-white/10 ${focusRing}`;

// Turns one Trip from the database into the shape this slider uses
const toSlide = (trip) => ({
  _id: trip._id,
  title: trip.to, // big title, e.g. "Goa"
  tag: `From ${trip.from} | ${new Date(trip.date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  })}`, // e.g. "From Jaipur | 05 Jan"
  description: trip.roadmap.map((stop) => stop.place).join(" → "), // e.g. "Jaipur → Udaipur → Goa"

  // Ask Cloudinary for smaller copies so the hero loads fast
  backgroundImage: trip.banner.url.replace("/upload/", "/upload/w_1920,q_auto,f_auto/"),
  cardImage: trip.thumbnail.url.replace("/upload/", "/upload/w_600,h_850,c_fill,q_auto,f_auto/"),

  price: trip.pricePerHead,
  durationDays: trip.duration,
  tripType: trip.tripType,
});

// One small stat: big value + small label
function Stat({ value, label }) {
  return (
    <div>
      <strong className="block text-lg font-semibold leading-tight md:text-[28px]">
        {value}
      </strong>
      <span className="text-sm text-white/70 md:text-base">{label}</span>
    </div>
  );
}

export default function HeroSlider() {
  const navigate = useNavigate();

  const [slides, setSlides] = useState([]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();

  // Get trips from the API and convert them into slides
  useEffect(() => {
    apiComponents
      .get(API_URL)
      .then((res) => setSlides(res.data.data.map(toSlide)))
      .catch((err) => console.error("Hero failed to load:", err));
  }, []);

  // Automatically move to the next slide every 3 seconds.
  // Hovering does not affect autoplay; clicking toggles pause/resume.
  useEffect(() => {
    if (slides.length === 0 || paused || reducedMotion) return;

    const timer = setTimeout(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 3000);

    return () => clearTimeout(timer);
  }, [active, paused, reducedMotion, slides.length]);

  // Render an empty hero while loading
  if (slides.length === 0) {
    return (
      <section
        // -mt-[94px] pulls the hero up behind the navbar (0.75rem + 5rem + 2px)
        className="relative isolate -mt-[94px] grid min-h-[72svh] place-items-center overflow-hidden bg-[#06261d] bg-[image:radial-gradient(ellipse_at_75%_30%,rgba(249,115,22,0.18),transparent_42%),linear-gradient(135deg,#052e22,#0b3d2e)] px-5 pb-16 pt-32 text-center text-white"
      >
        {/* Soft ring in the background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[18%] inset-y-[12%] -z-10 rounded-full border border-orange-300/15 shadow-[0_0_0_4rem_rgba(255,255,255,0.018),0_0_0_8rem_rgba(255,255,255,0.012)]"
        />

        <div className="w-[min(100%,46rem)] motion-safe:animate-[hero-in_0.75s_ease_both]">
          <span className="inline-flex items-center gap-[0.6rem] rounded-full border border-orange-500/60 bg-orange-500/10 px-[0.9rem] py-[0.55rem] text-xs font-bold tracking-[0.08em] text-orange-50">
            <span className="h-[0.45rem] w-[0.45rem] rounded-full bg-orange-500 shadow-[0_0_0_0.25rem_rgba(249,115,22,0.16)]" />
            New journeys coming soon
          </span>

          <h2 className="mt-6 text-[clamp(2.5rem,6vw,5.3rem)] font-bold leading-[0.98] tracking-[-0.06em] text-white [text-wrap:balance] motion-safe:[clip-path:inset(0_100%_0_0)] motion-safe:animate-[hero-type_850ms_steps(28,end)_120ms_both]">
            No trips or experiences{" "}
            <span className="text-orange-500">right now</span>
          </h2>

          <p className="mx-auto mt-[1.1rem] max-w-[32rem] text-base leading-[1.7] text-white/80">
            New trips and experiences will appear here as they become available.
          </p>

          <div className="mt-[1.8rem] flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate("/destinations")}
              className={emptyPrimary}
            >
              Explore destinations
            </button>

            <button
              onClick={() => navigate("/contact")}
              className={emptySecondary}
            >
              Contact us
            </button>
          </div>
        </div>
      </section>
    );
  }

  const goNext = () => {
    setActive((current) => (current + 1) % slides.length);
  };

  const goPrev = () => {
    setActive((current) => (current - 1 + slides.length) % slides.length);
  };

  const current = slides[active];

  // Upcoming destination cards
  const upcoming = [];

  for (let i = 1; i <= 4 && i < slides.length; i++) {
    const index = (active + i) % slides.length;
    upcoming.push({ slide: slides[index], index });
  }

  // Pause/resume only when the hero background area is clicked
  const togglePause = (event) => {
    // Ignore clicks on buttons, cards, or other interactive elements
    if (event.target.closest("button, .heroCard")) return;

    setPaused((previous) => !previous);
  };

  return (
    <section
      // -mt-[94px] pulls the hero up behind the navbar (0.75rem + 5rem + 2px)
      className="relative isolate -mt-[94px] min-h-[100svh] overflow-hidden bg-[#06261d] text-white md:h-[100svh] md:min-h-[600px]"
      id="destinations"
      onClick={togglePause}
      aria-label="Featured trips carousel"
    >
      {/* Background images (crossfade, slow zoom on bigger screens) */}
      {slides.map((slide, index) => (
        <div
          key={slide._id}
          className={`absolute inset-0 -z-20 bg-cover bg-center transition-opacity duration-1000 md:scale-[1.04] md:[transition:opacity_1.1s_ease,transform_7s_ease] ${
            index === active ? "opacity-100 md:scale-100" : "opacity-0"
          }`}
          style={{
            backgroundImage: `url(${slide.backgroundImage})`,
          }}
        />
      ))}

      {/* Dark green overlay: mobile = dark at the bottom, desktop = dark on the left */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#052e22]/30 to-[#052e22]/90 md:bg-gradient-to-r md:from-[#052e22]/90 md:via-[#052e22]/55 md:to-[#052e22]/20" />
      <div className="absolute inset-0 -z-10 hidden bg-gradient-to-t from-black/40 via-transparent to-transparent md:block" />

      {/* Content */}
      <div
        className={`relative z-10 flex min-h-[100svh] flex-col items-start justify-end gap-[22px] pb-[84px] pt-[110px] md:h-full md:min-h-0 md:pb-[110px] md:pt-[120px] lg:flex-row lg:items-end lg:justify-between lg:gap-10 ${sidePadding}`}
      >
        {/* Left: active slide information */}
        <div
          className="max-w-[560px] motion-safe:animate-[hero-in_0.8s_cubic-bezier(0.2,0.7,0.2,1)_both] md:max-w-[650px]"
          key={current._id}
        >
          <span className="inline-block rounded-full border border-orange-500 bg-orange-500/15 px-3.5 py-1.5 text-[13px] text-orange-50 backdrop-blur-md md:px-4 md:py-2 md:text-base">
            {current.tag}
          </span>

          {/* On desktop the title is revealed like typing */}
          <h1 className="mt-3.5 text-[clamp(44px,12vw,96px)] font-bold leading-none tracking-[-1px] md:mt-5 md:text-[clamp(4rem,5.5vw,6.5rem)] md:leading-[0.92] md:tracking-[-0.04em] md:[text-wrap:balance] md:motion-safe:[clip-path:inset(0_100%_0_0)] md:motion-safe:animate-[hero-type_850ms_steps(20,end)_180ms_both] text-white">
            {current.title}
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-white/85 md:mt-5 md:text-lg xl:text-xl">
            {current.description}
          </p>

          <div className="mt-[22px] flex flex-wrap gap-x-[22px] gap-y-4 md:mt-7 md:gap-x-10">
            <Stat value={current.tripType} label="Trip type" />
            <Stat
              value={`₹${current.price.toLocaleString("en-IN")}`}
              label="Per person"
            />
            <Stat value={`${current.durationDays} days`} label="Duration" />
          </div>

          <div className="mt-5 flex flex-wrap gap-3 md:mt-9 md:gap-4">
            <button
              className={primaryBtn}
              onClick={() => navigate(`/trip/${current._id}`)}
            >
              Book a seat
            </button>

            <button className={ghostBtn} onClick={() => navigate("/package")}>
              Explore
            </button>
          </div>
        </div>

        {/* Right: upcoming destination cards */}
        {upcoming.length > 0 && (
          <div className="shrink-0">
            {/* Heading is hidden on phones */}
            <p className="mb-3 hidden text-base text-white/80 md:block">
              <span className="mr-3 text-xs font-semibold tracking-[0.2em] text-orange-400">
                UP NEXT
              </span>
              Choose another journey
            </p>

            <div
              className="flex gap-2.5 motion-safe:animate-[hero-cards_0.6s_ease_both] md:gap-4 xl:gap-5"
              key={`cards-${active}`}
            >
              {upcoming.map(({ slide, index }, position) => (
                <button
                  key={slide._id}
                  type="button"
                  // Phones show only 3 cards, bigger screens show all 4
                  className={`heroCard relative aspect-[3/4] w-[84px] shrink-0 overflow-hidden rounded-[14px] border-2 border-white/40 bg-cover bg-center p-0 text-left transition duration-300 hover:-translate-y-1.5 hover:border-white md:w-[130px] md:rounded-[22px] md:border-white/80 lg:w-[clamp(110px,11vw,211px)] ${
                    position > 2 ? "hidden md:block" : ""
                  } ${focusRing}`}
                  style={{
                    backgroundImage: `url(${
                      slide.cardImage || slide.backgroundImage
                    })`,
                  }}
                  aria-label={`Show ${slide.title} trip`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActive(index);
                  }}
                >
                  {/* Dark fade at the bottom so the text is readable */}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-8 md:p-4 md:pt-14">
                    {slide.tripType && (
                      <span className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-orange-300">
                        {slide.tripType}
                      </span>
                    )}

                    <span className="block text-sm font-semibold leading-tight md:text-xl">
                      {slide.title}
                    </span>

                    {/* Price is hidden on phones */}
                    <span className="mt-0.5 hidden text-base text-white/85 md:block">
                      ₹{slide.price.toLocaleString("en-IN")} / person
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Counter and navigation arrows */}
      <div
        className={`absolute bottom-[22px] z-20 flex items-center justify-between md:bottom-8 ${sideInset}`}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="text-sm font-bold tabular-nums tracking-wider md:text-xl">
          {String(active + 1).padStart(2, "0")} /{" "}
          {String(slides.length).padStart(2, "0")}
        </span>

        <div className="flex gap-2.5">
          <button
            className={arrowBtn}
            onClick={goPrev}
            aria-label="Previous slide"
          >
            ←
          </button>

          <button
            className={arrowBtn}
            onClick={goNext}
            aria-label="Next slide"
          >
            →
          </button>
        </div>
      </div>

      {/* Orange progress bar (also controls the 3 second timing) */}
      <div
        className="absolute inset-x-0 bottom-0 z-30 h-1 bg-orange-500/20"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          key={`bar-${active}-${paused}`}
          className="h-full w-0 bg-orange-500 motion-safe:animate-[hero-fill_3s_linear_forwards]"
          style={{
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      </div>

      {/* Optional pause indicator */}
      {paused && (
        <span className="pointer-events-none absolute right-6 top-[100px] z-20 whitespace-nowrap rounded-lg bg-black/55 px-3 py-2 text-xs md:left-1/2 md:right-auto md:top-auto md:bottom-8 md:-translate-x-1/2 md:rounded-full md:border md:border-white/20 md:px-4 md:text-sm md:backdrop-blur-md">
          Paused — click the background to resume
        </span>
      )}
    </section>
  );
}
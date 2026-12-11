import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bed,
  Bus,
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Navigation,
  Route,
  ShieldCheck,
  Sparkles,
  Utensils,
  UserRound,
  Users,
  X,
} from "lucide-react";
import CheckoutModal from "./CheckoutModal";
import useAuthStore from "../../Stores/authStore";
import apiTrip from "../../apis/apiTrip";

const API_URL = "/get";
const DAY = 86400000;

// Used to show which meals are included and which are not
const ALL_MEALS = ["Breakfast", "Lunch", "Dinner", "Snacks", "Tea / Coffee"];

// Keep in sync with Backend/src/constants/tripConstants.js.
const REGULAR_TERMS = [
  "Your seat is confirmed only after the payment is complete.",
  "Carry a valid government ID proof on the trip.",
  "Reach the pickup point 15 minutes before the pickup time.",
  "Cancellation and refund follow the Pack&Go cancellation policy.",
  "The plan can change because of weather or road conditions.",
];

// Category slugs are stored directly on Trip.category.
const CATEGORY_INFO = {
  "curated-trips": { label: "Curated trip", noun: "trip", guideLabel: "Your guide" },
  "adventure-outdoors": { label: "Adventure", noun: "adventure", guideLabel: "Instructor" },
  "festivals-celebrations": { label: "Festival", noun: "festival", guideLabel: "Host" },
  "social-gatherings": { label: "Social gathering", noun: "event", guideLabel: "Host" },
  "networking-meetups": { label: "Networking meetup", noun: "meetup", guideLabel: "Host" },
};

const CATEGORY_DETAIL_LABELS = {
  eventType: "Event type",
  customEventType: "Custom event type",
  activityType: "Activity",
  customActivityType: "Custom activity",
  duration: "Activity duration",
  durationUnit: "Duration unit",
  difficultyLevel: "Difficulty",
  minimumAge: "Minimum age",
  maximumAge: "Maximum age",
  ageGroup: "Age group",
  fitnessRequirement: "Fitness level",
  equipmentProvided: "Equipment provided",
  whatToBring: "What to bring",
  safetyInstructions: "Safety instructions",
  guideIncluded: "Guide included",
  whatsIncluded: "What's included",
  whatsExcluded: "What's excluded",
  dressCode: "Dress code",
  customDressCode: "Custom dress code",
  atmosphere: "Atmosphere",
  foodAndDrinks: "Food and drinks",
  specialInstructions: "Special instructions",
  startTime: "Start time",
  endTime: "End time",
};

// ---------- Helpers ----------

// 6499 -> ₹6,499
const money = (amount) =>
  amount !== null && amount !== undefined && amount !== "" && Number.isFinite(Number(amount))
    ? `₹${Number(amount).toLocaleString("en-IN")}`
    : "Price unavailable";

// (1, "Day") -> "1 Day", (3, "Day") -> "3 Days"
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// "06:30" -> "6:30 AM"
const formatTime = (time) => {
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return time || "";
  const [hourText, minute] = time.split(":");
  const hour = Number(hourText);
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
};

// Stay and travel can also be "Not included" or "Not needed"
const isIncluded = (tier) => Boolean(tier) && tier !== "Not included" && tier !== "Not needed";

const humanizeKey = (key) =>
  String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());

const detailValue = (value, key) => {
  if (value === null || value === undefined || value === "") return "";
  if (key === "startTime" || key === "endTime") return formatTime(String(value));
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.map((item) => detailValue(item)).filter(Boolean).join(", ");
  }
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([childKey, childValue]) => {
        const text = detailValue(childValue, childKey);
        return text ? `${CATEGORY_DETAIL_LABELS[childKey] || humanizeKey(childKey)}: ${text}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if ((key === "minimumAge" || key === "maximumAge") && Number.isFinite(Number(value))) {
    return `${value} years`;
  }
  return String(value);
};

const categoryDetailsList = (details) => {
  if (!details || typeof details !== "object" || Array.isArray(details)) return [];
  return Object.entries(details)
    .filter(([key]) => key !== "durationUnit" || !Object.prototype.hasOwnProperty.call(details, "duration"))
    .map(([key, value]) => ({
      key,
      label: CATEGORY_DETAIL_LABELS[key] || humanizeKey(key),
      value: key === "duration" && details.durationUnit
        ? `${detailValue(value, key)} ${String(details.durationUnit).replaceAll("-", " ")}`
        : detailValue(value, key),
    }))
    .filter((item) => item.value);
};

// ---------- Styles used in many places ----------

// The colors of this page are set once here and used like text-(--ink) or bg-(--soft).
const THEME = {
  "--ink": "#0c2433",
  "--muted": "#4d6470",
  "--line": "#d3e4e1",
  "--soft": "#e7f2f0",
  "--navy": "#0f2b40",
  "--teal": "#0a766c",
  "--coral": "#ff6a4d",
  "--gold-soft": "#f8ecd2",
  "--gold-ink": "#7a5410",
};

const headingFont = "font-['Bricolage_Grotesque',sans-serif]";
const card = "rounded-2xl border border-(--line) bg-white p-6 shadow-[0_12px_30px_rgba(12,36,51,0.06)]";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--teal)";

// ---------- Small pieces ----------

// Wrapper for the whole page (also used by the loading and error screens)
function Page({ children }) {
  return (
    <div
      style={THEME}
      className="mx-auto w-[min(1200px,92%)] pb-16 pt-6 font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-(--ink) sm:pt-8"
    >
      {children}
    </div>
  );
}

function BackButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`mb-4 inline-flex h-10 items-center gap-2 rounded-full border border-(--line) bg-white px-4 text-sm font-semibold transition hover:bg-(--soft) ${focusRing}`}
    >
      <ArrowLeft size={16} />
      Back
    </button>
  );
}

// A card with a title. `note` is small text on the right of the title.
function Section({ id, title, note, children }) {
  return (
    <section id={id} className={`${card} scroll-mt-28 rounded-[24px] p-5 sm:p-7`}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-(--line) pb-4">
        <h2 className={`${headingFont} text-xl font-bold tracking-tight sm:text-2xl`}>{title}</h2>
        {note && <span className="text-sm text-(--muted)">{note}</span>}
      </div>
      {children}
    </section>
  );
}

// One small fact (label on top, value below)
function Fact({ label, value }) {
  return (
    <div className="min-w-0 rounded-2xl border border-(--line) bg-white px-4 py-4 shadow-[0_6px_18px_rgba(12,36,51,0.035)]">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-(--muted)">{label}</p>
      <p className="break-words text-sm font-bold leading-relaxed text-(--ink)">{value}</p>
    </div>
  );
}

// One tile in "What's included" (stay, travel or meals)
function IncludeTile({ icon, label, included, children }) {
  return (
    <div className={`rounded-xl p-4 ${included ? "bg-(--soft)" : "bg-[#f1f4f4] text-(--muted)"}`}>
      <div className="mb-3 flex items-center justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-(--navy)">{icon}</span>
        {included ? <Check size={18} className="text-(--teal)" /> : <X size={18} />}
      </div>
      <p className="text-xs text-(--muted)">{label}</p>
      {children}
    </div>
  );
}

// Pickup or drop: time and place
function TimeCard({ label, time, place }) {
  return (
    <div className="rounded-xl bg-(--soft) p-4">
      <p className="flex items-center gap-1.5 text-xs text-(--muted)">
        <Clock size={14} />
        {label}
      </p>
      <p className={`${headingFont} mt-1 text-2xl font-bold`}>
        {time ? formatTime(time) : "To be confirmed"}
      </p>
      {place && (
        <p className="mt-0.5 flex items-center gap-1.5 text-sm">
          <MapPin size={14} />
          {place}
        </p>
      )}
      {!place && <p className="mt-0.5 text-sm text-(--muted)">Location to be confirmed</p>}
    </div>
  );
}

// Full-screen itinerary experience. The original trip data is passed in unchanged.
function ItineraryModal({ stops, totalDays, onClose }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <>
      <style>{`
        @keyframes itineraryBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes itineraryPanelIn {
          from { opacity: 0; transform: translateY(24px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .itinerary-backdrop { animation: itineraryBackdropIn .22s ease-out both; }
        .itinerary-panel { animation: itineraryPanelIn .32s cubic-bezier(.2,.8,.2,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .itinerary-backdrop, .itinerary-panel { animation: none; }
        }
      `}</style>

      <div
        className="itinerary-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-[#071824]/70 p-0 backdrop-blur-sm sm:items-center sm:p-5"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        role="presentation"
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="itinerary-modal-title"
          className="itinerary-panel relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] bg-[#f7faf9] shadow-2xl sm:max-h-[88vh] sm:rounded-[28px]"
        >
          <header className="relative overflow-hidden bg-(--navy) px-5 pb-6 pt-6 text-white sm:px-8 sm:pt-8">
            <div className="absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-white/5" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                  <Route size={14} />
                  YOUR TRIP ROUTE
                </div>
                
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/70">
                  Follow your route and explore what each destination has planned.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close itinerary"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <div className="flex items-center gap-2 text-xs text-white/65">
                  <MapPin size={14} /> Destinations
                </div>
                <p className={`${headingFont} mt-1 text-2xl font-bold text-white`}>
                  {stops.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <div className="flex items-center gap-2 text-xs text-white/65">
                  <CalendarDays size={14} /> Total duration
                </div>
                <p className={`${headingFont} mt-1 text-2xl font-bold text-white`}>
                  {plural(totalDays, "day")}
                </p>
              </div>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-(--teal)">Your roadmap</p>
                <p className={`${headingFont} mt-1 text-lg font-bold text-(--ink)`}>A path worth taking</p>
              </div>
              <span className="rounded-full bg-(--soft) px-3 py-1.5 text-xs font-semibold text-(--teal)">
                {stops.length} {stops.length === 1 ? "stop" : "stops"}
              </span>
            </div>

            <ol className="relative">
              {stops.map((stop, index) => (
                <li key={`${stop.place}-${index}`} className="relative grid grid-cols-[42px_minmax(0,1fr)] gap-3 pb-6 last:pb-0 sm:grid-cols-[52px_minmax(0,1fr)] sm:gap-4">
                  {index !== stops.length - 1 && (
                    <span className="absolute bottom-0 left-[19px] top-10 w-px bg-gradient-to-b from-(--teal) to-(--line) sm:left-[23px]" />
                  )}
                  <div className="relative z-10 grid h-10 w-10 place-items-center rounded-full border-[3px] border-white bg-(--teal) text-sm font-extrabold text-white shadow-[0_3px_12px_rgba(10,118,108,.22)] sm:h-12 sm:w-12">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <article className="rounded-2xl border border-(--line) bg-white p-4 shadow-[0_8px_24px_rgba(12,36,51,.045)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(12,36,51,.08)] sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-(--soft) px-3 py-1 text-xs font-bold text-(--teal)">
                        <CalendarDays size={13} />
                        {stop.label}
                      </span>
                      <span className="text-xs font-medium text-(--muted)">
                        {plural(stop.days, "day")} here
                      </span>
                    </div>
                    <h3 className={`${headingFont} mt-3 text-xl font-bold text-(--ink) sm:text-2xl`}>
                      {stop.place}
                    </h3>
                    {stop.note ? (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-(--muted)">
                        {stop.note}
                      </p>
                    ) : (
                      <p className="mt-2 text-sm text-(--muted)">Explore this destination during your trip.</p>
                    )}
                    {index !== stops.length - 1 && (
                      <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-(--teal)">
                        <Navigation size={13} />
                        <span>Next destination</span>
                        <ArrowRight size={13} />
                      </div>
                    )}
                  </article>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed border-(--line) bg-white/70 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--gold-soft) text-(--gold-ink)">
                <Check size={18} />
              </span>
              <div>
                <p className="text-sm font-bold text-(--ink)">That’s the complete route</p>
                <p className="mt-0.5 text-xs leading-relaxed text-(--muted)">Every stop in your itinerary, all in one place.</p>
              </div>
            </div>
          </div>

          <footer className="border-t border-(--line) bg-white px-5 py-4 sm:px-8">
            <button
              type="button"
              onClick={onClose}
              className={`h-12 w-full rounded-xl bg-(--navy) px-5 text-sm font-bold text-white transition hover:bg-(--teal) ${focusRing}`}
            >
              Back to trip details
            </button>
          </footer>
        </section>
      </div>
    </>
  );
}

// ---------- The page ----------

export default function TripDetails() {
  const { id } = useParams(); // the trip id from the URL: /trips/:id
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const checkoutQuery = new URLSearchParams(location.search);
  const checkoutOutcome = checkoutQuery.get("checkout");
  const checkoutBookingId = checkoutQuery.get("bookingId");

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadedTripId, setLoadedTripId] = useState(null);
  const [checkoutReturn] = useState(() =>
    ["success", "cancelled"].includes(checkoutOutcome) && checkoutBookingId
      ? { bookingId: checkoutBookingId, outcome: checkoutOutcome }
      : null
  );
  const [showCheckout, setShowCheckout] = useState(() =>
    Boolean(location.state?.openCheckout || checkoutReturn)
  );
  const [showItinerary, setShowItinerary] = useState(false);

  // Get this trip from the API
  useEffect(() => {
    let cancelled = false;
    (id ? apiTrip.get(`${API_URL}/${id}`) : Promise.resolve(null))
      .then((res) => {
        if (cancelled) return;
        if (!id) {
          setTrip(null);
          setError("A trip ID is required to view these details.");
          setLoadedTripId(id);
          return;
        }
        const responseTrip = res.data?.data;
        if (
          res.data?.success === false ||
          !responseTrip ||
          typeof responseTrip !== "object" ||
          Array.isArray(responseTrip)
        ) {
          setTrip(null);
          setError(res.data?.message || "Trip details were not available.");
          setLoadedTripId(id);
          return;
        }
        setTrip(responseTrip);
        setError("");
        setLoadedTripId(id);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Trip failed to load:", err.response?.status, err.response?.data || err.message);
        setTrip(null);
        setError(
          err.response?.data?.message ||
            err.response?.data?.extraDetails ||
            "We couldn't load this trip. Please try again."
        );
        setLoadedTripId(id);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (location.state?.openCheckout || ["success", "cancelled"].includes(checkoutOutcome)) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [checkoutOutcome, location.key, location.pathname, location.state, navigate]);

  // If the page was opened directly (no page before it), go to the packages page instead
  const goBack = () => (location.key === "default" ? navigate("/package") : navigate(-1));

  const startBooking = () => {
    if (!isBookable) return;
    if (!user) {
      navigate("/login", { state: { from: location, openCheckout: true } });
      return;
    }

    setShowCheckout(true);
  };

  // ----- Loading and error screens -----
  if (loading || loadedTripId !== id) {
    return (
      <Page>
        <p className="sr-only" role="status">Loading trip details…</p>
        <div aria-hidden="true" className="h-10 w-28 animate-pulse rounded-full bg-(--line)" />
        <div aria-hidden="true" className="mt-4 h-[320px] animate-pulse rounded-[28px] bg-(--line)" />
        <div aria-hidden="true" className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="h-72 animate-pulse rounded-[24px] bg-(--line)" />
          <div className="h-72 animate-pulse rounded-[24px] bg-(--line)" />
        </div>
      </Page>
    );
  }

  if (!trip) {
    return (
      <Page>
        <BackButton onClick={goBack} />
        <div role="alert" className={`${card} rounded-[24px] border-red-100 py-14 text-center`}>
          <p className="text-lg font-bold text-(--ink)">Trip unavailable</p>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-(--muted)">
            {error || "We couldn't find the trip details you requested."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={`mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-(--navy) px-5 text-sm font-bold text-white transition hover:bg-(--teal) ${focusRing}`}
          >
            Try again
          </button>
        </div>
      </Page>
    );
  }

  // ----- Values we show -----
  // Old trips can miss some of these fields, so each one has a safe default.
  const category = trip.category || "curated-trips";
  const info = CATEGORY_INFO[category] || {
    label: humanizeKey(category),
    noun: "trip",
    guideLabel: "Your host",
  };
  const isCurated = category === "curated-trips";

  const durationDays = Number.isFinite(Number(trip.duration)) && Number(trip.duration) > 0
    ? Number(trip.duration)
    : null;
  const nights = Number.isFinite(Number(trip.nights))
    ? Number(trip.nights)
    : durationDays !== null
      ? Math.max(durationDays - 1, 0)
      : null;
  const durationText = durationDays
    ? `${plural(durationDays, "day")}${nights > 0 ? ` / ${plural(nights, "night")}` : ""}`
    : "Duration not specified";
  const route = trip.from && trip.to
    ? trip.from === trip.to
      ? trip.from
      : `${trip.from} → ${trip.to}`
    : trip.destination || trip.city || "Destination details coming soon";
  const place = [...new Set([trip.destination, trip.city].filter(Boolean))].join(", ");
  const maxTravelers = Number.isFinite(Number(trip.maxTravelers)) && Number(trip.maxTravelers) > 0
    ? Number(trip.maxTravelers)
    : null;

  // Ask Cloudinary for a smaller copy of the banner so the page loads fast.
  const rawBannerUrl = trip.banner?.url || trip.thumbnail?.url || "";
  const bannerUrl = rawBannerUrl.includes("/upload/")
    ? rawBannerUrl.replace("/upload/", "/upload/w_1800,q_auto,f_auto/")
    : rawBannerUrl;
  const thumbnailUrl = trip.thumbnail?.url || trip.banner?.url || "";

  const startDate = new Date(trip.date);
  const hasValidDate = !Number.isNaN(startDate.getTime());
  const longDate = hasValidDate
    ? startDate.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";
  const shortDate = hasValidDate
    ? startDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "Date to be announced";
  const hasEnded = hasValidDate && durationDays !== null
    ? new Date(startDate.getTime() + durationDays * DAY) < new Date()
    : false;
  const tripTitle = trip.title || route;
  const operator = trip.operator && typeof trip.operator === "object" ? trip.operator : null;
  const categoryDetails = categoryDetailsList(trip.categoryDetails);
  const statusLabel = trip.status === "pending"
    ? "Approval pending"
    : trip.status === "rejected" || trip.isActive === false || trip.isDeleted === true
      ? "Unavailable"
      : hasEnded
        ? "Trip completed"
        : "Booking open";
  const isBookable =
    hasValidDate &&
    !hasEnded &&
    Number.isFinite(Number(trip.pricePerHead)) &&
    Number(trip.pricePerHead) > 0 &&
    trip.isActive !== false &&
    trip.isDeleted !== true &&
    trip.status !== "pending" &&
    trip.status !== "rejected";
  const regularTerms = trip.termsType === "custom" && typeof trip.customTerms === "string" && trip.customTerms.trim()
    ? [trip.customTerms.trim()]
    : REGULAR_TERMS;

  // Roadmap: add "Day 1-2", "Day 3" ... to each place
  let nextDay = 1;
  const stops = (Array.isArray(trip.roadmap) ? trip.roadmap : [])
    .filter((stop) => stop && typeof stop.place === "string" && stop.place.trim())
    .map((stop) => {
    const days = Number.isFinite(Number(stop.days)) && Number(stop.days) > 0 ? Number(stop.days) : 1;
    const label = days === 1 ? `Day ${nextDay}` : `Day ${nextDay}-${nextDay + days - 1}`;
    // eslint-disable-next-line react-hooks/immutability
    nextDay += days;
    return { ...stop, days, label };
  });
  const totalDays = nextDay - 1;

  // Facts are derived from the typed Trip fields and omit fields missing in older records.
  const facts = [
    longDate && ["Starts on", longDate],
    durationDays && ["Duration", durationText],
    trip.from && trip.to && ["Route", route],
    place && ["Location", place],
    trip.tripType && ["Trip type", trip.tripType],
    trip.guide && [info.guideLabel, trip.guide],
    maxTravelers && ["Group size", `Up to ${maxTravelers} travelers`],
    trip.tripIdentifier && ["Trip reference", trip.tripIdentifier],
    ["Status", statusLabel],
  ].filter(Boolean);

  const meals = Array.isArray(trip.meals) ? trip.meals.filter((meal) => typeof meal === "string" && meal.trim()) : [];
  const hasMeals = meals.length > 0;
  const missingMeals = ALL_MEALS.filter((meal) => !meals.includes(meal));
  const showStay = Boolean(trip.stays);
  const showTravel = Boolean(trip.travel);
  const showMeals = isCurated || hasMeals;

  // Pickup and drop
  const isSelfTravel = trip.pickupDropType === "self";
  const showPickup = isSelfTravel
    ? Boolean(trip.meetupPoint)
    : Boolean(trip.pickupTime || trip.pickupLocation || trip.dropTime || trip.dropLocation);

  return (
    <Page>
      <BackButton onClick={goBack} />

      <header className="relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-[28px] bg-(--navy) shadow-[0_24px_60px_rgba(12,36,51,0.2)] sm:min-h-[420px]">
        {bannerUrl && (
          <img
            src={bannerUrl}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 z-0 h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        )}
        <div className="absolute inset-0 z-0 bg-[linear-gradient(110deg,rgba(8,29,44,.92)_0%,rgba(8,29,44,.52)_58%,rgba(8,29,44,.18)_100%),linear-gradient(0deg,rgba(8,29,44,.7),transparent_68%)]" />
        <div className="relative z-10 max-w-4xl p-6 pb-8 text-white sm:p-10 sm:pb-11">
          <div className="mb-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold backdrop-blur-md">
              <Sparkles size={14} />
              {info.label}
            </span>
            <span className="rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur-md">
              {shortDate}
            </span>
            {durationDays && (
              <span className="rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur-md">
                {durationText}
              </span>
            )}
          </div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white/75">
            <MapPin size={16} />
            {route}{place && route !== place ? ` · ${place}` : ""}
          </p>
          <h1 className={`${headingFont} max-w-3xl text-[clamp(2rem,5.4vw,4rem)] font-extrabold leading-[1.04] tracking-tight text-white`}>
            {tripTitle}
          </h1>
          {trip.description && (
            <p className="mt-4 line-clamp-2 max-w-2xl text-white leading-relaxed sm:text-base">
              {trip.description}
            </p>
          )}
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm">
            <span className={`h-2 w-2 rounded-full ${isBookable ? "bg-emerald-300" : "bg-amber-300"}`} />
            {statusLabel}
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
        {/* ================= MAIN ================= */}
        <main className="flex min-w-0 flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facts.map(([label, value]) => (
              <Fact key={label} label={label} value={value} />
            ))}
          </div>

          {trip.description && (
            <Section title={`About this ${info.noun}`}>
              <p className="whitespace-pre-line leading-relaxed">{trip.description}</p>
            </Section>
          )}

          {(operator || trip.guide) && (
            <Section title="Your host">
              <div className="flex flex-col gap-4 rounded-2xl border border-(--line) bg-[linear-gradient(120deg,#f3faf8,#fff)] p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-(--soft) text-(--teal)">
                  {operator?.profileImage ? (
                    <img src={operator.profileImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <UserRound size={25} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[.13em] text-(--teal)">
                    {operator ? "Hosted by" : info.guideLabel}
                  </p>
                  <h3 className={`${headingFont} mt-1 text-lg font-bold`}>{operator?.name || trip.guide}</h3>
                  {operator?.location && (
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-(--muted)">
                      <MapPin size={14} /> Based in {operator.location}
                    </p>
                  )}
                </div>
                {Number(operator?.experience) > 0 && (
                  <div className="flex items-center gap-2 rounded-xl border border-(--line) bg-white px-3 py-2 text-sm font-semibold text-(--ink)">
                    <Sparkles size={17} className="text-(--teal)" />
                    {plural(Number(operator.experience), "year")} experience
                  </div>
                )}
              </div>
            </Section>
          )}

          {categoryDetails.length > 0 && (
            <Section title={`${info.label} details`}>
              <div className="grid gap-3 sm:grid-cols-2">
                {categoryDetails.map(({ key, label, value }) => (
                  <div key={key} className="min-w-0 rounded-2xl border border-(--line) bg-[#f8fbfa] p-4">
                    <p className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.1em] text-(--muted)">
                      <span className="h-1.5 w-1.5 rounded-full bg-(--teal)" />
                      {label}
                    </p>
                    <p className="whitespace-pre-line break-words text-sm font-semibold leading-relaxed text-(--ink)">{value}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {stops.length > 0 && (
            <Section title="Itinerary" note={`${plural(stops.length, "place")}, ${plural(totalDays, "day")}`}>
              <div className="overflow-hidden rounded-2xl border border-(--line) bg-(--soft)">
                <div className="flex items-center gap-4 p-4 sm:p-5">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-(--navy) text-white shadow-sm">
                    <Route size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`${headingFont} text-base font-bold text-(--ink) sm:text-lg`}>
                      Explore your route
                    </p>
                    <p className="mt-1 text-sm text-(--muted)">
                      {stops.length} {stops.length === 1 ? "destination" : "destinations"} across {plural(totalDays, "day")}
                    </p>
                  </div>

                  
                </div>

                <div className="mx-4 mb-4 rounded-xl border border-white/80 bg-white/80 p-3 sm:mx-5 sm:mb-5 sm:p-4">
                  <div className="flex items-center gap-2 overflow-hidden">
                    {stops.slice(0, 3).map((stop, index) => (
                      <div key={`${stop.place}-${index}`} className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-(--navy) text-[11px] font-bold text-white">
                          {index + 1}
                        </span>
                        <span className="truncate text-xs font-semibold text-(--ink) sm:text-sm">{stop.place}</span>
                        {index < Math.min(stops.length, 3) - 1 && (
                          <span className="h-px min-w-3 flex-1 bg-(--line)" />
                        )}
                      </div>
                    ))}
                    {stops.length > 3 && (
                      <span className="shrink-0 rounded-full bg-(--soft) px-2 py-1 text-[10px] font-bold text-(--teal)">
                        +{stops.length - 3}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-3 px-4 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p className="text-xs leading-relaxed text-(--muted)">
                    View the complete day-by-day roadmap, including every stop and its details.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowItinerary(true)}
                    className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--teal) px-5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(10,118,108,.18)] transition hover:-translate-y-0.5 hover:bg-(--navy) ${focusRing}`}
                  >
                    View full itinerary
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </Section>
          )}

          {(showStay || showTravel || showMeals) && (
            <Section title="What's included">
              <div className="grid gap-3 sm:grid-cols-3">
                {showStay && (
                  <IncludeTile icon={<Bed size={20} />} label="Where we stay" included={isIncluded(trip.stays)}>
                    <p className="mt-0.5 font-semibold">{trip.stays || "Not included"}</p>
                  </IncludeTile>
                )}

                {showTravel && (
                  <IncludeTile icon={<Bus size={20} />} label="How we travel" included={isIncluded(trip.travel)}>
                    <p className="mt-0.5 font-semibold">{trip.travel || "Not included"}</p>
                  </IncludeTile>
                )}

                {showMeals && (
                  <IncludeTile icon={<Utensils size={20} />} label="Meals" included={hasMeals}>
                    {hasMeals ? (
                      <>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {meals.map((meal) => (
                            <span
                              key={meal}
                              className="rounded-full bg-(--navy) px-2.5 py-0.5 text-xs font-semibold text-white"
                            >
                              {meal}
                            </span>
                          ))}
                        </div>
                        {missingMeals.length > 0 && (
                          <p className="mt-2 text-xs text-(--muted)">Not included: {missingMeals.join(", ")}</p>
                        )}
                      </>
                    ) : (
                      <p className="mt-0.5 font-semibold">Not included</p>
                    )}
                  </IncludeTile>
                )}
              </div>
            </Section>
          )}

          {showPickup && (
            <Section title={isSelfTravel ? "Meetup point" : "Pickup and drop"}>
              {isSelfTravel ? (
                <div className="rounded-xl bg-(--soft) p-4">
                  <p className="flex items-center gap-1.5 text-xs text-(--muted)">
                    <MapPin size={14} />
                    Meetup point
                  </p>
                  <p className={`${headingFont} mt-1 text-xl font-bold`}>{trip.meetupPoint}</p>
                  <p className="mt-1 text-sm text-(--muted)">
                    Travelers reach the meetup point and return home on their own.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <TimeCard label="Pickup" time={trip.pickupTime} place={trip.pickupLocation} />
                  <TimeCard label="Drop" time={trip.dropTime} place={trip.dropLocation} />
                </div>
              )}
            </Section>
          )}

          <Section id="terms" title="Terms and conditions" note={trip.termsType === "custom" && regularTerms !== REGULAR_TERMS ? "Trip-specific terms" : undefined}>
            <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-(--muted)">
              {regularTerms.map((term) => (
                <li key={term} className="pl-1">{term}</li>
              ))}
            </ol>
          </Section>
        </main>

        {/* ================= BOOKING CARD ================= */}
        <aside className="order-first overflow-hidden rounded-[24px] border border-(--line) bg-white shadow-[0_12px_30px_rgba(12,36,51,0.06)] lg:sticky lg:top-28 lg:order-last">
          <div className="relative h-36 overflow-hidden bg-(--navy)">
            {thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c2433]/75 to-transparent" />
            <p className="absolute bottom-3 left-4 right-4 truncate text-sm font-bold text-white">
              {tripTitle}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.13em] text-(--muted)">Price per person</p>
                <p className={`${headingFont} mt-1 text-4xl font-extrabold leading-tight tracking-tight text-(--ink)`}>
                  {money(trip.pricePerHead)}
                </p>
              </div>
              {maxTravelers !== null && (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--soft) px-3 py-2 text-xs font-bold text-(--teal)">
                  <Users size={14} />
                  {maxTravelers} max
                </span>
              )}
            </div>

            <div className="my-5 space-y-3 border-y border-(--line) py-4 text-sm">
              {longDate && (
                <div className="flex items-center gap-3">
                  <CalendarDays size={16} className="shrink-0 text-(--teal)" />
                  <span>{longDate}</span>
                </div>
              )}
              {route && (
                <div className="flex items-center gap-3">
                  <Route size={16} className="shrink-0 text-(--teal)" />
                  <span className="min-w-0 break-words">{route}</span>
                </div>
              )}
              {durationDays && (
                <div className="flex items-center gap-3">
                  <Clock size={16} className="shrink-0 text-(--teal)" />
                  <span>{durationText}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!isBookable}
              onClick={startBooking}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--teal) px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(10,118,108,.2)] transition hover:-translate-y-0.5 hover:bg-(--navy) disabled:cursor-not-allowed disabled:bg-[#aabbb8] disabled:opacity-80 disabled:shadow-none ${focusRing}`}
            >
              {isBookable ? `Book this ${info.noun}` : hasEnded ? `This ${info.noun} has ended` : "Booking unavailable"}
              {isBookable && <ArrowRight size={16} />}
            </button>

            <a href="#terms" className={`mt-3 block rounded-xl bg-(--gold-soft) px-3 py-2.5 text-center text-xs font-semibold text-(--gold-ink) transition hover:brightness-[.98] ${focusRing}`}>
              Review trip terms before booking
            </a>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-(--muted)">
              <ShieldCheck size={14} className="text-(--teal)" />
              Secure checkout powered by Stripe
            </p>
          </div>
        </aside>
      </div>

      {/* ================= ITINERARY MODAL ================= */}
      {showItinerary && (
        <ItineraryModal
          stops={stops}
          totalDays={totalDays}
          onClose={() => setShowItinerary(false)}
        />
      )}

      {/* ================= CHECKOUT ================= */}
      {showCheckout && isBookable && (
        <CheckoutModal
          trip={trip}
          user={user}
          onClose={() => setShowCheckout(false)}
          checkoutReturn={checkoutReturn}
        />
      )}
    </Page>
  );
}
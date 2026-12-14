// Pack & Go — Traveler Dashboard
// Booking amounts are stored by the API in integer paise and formatted as INR here.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  CreditCard,
  Eye,
  EyeOff,
  House,
  LogOut,
  Luggage,
  MapPin,
  Menu,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  PlaneTakeoff,
  Settings,
  Smartphone,
  Sparkles,
  Tablet,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";
import useAuthStore from "../../Stores/authStore";
import apiUsers, { uploadProfileImage } from "../../apis/apiUsers";
import apiBooking from "../../apis/apiBooking";
import { getNav } from "../Navbar/api";
import styles from "./Dashboard.module.css";

// -----------------------------------------------------------------------------
// Configuration
// -----------------------------------------------------------------------------

const UPDATE_PASSWORD_API = "/update-password";
const LOGIN_PAGE = "/login";
const DASHBOARD_PAGE = "/user-dashboard";
const BROWSE_PAGE = "/package";
const HOME_PAGE = "/";
const DAY = 86_400_000;

const STATUS_LABEL = {
  upcoming: "Upcoming",
  running: "Happening now",
  completed: "Completed",
  cancelled: "Cancelled",
};

const NAV_LINKS = [
  { to: HOME_PAGE, label: "Home", icon: <House size={19} /> },
  { to: DASHBOARD_PAGE, label: "My journeys", icon: <Luggage size={19} /> },
  { to: BROWSE_PAGE, label: "Explore trips", icon: <Compass size={19} /> },
];

const TRIP_FILTERS = [
  { value: "all", label: "All trips" },
  { value: "upcoming", label: "Upcoming" },
  { value: "running", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

// API booking.amount is integer paise. Convert to rupees only for presentation.
const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0) / 100);

const formatDate = (date, long = false) => {
  if (!date) return "Date not available";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date not available";

  return parsed.toLocaleDateString("en-IN", {
    weekday: long ? "long" : undefined,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (time) => {
  if (!time || typeof time !== "string") return "";
  const [rawHour, minute] = time.split(":");
  const hour = Number(rawHour);
  if (!Number.isFinite(hour) || !minute) return time;
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
};

// Request appropriately-sized Cloudinary images without changing the source asset.
const small = (url, width) =>
  url && url.includes("/upload/")
    ? url.replace("/upload/", `/upload/w_${width},q_auto,f_auto/`)
    : url;

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const getProfileImage = (user) =>
  (typeof user?.profileImage === "string" && user.profileImage) ||
  (typeof user?.profilePhoto === "string" && user.profilePhoto) ||
  "";

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") return "Not provided";
  return value;
};

const formatDuration = (duration) => {
  const days = Number(duration);
  if (!Number.isFinite(days) || days < 1) return "Duration unavailable";
  return `${days} days · ${Math.max(0, days - 1)} nights`;
};

function getTripStatus(trip) {
  const start = new Date(trip.date);
  if (Number.isNaN(start.getTime())) return "upcoming";

  const duration = Math.max(1, Number(trip.duration) || 1);
  const end = new Date(start.getTime() + duration * DAY);
  const now = new Date();

  if (now < start) return "upcoming";
  if (now < end) return "running";
  return "completed";
}

// Running trips first, upcoming trips next, completed trips newest first.
function sortBookings(a, b) {
  const order = { running: 0, upcoming: 1, completed: 2, cancelled: 3 };
  const statusDifference = order[a.tripStatus] - order[b.tripStatus];
  if (statusDifference !== 0) return statusDifference;

  const difference = new Date(a.trip?.date) - new Date(b.trip?.date);
  return a.tripStatus === "completed" ? -difference : difference;
}

const getTripImage = (trip) => small(trip?.banner?.url || trip?.thumbnail?.url, 1400);

const getPickupText = (trip) => {
  const time = formatTime(trip?.pickupTime);
  const location = trip?.pickupLocation;
  return [time, location].filter(Boolean).join(" · ") || "Not provided";
};

const getDropText = (trip) => {
  const time = formatTime(trip?.dropTime);
  const location = trip?.dropLocation;
  return [time, location].filter(Boolean).join(" · ") || "Not provided";
};

// -----------------------------------------------------------------------------
// Booking data hook
// -----------------------------------------------------------------------------

function useBookings() {
  const [bookings, setBookings] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    async function loadBookings() {
      setLoading(true);
      setError("");
      setNeedsLogin(false);

      try {
        const response = await apiBooking.get("/get");
        const list = (response.data.bookings || [])
          .filter((booking) => booking.trip)
          .map((booking) => ({
            ...booking,
            tripStatus:
              booking.status === "cancelled" ? "cancelled" : getTripStatus(booking.trip),
          }))
          .sort(sortBookings);

        if (!isCurrent) return;
        setBookings(list);
        setSelectedId((currentId) =>
          list.some((booking) => booking._id === currentId) ? currentId : list[0]?._id || null
        );
      } catch (requestError) {
        if (!isCurrent) return;
        console.error(requestError);
        const status = requestError.response?.status;
        if (status === 401 || status === 403) {
          setNeedsLogin(true);
        } else {
          setError("We could not load your trips. Please try again.");
        }
      } finally {
        if (isCurrent) setLoading(false);
      }
    }

    loadBookings();
    return () => {
      isCurrent = false;
    };
  }, [reloadKey]);

  // This is intentionally a local dashboard label only. It does not cancel the server booking.
  function cancelLocally(booking) {
    const confirmed = window.confirm(
      `Mark your trip from ${booking.trip.from} to ${booking.trip.to} as cancelled in this dashboard? This will not cancel your actual booking.`
    );

    if (!confirmed) return;

    setBookings((current) =>
      current.map((item) =>
        item._id === booking._id
          ? {
              ...item,
              status: "cancelled",
              tripStatus: "cancelled",
              cancelledLocally: true,
            }
          : item
      )
    );
  }

  const retry = useCallback(() => setReloadKey((current) => current + 1), []);

  return {
    bookings,
    selectedId,
    setSelectedId,
    loading,
    needsLogin,
    error,
    cancelLocally,
    retry,
  };
}

// -----------------------------------------------------------------------------
// Shared UI
// -----------------------------------------------------------------------------

function StatusPill({ status, compact = false }) {
  return (
    <span
      className={`${styles.statusPill} ${styles[`status${status?.[0]?.toUpperCase()}${status?.slice(1)}`] || ""} ${
        compact ? styles.statusPillCompact : ""
      }`}
    >
      <span className={styles.statusDot} aria-hidden="true" />
      {STATUS_LABEL[status] || status || "Status unavailable"}
    </span>
  );
}

function Brand({ logo }) {
  return (
    <Link to={HOME_PAGE} className={styles.brand} aria-label="Pack & Go home">
      {logo ? <img src={logo} alt="" className={styles.logo} /> : <PlaneTakeoff size={25} />}
      <span className={styles.brandName}>
        Pack<span className={styles.amp}>&amp;</span>Go
      </span>
    </Link>
  );
}

// -----------------------------------------------------------------------------
// Sidebar
// -----------------------------------------------------------------------------

function Sidebar({ displayName, email, profileImage, settingsOpen, onOpenSettings, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logo, setLogo] = useState("");

  useEffect(() => {
    let active = true;
    getNav()
      .then((items) => {
        if (active) setLogo(items?.[0]?.logo || "");
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);
  const tooltip = (label) => (collapsed ? label : undefined);

  return (
    <>
      <div className={styles.mobileBar}>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="dashboard-sidebar"
        >
          <Menu size={21} />
        </button>
        <Brand logo={logo} />
        <button
          type="button"
          className={`${styles.iconButton} ${styles.mobileSettings}`}
          onClick={onOpenSettings}
          aria-label="Open account settings"
        >
          <Settings size={19} />
        </button>
      </div>

      {mobileOpen && <button className={styles.backdrop} onClick={closeMobile} aria-label="Close navigation" />}

      <aside
        id="dashboard-sidebar"
        className={`${styles.sidebar} ${collapsed ? styles.collapsed : ""} ${
          mobileOpen ? styles.sidebarOpen : ""
        }`}
      >
        <div className={styles.sideTop}>
          <Brand logo={logo} />
          <button
            type="button"
            className={`${styles.iconButton} ${styles.closeMenu}`}
            onClick={closeMobile}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className={styles.navCaption}>YOUR SPACE</div>
        <nav className={styles.nav} aria-label="Traveler dashboard">
          {NAV_LINKS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              title={tooltip(label)}
              onClick={closeMobile}
              className={({ isActive }) =>
                isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
              }
            >
              {icon}
              <span className={styles.navLabel}>{label}</span>
              {to === DASHBOARD_PAGE && <span className={styles.navIndicator} />}
            </NavLink>
          ))}

          <div className={styles.navDivider} />
          <button
            type="button"
            className={styles.navItem}
            title={tooltip("Account settings")}
            onClick={() => {
              closeMobile();
              onOpenSettings();
            }}
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
          >
            <Settings size={19} />
            <span className={styles.navLabel}>Account settings</span>
          </button>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarTip}>
            <span className={styles.sidebarTipIcon}><Sparkles size={16} /></span>
            <p>Good trips make great stories.</p>
          </div>

          <button
            type="button"
            className={`${styles.navItem} ${styles.collapseButton}`}
            title={tooltip(collapsed ? "Expand menu" : "Collapse menu")}
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            <span className={styles.navLabel}>{collapsed ? "Expand menu" : "Collapse menu"}</span>
          </button>

          <div className={styles.profileMini} title={tooltip(displayName)}>
            <span className={styles.avatar} aria-hidden="true">
              {profileImage ? <img src={profileImage} alt="" /> : getInitials(displayName) || "T"}
            </span>
            <span className={styles.profileMiniText}>
              <strong>{displayName}</strong>
              {email && <small>{email}</small>}
            </span>
          </div>

          <button type="button" className={styles.logoutButton} onClick={onLogout}>
            <LogOut size={18} />
            <span className={styles.navLabel}>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

// -----------------------------------------------------------------------------
// Welcome + overview
// -----------------------------------------------------------------------------

function PageHeader({ firstName }) {
  return (
    <header className={styles.welcome}>
      <div className={styles.welcomeCopy}>
        <span className={styles.eyebrow}><Sparkles size={14} /> YOUR TRAVEL SPACE</span>
        <h1>Welcome back, {firstName || "traveler"}.</h1>
        <p>Your journeys, bookings, and little details for the adventures ahead.</p>
      </div>
      <Link to={BROWSE_PAGE} className={styles.exploreButton}>
        Explore trips <ArrowUpRight size={17} />
      </Link>
    </header>
  );
}

function StatsOverview({ bookings }) {
  const stats = [
    { label: "Total journeys", value: bookings.length, icon: <Luggage size={19} />, note: "Your travel story" },
    {
      label: "Active journeys",
      value: bookings.filter((booking) => ["upcoming", "running"].includes(booking.tripStatus)).length,
      icon: <Compass size={19} />,
      note: "On your radar",
    },
    {
      label: "Upcoming",
      value: bookings.filter((booking) => booking.tripStatus === "upcoming").length,
      icon: <CalendarDays size={19} />,
      note: "Adventures ahead",
    },
    {
      label: "Completed",
      value: bookings.filter((booking) => booking.tripStatus === "completed").length,
      icon: <CheckCircle2 size={19} />,
      note: "Memories made",
    },
  ];

  return (
    <section className={styles.statsGrid} aria-label="Travel overview">
      {stats.map((stat) => (
        <article className={styles.statCard} key={stat.label}>
          <span className={styles.statIcon}>{stat.icon}</span>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
          </div>
        </article>
      ))}
    </section>
  );
}

// -----------------------------------------------------------------------------
// Featured selected journey
// -----------------------------------------------------------------------------

function FeaturedTrip({ booking }) {
  const { trip } = booking;
  const start = new Date(trip.date);
  const duration = Math.max(1, Number(trip.duration) || 1);
  const lastDay = new Date(start.getTime() + (duration - 1) * DAY);
  const now = new Date();
  const dayNumber = Math.min(duration, Math.max(1, Math.floor((now - start) / DAY) + 1));
  const daysToGo = Math.ceil((start - now) / DAY);
  const banner = getTripImage(trip);
  const isUpcoming = booking.tripStatus === "upcoming";
  const isRunning = booking.tripStatus === "running";
  const eyebrow = isRunning ? "YOU'RE ON YOUR WAY" : isUpcoming ? "UP NEXT FOR YOU" : "YOUR SELECTED JOURNEY";

  return (
    <section className={styles.featureSection} aria-label="Featured journey">
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.sectionEyebrow}>THE JOURNEY</span>
          <h2>{isRunning ? "Enjoy every moment." : isUpcoming ? "Your next adventure." : "A journey to remember."}</h2>
        </div>
        <span className={styles.bookingReference}>
          <Ticket size={15} /> {trip.tripIdentifier || `Booking ${String(booking._id).slice(-6)}`}
        </span>
      </div>

      <article className={styles.featureCard}>
        <div
          className={styles.featureImage}
          style={banner ? { backgroundImage: `url("${banner}")` } : undefined}
        >
          <div className={styles.featureImageShade} />
          <div className={styles.featureTopline}>
            <span className={styles.featureEyebrow}><Sparkles size={14} /> {eyebrow}</span>
            <StatusPill status={booking.tripStatus} />
          </div>
          <div className={styles.featureDestination}>
            <div className={styles.destinationRoute}>
              <span>{displayValue(trip.from)}</span>
              <ArrowRight size={23} strokeWidth={1.8} />
              <span>{displayValue(trip.to)}</span>
            </div>
            <p><CalendarDays size={16} /> {formatDate(start)} <span className={styles.dateDash}>—</span> {formatDate(lastDay)}</p>
          </div>
          <div className={styles.featureImageFooter}>
            {isUpcoming && (
              <div className={styles.countdownBadge}>
                <Clock3 size={16} />
                <span>{daysToGo <= 0 ? "Departure day" : daysToGo === 1 ? "Leaves tomorrow" : `${daysToGo} days to go`}</span>
              </div>
            )}
            {isRunning && (
              <div className={styles.countdownBadge}>
                <PlaneTakeoff size={16} />
                <span>Day {dayNumber} of {duration}</span>
              </div>
            )}
            {!isUpcoming && !isRunning && (
              <div className={styles.countdownBadge}><CheckCircle2 size={16} /><span>Journey completed</span></div>
            )}
            <span className={styles.imageFooterHint}>Your Pack &amp; Go journey</span>
          </div>
        </div>

        <div className={styles.featureFacts}>
          <div className={styles.featureFact}>
            <span className={styles.factIcon}><CalendarDays size={18} /></span>
            <div><small>Duration</small><strong>{formatDuration(trip.duration)}</strong></div>
          </div>
          <div className={styles.featureFact}>
            <span className={styles.factIcon}><MapPin size={18} /></span>
            <div><small>Pickup point</small><strong>{displayValue(trip.pickupLocation)}</strong></div>
          </div>
          <div className={styles.featureFact}>
            <span className={styles.factIcon}><Users size={18} /></span>
            <div><small>Travelers</small><strong>{displayValue(booking.travelers)}</strong></div>
          </div>
          <div className={styles.featureFact}>
            <span className={styles.factIcon}><Wallet size={18} /></span>
            <div><small>Booking amount</small><strong>{money(booking.amount)}</strong></div>
          </div>
        </div>
      </article>

      {booking.paymentStatus === "pending" && (
        <div className={styles.paymentNotice} role="status">
          <span className={styles.noticeIcon}><CreditCard size={18} /></span>
          <div><strong>Payment pending</strong><p>Your seat is confirmed only after the payment is complete.</p></div>
        </div>
      )}

      {isRunning && (
        <div className={styles.tripProgress}>
          <div className={styles.progressHeading}>
            <strong>Trip progress</strong>
            <span>Day {dayNumber} of {duration}</span>
          </div>
          <div className={styles.progressTrack} role="progressbar" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={dayNumber} aria-label="Trip progress">
            <span style={{ width: `${(dayNumber / duration) * 100}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}

// -----------------------------------------------------------------------------
// Full trip details
// -----------------------------------------------------------------------------

function DetailCard({ icon, title, rows }) {
  return (
    <article className={styles.detailCard}>
      <div className={styles.detailCardHeading}>
        <span className={styles.detailIcon}>{icon}</span>
        <h3>{title}</h3>
      </div>
      <dl>
        {rows.map(([label, value]) => (
          <div className={styles.detailRow} key={label}>
            <dt>{label}</dt>
            <dd>{displayValue(value)}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function TripInformation({ booking }) {
  const { trip } = booking;
  const start = new Date(trip.date);
  const lastDay = new Date(start.getTime() + (Math.max(1, Number(trip.duration) || 1) - 1) * DAY);

  return (
    <section className={styles.tripInformation}>
      <div className={styles.sectionHeadingCompact}>
        <div>
          <span className={styles.sectionEyebrow}>GOOD TO KNOW</span>
          <h2>Trip details</h2>
        </div>
      </div>
      <div className={styles.detailGrid}>
        <DetailCard
          icon={<CalendarDays size={18} />}
          title="Your schedule"
          rows={[
            ["Departure", formatDate(start, true)],
            ["Return", formatDate(lastDay, true)],
            ["Duration", formatDuration(trip.duration)],
            ["Trip type", trip.tripType],
          ]}
        />
        <DetailCard
          icon={<MapPin size={18} />}
          title="Pickup & drop"
          rows={[
            ["Pickup", getPickupText(trip)],
            ["Drop", getDropText(trip)],
          ]}
        />
        <DetailCard
          icon={<Ticket size={18} />}
          title="Booking summary"
          rows={[
            ["Booking ID", booking._id],
            ["Travelers", booking.travelers],
            ["Total amount", money(booking.amount)],
            ["Booking status", booking.status],
            ["Payment status", booking.paymentStatus],
          ]}
        />
      </div>
      {booking.cancelledLocally && (
        <div className={styles.localNotice} role="status">
          This trip is marked as cancelled in this dashboard only. Your actual booking has not been changed.
        </div>
      )}
    </section>
  );
}

// -----------------------------------------------------------------------------
// All bookings — filterable trip cards
// -----------------------------------------------------------------------------

function TripCard({ booking, selected, onSelect }) {
  const { trip } = booking;
  const image = getTripImage(trip);

  return (
    <button
      type="button"
      className={`${styles.tripCard} ${selected ? styles.tripCardSelected : ""}`}
      onClick={() => onSelect(booking._id)}
      aria-pressed={selected}
    >
      <span className={styles.tripCardImage} style={image ? { backgroundImage: `url("${small(trip.banner?.url || trip.thumbnail?.url, 520)}")` } : undefined}>
        <StatusPill status={booking.tripStatus} compact />
        {selected && <span className={styles.selectedTag}>Viewing</span>}
      </span>
      <span className={styles.tripCardBody}>
        <span className={styles.tripCardDate}><CalendarDays size={14} /> {formatDate(trip.date)}</span>
        <strong className={styles.tripCardRoute}>{displayValue(trip.from)} <ArrowRight size={16} /> {displayValue(trip.to)}</strong>
        <span className={styles.tripCardMeta}>
          <span><Users size={14} /> {displayValue(booking.travelers)} travelers</span>
          <strong>{money(booking.amount)}</strong>
        </span>
        <span className={styles.tripCardLink}>{selected ? "Currently selected" : "View journey"} <ArrowUpRight size={15} /></span>
      </span>
    </button>
  );
}

function TripCollection({ bookings, selectedId, onSelect }) {
  const [filter, setFilter] = useState("all");
  const filteredBookings = useMemo(
    () => (filter === "all" ? bookings : bookings.filter((booking) => booking.tripStatus === filter)),
    [bookings, filter]
  );

  return (
    <section className={styles.collectionSection} aria-label="All bookings">
      <div className={styles.collectionHeader}>
        <div>
          <span className={styles.sectionEyebrow}>YOUR TRAVEL HISTORY</span>
          <h2>All your journeys <span>{bookings.length}</span></h2>
          <p>Choose a trip to see its full details above.</p>
        </div>
        <Link to={BROWSE_PAGE} className={styles.textLink}>Find your next trip <ArrowUpRight size={16} /></Link>
      </div>

      <div className={styles.filterRow} role="group" aria-label="Filter trips by status">
        {TRIP_FILTERS.map((item) => {
          const count = item.value === "all"
            ? bookings.length
            : bookings.filter((booking) => booking.tripStatus === item.value).length;
          return (
            <button
              type="button"
              key={item.value}
              className={`${styles.filterButton} ${filter === item.value ? styles.filterButtonActive : ""}`}
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
            >
              {item.label} <span>{count}</span>
            </button>
          );
        })}
      </div>

      {filteredBookings.length ? (
        <div className={styles.tripCardGrid}>
          {filteredBookings.map((booking) => (
            <TripCard
              key={booking._id}
              booking={booking}
              selected={booking._id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : (
        <div className={styles.filterEmpty}>
          <span><Luggage size={22} /></span>
          <strong>No {filter === "running" ? "in-progress" : filter} trips yet</strong>
          <p>Your trips in this category will show up here.</p>
        </div>
      )}
    </section>
  );
}

// -----------------------------------------------------------------------------
// Empty, loading, and error states
// -----------------------------------------------------------------------------

function EmptyState() {
  return (
    <section className={styles.emptyState}>
      <div className={styles.emptyVisual} aria-hidden="true">
        <span className={styles.emptyOrbit} />
        <span className={styles.emptySun} />
        <span className={styles.emptyPlane}><PlaneTakeoff size={54} strokeWidth={1.25} /></span>
        <span className={styles.emptyPath} />
        <span className={styles.emptyPin}><MapPin size={22} /></span>
      </div>
      <div className={styles.emptyContent}>
        <span className={styles.sectionEyebrow}>YOUR NEXT STORY STARTS HERE</span>
        <h2>The world is waiting.</h2>
        <p>You haven't booked a trip yet. Find a place that makes you curious, pick your dates, and let Pack &amp; Go take it from there.</p>
        <Link to={BROWSE_PAGE} className={styles.exploreButton}>Explore upcoming trips <ArrowUpRight size={17} /></Link>
      </div>
      <div className={styles.emptySteps}>
        <div><span>01</span><strong>Find your trip</strong><small>Discover experiences worth remembering.</small></div>
        <div><span>02</span><strong>Book your seat</strong><small>Choose your group size and pay securely.</small></div>
        <div><span>03</span><strong>Enjoy the journey</strong><small>Your next story is ready to begin.</small></div>
      </div>
    </section>
  );
}

function LoadingState() {
  return (
    <div className={styles.loadingState} aria-busy="true" aria-label="Loading your journeys">
      <div className={styles.loadingStats}>
        {[1, 2, 3, 4].map((item) => <div className={styles.skeleton} key={item} />)}
      </div>
      <div className={`${styles.skeleton} ${styles.loadingHero}`} />
      <div className={styles.loadingCards}>
        {[1, 2, 3].map((item) => <div className={styles.skeleton} key={item} />)}
      </div>
    </div>
  );
}

function MessageState({ title, message, action }) {
  return (
    <section className={styles.messageState}>
      <span className={styles.messageIcon}><Compass size={25} /></span>
      <h1>{title}</h1>
      <p>{message}</p>
      {action}
    </section>
  );
}

// -----------------------------------------------------------------------------
// Account settings
// -----------------------------------------------------------------------------

function Field({ label, aside, registration, error, invalid = false, type = "text", ...inputProps }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className={styles.field}>
      <label htmlFor={registration.name} className={styles.fieldLabel}>
        {label}
        {aside && <em aria-hidden="true">{aside}</em>}
      </label>
      <div className={styles.inputWrap}>
        <input
          {...inputProps}
          {...registration}
          id={registration.name}
          type={isPassword && showPassword ? "text" : type}
          aria-invalid={Boolean(error) || invalid}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.eyeButton}
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}

function ProfileForm({ initialName, user, onPreviewName, onProfileImageUpdated }) {
  const [notice, setNotice] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageError, setImageError] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const imageInput = useRef(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({ mode: "onTouched", defaultValues: { fullName: initialName } });

  const typedName = (watch("fullName") || "").trim();
  const profileImage = previewUrl || getProfileImage(user);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleImageSelection(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const allowedTypes = ["image/avif", "image/gif", "image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      cancelImageSelection();
      setImageError("Choose a JPG, PNG, GIF, WebP, or AVIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      cancelImageSelection();
      setImageError("Choose an image smaller than 5 MB.");
      return;
    }

    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageError("");
  }

  function cancelImageSelection() {
    setSelectedImage(null);
    setPreviewUrl("");
    setImageError("");
  }

  async function uploadSelectedImage() {
    if (!selectedImage) return;

    const formData = new FormData();
    formData.append("media", selectedImage);
    setIsUploadingImage(true);
    setImageError("");

    try {
      const response = await uploadProfileImage(formData);
      if (!response?.success || !response.data) {
        throw new Error(response?.message || "Profile image upload failed.");
      }
      onProfileImageUpdated(response.data);
      cancelImageSelection();
      toast.success("Profile image updated.");
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.extraDetails ||
        error.message ||
        "Profile image upload failed. Please try again.";
      setImageError(message);
      toast.error(message);
    } finally {
      setIsUploadingImage(false);
    }
  }

  function handlePreview({ fullName }) {
    const updatedName = fullName.trim();
    onPreviewName(updatedName);
    setNotice("Name preview updated for this dashboard session.");
    reset({ fullName: updatedName });
  }

  function handleCancel() {
    reset({ fullName: initialName });
    setNotice("");
  }

  return (
    <section className={styles.drawerSection} aria-labelledby="edit-profile-title">
      <div className={styles.sectionTitle}>
        <div><span className={styles.sectionEyebrow}>PERSONAL DETAILS</span><h3 id="edit-profile-title">Profile preview</h3></div>
        <span className={styles.previewBadge}>Preview only</span>
      </div>
      <form className={styles.form} onSubmit={handleSubmit(handlePreview)} noValidate>
        <div className={styles.namePreview} aria-hidden="true">
          <span className={styles.avatar}>
            {profileImage ? <img src={profileImage} alt="" /> : getInitials(typedName) || "T"}
          </span>
          <div className={styles.identity}><strong>{typedName || "Your name"}</strong><span>How your name appears in Pack &amp; Go</span></div>
        </div>
        <div className={styles.buttonRow}>
          <input
            ref={imageInput}
            hidden
            type="file"
            accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
            onChange={handleImageSelection}
          />
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => imageInput.current?.click()}
            disabled={isUploadingImage}
          >
            Choose photo
          </button>
          {selectedImage && (
            <>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={uploadSelectedImage}
                disabled={isUploadingImage}
              >
                {isUploadingImage ? "Uploading..." : "Upload photo"}
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={cancelImageSelection}
                disabled={isUploadingImage}
              >
                Cancel
              </button>
            </>
          )}
        </div>
        <p className={styles.hint}>Choose an image up to 5 MB. It is saved to your account after upload.</p>
        {imageError && <p className={styles.errorText} role="alert">{imageError}</p>}
        <Field
          label="Full name"
          aside={`${typedName.length}/60`}
          autoComplete="name"
          error={errors.fullName?.message}
          registration={register("fullName", {
            required: "Please enter your name.",
            minLength: { value: 2, message: "Name must be at least 2 characters." },
            maxLength: { value: 60, message: "Name must be 60 characters or fewer." },
          })}
        />
        <p className={styles.hint}>This is a local preview only. It does not update your saved account profile.</p>
        <div className={styles.buttonRow}>
          <button type="submit" className={styles.primaryButton}>Preview name</button>
          <button type="button" className={styles.secondaryButton} onClick={handleCancel}>Reset</button>
        </div>
        {notice && <p className={styles.formNotice} role="status">{notice}</p>}
      </form>
    </section>
  );
}

function PasswordModal({ open, onClose }) {
  const [passwordError, setPasswordError] = useState("");
  const [isChanging, setIsChanging] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    mode: "onTouched",
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function handlePasswordChange({ currentPassword, newPassword, confirmPassword }) {
    setPasswordError("");
    setIsChanging(true);

    try {
      const response = await apiUsers.put(UPDATE_PASSWORD_API, {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (response.data.success) {
        toast.success("Password updated successfully!");
        reset();
      } else {
        const message = response.data.message || "Failed to update password";
        setPasswordError(message);
        toast.error(message);
      }
    } catch (requestError) {
      console.error(requestError);
      const data = requestError.response?.data;
      const message = data?.message || data?.extraDetails || "Failed to update password. Please try again.";
      setPasswordError(message);
      toast.error(message);
    } finally {
      setIsChanging(false);
    }
  }

  function handleCancel() {
    reset();
    setPasswordError("");
  }

  if (!open) return null;

  return (
    <div
      className={styles.passwordModalLayer}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={styles.passwordModal} role="dialog" aria-modal="true" aria-labelledby="change-password-title">
        <div className={styles.passwordModalHeader}>
          <div>
            <span className={styles.passwordEyebrow}>SECURITY</span>
            <h3 id="change-password-title">Change password</h3>
          </div>
          <button type="button" className={styles.passwordCloseButton} onClick={onClose} aria-label="Close password settings" autoFocus>
            <X size={18} />
          </button>
        </div>
        <div className={styles.passwordModalBody}>
          <p className={styles.passwordIntro}>
            Keep your account protected with a strong, unique password.
          </p>
          <form className={styles.passwordForm} onSubmit={handleSubmit(handlePasswordChange)} noValidate>
            <Field
              label="Current password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your current password"
              error={errors.currentPassword?.message}
              invalid={Boolean(passwordError)}
              registration={register("currentPassword", { required: "Please enter your current password." })}
            />
            <Field
              label="New password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              error={errors.newPassword?.message}
              registration={register("newPassword", {
                required: "Please enter a new password.",
                minLength: { value: 8, message: "Password must be at least 8 characters." },
                validate: (value, values) =>
                  value !== values.currentPassword || "New password must be different from the current one.",
              })}
            />
            <Field
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter the new password"
              error={errors.confirmPassword?.message}
              registration={register("confirmPassword", {
                required: "Please confirm your new password.",
                deps: ["newPassword"],
                validate: (value, values) => value === values.newPassword || "Passwords do not match.",
              })}
            />
            {passwordError && <p className={styles.errorText} role="alert">{passwordError}</p>}
            <div className={styles.passwordModalActions}>
              <button type="button" className={styles.passwordCancelButton} onClick={handleCancel}>Clear</button>
              <button type="submit" className={styles.passwordSubmitButton} disabled={isChanging}>
                {isChanging ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function SessionManagement() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revokingId, setRevokingId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSessions() {
      setLoading(true);
      setError("");
      try {
        const response = await apiUsers.get("/sessions");
        const activeSessions = response.data?.data;
        if (!Array.isArray(activeSessions)) {
          throw new Error("The server returned an invalid session list.");
        }
        if (active) setSessions(activeSessions);
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Could not load active sessions."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSessions();
    return () => {
      active = false;
    };
  }, []);

  async function handleRevoke(session) {
    setRevokingId(session.id);
    setError("");
    try {
      await apiUsers.delete(`/sessions/${encodeURIComponent(session.id)}`);
      setSessions((current) => current.filter(({ id }) => id !== session.id));
      toast.success("Device logged out.");
    } catch (requestError) {
      const message =
        requestError.response?.data?.message ||
        "Could not log out this device. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setRevokingId("");
    }
  }

  return (
    <section className={styles.drawerSection} aria-labelledby="active-sessions-title">
      <div className={styles.sectionTitle}>
        <div>
          <span className={styles.sectionEyebrow}>SECURITY</span>
          <h3 id="active-sessions-title">Active devices</h3>
        </div>
      </div>

      {loading && <p className={styles.hint} role="status">Loading active sessions...</p>}
      {!loading && error && <p className={styles.errorText} role="alert">{error}</p>}
      {!loading && !error && sessions.length === 0 && (
        <p className={styles.hint}>No active sessions found.</p>
      )}
      {!loading && sessions.length > 0 && (
        <ul className={styles.sessionList}>
          {sessions.map((session) => {
            const DeviceIcon =
              session.deviceType === "mobile"
                ? Smartphone
                : session.deviceType === "tablet"
                  ? Tablet
                  : Monitor;
            const location = [
              session.location?.city,
              session.location?.region,
              session.location?.country,
            ].filter((part) => part && part !== "Unknown").join(", ");

            return (
              <li className={styles.sessionCard} key={session.id}>
                <div className={styles.sessionHeading}>
                  <div className={styles.sessionDevice}>
                    <DeviceIcon size={20} aria-hidden="true" />
                    <div>
                      <strong>{session.browser || "Unknown browser"}</strong>
                      <span>
                        {[session.operatingSystem, session.deviceType]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  </div>
                  {session.isCurrent ? (
                    <span className={styles.currentSessionBadge}>This device</span>
                  ) : (
                    <button
                      type="button"
                      className={styles.revokeSessionButton}
                      disabled={revokingId === session.id}
                      onClick={() => handleRevoke(session)}
                    >
                      {revokingId === session.id ? "Logging out..." : "Log out"}
                    </button>
                  )}
                </div>
                <p className={styles.sessionDetails}>
                  {location || "Location unavailable"}{session.ipAddress ? ` · ${session.ipAddress}` : ""}
                </p>
                <p className={styles.sessionDetails}>
                  Last active: {session.lastActive ? new Date(session.lastActive).toLocaleString() : "Unknown"}
                  {session.expiresAt && ` · Expires ${new Date(session.expiresAt).toLocaleDateString()}`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function SettingsDrawer({ user, displayName, previewName, tripCount, loading, selected, onPreviewName, onProfileImageUpdated, onCancelTrip, onClose }) {
  const [passwordOpen, setPasswordOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (passwordOpen) {
        setPasswordOpen(false);
      } else {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, passwordOpen]);

  const canCancelTrip = selected?.tripStatus === "upcoming" && selected.status !== "cancelled";

  return (
    <div
      className={styles.drawerLayer}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className={styles.drawer} id="settings-drawer" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className={styles.drawerHeader}>
          <div><span className={styles.sectionEyebrow}>PACK &amp; GO ACCOUNT</span><h2 id="settings-title">Account settings</h2></div>
          <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close settings" autoFocus><X size={20} /></button>
        </div>

        <div className={styles.drawerContent}>
          <section className={styles.drawerProfile} aria-label="Profile information">
            <span className={styles.avatar} aria-hidden="true">
              {getProfileImage(user) ? <img src={getProfileImage(user)} alt="" /> : getInitials(displayName) || "T"}
            </span>
            <div className={styles.identity}><strong>{displayName}</strong><span>{user?.email || "Email unavailable"}</span></div>
          </section>

          <dl className={styles.accountFacts}>
            <div><dt>Account type</dt><dd>{user?.role || "Traveler"}</dd></div>
            <div>
              <dt>Member since</dt>
              <dd>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "Pack & Go member"}</dd>
            </div>
            <div><dt>Trips booked</dt><dd>{loading ? "Loading" : tripCount}</dd></div>
          </dl>

          <ProfileForm
            initialName={previewName || user?.fullName || ""}
            user={user}
            onPreviewName={onPreviewName}
            onProfileImageUpdated={onProfileImageUpdated}
          />
          <SessionManagement />
          <section className={`${styles.drawerSection} ${styles.passwordSection}`} aria-labelledby="password-security-title">
            <div className={styles.passwordSectionIcon} aria-hidden="true">
              <Settings size={20} />
            </div>
            <div className={styles.passwordSectionCopy}>
              <span>SECURITY</span>
              <h3 id="password-security-title">Change password</h3>
              <p>Update your login password securely.</p>
            </div>
            <button type="button" className={styles.passwordSectionButton} onClick={() => setPasswordOpen(true)}>
              Change
              <ArrowUpRight size={16} />
            </button>
          </section>

          <section className={styles.drawerSection} aria-labelledby="trip-actions-title">
            <div className={styles.sectionTitle}>
              <div><span className={styles.sectionEyebrow}>BOOKING OPTIONS</span><h3 id="trip-actions-title">Trip actions</h3></div>
            </div>
            {canCancelTrip ? (
              <>
                <div className={styles.selectedTrip}>
                  <span>Selected upcoming trip</span>
                  <strong>{selected.trip.from} <ArrowRight size={14} /> {selected.trip.to}</strong>
                  <small>{formatDate(selected.trip.date)}</small>
                </div>
                <button type="button" className={styles.dangerButton} onClick={() => onCancelTrip(selected)}>Mark trip as cancelled</button>
                <p className={styles.hint}>This only changes the status shown in this dashboard. Your actual booking is not cancelled.</p>
              </>
            ) : (
              <p className={styles.hint}>{selected ? "This dashboard action is available only for upcoming trips." : "Select an upcoming trip to see its available actions."}</p>
            )}
          </section>
        </div>
      </aside>
      <PasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  );
}

// -----------------------------------------------------------------------------
// Main page
// -----------------------------------------------------------------------------

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const {
    bookings,
    selectedId,
    setSelectedId,
    loading,
    needsLogin,
    error,
    cancelLocally,
    retry,
  } = useBookings();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profilePreviewName, setProfilePreviewName] = useState("");
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  async function handleLogout() {
    try {
      await logout();
      navigate(LOGIN_PAGE);
    } catch (logoutError) {
      console.error(logoutError);
      toast.error("Could not log out. Please try again.");
    }
  }

  const selected = bookings.find((booking) => booking._id === selectedId);
  const displayName = profilePreviewName || user?.fullName?.trim() || "Traveler";
  const firstName = displayName.trim().split(/\s+/)[0];
  const ready = !loading && !needsLogin && !error;

  return (
    <div className={styles.app}>
      {!needsLogin && (
        <Sidebar
          displayName={displayName}
          email={user?.email}
          profileImage={getProfileImage(user)}
          settingsOpen={settingsOpen}
          onOpenSettings={() => setSettingsOpen(true)}
          onLogout={handleLogout}
        />
      )}

      <div className={styles.content}>
        <main className={styles.page}>
          {!needsLogin && <PageHeader firstName={firstName} />}

          {settingsOpen && (
            <SettingsDrawer
              user={user}
              displayName={displayName}
              previewName={profilePreviewName}
              tripCount={bookings.length}
              loading={loading}
              selected={selected}
              onPreviewName={setProfilePreviewName}
              onProfileImageUpdated={setUser}
              onCancelTrip={cancelLocally}
              onClose={closeSettings}
            />
          )}

          {loading && <LoadingState />}

          {needsLogin && (
            <MessageState
              title="Your next trip is waiting."
              message="Log in to see your bookings, trip details, and travel updates."
              action={<Link to={LOGIN_PAGE} className={styles.exploreButton}>Go to login <ArrowUpRight size={17} /></Link>}
            />
          )}

          {error && (
            <MessageState
              title="We hit a little roadblock."
              message={error}
              action={<button type="button" className={styles.exploreButton} onClick={retry}>Try again <ArrowRight size={17} /></button>}
            />
          )}

          {ready && <StatsOverview bookings={bookings} />}
          {ready && bookings.length === 0 && <EmptyState />}

          {ready && selected && (
            <>
              <FeaturedTrip booking={selected} />
              <TripInformation booking={selected} />
              <TripCollection bookings={bookings} selectedId={selectedId} onSelect={setSelectedId} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

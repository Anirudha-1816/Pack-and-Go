import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Luggage } from "lucide-react";
import apiBooking from "../../apis/apiBooking";
import styles from "./Mytripsfloat.module.css";

// ---------- Settings ----------

const DASHBOARD_PAGE = "/user-dashboard";

// Pages where the button should not show (it is pointless on the dashboard itself)
const HIDE_ON = [DASHBOARD_PAGE, "/login", "/signup"];

const DAY = 86400000;

// ---------- Component ----------

export default function MyTripsFloat() {
  const { pathname } = useLocation();

  const [loggedIn, setLoggedIn] = useState(false);
  const [activeCount, setActiveCount] = useState(0); // trips that are upcoming or running
  const [running, setRunning] = useState(false); // is a trip happening right now?

  // Ask the backend. If the user is logged in we get their bookings back,
  // if not we get a 401 and the button stays hidden.
  // It runs again when the page changes, so it shows up right after login.
  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const res = await apiBooking.get("/get");
        if (cancelled) return;

        // A booking with a missing trip, a bad date or no duration gives NaN here,
        // and "NaN > now" is false, so it is skipped automatically.
        const now = new Date();
        const active = (res.data.bookings || []).filter((b) => {
          if (!b.trip || b.status === "cancelled") return false;
          const end = new Date(new Date(b.trip.date).getTime() + b.trip.duration * DAY);
          return end > now; // the trip is not over yet
        });

        setLoggedIn(true);
        setActiveCount(active.length);
        setRunning(active.some((b) => new Date(b.trip.date) <= now));
      } catch (err) {
        // Hide the button only when the user is really logged out.
        // A network error or a server error should not hide it.
        const status = err.response?.status;
        if (!cancelled && (status === 401 || status === 403)) setLoggedIn(false);
      }
    }

    check();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!loggedIn || HIDE_ON.includes(pathname)) return null;

  const label = running ? "Trip in progress" : "Dashboard";

  return (
    <Link
      to={DASHBOARD_PAGE}
      className={styles.float}
      aria-label={activeCount > 0 ? `${label}, ${activeCount} active` : label}
    >
      <span className={running ? `${styles.icon} ${styles.live}` : styles.icon}>
        <Luggage size={20} />
      </span>

      <span className={styles.text}>{label}</span>

      {activeCount > 0 && <span className={styles.badge}>{activeCount}</span>}
    </Link>
  );
}
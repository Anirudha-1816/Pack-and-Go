import { Link } from "react-router-dom";
import {
  FaCalendarCheck,
  FaRupeeSign,
  FaStar,
  FaSuitcaseRolling,
  FaArrowDown,
  FaArrowUp,
} from "react-icons/fa";
import styles from "./AdminDashboard.module.css";
import useAuthStore from "../../store/authStore";
import UpComingTrips from "./components/UpComingTrips";

const kpis = [
  { label: "Revenue", value: "₹4.82L", trend: "+12%", up: true, icon: <FaRupeeSign /> },
  { label: "Bookings", value: "128", trend: "+8%", up: true, icon: <FaCalendarCheck /> },
  { label: "Active packages", value: "24", trend: "+2", up: true, icon: <FaSuitcaseRolling /> },
  { label: "Avg. rating", value: "4.8", trend: "-0.1", up: false, icon: <FaStar /> },
];

const quickActions = [
  {
    to: "/admin/add-package",
    icon: <FaSuitcaseRolling />,
    title: "Add a package",
    description: "Create a new trip offering",
  },
  {
    to: "/admin-managePackages",
    icon: <FaSuitcaseRolling />,
    title: "Manage packages",
    description: "Update visibility and trip details",
  },
  {
    to: "/admin/bookings",
    icon: <FaCalendarCheck />,
    title: "Review bookings",
    description: "Check traveler reservations",
  },
];

export default function AdminDashboard() {
  const user = useAuthStore((state) => state.user);
  const name = user?.fullName || user?.name || "Administrator";

  return (
    <div className={styles.dashboard}>
      <section className={styles.kpis} aria-label="Business overview">
        {kpis.map((kpi) => (
          <article key={kpi.label} className={styles.kpi}>
            <div className={styles.kpiTop}>
              <span className={styles.icon}>{kpi.icon}</span>
              <span className={`${styles.trend} ${kpi.up ? styles.up : styles.down}`}>
                {kpi.up ? <FaArrowUp /> : <FaArrowDown />} {kpi.trend}
              </span>
            </div>
            <strong>{kpi.value}</strong>
            <span className={styles.kpiLabel}>{kpi.label}</span>
          </article>
        ))}
      </section>

      <section className={styles.workspace} aria-labelledby="quick-actions-title">
        <div className={styles.workspaceHead}>
          <span className={styles.sectionEyebrow}>Workspace</span>
          <h2 id="quick-actions-title">Quick actions</h2>
          <p>Jump straight into the tasks you manage most.</p>
        </div>
        <div className={styles.actions}>
          {quickActions.map((action) => (
            <Link key={action.to} to={action.to} className={styles.action}>
              <span className={styles.actionIcon}>{action.icon}</span>
              <span>
                <strong>{action.title}</strong>
                <small>{action.description}</small>
              </span>
              <span className={styles.actionArrow} aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.profile} aria-label="Admin account">
        <span className={styles.avatar} aria-hidden="true">
          {name.trim().charAt(0).toUpperCase() || "A"}
        </span>
        <div>
          <p>{name}</p>
          <span>{user?.email || "Admin account"}</span>
        </div>
        <span className={styles.role}>Administrator</span>
      </section>

      <UpComingTrips />
    </div>
  );
}

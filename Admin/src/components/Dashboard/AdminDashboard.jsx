import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaCalendarCheck,
  FaRupeeSign,
  FaStar,
  FaSuitcaseRolling,
  FaArrowDown,
  FaArrowUp,
  FaUserClock,
  FaRoute,
  FaImages,
} from "react-icons/fa";
import styles from "./AdminDashboard.module.css";
import UpComingTrips from "./components/UpComingTrips";
import PendingFeedbackModal from "../../pages/Feedback/PendingFeedbackModal";

const kpis = [
  { label: "Revenue", value: "₹4.82L", trend: "+12%", up: true, icon: <FaRupeeSign /> },
  { label: "Bookings", value: "128", trend: "+8%", up: true, icon: <FaCalendarCheck /> },
  { label: "Active trips & experiences", value: "24", trend: "+2", up: true, icon: <FaSuitcaseRolling /> },
  { label: "Avg. rating", value: "4.8", trend: "-0.1", up: false, icon: <FaStar /> },
];

const quickActions = [
 
  {
    to: "/admin-managePackages",
    icon: <FaSuitcaseRolling />,
    title: "Manage trips",
    description: "Update visibility and trip or experience details",
  },
  {
    to: "/admin/bookings",
    icon: <FaCalendarCheck />,
    title: "Review bookings",
    description: "Check traveler reservations",
  },
  {
    icon: <FaImages />,
    title: "Moderate feedback",
    description: "Approve traveler photos and videos",
    action: "pending-feedback",
  },
  {
    to: "/admin/operator-requests ",
    icon: <FaUserClock />,
    title: "Operators requests",
    description: "Review operator requests",
  },
  {
    to: "/admin/operator-trips",
    icon: <FaRoute />,
    title: "Operator trips",
    description: "Review operator trips",
  }
];
 

export default function AdminDashboard() {
  const [pendingFeedbackOpen, setPendingFeedbackOpen] = useState(false);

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
          {quickActions.map((action) => {
            const content = (
              <>
                <span className={styles.actionIcon}>{action.icon}</span>
                <span>
                  <strong>{action.title}</strong>
                  <small>{action.description}</small>
                </span>
                <span className={styles.actionArrow} aria-hidden="true">→</span>
              </>
            );

            return action.to ? (
              <Link key={action.to} to={action.to} className={styles.action}>
                {content}
              </Link>
            ) : (
              <button
                key={action.action}
                type="button"
                onClick={() => setPendingFeedbackOpen(true)}
                className={`${styles.action} ${styles.actionButton}`}
              >
                {content}
              </button>
            );
          })}
        </div>
      </section>
      <UpComingTrips />
      {pendingFeedbackOpen && <PendingFeedbackModal onClose={() => setPendingFeedbackOpen(false)} />}
    </div>
  );
}

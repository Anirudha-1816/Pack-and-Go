import { FaBars } from "react-icons/fa";
import { useLocation } from "react-router-dom";
import useAuthStore from "../../store/authStore";
import adminNavigation from "./adminNavigation";
import styles from "./AdminLayout.module.css";

export default function AdminHeader({ onToggleSidebar, expanded }) {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const page = adminNavigation.find((item) => item.to === pathname);
  const displayName = user?.fullName || user?.name || "Administrator";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.menuButton}
        onClick={onToggleSidebar}
        aria-expanded={expanded}
        aria-controls="admin-sidebar"
        aria-label="Toggle admin navigation"
      >
        <FaBars aria-hidden="true" />
      </button>

      <div className={styles.headerTitle}>
        <h1>{page?.label || "Admin"}</h1>
        <p>Pack&Go administration</p>
      </div>

      <div className={styles.account}>
        <span className={styles.accountAvatar} aria-hidden="true">{initial}</span>
        <span className={styles.accountDetails}>
          <strong>{displayName}</strong>
          <small>{user?.email || "Admin account"}</small>
        </span>
      </div>
    </header>
  );
}

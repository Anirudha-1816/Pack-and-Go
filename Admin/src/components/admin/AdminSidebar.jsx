import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FaSignOutAlt } from "react-icons/fa";
import baseApi from "../../api/baseApi";
import useAuthStore from "../../store/authStore";
import adminNavigation from "./adminNavigation";
import styles from "./AdminLayout.module.css";

export default function AdminSidebar({ id, onModerateFeedback }) {
  const navigate = useNavigate();
  const logoutUser = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const [pendingTripsCount, setPendingTripsCount] = useState(0);
  const displayName = user?.fullName || user?.name || "Administrator";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";
  const profileImage = user?.profileImage || user?.profilePhoto;

  useEffect(() => {
    let active = true;

    baseApi
      .get("/admin/operator-trips?status=pending")
      .then(({ data }) => {
        if (active) {
          setPendingTripsCount(Array.isArray(data.data) ? data.data.length : 0);
        }
      })
      .catch((error) => {
        if (active) {
          console.error(
            "Could not load pending operator trips count:",
            error.response?.data || error.message
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const logout = async () => {
    await logoutUser();
    navigate("/", { replace: true });
  };

  return (
    <aside id={id} className={styles.sidebar} aria-label="Admin sidebar">
      <div className={styles.sidebarInner}>
        <NavLink
          to="/admin"
          className={styles.brand}
          aria-label="Pack and Go admin dashboard"
        >
          <span className={styles.brandText}>Pack<span>&</span>Go</span>
          <span className={styles.brandBadge}>Admin</span>
        </NavLink>

        <nav className={styles.navigation} aria-label="Admin navigation">
          {adminNavigation.map(({ to, label, Icon, end, action }) =>
            action === "moderate-feedback" ? (
              <button
                key={action}
                type="button"
                title={label}
                onClick={onModerateFeedback}
                className={styles.navLink}
              >
                <Icon className={styles.navIcon} aria-hidden="true" />
                <span className={styles.navLabel}>{label}</span>
              </button>
            ) : (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={label}
                className={({ isActive }) =>
                  `${styles.navLink}${isActive ? ` ${styles.navLinkActive}` : ""}`
                }
              >
                <Icon className={styles.navIcon} aria-hidden="true" />
                <span className={styles.navLabel}>{label}</span>
                {to === "/admin/operator-trips" && pendingTripsCount > 0 && (
                  <span className={styles.badge} aria-label={`${pendingTripsCount} pending trips`}>
                    {pendingTripsCount}
                  </span>
                )}
              </NavLink>
            )
          )}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.sidebarAccount}>
            <span className={styles.sidebarAvatar} aria-hidden="true">
              {profileImage ? <img src={profileImage} alt="" /> : initial}
            </span>
            <span className={styles.sidebarUserDetails}>
              <strong>{displayName}</strong>
              <small>{user?.email || "Admin account"}</small>
            </span>
          </div>
          <button type="button" className={styles.logoutButton} onClick={logout} title="Log out">
            <FaSignOutAlt className={styles.navIcon} aria-hidden="true" />
            <span className={styles.navLabel}>Log out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

import { useLocation } from "react-router-dom";
import useAuthStore from "../../store/authStore";
import adminNavigation from "./adminNavigation";
import styles from "./AdminLayout.module.css";

export default function AdminHeader() {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const page = adminNavigation.find((item) => item.to === pathname);
  const displayName = user?.fullName || user?.name || "Administrator";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";
  const profileImage = user?.profileImage || user?.profilePhoto;

  return (
    <header className={styles.header}>
      <div className={styles.headerTitle}>
        <h1>{page?.label || "Admin"}</h1>
        <p>Pack&Go administration</p>
      </div>

      <div className={styles.account}>
        <span className={styles.accountAvatar} aria-hidden="true">
          {profileImage ? <img src={profileImage} alt="" /> : initial}
        </span>
        <span className={styles.accountDetails}>
          <strong>{displayName}</strong>
          <small>{user?.email || "Admin account"}</small>
        </span>
      </div>
    </header>
  );
}

import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import styles from "./AdminLayout.module.css";

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(() =>
    window.matchMedia("(min-width: 640px) and (max-width: 1023px)").matches
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  const toggleSidebar = () => {
    if (window.matchMedia("(max-width: 639px)").matches) {
      setMobileOpen((open) => !open);
      return;
    }

    setCollapsed((isCollapsed) => !isCollapsed);
  };

  return (
    <div
      className={styles.layout}
      data-collapsed={collapsed}
      data-mobile-open={mobileOpen}
    >
      <AdminSidebar
        collapsed={collapsed}
        id="admin-sidebar"
        onNavigate={() => setMobileOpen(false)}
      />
      {mobileOpen && (
        <button
          type="button"
          className={styles.overlay}
          onClick={() => setMobileOpen(false)}
          aria-label="Close admin navigation"
        />
      )}

      <div className={styles.page}>
        <AdminHeader
          onToggleSidebar={toggleSidebar}
          expanded={!collapsed || mobileOpen}
        />
        <div className={styles.content}>
          <div className={styles.routeContent} key={pathname}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

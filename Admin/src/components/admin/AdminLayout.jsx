import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import styles from "./AdminLayout.module.css";

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const closeDrawerOnDesktop = (event) => {
      if (event.matches) setMobileOpen(false);
    };

    desktopQuery.addEventListener("change", closeDrawerOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeDrawerOnDesktop);
  }, []);

  return (
    <div
      className={styles.layout}
      data-mobile-open={mobileOpen}
    >
      <AdminSidebar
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
          onToggleSidebar={() => setMobileOpen((open) => !open)}
          expanded={mobileOpen}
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

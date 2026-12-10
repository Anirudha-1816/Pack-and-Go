import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import styles from "./AdminLayout.module.css";
import PendingFeedbackModal from "../../pages/Feedback/PendingFeedbackModal";

export default function AdminLayout() {
  const [moderationOpen, setModerationOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className={styles.layout}>
      <AdminSidebar
        id="admin-sidebar"
        onModerateFeedback={() => setModerationOpen(true)}
      />

      <div className={styles.page}>
        <AdminHeader />
        <div className={styles.content}>
          <div className={styles.routeContent} key={pathname}>
            <Outlet />
          </div>
        </div>
      </div>
      {moderationOpen && <PendingFeedbackModal onClose={() => setModerationOpen(false)} />}
    </div>
  );
}

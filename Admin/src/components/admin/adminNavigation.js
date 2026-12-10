import {
  FaCalendarCheck,
  FaClipboardList,
  FaComments,
  FaCog,
  FaImages,
  FaLayerGroup,
  FaPlus,
  FaSuitcaseRolling,
  FaTachometerAlt,
  FaUserPlus,
  FaUsers,
} from "react-icons/fa";

const adminNavigation = [
  { to: "/admin", label: "Dashboard", Icon: FaTachometerAlt, end: true },
  { to: "/admin/add-package", label: "Add trip or experience", Icon: FaPlus },
  { to: "/admin-managePackages", label: "Manage trips", Icon: FaSuitcaseRolling },
  { to: "/admin/bookings", label: "Bookings", Icon: FaCalendarCheck },
  { to: "/admin/operator-requests", label: "Operator requests", Icon: FaUsers },
  { to: "/admin/operator-trips", label: "Operator trips", Icon: FaClipboardList },
  { to: "/admin/content-management", label: "Content management", Icon: FaLayerGroup },
  { to: "/admin/feedback", label: "Feedback", Icon: FaComments },
  { action: "moderate-feedback", label: "Moderate feedback", Icon: FaImages },
  { to: "/admin/settings", label: "Settings", Icon: FaCog },
  { to: "/admin/add-admin", label: "Add admin", Icon: FaUserPlus },
];

export default adminNavigation;

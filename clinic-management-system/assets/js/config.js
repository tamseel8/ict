/* =========================================================
   config.js — App-wide constants
   Loaded FIRST on every page (before every other script).
   ========================================================= */

// Small set of role identifiers so we never type the string twice.
const ROLES = {
  ADMIN: "admin",
  RECEPTIONIST: "receptionist",
  DOCTOR: "doctor",
};

// Human-readable labels used in the sidebar footer and topbar.
const ROLE_LABELS = {
  admin: "Administrator",
  receptionist: "Receptionist",
  doctor: "Doctor",
};

// The single source of truth for the sidebar.
// Every item has: page (matches data-page on the <body>), label, href,
// icon (emoji for now — SVG later), and the roles allowed to see it.
const NAV_ITEMS = [
  {
    page: "dashboard",
    label: "Dashboard",
    href: "dashboard.html",
    icon: "▦",
    roles: ["admin", "receptionist", "doctor"],
  },
  {
    page: "patients",
    label: "Patients",
    href: "patients.html",
    icon: "👤",
    roles: ["admin", "receptionist"],
  },
  {
    page: "appointments",
    label: "Appointments",
    href: "appointments.html",
    icon: "📅",
    roles: ["admin", "receptionist", "doctor"],
  },
  {
    page: "medical-records",
    label: "Medical Records",
    href: "medical-records.html",
    icon: "📋",
    roles: ["admin", "doctor"],
  },
  {
    page: "staff",
    label: "Doctors & Staff",
    href: "staff.html",
    icon: "🩺",
    roles: ["admin"],
  },
  {
    page: "billing",
    label: "Billing",
    href: "billing.html",
    icon: "💳",
    roles: ["admin", "receptionist"],
  },
  {
    page: "inventory",
    label: "Inventory",
    href: "inventory.html",
    icon: "💊",
    roles: ["admin"],
  },
  {
    page: "reports",
    label: "Reports",
    href: "reports.html",
    icon: "📊",
    roles: ["admin"],
  },
];
import {
  BarChart3,
  Cpu,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Paperclip,
  Settings,
} from "lucide-react";

/**
 * Dashboard navigation shared by the desktop sidebar and the mobile sheet.
 *
 * This deliberately lives outside `sidebar.tsx`: that file is a Client
 * Component, and a Server Component importing a non-component export from a
 * client module receives a module reference rather than the array itself.
 */
const ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "Evidence", href: "/dashboard/evidence", icon: Paperclip },
  { label: "Skills", href: "/dashboard/skills", icon: Cpu },
  { label: "Milestones", href: "/dashboard/milestones", icon: ListChecks },
  { label: "Resume", href: "/dashboard/resume", icon: FileText },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
] as const;

export type DashboardNavItem = (typeof ITEMS)[number];

export const DASHBOARD_NAV_ITEMS: readonly DashboardNavItem[] = ITEMS;

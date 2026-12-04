import type { DashboardData } from "@/lib/dashboard-data";

export type BusinessRole = "admin" | "staff" | "site_assessor";

export type DashboardTab =
  | "overview"
  | "devices"
  | "firmware"
  | "mobile-updates"
  | "hardware-testing"
  | "staff"
  | "customers"
  | "inventory"
  | "sales"
  | "sales-customers"
  | "delivery-map"
  | "concerns"
  | "maintenance"
  | "app-announcements"
  | "notifications"
  | "site-assessments"
  | "project-delivery"
  | "gcash-setup";

export type DashboardProps = {
  activeTab: DashboardTab;
  data: DashboardData;
  email: string;
  fullName: string;
  profile: {
    firstname: string;
    middlename: string | null;
    lastname: string | null;
    contactNo: string | null;
    avatar_url: string | null;
  };
  role: BusinessRole;
  notifications: DashboardData["notifications"];
  hardwareTestSettings?: HardwareTestSettings | null;
  appAnnouncements?: AppAnnouncement[];
};

export type AppAnnouncement = {
  id: string;
  kind: "maintenance" | "update";
  title: string;
  message: string;
  starts_at: string;
  status: "scheduled" | "active" | "completed" | "cancelled";
  created_at?: string;
  completed_at?: string | null;
  heads_up_sent_at?: string | null;
};

export type HardwareTestSettings = {
  enabled: boolean;
  simulated_at: string;
  battery_percentage: number;
  updated_at: string;
};

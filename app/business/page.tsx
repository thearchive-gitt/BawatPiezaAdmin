import { Suspense } from "react";
import { connection } from "next/server";
import {
  AdminDashboard,
  StaffDashboard,
} from "@/app/business/dashboard-ui";
import {
  getAdminDashboardData,
  getStaffDashboardData,
} from "@/lib/dashboard-data";
import { getActiveBusinessAccount } from "@/lib/business-auth";
import type { DashboardTab } from "@/app/business/components/types";
import { LoadingTile } from "@/app/business/components/loading-tile";
import { SiteAssessorDashboard } from "@/app/business/components/site-assessor-dashboard";
import { backendFetch } from "@/lib/backend-api";
import type { AppAnnouncement, HardwareTestSettings } from "@/app/business/components/types";

type BusinessPageProps = {
  searchParams: Promise<{ tab?: string | string[] }>;
};

function getAdminTab(tab: string | string[] | undefined): DashboardTab {
  if (typeof tab !== "string") return "overview";

  switch (tab) {
    case "devices":
    case "firmware":
    case "mobile-updates":
    case "hardware-testing":
    case "staff":
    case "customers":
    case "inventory":
    case "sales":
    case "delivery-map":
    case "concerns":
    case "maintenance":
    case "app-announcements":
    case "overview":
    case "notifications":
    case "site-assessments":
    case "project-delivery":
    case "gcash-setup":
      return tab;
    default:
      return "overview";
  }
}

function getStaffTab(
  tab: string | string[] | undefined,
): Extract<DashboardTab, "overview" | "devices" | "maintenance" | "concerns" | "sales-customers" | "project-delivery" | "notifications"> {
  if (tab === "devices" || tab === "maintenance" || tab === "overview" || tab === "concerns" || tab === "sales-customers" || tab === "project-delivery" || tab === "notifications") {
    return tab;
  }

  return "overview";
}

export default function BusinessPage({ searchParams }: BusinessPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5">
          <LoadingTile label="Loading business dashboard" />
        </main>
      }
    >
      <BusinessContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BusinessContent({ searchParams }: BusinessPageProps) {
  await connection();
  const { tab: requestedTab } = await searchParams;
  const account = await getActiveBusinessAccount();
  const fullName = [
    account.firstname,
    account.middlename,
    account.lastname,
  ]
    .filter(Boolean)
    .join(" ");
  const dashboardProps = {
    email: account.email,
    fullName,
    profile: {
      firstname: account.firstname,
      middlename: account.middlename,
      lastname: account.lastname,
      contactNo: account.contactNo,
      avatar_url: account.avatar_url,
    },
    role: account.role,
  };

  if (account.role === "admin") {
    const activeTab = getAdminTab(requestedTab);
    const data = await getAdminDashboardData();
    let hardwareTestSettings: HardwareTestSettings | undefined;
    let appAnnouncements: AppAnnouncement[] | undefined;
    if (activeTab === "hardware-testing") {
      const response = await backendFetch("/api/v1/admin/hardware-test-settings");
      const body = (await response.json()) as { settings: HardwareTestSettings };
      hardwareTestSettings = body.settings;
    }
    if (activeTab === "app-announcements") {
      const response = await backendFetch("/api/v1/admin/maintenance-announcements");
      const body = (await response.json()) as { announcements: AppAnnouncement[] };
      appAnnouncements = body.announcements;
    }
    return (
      <AdminDashboard
        {...dashboardProps}
        activeTab={activeTab}
        data={data}
        role="admin"
        notifications={data.notifications}
        hardwareTestSettings={hardwareTestSettings}
        appAnnouncements={appAnnouncements}
      />
    );
  }

  if (account.role === "site_assessor") {
    const data = await getStaffDashboardData(account.id);
    return (
      <SiteAssessorDashboard
        {...dashboardProps}
        activeTab={requestedTab === "notifications" ? "notifications" : "site-assessments"}
        data={data}
        role="site_assessor"
        notifications={data.notifications}
      />
    );
  }

  const activeTab = getStaffTab(requestedTab);
  const data = await getStaffDashboardData(account.id);
  return (
    <StaffDashboard
      {...dashboardProps}
      activeTab={activeTab}
      data={data}
      role="staff"
      notifications={data.notifications}
    />
  );
}

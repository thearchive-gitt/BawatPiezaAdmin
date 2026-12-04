"use server";

import { revalidatePath } from "next/cache";
import { backendFetch } from "@/lib/backend-api";

export type AppAnnouncementActionState = { error?: string; success?: string };

export async function createAppAnnouncement(
  _previousState: AppAnnouncementActionState,
  formData: FormData,
): Promise<AppAnnouncementActionState> {
  const kind = String(formData.get("kind") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const localStart = String(formData.get("startsAt") ?? "");
  const timezoneOffset = Number(formData.get("timezoneOffset"));
  const localStartAsUtc = new Date(`${localStart}:00Z`);
  const timestamp = localStartAsUtc.getTime() + timezoneOffset * 60_000;
  const isValidLocalStart =
    Number.isFinite(localStartAsUtc.getTime()) &&
    localStartAsUtc.toISOString().slice(0, 16) === localStart;
  if (
    (kind !== "maintenance" && kind !== "update") ||
    !title ||
    title.length > 160 ||
    !message ||
    message.length > 1000 ||
    !isValidLocalStart ||
    !Number.isInteger(timezoneOffset) ||
    Math.abs(timezoneOffset) > 14 * 60
  ) {
    return { error: "Enter a type, title, message, and valid start date and time." };
  }

  try {
    await backendFetch("/api/v1/admin/maintenance-announcements", {
      method: "POST",
      body: JSON.stringify({
        kind,
        title,
        message,
        startsAt: new Date(timestamp).toISOString(),
      }),
    });
    revalidatePath("/business");
    return { success: "Announcement saved. Users will receive a heads-up notification." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Announcement could not be saved.",
    };
  }
}

export async function updateAppAnnouncementStatus(
  _previousState: AppAnnouncementActionState,
  formData: FormData,
): Promise<AppAnnouncementActionState> {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || (status !== "completed" && status !== "cancelled")) {
    return { error: "This announcement could not be updated." };
  }

  try {
    await backendFetch(
      `/api/v1/admin/maintenance-announcements/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
    );
    revalidatePath("/business");
    return {
      success: status === "completed"
        ? "Maintenance marked complete. Users will be notified."
        : "Announcement cancelled. Users will be notified.",
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Announcement could not be updated.",
    };
  }
}

export async function deleteAppAnnouncement(
  _previousState: AppAnnouncementActionState,
  formData: FormData,
): Promise<AppAnnouncementActionState> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "This announcement could not be deleted." };

  try {
    await backendFetch(
      `/api/v1/admin/maintenance-announcements/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
    revalidatePath("/business");
    return { success: "Announcement deleted from history." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Announcement could not be deleted.",
    };
  }
}

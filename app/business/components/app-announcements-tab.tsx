"use client";

import { useActionState } from "react";
import {
  createAppAnnouncement,
  deleteAppAnnouncement,
  updateAppAnnouncementStatus,
  type AppAnnouncementActionState,
} from "@/app/actions/app-announcements";
import type { AppAnnouncement } from "./types";
import { Panel, PanelHeading } from "./dashboard-primitives";

const initialState: AppAnnouncementActionState = {};

function AnnouncementStatusForm({
  announcement,
  status,
}: {
  announcement: AppAnnouncement;
  status: "completed" | "cancelled";
}) {
  const [state, formAction, pending] = useActionState(
    updateAppAnnouncementStatus,
    initialState,
  );
  let buttonLabel = "Cancel";
  if (status === "completed") {
    buttonLabel = announcement.kind === "maintenance"
      ? "Mark maintenance complete"
      : "Mark announcement complete";
  } else {
    buttonLabel = "Remove schedule";
  }

  return (
    <form action={formAction} className="mt-4">
      <input name="id" type="hidden" value={announcement.id} />
      <input name="status" type="hidden" value={status} />
      <button
        className="rounded-lg border border-[#454545] px-3 py-2 text-xs font-semibold text-[#f0efe9] transition hover:border-[#f97316] disabled:opacity-50"
        disabled={pending}
        type="submit"
      >
        {pending ? "Updating..." : buttonLabel}
      </button>
      {state.error && <p className="mt-2 text-xs text-[#ff8585]" role="alert">{state.error}</p>}
      {state.success && <p className="mt-2 text-xs text-[#72d98d]" role="status">{state.success}</p>}
    </form>
  );
}

function AnnouncementDeleteForm({
  announcement,
}: {
  announcement: AppAnnouncement;
}) {
  const [state, formAction, pending] = useActionState(
    deleteAppAnnouncement,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="mt-3"
      onSubmit={(event) => {
        if (!window.confirm("Delete this announcement from history? Notifications already delivered will remain in users' feeds.")) {
          event.preventDefault();
        }
      }}
    >
      <input name="id" type="hidden" value={announcement.id} />
      <button
        className="rounded-lg border border-[#633333] px-3 py-2 text-xs font-semibold text-[#ff8585] transition hover:border-[#ff8585] disabled:opacity-50"
        disabled={pending}
        type="submit"
      >
        {pending ? "Deleting..." : "Delete from history"}
      </button>
      {state.error && <p className="mt-2 text-xs text-[#ff8585]" role="alert">{state.error}</p>}
      {state.success && <p className="mt-2 text-xs text-[#72d98d]" role="status">{state.success}</p>}
    </form>
  );
}

export function AppAnnouncementsTab({
  announcements,
}: {
  announcements: AppAnnouncement[];
}) {
  const [state, formAction, pending] = useActionState(createAppAnnouncement, initialState);

  return (
    <section className="space-y-5">
      <Panel>
        <PanelHeading
          title="App announcements"
          description="Schedule maintenance or update announcements. Users receive heads-up and in-app notifications."
          action="Admin only"
        />
        <form
          action={formAction}
          className="grid gap-4 md:grid-cols-2"
          onSubmitCapture={(event) => {
            const timezoneInput = event.currentTarget.elements.namedItem("timezoneOffset");
            if (timezoneInput instanceof HTMLInputElement) {
              timezoneInput.value = String(new Date().getTimezoneOffset());
            }
          }}
        >
          <input name="timezoneOffset" type="hidden" value="0" />
          <label className="text-xs font-medium text-[#c8c6bd]">
            Announcement type
            <select
              className="mt-1.5 w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
              defaultValue="maintenance"
              name="kind"
            >
              <option value="maintenance">Maintenance</option>
              <option value="update">App update</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[#c8c6bd]">
            Start date and time (your local time)
            <input
              className="mt-1.5 w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
              name="startsAt"
              required
              type="datetime-local"
            />
          </label>
          <label className="text-xs font-medium text-[#c8c6bd] md:col-span-2">
            Title
            <input
              className="mt-1.5 w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
              maxLength={160}
              name="title"
              placeholder="Scheduled system maintenance"
              required
            />
          </label>
          <label className="text-xs font-medium text-[#c8c6bd] md:col-span-2">
            Message
            <textarea
              className="mt-1.5 w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
              maxLength={1000}
              name="message"
              placeholder="Tell users what to expect."
              required
              rows={3}
            />
          </label>
          {state.error && <p className="text-xs text-[#ff8585] md:col-span-2" role="alert">{state.error}</p>}
          {state.success && <p className="text-xs text-[#72d98d] md:col-span-2" role="status">{state.success}</p>}
          <button
            className="w-fit rounded-lg bg-[#f97316] px-4 py-2.5 text-sm font-semibold text-[#090909] disabled:opacity-50"
            disabled={pending}
            type="submit"
          >
            {pending ? "Saving..." : "Schedule announcement"}
          </button>
        </form>
      </Panel>

      <Panel>
        <PanelHeading
          title="Announcement history"
          description="Remove upcoming schedules or delete completed announcements from this history."
          action={`${announcements.length} announcement${announcements.length === 1 ? "" : "s"}`}
        />
        {announcements.length === 0 ? (
          <p className="rounded-xl border border-[#292929] bg-[#181818] px-4 py-7 text-center text-sm text-[#999]">
            No app announcements have been scheduled.
          </p>
        ) : (
          <div className="space-y-3">
            {announcements.map((announcement) => (
              <article className="rounded-xl border border-[#292929] bg-[#151515] p-4" key={announcement.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#f0efe9]">{announcement.title}</p>
                    <p className="mt-1 text-xs text-[#999]">
                      {announcement.kind === "maintenance" ? "Maintenance" : "App update"}
                      {" · "}
                      {new Date(announcement.starts_at).toLocaleString("en-PH")}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#2a1609] px-3 py-1.5 text-[11px] font-medium capitalize text-[#ff9a4d]">
                    {announcement.status}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#a6a39b]">{announcement.message}</p>
                {announcement.status === "active" && (
                  <AnnouncementStatusForm announcement={announcement} status="completed" />
                )}
                {announcement.status === "scheduled" && (
                  <AnnouncementStatusForm announcement={announcement} status="cancelled" />
                )}
                {(announcement.status === "completed" || announcement.status === "cancelled") && (
                  <AnnouncementDeleteForm announcement={announcement} />
                )}
              </article>
            ))}
          </div>
        )}
      </Panel>
    </section>
  );
}

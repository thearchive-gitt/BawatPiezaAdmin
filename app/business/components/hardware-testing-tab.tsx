"use client";

import {
  useActionState,
  useState,
  useSyncExternalStore,
} from "react";
import {
  disableHardwareTestMode,
  saveHardwareTestSettings,
  type HardwareTestingActionState,
} from "@/app/actions/hardware-testing";
import type { HardwareTestSettings } from "./types";
import { Panel, PanelHeading } from "./dashboard-primitives";

const initialState: HardwareTestingActionState = {};

const subscribeToTimeZone = () => () => {};
const isClient = () => true;
const isServer = () => false;

function toLocalDateTimeValue(value: string, useLocalTime: boolean) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const timeZoneOffset = useLocalTime ? date.getTimezoneOffset() : 0;
  return new Date(date.getTime() - timeZoneOffset * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function HardwareTestingTab({
  settings,
}: {
  settings: HardwareTestSettings;
}) {
  const [state, formAction, pending] = useActionState(
    saveHardwareTestSettings,
    initialState,
  );
  const [removeState, removeAction, removing] = useActionState(
    disableHardwareTestMode,
    initialState,
  );

  return (
    <HardwareTestingFields
      key={settings.updated_at}
      settings={settings}
      state={state}
      formAction={formAction}
      pending={pending}
      removeState={removeState}
      removeAction={removeAction}
      removing={removing}
    />
  );
}

function HardwareTestingFields({
  settings,
  state,
  formAction,
  pending,
  removeState,
  removeAction,
  removing,
}: {
  settings: HardwareTestSettings;
  state: HardwareTestingActionState;
  formAction: (formData: FormData) => void;
  pending: boolean;
  removeState: HardwareTestingActionState;
  removeAction: (formData: FormData) => void;
  removing: boolean;
}) {
  const useLocalTime = useSyncExternalStore(
    subscribeToTimeZone,
    isClient,
    isServer,
  );
  const [enabled, setEnabled] = useState(settings.enabled);
  const [dateTime, setDateTime] = useState<string | null>(null);
  const [batteryPercentage, setBatteryPercentage] = useState(
    String(settings.battery_percentage),
  );

  const dateTimeValue =
    dateTime ?? toLocalDateTimeValue(settings.simulated_at, useLocalTime);
  const selectedDate = dateTimeValue ? new Date(dateTimeValue) : null;
  const simulatedAt =
    selectedDate && Number.isFinite(selectedDate.getTime())
      ? selectedDate.toISOString()
      : "";

  return (
    <section className="space-y-5">
      <Panel>
        <PanelHeading
          title="Hardware & software testing"
          description="Set a simulated mobile-app clock and battery level. At 20% or below, linked hubs switch to Grid when available or shut down when Grid is unavailable."
          action={settings.enabled ? "Test mode on" : "Test mode off"}
        />
        <form action={formAction} className="grid gap-4 md:grid-cols-2">
          <label className="text-xs font-medium text-[#c8c6bd]">
            Test date and time (your local time)
            <input
              className="mt-1.5 w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
              onChange={(event) => setDateTime(event.target.value)}
              required
              type="datetime-local"
              value={dateTimeValue}
            />
            <input name="simulatedAt" type="hidden" value={simulatedAt} />
          </label>
          <label className="text-xs font-medium text-[#c8c6bd]">
            Simulated battery level
            <span className="mt-1.5 flex items-center gap-2">
              <input
                className="w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
                name="batteryPercentage"
                max={100}
                min={0}
                onChange={(event) => setBatteryPercentage(event.target.value)}
                required
                step="0.1"
                type="number"
                value={batteryPercentage}
              />
              <span className="text-sm text-[#999]">%</span>
            </span>
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-[#292929] bg-[#151515] p-4 text-sm text-[#f0efe9] md:col-span-2">
            <input
              checked={enabled}
              className="h-4 w-4 accent-[#f97316]"
              name="enabled"
              onChange={(event) => setEnabled(event.target.checked)}
              type="checkbox"
              value="true"
            />
            Enable test mode for the mobile app and linked hubs
          </label>
          <p className="text-xs leading-5 text-[#999] md:col-span-2">
            When enabled, the mobile dashboard starts from this local date and
            time and advances like a clock. It uses the test battery percentage
            instead of live telemetry. At 20% or below, linked hubs switch to
            Grid when available or shut down to protect the battery when Grid
            is unavailable. If Grid returns, the hub switches back to Grid.
            Linked users are notified. Test values reaching 80% or 100% also
            send matching mobile notifications.
          </p>
          {state.error && (
            <p className="text-xs text-[#ff8585]" role="alert">
              {state.error}
            </p>
          )}
          {state.success && (
            <p className="text-xs text-[#72d98d]" role="status">
              {state.success}
            </p>
          )}
          <button
            className="w-fit rounded-lg bg-[#f97316] px-4 py-2.5 text-sm font-semibold text-[#090909] disabled:opacity-50"
            disabled={pending || !simulatedAt}
            type="submit"
          >
            {pending ? "Saving..." : "Save test settings"}
          </button>
        </form>
        {removeState.success && (
          <p className="mt-4 text-xs text-[#72d98d]" role="status">
            {removeState.success}
          </p>
        )}
        {settings.enabled && (
          <form
            action={removeAction}
            className="mt-4 border-t border-[#292929] pt-4"
          >
            {removeState.error && (
              <p className="mb-3 text-xs text-[#ff8585]" role="alert">
                {removeState.error}
              </p>
            )}
            <button
              className="w-fit rounded-lg border border-[#754326] px-4 py-2.5 text-sm font-semibold text-[#ffbd85] disabled:opacity-50"
              disabled={pending || removing}
              type="submit"
            >
              {removing
                ? "Removing..."
                : "Remove test mode and return to normal"}
            </button>
          </form>
        )}
        <p className="mt-4 text-[11px] text-[#777]">
          Last changed: {new Date(settings.updated_at).toLocaleString()}
        </p>
      </Panel>
    </section>
  );
}

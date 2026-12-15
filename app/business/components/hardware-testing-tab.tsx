"use client";

import {
  useActionState,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import {
  disableHardwareTestMode,
  fetchHardwareTestSettings,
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
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    saveHardwareTestSettings,
    initialState,
  );
  const [removeState, removeAction, removing] = useActionState(
    disableHardwareTestMode,
    initialState,
  );
  const [currentSettings, setCurrentSettings] = useState(settings);

  useEffect(() => {
    if (!currentSettings.enabled) return;
    let active = true;
    const refresh = async () => {
      try {
        const latestSettings = await fetchHardwareTestSettings();
        if (!active) return;
        if (
          latestSettings.enabled !== currentSettings.enabled ||
          latestSettings.updated_at !== currentSettings.updated_at
        ) {
          router.refresh();
          return;
        }
        setCurrentSettings(latestSettings);
      } catch (error) {
        if (active) {
          console.warn("[admin-test-mode] failed to refresh simulated battery", error);
        }
      }
    };

    void refresh();
    const interval = setInterval(() => void refresh(), 2_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [currentSettings.enabled, currentSettings.updated_at, router]);

  return (
    <HardwareTestingFields
      key={settings.updated_at}
      settings={settings}
      currentSettings={currentSettings}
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
  currentSettings,
  state,
  formAction,
  pending,
  removeState,
  removeAction,
  removing,
}: {
  settings: HardwareTestSettings;
  currentSettings: HardwareTestSettings;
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
          description="Set the simulated clock and starting battery level. Test charge then follows recorded footstep generation and room energy use."
          action={currentSettings.enabled ? "Test mode on" : "Test mode off"}
        />
        {currentSettings.enabled && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#292929] bg-[#151515] px-4 py-3">
            <span className="text-sm text-[#c8c6bd]">Current simulated battery</span>
            <strong className="text-lg text-[#f0efe9]">
              {currentSettings.battery_percentage.toFixed(9)}%
            </strong>
          </div>
        )}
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
            Starting/reset battery percentage
            <span className="mt-1.5 flex items-center gap-2">
              <input
                className="w-full rounded-lg border border-[#363636] bg-[#181818] px-3 py-2.5 text-sm text-[#f0efe9]"
                name="batteryPercentage"
                max={100}
                min={0}
                onChange={(event) => setBatteryPercentage(event.target.value)}
                required
                step="0.000000001"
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
            time and advances like a clock. The value above resets the
            simulated battery. It then increases from recorded dynamo/piezo
            energy and decreases from measured room energy use. The model uses
            a 768 Wh battery and 85% inverter efficiency. At 20% or below,
            linked hubs switch to Grid when available or shut down when Grid
            is unavailable. Test values reaching 80% or 100% still send
            matching mobile notifications.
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
          Test settings last saved: {new Date(settings.updated_at).toLocaleString()}
        </p>
      </Panel>
    </section>
  );
}

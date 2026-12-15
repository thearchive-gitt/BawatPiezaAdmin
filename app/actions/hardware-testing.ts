"use server";

import { revalidatePath } from "next/cache";
import { getActiveBusinessAccount } from "@/lib/business-auth";
import { backendFetch } from "@/lib/backend-api";
import type { HardwareTestSettings } from "@/app/business/components/types";

export type HardwareTestingActionState = { error?: string; success?: string };

function getText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function fetchHardwareTestSettings(): Promise<HardwareTestSettings> {
  const account = await getActiveBusinessAccount();
  if (account.role !== "admin") {
    throw new Error("Only a business admin can view hardware test settings.");
  }

  const response = await backendFetch("/api/v1/admin/hardware-test-settings");
  if (!response.ok) {
    throw new Error(
      `Hardware test settings request failed with status ${response.status}.`,
    );
  }
  const body = (await response.json()) as {
    settings?: Partial<HardwareTestSettings>;
  };
  const settings = body.settings;
  if (
    !settings ||
    typeof settings.enabled !== "boolean" ||
    typeof settings.simulated_at !== "string" ||
    !Number.isFinite(Date.parse(settings.simulated_at)) ||
    typeof settings.battery_percentage !== "number" ||
    !Number.isFinite(settings.battery_percentage) ||
    settings.battery_percentage < 0 ||
    settings.battery_percentage > 100 ||
    typeof settings.updated_at !== "string" ||
    !Number.isFinite(Date.parse(settings.updated_at))
  ) {
    throw new Error("Hardware test settings response is invalid.");
  }
  return {
    enabled: settings.enabled,
    simulated_at: settings.simulated_at,
    battery_percentage: settings.battery_percentage,
    updated_at: settings.updated_at,
  };
}

export async function saveHardwareTestSettings(
  _previousState: HardwareTestingActionState,
  formData: FormData,
): Promise<HardwareTestingActionState> {
  const account = await getActiveBusinessAccount();
  if (account.role !== "admin") {
    return { error: "Only a business admin can change hardware test settings." };
  }

  const simulatedAt = getText(formData, "simulatedAt");
  const batteryPercentageText = getText(formData, "batteryPercentage");
  const batteryPercentage = Number(batteryPercentageText);
  const enabled = getText(formData, "enabled") === "true";
  if (
    !simulatedAt.endsWith("Z") ||
    !Number.isFinite(Date.parse(simulatedAt)) ||
    !batteryPercentageText ||
    !Number.isFinite(batteryPercentage) ||
    batteryPercentage < 0 ||
    batteryPercentage > 100
  ) {
    return { error: "Choose a valid test date and time and a battery percentage from 0 to 100." };
  }

  try {
    await backendFetch("/api/v1/admin/hardware-test-settings", {
      method: "PUT",
      body: JSON.stringify({ enabled, simulatedAt, batteryPercentage }),
    });
    revalidatePath("/business");
    return {
      success: enabled
        ? "Test start values saved. Battery charge now follows recorded footstep generation and room energy use."
        : "Hardware test mode is off. The mobile app will use live device values.",
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Hardware test settings could not be saved.",
    };
  }
}

export async function disableHardwareTestMode(
  _previousState: HardwareTestingActionState,
  _formData: FormData,
): Promise<HardwareTestingActionState> {
  void _previousState;
  void _formData;
  const account = await getActiveBusinessAccount();
  if (account.role !== "admin") {
    return { error: "Only a business admin can change hardware test settings." };
  }

  try {
    await backendFetch("/api/v1/admin/hardware-test-settings", {
      method: "PUT",
      body: JSON.stringify({ enabled: false }),
    });
    revalidatePath("/business");
    return {
      success:
        "Test settings cleared. The mobile app is back to its normal time and live battery telemetry.",
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Test mode could not be removed.",
    };
  }
}

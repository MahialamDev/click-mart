"use client";

import { useEffect, useState } from "react";
import { Laptop, Globe, Cpu, Network, RefreshCw } from "lucide-react";

interface DeviceInfo {
  model: string;
  os: string;
  browser: string;
  ip: string;
}

interface UserAgentData {
  getHighEntropyValues: (hints: string[]) => Promise<{
    model?: string;
    platform?: string;
  }>;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: UserAgentData;
}

async function detectDevice(): Promise<DeviceInfo> {
    const navigatorWithUA = navigator as NavigatorWithUAData;
    const ua = navigator.userAgent;
    const uaData = navigatorWithUA.userAgentData;

    // -------------------------
    // 1. Operating System Detection
    // -------------------------
    let os = "Unknown OS";
    if (/Android/i.test(ua)) os = "Android";
    else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
    else if (/Windows/i.test(ua)) os = "Windows";
    else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
    else if (/Linux/i.test(ua)) os = "Linux";
    else if (/CrOS/i.test(ua)) os = "ChromeOS";

    // -------------------------
    // 2. Browser Detection (Order matters!)
    // -------------------------
    let browser = "Unknown Browser";
    if (/Edg/i.test(ua)) browser = "Microsoft Edge";
    else if (/OPR|Opera/i.test(ua)) browser = "Opera";
    else if (/Chrome/i.test(ua)) browser = "Google Chrome";
    else if (/Firefox/i.test(ua)) browser = "Mozilla Firefox";
    else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";

    // -------------------------
    // 3. Device Model Detection
    // -------------------------
    let model = "Desktop / Generic Device";

    if (uaData && typeof uaData.getHighEntropyValues === "function") {
      try {
        const data = await uaData.getHighEntropyValues(["model", "platform"]);
        if (data.model) {
          model = data.model;
        }
      } catch (error) {
        console.warn("Detailed device information is unavailable:", error);
      }
    }

    // Android UA Regex Fallback
    if (model === "Desktop / Generic Device" && /Android/i.test(ua)) {
      const match = ua.match(/Android[^;]*;\s*(?:[a-zA-Z-]+;\s*)?([^;)]+)/);
      if (match?.[1]) {
        model = match[1].trim();
      }
    } else if (/iPhone/i.test(ua)) {
      model = "Apple iPhone";
    } else if (/iPad/i.test(ua)) {
      model = "Apple iPad";
    }

    // -------------------------
    // 4. IP Address Detection
    // -------------------------
    let ip = "Unavailable";
    try {
      const response = await fetch("/api/device-info");
      if (!response.ok) {
        throw new Error(`Device information request failed with status ${response.status}`);
      }
      const data = await response.json();
      if (!data.success || typeof data.data?.ip !== "string") {
        throw new Error(data.message || "Device information response was invalid.");
      }
      ip = data.data.ip || "Unavailable";
    } catch (error) {
      console.error("Failed to fetch device information:", error);
      ip = "Fetch Failed";
    }

    return { model, os, browser, ip };
}

const unavailableDevice: DeviceInfo = {
  model: "Unavailable",
  os: "Unavailable",
  browser: "Unavailable",
  ip: "Unavailable",
};

export default function DeviceInfo() {
  const [device, setDevice] = useState<DeviceInfo>({
    model: "",
    os: "",
    browser: "",
    ip: "",
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const refreshDevice = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      setDevice(await detectDevice());
    } catch (error) {
      console.error("Failed to detect device information:", error);
      setDevice(unavailableDevice);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    const loadDevice = async () => {
      try {
        const info = await detectDevice();
        if (active) setDevice(info);
      } catch (error) {
        console.error("Failed to detect device information:", error);
        if (active) {
          setDevice(unavailableDevice);
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDevice();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-md w-full mx-auto p-6 bg-base-100 border border-base-300 rounded-3xl shadow-xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-base-300">
        <div>
          <h3 className="text-lg font-bold text-base-content">Device Information</h3>
          <p className="text-xs text-base-content/60">Real-time system diagnostics</p>
        </div>
        <button
          type="button"
          onClick={refreshDevice}
          disabled={loading}
          className="p-2 text-base-content/50 hover:text-base-content hover:bg-base-200 rounded-xl transition-all disabled:opacity-50"
          title="Refresh Info"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
      {loadError && (
        <p role="alert" className="text-xs text-error">
          Device information could not be loaded.
        </p>
      )}

      {/* Grid Specs */}
      <div className="grid grid-cols-1 gap-4">
        {/* Device Model */}
        <div className="flex items-center gap-3.5 p-3.5 bg-base-200 rounded-2xl border border-base-300">
          <div className="p-2.5 bg-primary/10 text-base-content rounded-xl">
            <Laptop className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-base-content/50 font-medium uppercase tracking-wider">Device Model</p>
            {loading ? (
              <div className="h-4 w-28 bg-base-300 rounded animate-pulse mt-1" />
            ) : (
              <p className="text-sm font-semibold text-base-content">{device.model}</p>
            )}
          </div>
        </div>

        {/* Operating System */}
        <div className="flex items-center gap-3.5 p-3.5 bg-base-200 rounded-2xl border border-base-300">
          <div className="p-2.5 bg-info/10 text-info rounded-xl">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-base-content/50 font-medium uppercase tracking-wider">Operating System</p>
            {loading ? (
              <div className="h-4 w-24 bg-base-300 rounded animate-pulse mt-1" />
            ) : (
              <p className="text-sm font-semibold text-base-content">{device.os}</p>
            )}
          </div>
        </div>

        {/* Browser */}
        <div className="flex items-center gap-3.5 p-3.5 bg-base-200 rounded-2xl border border-base-300">
          <div className="p-2.5 bg-success/10 text-success rounded-xl">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-base-content/50 font-medium uppercase tracking-wider">Web Browser</p>
            {loading ? (
              <div className="h-4 w-32 bg-base-300 rounded animate-pulse mt-1" />
            ) : (
              <p className="text-sm font-semibold text-base-content">{device.browser}</p>
            )}
          </div>
        </div>

        {/* IP Address */}
        <div className="flex items-center gap-3.5 p-3.5 bg-base-200 rounded-2xl border border-base-300">
          <div className="p-2.5 bg-warning/10 text-warning rounded-xl">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-base-content/50 font-medium uppercase tracking-wider">IP Address</p>
            {loading ? (
              <div className="h-4 w-28 bg-base-300 rounded animate-pulse mt-1" />
            ) : (
              <p className="text-sm font-semibold font-mono text-base-content">{device.ip}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
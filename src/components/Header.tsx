import React, { useState, useEffect } from "react";
import { StaffUser } from "../types";

interface Props {
  brand: string;
  branchCode: string;
  activeUser: StaffUser;
  mode: "POS" | "ADMIN";
  online: boolean;
  queuedCount: number;
  billsCount: number;
  onSwitchMode: (next: "POS" | "ADMIN") => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLockShift: () => void;
}

export function Header({
  brand,
  branchCode,
  activeUser,
  online,
  queuedCount,
  billsCount,
  onExport,
  onImport,
  onLockShift
}: Props) {
  const roleBadgeStyle =
    activeUser.role === "ADMIN"
      ? { background: "rgba(250, 204, 21, 0.16)", color: "#fde047", border: "1px solid rgba(250, 204, 21, 0.35)" }
      : activeUser.role === "MANAGER"
      ? { background: "rgba(56, 189, 248, 0.16)", color: "#7dd3fc", border: "1px solid rgba(56, 189, 248, 0.35)" }
      : { background: "rgba(251, 146, 60, 0.18)", color: "#fdba74", border: "1px solid rgba(251, 146, 60, 0.35)" };

  const isGitHubPages = typeof window !== "undefined" && window.location.hostname.endsWith("github.io");
  const isHealthyMode = online || isGitHubPages;

  return (
    <header className="pos-header cgr-luxury-accent">
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span className="pos-brand-mark" style={{ width: 40, height: 40, fontSize: 13 }}>
          CGR
        </span>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em", color: "#ffffff" }}>
              CGR GROUPS
            </strong>
            <span
              className="font-mono-num"
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 6,
                ...roleBadgeStyle
              }}
            >
              {activeUser.role}
            </span>
            <span
              className="font-mono-num"
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 6,
                background: "#27272a",
                color: "#e4e4e7",
                border: "1px solid #3f3f46"
              }}
            >
              {branchCode}
            </span>
          </div>
          <div style={{ fontSize: 12, color: "#a1a1aa", marginTop: 2 }}>
            {brand} • {activeUser.name}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span
          className="font-mono-num"
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            padding: "5px 10px",
            borderRadius: 999,
            background: isHealthyMode ? "rgba(34, 197, 94, 0.16)" : "rgba(234, 88, 12, 0.2)",
            color: isHealthyMode ? "#86efac" : "#fdba74",
            border: isHealthyMode ? "1px solid rgba(74, 222, 128, 0.35)" : "1px solid rgba(251, 146, 60, 0.35)",
          }}
        >
          {online ? "Server Online" : (isGitHubPages ? "GitHub JSON Mode" : "Offline Mode")} - {billsCount} Bills{queuedCount > 0 ? " - " + queuedCount + " Queued" : ""}
        </span>

        <button onClick={onExport} className="pos-btn pos-btn-outline" style={{ padding: "7px 11px", fontSize: 12 }}>
          Export JSON
        </button>
            <UpdateAllDevicesButton />

        <label className="pos-btn pos-btn-outline" style={{ padding: "7px 11px", fontSize: 12 }}>
          Import
          <input type="file" accept="application/json" onChange={onImport} style={{ display: "none" }} />
        </label>

        <button onClick={onLockShift} className="pos-btn pos-btn-accent" style={{ padding: "7px 13px", fontSize: 12 }}>
          Switch Role
        </button>
      </div>
    </header>
  );
}

function getNextScheduledSync(nowDate: Date): { label: string; slotKey: string; diffMs: number } {
  const candidates: Array<{ label: string; hour: number; minute: number; slot: string }> = [
    { label: "11:59 AM", hour: 11, minute: 59, slot: "1159" },
    { label: "10:59 PM", hour: 22, minute: 59, slot: "2259" },
  ];

  for (const c of candidates) {
    const target = new Date(nowDate);
    target.setHours(c.hour, c.minute, 0, 0);
    if (target.getTime() > nowDate.getTime()) {
      const y = target.getFullYear();
      const m = String(target.getMonth() + 1).padStart(2, "0");
      const d = String(target.getDate()).padStart(2, "0");
      return {
        label: c.label,
        slotKey: `${y}-${m}-${d}-${c.slot}`,
        diffMs: target.getTime() - nowDate.getTime(),
      };
    }
  }

  const tomorrowFirst = new Date(nowDate);
  tomorrowFirst.setDate(tomorrowFirst.getDate() + 1);
  tomorrowFirst.setHours(11, 59, 0, 0);
  const y = tomorrowFirst.getFullYear();
  const m = String(tomorrowFirst.getMonth() + 1).padStart(2, "0");
  const d = String(tomorrowFirst.getDate()).padStart(2, "0");
  return {
    label: "11:59 AM",
    slotKey: `${y}-${m}-${d}-1159`,
    diffMs: tomorrowFirst.getTime() - nowDate.getTime(),
  };
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function UpdateAllDevicesButton() {
  const [syncing, setSyncing] = useState(false);
  const [justUpdated, setJustUpdated] = useState(false);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const performSync = async (showAlert: boolean) => {
    if (syncing) return;
    const getSnap = (window as any).__CGR_GET_STORE__;
    const pushFn = (window as any).__CGR_PUSH_ALL_DEVICES__;
    const pullFn = (window as any).__CGR_PULL_ALL_DEVICES__;
    const snap = typeof getSnap === "function" ? getSnap() : null;
    if (typeof pushFn !== "function" || !snap) {
      if (showAlert) alert("Sync bridge is not ready yet. Please refresh the page.");
      return;
    }

    setSyncing(true);
    setJustUpdated(false);
    try {
      const ok = await pushFn(snap);
      if (typeof pullFn === "function") {
        await pullFn();
      }
      if (ok) {
        setJustUpdated(true);
        window.setTimeout(() => setJustUpdated(false), 2500);
        if (showAlert) {
          alert("Updated menu, bills, branches, PINs & expenses across all devices!");
        }
      } else if (showAlert) {
        alert("Could not reach Google Drive sync endpoint.");
      }
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = new Date();
      setNowTick(current);

      const h = current.getHours();
      const min = current.getMinutes();
      const is1159Am = h === 11 && min === 59;
      const is1059Pm = h === 22 && min === 59;
      if (is1159Am || is1059Pm) {
        const y = current.getFullYear();
        const m = String(current.getMonth() + 1).padStart(2, "0");
        const d = String(current.getDate()).padStart(2, "0");
        const slot = is1159Am ? "1159" : "2259";
        const runKey = `cgr_auto_sync_${y}-${m}-${d}-${slot}`;
        try {
          if (!localStorage.getItem(runKey)) {
            localStorage.setItem(runKey, "done");
            void performSync(false);
          }
        } catch {
          void performSync(false);
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const nextSchedule = getNextScheduledSync(nowTick);

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
      <button
        type="button"
        disabled={syncing}
        onClick={() => { void performSync(true); }}
        title="Sync menu, bills, branches, staff PINs & expenses across all devices (Auto at 11:59 AM & 10:59 PM)"
        style={{
          backgroundColor: justUpdated ? "#14532d" : "#18181b",
          color: justUpdated ? "#86efac" : "#f5d061",
          border: justUpdated
            ? "1px solid rgba(74, 222, 128, 0.45)"
            : "1px solid rgba(245, 208, 97, 0.35)",
          borderRadius: "8px",
          padding: "6px 12px",
          fontSize: "12px",
          fontWeight: 600,
          lineHeight: 1.2,
          display: "inline-flex",
          alignItems: "center",
          gap: "7px",
          cursor: syncing ? "wait" : "pointer",
          whiteSpace: "nowrap",
          flexShrink: 0,
          opacity: syncing ? 0.7 : 1,
        }}
      >
        <span
          style={{
            width: "7px",
            height: "7px",
            borderRadius: "9999px",
            backgroundColor: syncing ? "#fbbf24" : justUpdated ? "#4ade80" : "#f5d061",
            display: "inline-block",
            flexShrink: 0,
          }}
        />
        <span>{syncing ? "Updating..." : justUpdated ? "Synced" : "Update All Devices"}</span>
      </button>
      <span
        title="Daily automatic sync runs at 11:59 AM and 10:59 PM plus online sync"
        style={{
          backgroundColor: "#111113",
          color: "#d4d4d8",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          borderRadius: "8px",
          padding: "6px 9px",
          fontSize: "11px",
          fontWeight: 500,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {nextSchedule.label} in {formatCountdown(nextSchedule.diffMs)}
      </span>
    </div>
  );
}
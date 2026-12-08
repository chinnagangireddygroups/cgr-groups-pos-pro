import React from "react";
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

  return (
    <header className="pos-header">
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
          className="font-mono-num" style={typeof window !== "undefined" && window.location.hostname.endsWith("github.io") ? { backgroundColor: "rgba(16, 185, 129, 0.16)", borderColor: "rgba(16, 185, 129, 0.45)", color: "#4ade80" } : undefined}
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            padding: "5px 10px",
            borderRadius: 999,
            background: online ? "rgba(34, 197, 94, 0.16)" : "rgba(234, 88, 12, 0.2)",
            color: online ? "#86efac" : "#fdba74",
            border: `1px solid ${online ? "rgba(74, 222, 128, 0.35)" : "rgba(251, 146, 60, 0.35)"}`
          }}
        >
          {online ? "Server Online" : (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io') ? 'GitHub JSON Mode' : (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io') ? 'GitHub JSON Mode' : 'Offline Mode'))} • {billsCount} Bills{queuedCount > 0 ? ` • ${queuedCount} Queued` : ""}
        </span>

        <button onClick={onExport} className="pos-btn pos-btn-outline" style={{ padding: "7px 11px", fontSize: 12 }}>
          Export JSON
        </button>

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
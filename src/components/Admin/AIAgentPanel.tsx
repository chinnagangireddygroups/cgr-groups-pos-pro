import React, { useState } from "react";
import { StoreSnapshot } from "../../types";

interface Props {
  store: StoreSnapshot;
  online: boolean;
  queuedCount: number;
}

interface DiagnosticFinding {
  severity: "OK" | "WARN" | "ERR";
  area: string;
  detail: string;
}

function buildDiagnostics(s: StoreSnapshot, isOnline: boolean, queueLen: number): DiagnosticFinding[] {
  const list: DiagnosticFinding[] = [];

  list.push({
    severity: isOnline ? "OK" : "WARN",
    area: "Local Backend (/api/health)",
    detail: isOnline ? "Server responding on port 4000." : "Backend offline; orders buffered locally."
  });

  list.push({
    severity: queueLen === 0 ? "OK" : "WARN",
    area: "Offline Sync Queue",
    detail: queueLen === 0 ? "No pending bills in queue." : `${queueLen} bill(s) waiting to sync.`
  });

  const unassignedBranches = s.branches.filter(
    (b) => !b.assignedManagerId && !s.staff.some((st) => st.role === "MANAGER" && st.branchCode === b.code)
  );
  list.push({
    severity: unassignedBranches.length === 0 ? "OK" : "WARN",
    area: "Branch Manager Assignments",
    detail:
      unassignedBranches.length === 0
        ? "All branches have a manager assigned."
        : `Unassigned branch(es): ${unassignedBranches.map((b) => b.code).join(", ")}`
  });

  const mismatched = s.orders
    .map((o) => {
      const disc = Number(o.discount || 0);
      const deliv = Number(o.deliveryCharge || 0);
      const baseWithTax = Number((o.subtotal - disc + deliv + o.cgst + o.sgst).toFixed(2));
      const hasRecordedRoundOff = typeof o.roundOff === "number" && Number.isFinite(o.roundOff);
      const expected = hasRecordedRoundOff
        ? Number((baseWithTax + Number(o.roundOff)).toFixed(2))
        : baseWithTax;
      const diff = Number((o.grandTotal - expected).toFixed(2));

      if (!hasRecordedRoundOff && Math.abs(Math.round(baseWithTax) - o.grandTotal) <= 0.05) {
        return { order: o, expected: Math.round(baseWithTax), diff: 0 };
      }

      return { order: o, expected, diff };
    })
    .filter((entry) => Math.abs(entry.diff) > 0.05);

  list.push({
    severity: mismatched.length === 0 ? "OK" : "WARN",
    area: "Sales & Tax Integrity",
    detail:
      mismatched.length === 0
        ? `Checked ${s.orders.length} order(s) with clean totals.`
        : `${mismatched.length} bill(s) have total variance: ${mismatched
            .map(
              (m) =>
                `${m.order.invoiceNumber} (got ₹${m.order.grandTotal.toFixed(2)}, expected ₹${m.expected.toFixed(2)}, diff ${
                  m.diff >= 0 ? "+" : "-"
                }₹${Math.abs(m.diff).toFixed(2)})`
            )
            .join("; ")}`
  });

  const tallyIssues: string[] = [];
  const talliedDates: string[] = [];

  const orderBranchDates = new Set<string>();
  s.orders.forEach((o) => {
    const d = (o.createdAt || "").slice(0, 10);
    if (o.branchCode && d) {
      orderBranchDates.add(`${o.branchCode} | ${d}`);
    }
  });

  (s.tallyReports || []).forEach((t) => {
    const tDate = t.dateKey || "";
    const label = `${t.branchCode} (${tDate})`;
    if (!t.status) {
      tallyIssues.push(`${label} — pending manager tally`);
    } else {
      talliedDates.push(`${label} [${t.status}]`);
    }
  });

  orderBranchDates.forEach((key) => {
    const [bCode, dStr] = key.split(" | ");
    const hasReport = (s.tallyReports || []).some((t) => t.branchCode === bCode && t.dateKey === dStr);
    if (!hasReport) {
      tallyIssues.push(`${bCode} (${dStr}) — tally not submitted yet`);
    }
  });

  const uniqueTallied = Array.from(new Set(talliedDates));

  list.push({
    severity: tallyIssues.length === 0 ? "OK" : "WARN",
    area: "Day Tally & Manager Sign-Off",
    detail:
      tallyIssues.length === 0
        ? uniqueTallied.length > 0
          ? `Everything is tallied for date(s): ${uniqueTallied.join(", ")}.`
          : "No order dates pending tally."
        : tallyIssues.join("; ")
  });

  return list;
}

export function AIAgentPanel({ store, online, queuedCount }: Props) {
  const [lastChecked, setLastChecked] = useState<string>(() => new Date().toLocaleTimeString());
  const [findings, setFindings] = useState<DiagnosticFinding[]>(() =>
    buildDiagnostics(store, online, queuedCount)
  );
  const [scanStatus, setScanStatus] = useState<string>("");
  const [diagError, setDiagError] = useState<string>("");

  function handleRunDiagnostics() {
    setDiagError("");
    try {
      const next = buildDiagnostics(store, online, queuedCount);
      setFindings(next);
      const nowStr = new Date().toLocaleTimeString();
      setLastChecked(nowStr);
      const issues = next.filter((f) => f.severity !== "OK").length;
      setScanStatus(
        issues === 0
          ? `Scan completed at ${nowStr} — everything is tallied and all checks OK.`
          : `Scan completed at ${nowStr} — ${issues} check(s) reported WARN.`
      );
    } catch (err) {
      setDiagError(err instanceof Error ? err.message : "Failed to run diagnostics.");
    }
  }

  return (
    <div className="pos-card" style={{ padding: 18 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontWeight: 800 }}>POS & Branch Diagnostics</h3>
          <div className="font-mono-num" style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
            Last scan: {lastChecked}
          </div>
        </div>
        <button type="button" onClick={handleRunDiagnostics} className="pos-btn pos-btn-dark">
          Run Diagnostics
        </button>
      </div>

      {diagError && (
        <div
          style={{
            marginBottom: 12,
            padding: "10px 12px",
            borderRadius: 10,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: 12.5,
            fontWeight: 700
          }}
        >
          {diagError}
        </div>
      )}

      {scanStatus && !diagError && (
        <div
          style={{
            marginBottom: 12,
            padding: "8px 12px",
            borderRadius: 10,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            fontSize: 12,
            fontWeight: 600,
            color: "#334155"
          }}
        >
          {scanStatus}
        </div>
      )}

      <div style={{ display: "grid", gap: 10 }}>
        {findings.map((f) => {
          const isWarn = f.severity !== "OK";
          return (
            <div
              key={f.area}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
                borderRadius: 12,
                background: isWarn ? "#fff7ed" : "#f0fdf4",
                border: isWarn ? "1px solid #fed7aa" : "1px solid #bbf7d0"
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{f.area}</div>
                <div style={{ fontSize: 12.5, color: "#475569", marginTop: 2 }}>{f.detail}</div>
              </div>
              <span
                className="font-mono-num"
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: 999,
                  background: isWarn ? "#ffedd5" : "#dcfce7",
                  color: isWarn ? "#c2410c" : "#15803d"
                }}
              >
                {f.severity}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
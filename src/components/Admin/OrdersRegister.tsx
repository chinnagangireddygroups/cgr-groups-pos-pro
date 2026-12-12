import React, { useEffect, useMemo, useState } from "react";
import { BranchInfo, OrderRecord } from "../../types";

interface Props {
  orders: OrderRecord[];
  branches?: BranchInfo[];
  onReprint: (order: OrderRecord) => void;
  onDeleteOrder?: (order: OrderRecord) => void;
}

type PeriodMode = "DAY" | "MONTH" | "YEAR" | "ALL";

function resolveBranch(order: any): string {
  const direct = String(order?.branchCode || order?.branch_code || "").trim();
  if (direct) return direct;
  return "CGR-TPT";
}

function resolveEmployee(order: any): string {
  const direct = String(order?.cashierName || order?.cashier_name || "").trim();
  if (direct) return direct;
  const inv = String(order?.invoiceNumber || order?.invoice_number || "").trim();
  const match = inv.match(/-\d{8}-([A-Z0-9_]+)-#\d+/i);
  if (match && match[1]) {
    const tag = match[1].toUpperCase();
    if (tag === "C1") return "Counter Cashier 1";
    if (tag === "C2") return "Counter Cashier 2";
    return tag.replace(/_/g, " ");
  }
  return "Unassigned";
}

function resolveInvoice(order: any, idx: number): string {
  const inv = String(order?.invoiceNumber || order?.invoice_number || order?.order_id || "").trim();
  if (inv && inv.toLowerCase() !== "undefined" && inv.toLowerCase() !== "null") return inv;
  return `BILL-${idx + 1}`;
}

export function OrdersRegister({ orders, branches = [], onReprint, onDeleteOrder }: Props) {
  const [showAllRows, setShowAllRows] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => {
      if (typeof window !== "undefined") {
        setIsMobile(window.innerWidth < 768);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const now = new Date();
  const defaultDay = now.toISOString().slice(0, 10);
  const defaultMonth = now.toISOString().slice(0, 7);
  const defaultYear = now.toISOString().slice(0, 4);

  const [period, setPeriod] = useState<PeriodMode>("ALL");
  const [dayValue, setDayValue] = useState(defaultDay);
  const [monthValue, setMonthValue] = useState(defaultMonth);
  const [yearValue, setYearValue] = useState(defaultYear);
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [employeeFilter, setEmployeeFilter] = useState("ALL");
  const [q, setQ] = useState("");

  const branchOptions = useMemo(() => {
    const codes = new Set<string>(branches.map((b) => b.code).filter(Boolean));
    orders.forEach((o: any) => {
      const explicit = String(o?.branchCode || o?.branch_code || "").trim();
      if (explicit) codes.add(explicit);
    });
    return ["ALL", ...Array.from(codes)];
  }, [branches, orders]);

  const employeeOptions = useMemo(() => {
    const names = new Set<string>();
    orders.forEach((o) => {
      const emp = resolveEmployee(o);
      if (emp) names.add(emp);
    });
    return ["ALL", ...Array.from(names)];
  }, [orders]);

  const filtered = useMemo(() => {
    return orders
      .map((o, idx) => ({
        order: o,
        idx,
        branch: resolveBranch(o),
        employee: resolveEmployee(o),
        invoice: resolveInvoice(o, idx)
      }))
      .reverse()
      .filter(({ order: o, branch, employee, invoice }) => {
        if (branchFilter !== "ALL" && branch !== branchFilter) return false;
        if (employeeFilter !== "ALL" && employee !== employeeFilter) return false;
        const iso = o.createdAt || "";
        if (period === "DAY" && !iso.startsWith(dayValue)) return false;
        if (period === "MONTH" && !iso.startsWith(monthValue)) return false;
        if (period === "YEAR" && !iso.startsWith(yearValue)) return false;

        if (!q.trim()) return true;
        const s = q.trim().toLowerCase();
        return (
          invoice.toLowerCase().includes(s) ||
          branch.toLowerCase().includes(s) ||
          employee.toLowerCase().includes(s) ||
          (o.cashierName || "").toLowerCase().includes(s)
        );
      });
  }, [orders, branchFilter, employeeFilter, period, dayValue, monthValue, yearValue, q]);

  const totalAmount = useMemo(
    () => filtered.reduce((sum, entry) => sum + (Number(entry.order.grandTotal) || 0), 0),
    [filtered]
  );

  return (
    <div className="pos-card" style={{ padding: 14, maxWidth: "100%", overflowX: "clip", touchAction: "pan-y" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", marginBottom: 12, maxWidth: "100%" }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 800 }}>
            Branch Orders ({filtered.length}) •{" "}
            <span className="font-mono-num" style={{ color: "#c2410c" }}>₹{totalAmount.toFixed(2)}</span>
          </h3>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
            View day-wise, monthly, or yearly orders per branch
          </div>
        </div>

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search invoice, branch, cashier..."
          className="pos-input"
          style={{ minWidth: 220 }}
        />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid #f1f5f9" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {(["DAY", "MONTH", "YEAR", "ALL"] as PeriodMode[]).map((p) => {
            const active = period === p;
            return (
              <button
                type="button"
                key={p}
                onClick={() => setPeriod(p)}
                className="pos-btn"
                style={{
                  padding: "6px 12px",
                  fontSize: 12,
                  background: active ? "#0f172a" : "#f8fafc",
                  color: active ? "#ffffff" : "#334155",
                  borderColor: active ? "#0f172a" : "#cbd5e1"
                }}
              >
                {p === "DAY" ? "Day-Wise" : p === "MONTH" ? "Monthly" : p === "YEAR" ? "Yearly" : "All"}
              </button>
            );
          })}

          {period === "DAY" && (
            <input type="date" value={dayValue} onChange={(e) => setDayValue(e.target.value)} className="pos-input font-mono-num" style={{ padding: "6px 10px", fontSize: 12.5 }} />
          )}
          {period === "MONTH" && (
            <input type="month" value={monthValue} onChange={(e) => setMonthValue(e.target.value)} className="pos-input font-mono-num" style={{ padding: "6px 10px", fontSize: 12.5 }} />
          )}
          {period === "YEAR" && (
            <input
              type="number"
              min="2020"
              max="2099"
              value={yearValue}
              onChange={(e) => setYearValue(e.target.value)}
              className="pos-input font-mono-num"
              style={{ width: 96, padding: "6px 10px", fontSize: 12.5 }}
            />
          )}
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#475569" }}>Branch:</span>
          {branchOptions.map((b) => {
            const active = branchFilter === b;
            return (
              <button
                type="button"
                key={b}
                onClick={() => setBranchFilter(b)}
                className="pos-btn font-mono-num"
                style={{
                  padding: "5px 11px",
                  fontSize: 11.5,
                  background: active ? "#ea580c" : "#fff7ed",
                  color: active ? "#ffffff" : "#9a3412",
                  borderColor: active ? "#ea580c" : "#fed7aa"
                }}
              >
                {b === "ALL" ? "All Branches" : b}
              </button>
            );
          })}

          <span style={{ fontSize: 12, fontWeight: 600, color: "#475569", marginLeft: 6 }}>Employee:</span>
          {employeeOptions.map((emp) => {
            const active = employeeFilter === emp;
            return (
              <button
                type="button"
                key={emp}
                onClick={() => setEmployeeFilter(emp)}
                className="pos-btn"
                style={{
                  padding: "5px 11px",
                  fontSize: 11.5,
                  background: active ? "#0f172a" : "#f1f5f9",
                  color: active ? "#ffffff" : "#1e293b",
                  borderColor: active ? "#0f172a" : "#cbd5e1"
                }}
              >
                {emp === "ALL" ? "All Employees" : emp}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cgr-orders-scroll" style={{ width: "100%", maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #e2e8f0", textAlign: "left", color: "#64748b" }}>
              <th style={{ padding: "8px 6px" }}>Invoice</th>
              <th style={{ padding: "8px 6px" }}>Branch</th>
              <th style={{ padding: "8px 6px" }}>Employee</th><th style={{ padding: "8px 6px" }}>Date</th>
              <th style={{ padding: "8px 6px" }}>Type</th>
              <th style={{ padding: "8px 6px" }}>Payment</th>
              <th style={{ padding: "8px 6px" }}>Total</th>
              <th style={{ padding: "8px 6px" }}>Receipt</th>
            </tr>
          </thead>
          <tbody>
            {(showAllRows ? filtered : filtered.slice(0, 40)).map(({ order: o, branch, employee, invoice }) => (
              <tr key={o.syncUuid || invoice} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td className="font-mono-num" style={{ padding: "8px 6px", fontWeight: 600 }}>{invoice}</td>
                <td className="font-mono-num" style={{ padding: "8px 6px" }}>{branch}</td><td style={{ padding: "8px 6px", fontWeight: 600, color: "#1e293b" }}>{employee}</td>
                <td className="font-mono-num" style={{ padding: "8px 6px", color: "#475569" }}>{(o.createdAt || "").slice(0, 10)}</td>
                <td style={{ padding: "8px 6px" }}>{o.orderType || "DINE_IN"}</td>
                <td style={{ padding: "8px 6px" }}>
  <div>{o.paymentMode || "CASH"}</div>
  {(o.paymentMode === "PR" || (o as any).approvedBy) && (
    <div style={{ fontSize: 11, color: "#047857", fontWeight: 600 }}>
      Approved: {(o as any).approvedBy || "Manager/Admin"}
      {(o as any).approvedRole ? ` (${(o as any).approvedRole})` : ""}
    </div>
  )}
</td>
                <td className="font-mono-num" style={{ padding: "8px 6px", fontWeight: 700 }}>₹{(Number(o.grandTotal) || 0).toFixed(2)}</td>
                <td style={{ padding: "8px 6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button type="button" onClick={() => onReprint(o)} className="pos-btn pos-btn-outline" style={{ padding: "4px 9px" }}>
                      Print
                    </button>
                    {onDeleteOrder && (
                      <button
                        type="button"
                        onClick={() => onDeleteOrder(o)}
                        className="pos-btn pos-btn-outline"
                        style={{ padding: "4px 9px", fontSize: 12, color: "#b91c1c", borderColor: "#fecaca" }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!showAllRows && filtered.length > 40 && (
        <div style={{ marginTop: 10, textAlign: "center" }}>
          <button type="button" onClick={() => setShowAllRows(true)} className="pos-btn pos-btn-outline">
            Show All {filtered.length} Orders
          </button>
        </div>
      )}
      {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>
                  No orders match this branch / period filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import React, { useMemo, useState } from "react";
import { BranchInfo, DayTallyReport, ExpenseRecord, OrderRecord } from "../../types";

interface Props {
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  tallyReports: DayTallyReport[];
  branches?: BranchInfo[];
}

type PeriodMode = "DAY" | "MONTH" | "YEAR" | "ALL";

export function ReportsView({ orders, expenses, tallyReports, branches = [] }: Props) {
  const now = new Date();
  const [period, setPeriod] = useState<PeriodMode>("ALL");
  const [dayValue, setDayValue] = useState(now.toISOString().slice(0, 10));
  const [monthValue, setMonthValue] = useState(now.toISOString().slice(0, 7));
  const [yearValue, setYearValue] = useState(now.toISOString().slice(0, 4));
  const [branchFilter, setBranchFilter] = useState("ALL");

  const branchCodes = useMemo(() => {
    const s = new Set<string>(branches.map((b) => b.code));
    orders.forEach((o) => s.add(o.branchCode));
    expenses.forEach((e) => s.add(e.branchCode));
    return ["ALL", ...Array.from(s)];
  }, [branches, orders, expenses]);

  const { scopedOrders, scopedExpenses, scopedTallies } = useMemo(() => {
    const matchDate = (iso: string) => {
      if (period === "DAY") return (iso || "").startsWith(dayValue);
      if (period === "MONTH") return (iso || "").startsWith(monthValue);
      if (period === "YEAR") return (iso || "").startsWith(yearValue);
      return true;
    };

    return {
      scopedOrders: orders.filter(
        (o) => (branchFilter === "ALL" || o.branchCode === branchFilter) && matchDate(o.createdAt)
      ),
      scopedExpenses: expenses.filter(
        (e) => (branchFilter === "ALL" || e.branchCode === branchFilter) && matchDate(e.createdAt)
      ),
      scopedTallies: tallyReports.filter(
        (t) =>
          (branchFilter === "ALL" || t.branchCode === branchFilter) &&
          (period === "DAY"
            ? t.dateKey === dayValue
            : period === "MONTH"
            ? t.dateKey.startsWith(monthValue)
            : period === "YEAR"
            ? t.dateKey.startsWith(yearValue)
            : true)
      )
    };
  }, [orders, expenses, tallyReports, branchFilter, period, dayValue, monthValue, yearValue]);

  const summary = useMemo(() => {
    const grossSales = scopedOrders.reduce((acc, o) => acc + o.grandTotal, 0);
    const expensesTotal = scopedExpenses.reduce((acc, e) => acc + e.amount, 0);
    const netProfit = grossSales - expensesTotal;
    const taxTotal = scopedOrders.reduce((acc, o) => acc + o.cgst + o.sgst, 0);
    const byMode = scopedOrders.reduce<Record<string, number>>((acc, o) => {
      acc[o.paymentMode] = (acc[o.paymentMode] || 0) + o.grandTotal;
      return acc;
    }, {});
    return { grossSales, expensesTotal, netProfit, taxTotal, count: scopedOrders.length, byMode };
  }, [scopedOrders, scopedExpenses]);

  function downloadSalesProfitCsv() {
    const header = ["Invoice", "Branch", "Cashier", "OrderType", "PaymentMode", "Subtotal", "CGST", "SGST", "GrandTotal", "CreatedAt"];
    const rows = scopedOrders.map((o) => [
      o.invoiceNumber,
      o.branchCode,
      `"${(o.cashierName || "").replace(/"/g, '""')}"`,
      o.orderType,
      o.paymentMode,
      o.subtotal.toFixed(2),
      o.cgst.toFixed(2),
      o.sgst.toFixed(2),
      o.grandTotal.toFixed(2),
      o.createdAt
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cgr-sales-profit-report-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
            <div className="pos-card" style={{ padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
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
                {p === "DAY" ? "Day-Wise" : p === "MONTH" ? "Monthly" : p === "YEAR" ? "Yearly" : "All Time"}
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
          {branchCodes.map((b) => {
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
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        <div className="pos-card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total Sales ({summary.count} orders)</div>
          <div className="font-mono-num" style={{ fontSize: 23, fontWeight: 800, marginTop: 4 }}>₹{summary.grossSales.toFixed(2)}</div>
        </div>
        <div className="pos-card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total Expenses</div>
          <div className="font-mono-num" style={{ fontSize: 23, fontWeight: 800, marginTop: 4, color: "#b91c1c" }}>
            -₹{summary.expensesTotal.toFixed(2)}
          </div>
        </div>
        <div className="pos-card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Net Profit (Sales - Exp)</div>
          <div className="font-mono-num" style={{ fontSize: 23, fontWeight: 800, marginTop: 4, color: summary.netProfit >= 0 ? "#15803d" : "#b91c1c" }}>
            ₹{summary.netProfit.toFixed(2)}
          </div>
        </div>
        <div className="pos-card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>GST Collected</div>
          <div className="font-mono-num" style={{ fontSize: 23, fontWeight: 800, marginTop: 4 }}>₹{summary.taxTotal.toFixed(2)}</div>
        </div>
      </div>

      <div className="pos-card" style={{ padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
          <h3 style={{ margin: 0, fontWeight: 800 }}>Sales by Payment Mode</h3>
          <button onClick={downloadSalesProfitCsv} disabled={scopedOrders.length === 0} className="pos-btn pos-btn-dark" style={{ opacity: scopedOrders.length ? 1 : 0.45 }}>
            Export Sales CSV
          </button>
        </div>
        {Object.keys(summary.byMode).length === 0 ? (
          <div style={{ color: "#64748b", fontSize: 13 }}>No sales data for this selection.</div>
        ) : (
          Object.entries(summary.byMode).map(([mode, amt]) => (
            <div key={mode} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
              <strong>{mode}</strong>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>₹{amt.toFixed(2)}</span>
            </div>
          ))
        )}
      </div>

      <div className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Manager-Approved Day-Wise Payment Tallies ({scopedTallies.length})</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {[...scopedTallies].reverse().map((t) => (
            <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 12, borderRadius: 10, border: "1px solid #bbf7d0", background: "#f0fdf4", flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong>{t.branchCode}</strong> • <span className="font-mono-num">{t.dateKey}</span> • <span>{t.managerName}</span>
                <div className="font-mono-num" style={{ fontSize: 12, color: "#334155", marginTop: 3 }}>
                  Cash ₹{t.cashSales.toFixed(2)} | UPI ₹{t.upiSales.toFixed(2)} | Card ₹{t.cardSales.toFixed(2)} | Exp -₹{t.expensesTotal.toFixed(2)} | Net Cash ₹{t.netCashExpected.toFixed(2)}
                  {(t.missingAmount || 0) > 0 && ` | Missing ₹${(t.missingAmount || 0).toFixed(2)} (${t.missingReason || "No reason"})`}
                </div>
              </div>
              <span className="font-mono-num" style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 999, background: "#dcfce7", color: "#15803d" }}>
                MANAGER APPROVED
              </span>
            </div>
          ))}
          {scopedTallies.length === 0 && (
            <div style={{ color: "#64748b", fontSize: 13 }}>No manager-approved day-wise tally reports for this selection.</div>
          )}
        </div>
      </div>
    </div>
  );
}
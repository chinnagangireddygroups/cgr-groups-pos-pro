import React, { useMemo, useState } from "react";
import { BranchInfo, DayTallyReport, ExpenseRecord, OrderRecord } from "../../types";

interface Props {
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  tallyReports: DayTallyReport[];
  branches?: BranchInfo[];
}

type PeriodMode = "DAY" | "MONTH" | "YEAR" | "ALL";

function resolveBranch(order: any): string {
  const direct = String(order?.branchCode || order?.branch_code || "").trim();
  if (direct) return direct;
  const inv = String(order?.invoiceNumber || order?.invoice_number || "").trim().toUpperCase();
  const match = inv.match(/^(CGR-[A-Z0-9]+)/);
  if (match) return match[1];
  return "CGR-TPT";
}

function safeNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function getOrderLines(order: any): Array<{ name: string; qty: number; price: number }> {
  const rawList = Array.isArray(order?.lines) && order.lines.length
    ? order.lines
    : Array.isArray(order?.items) && order.items.length
    ? order.items
    : Array.isArray(order?.orderLines) && order.orderLines.length
    ? order.orderLines
    : Array.isArray(order?.cart)
    ? order.cart
    : [];

  return rawList.map((entry: any) => {
    const src = entry?.item || entry || {};
    const name = String(src.name || entry.name || entry.title || "Dish");
    const qty = Math.max(1, safeNum(entry?.quantity ?? entry?.qty ?? 1));
    const price = safeNum(src.price ?? entry?.price ?? entry?.rate ?? 0);
    return { name, qty, price };
  });
}

export function ReportsView({ orders, expenses, tallyReports, branches = [] }: Props) {
  const now = new Date();
  const [period, setPeriod] = useState<PeriodMode>("ALL");
  const [dayValue, setDayValue] = useState(now.toISOString().slice(0, 10));
  const [monthValue, setMonthValue] = useState(now.toISOString().slice(0, 7));
  const [yearValue, setYearValue] = useState(now.toISOString().slice(0, 4));
  const [branchFilter, setBranchFilter] = useState("ALL");

  const branchCodes = useMemo(() => {
    const s = new Set<string>(branches.map((b) => b.code));
    orders.forEach((o) => { const bCode = resolveBranch(o);
      if (bCode) s.add(bCode);
    });
    expenses.forEach((e) => {
      if (e.branchCode) s.add(e.branchCode);
    });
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
        (o) => (branchFilter === "ALL" || resolveBranch(o) === branchFilter) && matchDate(o.createdAt)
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
            ? (t.dateKey || "").startsWith(monthValue)
            : period === "YEAR"
            ? (t.dateKey || "").startsWith(yearValue)
            : true)
      )
    };
  }, [orders, expenses, tallyReports, branchFilter, period, dayValue, monthValue, yearValue]);

  const summary = useMemo(() => {
    const grossSales = scopedOrders.reduce((acc, o) => acc + safeNum(o.grandTotal), 0);
    const expensesTotal = scopedExpenses.reduce((acc, e) => acc + safeNum(e.amount), 0);
    const netProfit = grossSales - expensesTotal;
    const taxTotal = scopedOrders.reduce((acc, o) => acc + safeNum(o.cgst) + safeNum(o.sgst), 0);
    const byMode = scopedOrders.reduce<Record<string, number>>((acc, o) => {
      const modeKey = o.paymentMode || "OTHER";
      acc[modeKey] = safeNum(acc[modeKey]) + safeNum(o.grandTotal);
      return acc;
    }, {});

    const byType = scopedOrders.reduce<Record<string, number>>((acc, o) => {
      const tKey = o.orderType || "DINE_IN";
      acc[tKey] = safeNum(acc[tKey]) + safeNum(o.grandTotal);
      return acc;
    }, {});

    const dishMap = new Map<string, { name: string; qty: number; sales: number }>();
    for (const o of scopedOrders) {
      const parsedLines = getOrderLines(o);
      for (const line of parsedLines) {
        const key = line.name.toLowerCase();
        const prev = dishMap.get(key) || { name: line.name, qty: 0, sales: 0 };
        dishMap.set(key, {
          name: prev.name,
          qty: prev.qty + line.qty,
          sales: prev.sales + line.qty * line.price
        });
      }
    }
    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 4);

    return {
      grossSales,
      expensesTotal,
      netProfit,
      taxTotal,
      count: scopedOrders.length,
      byMode,
      byType,
      topDishes
    };
  }, [scopedOrders, scopedExpenses]);

  function downloadSalesProfitCsv() {
    const header = ["Invoice", "Branch", "Cashier", "OrderType", "PaymentMode", "Subtotal", "CGST", "SGST", "GrandTotal", "CreatedAt"];
    const rows = scopedOrders.map((o) => [
      o.invoiceNumber,
      o.branchCode,
      `"${(o.cashierName || "").replace(/"/g, '""')}"`,
      o.orderType,
      o.paymentMode,
      safeNum(o.subtotal).toFixed(2),
      safeNum(o.cgst).toFixed(2),
      safeNum(o.sgst).toFixed(2),
      safeNum(o.grandTotal).toFixed(2),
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

  const dineInAmt = safeNum(summary.byType["DINE_IN"]);
  const takeawayAmt = safeNum(summary.byType["TAKEAWAY"]);
  const deliveryAmt = safeNum(summary.byType["DELIVERY"]);
  const typeSum = Math.max(1, dineInAmt + takeawayAmt + deliveryAmt);
  const circumference = 2 * Math.PI * 34;
  const dineArc = (dineInAmt / typeSum) * circumference;
  const takeArc = (takeawayAmt / typeSum) * circumference;
  const delivArc = (deliveryAmt / typeSum) * circumference;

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

      {/* 2 Visual Snapshot Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
        <div className="pos-card" style={{ padding: 18, background: "linear-gradient(180deg, #ffffff 0%, #faf7f2 100%)", borderColor: "#e5d7be" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Order Channel Mix</h3>
            <span className="font-mono-num" style={{ fontSize: 11, fontWeight: 700, color: "#78350f", background: "#fef3c7", border: "1px solid #fde68a", padding: "2px 8px", borderRadius: 999 }}>
              CGR EDITION
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true" style={{ flexShrink: 0 }}>
              <circle cx="46" cy="46" r="34" fill="none" stroke="#f1ece1" strokeWidth="10" />
              <circle
                cx="46"
                cy="46"
                r="34"
                fill="none"
                stroke="#18181b"
                strokeWidth="10"
                strokeDasharray={`${dineArc} ${circumference}`}
                transform="rotate(-90 46 46)"
              />
              <circle
                cx="46"
                cy="46"
                r="34"
                fill="none"
                stroke="#ea580c"
                strokeWidth="10"
                strokeDasharray={`${takeArc} ${circumference}`}
                strokeDashoffset={`${-dineArc}`}
                transform="rotate(-90 46 46)"
              />
              <circle
                cx="46"
                cy="46"
                r="34"
                fill="none"
                stroke="#d9a760"
                strokeWidth="10"
                strokeDasharray={`${delivArc} ${circumference}`}
                strokeDashoffset={`${-(dineArc + takeArc)}`}
                transform="rotate(-90 46 46)"
              />
              <text x="46" y="44" textAnchor="middle" fill="#18181b" fontSize="10" fontWeight="800">
                ORDERS
              </text>
              <text x="46" y="57" textAnchor="middle" fill="#71717a" fontSize="11" fontWeight="700">
                {summary.count}
              </text>
            </svg>
            <div style={{ display: "grid", gap: 6, fontSize: 12.5, flex: 1, minWidth: 150 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#18181b", display: "inline-block" }} />
                  Dine-In
                </span>
                <span className="font-mono-num" style={{ fontWeight: 700 }}>₹{dineInAmt.toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#ea580c", display: "inline-block" }} />
                  Takeaway
                </span>
                <span className="font-mono-num" style={{ fontWeight: 700 }}>₹{takeawayAmt.toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#d9a760", display: "inline-block" }} />
                  Delivery
                </span>
                <span className="font-mono-num" style={{ fontWeight: 700 }}>₹{deliveryAmt.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pos-card" style={{ padding: 18, background: "linear-gradient(180deg, #ffffff 0%, #faf7f2 100%)", borderColor: "#e5d7be" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Top Moving Dishes</h3>
            <svg width="88" height="24" viewBox="0 0 88 24" fill="none" aria-hidden="true">
              <polyline
                points="2,19 22,14 42,16 62,7 86,4"
                stroke="#c2410c"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="86" cy="4" r="3" fill="#c2410c" />
            </svg>
          </div>
          {summary.topDishes.length === 0 ? (
            <div style={{ color: "#64748b", fontSize: 12.5, padding: "14px 0" }}>
              {summary.count > 0
                ? `${summary.count} settled bills recorded (item line details not attached to older records).`
                : "No dish orders in this filter yet."}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              {summary.topDishes.map((d, idx) => (
                <div
                  key={`${d.name}-${idx}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 12.5,
                    padding: "5px 8px",
                    borderRadius: 8,
                    background: "#ffffff",
                    border: "1px solid #ece6dc"
                  }}
                >
                  <span style={{ fontWeight: 600, color: "#18181b" }}>
                    #{idx + 1} {d.name}
                  </span>
                  <span className="font-mono-num" style={{ fontWeight: 700, color: "#c2410c" }}>
                    {d.qty} sold{d.sales > 0 ? ` • ₹${d.sales.toFixed(0)}` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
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
              <span className="font-mono-num" style={{ fontWeight: 700 }}>₹{safeNum(amt).toFixed(2)}</span>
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
                  Cash ₹{safeNum(t.cashSales).toFixed(2)} | UPI ₹{safeNum(t.upiSales).toFixed(2)} | Card ₹{safeNum(t.cardSales).toFixed(2)} | Exp -₹{safeNum(t.expensesTotal).toFixed(2)} | Net Cash ₹{safeNum(t.netCashExpected).toFixed(2)}
                  {safeNum(t.missingAmount) > 0 && ` | Missing ₹${safeNum(t.missingAmount).toFixed(2)} (${t.missingReason || "No reason"})`}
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
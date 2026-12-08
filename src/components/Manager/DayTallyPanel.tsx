import React, { useMemo, useState } from "react";
import { DayTallyReport, ExpenseRecord, OrderRecord } from "../../types";

interface Props {
  branchCode: string;
  managerName: string;
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  tallyReports: DayTallyReport[];
  onApproveAndSendToAdmin: (report: DayTallyReport) => void;
}

export function DayTallyPanel({
  branchCode,
  managerName,
  orders,
  expenses,
  tallyReports,
  onApproveAndSendToAdmin
}: Props) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const tally = useMemo(() => {
    const dayOrders = orders.filter(
      (o) => o.branchCode === branchCode && (o.createdAt || "").slice(0, 10) === selectedDate
    );
    const dayExpenses = expenses.filter(
      (e) => e.branchCode === branchCode && (e.createdAt || "").slice(0, 10) === selectedDate
    );

    let cashSales = 0;
    let upiSales = 0;
    let cardSales = 0;

    for (const o of dayOrders) {
      if (o.paymentMode === "SPLIT" && o.paymentSplit) {
        cashSales += Number(o.paymentSplit.cash || 0);
        upiSales += Number(o.paymentSplit.upi || 0);
        cardSales += Number(o.paymentSplit.card || 0);
      } else if (o.paymentMode === "CASH") {
        cashSales += o.grandTotal;
      } else if (o.paymentMode === "UPI") {
        upiSales += o.grandTotal;
      } else if (o.paymentMode === "CARD") {
        cardSales += o.grandTotal;
      }
    }

    const grossSales = dayOrders.reduce((s, o) => s + o.grandTotal, 0);
    const expensesTotal = dayExpenses.reduce((s, e) => s + e.amount, 0);
    const netCashExpected = Number((cashSales - expensesTotal).toFixed(2));

    return {
      totalBills: dayOrders.length,
      cashSales: Number(cashSales.toFixed(2)),
      upiSales: Number(upiSales.toFixed(2)),
      cardSales: Number(cardSales.toFixed(2)),
      grossSales: Number(grossSales.toFixed(2)),
      expensesTotal: Number(expensesTotal.toFixed(2)),
      netCashExpected
    };
  }, [orders, expenses, branchCode, selectedDate]);

  function handleApproveSend() {
    onApproveAndSendToAdmin({
      id: `TLY-${branchCode}-${selectedDate}-${Date.now().toString().slice(-3)}`,
      dateKey: selectedDate,
      branchCode,
      managerName,
      totalBills: tally.totalBills,
      cashSales: tally.cashSales,
      upiSales: tally.upiSales,
      cardSales: tally.cardSales,
      grossSales: tally.grossSales,
      expensesTotal: tally.expensesTotal,
      netCashExpected: tally.netCashExpected,
      status: "SUBMITTED_WITH_MANAGER_APPROVAL",
      approvedAt: new Date().toISOString()
    });
  }

  const branchSubmitted = [...tallyReports].filter((r) => r.branchCode === branchCode).reverse();

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {(() => {
        const safeOrders: any[] = typeof orders !== "undefined" && Array.isArray(orders) ? orders : [];
        const safeTallies: any[] = typeof tallyReports !== "undefined" && Array.isArray(tallyReports) ? tallyReports : [];
        const safeBranch: string = typeof branchCode === "string" ? branchCode : "";
        const bOrders = safeOrders.filter((o) => !safeBranch || o.branchCode === safeBranch);
        const bTallies = safeTallies.filter((t) => !safeBranch || t.branchCode === safeBranch);
        const warnDates: string[] = [];
        const dates = Array.from(new Set(bOrders.map((o) => (o.createdAt || "").slice(0, 10)).filter(Boolean)));
        dates.forEach((d: any) => {
          const found = bTallies.find((t) => t.dateKey === d);
          if (!found) {
            warnDates.push(`${d} (Tally missed)`);
          }
        });
        if (warnDates.length === 0) return null;
        return (
          <div style={{ marginBottom: 14, padding: "12px 14px", borderRadius: 12, background: "#fff7ed", border: "1px solid #fed7aa", color: "#9a3412", fontSize: 13, fontWeight: 700 }}>
            Manager Tally Date Warning: {warnDates.join(" • ")}
          </div>
        );
      })()}
            <div className="pos-card" style={{ padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 800 }}>Day-Wise Payment Tally ({branchCode})</h3>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
              Verify daily collections & expenses, then approve and send report to Admin.
            </div>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="pos-input font-mono-num"
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10, marginBottom: 16 }}>
          <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>Cash Payments</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>₹{tally.cashSales.toFixed(2)}</div>
          </div>
          <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>UPI Payments</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>₹{tally.upiSales.toFixed(2)}</div>
          </div>
          <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>Card Payments</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>₹{tally.cardSales.toFixed(2)}</div>
          </div>
          <div style={{ background: "#fef2f2", padding: 12, borderRadius: 10, border: "1px solid #fecaca" }}>
            <div style={{ fontSize: 11.5, color: "#b91c1c" }}>Day Expenses</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2, color: "#b91c1c" }}>-₹{tally.expensesTotal.toFixed(2)}</div>
          </div>
          <div style={{ background: "#fff7ed", padding: 12, borderRadius: 10, border: "1px solid #fed7aa" }}>
            <div style={{ fontSize: 11.5, color: "#9a3412" }}>Net Cash Tally</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2, color: "#c2410c" }}>₹{tally.netCashExpected.toFixed(2)}</div>
          </div>
        </div>

        <button onClick={handleApproveSend} className="pos-btn pos-btn-accent" style={{ padding: "10px 16px" }}>
          Approve Tally & Send to Admin
        </button>
      </div>

      <div className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Submitted & Manager-Approved Tallies ({branchSubmitted.length})</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {branchSubmitted.map((r) => (
            <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc", flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong className="font-mono-num">{r.dateKey}</strong> • <span>{r.branchCode}</span>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Cash ₹{r.cashSales.toFixed(2)} • UPI ₹{r.upiSales.toFixed(2)} • Card ₹{r.cardSales.toFixed(2)} • Exp -₹{r.expensesTotal.toFixed(2)}
                </div>
              </div>
              <span className="font-mono-num" style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 9px", borderRadius: 999, background: "#dcfce7", color: "#15803d" }}>
                MANAGER APPROVED • SENT TO ADMIN
              </span>
            </div>
          ))}
          {branchSubmitted.length === 0 && (
            <div style={{ color: "#64748b", fontSize: 13 }}>No day-wise tally sent for {branchCode} yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
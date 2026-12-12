import React, { useMemo, useState } from "react";
import { DayTallyReport, ExpenseRecord, MaintenanceLog, MenuItem, OrderRecord, StaffUser, StoreSnapshot } from "../../types";
import { MenuManager } from "../Admin/MenuManager";

interface Props {
  store: StoreSnapshot;
  branchCode: string;
  managerName: string;
  onSaveMenu: (nextItems: MenuItem[]) => void;
  onAddExpense: (exp: ExpenseRecord) => void;
  onAddMaintenance: (log: MaintenanceLog) => void;
  onApproveTally: (report: DayTallyReport) => void;
  onSaveStaff: (nextStaff: StaffUser[]) => void;
}

type ManagerTab = "MENU" | "EXPENSE" | "EMPLOYEES" | "MAINTENANCE" | "TALLY";

function safeNum(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function ManagerDashboard({
  store,
  branchCode,
  managerName,
  onSaveMenu,
  onAddExpense,
  onAddMaintenance,
  onApproveTally,
  onSaveStaff
}: Props) {
  const [tab, setTab] = useState<ManagerTab>("MENU");

  // Cashiers state
  const [cashierName, setCashierName] = useState("");
  const [cashierPin, setCashierPin] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPin, setEditPin] = useState("");

  // Expense state
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Supplies");
  const [expAmount, setExpAmount] = useState("");
  const [expMode, setExpMode] = useState<ExpenseRecord["paymentMode"]>("CASH");

  // Maintenance state
  const [maintCheckType, setMaintCheckType] = useState<MaintenanceLog["checkType"]>("CLEANLINESS_HYGIENE");
  const [maintNotes, setMaintNotes] = useState("");

  // Day tally state
  const [tallyDate, setTallyDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [actualCashInput, setActualCashInput] = useState("");
  const [missingReason, setMissingReason] = useState("");

  const branchOrders: OrderRecord[] = useMemo(
    () => store.orders.filter((o) => o.branchCode === branchCode),
    [store.orders, branchCode]
  );
  const branchExpenses: ExpenseRecord[] = useMemo(
    () => store.expenses.filter((e) => e.branchCode === branchCode),
    [store.expenses, branchCode]
  );
  const branchMaintenance: MaintenanceLog[] = useMemo(
    () => (store.maintenanceLogs || []).filter((m) => m.branchCode === branchCode),
    [store.maintenanceLogs, branchCode]
  );
  const branchStaff: StaffUser[] = useMemo(
    () => store.staff.filter((s) => s.branchCode === branchCode || s.role === "ADMIN"),
    [store.staff, branchCode]
  );

  function handleAddCashier(e: React.FormEvent) {
    e.preventDefault();
    if (!cashierName.trim() || cashierPin.trim().length < 4) return;
    const newCashier: StaffUser = {
      id: `STF-CSH-${Date.now().toString().slice(-4)}`,
      name: cashierName.trim(),
      role: "CASHIER",
      pin: cashierPin.trim(),
      branchCode
    };
    onSaveStaff([...store.staff, newCashier]);
    setCashierName("");
    setCashierPin("");
  }

  function startEditCashier(user: StaffUser) {
    setEditingId(user.id);
    setEditName(user.name);
    setEditPin(user.pin);
  }

  function cancelEditCashier() {
    setEditingId(null);
    setEditName("");
    setEditPin("");
  }

  function commitEditCashier(id: string) {
    if (!editName.trim() || editPin.trim().length < 4) return;
    const updated = store.staff.map((s) =>
      s.id === id ? { ...s, name: editName.trim(), pin: editPin.trim() } : s
    );
    onSaveStaff(updated);
    setEditingId(null);
  }

  function removeCashier(id: string) {
    if (editingId === id) cancelEditCashier();
    onSaveStaff(store.staff.filter((s) => s.id !== id));
  }

  function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !amt || amt <= 0) return;
    onAddExpense({
      id: `EXP-${Date.now().toString().slice(-4)}`,
      branchCode,
      title: expTitle.trim(),
      category: expCategory.trim() || "General",
      amount: amt,
      paymentMode: expMode,
      createdAt: new Date().toISOString()
    });
    setExpTitle("");
    setExpAmount("");
  }

  function submitMaintenance(e: React.FormEvent) {
    e.preventDefault();
    if (!maintNotes.trim()) return;
    onAddMaintenance({
      id: `MNT-${Date.now().toString().slice(-4)}`,
      branchCode,
      checkType: maintCheckType,
      notes: maintNotes.trim(),
      loggedBy: managerName || "Branch Manager",
      createdAt: new Date().toISOString()
    });
    setMaintNotes("");
  }

  const dayTallySummary = useMemo(() => {
    const dayOrders = branchOrders.filter((o) => (o?.createdAt || "").startsWith(tallyDate));
    const dayExpenses = branchExpenses.filter((e) => (e?.createdAt || "").startsWith(tallyDate));
    const grossSales = dayOrders.reduce((s, o) => s + safeNum(o?.grandTotal ?? (o as any)?.grand_total, 0), 0);

    let cashSales = 0;
    let upiSales = 0;
    let cardSales = 0;
    let splitSales = 0;

    for (const o of dayOrders) {
      const gt = safeNum(o?.grandTotal ?? (o as any)?.grand_total, 0);
      const mode = String(o?.paymentMode || (o as any)?.payment_mode || "CASH").toUpperCase();
      const split = (o as any)?.paymentSplit;
      if (mode === "SPLIT" && split && typeof split === "object") {
        cashSales += safeNum(split.cash, 0);
        upiSales += safeNum(split.upi, 0);
        cardSales += safeNum(split.card, 0);
        splitSales += gt;
      } else if (mode === "UPI") {
        upiSales += gt;
      } else if (mode === "CARD") {
        cardSales += gt;
      } else if (mode === "SPLIT") {
        splitSales += gt;
      } else {
        cashSales += gt;
      }
    }

    const expensesTotal = dayExpenses.reduce((s, e) => s + safeNum(e?.amount, 0), 0);
    const netCashExpected = Number((cashSales - expensesTotal).toFixed(2));
    return {
      totalBills: dayOrders.length,
      grossSales: Number(grossSales.toFixed(2)),
      cashSales: Number(cashSales.toFixed(2)),
      upiSales: Number(upiSales.toFixed(2)),
      cardSales: Number(cardSales.toFixed(2)),
      splitSales: Number(splitSales.toFixed(2)),
      expensesTotal: Number(expensesTotal.toFixed(2)),
      netCashExpected
    };
  }, [branchOrders, branchExpenses, tallyDate]);

  const countedCash = actualCashInput.trim() === "" ? dayTallySummary.netCashExpected : Number(actualCashInput) || 0;
  const missingAmount = Number(Math.max(0, dayTallySummary.netCashExpected - countedCash).toFixed(2));

  function handleApproveCurrentTally() {
    if (missingAmount > 0 && !missingReason.trim()) return;
    const report: DayTallyReport = {
      id: `TLY-${branchCode}-${tallyDate}-${Date.now().toString().slice(-3)}`,
      branchCode,
      dateKey: tallyDate,
      managerName,
      totalBills: dayTallySummary.totalBills,
      grossSales: dayTallySummary.grossSales,
      cashSales: dayTallySummary.cashSales,
      upiSales: dayTallySummary.upiSales,
      cardSales: dayTallySummary.cardSales,
      expensesTotal: dayTallySummary.expensesTotal,
      netCashExpected: dayTallySummary.netCashExpected,
      actualCashCounted: Number(countedCash.toFixed(2)),
      missingAmount,
      missingReason: missingAmount > 0 ? missingReason.trim() : "",
      status: "SUBMITTED_WITH_MANAGER_APPROVAL",
      approvedAt: new Date().toISOString()
    };
    onApproveTally(report);
    setActualCashInput("");
    setMissingReason("");
  }

  const tabs: { id: ManagerTab; label: string }[] = [
    { id: "MENU", label: "Branch Menu" },
    { id: "EXPENSE", label: "Expenditure" },
    { id: "EMPLOYEES", label: "Branch Employees" },
    { id: "MAINTENANCE", label: "Maintenance & Pest" },
    { id: "TALLY", label: "Day Payment Tally" }
  ];

  return (
    <main style={{ maxWidth: 1280, margin: "0 auto", padding: 18 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="pos-btn"
              style={{
                background: active ? "#0f172a" : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                borderColor: active ? "#0f172a" : "#cbd5e1"
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "MENU" && (
        <MenuManager items={store.menuItems} branches={store.branches} branchCode={branchCode} onSaveItems={onSaveMenu} />
      )}

      {tab === "EXPENSE" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 16 }}>
          <form onSubmit={submitExpense} className="pos-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0, fontWeight: 800 }}>Log Branch Expense ({branchCode})</h3>
            <div style={{ display: "grid", gap: 10 }}>
              <input value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Expense Title (e.g., Milk & Curd)" className="pos-input" />
              <input value={expCategory} onChange={(e) => setExpCategory(e.target.value)} placeholder="Category" className="pos-input" />
              <input type="number" step="0.01" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} placeholder="Amount (₹)" className="pos-input font-mono-num" />
              <select value={expMode} onChange={(e) => setExpMode(e.target.value as ExpenseRecord["paymentMode"])} className="pos-select">
                <option value="CASH">CASH</option>
                <option value="UPI">UPI</option>
                <option value="CARD">CARD</option>
              </select>
              <button type="submit" className="pos-btn pos-btn-accent" style={{ padding: 10 }}>Add Expense</button>
            </div>
          </form>

          <div className="pos-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0, fontWeight: 800 }}>Branch Expenses ({branchExpenses.length})</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {[...branchExpenses].reverse().map((e) => (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                  <div>
                    <strong>{e.title}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {e.category} • {e.paymentMode} • <span className="font-mono-num">{(e.createdAt || "").slice(0, 10)}</span>
                    </div>
                  </div>
                  <strong className="font-mono-num" style={{ color: "#b91c1c" }}>-₹{safeNum(e?.amount, 0).toFixed(2)}</strong>
                </div>
              ))}
              {branchExpenses.length === 0 && <div style={{ color: "#64748b", fontSize: 13 }}>No expenses logged for {branchCode}.</div>}
            </div>
          </div>
        </div>
      )}

      {tab === "EMPLOYEES" && (
        <div className="pos-card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0, fontWeight: 800 }}>Employees Assigned to {branchCode} ({branchStaff.length})</h3>

          <form
            onSubmit={handleAddCashier}
            style={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr auto",
              gap: 10,
              marginBottom: 14,
              padding: 12,
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0"
            }}
          >
            <input
              value={cashierName}
              onChange={(e) => setCashierName(e.target.value)}
              placeholder="New Cashier Name"
              className="pos-input"
            />
            <input
              value={cashierPin}
              onChange={(e) => setCashierPin(e.target.value)}
              placeholder="4+ digit PIN"
              className="pos-input font-mono-num"
            />
            <button type="submit" className="pos-btn pos-btn-accent">
              Add Cashier
            </button>
          </form>

          <div style={{ display: "grid", gap: 8 }}>
            {branchStaff.map((u) => {
              const isCashier = u.role === "CASHIER";
              const isEditing = editingId === u.id;
              return (
                <div
                  key={u.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    border: `1px solid ${isEditing ? "#ea580c" : "#e2e8f0"}`,
                    borderRadius: 10,
                    background: isEditing ? "#fff7ed" : "#f8fafc",
                    gap: 8,
                    flexWrap: "wrap"
                  }}
                >
                  {isEditing ? (
                    <>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flex: 1 }}>
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Cashier Name"
                          className="pos-input"
                          style={{ padding: "6px 10px", fontSize: 12.5, minWidth: 160 }}
                        />
                        <input
                          value={editPin}
                          onChange={(e) => setEditPin(e.target.value)}
                          placeholder="4+ digit PIN"
                          className="pos-input font-mono-num"
                          style={{ padding: "6px 10px", fontSize: 12.5, width: 110 }}
                        />
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => commitEditCashier(u.id)}
                          className="pos-btn pos-btn-accent"
                          style={{ padding: "5px 11px", fontSize: 12 }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditCashier}
                          className="pos-btn pos-btn-outline"
                          style={{ padding: "5px 10px", fontSize: 12 }}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <strong>{u.name}</strong>
                        <div className="font-mono-num" style={{ fontSize: 12, color: "#64748b" }}>
                          ID: {u.id} • PIN: {u.pin}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="font-mono-num" style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 999, background: "#e2e8f0" }}>
                          {u.role}
                        </span>
                        {isCashier && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditCashier(u)}
                              className="pos-btn pos-btn-outline"
                              style={{ padding: "4px 10px", fontSize: 12 }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeCashier(u.id)}
                              className="pos-btn pos-btn-outline"
                              style={{ padding: "4px 10px", fontSize: 12 }}
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "MAINTENANCE" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 16 }}>
          <form onSubmit={submitMaintenance} className="pos-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0, fontWeight: 800 }}>Log Cleanliness / Pest Control</h3>
            <div style={{ display: "grid", gap: 10 }}>
              <select
                value={maintCheckType}
                onChange={(e) => setMaintCheckType(e.target.value as MaintenanceLog["checkType"])}
                className="pos-select"
              >
                <option value="CLEANLINESS_HYGIENE">CLEANLINESS_HYGIENE</option>
                <option value="PEST_CONTROL">PEST_CONTROL</option>
              </select>
              <input value={maintNotes} onChange={(e) => setMaintNotes(e.target.value)} placeholder="Check details (e.g., Kitchen deep clean & fogging)" className="pos-input" />
              <button type="submit" className="pos-btn pos-btn-dark" style={{ padding: 10 }}>Save Log</button>
            </div>
          </form>

          <div className="pos-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0, fontWeight: 800 }}>Maintenance & Pest Logs ({branchMaintenance.length})</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {[...branchMaintenance].reverse().map((m) => (
                <div key={m.id} style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
                  <strong>{m.checkType}</strong> • <span style={{ fontSize: 12, color: "#64748b" }}>{m.loggedBy}</span>
                  <div style={{ fontSize: 13, marginTop: 3 }}>{m.notes}</div>
                  <div className="font-mono-num" style={{ fontSize: 11.5, color: "#64748b", marginTop: 3 }}>
                    {(m.createdAt || "").slice(0, 10)}
                  </div>
                </div>
              ))}
              {branchMaintenance.length === 0 && <div style={{ color: "#64748b", fontSize: 13 }}>No maintenance logs for {branchCode}.</div>}
            </div>
          </div>
        </div>
      )}

      {tab === "TALLY" && (
        <div className="pos-card" style={{ padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontWeight: 800 }}>Day Payment Tally • {branchCode}</h3>
            <input type="date" value={tallyDate} onChange={(e) => setTallyDate(e.target.value)} className="pos-input font-mono-num" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 16 }}>
            <div style={{ padding: 12, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Bills</div>
              <strong className="font-mono-num" style={{ fontSize: 18 }}>{dayTallySummary.totalBills}</strong>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Cash Sales</div>
              <strong className="font-mono-num" style={{ fontSize: 18 }}>₹{safeNum(dayTallySummary.cashSales, 0).toFixed(2)}</strong>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>UPI Sales</div>
              <strong className="font-mono-num" style={{ fontSize: 18 }}>₹{safeNum(dayTallySummary.upiSales, 0).toFixed(2)}</strong>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Expenses</div>
              <strong className="font-mono-num" style={{ fontSize: 18, color: "#b91c1c" }}>-₹{safeNum(dayTallySummary.expensesTotal, 0).toFixed(2)}</strong>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
              <div style={{ fontSize: 12, color: "#15803d" }}>Net Cash Expected</div>
              <strong className="font-mono-num" style={{ fontSize: 18, color: "#15803d" }}>₹{safeNum(dayTallySummary.netCashExpected, 0).toFixed(2)}</strong>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 14, padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 }}>
                Actual Cash Counted (₹) — optional
              </label>
              <input
                type="number"
                step="0.01"
                value={actualCashInput}
                onChange={(e) => setActualCashInput(e.target.value)}
                placeholder={safeNum(dayTallySummary.netCashExpected, 0).toFixed(2)}
                className="pos-input font-mono-num"
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 }}>
                Missing Amount (₹)
              </label>
              <div
                className="font-mono-num"
                style={{
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: `1px solid ${missingAmount > 0 ? "#fecaca" : "#e2e8f0"}`,
                  background: missingAmount > 0 ? "#fef2f2" : "#ffffff",
                  color: missingAmount > 0 ? "#b91c1c" : "#0f172a",
                  fontWeight: 700,
                  fontSize: 13.5
                }}
              >
                ₹{safeNum(missingAmount, 0).toFixed(2)}
              </div>
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 }}>
                Reason for Missing Amount {missingAmount > 0 ? "(Required)" : "(If any)"}
              </label>
              <input
                value={missingReason}
                onChange={(e) => setMissingReason(e.target.value)}
                placeholder="Enter reason if any amount is short or missing (e.g., Petty cash advance, change given, PR bill)"
                className="pos-input"
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={missingAmount > 0 && !missingReason.trim()}
            onClick={handleApproveCurrentTally}
            className="pos-btn pos-btn-accent"
            style={{ opacity: missingAmount > 0 && !missingReason.trim() ? 0.5 : 1 }}
          >
            Approve Day Tally & Send to Admin
          </button>
        </div>
      )}
    </main>
  );
}
import React, { useState } from "react";
import { ExpenseRecord } from "../../types";

interface Props {
  expenses: ExpenseRecord[];
  branchCode: string;
  onAddExpense: (exp: ExpenseRecord) => void;
}

export function ExpenditureManager({ expenses, branchCode, onAddExpense }: Props) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Supplies & Raw Material");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<ExpenseRecord["paymentMode"]>("UPI");

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

  function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !num || num <= 0) return;
    onAddExpense({
      id: `EXP-${Date.now().toString().slice(-5)}`,
      title: title.trim(),
      category: category.trim() || "General",
      amount: num,
      paymentMode,
      branchCode,
      createdAt: new Date().toISOString()
    });
    setTitle("");
    setAmount("");
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 16 }}>
      <form onSubmit={submitExpense} className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Log Daily Expense</h3>
        <div style={{ display: "grid", gap: 10 }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Expense note (e.g., LPG cylinder, packaging)" className="pos-input" />
          <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="pos-input" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (₹)" className="pos-input font-mono-num" />
            <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as ExpenseRecord["paymentMode"])} className="pos-select">
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
            </select>
          </div>
          <button type="submit" className="pos-btn pos-btn-accent" style={{ padding: 10 }}>Record Expense</button>
        </div>
      </form>

      <div className="pos-card" style={{ padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontWeight: 800 }}>Outlet Expenditure</h3>
          <span className="font-mono-num" style={{ fontWeight: 800, color: "#b91c1c" }}>
            Total: ₹{totalSpent.toFixed(2)}
          </span>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          {[...expenses].reverse().map((exp) => (
            <div key={exp.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
              <div>
                <strong>{exp.title}</strong>
                <div style={{ fontSize: 12, color: "#64748b" }}>{exp.category} • {exp.branchCode} • {exp.paymentMode}</div>
              </div>
              <strong className="font-mono-num" style={{ color: "#b91c1c" }}>-₹{exp.amount.toFixed(2)}</strong>
            </div>
          ))}
          {expenses.length === 0 && (
            <div style={{ color: "#64748b", fontSize: 13, padding: 16, textAlign: "center" }}>No expenses logged yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
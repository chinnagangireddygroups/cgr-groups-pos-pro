import React from "react";
import { CartLine, OrderRecord } from "../../types";

interface Props {
  cart: CartLine[];
  orderType: OrderRecord["orderType"];
  tableOrToken: string;
  discount: number;
  subtotal: number;
  cgst: number;
  sgst: number;
  cgstRate?: number;
  sgstRate?: number;
  grandTotal: number;
  onOrderTypeChange: (v: OrderRecord["orderType"]) => void;
  onTableOrTokenChange: (v: string) => void;
  onDiscountChange: (v: number) => void;
  onQtyChange: (itemId: string, delta: number) => void;
  onClear: () => void;
  onProceedPayment: () => void;
}

export function CartPad({
  cart,
  orderType,
  tableOrToken,
  discount,
  subtotal,
  cgst,
  sgst,
  cgstRate = 2.5,
  sgstRate = 2.5,
  grandTotal,
  onOrderTypeChange,
  onTableOrTokenChange,
  onDiscountChange,
  onQtyChange,
  onClear,
  onProceedPayment
}: Props) {
  return (
    <section className="pos-card" style={{ padding: 18 }}>
      <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800, letterSpacing: "-0.015em" }}>
        Current Bill
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <select
          value={orderType}
          onChange={(e) => onOrderTypeChange(e.target.value as OrderRecord["orderType"])}
          className="pos-select"
        >
          <option value="DINE_IN">Dine-In</option>
          <option value="TAKEAWAY">Takeaway</option>
          <option value="DELIVERY">Delivery</option>
        </select>
        <input
          value={tableOrToken}
          onChange={(e) => onTableOrTokenChange(e.target.value)}
          placeholder="Table / Token #"
          className="pos-input font-mono-num"
        />
      </div>

      <div style={{ minHeight: 130, borderTop: "1px solid #e2e8f0", borderBottom: "1px solid #e2e8f0", padding: "8px 0" }}>
        {cart.length === 0 ? (
          <div style={{ color: "#64748b", fontSize: 13.5, padding: "28px 0", textAlign: "center" }}>
            Tap menu items to add to bill.
          </div>
        ) : (
          cart.map((c) => (
            <div
              key={c.item.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 0",
                borderBottom: "1px solid #f1f5f9",
                gap: 8
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{c.item.name}</div>
                <div className="font-mono-num" style={{ fontSize: 11.5, color: "#64748b" }}>
                  ₹{c.item.price.toFixed(2)} each
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button
                  onClick={() => onQtyChange(c.item.id, -1)}
                  className="pos-btn pos-btn-outline"
                  style={{ width: 26, height: 26, padding: 0 }}
                >
                  -
                </button>
                <span className="font-mono-num" style={{ minWidth: 18, textAlign: "center", fontWeight: 700, fontSize: 13 }}>
                  {c.quantity}
                </span>
                <button
                  onClick={() => onQtyChange(c.item.id, 1)}
                  className="pos-btn pos-btn-outline"
                  style={{ width: 26, height: 26, padding: 0 }}
                >
                  +
                </button>
                <strong className="font-mono-num" style={{ minWidth: 68, textAlign: "right", fontSize: 13.5 }}>
                  ₹{(c.item.price * c.quantity).toFixed(2)}
                </strong>
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <label style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>Discount (₹)</label>
        <input
          type="number"
          min={0}
          value={discount || ""}
          onChange={(e) => onDiscountChange(Math.max(0, Number(e.target.value) || 0))}
          className="pos-input font-mono-num"
          style={{ width: 115, padding: "7px 10px", textAlign: "right" }}
        />
      </div>

      <div className="font-mono-num" style={{ marginTop: 14, fontSize: 13, display: "grid", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
          <span>Subtotal</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
          <span>CGST ({cgstRate}%)</span>
          <span>₹{cgst.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
          <span>SGST ({sgstRate}%)</span>
          <span>₹{sgst.toFixed(2)}</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 18,
            fontWeight: 800,
            marginTop: 6,
            paddingTop: 10,
            borderTop: "1px dashed #cbd5e1",
            color: "#0f172a"
          }}
        >
          <span>Grand Total</span>
          <span style={{ color: "#c2410c" }}>₹{grandTotal.toFixed(2)}</span>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button
          disabled={cart.length === 0}
          onClick={onProceedPayment}
          className="pos-btn pos-btn-accent"
          style={{
            flex: 1,
            padding: "12px 14px",
            fontSize: 14,
            fontWeight: 700,
            opacity: cart.length ? 1 : 0.45,
            cursor: cart.length ? "pointer" : "not-allowed"
          }}
        >
          Pay & Print Bill
        </button>
        <button onClick={onClear} className="pos-btn pos-btn-outline" style={{ padding: "12px 14px" }}>
          Clear
        </button>
      </div>
    </section>
  );
}
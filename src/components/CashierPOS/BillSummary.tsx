import React from "react";
import { CartLine, OrderRecord } from "../../types";

interface Props {
  cart: CartLine[];
  orderType: OrderRecord["orderType"];
  tableOrToken: string;
  discount: number;
  discountType: "FLAT" | "PERCENT";
  discountAmount: number;
  subtotal: number;
  deliveryCharge: number;
  cgst: number;
  sgst: number;
  cgstRate?: number;
  sgstRate?: number;
  grandTotal: number;
  onOrderType: (t: OrderRecord["orderType"]) => void;
  onTableOrToken: (v: string) => void;
  onDiscount: (v: number) => void;
  onDiscountType: (t: "FLAT" | "PERCENT") => void;
  onUpdateQty: (id: string, delta: number) => void;
  onClearCart: () => void;
  onOpenPayment: () => void;
}

export function BillSummary({
  cart,
  orderType,
  tableOrToken,
  discount,
  discountType,
  discountAmount,
  subtotal,
  deliveryCharge,
  cgst,
  sgst,
  cgstRate = 2.5,
  sgstRate = 2.5,
  grandTotal,
  onOrderType,
  onTableOrToken,
  onDiscount,
  onDiscountType,
  onUpdateQty,
  onClearCart,
  onOpenPayment
}: Props) {
  const roundedTotal = Math.ceil(Number(grandTotal) || 0);
  const roundOff = Number((roundedTotal - (Number(grandTotal) || 0)).toFixed(2));
  return (
    <aside className="pos-card" style={{ padding: 18, position: "sticky", top: 76 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.015em" }}>Current Bill</h2>
          <span className="font-mono-num" style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#f5f2ec", color: "#57534e", border: "1px solid #e4ded4" }}>
            {cart.reduce((sum, l) => sum + l.quantity, 0)} items
          </span>
        </div>
        <button onClick={onClearCart} className="pos-btn pos-btn-outline" style={{ padding: "5px 10px", fontSize: 12 }}>
          Clear
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 }}>
        {(["DINE_IN", "TAKEAWAY", "DELIVERY"] as const).map((t) => {
          const active = orderType === t;
          return (
            <button
              key={t}
              onClick={() => onOrderType(t)}
              className="pos-btn"
              style={{
                background: active ? "#18181b" : "#ffffff",
                color: active ? "#ffffff" : "#27272a",
                borderColor: active ? "#18181b" : "#cfc6b8",
                fontSize: 11.5,
                padding: "8px 6px"
              }}
            >
              {t.replace("_", " ")}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div>
          <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#52525b", marginBottom: 4 }}>
            Table / Token
          </label>
          <input
            value={tableOrToken}
            onChange={(e) => onTableOrToken(e.target.value)}
            className="pos-input"
            style={{ width: "100%", padding: "7px 10px" }}
          />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <label style={{ fontSize: 11.5, fontWeight: 600, color: "#52525b" }}>
              Discount ({discountType === "PERCENT" ? "%" : "₹"})
            </label>
            <div style={{ display: "inline-flex", borderRadius: 6, overflow: "hidden", border: "1px solid #cfc6b8" }}>
              {(["FLAT", "PERCENT"] as const).map((mode) => {
                const active = discountType === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onDiscountType(mode)}
                    className="font-mono-num"
                    style={{
                      border: "none",
                      padding: "1px 6px",
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: "pointer",
                      background: active ? "#18181b" : "#ffffff",
                      color: active ? "#ffffff" : "#52525b"
                    }}
                  >
                    {mode === "FLAT" ? "₹" : "%"}
                  </button>
                );
              })}
            </div>
          </div>
          <input
            type="number"
            min={0}
            max={discountType === "PERCENT" ? 100 : undefined}
            step="any"
            value={discount}
            onChange={(e) => onDiscount(Math.max(0, Number(e.target.value) || 0))}
            className="pos-input font-mono-num"
            style={{ width: "100%", padding: "7px 10px" }}
          />
        </div>
      </div>

      <div style={{ borderTop: "1px dashed #d4cfc5", borderBottom: "1px dashed #d4cfc5", padding: "10px 0", marginBottom: 14, minHeight: 110 }}>
        {cart.length === 0 ? (
          <div style={{ textAlign: "center", color: "#71717a", fontSize: 13, padding: "22px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#a1a1aa" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
              <path d="M9 8h6" />
              <path d="M9 12h4" />
            </svg>
            <span>Tap dishes from the menu to build a bill.</span>
          </div>
        ) : (
          cart.map((line) => (
            <div
              key={line.item.id}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "6px 0" }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{line.item.name}</div>
                <div className="font-mono-num" style={{ fontSize: 11.5, color: "#71717a" }}>
                  ₹{(line.item.price * line.quantity).toFixed(2)}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button onClick={() => onUpdateQty(line.item.id, -1)} className="pos-btn pos-btn-outline" style={{ padding: "2px 8px" }}>
                  -
                </button>
                <span className="font-mono-num" style={{ minWidth: 18, textAlign: "center", fontWeight: 700, fontSize: 13 }}>
                  {line.quantity}
                </span>
                <button onClick={() => onUpdateQty(line.item.id, 1)} className="pos-btn pos-btn-outline" style={{ padding: "2px 8px" }}>
                  +
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{ display: "grid", gap: 6, fontSize: 13, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#52525b" }}>
          <span>Subtotal</span>
          <span className="font-mono-num">₹{subtotal.toFixed(2)}</span>
        </div>
        {discountAmount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", color: "#15803d", fontWeight: 600 }}>
            <span>Discount {discountType === "PERCENT" ? `(${Math.min(100, discount)}%)` : ""}</span>
            <span className="font-mono-num">-₹{discountAmount.toFixed(2)}</span>
          </div>
        )}
        {deliveryCharge > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", color: "#52525b" }}>
            <span>Delivery / Takeaway Charge</span>
            <span className="font-mono-num">₹{deliveryCharge.toFixed(2)}</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", color: "#71717a", fontSize: 12 }}>
          <span>CGST ({cgstRate}%)</span>
          <span className="font-mono-num">₹{cgst.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#71717a", fontSize: 12 }}>
          <span>SGST ({sgstRate}%)</span>
          <span className="font-mono-num">₹{sgst.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", color: "#52525b", fontSize: 12.5 }}>
          <span>Round Off</span>
          <span className="font-mono-num">
            {roundOff >= 0 ? "+" : "-"}₹{Math.abs(roundOff).toFixed(2)}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 18,
            fontWeight: 800,
            paddingTop: 8,
            borderTop: "1px solid #e4ded4"
          }}
        >
          <span>Grand Total</span>
          <span className="font-mono-num" style={{ color: "#c2410c" }}>
            ₹{roundedTotal.toFixed(2)}
          </span>
        </div>
      </div>

      <button
        disabled={cart.length === 0}
        onClick={onOpenPayment}
        className="pos-btn pos-btn-accent"
        style={{
          width: "100%",
          padding: "12px 16px",
          fontSize: 14,
          opacity: cart.length === 0 ? 0.45 : 1
        }}
      >
        Proceed to Payment
      </button>
    </aside>
  );
}
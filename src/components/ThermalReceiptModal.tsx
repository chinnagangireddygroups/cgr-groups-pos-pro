import React, { useEffect, useState } from "react";
import { OrderRecord } from "../types";

interface Props {
  brand: string;
  order: OrderRecord | null;
  onClose: () => void;
  onUndo?: (order: OrderRecord) => void;
}

type PaperWidth = "80mm" | "58mm";
type PrintDocType = "BILL" | "KOT" | "BOTH";

function extractOrderNo(invoiceNumber: string): string {
  const hashMatch = invoiceNumber.match(/#(\d+)/);
  if (hashMatch) return hashMatch[1];
  const tailMatch = invoiceNumber.match(/-(\d+)$/);
  return tailMatch ? String(Number(tailMatch[1])) : "1";
}

export function ThermalReceiptModal({ brand, order, onClose, onUndo }: Props) {
  const [width, setWidth] = useState<PaperWidth>("80mm");
  const [docType, setDocType] = useState<PrintDocType>("BOTH");

  useEffect(() => {
    if (order) {
      setDocType("BOTH");
    }
  }, [order]);

  if (!order) return null;

  const orderNo = extractOrderNo(order.invoiceNumber || "");
  const beforeRound = Number(
    (order.subtotal + (order.deliveryCharge || 0) - (order.discount || 0) + order.cgst + order.sgst).toFixed(2)
  );
  const roundOff =
    typeof order.roundOff === "number"
      ? order.roundOff
      : Number((order.grandTotal - beforeRound).toFixed(2));

  const slipWidth = width === "58mm" ? "240px" : "300px";
  const slipFont = width === "58mm" ? 11 : 12;

  const renderHeaderBlock = (isKot: boolean) => (
    <>
      <div style={{ textAlign: "center", fontWeight: 800, fontSize: 14 }}>
        {isKot ? `KOT • ${brand}` : brand}
      </div>
      <div style={{ textAlign: "center", fontSize: 11, color: "#475569", marginBottom: 8 }}>
        Branch: {order.branchCode}
      </div>

      <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 13 }}>Order No: #{orderNo}</div>
        <div style={{ fontSize: 11, color: "#475569" }}>Bill Ref: {order.invoiceNumber}</div>
        <div>
          Type: {order.orderType} ({order.tableOrToken})
        </div>
        {!isKot && <div>Mode: {order.paymentMode}</div>}
{!isKot && (order.paymentMode === "PR" || (order as any).approvedBy) && (
  <div style={{ fontSize: 11, fontWeight: 600 }}>
    Approved by: {(order as any).approvedBy || "Manager/Admin"}
    {(order as any).approvedRole ? ` (${(order as any).approvedRole})` : ""}
  </div>
)}
        <div>Staff: {order.cashierName}</div>
        <div>Time: {(order.createdAt || "").replace("T", " ").slice(0, 19)}</div>
      </div>

      <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: 8, marginBottom: 8 }}>
        {order.lines.map((l) => (
          <div key={l.item.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span>
              {l.item.name} x{l.quantity}
            </span>
            {!isKot && <span>₹{(l.item.price * l.quantity).toFixed(2)}</span>}
          </div>
        ))}
      </div>
    </>
  );

  const renderBillBody = () => (
    <>
      {renderHeaderBlock(false)}
      <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Subtotal</span>
          <span>₹{order.subtotal.toFixed(2)}</span>
        </div>
        {(order.deliveryCharge || 0) > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Delivery / Takeaway</span>
            <span>₹{(order.deliveryCharge || 0).toFixed(2)}</span>
          </div>
        )}
        {order.discount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Discount</span>
            <span>-₹{order.discount.toFixed(2)}</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>CGST</span>
          <span>₹{order.cgst.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>SGST</span>
          <span>₹{order.sgst.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
          <span>Round Off</span>
          <span>
            {roundOff >= 0 ? "+" : "-"}₹{Math.abs(roundOff).toFixed(2)}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 14, marginTop: 4 }}>
          <span>TOTAL</span>
          <span>₹{order.grandTotal.toFixed(2)}</span>
        </div>
      </div>
      <div style={{ textAlign: "center", marginTop: 10, fontSize: 11 }}>Thank you - Visit Again</div>
    </>
  );

  const renderKotBody = () => (
    <>
      {renderHeaderBlock(true)}
      <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: 8, textAlign: "center", fontWeight: 700 }}>
        --- KITCHEN COPY ---
      </div>
      <div style={{ textAlign: "center", marginTop: 8, fontSize: 11 }}>Prepare Fresh</div>
    </>
  );

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16
      }}
    >
      <div className="pos-card" style={{ width: "100%", maxWidth: 440, padding: 20, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8 }}>
          <strong style={{ fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 7 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6" /><path d="M9 12h4" /></svg>
            {docType === "BOTH"
              ? "Customer Bill & KOT Slip"
              : docType === "BILL"
              ? "Thermal Receipt"
              : "Kitchen Order Ticket (KOT)"}
          </strong>
          <select
            value={width}
            onChange={(e) => setWidth(e.target.value as PaperWidth)}
            className="pos-select font-mono-num"
            style={{ padding: "5px 8px", fontSize: 12 }}
          >
            <option value="80mm">80mm Roll</option>
            <option value="58mm">58mm Roll</option>
          </select>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            onClick={() => setDocType("BILL")}
            className="pos-btn"
            style={{
              background: docType === "BILL" ? "#18181b" : "#ffffff",
              color: docType === "BILL" ? "#ffffff" : "#27272a",
              borderColor: docType === "BILL" ? "#18181b" : "#cfc6b8",
              padding: "7px 8px",
              fontSize: 12
            }}
          >
            Customer Bill
          </button>
          <button
            type="button"
            onClick={() => setDocType("KOT")}
            className="pos-btn"
            style={{
              background: docType === "KOT" ? "#18181b" : "#ffffff",
              color: docType === "KOT" ? "#ffffff" : "#27272a",
              borderColor: docType === "KOT" ? "#18181b" : "#cfc6b8",
              padding: "7px 8px",
              fontSize: 12
            }}
          >
            KOT Slip
          </button>
          <button
            type="button"
            onClick={() => setDocType("BOTH")}
            className="pos-btn"
            style={{
              background: docType === "BOTH" ? "#ea580c" : "#ffffff",
              color: docType === "BOTH" ? "#ffffff" : "#27272a",
              borderColor: docType === "BOTH" ? "#ea580c" : "#cfc6b8",
              padding: "7px 8px",
              fontSize: 12
            }}
          >
            Both
          </button>
        </div>

        <div
          className="pos-print-area font-mono-num"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14
          }}
        >
          {(docType === "BILL" || docType === "BOTH") && (
            <div
              className="pos-print-slip"
              style={{
                width: slipWidth,
                padding: 14,
                border: "1px dashed #94a3b8",
                borderRadius: 8,
                background: "#ffffff",
                color: "#0f172a",
                fontSize: slipFont
              }}
            >
              {renderBillBody()}
            </div>
          )}

          {(docType === "KOT" || docType === "BOTH") && (
            <div
              className="pos-print-slip"
              style={{
                width: slipWidth,
                padding: 14,
                border: "1px dashed #94a3b8",
                borderRadius: 8,
                background: "#ffffff",
                color: "#0f172a",
                fontSize: slipFont
              }}
            >
              {renderKotBody()}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
          <button type="button" onClick={() => window.print()} className="pos-btn pos-btn-accent">
            {docType === "BOTH" ? "Print Bill & KOT" : docType === "KOT" ? "Print KOT" : "Print Bill"}
          </button>
          {onUndo && (
            <button type="button" onClick={() => onUndo(order)} className="pos-btn pos-btn-outline">
              Back (Undo Bill)
            </button>
          )}
          <button type="button" onClick={onClose} className="pos-btn pos-btn-outline">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
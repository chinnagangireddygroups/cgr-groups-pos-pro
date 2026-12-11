import React, { useEffect, useState } from "react";
import { OrderRecord, PaymentSplit, StaffUser } from "../../types";

interface Props {
  open: boolean;
  grandTotal: number;
  branchCode?: string;
  staff?: StaffUser[];
  adminPin?: string;
  onClose: () => void;
  onConfirm: (
    paymentMode: OrderRecord["paymentMode"],
    paymentSplit: PaymentSplit,
    shouldPrint: boolean,
    settledTotal?: number
  ) => void;
  onZeroBill?: (approval?: { approvedBy: string; approvedRole: string }) => void;
}

export function PaymentModal({
  open,
  grandTotal,
  branchCode = "",
  staff = [],
  adminPin = "",
  onClose,
  onConfirm,
  onZeroBill
}: Props) {
  const [mode, setMode] = useState<OrderRecord["paymentMode"]>("UPI");
  const [confirmPr, setConfirmPr] = useState(false);
  const [approverPin, setApproverPin] = useState("");
  const [prError, setPrError] = useState("");
  const [cashTaken, setCashTaken] = useState("0");
  const [cash, setCash] = useState("0");
  const [upi, setUpi] = useState("0");
  const [card, setCard] = useState("0");

  const roundedTotal = Math.round(Number(grandTotal) || 0);
  const roundOff = Number((roundedTotal - (Number(grandTotal) || 0)).toFixed(2));

  useEffect(() => {
    if (!open) return;
    const rTotal = Math.round(Number(grandTotal) || 0);
    setMode("UPI");
    setConfirmPr(false);
    setApproverPin("");
    setPrError("");
    setCashTaken("0");
    setCash("0");
    setUpi(String(rTotal));
    setCard("0");
  }, [open, grandTotal]);

  if (!open) return null;

  const required = roundedTotal;
  const cashTakenNum = Math.max(0, Number(cashTaken) || 0);
  const cashRemaining = Math.max(0, Number((required - cashTakenNum).toFixed(2)));
  const cashChange = Math.max(0, Number((cashTakenNum - required).toFixed(2)));

  const cashNum = Math.max(0, Number(cash) || 0);
  const upiNum = Math.max(0, Number(upi) || 0);
  const cardNum = Math.max(0, Number(card) || 0);
  const entered = Number((cashNum + upiNum + cardNum).toFixed(2));
  const splitRemaining = Number((required - entered).toFixed(2));
  const splitValid = mode !== "SPLIT" || (entered <= required + 0.001 && Math.abs(entered - required) <= 0.01);

  function selectMode(nextMode: OrderRecord["paymentMode"]) {
    setConfirmPr(false);
    setPrError("");
    setMode(nextMode);
    if (nextMode === "CASH") {
      setCashTaken("0");
      setCash(String(required));
      setUpi("0");
      setCard("0");
    } else if (nextMode === "UPI") {
      setCash("0");
      setUpi(String(required));
      setCard("0");
    } else if (nextMode === "CARD") {
      setCash("0");
      setUpi("0");
      setCard(String(required));
    } else {
      setCash("0");
      setUpi("0");
      setCard("0");
    }
  }

  function buildSplit(): PaymentSplit {
    if (mode === "CASH") return { cash: required, upi: 0, card: 0 };
    if (mode === "UPI") return { cash: 0, upi: required, card: 0 };
    if (mode === "CARD") return { cash: 0, upi: 0, card: required };
    return { cash: cashNum, upi: upiNum, card: cardNum };
  }

  function handleApprovePr() {
    const cleanPin = approverPin.trim();
    if (!cleanPin) {
      setPrError("Enter Manager or Admin PIN to approve.");
      return;
    }

    const matchedApprover = staff.find((s) => {
      if (s.pin !== cleanPin) return false;
      if (s.role === "ADMIN") return true;
      if (s.role === "MANAGER") {
        return !branchCode || !s.branchCode || s.branchCode === branchCode;
      }
      return false;
    });

    const matchesMasterAdmin = Boolean(adminPin && cleanPin === adminPin.trim());

    if (!matchedApprover && !matchesMasterAdmin) {
      setPrError("Invalid Manager or Admin PIN.");
      return;
    }

    const approverName = matchedApprover?.name || (matchesMasterAdmin ? "Master Admin" : "Manager/Admin");
    const approverRole = matchedApprover?.role || "ADMIN";

    setConfirmPr(false);
    setApproverPin("");
    setPrError("");
    setCash("0");
    setUpi("0");
    setCard("0");
    if (onZeroBill) {
      onZeroBill({ approvedBy: approverName, approvedRole: approverRole });
    } else {
      onConfirm("PR", { cash: 0, upi: 0, card: 0 }, true, 0);
    }
  }

  function submit(shouldPrint: boolean) {
    if (!splitValid) return;
    onConfirm(mode, buildSplit(), shouldPrint, required);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16
      }}
    >
      <div className="pos-card" style={{ width: "100%", maxWidth: 480, padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: 0.8 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="2.5" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            SETTLE INVOICE (ROUNDED)
          </span>
          <span className="font-mono-num" style={{ fontSize: 11.5, fontWeight: 700, color: "#52525b" }}>
            Round Off: {roundOff >= 0 ? "+" : "-"}₹{Math.abs(roundOff).toFixed(2)}
          </span>
        </div>
        <div className="font-mono-num" style={{ fontSize: 28, fontWeight: 800, color: "#c2410c", marginTop: 2, marginBottom: 14 }}>
          ₹{required.toFixed(2)}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 16 }}>
          {(["UPI", "CASH"] as const).map((m) => {
            const active = !confirmPr && mode === m;
            return (
              <button
                type="button"
                key={m}
                onClick={() => selectMode(m)}
                className="pos-btn"
                style={{
                  background: active ? "#18181b" : "#ffffff",
                  color: active ? "#ffffff" : "#27272a",
                  borderColor: active ? "#18181b" : "#cfc6b8",
                  fontSize: 11.5,
                  padding: "8px 6px"
                }}
              >
                {m}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setConfirmPr(true);
              setPrError("");
            }}
            className="pos-btn font-mono-num"
            style={{
              background: confirmPr ? "#c2410c" : "#fff7ed",
              color: confirmPr ? "#ffffff" : "#c2410c",
              borderColor: "#fed7aa",
              fontSize: 11.5,
              padding: "8px 6px",
              fontWeight: 800
            }}
          >
            PR
          </button>

          {(["CARD", "SPLIT"] as const).map((m) => {
            const active = !confirmPr && mode === m;
            return (
              <button
                type="button"
                key={m}
                onClick={() => selectMode(m)}
                className="pos-btn"
                style={{
                  background: active ? "#18181b" : "#ffffff",
                  color: active ? "#ffffff" : "#27272a",
                  borderColor: active ? "#18181b" : "#cfc6b8",
                  fontSize: 11.5,
                  padding: "8px 6px"
                }}
              >
                {m}
              </button>
            );
          })}
        </div>

        {confirmPr && (
          <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 12, padding: 12, marginBottom: 14, display: "grid", gap: 10 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#9a3412" }}>
              PR (₹0.00) requires approval by Manager or Admin.
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "#7c2d12", marginBottom: 4 }}>
                Manager / Admin PIN
              </label>
              <input
                type="password"
                value={approverPin}
                onChange={(e) => setApproverPin(e.target.value)}
                placeholder="Enter Manager or Admin PIN"
                className="pos-input font-mono-num"
                style={{ width: "100%", padding: "7px 10px", background: "#ffffff" }}
              />
            </div>
            {prError && (
              <div style={{ fontSize: 12, fontWeight: 700, color: "#b91c1c" }}>
                {prError}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setConfirmPr(false);
                  setApproverPin("");
                  setPrError("");
                }}
                className="pos-btn pos-btn-outline"
                style={{ padding: "6px 12px", fontSize: 12 }}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleApprovePr}
                className="pos-btn pos-btn-accent"
                style={{ padding: "6px 12px", fontSize: 12 }}
              >
                Approve PR (₹0)
              </button>
            </div>
          </div>
        )}

        {!confirmPr && mode === "CASH" && (
          <div style={{ background: "#faf8f5", border: "1px solid #e4ded4", borderRadius: 12, padding: 14, marginBottom: 14, display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <label style={{ fontSize: 14, fontWeight: 700 }}>Cash Taken (₹)</label>
              <input
                type="number"
                min={0}
                step="1"
                value={cashTaken}
                onChange={(e) => setCashTaken(e.target.value)}
                className="pos-input font-mono-num"
                style={{ width: 160, textAlign: "right", padding: "8px 12px", fontSize: 16, fontWeight: 700 }}
              />
            </div>

            <div
              className="font-mono-num"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                fontSize: 17,
                fontWeight: 800,
                paddingTop: 10,
                borderTop: "1px dashed #d4cfc5"
              }}
            >
              <span style={{ color: cashRemaining > 0 ? "#b91c1c" : "#15803d" }}>
                Remaining: ₹{cashRemaining.toFixed(2)}
              </span>
              <span style={{ color: "#18181b" }}>
                Balance / Return: ₹{cashChange.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {!confirmPr && mode === "SPLIT" && (
          <div style={{ background: "#faf8f5", border: "1px solid #e4ded4", borderRadius: 12, padding: 12, display: "grid", gap: 10, marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Cash (₹)</label>
              <input
                type="number"
                min={0}
                max={required}
                step="1"
                value={cash}
                onChange={(e) => setCash(e.target.value)}
                className="pos-input font-mono-num"
                style={{ width: 150, textAlign: "right", padding: "6px 10px" }}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>UPI (₹)</label>
              <input
                type="number"
                min={0}
                max={required}
                step="1"
                value={upi}
                onChange={(e) => setUpi(e.target.value)}
                className="pos-input font-mono-num"
                style={{ width: 150, textAlign: "right", padding: "6px 10px" }}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Card (₹)</label>
              <input
                type="number"
                min={0}
                max={required}
                step="1"
                value={card}
                onChange={(e) => setCard(e.target.value)}
                className="pos-input font-mono-num"
                style={{ width: 150, textAlign: "right", padding: "6px 10px" }}
              />
            </div>
            <div
              className="font-mono-num"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: splitValid ? "#15803d" : "#b91c1c",
                paddingTop: 4,
                borderTop: "1px dashed #d4cfc5"
              }}
            >
              Entered: ₹{entered.toFixed(2)} / Required: ₹{required.toFixed(2)} •{" "}
              {splitRemaining >= 0
                ? `Remaining: ₹${splitRemaining.toFixed(2)}`
                : `Extra by: ₹${Math.abs(splitRemaining).toFixed(2)}`}
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
          <button type="button" onClick={onClose} className="pos-btn pos-btn-outline">
            Back
          </button>
          {!confirmPr && (
            <button
              type="button"
              disabled={!splitValid}
              onClick={() => submit(true)}
              className="pos-btn pos-btn-accent"
              style={{ opacity: splitValid ? 1 : 0.45 }}
            >
              Save & Print
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
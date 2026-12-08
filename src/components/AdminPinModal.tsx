import React, { useState } from "react";

interface Props {
  open: boolean;
  expectedPin: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminPinModal({ open, expectedPin, onClose, onSuccess }: Props) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      setPin("");
      setError("");
      onSuccess();
    } else {
      setError("Invalid Admin PIN.");
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(2,6,23,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}>
      <form onSubmit={verify} className="pos-card" style={{ padding: 22, width: "100%", maxWidth: 340 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Admin PIN Verification</h3>
        <input
          type="password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Enter PIN (default 1234)"
          autoFocus
          className="pos-input font-mono-num"
          style={{ width: "100%" }}
        />
        {error && <div style={{ color: "#b91c1c", fontSize: 12.5, fontWeight: 600, marginTop: 8 }}>{error}</div>}
        <div style={{ display: "flex", gap: 8, marginTop: 16, justifyContent: "flex-end" }}>
          <button type="button" onClick={onClose} className="pos-btn pos-btn-outline">Cancel</button>
          <button type="submit" className="pos-btn pos-btn-dark">Unlock</button>
        </div>
      </form>
    </div>
  );
}
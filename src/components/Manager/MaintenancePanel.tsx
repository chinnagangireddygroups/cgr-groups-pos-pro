import React, { useState } from "react";
import { MaintenanceLog } from "../../types";

interface Props {
  branchCode: string;
  userName: string;
  logs: MaintenanceLog[];
  onAddLog: (log: MaintenanceLog) => void;
}

export function MaintenancePanel({ branchCode, userName, logs, onAddLog }: Props) {
  const [checkType, setCheckType] = useState<MaintenanceLog["checkType"]>("CLEANLINESS_HYGIENE");
  const [notes, setNotes] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoName, setPhotoName] = useState<string>("");

  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoDataUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  }

  function submitLog(e: React.FormEvent) {
    e.preventDefault();
    if (!notes.trim()) return;
    onAddLog({
      id: `MNT-${Date.now().toString().slice(-5)}`,
      branchCode,
      checkType,
      notes: notes.trim(),
      photoDataUrl,
      photoName,
      loggedBy: userName,
      createdAt: new Date().toISOString()
    });
    setNotes("");
    setPhotoDataUrl(undefined);
    setPhotoName("");
  }

  const branchLogs = [...logs].filter((l) => l.branchCode === branchCode).reverse();

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 16 }}>
      <form onSubmit={submitLog} className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Location Maintenance Log ({branchCode})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>
            Inspection Category
            <select value={checkType} onChange={(e) => setCheckType(e.target.value as MaintenanceLog["checkType"])} className="pos-select" style={{ width: "100%", marginTop: 4 }}>
              <option value="CLEANLINESS_HYGIENE">Cleanliness & Hygiene</option>
              <option value="PEST_CONTROL">Pest Control</option>
            </select>
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Kitchen floor sanitization, prep counters, or pest control treatment details..."
            className="pos-input"
          />
          <label className="pos-btn pos-btn-outline" style={{ textAlign: "center" }}>
            {photoName ? `Photo: ${photoName}` : "Attach Inspection Photo"}
            <input type="file" accept="image/*" onChange={handlePhotoSelect} style={{ display: "none" }} />
          </label>
          {photoDataUrl && (
            <img src={photoDataUrl} alt="Inspection preview" style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 8, border: "1px solid #e2e8f0" }} />
          )}
          <button type="submit" className="pos-btn pos-btn-accent" style={{ padding: 10 }}>
            Save Maintenance Entry
          </button>
        </div>
      </form>

      <div className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Cleanliness, Hygiene & Pest Control Records</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {branchLogs.map((log) => (
            <div key={log.id} style={{ padding: 12, borderRadius: 10, border: "1px solid #e2e8f0", background: "#f8fafc" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <strong>{log.checkType === "PEST_CONTROL" ? "Pest Control" : "Cleanliness & Hygiene"}</strong>
                <span className="font-mono-num" style={{ fontSize: 11.5, color: "#64748b" }}>
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
              <div style={{ fontSize: 13, color: "#334155", marginTop: 6 }}>{log.notes}</div>
              <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 4 }}>Logged by: {log.loggedBy}</div>
              {log.photoDataUrl && (
                <img src={log.photoDataUrl} alt={log.photoName || "Maintenance"} style={{ marginTop: 8, width: 180, height: 110, objectFit: "cover", borderRadius: 8, border: "1px solid #cbd5e1" }} />
              )}
            </div>
          ))}
          {branchLogs.length === 0 && (
            <div style={{ color: "#64748b", fontSize: 13, padding: 16, textAlign: "center" }}>
              No maintenance or pest control photos logged for {branchCode} yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
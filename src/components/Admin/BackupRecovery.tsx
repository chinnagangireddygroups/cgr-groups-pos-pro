import React from "react";
import { StoreSnapshot } from "../../types";

interface Props {
  store: StoreSnapshot;
  queuedCount: number;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function BackupRecovery({ store, queuedCount, onExport, onImport }: Props) {
  return (
    <div style={{ background: "#fff", padding: 16, borderRadius: 10 }}>
      <h3 style={{ marginTop: 0 }}>Local Backup & PC Transfer</h3>
      <p style={{ fontSize: 13, color: "#4b5563" }}>
        Move snapshots between your counter PC and home PC via JSON export/import without paid cloud subscriptions.
      </p>
      <div style={{ fontSize: 13, marginBottom: 14 }}>
        <div>Brand: <strong>{store.brand}</strong></div>
        <div>Saved Bills: <strong>{store.orders.length}</strong> • Pending Queue: <strong>{queuedCount}</strong></div>
        <div>Last Updated: <strong>{new Date(store.updatedAt).toLocaleString()}</strong></div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button onClick={onExport} style={{ padding: "8px 14px", background: "#111827", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>
          Download JSON Backup
        </button>
        <label style={{ padding: "8px 14px", background: "#b45309", color: "#fff", borderRadius: 6, cursor: "pointer", fontSize: 13 }}>
          Restore / Merge JSON
          <input type="file" accept=".json" onChange={onImport} style={{ display: "none" }} />
        </label>
      </div>
    </div>
  );
}
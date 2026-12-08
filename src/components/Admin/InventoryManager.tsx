import React from "react";

export function InventoryManager() {
  return (
    <div className="pos-card" style={{ padding: 18 }}>
      <h3 style={{ marginTop: 0, fontWeight: 800 }}>Inventory Managed Per Branch</h3>
      <div style={{ fontSize: 13, color: "#64748b" }}>
        Inventory is not shown in the Admin console; branch operations are handled by assigned branch managers.
      </div>
    </div>
  );
}
import React, { useEffect, useState } from "react";
import { StaffUser, StoreSnapshot, UserRole } from "../../types";

interface Props {
  store: StoreSnapshot;
  onSaveSettings: (brand: string, adminPin: string, branchName: string, branchCity: string) => void;
  onSaveStaff: (nextStaff: StaffUser[]) => void;
}

export function SettingsManager({ store, onSaveSettings, onSaveStaff }: Props) {
  const [brand, setBrand] = useState(store.brand);
  const [adminPin, setAdminPin] = useState(store.adminPin);
  const [branchName, setBranchName] = useState("");
  const [branchCity, setBranchCity] = useState("");

  const [staffName, setStaffName] = useState("");
  const [staffRole, setStaffRole] = useState<UserRole>("CASHIER");
  const [staffBranch, setStaffBranch] = useState(store.branches[0]?.code || "CGR-TPT");
  const [staffPin, setStaffPin] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("CASHIER");
  const [editBranch, setEditBranch] = useState(store.branches[0]?.code || "CGR-TPT");
  const [editPin, setEditPin] = useState("");

  useEffect(() => {
    setAdminPin(store.adminPin);
  }, [store.adminPin]);

  function saveGeneral(e: React.FormEvent) {
    e.preventDefault();
    onSaveSettings(brand.trim() || "CGR GROUPS", adminPin.trim() || "9999", branchName.trim(), branchCity.trim());
    setBranchName("");
    setBranchCity("");
  }

  function addOperator(e: React.FormEvent) {
    e.preventDefault();
    if (!staffName.trim() || staffPin.trim().length < 4) return;
    const next: StaffUser = {
      id: `STF-${Date.now().toString().slice(-4)}`,
      name: staffName.trim(),
      role: staffRole,
      pin: staffPin.trim(),
      branchCode: staffBranch
    };
    onSaveStaff([...store.staff, next]);
    setStaffName("");
    setStaffPin("");
  }

  function startEdit(user: StaffUser) {
    setEditingId(user.id);
    setEditName(user.name);
    setEditRole(user.role);
    setEditBranch(user.branchCode || store.branches[0]?.code || "CGR-TPT");
    setEditPin(user.pin);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditPin("");
  }

  function commitEdit(id: string) {
    if (!editName.trim() || editPin.trim().length < 4) return;
    const trimmedPin = editPin.trim();
    const updatedStaff = store.staff.map((s) => {
      if (s.id === id) {
        return {
          ...s,
          name: editName.trim(),
          role: editRole,
          branchCode: editBranch,
          pin: trimmedPin
        };
      }
      if (editRole === "ADMIN" && s.role === "ADMIN") {
        return { ...s, pin: trimmedPin };
      }
      return s;
    });
    onSaveStaff(updatedStaff);
    if (editRole === "ADMIN") {
      setAdminPin(trimmedPin);
      onSaveSettings(brand.trim() || "CGR GROUPS", trimmedPin, "", "");
    }
    setEditingId(null);
  }

  function removeOperator(id: string) {
    if (editingId === id) cancelEdit();
    try {
      const k = "cgr_pos_deleted_staff_ids_v1";
      const raw = window.localStorage.getItem(k);
      const arr = raw ? JSON.parse(raw) : [];
      const set = new Set<string>(Array.isArray(arr) ? arr.map((x) => String(x || "").trim()).filter(Boolean) : []);
      const clean = String(id || "").trim();
      if (clean) set.add(clean);
      window.localStorage.setItem(k, JSON.stringify(Array.from(set)));
    } catch {}
    onSaveStaff(store.staff.filter((s) => s.id !== id));
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr", gap: 16 }}>
      <form onSubmit={saveGeneral} className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Brand, PIN & Outlet Settings</h3>
        <div style={{ display: "grid", gap: 10 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>
            Brand Name
            <input value={brand} onChange={(e) => setBrand(e.target.value)} className="pos-input" style={{ width: "100%", marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>
            Master Admin PIN
            <input value={adminPin} onChange={(e) => setAdminPin(e.target.value)} className="pos-input font-mono-num" style={{ width: "100%", marginTop: 4 }} />
          </label>
          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10, marginTop: 4 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Quick-Add New Outlet</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="Outlet Name" className="pos-input" />
              <input value={branchCity} onChange={(e) => setBranchCity(e.target.value)} placeholder="City" className="pos-input" />
            </div>
          </div>
          <button type="submit" className="pos-btn pos-btn-dark" style={{ padding: 10, marginTop: 4 }}>Save Settings</button>
        </div>
      </form>

      <div className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Staff Operators & Shift PINs</h3>
        <form onSubmit={addOperator} style={{ display: "grid", gridTemplateColumns: "1.3fr 0.9fr 0.9fr 0.8fr auto", gap: 8, marginBottom: 14 }}>
          <input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Operator Name" className="pos-input" />
          <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as UserRole)} className="pos-select">
            <option value="CASHIER">Cashier</option>
            <option value="MANAGER">Manager</option>
            <option value="ADMIN">Admin</option>
          </select>
          <select value={staffBranch} onChange={(e) => setStaffBranch(e.target.value)} className="pos-select font-mono-num">
            {store.branches.map((b) => (
              <option key={b.code} value={b.code}>{b.code}</option>
            ))}
          </select>
          <input value={staffPin} onChange={(e) => setStaffPin(e.target.value)} placeholder="4+ PIN" className="pos-input font-mono-num" />
          <button type="submit" className="pos-btn pos-btn-accent">Add</button>
        </form>

        <div style={{ display: "grid", gap: 8 }}>
          {store.staff.map((u) => {
            const isEditing = editingId === u.id;
            return (
              <div
                key={u.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: `1px solid ${isEditing ? "#ea580c" : "#e2e8f0"}`,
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
                        className="pos-input"
                        style={{ padding: "6px 10px", fontSize: 12.5, minWidth: 150 }}
                      />
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserRole)}
                        className="pos-select"
                        style={{ padding: "6px 8px", fontSize: 12 }}
                      >
                        <option value="CASHIER">CASHIER</option>
                        <option value="MANAGER">MANAGER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                      <select
                        value={editBranch}
                        onChange={(e) => setEditBranch(e.target.value)}
                        className="pos-select font-mono-num"
                        style={{ padding: "6px 8px", fontSize: 12 }}
                      >
                        {store.branches.map((b) => (
                          <option key={b.code} value={b.code}>{b.code}</option>
                        ))}
                      </select>
                      <input
                        value={editPin}
                        onChange={(e) => setEditPin(e.target.value)}
                        placeholder="4+ PIN"
                        className="pos-input font-mono-num"
                        style={{ padding: "6px 10px", fontSize: 12.5, width: 96 }}
                      />
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => commitEdit(u.id)} className="pos-btn pos-btn-accent" style={{ padding: "5px 11px", fontSize: 12 }}>
                        Save
                      </button>
                      <button type="button" onClick={cancelEdit} className="pos-btn pos-btn-outline" style={{ padding: "5px 10px", fontSize: 12 }}>
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <strong>{u.name}</strong>{" "}
                      <span className="font-mono-num" style={{ fontSize: 12, color: "#64748b" }}>
                        • {u.role} • {u.branchCode} • PIN: {u.pin}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => startEdit(u)} className="pos-btn pos-btn-outline" style={{ padding: "4px 10px", fontSize: 12 }}>
                        Edit
                      </button>
                      <button type="button" onClick={() => removeOperator(u.id)} className="pos-btn pos-btn-outline" style={{ padding: "4px 10px", fontSize: 12 }}>
                        Remove
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
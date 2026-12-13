import React, { useState } from "react";
import { BranchInfo, StaffUser } from "../../types";

interface Props {
  branches: BranchInfo[];
  staff: StaffUser[];
  activeBranch: string;
  onSelectBranch: (code: string) => void;
  onAddBranch: (branch: BranchInfo) => void;
  onEditBranch: (branch: BranchInfo) => void;
  onDeleteBranch: (code: string) => void;
  onAddManager: (manager: StaffUser) => void;
  onAssignManager: (branchCode: string, managerId: string) => void;
}

export function BranchManager({
  branches,
  staff,
  activeBranch,
  onSelectBranch,
  onAddBranch,
  onEditBranch,
  onDeleteBranch,
  onAddManager,
  onAssignManager
}: Props) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("Tirupati");
  const [code, setCode] = useState("");
  const [newCgst, setNewCgst] = useState("2.5");
  const [newSgst, setNewSgst] = useState("2.5");

  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCgst, setEditCgst] = useState("2.5");
  const [editSgst, setEditSgst] = useState("2.5");

  const [mgrName, setMgrName] = useState("");
  const [mgrBranch, setMgrBranch] = useState(branches[0]?.code || "CGR-TPT");
  const [mgrPin, setMgrPin] = useState("");

  const managers = staff.filter((s) => s.role === "MANAGER");

  function createBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const finalCode = (code.trim() || `CGR-${city.slice(0, 3) || "OUT"}-${Date.now().toString().slice(-2)}`).toUpperCase();
    const cgstVal = Number.isFinite(Number(newCgst)) ? Math.max(0, Number(newCgst)) : 2.5;
    const sgstVal = Number.isFinite(Number(newSgst)) ? Math.max(0, Number(newSgst)) : 2.5;
    onAddBranch({
      code: finalCode,
      name: name.trim(),
      city: city.trim() || "Local",
      cgstRate: cgstVal,
      sgstRate: sgstVal
    });
    setMgrBranch(finalCode);
    setName("");
    setCode("");
    setNewCgst("2.5");
    setNewSgst("2.5");
  }

  function startEditBranch(b: BranchInfo) {
    setEditingCode(b.code);
    setEditName(b.name || "");
    setEditCity(b.city || "");
    setEditCgst(String(b.cgstRate ?? 2.5));
    setEditSgst(String(b.sgstRate ?? 2.5));
  }

  function saveEditBranch(e: React.FormEvent, original: BranchInfo) {
    e.preventDefault();
    const cgstVal = Number.isFinite(Number(editCgst)) ? Math.max(0, Number(editCgst)) : (original.cgstRate ?? 2.5);
    const sgstVal = Number.isFinite(Number(editSgst)) ? Math.max(0, Number(editSgst)) : (original.sgstRate ?? 2.5);
    onEditBranch({
      ...original,
      name: editName.trim() || original.name,
      city: editCity.trim() || original.city,
      cgstRate: cgstVal,
      sgstRate: sgstVal
    });
    setEditingCode(null);
  }

  function handleDeleteBranchClick(branchCode: string) {
    try {
      const k = "cgr_pos_deleted_branch_codes_v1";
      const raw = window.localStorage.getItem(k);
      const arr = raw ? JSON.parse(raw) : [];
      const set = new Set<string>(Array.isArray(arr) ? arr.map((x) => String(x || "").trim().toUpperCase()).filter(Boolean) : []);
      const clean = String(branchCode || "").trim().toUpperCase();
      if (clean) set.add(clean);
      window.localStorage.setItem(k, JSON.stringify(Array.from(set)));
    } catch {}
    if (editingCode === branchCode) setEditingCode(null);
    onDeleteBranch(branchCode);
  }

  function createManager(e: React.FormEvent) {
    e.preventDefault();
    if (!mgrName.trim() || !mgrPin.trim()) return;
    const targetBranch = mgrBranch || branches[0]?.code || "CGR-TPT";
    const newMgr: StaffUser = {
      id: `STF-MGR-${Date.now().toString().slice(-4)}`,
      name: mgrName.trim(),
      role: "MANAGER",
      pin: mgrPin.trim(),
      branchCode: targetBranch
    };
    onAddManager(newMgr);
    setMgrName("");
    setMgrPin("");
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <form onSubmit={createBranch} className="pos-card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0, fontWeight: 800 }}>Add CGR Branch</h3>
          <div style={{ display: "grid", gap: 10 }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Branch Name (e.g., CGR Groups - Daminedu)" className="pos-input" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="pos-input" />
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Branch Code (e.g., CGR-DMN)" className="pos-input font-mono-num" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#475569" }}>
                CGST (%)
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={newCgst}
                  onChange={(e) => setNewCgst(e.target.value)}
                  className="pos-input font-mono-num"
                  style={{ width: "100%", marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#475569" }}>
                SGST (%)
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={newSgst}
                  onChange={(e) => setNewSgst(e.target.value)}
                  className="pos-input font-mono-num"
                  style={{ width: "100%", marginTop: 4 }}
                />
              </label>
            </div>
            <button type="submit" className="pos-btn pos-btn-dark" style={{ padding: 10 }}>Create Branch</button>
          </div>
        </form>

        <form onSubmit={createManager} className="pos-card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0, fontWeight: 800 }}>Add Branch Manager with PIN</h3>
          <div style={{ display: "grid", gap: 10 }}>
            <input
              value={mgrName}
              onChange={(e) => setMgrName(e.target.value)}
              placeholder="Manager Name (e.g., Karthikeya - Tirupati)"
              className="pos-input"
            />
            <select
              value={mgrBranch}
              onChange={(e) => setMgrBranch(e.target.value)}
              className="pos-select"
            >
              {branches.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
            <input
              type="password"
              value={mgrPin}
              onChange={(e) => setMgrPin(e.target.value)}
              placeholder="Set Manager PIN (e.g., 4321)"
              className="pos-input font-mono-num"
            />
            <button type="submit" className="pos-btn pos-btn-accent" style={{ padding: 10 }}>
              Add Manager & Assign Branch
            </button>
          </div>
        </form>
      </div>

      <div className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>Branches & Assigned Managers ({branches.length})</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {branches.map((b) => {
            const isCurrent = b.code === activeBranch;
            const isEditing = editingCode === b.code;
            const cgstPct = b.cgstRate ?? 2.5;
            const sgstPct = b.sgstRate ?? 2.5;
            const currentMgr =
              managers.find((m) => m.id === b.assignedManagerId) ||
              managers.find((m) => m.branchCode === b.code);
            return (
              <div
                key={b.code}
                style={{
                  display: "grid",
                  gap: 10,
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: `1px solid ${isCurrent ? "#c2410c" : "#e2e8f0"}`,
                  background: isCurrent ? "#fff7ed" : "#f8fafc"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap"
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 14 }}>{b.name}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      <span className="font-mono-num">{b.code}</span> • {b.city} •{" "}
                      <span className="font-mono-num">
                        CGST: {cgstPct}% | SGST: {sgstPct}%
                      </span>
                      {currentMgr ? ` • PIN: ${currentMgr.pin}` : ""}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <select
                      value={currentMgr?.id || ""}
                      onChange={(e) => onAssignManager(b.code, e.target.value)}
                      className="pos-select"
                      style={{ padding: "6px 9px", fontSize: 12 }}
                    >
                      <option value="">Unassigned Manager</option>
                      {managers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.branchCode})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingCode(null) : startEditBranch(b))}
                      className="pos-btn pos-btn-outline"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                    >
                      {isEditing ? "Cancel" : "Edit"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBranchClick(b.code)}
                      className="pos-btn pos-btn-outline"
                      style={{ padding: "6px 10px", fontSize: 12, color: "#b91c1c", borderColor: "#fecaca" }}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectBranch(b.code)}
                      className={isCurrent ? "pos-btn pos-btn-accent" : "pos-btn pos-btn-outline"}
                    >
                      {isCurrent ? "Active" : "Select"}
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <form
                    onSubmit={(e) => saveEditBranch(e, b)}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                      gap: 8,
                      paddingTop: 10,
                      borderTop: "1px dashed #cbd5e1",
                      alignItems: "end"
                    }}
                  >
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: "#475569" }}>
                      Branch Name
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="pos-input"
                        style={{ width: "100%", marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: "#475569" }}>
                      City
                      <input
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        className="pos-input"
                        style={{ width: "100%", marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: "#475569" }}>
                      CGST (%)
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={editCgst}
                        onChange={(e) => setEditCgst(e.target.value)}
                        className="pos-input font-mono-num"
                        style={{ width: "100%", marginTop: 4 }}
                      />
                    </label>
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: "#475569" }}>
                      SGST (%)
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={editSgst}
                        onChange={(e) => setEditSgst(e.target.value)}
                        className="pos-input font-mono-num"
                        style={{ width: "100%", marginTop: 4 }}
                      />
                    </label>
                    <button type="submit" className="pos-btn pos-btn-dark" style={{ padding: "8px 12px" }}>
                      Save Branch
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
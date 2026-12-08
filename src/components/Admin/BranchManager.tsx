import React, { useState } from "react";
import { BranchInfo, StaffUser } from "../../types";

interface Props {
  branches: BranchInfo[];
  staff: StaffUser[];
  activeBranch: string;
  onSelectBranch: (code: string) => void;
  onAddBranch: (branch: BranchInfo) => void;
  onAddManager: (manager: StaffUser) => void;
  onAssignManager: (branchCode: string, managerId: string) => void;
}

export function BranchManager({
  branches,
  staff,
  activeBranch,
  onSelectBranch,
  onAddBranch,
  onAddManager,
  onAssignManager
}: Props) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("Tirupati");
  const [code, setCode] = useState("");

  const [mgrName, setMgrName] = useState("");
  const [mgrBranch, setMgrBranch] = useState(branches[0]?.code || "CGR-TPT");
  const [mgrPin, setMgrPin] = useState("");

  const managers = staff.filter((s) => s.role === "MANAGER");

  function createBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const finalCode = (code.trim() || `CGR-${city.slice(0, 3) || "OUT"}-${Date.now().toString().slice(-2)}`).toUpperCase();
    onAddBranch({ code: finalCode, name: name.trim(), city: city.trim() || "Local" });
    setMgrBranch(finalCode);
    setName("");
    setCode("");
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
            const currentMgr =
              managers.find((m) => m.id === b.assignedManagerId) ||
              managers.find((m) => m.branchCode === b.code);
            return (
              <div
                key={b.code}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: `1px solid ${isCurrent ? "#c2410c" : "#e2e8f0"}`,
                  background: isCurrent ? "#fff7ed" : "#f8fafc",
                  gap: 10,
                  flexWrap: "wrap"
                }}
              >
                <div>
                  <strong style={{ fontSize: 14 }}>{b.name}</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    <span className="font-mono-num">{b.code}</span> • {b.city}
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
                    onClick={() => onSelectBranch(b.code)}
                    className={isCurrent ? "pos-btn pos-btn-accent" : "pos-btn pos-btn-outline"}
                  >
                    {isCurrent ? "Active" : "Select"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
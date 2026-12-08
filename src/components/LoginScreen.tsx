import React, { useEffect, useMemo, useState } from "react";
import { BranchInfo, StaffUser, StoreSnapshot } from "../types";

interface Props {
  store?: StoreSnapshot;
  brand?: string;
  branches?: BranchInfo[];
  staff?: StaffUser[];
  onSuccess?: (user: StaffUser, chosenBranch?: string) => void;
  onLogin?: (user: StaffUser, branchCode: string) => void;
}

export function LoginScreen({ store, brand, branches, staff, onSuccess, onLogin }: Props) {
  const resolvedBrand = store?.brand || brand || "CGR GROUPS";
  const resolvedBranches = store?.branches || branches || [];
  const resolvedStaff = store?.staff || staff || [];
  const resolvedAdminPin = store?.adminPin || "";

  const [role, setRole] = useState<StaffUser["role"]>("ADMIN");
  const [branchCode, setBranchCode] = useState(() => resolvedBranches[0]?.code || "CGR-TPT");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const roleUsers = useMemo(
    () => resolvedStaff.filter((s) => s.role === role),
    [resolvedStaff, role]
  );

  useEffect(() => {
    if (role === "ADMIN") {
      const adminUser = roleUsers[0];
      setSelectedStaffId(adminUser?.id || "");
      setPin("");
      setError("");
      return;
    }

    const branchMatch = roleUsers.find((s) => s.branchCode === branchCode) || roleUsers[0];
    setSelectedStaffId(branchMatch?.id || "");
    if (role === "CASHIER" && branchMatch?.branchCode) {
      setBranchCode(branchMatch.branchCode);
    }
    setPin("");
    setError("");
  }, [role, branchCode]);

  const activeCard = useMemo(
    () => resolvedStaff.find((s) => s.id === selectedStaffId) || roleUsers[0],
    [resolvedStaff, selectedStaffId, roleUsers]
  );

  const isAdmin = role === "ADMIN";
  const isCashierLocked = role === "CASHIER" && Boolean(activeCard?.branchCode);

  function handleStaffChange(nextId: string) {
    setSelectedStaffId(nextId);
    const chosen = resolvedStaff.find((s) => s.id === nextId);
    if (chosen && role === "CASHIER" && chosen.branchCode) {
      setBranchCode(chosen.branchCode);
    }
  }

  function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (isAdmin) {
      const adminUser = activeCard || resolvedStaff.find((s) => s.role === "ADMIN");
      if (!adminUser) {
        setError("No Admin account found.");
        return;
      }
      const ok = adminUser.pin === pin.trim() || (resolvedAdminPin && resolvedAdminPin === pin.trim());
      if (!ok) {
        setError("Incorrect Admin PIN.");
        return;
      }
      if (onSuccess) onSuccess(adminUser, branchCode);
      if (onLogin) onLogin(adminUser, branchCode);
      return;
    }

    const user = activeCard;
    if (!user) {
      setError("No operator found for this role.");
      return;
    }
    if (user.pin !== pin.trim()) {
      setError("Incorrect PIN.");
      return;
    }

    const finalBranch =
      user.role === "CASHIER"
        ? user.branchCode || branchCode
        : branchCode || user.branchCode;

    if (onSuccess) onSuccess(user, finalBranch);
    if (onLogin) onLogin(user, finalBranch);
  }

  const workspaceCards: {
    role: StaffUser["role"];
    title: string;
    subtitle: string;
    badgeBg: string;
    badgeColor: string;
  }[] = [
    {
      role: "CASHIER",
      title: "Cashier",
      subtitle: "POS Counter & Receipts",
      badgeBg: "rgba(234, 88, 12, 0.2)",
      badgeColor: "#fdba74"
    },
    {
      role: "MANAGER",
      title: "Manager",
      subtitle: "Branch Ops & Day Tally",
      badgeBg: "rgba(56, 189, 248, 0.18)",
      badgeColor: "#7dd3fc"
    },
    {
      role: "ADMIN",
      title: "Admin",
      subtitle: "Overall Access & Profit",
      badgeBg: "rgba(168, 85, 247, 0.2)",
      badgeColor: "#d8b4fe"
    }
  ];

  const signInHeading =
    role === "ADMIN" ? "Admin Sign In" : role === "MANAGER" ? "Manager Sign In" : "Cashier Sign In";
  const ctaLabel =
    role === "ADMIN"
      ? "Enter Admin Workspace"
      : role === "MANAGER"
      ? "Enter Manager Workspace"
      : "Enter Cashier Workspace";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#070b14",
        color: "#f8fafc",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "28px 20px"
      }}
    >
      <div style={{ width: "100%", maxWidth: 840 }}>
        <div style={{ textAlign: "center", marginBottom: 26 }}>
          <div
            className="pos-brand-mark"
            style={{
              margin: "0 auto 12px",
              width: 44,
              height: 44,
              borderRadius: 11,
              fontSize: 13
            }}
          >
            CGR
          </div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", color: "#ffffff" }}>
            {resolvedBrand}
          </h1>
          <div style={{ fontSize: 13.5, color: "#94a3b8", marginTop: 4 }}>
            Select a workspace section to continue
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
            marginBottom: 18
          }}
        >
          {workspaceCards.map((card) => {
            const selected = role === card.role;
            return (
              <button
                type="button"
                key={card.role}
                onClick={() => setRole(card.role)}
                style={{
                  textAlign: "left",
                  background: "#111827",
                  border: selected ? "1.5px solid #f8fafc" : "1px solid rgba(148, 163, 184, 0.18)",
                  borderRadius: 14,
                  padding: "18px 20px",
                  cursor: "pointer",
                  color: "#f8fafc",
                  transition: "border-color 0.15s ease, transform 0.15s ease",
                  boxShadow: selected ? "0 10px 28px rgba(0, 0, 0, 0.45)" : "none"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <span
                    className="font-mono-num"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      padding: "3px 8px",
                      borderRadius: 6,
                      background: card.badgeBg,
                      color: card.badgeColor
                    }}
                  >
                    {card.role}
                  </span>
                  <span style={{ fontSize: 12, color: selected ? "#f8fafc" : "#64748b", fontWeight: 600 }}>
                    {selected ? "Selected" : "Open →"}
                  </span>
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>{card.title}</div>
                <div style={{ fontSize: 12.5, color: "#94a3b8" }}>{card.subtitle}</div>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={submitLogin}
          style={{
            background: "#111827",
            border: "1px solid rgba(148, 163, 184, 0.18)",
            borderRadius: 14,
            padding: "22px 24px",
            boxShadow: "0 18px 40px rgba(0, 0, 0, 0.45)"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 17, fontWeight: 800, color: "#ffffff" }}>{signInHeading}</strong>
            <span
              className="font-mono-num"
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: "0.06em",
                padding: "4px 10px",
                borderRadius: 999,
                background: "#0f172a",
                color: "#cbd5e1",
                border: "1px solid #334155"
              }}
            >
              {isAdmin ? "OVERALL ACCESS" : `${role} ACCESS`}
            </span>
          </div>

          {isAdmin ? (
            <div style={{ maxWidth: 360, marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#cbd5e1", marginBottom: 6 }}>
                Admin PIN
              </label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                autoFocus
                className="pos-input font-mono-num"
                style={{
                  width: "100%",
                  background: "#0b1120",
                  color: "#f8fafc",
                  borderColor: "#334155",
                  letterSpacing: "0.2em"
                }}
              />
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: 14,
                marginBottom: 16
              }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#cbd5e1", marginBottom: 6 }}>
                  Branch {isCashierLocked ? "(Locked)" : ""}
                </label>
                <select
                  value={branchCode}
                  disabled={isCashierLocked}
                  onChange={(e) => setBranchCode(e.target.value)}
                  className="pos-select"
                  style={{
                    width: "100%",
                    background: "#0b1120",
                    color: "#f8fafc",
                    borderColor: "#334155",
                    opacity: isCashierLocked ? 0.8 : 1
                  }}
                >
                  {resolvedBranches.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name} ({b.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#cbd5e1", marginBottom: 6 }}>
                  Operator
                </label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => handleStaffChange(e.target.value)}
                  className="pos-select"
                  style={{
                    width: "100%",
                    background: "#0b1120",
                    color: "#f8fafc",
                    borderColor: "#334155"
                  }}
                >
                  {roleUsers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.branchCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#cbd5e1", marginBottom: 6 }}>
                  PIN
                </label>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••"
                  className="pos-input font-mono-num"
                  style={{
                    width: "100%",
                    background: "#0b1120",
                    color: "#f8fafc",
                    borderColor: "#334155",
                    letterSpacing: "0.2em"
                  }}
                />
              </div>
            </div>
          )}

          {error && (
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: "#fca5a5",
                background: "rgba(127, 29, 29, 0.35)",
                border: "1px solid rgba(248, 113, 113, 0.45)",
                padding: "9px 12px",
                borderRadius: 10,
                marginBottom: 16
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="pos-btn pos-btn-accent" style={{ padding: "10px 18px", fontSize: 13.5 }}>
              {ctaLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
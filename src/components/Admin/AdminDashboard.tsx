import React, { useState } from "react";
import { BranchInfo, MenuItem, OrderRecord, StaffUser, StoreSnapshot } from "../../types";
import { AIAgentPanel } from "./AIAgentPanel";
import { BackupRecovery } from "./BackupRecovery";
import { BranchManager } from "./BranchManager";
import { MenuManager } from "./MenuManager";
import { OrdersRegister } from "./OrdersRegister";
import { ReportsView } from "./ReportsView";
import { SettingsManager } from "./SettingsManager";

interface Props {
  store: StoreSnapshot;
  activeBranch: string;
  online: boolean;
  queuedCount: number;
  onSelectBranch: (code: string) => void;
  onAddBranch: (branch: BranchInfo) => void;
  onEditBranch: (branch: BranchInfo) => void;
  onDeleteBranch: (code: string) => void;
  onAddManager: (manager: StaffUser) => void;
  onAssignManager: (branchCode: string, managerId: string) => void;
  onSaveMenu: (next: MenuItem[]) => void;
  onSaveSettings: (brand: string, adminPin: string, branchName: string, branchCity: string) => void;
  onSaveStaff: (nextStaff: StaffUser[]) => void;
  onReprintOrder: (order: OrderRecord) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDeleteOrder?: (order: OrderRecord) => void;
}

type AdminTab = "BRANCH_MENU" | "BRANCHES_MANAGERS" | "ORDERS" | "SALES_PROFIT" | "DIAGNOSTICS" | "BACKUP" | "SETTINGS";

export function AdminDashboard({ store,
  activeBranch,
  online,
  queuedCount,
  onSelectBranch,
  onAddBranch,
  onEditBranch,
  onDeleteBranch,
  onAddManager,
  onAssignManager,
  onSaveMenu,
  onSaveSettings,
  onSaveStaff,
  onReprintOrder,
  onExport,
  onImport, onDeleteOrder }: Props) {
  const [tab, setTab] = useState<AdminTab>("BRANCH_MENU");

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "BRANCH_MENU", label: "Branch-Wise Menu" },
    { id: "BRANCHES_MANAGERS", label: "Branches & Managers" },
    { id: "ORDERS", label: "Branch Orders" },
    { id: "SALES_PROFIT", label: "Sales, Profit & Tallies" },
    { id: "DIAGNOSTICS", label: "Diagnostics" },
    { id: "BACKUP", label: "Backup & Transfer" },
    { id: "SETTINGS", label: "Settings" }
  ];

  return (
    <main style={{ maxWidth: 1320, margin: "0 auto", padding: 18 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="pos-btn"
              style={{
                background: active ? "#0f172a" : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                borderColor: active ? "#0f172a" : "#cbd5e1"
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "BRANCH_MENU" && (
        <MenuManager items={store.menuItems} branches={store.branches} onSaveItems={onSaveMenu} />
      )}
      {tab === "BRANCHES_MANAGERS" && (
        <BranchManager
          branches={store.branches}
          staff={store.staff}
          activeBranch={activeBranch}
          onSelectBranch={onSelectBranch}
          onAddBranch={onAddBranch}
          onEditBranch={onEditBranch}
          onDeleteBranch={onDeleteBranch}
          onAddManager={onAddManager}
          onAssignManager={onAssignManager}
        />
      )}
      {tab === "ORDERS" && (
        <OrdersRegister orders={store.orders} onDeleteOrder={onDeleteOrder} branches={store.branches} onReprint={onReprintOrder} />
      )}
      {tab === "SALES_PROFIT" && (
        <ReportsView
          orders={store.orders}
          expenses={store.expenses}
          tallyReports={store.tallyReports}
          branches={store.branches}
        />
      )}
      {tab === "DIAGNOSTICS" && <AIAgentPanel store={store} online={online} queuedCount={queuedCount} />}
      {tab === "BACKUP" && <BackupRecovery store={store} queuedCount={queuedCount} onExport={onExport} onImport={onImport} />}
      {tab === "SETTINGS" && <SettingsManager store={store} onSaveSettings={onSaveSettings} onSaveStaff={onSaveStaff} />}
    </main>
  );
}
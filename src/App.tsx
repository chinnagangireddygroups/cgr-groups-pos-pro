import { getCloudSyncUrl, setCloudSyncUrl, pullCloudSnapshot, pushCloudSnapshot } from "./services/cloudSync";
if (typeof window !== "undefined") {
  setCloudSyncUrl(getCloudSyncUrl()); }
import React, { useEffect, useRef, useState } from "react";
import { AdminDashboard } from "./components/Admin/AdminDashboard";
import { CashierView } from "./components/CashierPOS/CashierView";
import { Header } from "./components/Header";
import { LoginScreen } from "./components/LoginScreen";
import { ManagerDashboard } from "./components/Manager/ManagerDashboard";
import { ThermalReceiptModal } from "./components/ThermalReceiptModal";
import { getOfflineQueue, loadLocalSnapshot, saveLocalSnapshot, setOfflineQueue } from "./db";
import { BranchInfo, DayTallyReport, ExpenseRecord, MaintenanceLog, MenuItem, OrderRecord, StaffUser, StoreSnapshot } from "./types";

const PC_SERVER_URL = "";

function getServerBaseUrl(): string {
  if (typeof window !== "undefined") {
    try {
      const saved = (window.localStorage.getItem("cgr_server_url") || "").trim().replace(/\/+$/, "");
      if (saved) return /^https?:\/\//i.test(saved) ? saved : `http://${saved}`;
    } catch {}
  }
  return PC_SERVER_URL;
}

function isStaticGitHubPagesWithoutServer(): boolean {
  if (typeof window === "undefined") return false;
  const isGhPages = window.location.hostname.endsWith("github.io");
  if (!isGhPages) return false;
  try {
    const saved = (window.localStorage.getItem("cgr_server_url") || "").trim();
    return !saved;
  } catch {
    return true;
  }
}

function apiUrl(path: string): string { if (path.startsWith('/api') && API_BASE) return API_BASE + path;
if (typeof window !== "undefined") {
const isNativeCapacitor =
  Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
  window.location.protocol === "capacitor:" ||
  (window.location.hostname === "localhost" && window.location.port !== "4000" && window.location.port !== "5173");
if (isNativeCapacitor) {
  return `${getServerBaseUrl()}${path}`;
}
}
return path;
}

const API_BASE = '';
async function loadRepoSnapshotJson() {
  const candidates = [
    new URL(`data.json?v=${Date.now()}`, window.location.href).toString(),
    `./data.json?v=${Date.now()}`,
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && typeof data === "object" && (Array.isArray(data.orders) || Array.isArray(data.menuItems))) {
        return data;
      }
    } catch {}
  }
  return null;
}
const DELETED_ORDERS_STORAGE_KEY = "cgr_deleted_order_keys_v1";

function getOrderKeys(order: any): string[] {
  const keys = [
    String(order?.syncUuid || "").trim(),
    String(order?.invoiceNumber || "").trim(),
    String(order?.invoice_number || "").trim(),
    String(order?.id || "").trim(),
    String(order?.order_id || "").trim(),
  ].filter(Boolean);
  return Array.from(new Set(keys));
}

function loadDeletedOrderKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_ORDERS_STORAGE_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set<string>();
    return new Set<string>(parsed.map((k) => String(k || "").trim()).filter(Boolean));
  } catch {
    return new Set<string>();
  }
}

function saveDeletedOrderKeys(set: Set<string>): void {
  try {
    localStorage.setItem(DELETED_ORDERS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {}
}

function recordDeletedOrderKeys(order: any): Set<string> {
  const set = loadDeletedOrderKeys();
  for (const k of getOrderKeys(order)) {
    set.add(k);
  }
  try {
    localStorage.setItem(DELETED_ORDERS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {}
  return set;
}

const DELETED_STAFF_IDS_KEY = "cgr_pos_deleted_staff_ids_v1";
const DELETED_BRANCH_CODES_KEY = "cgr_pos_deleted_branch_codes_v1";

function loadDeletedIdSet(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set<string>();
    return new Set<string>(parsed.map((x) => String(x || "").trim()).filter(Boolean));
  } catch {
    return new Set<string>();
  }
}

function saveDeletedIdSet(key: string, ids: Set<string>): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch {}
}

function recordDeletedStaffId(id: string): Set<string> {
  const set = loadDeletedIdSet(DELETED_STAFF_IDS_KEY);
  const clean = String(id || "").trim();
  if (clean) set.add(clean);
  saveDeletedIdSet(DELETED_STAFF_IDS_KEY, set);
  return set;
}

function recordDeletedBranchCode(code: string): Set<string> {
  const set = loadDeletedIdSet(DELETED_BRANCH_CODES_KEY);
  const clean = String(code || "").trim().toUpperCase();
  if (clean) set.add(clean);
  saveDeletedIdSet(DELETED_BRANCH_CODES_KEY, set);
  return set;
}
const DELETED_MENU_IDS_KEY = "cgr_pos_deleted_menu_ids_v1";

function loadDeletedMenuIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(DELETED_MENU_IDS_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set<string>();
    return new Set<string>(parsed.map((x) => String(x || "").trim()).filter(Boolean));
  } catch {
    return new Set<string>();
  }
}

function saveDeletedMenuIds(ids: Set<string>): void {
  try {
    window.localStorage.setItem(DELETED_MENU_IDS_KEY, JSON.stringify(Array.from(ids)));
  } catch {}
}
function isOrderDeleted(order: any, deletedSet: Set<string>): boolean {
  if (!order || deletedSet.size === 0) return false;
  return getOrderKeys(order).some((k) => deletedSet.has(k));
}

function mergeRemoteIntoLocal(prev: any, remote: any): any {
  if (!remote || typeof remote !== "object") return prev;
  const deletedKeys = loadDeletedOrderKeys();
  const deletedStaffIds = loadDeletedIdSet(DELETED_STAFF_IDS_KEY);
  if (Array.isArray(remote?.deletedStaffIds)) {
    for (const sid of remote.deletedStaffIds) {
      const cleaned = String(sid || "").trim();
      if (cleaned) deletedStaffIds.add(cleaned);
    }
    saveDeletedIdSet(DELETED_STAFF_IDS_KEY, deletedStaffIds);
  }

  const deletedBranchCodes = loadDeletedIdSet(DELETED_BRANCH_CODES_KEY);
  if (Array.isArray(remote?.deletedBranchCodes)) {
    for (const bc of remote.deletedBranchCodes) {
      const cleaned = String(bc || "").trim().toUpperCase();
      if (cleaned) deletedBranchCodes.add(cleaned);
    }
    saveDeletedIdSet(DELETED_BRANCH_CODES_KEY, deletedBranchCodes);
  }
  if (Array.isArray(remote?.deletedOrderKeys)) {
    for (const rk of remote.deletedOrderKeys) {
      const cleaned = String(rk || "").trim();
      if (cleaned) deletedKeys.add(cleaned);
    }
    saveDeletedOrderKeys(deletedKeys);
  }

  const orderMap = new Map<string, any>();
  const addOrder = (o: any) => {
    if (!o || isOrderDeleted(o, deletedKeys)) return;
    const keys = getOrderKeys(o);
    const primaryKey = keys[0];
    if (!primaryKey) return;
    const matchedKey = keys.find((k) => orderMap.has(k)) || primaryKey;
    const existing = orderMap.get(matchedKey);
    orderMap.set(matchedKey, existing ? { ...existing, ...o } : o);
  };

  for (const o of Array.isArray(prev?.orders) ? prev.orders : []) {
    addOrder(o);
  }
  for (const o of Array.isArray(remote?.orders) ? remote.orders : []) {
    addOrder(o);
  }

    const menuMap = new Map<string, any>();
  for (const m of Array.isArray(prev?.menuItems) ? prev.menuItems : []) {
    const key = String(m?.id || m?.sku || "").trim();
    if (key) menuMap.set(key, m);
  }
    const deletedMenuIds = loadDeletedMenuIds();
  for (const key of Array.from(menuMap.keys())) {
    if (deletedMenuIds.has(key)) {
      menuMap.delete(key);
    }
  }
  for (const m of Array.isArray(remote?.menuItems) ? remote.menuItems : []) {
    const key = String(m?.id || m?.sku || "").trim();
    if (!key || deletedMenuIds.has(key)) continue;
    if (!menuMap.has(key)) {
      menuMap.set(key, m);
    }
  }
  const nextMenuRaw = Array.from(menuMap.values());

  return {
    ...prev,
    ...(remote.brandName ? { brandName: remote.brandName } : {}),
    ...(remote.adminPin ? { adminPin: String(remote.adminPin) } : {}),
    menuItems: normalizeMenuPrices(nextMenuRaw),
    branches: (() => {
      const branchMap = new Map<string, any>();
      for (const b of Array.isArray(prev?.branches) ? prev.branches : []) {
        const code = String(b?.code || "").trim().toUpperCase();
        if (code) branchMap.set(code, b);
      }
            for (const code of Array.from(branchMap.keys())) {
        if (deletedBranchCodes.has(code)) branchMap.delete(code);
      }
            for (const code of Array.from(branchMap.keys())) {
        if (deletedBranchCodes.has(code)) branchMap.delete(code);
      }
      for (const b of Array.isArray(remote?.branches) ? remote.branches : []) {
        const code = String(b?.code || "").trim().toUpperCase();
        if (!code || deletedBranchCodes.has(code)) continue;
        if (!branchMap.has(code)) {
          branchMap.set(code, b);
        }
      }
      const mergedBranches = Array.from(branchMap.values());
      return mergedBranches.length > 0 ? mergedBranches : prev.branches;
    })(),
    staff: (() => {
      const staffMap = new Map<string, any>();
      for (const s of Array.isArray(prev?.staff) ? prev.staff : []) {
        const key = String(s?.id || "").trim();
        if (key) staffMap.set(key, s);
      }
            for (const key of Array.from(staffMap.keys())) {
        if (deletedStaffIds.has(key)) staffMap.delete(key);
      }
            for (const key of Array.from(staffMap.keys())) {
        if (deletedStaffIds.has(key)) staffMap.delete(key);
      }
      for (const s of Array.isArray(remote?.staff) ? remote.staff : []) {
        const key = String(s?.id || "").trim();
        if (!key || deletedStaffIds.has(key)) continue;
        if (!staffMap.has(key)) {
          staffMap.set(key, s);
        }
      }
      const mergedStaff = Array.from(staffMap.values());
      return mergedStaff.length > 0 ? mergedStaff : prev.staff;
    })(),
    orders: Array.from(orderMap.values()),
    expenses: Array.isArray(remote.expenses) ? remote.expenses : prev.expenses,
    tallies: Array.isArray(remote.tallies) ? remote.tallies : prev.tallies,
    maintenanceLogs: Array.isArray(remote.maintenanceLogs) ? remote.maintenanceLogs : prev.maintenanceLogs,
    deletedOrderKeys: Array.from(deletedKeys),
  };
}

function normalizeMenuPrices(items: any[]): any[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    const rawPrice = typeof item?.price === "number" ? item.price : Number(item?.price);
    const safePrice = Number.isFinite(rawPrice) ? rawPrice : 0;
    const explicitBool =
      typeof item?.isVeg === "boolean"
        ? item.isVeg
        : typeof item?.is_veg === "boolean"
        ? item.is_veg
        : typeof item?.veg === "boolean"
        ? item.veg
        : String(item?.name || "").toLowerCase().includes("chicken") ||
          String(item?.name || "").toLowerCase().includes("mutton") ||
          String(item?.name || "").toLowerCase().includes("nati kodi") ||
          String(item?.name || "").toLowerCase().includes("egg") ||
          String(item?.name || "").toLowerCase().includes("fish")
        ? false
        : true;
    const imgUrl =
      String(item?.imageDataUrl || item?.image_data_url || item?.imageUrl || item?.image || "").trim();
    return {
      ...item,
      price: safePrice,
      isVeg: explicitBool,
      veg: explicitBool,
      imageDataUrl: imgUrl,
      image_data_url: imgUrl,
      branches: Array.isArray(item?.branches) ? item.branches : ["CGR-TPT"],
    };
  });
}
export function App() {
  const [store, setStore] = useState<StoreSnapshot>(() => loadLocalSnapshot());
  if (typeof window !== "undefined") {
    (window as any).__CGR_GET_STORE__ = () => store;
    (window as any).__CGR_PUSH_ALL_DEVICES__ = async (snapshot: any) => {
      const rawBase = snapshot && typeof snapshot === "object" ? snapshot : store;
      const mergedDeleted = Array.from(
        new Set<string>([
          ...Array.from(loadDeletedOrderKeys()),
          ...(Array.isArray(rawBase?.deletedOrderKeys)
            ? rawBase.deletedOrderKeys.map((k: any) => String(k || "").trim()).filter(Boolean)
            : []),
        ])
      );
      const deletedSet = new Set<string>(mergedDeleted);
      const target = {
        ...rawBase,
        orders: (Array.isArray(rawBase?.orders) ? rawBase.orders : []).filter((o: any) => !isOrderDeleted(o, deletedSet)),
        deletedOrderKeys: mergedDeleted,
      };
      const saved = await pushCloudSnapshot(target, true);
      return Boolean(saved);
    };
    (window as any).__CGR_PULL_ALL_DEVICES__ = async () => {
      const remote = await pullCloudSnapshot();
      if (!remote || typeof remote !== "object") return false;
      setStore((prev) => {
        const merged = mergeRemoteIntoLocal(prev, remote);
        const normalized = { ...merged, menuItems: normalizeMenuPrices(merged.menuItems || []) };
        saveLocalSnapshot(normalized);
        return normalized;
      });
      return true;
    };
  }  if (typeof window !== "undefined") { }
  const storeRef = useRef<StoreSnapshot>(store);
  storeRef.current = store;

  const [activeUser, setActiveUser] = useState<StaffUser | null>(null);
  const [activeBranch, setActiveBranch] = useState<string>(store.branches[0]?.code || "CGR-TPT");
  const [mode, setMode] = useState<"POS" | "ADMIN">("POS");
  const [online, setOnline] = useState(false);
  const [queuedCount, setQueuedCount] = useState(() => getOfflineQueue().length);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);
  const [banner, setBanner] = useState("");
  const initialSyncDone = useRef(false);

  async function pushFullState(snapshot: StoreSnapshot) {
    try {
      if (!isStaticGitHubPagesWithoutServer()) await fetch(apiUrl("/api/sync"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuItems: snapshot.menuItems,
          staff: snapshot.staff,
          branches: snapshot.branches,
          adminPin: snapshot.adminPin,
          brand: snapshot.brand,
        }),
        signal: AbortSignal.timeout(2500),
      });
    } catch {
      // Offline: localStorage still holds latest state
    }
  }

  async function syncQueue(currentStore: StoreSnapshot): Promise<StoreSnapshot> {
    const queue = getOfflineQueue();
    if (!queue.length) {
      setQueuedCount(0);
      return currentStore;
    }

    const existingInvoices = new Set<string>(
      (currentStore.orders || []).map((o) => String(o.invoiceNumber || "").trim()).filter(Boolean)
    );
    const existingUuids = new Set<string>(
      (currentStore.orders || []).map((o) => String(o.syncUuid || "").trim()).filter(Boolean)
    );

    const remaining: OrderRecord[] = [];
    const mergedOrders = [...currentStore.orders];

    for (const item of queue) {
      const invKey = String(item.invoiceNumber || "").trim();
      const uuidKey = String(item.syncUuid || "").trim();

      try {
        if (isStaticGitHubPagesWithoutServer()) { remaining.push(item); continue; }
      const res = await fetch(apiUrl("/api/orders"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
        if (!res.ok && res.status !== 409) {
          throw new Error(`HTTP ${res.status}`);
        }
        if (uuidKey && !existingUuids.has(uuidKey)) {
          mergedOrders.push(item);
          existingUuids.add(uuidKey);
        }
        if (invKey) existingInvoices.add(invKey);
      } catch {
        remaining.push(item);
      }
    }

    setOfflineQueue(remaining);
    setQueuedCount(remaining.length);
    const updated = { ...currentStore, orders: mergedOrders };
    saveLocalSnapshot(updated);
    return updated;
  }

  useEffect(() => {
    if (!getCloudSyncUrl()) return;

    const runOnlineSync = async () => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      const current = storeRef.current;
      if (!current) return;
      try {
        await pushCloudSnapshot(current, false);
        const remote = await pullCloudSnapshot();
        if (remote && typeof remote === "object") {
          setStore((prev) => {
            const merged = mergeRemoteIntoLocal(prev, remote);
            const normalized = { ...merged, menuItems: normalizeMenuPrices(merged.menuItems || []) };
            saveLocalSnapshot(normalized);
            return normalized;
          });
        }
      } catch {}
    };

    const handleOnline = () => {
      void runOnlineSync();
    };

    window.addEventListener("online", handleOnline);
    const intervalId = window.setInterval(() => {
      if (typeof navigator === "undefined" || navigator.onLine !== false) {
        void runOnlineSync();
      }
    }, 5000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function checkServer() {
      try {
        if (isStaticGitHubPagesWithoutServer()) {
          setOnline(false);
          if (!initialSyncDone.current) {
            initialSyncDone.current = true;
            if (getCloudSyncUrl()) {
              const cloudData = await pullCloudSnapshot();
              const hasCloudState =
                cloudData &&
                typeof cloudData === "object" &&
                (Array.isArray(cloudData.menuItems) ||
                  Array.isArray(cloudData.orders) ||
                  Array.isArray(cloudData.branches) ||
                  Boolean(cloudData.updatedAt));
              if (hasCloudState && active) {
                setOnline(true);
                setStore((prev) => {
                  const merged = mergeRemoteIntoLocal(prev, cloudData);
                  saveLocalSnapshot(merged);
                  return merged;
                });
                return;
              }
            }
            const repoData = await loadRepoSnapshotJson();
            if (repoData && active) {
              setStore((prev) => {
                const merged = mergeRemoteIntoLocal(prev, repoData);
                saveLocalSnapshot(merged);
                return merged;
              });
            }
          }
          return;
        }
        if (isStaticGitHubPagesWithoutServer()) return;
        const res = await fetch(apiUrl("/api/health"), { signal: AbortSignal.timeout(2000) });
        if (!res.ok) throw new Error("offline");
        if (!active) return;
        setOnline(true);

        const curr = storeRef.current;
        const isDesktop =
          typeof window !== "undefined" &&
          (window.location.port === "4000" || window.location.port === "5173");

        // On desktop first connect, push local orders/menu/staff so PostgreSQL gets existing Windows data
        if (isDesktop && !initialSyncDone.current) {
          initialSyncDone.current = true;
          for (const ord of curr.orders || []) {
            if (!isStaticGitHubPagesWithoutServer()) await fetch(apiUrl("/api/orders"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(ord),
            }).catch(() => {});
          }
          await pushFullState(curr);
        }

        const afterQueue = await syncQueue(storeRef.current);

        const syncRes = isStaticGitHubPagesWithoutServer() ? null : await fetch(apiUrl("/api/sync"), { mode: "cors" });
        if (syncRes && syncRes.ok && active) {
          const srv = await syncRes.json();

          setStore((prev) => {
            const base = afterQueue || prev;
            const defaultBranches = base.branches.map((b) => b.code);

            const nextMenu: MenuItem[] = Array.isArray(srv?.menuItems)
              ? srv.menuItems
                  .filter((m: any) => m.is_active !== false && m.isActive !== false)
                  .map((m: any) => {
                    const existing = base.menuItems.find((x) => x.id === String(m.sku || m.id));
                    return {
                      id: String(m.sku || m.id),
                      name: String(m.name),
                      category: String(m.category || "General"),
                      price: Number(m.price || 0),
                      gstRate: existing?.gstRate ?? 5,
                      isVeg: Boolean(m.isVeg ?? m.is_veg ?? true),
                      branchCodes: existing?.branchCodes?.length ? existing.branchCodes : defaultBranches,
                      imageDataUrl: m.imageDataUrl ?? m.image_data_url ?? existing?.imageDataUrl ?? "",
                    };
                  })
              : base.menuItems;

            const nextStaff: StaffUser[] =
              Array.isArray(srv?.staff) && srv.staff.length > 0
                ? srv.staff.map((s: any) => ({
                    id: String(s.id),
                    name: String(s.name),
                    role: s.role,
                    pin: String(s.pin),
                    branchCode: String(s.branchCode || s.branch_code || "CGR-TPT"),
                  }))
                : base.staff;

            const adminUser = nextStaff.find((s) => s.role === "ADMIN");
            const nextAdminPin = srv?.adminPin || adminUser?.pin || base.adminPin;

            const orderMap = new Map<string, OrderRecord>(
              (base.orders || []).map((o) => [String(o.invoiceNumber || o.syncUuid), o])
            );

            for (const o of Array.isArray(srv?.orders) ? srv.orders : []) {
              const inv = String(o.invoiceNumber || "").trim();
              if (!inv) continue;
              if (!orderMap.has(inv)) {
                const grandTotal = Number(o.grandTotal || 0);
                const subtotal = Number(o.subtotal || grandTotal);
                const tax = Number(o.tax || 0);
                const modeVal = (o.paymentMode || "CASH") as OrderRecord["paymentMode"];
                orderMap.set(inv, {
                  syncUuid: inv,
                  invoiceNumber: inv,
                  branchCode: String(o.branchCode || "CGR-TPT"),
                  cashierName: "Staff",
                  orderType: "DINE_IN",
                  tableOrToken: "-",
                  discount: 0,
                  paymentMode: modeVal,
                  paymentSplit: {
                    cash: modeVal === "CASH" ? grandTotal : 0,
                    upi: modeVal === "UPI" ? grandTotal : 0,
                    card: modeVal === "CARD" ? grandTotal : 0,
                  },
                  subtotal,
                  cgst: Number((tax / 2).toFixed(2)),
                  sgst: Number((tax / 2).toFixed(2)),
                  grandTotal,
                  lines: Array.isArray(o.lines)
                    ? o.lines.map((l: any, idx: number) => ({
                        quantity: Number(l.quantity || 1),
                        item: {
                          id: String(l.id || idx),
                          name: String(l.name || "Item"),
                          category: "Menu",
                          price: Number(l.price || 0),
                          gstRate: 5,
                          isVeg: true,
                          branchCodes: defaultBranches,
                        },
                      }))
                    : [],
                  createdAt: o.createdAt || new Date().toISOString(),
                });
              }
            }

            const merged: StoreSnapshot = {
              ...base,
              adminPin: nextAdminPin,
              menuItems: nextMenu.length > 0 ? nextMenu : base.menuItems,
              staff: nextStaff,
              orders: Array.from(orderMap.values()),
            };
            const normalizedMerged = { ...merged, menuItems: normalizeMenuPrices(merged.menuItems || []) }; saveLocalSnapshot(normalizedMerged);
            return normalizedMerged;
          });
        }
      } catch {
        if (active) {
          setOnline(false);
          if (!initialSyncDone.current) {
            initialSyncDone.current = true;
            const repoData = await loadRepoSnapshotJson();
            if (repoData) {
              setStore((prev) => {
                const merged = {
                  ...prev,
                  ...(repoData.brandName ? { brandName: repoData.brandName } : {}),
                  ...(repoData.adminPin ? { adminPin: repoData.adminPin } : {}),
                  menuItems: Array.isArray(repoData.menuItems) && repoData.menuItems.length ? normalizeMenuPrices(repoData.menuItems) : normalizeMenuPrices(prev.menuItems),
                  branches: Array.isArray(repoData.branches) && repoData.branches.length ? repoData.branches : prev.branches,
                  staff: Array.isArray(repoData.staff) && repoData.staff.length ? repoData.staff : prev.staff,
                  orders: Array.isArray(repoData.orders) && repoData.orders.length ? repoData.orders : prev.orders,
                  expenses: Array.isArray(repoData.expenses) ? repoData.expenses : prev.expenses,
                  tallies: Array.isArray((repoData as any).tallies) ? (repoData as any).tallies : (prev as any).tallies,
                  maintenanceLogs: Array.isArray(repoData.maintenanceLogs) ? repoData.maintenanceLogs : prev.maintenanceLogs,
                };
                const normalizedMerged = { ...merged, menuItems: normalizeMenuPrices(merged.menuItems || []) }; saveLocalSnapshot(normalizedMerged);
                return normalizedMerged;
              });
            }
          }
        }
      }
    }

    checkServer();
    const timer = setInterval(checkServer, 3500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  function updateAndSync(updated: StoreSnapshot, msg?: string) {
    saveLocalSnapshot(updated);
    setStore(updated);
    if (msg) setBanner(msg);
    void pushFullState(updated);
  }

  function normalizeDailyOrderSequences(orders: any[]): any[] {
  if (!Array.isArray(orders) || orders.length === 0) return [];
  const parsed = orders.map((o, idx) => {
    const inv = String(o?.invoiceNumber || o?.invoice_number || "").trim();
    const branch = String(o?.branchCode || o?.branch_code || "CGR-TPT").trim();
    const dateMatch = inv.match(/-(\d{8})-#/) || String(o?.createdAt || "").slice(0, 10).match(/(\d{4})-(\d{2})-(\d{2})/);
    const compactDate = dateMatch
      ? (dateMatch.length === 2 ? dateMatch[1] : `${dateMatch[1]}${dateMatch[2]}${dateMatch[3]}`)
      : "";
    const hashMatch = inv.match(/#(\d+)/);
    const seqNum = hashMatch && hashMatch[1] ? parseInt(hashMatch[1], 10) : null;
    const createdTs = Date.parse(String(o?.createdAt || "")) || 0;
    return { o, idx, inv, branch, compactDate, seqNum, createdTs };
  });

  const usedByDay = new Map<string, Set<number>>();
  const getUsedSet = (key: string) => {
    let set = usedByDay.get(key);
    if (!set) {
      set = new Set<number>();
      usedByDay.set(key, set);
    }
    return set;
  };

  const sortedIndices = parsed
    .map((_, i) => i)
    .sort((a, b) => (parsed[a].createdTs - parsed[b].createdTs) || (parsed[a].idx - parsed[b].idx));

  for (const i of sortedIndices) {
    const item = parsed[i];
    if (!item.branch || !item.compactDate || !item.seqNum || item.seqNum <= 0) continue;
    const dayKey = `${item.branch}__${item.compactDate}`;
    const used = getUsedSet(dayKey);
    if (!used.has(item.seqNum)) {
      used.add(item.seqNum);
      item.o = { ...item.o, assignedSeq: item.seqNum };
    } else {
      item.o = { ...item.o, assignedSeq: null };
    }
  }

  for (const i of sortedIndices) {
    const item = parsed[i];
    if (!item.branch || !item.compactDate) continue;
    if (item.o.assignedSeq && item.o.assignedSeq > 0) continue;
    const dayKey = `${item.branch}__${item.compactDate}`;
    const used = getUsedSet(dayKey);
    let nextSeq = 1;
    while (used.has(nextSeq)) nextSeq += 1;
    used.add(nextSeq);
    const padded = String(nextSeq).padStart(3, "0");
    const nextInvoice = `${item.branch}-${item.compactDate}-#${nextSeq} (${padded})`;
    item.o = {
      ...item.o,
      invoiceNumber: nextInvoice,
      assignedSeq: nextSeq,
    };
  }

  return parsed.map((entry) => {
    const { assignedSeq: _drop, ...cleanOrder } = entry.o || {};
    return cleanOrder;
  });
}

async function handleOrderSaved(record: OrderRecord) {
    const seededStore: StoreSnapshot = { ...store, orders: normalizeDailyOrderSequences([...store.orders, record]) };
    const seededRecord =
      seededStore.orders.find((o) => o.syncUuid && o.syncUuid === record.syncUuid) || record;
    saveLocalSnapshot(seededStore);
    setStore(seededStore);
    setReceiptOrder(seededRecord);

    if (isStaticGitHubPagesWithoutServer() && getCloudSyncUrl() && (typeof navigator === "undefined" || navigator.onLine !== false)) {
      try {
        const remote = await pullCloudSnapshot();
        if (remote && typeof remote === "object") {
          const reconciled = mergeRemoteIntoLocal(seededStore, remote) as StoreSnapshot;
          const finalRecord =
            reconciled.orders.find((o) => o.syncUuid && o.syncUuid === record.syncUuid) || seededRecord;
          saveLocalSnapshot(reconciled);
          setStore(reconciled);
          setReceiptOrder(finalRecord);
          await pushCloudSnapshot(reconciled, false);
          setBanner(`Saved ${finalRecord.invoiceNumber} (₹${Number(finalRecord.grandTotal || 0).toFixed(2)})`);
          return;
        }
      } catch {}
    }

    try {
      if (isStaticGitHubPagesWithoutServer()) return;
      const res = await fetch(apiUrl("/api/orders"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      if (!res.ok) throw new Error("server error");
      setOnline(true);
      setBanner(`Saved ${record.invoiceNumber} (₹${record.grandTotal.toFixed(2)})`);
    } catch {
      const q = [...getOfflineQueue(), record];
      setOfflineQueue(q);
      setQueuedCount(q.length);
      setOnline(false);
      setBanner(`Queued offline: ${record.invoiceNumber} (₹${record.grandTotal.toFixed(2)})`);
    }
  }

  function handleUndoOrder(target: OrderRecord) {
    const updated = { ...store, orders: store.orders.filter((o) => o.syncUuid !== target.syncUuid) };
    saveLocalSnapshot(updated);
    setStore(updated);
    setReceiptOrder(null);
    setBanner(`Reverted ${target.invoiceNumber}.`);
  }

  function handleDeleteOrder(target: OrderRecord) {
    const deletedSet = recordDeletedOrderKeys(target);
    const nextQueue = getOfflineQueue().filter((item: any) => !isOrderDeleted(item?.order || item, deletedSet));
    setOfflineQueue(nextQueue);

    setStore((prev) => {
      const updated: StoreSnapshot = {
        ...prev,
        orders: (prev.orders || []).filter((o) => !isOrderDeleted(o, deletedSet)),
        deletedOrderKeys: Array.from(deletedSet),
      };
      saveLocalSnapshot(updated);
      if (getCloudSyncUrl() && (typeof navigator === "undefined" || navigator.onLine !== false)) {
        void pushCloudSnapshot(updated, true);
      }
      return updated;
    });
    setBanner(`Deleted bill ${target.invoiceNumber}.`);
  }

  function handleSaveMenu(nextItems: MenuItem[]) {
    updateAndSync({ ...store, menuItems: nextItems }, "Branch menu updated.");
  }

  function handleAddExpense(exp: ExpenseRecord) {
    const updated = { ...store, expenses: [...store.expenses, exp] };
    saveLocalSnapshot(updated);
    setStore(updated);
    setBanner(`Expense logged: ${exp.title} (₹${exp.amount.toFixed(2)})`);
  }

  function handleAddMaintenance(log: MaintenanceLog) {
    const updated = { ...store, maintenanceLogs: [...store.maintenanceLogs, log] };
    saveLocalSnapshot(updated);
    setStore(updated);
    setBanner(`Maintenance log saved for ${log.branchCode}.`);
  }

  function handleApproveTally(report: DayTallyReport) {
    const updated = { ...store, tallyReports: [...store.tallyReports, report] };
    saveLocalSnapshot(updated);
    setStore(updated);
    setBanner(`Day tally for ${report.branchCode} (${report.dateKey}) approved by manager and sent to Admin.`);
  }

  function handleAddBranch(branch: BranchInfo) {
    const normalizedBranch: BranchInfo = {
      ...branch,
      cgstRate: branch.cgstRate ?? 2.5,
      sgstRate: branch.sgstRate ?? 2.5
    };
    const updated = { ...store, branches: [...store.branches, normalizedBranch] };
    setActiveBranch(normalizedBranch.code);
    updateAndSync(updated, `Created branch ${normalizedBranch.code}.`);
  }

  function handleEditBranch(branch: BranchInfo) {
    const cleanCode = String(branch.code || "").trim().toUpperCase();
    const updatedBranches = store.branches.map((b) =>
      String(b.code || "").trim().toUpperCase() === cleanCode
        ? {
            ...b,
            name: branch.name,
            city: branch.city,
            cgstRate: branch.cgstRate ?? b.cgstRate ?? 2.5,
            sgstRate: branch.sgstRate ?? b.sgstRate ?? 2.5
          }
        : b
    );
    updateAndSync(
      { ...store, branches: updatedBranches },
      `Updated branch ${cleanCode} (CGST ${branch.cgstRate ?? 2.5}%, SGST ${branch.sgstRate ?? 2.5}%).`
    );
  }

  function handleDeleteBranch(branchCode: string) {
    const cleanCode = String(branchCode || "").trim().toUpperCase();
    if (!cleanCode) return;
    try {
      const k = "cgr_pos_deleted_branch_codes_v1";
      const raw = window.localStorage.getItem(k);
      const arr = raw ? JSON.parse(raw) : [];
      const set = new Set<string>(Array.isArray(arr) ? arr.map((x) => String(x || "").trim().toUpperCase()).filter(Boolean) : []);
      set.add(cleanCode);
      window.localStorage.setItem(k, JSON.stringify(Array.from(set)));
    } catch {}
    const remaining = store.branches.filter((b) => String(b.code || "").trim().toUpperCase() !== cleanCode);
    const nextBranches = remaining.length > 0 ? remaining : store.branches;
    if (activeBranch.toUpperCase() === cleanCode && nextBranches[0]) {
      setActiveBranch(nextBranches[0].code);
    }
    updateAndSync({ ...store, branches: nextBranches }, `Deleted branch ${cleanCode}.`);
  }

  function handleAddManager(manager: StaffUser) {
    const nextBranches = store.branches.map((b) =>
      b.code === manager.branchCode ? { ...b, assignedManagerId: manager.id } : b
    );
    updateAndSync(
      { ...store, staff: [...store.staff, manager], branches: nextBranches },
      `Added manager ${manager.name} for ${manager.branchCode}.`
    );
  }

  function handleAssignManager(branchCode: string, managerId: string) {
    const nextBranches = store.branches.map((b) =>
      b.code === branchCode ? { ...b, assignedManagerId: managerId || undefined } : b
    );
    const nextStaff = managerId
      ? store.staff.map((s) => (s.id === managerId ? { ...s, branchCode } : s))
      : store.staff;
    updateAndSync(
      { ...store, branches: nextBranches, staff: nextStaff },
      `Updated manager assignment for ${branchCode}.`
    );
  }

  function handleSaveSettings(brand: string, adminPin: string, branchName: string, branchCity: string) {
    const nextBranches = branchName
      ? [...store.branches, { code: `CGR-${Date.now().toString().slice(-3)}`, name: branchName, city: branchCity || "Local" }]
      : store.branches;
    const trimmedPin = adminPin.trim();
    const nextStaff = trimmedPin
      ? store.staff.map((s) => (s.role === "ADMIN" ? { ...s, pin: trimmedPin } : s))
      : store.staff;
    updateAndSync(
      { ...store, brand, adminPin: trimmedPin || store.adminPin, staff: nextStaff, branches: nextBranches },
      "Settings saved."
    );
  }

  function handleSaveStaff(nextStaff: StaffUser[]) {
    updateAndSync({ ...store, staff: nextStaff }, "Staff list updated.");
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cgr-groups-transfer-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}")) as StoreSnapshot;
        const existingMap = new Map(store.orders.map((o) => [o.syncUuid, o]));
        for (const ord of parsed.orders || []) {
          if (ord.syncUuid) existingMap.set(ord.syncUuid, ord);
        }
        const merged: StoreSnapshot = { ...store, ...parsed, orders: Array.from(existingMap.values()) };
        updateAndSync(merged, "Transfer file imported.");
        if (!isStaticGitHubPagesWithoutServer()) await fetch(apiUrl("/api/transfer/import"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged),
        }).catch(() => {});
      } catch {
        setBanner("Invalid transfer JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  if (!activeUser) {
    return (
      <LoginScreen
        store={store}
        onSuccess={(user, chosenBranch) => {
          setActiveUser(user);
          const resolvedBranch = chosenBranch || user.branchCode || store.branches[0]?.code || "CGR-TPT";
          setActiveBranch(resolvedBranch);
          setMode(user.role === "ADMIN" ? "ADMIN" : "POS");
        }}
      />
    );
  }

  return (
    <div className="pos-shell">
      <Header
        brand={store.brand}
        branchCode={activeBranch}
        activeUser={activeUser}
        mode={mode}
        online={online}
        queuedCount={queuedCount}
        billsCount={store.orders.length}
        onSwitchMode={(next) => setMode(next)}
        onExport={exportJson}
        onImport={importJson}
        onLockShift={() => {
          setActiveUser(null);
          setMode("POS");
        }}
      />

      {banner && (
        <div style={{ background: "#fff7ed", color: "#9a3412", borderBottom: "1px solid #fed7aa", padding: "8px 16px", fontSize: 12.5, fontWeight: 600 }}>
          {banner}
        </div>
      )}

      {activeUser.role === "CASHIER" && (
        <CashierView
          menuItems={store.menuItems}
          branchCode={activeBranch}
          branchInfo={store.branches.find((b) => b.code === activeBranch)}
          cashierName={activeUser.name}
          existingOrders={store.orders}
          staff={store.staff}
          adminPin={store.adminPin}
          onOrderSaved={handleOrderSaved}
        />
      )}

      {activeUser.role === "MANAGER" && (
        <ManagerDashboard
          store={store}
          branchCode={activeUser.branchCode}
          managerName={activeUser.name}
          onSaveMenu={handleSaveMenu}
          onAddExpense={handleAddExpense}
          onAddMaintenance={handleAddMaintenance}
          onApproveTally={handleApproveTally}
          onSaveStaff={handleSaveStaff}
        />
      )}

      {activeUser.role === "ADMIN" && (
        <AdminDashboard
          onDeleteOrder={handleDeleteOrder}
          store={store}
          activeBranch={activeBranch}
          online={online}
          queuedCount={queuedCount}
          onSelectBranch={(code) => {
            setActiveBranch(code);
            setBanner(`Switched active outlet to ${code}.`);
          }}
          onAddBranch={handleAddBranch}
          onEditBranch={handleEditBranch}
          onDeleteBranch={handleDeleteBranch}
          onAddManager={handleAddManager}
          onAssignManager={handleAssignManager}
          onSaveMenu={handleSaveMenu}
          onSaveSettings={handleSaveSettings}
          onSaveStaff={handleSaveStaff}
          onReprintOrder={(ord) => setReceiptOrder(ord)}
          onExport={exportJson}
          onImport={importJson}
        />
      )}

      <ThermalReceiptModal
        brand={store.brand}
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
        onUndo={handleUndoOrder}
      />
    </div>
  );
}

export default App;

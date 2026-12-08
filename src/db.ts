import { DEFAULT_STORE } from "./data/defaultData";
import { OrderRecord, StoreSnapshot } from "./types";

const SNAPSHOT_KEY = "cgr_groups_pos_snapshot_v2";
const QUEUE_KEY = "cgr_groups_pos_offline_queue_v2";

export function loadLocalSnapshot(): StoreSnapshot {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
    return {
      ...DEFAULT_STORE,
      ...parsed,
      branches: parsed.branches?.length ? parsed.branches : DEFAULT_STORE.branches,
      staff: parsed.staff?.length ? parsed.staff : DEFAULT_STORE.staff,
      menuItems: (parsed.menuItems?.length ? parsed.menuItems : DEFAULT_STORE.menuItems).map((m) => ({
        ...m,
        branchCodes: m.branchCodes?.length ? m.branchCodes : DEFAULT_STORE.branches.map((b) => b.code)
      })),
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      maintenanceLogs: Array.isArray(parsed.maintenanceLogs) ? parsed.maintenanceLogs : [],
      tallyReports: Array.isArray(parsed.tallyReports) ? parsed.tallyReports : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : []
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export function saveLocalSnapshot(snapshot: StoreSnapshot): void {
  try {
    const next: StoreSnapshot = { ...snapshot, updatedAt: new Date().toISOString() };
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOfflineQueue(): OrderRecord[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setOfflineQueue(queue: OrderRecord[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}
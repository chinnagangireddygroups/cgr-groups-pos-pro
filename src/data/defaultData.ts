import { StoreSnapshot } from "../types";

export const DEFAULT_STORE: StoreSnapshot = {
  brand: "CGR GROUPS",
  updatedAt: new Date().toISOString(),
  adminPin: "9999",
  branches: [
    { code: "CGR-TPT", name: "CGR Groups - Tirupati Kitchen", city: "Tirupati", assignedManagerId: "STF-MGR-1" },
    { code: "CGR-BLR", name: "CGR Groups - Bengaluru Hub", city: "Bengaluru", assignedManagerId: "STF-MGR-2" }
  ],
  staff: [
    { id: "STF-CSH-1", name: "Counter Cashier 1", role: "CASHIER", pin: "1111", branchCode: "CGR-TPT" },
    { id: "STF-CSH-2", name: "Counter Cashier 2", role: "CASHIER", pin: "2222", branchCode: "CGR-BLR" },
    { id: "STF-MGR-1", name: "Tirupati Branch Manager", role: "MANAGER", pin: "1234", branchCode: "CGR-TPT" },
    { id: "STF-MGR-2", name: "Bengaluru Branch Manager", role: "MANAGER", pin: "5678", branchCode: "CGR-BLR" },
    { id: "STF-ADM-1", name: "CGR Founder / Admin", role: "ADMIN", pin: "9999", branchCode: "CGR-TPT" }
  ],
  menuItems: [
    { id: "TIF01", name: "Ghee Podi Idli (2 Pcs)", category: "South Indian Tiffins", price: 75, gstRate: 5, isVeg: true, branchCodes: ["CGR-TPT", "CGR-BLR"] },
    { id: "TIF02", name: "Ghee Karam Dosa", category: "South Indian Tiffins", price: 95, gstRate: 5, isVeg: true, branchCodes: ["CGR-TPT", "CGR-BLR"] },
    { id: "TIF03", name: "Ghee Ven Pongal", category: "South Indian Tiffins", price: 85, gstRate: 5, isVeg: true, branchCodes: ["CGR-TPT"] },
    { id: "BIR01", name: "Nati Kodi Fry Piece Biryani", category: "Biryani & Rice", price: 260, gstRate: 5, isVeg: false, branchCodes: ["CGR-TPT", "CGR-BLR"] },
    { id: "BEV01", name: "Filter Coffee", category: "Beverages & Coffee", price: 40, gstRate: 5, isVeg: true, branchCodes: ["CGR-TPT", "CGR-BLR"] }
  ],
  expenses: [],
  maintenanceLogs: [],
  tallyReports: [],
  orders: []
};
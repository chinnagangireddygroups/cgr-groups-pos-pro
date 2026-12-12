import React, { useMemo, useState } from "react";
import { CartLine, MenuItem, OrderRecord, PaymentSplit, StaffUser } from "../../types";
import { BillSummary } from "./BillSummary";
import { MenuGrid } from "./MenuGrid";
import { PaymentModal } from "./PaymentModal";

interface Props {
  menuItems: MenuItem[];
  branchCode: string;
  cashierName: string;
  existingOrders?: OrderRecord[];
  staff?: StaffUser[];
  adminPin?: string;
  onOrderSaved: (record: OrderRecord) => void;
}

function getTakeawayDeliveryCharge(itemCount: number): number {
  if (itemCount <= 0) return 0;
  if (itemCount <= 2) return 10;
  if (itemCount <= 5) return 15;
  return 20;
}

export function CashierView({
  menuItems,
  branchCode,
  cashierName,
  existingOrders = [],
  staff = [],
  adminPin = "",
  onOrderSaved
}: Props) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderRecord["orderType"]>("DINE_IN");
  const [tableOrToken, setTableOrToken] = useState("T-01");
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState<"FLAT" | "PERCENT">("FLAT");
  const [payOpen, setPayOpen] = useState(false);

  function addItem(item: MenuItem) {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx === -1) return [...prev, { item, quantity: 1 }];
      const copy = [...prev];
      copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
      return copy;
    });
  }

  function updateQty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  const totals = useMemo(() => {
    const totalItems = cart.reduce((sum, c) => sum + c.quantity, 0);
    const rawSubtotal = cart.reduce((sum, c) => sum + c.item.price * c.quantity, 0);
    const deliveryCharge = orderType === "TAKEAWAY" ? getTakeawayDeliveryCharge(totalItems) : 0;
    const rawDiscount =
      discountType === "PERCENT"
        ? (rawSubtotal * Math.min(Math.max(0, discount), 100)) / 100
        : Math.max(0, discount);
    const cleanDiscount = Math.min(rawDiscount, rawSubtotal);
    const taxable = Math.max(0, rawSubtotal - cleanDiscount);
    const taxTotal = cart.reduce((sum, c) => {
      const lineBase = c.item.price * c.quantity;
      const ratio = rawSubtotal > 0 ? lineBase / rawSubtotal : 0;
      const netLine = Math.max(0, lineBase - cleanDiscount * ratio);
      return sum + (netLine * (c.item.gstRate || 5)) / 100;
    }, 0);
    const cgst = Number((taxTotal / 2).toFixed(2));
    const sgst = Number((taxTotal / 2).toFixed(2));
    const grandTotal = Number((taxable + deliveryCharge + cgst + sgst).toFixed(2));
    return {
      subtotal: Number(rawSubtotal.toFixed(2)),
      deliveryCharge: Number(deliveryCharge.toFixed(2)),
      discount: Number(cleanDiscount.toFixed(2)),
      cgst,
      sgst,
      grandTotal
    };
  }, [cart, discount, discountType, orderType]);

  function getDeviceToken(): string {
    try {
      const key = "cgr_device_tag";
      const existing = String(localStorage.getItem(key) || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 8);
      if (existing) return existing;
      const generated = `D${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
      localStorage.setItem(key, generated);
      return generated;
    } catch {
      return "DEV";
    }
  }

  function getEmployeeToken(name: string): string {
    const cleaned = String(name || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 14);
    return cleaned || "STAFF";
  }

  function formatInvoiceCode(
    bCode: string,
    compactDate: string,
    deviceToken: string,
    empToken: string,
    num: number
  ): string {
    const padded = String(num).padStart(3, "0");
    return `${bCode}-${compactDate}-${deviceToken}-${empToken}-#${num} (${padded})`;
  }

  function getNextDailyOrderNo(dateIso: string, deviceToken: string, empToken: string): number {
    const dayKey = dateIso.slice(0, 10);
    const compactDate = dayKey.replace(/-/g, "");
    const usedNumbers = new Set<number>();

    const extractSeqFromInvoice = (inv: string): number | null => {
      const hashMatch = inv.match(/#(\d+)/);
      if (hashMatch && hashMatch[1]) {
        const n = parseInt(hashMatch[1], 10);
        if (Number.isFinite(n) && n > 0) return n;
      }
      const parenMatch = inv.match(/\((\d+)\)\s*$/);
      if (parenMatch && parenMatch[1]) {
        const n = parseInt(parenMatch[1], 10);
        if (Number.isFinite(n) && n > 0) return n;
      }
      return null;
    };

    for (const o of Array.isArray(existingOrders) ? existingOrders : []) {
      const oBranch = String((o as any)?.branchCode || (o as any)?.branch_code || "CGR-TPT").trim();
      const inv = String((o as any)?.invoiceNumber || (o as any)?.invoice_number || "").trim();
      const created = String((o as any)?.createdAt || "");
      const matchesDay = created.startsWith(dayKey) || inv.includes(`-${compactDate}-`);
      const oEmp = getEmployeeToken(String((o as any)?.cashierName || (o as any)?.cashier_name || ""));
      const matchesActor =
        inv.includes(`-${deviceToken}-${empToken}-`) ||
        inv.includes(`-${empToken}-`) ||
        oEmp === empToken;
      if (oBranch === branchCode && matchesDay && matchesActor) {
        const seqNum = extractSeqFromInvoice(inv);
        if (seqNum) usedNumbers.add(seqNum);
      }
    }

    try {
      const rawDeleted = localStorage.getItem("cgr_deleted_order_keys_v1");
      if (rawDeleted) {
        const parsed = JSON.parse(rawDeleted);
        if (Array.isArray(parsed)) {
          for (const key of parsed) {
            const s = String(key || "").trim();
            if (s.startsWith(`${branchCode}-${compactDate}-`)) {
              const seqNum = extractSeqFromInvoice(s);
              if (seqNum) usedNumbers.add(seqNum);
            }
          }
        }
      }
    } catch {}

    let nextNo = 1;
    for (const n of usedNumbers) {
      if (n >= nextNo) nextNo = n + 1;
    }

    const existingInvoices = new Set(
      (Array.isArray(existingOrders) ? existingOrders : []).map((o: any) =>
        String(o?.invoiceNumber || o?.invoice_number || "").trim()
      )
    );
    while (existingInvoices.has(formatInvoiceCode(branchCode, compactDate, deviceToken, empToken, nextNo))) {
      nextNo += 1;
    }

    return nextNo;
  }

    function handleConfirmPayment(
      paymentMode: OrderRecord["paymentMode"],
      paymentSplit: PaymentSplit,
      _shouldPrint: boolean,
      settledTotal?: number
    ) {
      const now = new Date();
      const deviceToken = getDeviceToken();
      const empToken = getEmployeeToken(cashierName);
      const compactDay = now.toISOString().slice(0, 10).replace(/-/g, "");
      const orderNo = getNextDailyOrderNo(now.toISOString(), deviceToken, empToken);
      const seq = String(orderNo).padStart(3, "0");
      const finalTotal = typeof settledTotal === "number" ? settledTotal : Math.round(totals.grandTotal);
      const roundOff = Number((finalTotal - totals.grandTotal).toFixed(2));
      const record: OrderRecord = {
        syncUuid:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `uuid--`,
        invoiceNumber: formatInvoiceCode(branchCode, compactDay, deviceToken, empToken, orderNo),
        branchCode,
        cashierName,
        orderType,
        tableOrToken: tableOrToken.trim() || "T-01",
        discount: totals.discount,
        paymentMode,
        paymentSplit,
        subtotal: totals.subtotal,
        deliveryCharge: totals.deliveryCharge,
        cgst: totals.cgst,
        sgst: totals.sgst,
        roundOff,
        grandTotal: finalTotal,
        createdAt: now.toISOString(),
        lines: cart.map((c) => ({ ...c }))
      };
      onOrderSaved(record);
    setCart([]);
    setDiscount(0);
    setPayOpen(false);
  }

  function handleZeroBill(approval?: { approvedBy: string; approvedRole: string }) {
    const now = new Date();
      const deviceToken = getDeviceToken();
      const empToken = getEmployeeToken(cashierName);
      const compactDay = now.toISOString().slice(0, 10).replace(/-/g, "");
      const orderNo = getNextDailyOrderNo(now.toISOString(), deviceToken, empToken);
      const seq = String(orderNo).padStart(3, "0");
    const zeroLines = cart.map((line) => ({
      ...line,
      item: { ...line.item, price: 0, gstRate: 0 }
    }));
    const record: OrderRecord = {
      syncUuid:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `uuid-${Date.now()}-${seq}`,
      invoiceNumber: formatInvoiceCode(branchCode, compactDay, deviceToken, empToken, orderNo),
      branchCode,
      cashierName,
      orderType,
      tableOrToken: tableOrToken.trim() || "T-01",
      discount: 0,
      paymentMode: "PR",
      paymentSplit: { cash: 0, upi: 0, card: 0 },
      subtotal: 0,
      deliveryCharge: 0,
      cgst: 0,
      sgst: 0,
      roundOff: 0,
      grandTotal: 0,
      lines: zeroLines,
      createdAt: now.toISOString(),
      approvedBy: approval?.approvedBy || "Approved",
      approvedRole: approval?.approvedRole || "MANAGER/ADMIN"
    };
    onOrderSaved(record);
    setCart([]);
    setDiscount(0);
    setPayOpen(false);
  }

  return (
    <main className="pos-main">
      <div className="pos-grid">
        <MenuGrid items={menuItems} branchCode={branchCode} onAdd={addItem} />
        <BillSummary
          cart={cart}
          orderType={orderType}
          tableOrToken={tableOrToken}
          discount={discount}
          discountType={discountType}
          discountAmount={totals.discount}
          subtotal={totals.subtotal}
          deliveryCharge={totals.deliveryCharge}
          cgst={totals.cgst}
          sgst={totals.sgst}
          grandTotal={totals.grandTotal}
          onOrderType={setOrderType}
          onTableOrToken={setTableOrToken}
          onDiscount={setDiscount}
          onDiscountType={(nextType) => {
            setDiscountType(nextType);
            setDiscount(0);
          }}
          onUpdateQty={updateQty}
          onClearCart={() => {
            setCart([]);
            setDiscount(0);
          }}
          onOpenPayment={() => setPayOpen(true)}
        />
      </div>

      <PaymentModal
        open={payOpen}
        grandTotal={totals.grandTotal}
        branchCode={branchCode}
        staff={staff}
        adminPin={adminPin}
        onClose={() => setPayOpen(false)}
        onConfirm={handleConfirmPayment}
        onZeroBill={handleZeroBill}
      />
    </main>
  );
}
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

  function getNextDailyOrderNo(dateIso: string): number {
    const dayKey = dateIso.slice(0, 10);
    const sameBranchDay = existingOrders.filter(
      (o) => o.branchCode === branchCode && (o.createdAt || "").startsWith(dayKey)
    );
    return sameBranchDay.length + 1;
  }

  function handleConfirmPayment(
    paymentMode: OrderRecord["paymentMode"],
    paymentSplit: PaymentSplit,
    _shouldPrint: boolean,
    settledTotal?: number
  ) {
    const now = new Date();
    const orderNo = getNextDailyOrderNo(now.toISOString());
    const seq = String(orderNo).padStart(3, "0");
    const finalTotal = typeof settledTotal === "number" ? settledTotal : Math.round(totals.grandTotal);
    const roundOff = Number((finalTotal - totals.grandTotal).toFixed(2));
    const record: OrderRecord = {
      syncUuid:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `uuid-${Date.now()}-${seq}`,
      invoiceNumber: `${branchCode}-${now.toISOString().slice(0, 10).replace(/-/g, "")}-#${orderNo} (${seq})`,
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
      lines: cart,
      createdAt: now.toISOString()
    };
    onOrderSaved(record);
    setCart([]);
    setDiscount(0);
    setPayOpen(false);
  }

  function handleZeroBill(approval?: { approvedBy: string; approvedRole: string }) {
    const now = new Date();
    const orderNo = getNextDailyOrderNo(now.toISOString());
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
      invoiceNumber: `${branchCode}-${now.toISOString().slice(0, 10).replace(/-/g, "")}-#${orderNo} (${seq})`,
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
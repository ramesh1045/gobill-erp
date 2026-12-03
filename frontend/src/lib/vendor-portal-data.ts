// Vendor Portal prototype data + in-memory store.
// Follows the same "prototype API" pattern as src/lib/api.ts — no backend
// writes; validation and toasts run on the client and mutations update a
// module-level store via useSyncExternalStore so the UI feels live.

import { useSyncExternalStore } from "react";

export type POStatus = "pending" | "accepted" | "rejected" | "delivered" | "closed";
export type DeliveryStatus = "scheduled" | "in_transit" | "delivered" | "delayed" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "overdue" | "partial";

export type VendorPO = {
  id: string;
  reference: string;
  vendor: string;
  branch: string;
  order_date: string;
  expected_date: string;
  amount: number;
  status: POStatus;
  items: number;
  notes?: string;
};

export type VendorDelivery = {
  id: string;
  po_reference: string;
  vendor: string;
  scheduled_date: string;
  delivered_date: string | null;
  driver: string;
  vehicle: string;
  status: DeliveryStatus;
  tracking: string;
};

export type VendorPayment = {
  id: string;
  reference: string;
  po_reference: string;
  vendor: string;
  invoice_date: string;
  due_date: string;
  amount: number;
  paid: number;
  method: string | null;
  status: PaymentStatus;
};

const today = new Date();
const iso = (offset: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const seedPOs: VendorPO[] = [
  {
    id: "po-1",
    reference: "PO-2026-001",
    vendor: "Acme Traders",
    branch: "HQ Warehouse",
    order_date: iso(-14),
    expected_date: iso(-2),
    amount: 128500,
    status: "delivered",
    items: 8,
    notes: "Priority stock replenishment",
  },
  {
    id: "po-2",
    reference: "PO-2026-002",
    vendor: "Nova Supplies",
    branch: "Mumbai Depot",
    order_date: iso(-9),
    expected_date: iso(3),
    amount: 76200,
    status: "accepted",
    items: 4,
  },
  {
    id: "po-3",
    reference: "PO-2026-003",
    vendor: "Globex Materials",
    branch: "HQ Warehouse",
    order_date: iso(-5),
    expected_date: iso(6),
    amount: 213050,
    status: "pending",
    items: 12,
  },
  {
    id: "po-4",
    reference: "PO-2026-004",
    vendor: "Kraft Industries",
    branch: "Chennai Store",
    order_date: iso(-3),
    expected_date: iso(9),
    amount: 45900,
    status: "pending",
    items: 3,
  },
  {
    id: "po-5",
    reference: "PO-2026-005",
    vendor: "Acme Traders",
    branch: "Bengaluru Store",
    order_date: iso(-2),
    expected_date: iso(11),
    amount: 62300,
    status: "rejected",
    items: 5,
    notes: "Pricing mismatch",
  },
  {
    id: "po-6",
    reference: "PO-2026-006",
    vendor: "Sunrise Traders",
    branch: "HQ Warehouse",
    order_date: iso(-30),
    expected_date: iso(-20),
    amount: 187400,
    status: "closed",
    items: 15,
  },
];

const seedDeliveries: VendorDelivery[] = [
  {
    id: "d-1",
    po_reference: "PO-2026-001",
    vendor: "Acme Traders",
    scheduled_date: iso(-2),
    delivered_date: iso(-2),
    driver: "R. Kumar",
    vehicle: "TN-01-AB-1234",
    status: "delivered",
    tracking: "TRK-9821",
  },
  {
    id: "d-2",
    po_reference: "PO-2026-002",
    vendor: "Nova Supplies",
    scheduled_date: iso(3),
    delivered_date: null,
    driver: "S. Patel",
    vehicle: "MH-12-CD-5678",
    status: "in_transit",
    tracking: "TRK-9822",
  },
  {
    id: "d-3",
    po_reference: "PO-2026-006",
    vendor: "Sunrise Traders",
    scheduled_date: iso(-20),
    delivered_date: iso(-19),
    driver: "A. Singh",
    vehicle: "DL-08-EF-9012",
    status: "delivered",
    tracking: "TRK-9755",
  },
  {
    id: "d-4",
    po_reference: "PO-2026-003",
    vendor: "Globex Materials",
    scheduled_date: iso(6),
    delivered_date: null,
    driver: "M. Iyer",
    vehicle: "KA-05-GH-3456",
    status: "scheduled",
    tracking: "TRK-9823",
  },
  {
    id: "d-5",
    po_reference: "PO-2026-004",
    vendor: "Kraft Industries",
    scheduled_date: iso(9),
    delivered_date: null,
    driver: "V. Rao",
    vehicle: "AP-07-JK-7890",
    status: "delayed",
    tracking: "TRK-9824",
  },
];

const seedPayments: VendorPayment[] = [
  {
    id: "p-1",
    reference: "PMT-1001",
    po_reference: "PO-2026-001",
    vendor: "Acme Traders",
    invoice_date: iso(-14),
    due_date: iso(-4),
    amount: 128500,
    paid: 128500,
    method: "bank",
    status: "paid",
  },
  {
    id: "p-2",
    reference: "PMT-1002",
    po_reference: "PO-2026-006",
    vendor: "Sunrise Traders",
    invoice_date: iso(-30),
    due_date: iso(-15),
    amount: 187400,
    paid: 187400,
    method: "upi",
    status: "paid",
  },
  {
    id: "p-3",
    reference: "PMT-1003",
    po_reference: "PO-2026-002",
    vendor: "Nova Supplies",
    invoice_date: iso(-9),
    due_date: iso(6),
    amount: 76200,
    paid: 0,
    method: null,
    status: "pending",
  },
  {
    id: "p-4",
    reference: "PMT-1004",
    po_reference: "PO-2026-003",
    vendor: "Globex Materials",
    invoice_date: iso(-5),
    due_date: iso(10),
    amount: 213050,
    paid: 50000,
    method: "bank",
    status: "partial",
  },
  {
    id: "p-5",
    reference: "PMT-1005",
    po_reference: "PO-2026-004",
    vendor: "Kraft Industries",
    invoice_date: iso(-45),
    due_date: iso(-15),
    amount: 45900,
    paid: 0,
    method: null,
    status: "overdue",
  },
];

type State = {
  pos: VendorPO[];
  deliveries: VendorDelivery[];
  payments: VendorPayment[];
};

let state: State = { pos: seedPOs, deliveries: seedDeliveries, payments: seedPayments };
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const emit = () => {
  listeners.forEach((l) => l());
};
const setState = (next: Partial<State>) => {
  state = { ...state, ...next };
  emit();
};
const getState = () => state;

export function useVendorPortal() {
  const snap = useSyncExternalStore(subscribe, getState, getState);
  return {
    pos: snap.pos,
    deliveries: snap.deliveries,
    payments: snap.payments,
    updatePOStatus: (id: string, status: POStatus) =>
      setState({ pos: state.pos.map((p) => (p.id === id ? { ...p, status } : p)) }),
    addPO: (po: VendorPO) => setState({ pos: [po, ...state.pos] }),
    addDelivery: (d: VendorDelivery) => setState({ deliveries: [d, ...state.deliveries] }),
    addPayment: (p: VendorPayment) => setState({ payments: [p, ...state.payments] }),
    confirmDelivery: (id: string) =>
      setState({
        deliveries: state.deliveries.map((d) =>
          d.id === id
            ? {
                ...d,
                status: "delivered" as DeliveryStatus,
                delivered_date: new Date().toISOString().slice(0, 10),
              }
            : d,
        ),
      }),
    updateDeliveryStatus: (id: string, status: DeliveryStatus) =>
      setState({ deliveries: state.deliveries.map((d) => (d.id === id ? { ...d, status } : d)) }),
    markPaid: (id: string, method: string) =>
      setState({
        payments: state.payments.map((p) =>
          p.id === id ? { ...p, paid: p.amount, method, status: "paid" as PaymentStatus } : p,
        ),
      }),
  };
}

export const poStatusLabel: Record<POStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  delivered: "Delivered",
  closed: "Closed",
};
export const deliveryStatusLabel: Record<DeliveryStatus, string> = {
  scheduled: "Scheduled",
  in_transit: "In transit",
  delivered: "Delivered",
  delayed: "Delayed",
  cancelled: "Cancelled",
};
export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  overdue: "Overdue",
  partial: "Partial",
};

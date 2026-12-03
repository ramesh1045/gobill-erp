// Quick Create registry: maps each global "+ New" option to the EXISTING
// create workflow of its module. No new forms are defined here — we simply
// navigate to the module route and open its own create control.

export type QuickCreateItem = {
  key: string;
  label: string;
  group: string;
  keywords: string;
  /** Route of the module that owns the create form. */
  to: string;
  /** Optional in-page tab label to activate before opening the form. */
  tab?: string;
  /** Text matcher for the module's existing create button. */
  button: RegExp;
  /** Permission Management module name used to gate this option. */
  permissionModule?: string;
};

export const QUICK_CREATE_ITEMS: QuickCreateItem[] = [
  {
    key: "customer",
    label: "Customer",
    group: "Sales & Customers",
    keywords: "client buyer party",
    to: "/app/customers",
    button: /^new customer$/i,
    permissionModule: "Customers",
  },
  {
    key: "sales-invoice",
    label: "Sales Invoice",
    group: "Sales & Customers",
    keywords: "bill tax invoice billing",
    to: "/app/sales",
    button: /^new invoice$/i,
    permissionModule: "Sales / Billing",
  },
  {
    key: "retailer",
    label: "Retailer",
    group: "Sales & Customers",
    keywords: "shop store partner",
    to: "/app/retailers",
    button: /^add retailer$/i,
  },
  {
    key: "dealer",
    label: "Dealer",
    group: "Sales & Customers",
    keywords: "distributor channel partner",
    to: "/app/dealers",
    button: /^add dealer$/i,
  },

  {
    key: "supplier",
    label: "Supplier",
    group: "Purchase & Inventory",
    keywords: "vendor payable",
    to: "/app/suppliers",
    button: /^new supplier$/i,
    permissionModule: "Suppliers",
  },
  {
    key: "purchase-bill",
    label: "Purchase Bill",
    group: "Purchase & Inventory",
    keywords: "po vendor bill grn",
    to: "/app/purchase",
    button: /^new bill$/i,
    permissionModule: "Purchase",
  },
  {
    key: "product",
    label: "Product",
    group: "Purchase & Inventory",
    keywords: "item sku catalog",
    to: "/app/products",
    button: /^new product$/i,
    permissionModule: "Products",
  },
  {
    key: "production-order",
    label: "Production Order",
    group: "Purchase & Inventory",
    keywords: "manufacturing job work",
    to: "/app/production",
    tab: "Production Orders",
    button: /^new order$/i,
  },

  {
    key: "service-ticket",
    label: "Service Ticket",
    group: "Service",
    keywords: "support complaint repair",
    to: "/app/service-center",
    tab: "Tickets",
    button: /^create ticket$/i,
  },
  {
    key: "warranty",
    label: "Warranty Registration",
    group: "Service",
    keywords: "guarantee serial imei",
    to: "/app/warranty",
    button: /^register warranty$/i,
  },

  {
    key: "expense",
    label: "Expense",
    group: "Finance",
    keywords: "payment cost spend accounts",
    to: "/app/accounts",
    tab: "Expense",
    button: /^new$/i,
  },
  {
    key: "income",
    label: "Income",
    group: "Finance",
    keywords: "receipt revenue accounts",
    to: "/app/accounts",
    tab: "Income",
    button: /^new$/i,
  },

  {
    key: "branch",
    label: "Branch",
    group: "System",
    keywords: "location office godown",
    to: "/app/branches",
    button: /^new branch$/i,
    permissionModule: "Branches",
  },
];

const visible = (el: HTMLElement) => el.offsetParent !== null || el.getClientRects().length > 0;

function findByText(re: RegExp): HTMLElement | null {
  const main = document.querySelector("main") ?? document.body;
  const nodes = Array.from(main.querySelectorAll<HTMLElement>("button,[role='tab']")).filter(
    (n) => !n.hasAttribute("data-page-header-new"),
  );
  return nodes.find((n) => visible(n) && re.test((n.textContent || "").trim())) ?? null;
}

function waitFor(re: RegExp, timeout = 4000): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const el = findByText(re);
      if (el) return resolve(el);
      if (Date.now() - start > timeout) return resolve(null);
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/** Radix triggers react to pointer events, so replay a full click sequence. */
function fireClick(el: HTMLElement) {
  el.focus?.();
  const opts = { bubbles: true, cancelable: true, view: window } as MouseEventInit;
  el.dispatchEvent(new PointerEvent("pointerdown", { ...opts, isPrimary: true, button: 0 }));
  el.dispatchEvent(new MouseEvent("mousedown", { ...opts, button: 0 }));
  el.dispatchEvent(new PointerEvent("pointerup", { ...opts, isPrimary: true, button: 0 }));
  el.dispatchEvent(new MouseEvent("mouseup", { ...opts, button: 0 }));
  el.click();
}

/**
 * Opens the module's own create form: activates the right tab (if any) and
 * clicks the existing create control. Returns false if it could not be found.
 */
export async function openModuleCreate(item: QuickCreateItem): Promise<boolean> {
  // Wait until the Quick Create palette itself is unmounted, otherwise its
  // focus trap swallows the clicks we replay on the module page.
  const start = Date.now();
  while (document.querySelector("[role='dialog']") && Date.now() - start < 2000) {
    await new Promise((r) => setTimeout(r, 60));
  }
  await new Promise((r) => setTimeout(r, 80));
  if (item.tab) {
    const tab = await waitFor(new RegExp(`^${item.tab}$`, "i"));
    if (tab) {
      fireClick(tab);
      await new Promise((r) => setTimeout(r, 120));
    }
  }
  const btn = await waitFor(item.button);
  if (!btn) return false;
  fireClick(btn);
  return true;
}

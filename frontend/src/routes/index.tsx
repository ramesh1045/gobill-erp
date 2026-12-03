import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Play,
  ShieldCheck,
  Zap,
  Cloud,
  BarChart3,
  Boxes,
  Receipt,
  Users,
  Building2,
  Sparkles,
  Cpu,
  QrCode,
  Warehouse,
  ScanBarcode,
  FileText,
  CreditCard,
  Menu,
  Check,
  ChevronDown,
  PieChart as PieIcon,
  Bot,
  Layers,
  Star,
  Globe,
  Smartphone,
  Store,
  Utensils,
  Pill,
  Shirt,
  Car,
  Hammer,
  Gem,
  HardHat,
  ShoppingBag,
  Cpu as Chip,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { useState } from "react";
import { toast } from "sonner";
import { AreaChart, Area, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis } from "recharts";
import { revenueSeries } from "@/lib/demo-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GoBill ERP — Complete Business Management Solution" },
      {
        name: "description",
        content:
          "One ERP for Billing, Inventory, GST, CRM, Accounting, Purchase, Manufacturing, HR, Payroll & AI Analytics.",
      },
    ],
  }),
  component: Landing,
});

const nav = ["Home", "Features", "Modules", "Industries", "Pricing", "About", "Contact"];

const modules = [
  { icon: BarChart3, name: "Dashboard", desc: "360° realtime KPIs across every branch." },
  { icon: Building2, name: "Company", desc: "Unlimited companies from a single console." },
  { icon: Layers, name: "Branch", desc: "Multi-branch stock, pricing & permissions." },
  { icon: Users, name: "User & Roles", desc: "Granular RBAC with row-level access." },
  { icon: ShieldCheck, name: "Permissions", desc: "Field-level control for teams." },
  { icon: Users, name: "Customer", desc: "Ledgers, credit limits, statements." },
  { icon: Boxes, name: "Supplier", desc: "Purchase orders, ageing, GRN." },
  { icon: Boxes, name: "Product", desc: "Variants, batches, serials, barcodes." },
  { icon: Warehouse, name: "Inventory", desc: "Multi-warehouse with realtime stock." },
  { icon: ShoppingBag, name: "Purchase", desc: "PO → GRN → Bill with approvals." },
  { icon: Receipt, name: "Sales", desc: "Quotes, orders, invoices, POS." },
  { icon: FileText, name: "GST Billing", desc: "GSTR-1, 2B, 3B & e-Invoicing built-in." },
  { icon: CreditCard, name: "POS", desc: "Blazing fast counter with offline mode." },
  { icon: PieIcon, name: "Accounts", desc: "Double-entry, TDS, TCS, bank recon." },
  { icon: BarChart3, name: "Reports", desc: "150+ prebuilt drill-down reports." },
  { icon: Sparkles, name: "Analytics", desc: "Cohorts, funnels and margins." },
  { icon: Users, name: "CRM", desc: "Pipeline, lead scoring, campaigns." },
  { icon: Hammer, name: "Service Center", desc: "Job cards, warranties, SLAs." },
  { icon: ShieldCheck, name: "Warranty", desc: "Serial-wise warranty & claims." },
  { icon: Cpu, name: "Manufacturing", desc: "BoM, work orders, MRP." },
  { icon: Store, name: "Retail", desc: "Chain stores, loyalty & offers." },
  { icon: Globe, name: "Vendor Portal", desc: "Self-service supplier hub." },
  { icon: Users, name: "Sales Team", desc: "Targets, incentives, geo-tracking." },
  { icon: Zap, name: "Workflow Builder", desc: "Drag-drop automations." },
  { icon: FileText, name: "Form Builder", desc: "Custom forms & fields." },
  { icon: PieIcon, name: "Dashboard Builder", desc: "Compose your own KPIs." },
  { icon: Sparkles, name: "Notifications", desc: "Realtime, email, SMS, WhatsApp." },
  { icon: Cloud, name: "Backup Center", desc: "Encrypted, geo-redundant backups." },
  { icon: ShieldCheck, name: "License Mgmt", desc: "Seats, modules, add-ons." },
  { icon: Globe, name: "API Center", desc: "REST + Webhooks + SDKs." },
  { icon: Bot, name: "AI Center", desc: "Prompts, agents, insights." },
  { icon: ShieldCheck, name: "Audit Center", desc: "Immutable change history." },
];

const why = [
  { icon: Building2, t: "Multi Branch" },
  { icon: Cloud, t: "Cloud Sync" },
  { icon: Zap, t: "Offline Mode" },
  { icon: FileText, t: "GST Ready" },
  { icon: ScanBarcode, t: "Barcode" },
  { icon: QrCode, t: "QR Code" },
  { icon: Bot, t: "AI Reports" },
  { icon: ShieldCheck, t: "Role Based Access" },
  { icon: BarChart3, t: "Realtime Dashboard" },
  { icon: Zap, t: "Fast Billing" },
  { icon: Layers, t: "Unlimited Companies" },
];

const industriesList = [
  { t: "Retail", i: ShoppingBag },
  { t: "Wholesale", i: Warehouse },
  { t: "Super Market", i: Store },
  { t: "Medical", i: Pill },
  { t: "Pharmacy", i: Pill },
  { t: "Electronics", i: Chip },
  { t: "Mobile Shop", i: Smartphone },
  { t: "Textile", i: Shirt },
  { t: "Restaurant", i: Utensils },
  { t: "Manufacturing", i: Cpu },
  { t: "Automobile", i: Car },
  { t: "Hardware", i: Hammer },
  { t: "Jewellery", i: Gem },
  { t: "Construction", i: HardHat },
];

const testimonials = [
  {
    name: "Ananya Iyer",
    role: "CFO, Aurora Retail Group",
    quote: "GoBill replaced 6 tools. Our monthly close dropped from 11 days to 3.",
  },
  {
    name: "Rohit Malhotra",
    role: "MD, Nexa Electronics",
    quote: "The POS is the fastest we've used. Branch reconciliation is finally painless.",
  },
  {
    name: "Priya Menon",
    role: "Head of Ops, Zenith Pharma",
    quote: "GST filings feel like a non-event now. Audit trails saved us in an inspection.",
  },
];

const pricing = [
  {
    name: "Starter",
    price: "₹1,499",
    tag: "per month",
    features: ["1 Company", "2 Users", "Billing + Inventory", "GST + POS", "Email Support"],
    cta: "Start Free Trial",
  },
  {
    name: "Professional",
    price: "₹4,999",
    tag: "per month",
    featured: true,
    features: [
      "5 Companies",
      "15 Users",
      "All Modules",
      "AI Analytics",
      "Priority 24×7 Support",
      "API Access",
    ],
    cta: "Start Free Trial",
  },
  {
    name: "Enterprise",
    price: "Custom",
    tag: "tailored",
    features: [
      "Unlimited Companies",
      "Unlimited Users",
      "Dedicated CSM",
      "On-prem / Private Cloud",
      "SLA 99.99%",
      "Custom Modules",
    ],
    cta: "Talk to Sales",
  },
];

const faqs = [
  [
    "Is GoBill ERP GST compliant in India?",
    "Yes. GSTR-1, 2B, 3B, e-Way Bills and e-Invoicing (IRP) are fully integrated with automatic reconciliation.",
  ],
  [
    "Can we work offline?",
    "Yes. Billing, POS and inventory continue offline and auto-sync when the network returns.",
  ],
  [
    "Do you support multi-branch and multi-company?",
    "Unlimited branches and companies with granular role-based permissions and consolidated reporting.",
  ],
  [
    "Is my data safe?",
    "Bank-grade AES-256 encryption at rest, TLS 1.3 in transit, SOC 2 controls and geo-redundant backups.",
  ],
  [
    "Can we import from Tally / Zoho / Vyapar?",
    "Yes — our migration wizard imports masters, opening balances, invoices and ledgers with validation.",
  ],
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <Hero />
      <TrustedBy />
      <Stats />
      <FeaturesSection />
      <ModuleShowcase />
      <WhySection />
      <AISection />
      <IndustriesSection />
      <FloatingScreenshots />
      <Testimonials />
      <Pricing />
      <FAQ />
      <CTA />
      <Footer />
    </div>
  );
}

/* ---------------- Nav ---------------- */
function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between">
        <Logo />
        <nav className="hidden lg:flex items-center gap-1">
          {nav.map((n) => (
            <a
              key={n}
              href={`#${n.toLowerCase()}`}
              className="px-3 py-2 rounded-full text-sm text-muted-foreground hover:text-foreground hover:bg-accent/40 transition"
            >
              {n}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a
            href="#contact"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-primary text-primary-foreground h-9 px-4 text-sm font-medium shadow-glow hover:opacity-90 transition"
          >
            Book a Demo <ArrowRight className="h-4 w-4" />
          </a>
          <button
            className="lg:hidden ml-1 h-9 w-9 rounded-full border grid place-items-center"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
      {open && (
        <div className="lg:hidden border-t bg-background/95 backdrop-blur-xl">
          <div className="px-4 py-3 grid gap-1">
            {nav.map((n) => (
              <a
                key={n}
                href={`#${n.toLowerCase()}`}
                onClick={() => setOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm hover:bg-accent/50"
              >
                {n}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

/* ---------------- Hero ---------------- */
function Hero() {
  return (
    <section id="home" className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-hero" />
      <div className="absolute inset-0 grid-pattern opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      {/* floating blur circles */}
      <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute top-40 -right-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-24 lg:pt-24 lg:pb-32 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Badge className="rounded-full bg-primary/10 text-primary hover:bg-primary/10 border-primary/20 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" /> New · GoBill AI Center is live
          </Badge>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05]">
            Manage Your Entire Business From One{" "}
            <span className="text-gradient-primary">Intelligent ERP</span> Platform.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl">
            One software for Billing, Inventory, GST, CRM, Accounting, Purchase, Manufacturing, HR,
            Payroll, AI Analytics and Multi-Branch Management.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-primary text-primary-foreground h-12 px-6 text-sm font-semibold shadow-glow hover:opacity-90 transition"
            >
              Book a Demo <ArrowRight className="h-4 w-4" />
            </a>
            <Button asChild variant="outline" className="rounded-full h-12 px-6">
              <a href="#contact">Book Demo</a>
            </Button>
            <Button asChild variant="ghost" className="rounded-full h-12 px-5 gap-2">
              <a href="#features">
                <span className="grid place-items-center h-8 w-8 rounded-full bg-primary/10 text-primary">
                  <Play className="h-4 w-4 fill-current" />
                </span>
                Watch Video
              </a>
            </Button>
          </div>
          <div className="mt-8 flex items-center gap-6 text-xs text-muted-foreground">
            <div className="flex -space-x-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-7 w-7 rounded-full border-2 border-background bg-gradient-to-br from-primary to-accent`}
                />
              ))}
            </div>
            <div>
              Trusted by <span className="text-foreground font-semibold">10,000+</span> businesses
              across India
            </div>
          </div>
        </motion.div>

        <HeroIllustration />
      </div>
    </section>
  );
}

function HeroIllustration() {
  return (
    <div className="relative h-[520px] lg:h-[600px]">
      {/* Laptop card */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.7 }}
        className="absolute inset-0 rounded-[36px] p-4 bg-gradient-primary/90 shadow-glow"
      >
        <div className="h-full w-full rounded-[28px] bg-card overflow-hidden border">
          <div className="h-9 flex items-center gap-1.5 px-4 border-b bg-muted/60">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
            <span className="ml-3 text-[11px] text-muted-foreground">gobill.app / dashboard</span>
          </div>
          <div className="p-5 grid grid-cols-6 gap-3 h-[calc(100%-2.25rem)]">
            <div className="col-span-4 rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Revenue this year</div>
                  <div className="text-2xl font-bold">₹7.28 Cr</div>
                </div>
                <Badge className="bg-success/15 text-success border-0">+18.4%</Badge>
              </div>
              <div className="h-32 mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueSeries}>
                    <defs>
                      <linearGradient id="rev" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="oklch(0.62 0.22 27)" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="oklch(0.62 0.22 27)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="oklch(0.62 0.22 27)"
                      strokeWidth={2}
                      fill="url(#rev)"
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--border)",
                        background: "var(--card)",
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="col-span-2 rounded-2xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Top Products</div>
              <div className="mt-2 h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueSeries.slice(-6)}>
                    <XAxis dataKey="m" hide />
                    <Bar dataKey="expense" radius={[8, 8, 0, 0]} fill="oklch(0.72 0.19 30)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="col-span-3 rounded-2xl border bg-card p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Invoices Today</div>
                <div className="text-lg font-semibold">148</div>
              </div>
            </div>
            <div className="col-span-3 rounded-2xl border bg-card p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-accent/15 text-accent-foreground bg-accent/20 grid place-items-center">
                <Boxes className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">SKUs in Stock</div>
                <div className="text-lg font-semibold">12,840</div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating invoice card */}
      <motion.div
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-6 top-24 w-56 rounded-2xl bg-card border shadow-card p-4 glass"
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Receipt className="h-3.5 w-3.5" /> INV-24851
        </div>
        <div className="mt-1 font-semibold">Reliance Digital</div>
        <div className="text-xl font-bold mt-1">₹1,24,500</div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px]">
          <Check className="h-3 w-3 text-success" />{" "}
          <span className="text-success font-medium">Paid via UPI</span>
        </div>
      </motion.div>

      {/* QR floating */}
      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-4 top-12 rounded-2xl bg-card border shadow-card p-4 glass"
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <QrCode className="h-3.5 w-3.5" /> UPI QR
        </div>
        <div className="mt-2 h-24 w-24 rounded-xl bg-[conic-gradient(from_0deg,black_25%,white_25%,white_50%,black_50%,black_75%,white_75%)] opacity-90" />
        <div className="mt-2 text-[11px] font-medium">gobill@icici</div>
      </motion.div>

      {/* Warehouse chip */}
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-6 bottom-4 rounded-2xl bg-card border shadow-card p-4 glass w-60"
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Warehouse className="h-3.5 w-3.5" /> Warehouse Sync
        </div>
        <div className="mt-2 grid grid-cols-6 gap-1">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square rounded-md"
              style={{
                background:
                  i % 5 === 0
                    ? "var(--primary)"
                    : "color-mix(in oklab, var(--muted) 100%, transparent)",
              }}
            />
          ))}
        </div>
        <div className="mt-2 text-[11px] font-medium">Realtime · 4 branches</div>
      </motion.div>

      {/* AI chip */}
      <motion.div
        animate={{ y: [0, 12, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute left-4 bottom-10 rounded-2xl bg-gradient-primary text-primary-foreground p-4 shadow-glow w-56"
      >
        <div className="flex items-center gap-2 text-xs opacity-90">
          <Bot className="h-3.5 w-3.5" /> AI Insight
        </div>
        <div className="mt-1 text-sm font-semibold leading-snug">
          Stock of iPhone 17 will run out in 4 days — reorder 40 units.
        </div>
      </motion.div>
    </div>
  );
}

/* ---------------- Trusted / Stats ---------------- */
function TrustedBy() {
  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="text-center text-xs uppercase tracking-widest text-muted-foreground">
          Trusted by leading enterprises across India
        </div>
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 items-center opacity-80">
          {["RELIANCE", "TATA CROMA", "VIJAY", "POORVIKA", "SANGEETHA", "LOT MOBILES"].map((n) => (
            <div
              key={n}
              className="text-center font-bold tracking-wider text-muted-foreground text-sm"
            >
              {n}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const stats = [
    { v: "10,000+", l: "Businesses" },
    { v: "100+", l: "Cities" },
    { v: "99.9%", l: "Uptime" },
    { v: "24×7", l: "Support" },
  ];
  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.l}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
          >
            <Card className="rounded-3xl p-6 shadow-soft border-border/60">
              <div className="text-3xl sm:text-4xl font-extrabold text-gradient-primary">{s.v}</div>
              <div className="text-sm text-muted-foreground mt-1">{s.l}</div>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Features ---------------- */
function FeaturesSection() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeader
        eyebrow="Everything you need"
        title="A modular ERP built for scale"
        subtitle="32 first-class modules. Turn on what you need, add more as you grow."
      />
      <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {modules.map((m, i) => (
          <motion.div
            key={m.name}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: (i % 8) * 0.04 }}
          >
            <Card className="group relative rounded-3xl p-5 border-border/60 shadow-soft hover:shadow-glow transition-all hover:-translate-y-1 overflow-hidden h-full">
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-soft transition-opacity" />
              <div className="relative">
                <div className="h-11 w-11 rounded-2xl bg-gradient-primary text-primary-foreground grid place-items-center shadow-glow">
                  <m.icon className="h-5 w-5" />
                </div>
                <div className="mt-4 font-semibold">{m.name}</div>
                <div className="text-sm text-muted-foreground mt-1 leading-relaxed">{m.desc}</div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Module Showcase (Apple-style floating windows) ---------------- */
function ModuleShowcase() {
  return (
    <section id="solutions" className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-soft" />
      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeader
          eyebrow="Module preview"
          title="Beautiful. Powerful. Familiar."
          subtitle="A calm interface designed for operators — not accountants."
        />
        <div className="mt-14 grid lg:grid-cols-3 gap-6">
          <MockCard title="GST Billing" pill="e-Invoice ready">
            <div className="space-y-2">
              {[
                "INV-24851 · Reliance Digital · ₹1,24,500",
                "INV-24850 · Tata Croma · ₹86,200",
                "INV-24849 · Vijay Sales · ₹42,780",
              ].map((l, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs"
                >
                  <span className="truncate">{l}</span>
                  <Badge className="bg-success/15 text-success border-0">Paid</Badge>
                </div>
              ))}
            </div>
          </MockCard>
          <MockCard title="Inventory" pill="Realtime">
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className={`aspect-square rounded-lg ${i % 5 === 0 ? "bg-gradient-primary" : "bg-muted"}`}
                />
              ))}
            </div>
          </MockCard>
          <MockCard title="Analytics" pill="AI powered">
            <div className="h-32">
              <ResponsiveContainer>
                <AreaChart data={revenueSeries}>
                  <defs>
                    <linearGradient id="a" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.72 0.19 30)" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="oklch(0.72 0.19 30)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    dataKey="revenue"
                    stroke="oklch(0.72 0.19 30)"
                    fill="url(#a)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </MockCard>
        </div>
      </div>
    </section>
  );
}

function MockCard({
  title,
  pill,
  children,
}: {
  title: string;
  pill: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      whileHover={{ y: -6 }}
      className="rounded-3xl border bg-card shadow-card overflow-hidden"
    >
      <div className="h-9 flex items-center gap-1.5 px-4 border-b bg-muted/50">
        <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
        <span className="h-2.5 w-2.5 rounded-full bg-warning/60" />
        <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
        <span className="ml-auto text-[11px] text-muted-foreground">{title}</span>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <div className="font-semibold">{title}</div>
          <Badge variant="secondary" className="rounded-full">
            {pill}
          </Badge>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </motion.div>
  );
}

/* ---------------- Why ---------------- */
function WhySection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeader eyebrow="Why GoBill" title="Enterprise-grade. Startup-simple." />
      <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {why.map((w, i) => (
          <motion.div
            key={w.t}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.04 }}
          >
            <Card className="rounded-3xl p-5 border-border/60 shadow-soft hover:shadow-glow hover:-translate-y-1 transition-all">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <w.icon className="h-5 w-5" />
              </div>
              <div className="mt-3 font-medium">{w.t}</div>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- AI ---------------- */
function AISection() {
  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(1000px_500px_at_10%_10%,oklch(0.62_0.22_27/0.25),transparent),radial-gradient(800px_400px_at_90%_90%,oklch(0.72_0.19_30/0.25),transparent)]" />
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="relative mx-auto max-w-7xl px-6 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <Badge className="rounded-full bg-primary/10 text-primary border-primary/20">
            <Bot className="h-3.5 w-3.5 mr-1.5" /> GoBill AI
          </Badge>
          <h2 className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight">
            Predict, don't just report.
          </h2>
          <p className="mt-4 text-muted-foreground max-w-lg">
            Sales prediction, demand forecasting, stock forecasts and smart purchase suggestions —
            powered by a business-aware AI trained on your data.
          </p>
          <div className="mt-6 grid sm:grid-cols-2 gap-3">
            {[
              "AI Sales Prediction",
              "Demand Forecasting",
              "Business Insights",
              "Stock Forecast",
              "Smart Purchase Suggestion",
              "Anomaly Detection",
            ].map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 text-primary" /> {f}
              </div>
            ))}
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-3xl glass p-6 shadow-glow border"
        >
          <div className="flex items-center justify-between">
            <div className="font-semibold">Next 30 days forecast</div>
            <Badge className="bg-primary/10 text-primary border-0">92% confidence</Badge>
          </div>
          <div className="h-56 mt-4">
            <ResponsiveContainer>
              <AreaChart data={revenueSeries}>
                <defs>
                  <linearGradient id="ai" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.62 0.22 27)" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="oklch(0.62 0.22 27)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  dataKey="revenue"
                  stroke="oklch(0.62 0.22 27)"
                  strokeWidth={2.5}
                  fill="url(#ai)"
                />
                <Area
                  dataKey="expense"
                  stroke="oklch(0.72 0.19 30)"
                  strokeWidth={2}
                  fill="none"
                  strokeDasharray="4 4"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 rounded-2xl bg-card/60 border p-3 flex items-start gap-3">
            <div className="h-8 w-8 rounded-full bg-gradient-primary grid place-items-center text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="text-sm">
              Revenue is projected to grow <span className="font-semibold">18%</span>. Reorder Sony
              WH-1000XM6 within 3 days to avoid stockout.
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Industries ---------------- */
function IndustriesSection() {
  return (
    <section id="industries" className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeader eyebrow="Made for your industry" title="One platform. Every business." />
      <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {industriesList.map((it, i) => (
          <motion.div
            key={it.t}
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.03 }}
          >
            <Card className="rounded-2xl p-4 flex flex-col items-center gap-2 border-border/60 hover:border-primary/40 hover:shadow-glow transition">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <it.i className="h-5 w-5" />
              </div>
              <div className="text-sm font-medium">{it.t}</div>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Floating Screenshots (mock UI cards) ---------------- */
function FloatingScreenshots() {
  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-soft" />
      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeader eyebrow="Inside the app" title="Every screen, thoughtfully designed." />
        <div className="mt-14 grid lg:grid-cols-2 gap-6">
          <MockCard title="Sales Pipeline" pill="CRM">
            <div className="grid grid-cols-4 gap-2">
              {["Lead", "Qualified", "Proposal", "Won"].map((s, i) => (
                <div key={s} className="rounded-xl border p-2 text-xs">
                  <div className="text-muted-foreground">{s}</div>
                  <div className="mt-1 font-semibold">{[24, 17, 9, 6][i]}</div>
                  <div className="mt-2 h-1.5 rounded-full bg-primary/20 overflow-hidden">
                    <div
                      className="h-full bg-gradient-primary"
                      style={{ width: `${[80, 60, 40, 25][i]}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </MockCard>
          <MockCard title="Purchase Order" pill="Approvals">
            <div className="space-y-2">
              {[
                "PO-3391 · Apple India · ₹8,42,500",
                "PO-3390 · Samsung India · ₹6,15,300",
                "PO-3389 · OnePlus Tech · ₹2,34,000",
              ].map((l, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs"
                >
                  <span>{l}</span>
                  <Badge className="bg-warning/15 text-warning border-0">Pending</Badge>
                </div>
              ))}
            </div>
          </MockCard>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Testimonials ---------------- */
function Testimonials() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeader eyebrow="Loved by enterprises" title="Results our customers talk about." />
      <div className="mt-10 grid md:grid-cols-3 gap-6">
        {testimonials.map((t) => (
          <Card key={t.name} className="rounded-3xl p-6 border-border/60 shadow-soft">
            <div className="flex gap-0.5 text-primary">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <p className="mt-4 text-[15px] leading-relaxed">"{t.quote}"</p>
            <div className="mt-6 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-primary text-primary-foreground grid place-items-center font-semibold">
                {t.name.charAt(0)}
              </div>
              <div>
                <div className="font-medium text-sm">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.role}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Pricing ---------------- */
function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeader eyebrow="Pricing" title="Simple plans. Serious value." />
      <div className="mt-12 grid lg:grid-cols-3 gap-6">
        {pricing.map((p) => (
          <Card
            key={p.name}
            className={`rounded-3xl p-8 border-border/60 relative ${p.featured ? "shadow-glow border-primary/40" : "shadow-soft"}`}
          >
            {p.featured && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge className="rounded-full bg-gradient-primary text-primary-foreground border-0">
                  Most Popular
                </Badge>
              </div>
            )}
            <div className="text-sm text-muted-foreground">{p.name}</div>
            <div className="mt-2 flex items-baseline gap-2">
              <div className="text-4xl font-extrabold tracking-tight">{p.price}</div>
              <div className="text-sm text-muted-foreground">{p.tag}</div>
            </div>
            <ul className="mt-6 space-y-3">
              {p.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-primary" /> {f}
                </li>
              ))}
            </ul>
            <a
              href="#contact"
              className={`mt-8 inline-flex items-center justify-center w-full h-11 rounded-full text-sm font-medium ${p.featured ? "bg-gradient-primary text-primary-foreground shadow-glow" : "border hover:bg-accent/50"}`}
            >
              {p.cta}
            </a>
          </Card>
        ))}
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
function FAQ() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <SectionHeader eyebrow="FAQ" title="Questions? We have answers." />
      <Accordion type="single" collapsible className="mt-10 rounded-3xl border bg-card divide-y">
        {faqs.map(([q, a], i) => (
          <AccordionItem key={i} value={`${i}`} className="border-b last:border-0 px-5">
            <AccordionTrigger className="text-left font-medium py-5">
              <span className="flex-1">{q}</span>
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground pb-5">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/* ---------------- CTA ---------------- */
function CTA() {
  return (
    <section className="mx-auto max-w-7xl px-6 pb-20">
      <div className="relative overflow-hidden rounded-[36px] bg-gradient-primary text-primary-foreground p-10 sm:p-16 shadow-glow">
        <div className="absolute inset-0 opacity-30 grid-pattern" />
        <div className="relative flex flex-col lg:flex-row lg:items-center gap-6 justify-between">
          <div>
            <h3 className="text-3xl sm:text-4xl font-extrabold">
              Run your business like the top 1%.
            </h3>
            <p className="mt-2 opacity-90">14-day free trial. No credit card required.</p>
          </div>
          <div className="flex gap-3">
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-primary h-12 px-6 text-sm font-semibold"
            >
              Book a Demo <ArrowRight className="h-4 w-4" />
            </a>
            <Button
              asChild
              variant="outline"
              className="rounded-full h-12 px-6 bg-transparent text-primary-foreground border-white/40 hover:bg-white/10"
            >
              <a href="#contact">Book Demo</a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Footer ---------------- */
function Footer() {
  const [email, setEmail] = useState("");
  const subscribe = () => {
    const value = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value)) {
      toast.error("Enter a valid email address");
      return;
    }
    setEmail("");
    toast.success("Subscribed — product updates are on the way");
  };
  const cols = [
    { t: "Company", items: ["About", "Careers", "Press", "Partners", "Blog"] },
    { t: "Modules", items: ["Billing", "Inventory", "GST", "CRM", "Accounting", "Manufacturing"] },
    { t: "Support", items: ["Help Center", "Contact", "Status", "API Docs", "Community"] },
    { t: "Legal", items: ["Privacy", "Terms", "DPA", "Security", "Compliance"] },
  ];
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-14 grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 text-sm text-muted-foreground max-w-xs">
            Complete business management for modern enterprises. Made in India, built for the world.
          </p>
          <div className="mt-5 flex gap-2">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="h-10 px-3 rounded-full border bg-background text-sm w-56"
            />
            <Button
              onClick={subscribe}
              className="rounded-full bg-gradient-primary text-primary-foreground shadow-glow"
            >
              Subscribe
            </Button>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <div className="font-semibold text-sm">{c.t}</div>
            <ul className="mt-4 space-y-2">
              {c.items.map((i) => (
                <li key={i}>
                  <a href="#" className="text-sm text-muted-foreground hover:text-foreground">
                    {i}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto max-w-7xl px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} GoBill ERP. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <a href="#">Twitter</a>
            <a href="#">LinkedIn</a>
            <a href="#">YouTube</a>
            <a href="#">Instagram</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function SectionHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow && (
        <div className="text-xs uppercase tracking-widest text-primary font-semibold">
          {eyebrow}
        </div>
      )}
      <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h2>
      {subtitle && <p className="mt-3 text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

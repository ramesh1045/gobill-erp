import { ReactNode } from "react";
import { motion } from "framer-motion";
import { Logo } from "@/components/brand/Logo";
import { ShieldCheck, Sparkles, Zap } from "lucide-react";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  badge?: string;
};

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  badge = "GoBill Admin Console",
}: Props) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden bg-gradient-primary text-primary-foreground">
        <div className="absolute inset-0 opacity-30 grid-pattern" />
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <Logo />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative space-y-8"
        >
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> {badge}
            </div>
            <h2 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight">
              The command center for your entire business.
            </h2>
            <p className="mt-3 text-sm opacity-90 max-w-md">
              Realtime dashboards, GST-ready billing, multi-branch inventory, HR, manufacturing and
              AI insights — one secure enterprise console.
            </p>
          </div>
          <div className="grid gap-3 max-w-md">
            {[
              {
                icon: ShieldCheck,
                t: "Enterprise-grade security",
                d: "SOC2 aligned, role based, audited.",
              },
              { icon: Zap, t: "Blazing fast console", d: "Optimized for large-scale operations." },
              { icon: Sparkles, t: "AI powered insights", d: "Anomaly detection & smart alerts." },
            ].map((f) => (
              <div
                key={f.t}
                className="flex items-start gap-3 rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-3"
              >
                <div className="h-9 w-9 grid place-items-center rounded-xl bg-white/20">
                  <f.icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{f.t}</div>
                  <div className="text-xs opacity-85">{f.d}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
        <div className="relative text-xs opacity-80">
          © {new Date().getFullYear()} GoBill ERP · All rights reserved.
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-8">
            <Logo />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
        </motion.div>
      </div>
    </div>
  );
}

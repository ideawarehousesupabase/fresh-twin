import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Snowflake,
  ShieldCheck,
  Sparkles,
  ArrowRightLeft,
  ArrowRight,
  LineChart,
  Thermometer,
  PackageCheck,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (typeof window !== "undefined") {
      const session = localStorage.getItem("freshtwin_session");
      if (session) throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "FreshTwin – Cold-Chain & Shelf-Life Intelligence" },
      {
        name: "description",
        content:
          "FreshTwin closes the Shelf-Life Gap for UK grocers and hospitality operators with automated cold-chain intelligence, FEFO rotation and compliance.",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  component: Landing,
});

function Eyebrow({ children }: { children: string }) {
  return (
    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">{children}</div>
  );
}

function Landing() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="landing min-h-screen bg-background text-foreground">
      <header
        className={`sticky top-0 z-40 transition-colors ${
          scrolled ? "bg-background/85 backdrop-blur border-b border-border" : "bg-transparent"
        }`}
      >
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg gradient-brand flex items-center justify-center">
              <Snowflake className="h-4 w-4 text-white" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-base font-bold">FreshTwin</div>
              <div className="hidden sm:block text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                Cold-Chain Intelligence
              </div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground">
              Platform
            </a>
            <a href="#how" className="hover:text-foreground">
              How it works
            </a>
            <a href="#get-started" className="hover:text-foreground">
              Get started
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm" className="gap-1">
                Get started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,oklch(0.62_0.16_175/0.18),transparent_55%)]" />
        <div className="mx-auto max-w-7xl px-6 pt-8 pb-12 md:pt-10 md:pb-14 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.05] text-balance">
              Predict Decay. <span className="text-gradient-brand">Protect Equity.</span> Zero
              Waste.
            </h1>
            <p className="mt-6 md:mt-7 text-base md:text-lg leading-relaxed text-muted-foreground max-w-xl">
              FreshTwin unifies refrigeration health, spoilage risk, FEFO rotation and compliance
              into a single operational view — closing the Shelf-Life Gap for modern grocers and
              hospitality operators.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/signup">
                <Button size="lg" className="gap-2">
                  Get started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Sign in
                </Button>
              </Link>
            </div>
            <div className="mt-7 grid grid-cols-3 gap-6 max-w-md">
              {[
                { k: "22%", v: "Spoilage cut" },
                { k: "94%", v: "DNA accuracy" },
                { k: "£5.2M", v: "Revenue protected" },
              ].map((s) => (
                <div key={s.v}>
                  <div className="font-display text-2xl font-bold text-foreground tabular-nums">
                    {s.k}
                  </div>
                  <div className="text-xs font-medium text-muted-foreground mt-0.5">{s.v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-primary/10 to-transparent blur-2xl" />
            <div className="rounded-2xl border border-border bg-card shadow-xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                    FreshTwin · Live Perishables Engine
                  </div>
                  <div className="font-display text-lg font-bold mt-0.5">
                    Cold-Chain Intelligence Dashboard
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                  <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  LIVE
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {[
                  {
                    icon: Thermometer,
                    label: "Dairy Display Cabinet 3",
                    value: "8.0°C",
                    delta: "Door seal leak",
                    bad: true,
                  },
                  {
                    icon: PackageCheck,
                    label: "Whole Milk 2L · label date",
                    value: "8 days",
                    delta: "looks fine",
                    bad: false,
                  },
                  {
                    icon: LineChart,
                    label: "Whole Milk 2L · twin predicts",
                    value: "3 days",
                    delta: "5d gap",
                    bad: true,
                  },
                  {
                    icon: TrendingUp,
                    label: "FEFO: sell this batch first",
                    value: "64 units",
                    delta: "re-ordered",
                    bad: false,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="h-8 w-8 shrink-0 rounded-md bg-accent text-accent-foreground flex items-center justify-center">
                        <row.icon className="h-4 w-4" />
                      </div>
                      <div className="text-sm font-medium">{row.label}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 pl-3">
                      <div className="font-display font-bold tabular-nums whitespace-nowrap">
                        {row.value}
                      </div>
                      <div
                        className={`hidden sm:block whitespace-nowrap text-xs font-medium ${row.bad ? "text-destructive" : "text-success"}`}
                      >
                        {row.delta}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-lg bg-accent/60 px-4 py-3 flex items-center gap-4">
                <div className="font-display text-3xl font-extrabold text-primary">22%</div>
                <div>
                  <div className="text-sm font-semibold">Spoilage Error Reduction</div>
                  <div className="text-xs text-muted-foreground">
                    SDD Calibration · AI Governed · Rotation Speed ↑40%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-14 border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-6 py-12 md:py-14">
          <div className="max-w-2xl">
            <Eyebrow>Platform</Eyebrow>
            <h2 className="font-display text-3xl md:text-[2.5rem] font-bold leading-tight mt-2 text-balance">
              One operational view for every perishable decision.
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              From inbound receiving to store-level rotation — FreshTwin turns fragmented
              refrigeration data into margin-protecting quality logic.
            </p>
          </div>
          <div className="mt-8 grid md:grid-cols-3 gap-5">
            {[
              {
                icon: Sparkles,
                title: "Shelf-Life Intelligence",
                desc: "Per-SKU shelf-life scores with automated risk actions across every site.",
              },
              {
                icon: ArrowRightLeft,
                title: "FEFO Optimization",
                desc: "Prioritized stock rotation guidance to maximize sell-through before expiry.",
              },
              {
                icon: ShieldCheck,
                title: "Compliance Ready",
                desc: "Audit-ready temperature logs, scoring and exception trails.",
              },
            ].map((f) => (
              <div key={f.title} className="rounded-xl border border-border bg-card p-5">
                <div className="h-9 w-9 rounded-lg gradient-brand flex items-center justify-center">
                  <f.icon className="h-[18px] w-[18px] text-white" />
                </div>
                <div className="font-display text-lg font-bold mt-3">{f.title}</div>
                <p className="text-sm leading-relaxed text-muted-foreground mt-1.5">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-14 border-t border-border">
        <div className="mx-auto max-w-7xl px-6 py-12 md:py-14">
          <div className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="font-display text-3xl md:text-[2.5rem] font-bold leading-tight mt-2 text-balance">
              A digital twin for every batch on your shelves.
            </h2>
          </div>
          <div className="mt-8 grid md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Capture fridge temperatures",
                desc: "Log daily checks by hand or import data-logger exports as CSV. Every reading is checked against each unit's safe range.",
              },
              {
                step: "02",
                title: "Predict real shelf life",
                desc: "Each batch's temperature history is replayed through a predictive-microbiology model to estimate when it will actually spoil, not just what the label says.",
              },
              {
                step: "03",
                title: "Act before it's waste",
                desc: "FEFO rotation, markdowns, QC reviews and donations are ranked by value at risk, and every action is logged for audit.",
              },
            ].map((s) => (
              <div key={s.step} className="rounded-xl border border-border bg-card p-5">
                <div className="font-display text-2xl font-extrabold text-primary/70 tabular-nums">
                  {s.step}
                </div>
                <div className="font-display text-lg font-bold mt-2">{s.title}</div>
                <p className="text-sm leading-relaxed text-muted-foreground mt-1.5">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="get-started" className="scroll-mt-14 border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-6 py-12 md:py-14 text-center">
          <h2 className="font-display text-3xl md:text-[2.5rem] font-bold leading-tight text-balance">
            Ready to close your Shelf-Life Gap?
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground max-w-xl mx-auto">
            Start in minutes: type in your daily temperature checks or import your data-logger and
            stock spreadsheets as CSV. No hardware integration required.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Get started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-7xl px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <div>© 2026 FreshTwin Intelligence Ltd.</div>
          <div>Cold-Chain & Shelf-Life Intelligence Platform</div>
        </div>
      </footer>
    </div>
  );
}

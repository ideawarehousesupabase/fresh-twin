import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Snowflake, ShieldCheck, Sparkles, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { signupUser } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up – FreshTwin" }] }),
  component: SignupPage,
});

const ROLES = [
  "Operations Director",
  "Store Manager",
  "Cold-Chain Manager",
  "Quality & Compliance Lead",
  "Supply Chain Analyst",
  "Head of Food Safety",
  "Executive / C-Suite",
  "Other",
];

function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    company: "",
    role: "",
  });
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.role) {
      toast.error("Please select your role");
      return;
    }
    setLoading(true);
    try {
      await signupUser(form);
      toast.success("Account created");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message ?? "Could not sign up");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-sidebar text-sidebar-foreground relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,oklch(0.62_0.16_175),transparent_60%)]" />
        <div className="relative flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg gradient-brand flex items-center justify-center">
            <Snowflake className="h-5 w-5 text-white" />
          </div>
          <div className="font-display text-xl font-semibold">FreshTwin</div>
        </div>
        <div className="relative space-y-6">
          <h1 className="font-display text-4xl font-semibold leading-tight max-w-md">
            Predict decay. Protect equity. Zero waste.
          </h1>
          <p className="text-sidebar-foreground/70 max-w-md">
            Join FreshTwin to close the Shelf-Life Gap — automated shelf-life
            intelligence, FEFO rotation and compliance for every site.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-6 max-w-lg">
            {[
              { icon: Sparkles, label: "Shelf-Life Scores" },
              { icon: ArrowRightLeft, label: "FEFO Optimization" },
              { icon: ShieldCheck, label: "Compliance Ready" },
            ].map((f) => (
              <div
                key={f.label}
                className="rounded-lg border border-sidebar-border p-3 bg-sidebar-accent/40"
              >
                <f.icon className="h-5 w-5 text-sidebar-primary mb-2" />
                <div className="text-xs text-sidebar-foreground/80">
                  {f.label}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-sidebar-foreground/50">
          © 2026 FreshTwin Intelligence Ltd.
        </div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12 bg-background">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-9 w-9 rounded-lg gradient-brand flex items-center justify-center">
              <Snowflake className="h-5 w-5 text-white" />
            </div>
            <div className="font-display text-lg font-semibold">FreshTwin</div>
          </div>

          <h2 className="font-display text-2xl font-semibold">
            Create your account
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Join FreshTwin to monitor cold-chain operations.
          </p>

          <form onSubmit={handle} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label>Full name</Label>
              <Input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Work email</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">At least 6 characters</p>
            </div>
            <div className="space-y-2">
              <Label>Company</Label>
              <Input
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={form.role}
                onValueChange={(v) => setForm({ ...form, role: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select your role" />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Creating account..." : "Create account"}
            </Button>
          </form>
          <p className="text-sm text-muted-foreground mt-6 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

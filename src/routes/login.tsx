import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Snowflake, ShieldCheck, Sparkles, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginUser } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Sign in – FreshTwin" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginUser(email, password);
      toast.success("Welcome back");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message ?? "Login failed");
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
            Cold-chain & shelf-life intelligence for modern food operations.
          </h1>
          <p className="text-sidebar-foreground/70 max-w-md">
            FreshTwin unifies refrigeration health, spoilage risk, FEFO rotation and compliance into a single
            operational view — protecting margin and reducing waste across every site.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-6 max-w-lg">
            {[
              { icon: Sparkles, label: "Shelf-Life Scores" },
              { icon: ArrowRightLeft, label: "FEFO Optimization" },
              { icon: ShieldCheck, label: "Compliance Ready" },
            ].map((f) => (
              <div key={f.label} className="rounded-lg border border-sidebar-border p-3 bg-sidebar-accent/40">
                <f.icon className="h-5 w-5 text-sidebar-primary mb-2" />
                <div className="text-xs text-sidebar-foreground/80">{f.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-sidebar-foreground/50">
          © 2026 FreshTwin Intelligence Ltd.
        </div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12 bg-background">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-9 w-9 rounded-lg gradient-brand flex items-center justify-center">
              <Snowflake className="h-5 w-5 text-white" />
            </div>
            <div className="font-display text-lg font-semibold">FreshTwin</div>
          </div>

          {forgot ? (
            <div>
              <h2 className="font-display text-2xl font-semibold">Forgot password</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Please contact your system administrator to reset your password.
              </p>
              <Button onClick={() => setForgot(false)} className="mt-6 w-full">
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h2 className="font-display text-2xl font-semibold">Sign in to FreshTwin</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Access your cold-chain intelligence dashboard.
              </p>
              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Work email</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <button type="button" onClick={() => setForgot(true)} className="text-xs text-primary hover:underline">
                      Forgot?
                    </button>
                  </div>
                  <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <p className="text-xs text-muted-foreground">At least 6 characters</p>
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>
              <p className="text-sm text-muted-foreground mt-6 text-center">
                New to FreshTwin?{" "}
                <Link to="/signup" className="text-primary font-medium hover:underline">
                  Create an account
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

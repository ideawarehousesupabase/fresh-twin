import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Building2 } from "lucide-react";
import { PageHeader } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { changePassword, getSession, updateProfile } from "@/lib/auth";
import { twin, useTwinState } from "@/lib/twin/store";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings – FreshTwin" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const state = useTwinState();
  const [profile, setProfile] = useState({ fullName: "", email: "", company: "" });
  const [theme, setTheme] = useState("light");
  const [pw, setPw] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState<"profile" | "password" | null>(null);

  useEffect(() => {
    const s = getSession();
    if (s) setProfile({ fullName: s.fullName, email: s.email, company: s.company });
    setTheme(localStorage.getItem("freshtwin_theme") ?? "light");
  }, []);

  const saveProfile = async () => {
    const s = getSession();
    if (!s) return;
    if (!profile.fullName.trim()) return toast.error("Name is required");
    setBusy("profile");
    try {
      await updateProfile(s.id, profile);
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update profile");
    } finally {
      setBusy(null);
    }
  };

  const savePassword = async () => {
    const s = getSession();
    if (!s) return;
    if (!pw.current || !pw.next) return toast.error("Enter your current and new password");
    setBusy("password");
    try {
      await changePassword(s.id, pw.current, pw.next);
      setPw({ current: "", next: "" });
      toast.success("Password updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not change password");
    } finally {
      setBusy(null);
    }
  };

  const applyTheme = (v: string) => {
    setTheme(v);
    document.documentElement.classList.toggle("dark", v === "dark");
    localStorage.setItem("freshtwin_theme", v);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your profile, preferences, security and company workspace."
      />

      <Section title="Profile Information">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Full name</Label>
            <Input
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={profile.email} disabled />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Company</Label>
            <Input value={profile.company} disabled />
            <p className="text-xs text-muted-foreground">
              Your company is your shared workspace, so it can't be changed here.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={saveProfile} disabled={busy === "profile"}>
            {busy === "profile" ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </Section>

      <Section title="Preferences">
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Theme</div>
              <div className="text-xs text-muted-foreground">Choose light or dark appearance.</div>
            </div>
            <Select value={theme} onValueChange={applyTheme}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Alert notifications</div>
              <div className="text-xs text-muted-foreground">
                Show live alerts for temperature excursions, high-risk stock and overdue inspections
                in the header.
              </div>
            </div>
            <Switch
              checked={state.prefs.notifications}
              onCheckedChange={(v) => twin.setNotifications(v)}
            />
          </div>
        </div>
      </Section>

      <Section title="Security">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Current password</Label>
            <Input
              type="password"
              autoComplete="current-password"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>New password</Label>
            <Input
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-4">
          <Button variant="outline" onClick={savePassword} disabled={busy === "password"}>
            {busy === "password" ? "Updating..." : "Change password"}
          </Button>
        </div>
      </Section>

      <Section title="Company workspace">
        <div className="flex items-start gap-4">
          <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="text-sm space-y-1">
            <div className="font-medium">{state.companyName}</div>
            <div className="text-muted-foreground">
              Everyone who signs up with this company name shares the same live data, stored in
              Firestore: {state.sites.length} sites, {state.assets.length} assets,{" "}
              {state.batches.length} stock batches, {state.checks.length} compliance checks and{" "}
              {Object.values(state.readings)
                .reduce((t, r) => t + r.length, 0)
                .toLocaleString()}{" "}
              temperature readings (last 30 days).
            </div>
            <div className="text-xs text-muted-foreground">Workspace ID: {state.companyId}</div>
          </div>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h3 className="font-display font-semibold mb-4">{title}</h3>
      {children}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PageHeader } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getSession, setSession } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings – FreshTwin" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [profile, setProfile] = useState({ fullName: "", email: "", company: "" });
  const [theme, setTheme] = useState("light");
  const [notifications, setNotifications] = useState(true);

  useEffect(() => {
    const s = getSession();
    if (s) setProfile({ fullName: s.fullName, email: s.email, company: s.company });
    setTheme(localStorage.getItem("freshtwin_theme") ?? "light");
  }, []);

  const saveProfile = () => {
    const s = getSession();
    if (!s) return;
    setSession({ ...s, fullName: profile.fullName, company: profile.company });
    toast.success("Profile updated");
  };

  const applyTheme = (v: string) => {
    setTheme(v);
    document.documentElement.classList.toggle("dark", v === "dark");
    localStorage.setItem("freshtwin_theme", v);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Settings" description="Manage your profile, preferences and security." />

      <Section title="Profile Information">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2"><Label>Full name</Label><Input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={profile.email} disabled /></div>
          <div className="space-y-2 md:col-span-2"><Label>Company</Label><Input value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} /></div>
        </div>
        <div className="mt-4"><Button onClick={saveProfile}>Save changes</Button></div>
      </Section>

      <Section title="Preferences">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Theme</div>
              <div className="text-xs text-muted-foreground">Choose light or dark appearance.</div>
            </div>
            <Select value={theme} onValueChange={applyTheme}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Notifications</div>
              <div className="text-xs text-muted-foreground">Receive alerts for high-risk products and compliance issues.</div>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>
        </div>
      </Section>

      <Section title="Security">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2"><Label>Current password</Label><Input type="password" /></div>
          <div className="space-y-2"><Label>New password</Label><Input type="password" /></div>
        </div>
        <div className="mt-4"><Button variant="outline" onClick={() => toast.success("Password updated")}>Change password</Button></div>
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

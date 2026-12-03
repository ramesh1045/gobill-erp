import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { DataCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Camera, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/app/profile")({
  head: () => ({
    meta: [{ title: "User Profile — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { adminProfile, updateAdminProfile, changePassword } = useAuth();
  const [fullName, setFullName] = useState(adminProfile.full_name);
  const [email, setEmail] = useState(adminProfile.email);
  const [username, setUsername] = useState(adminProfile.username);
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [phone, setPhone] = useState(adminProfile.phone);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(adminProfile.avatar_url);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const initials =
    (fullName || email || "?")
      .split(/[.\s@]/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "?";

  const onPickPhoto = () => fileRef.current?.click();

  const onPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Photo must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!email.trim() || !username.trim()) {
      toast.error("Email and username are required");
      return;
    }
    setSaving(true);
    if (password) {
      if (password.length < 8) {
        setSaving(false);
        toast.error("New password must be at least 8 characters");
        return;
      }
      const err = await changePassword(currentPassword, password);
      if (err) {
        setSaving(false);
        toast.error(err);
        return;
      }
      setPassword("");
      setCurrentPassword("");
    }
    try {
      await updateAdminProfile({
        full_name: fullName.trim(),
        email: email.trim(),
        username: username.trim(),
        phone: phone.trim(),
        avatar_url: avatarUrl,
      });
    } catch (e) {
      setSaving(false);
      toast.error(e instanceof Error ? e.message : "Could not update profile");
      return;
    }
    setSaving(false);
    toast.success("Profile updated.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Profile"
        subtitle="Manage your personal account details."
        actions={<></>}
      />

      <DataCard className="p-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onPickPhoto}
            className="relative h-16 w-16 rounded-2xl overflow-hidden bg-gradient-primary text-primary-foreground grid place-items-center text-xl font-bold shadow-glow group"
            aria-label="Change profile photo"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              initials
            )}
            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 grid place-items-center transition">
              <Camera className="h-5 w-5 text-white" />
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPhotoChange}
          />
          <div>
            <div className="text-lg font-semibold">{fullName || "Admin User"}</div>
            <div className="text-sm text-muted-foreground">{email}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Role · Administrator</div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username">Username</Label>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Required to change password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">New password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                autoComplete="new-password"
                placeholder="Leave blank to keep current"
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role">Role</Label>
            <Input id="role" value="Administrator" readOnly />
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <Button
            onClick={save}
            disabled={saving}
            className="rounded-full h-10 px-5 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </DataCard>
    </div>
  );
}

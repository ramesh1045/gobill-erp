import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  Search,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import {
  NOTIFICATION_CHANNELS,
  userCompany,
  userNotifications,
  type NotificationChannel,
  type UserNotification,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/notifications")({
  head: () => ({
    meta: [
      { title: "Notification Center — GoBill ERP" },
      {
        name: "description",
        content: "SMS, WhatsApp, Email and push notifications for your GoBill company.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserNotificationsPage,
});

const channelIcon: Record<NotificationChannel, typeof Mail> = {
  SMS: Phone,
  WhatsApp: MessageSquareText,
  Email: Mail,
  "Push Notification": Smartphone,
};

const toneClass: Record<UserNotification["tone"], string> = {
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  error: "bg-destructive/15 text-destructive",
};

function UserNotificationsPage() {
  const [loading] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(userNotifications.map((n) => [n.id, n.read])),
  );
  const [q, setQ] = useState("");
  const [channel, setChannel] = useState<string>("all");
  const [readFilter, setReadFilter] = useState<string>("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return userNotifications.filter((n) => {
      const isRead = readIds[n.id] ?? n.read;
      if (channel !== "all" && n.channel !== channel) return false;
      if (readFilter === "read" && !isRead) return false;
      if (readFilter === "unread" && isRead) return false;
      if (!needle) return true;
      return [n.title, n.message, n.channel].join(" ").toLowerCase().includes(needle);
    });
  }, [q, channel, readFilter, readIds]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !(readIds[n.id] ?? n.read)).length,
    [readIds],
  );

  const markRead = (id: string) => {
    setReadIds((s) => ({ ...s, [id]: true }));
    toast.success("Marked as read");
  };

  const markAllRead = () => {
    setReadIds(Object.fromEntries(userNotifications.map((n) => [n.id, true])));
    toast.success("All notifications marked as read");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        subtitle={`All SMS, WhatsApp, Email and push alerts for ${userCompany.name} (${userCompany.code}).`}
        actions={
          <Button
            variant="outline"
            className="rounded-full h-10 gap-1.5"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read{unreadCount > 0 ? ` (${unreadCount})` : ""}
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {NOTIFICATION_CHANNELS.map((c) => {
          const Icon = channelIcon[c];
          const total = userNotifications.filter((n) => n.channel === c).length;
          const unread = userNotifications.filter(
            (n) => n.channel === c && !(readIds[n.id] ?? n.read),
          ).length;
          return (
            <DataCard key={c} className="p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="h-4 w-4" />
                {c}
              </div>
              <div className="mt-1 text-xl font-extrabold tracking-tight">{total}</div>
              <div className="text-xs text-muted-foreground">{unread} unread</div>
            </DataCard>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search notifications..."
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger className="w-[180px] h-10 rounded-full">
            <SelectValue placeholder="All channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All channels</SelectItem>
            {NOTIFICATION_CHANNELS.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={readFilter} onValueChange={setReadFilter}>
          <SelectTrigger className="w-[150px] h-10 rounded-full">
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Read & unread</SelectItem>
            <SelectItem value="unread">Unread</SelectItem>
            <SelectItem value="read">Read</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto text-xs text-muted-foreground">
          {rows.length} of {userNotifications.length}
        </div>
      </div>

      <DataCard className="divide-y">
        {loading && (
          <div className="p-10 text-center text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
            Loading…
          </div>
        )}
        {!loading && rows.length === 0 && (
          <div className="p-10 text-center">
            <Bell className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <div className="mt-2 text-sm font-medium">No notifications found</div>
            <div className="text-xs text-muted-foreground mt-1">
              Try a different search or filter — new alerts from GoBill will appear here.
            </div>
          </div>
        )}
        {!loading &&
          rows.map((n) => {
            const isRead = readIds[n.id] ?? n.read;
            const Icon = channelIcon[n.channel];
            return (
              <div
                key={n.id}
                className={`p-4 flex items-start gap-3 hover:bg-accent/40 transition ${isRead ? "opacity-60" : ""}`}
              >
                <div
                  className={`h-9 w-9 rounded-xl grid place-items-center shrink-0 ${toneClass[n.tone]}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{n.title}</span>
                    {!isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                    <StatusBadge status={isRead ? "Received" : "Pending"} />
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {n.channel} · {n.dateTime}
                  </div>
                </div>
                {!isRead && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full gap-1.5 shrink-0"
                    onClick={() => markRead(n.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark read
                  </Button>
                )}
              </div>
            );
          })}
      </DataCard>
    </div>
  );
}

import type { AppNotification, StoreConfig } from "@/lib/store/schema";

// Notifications live in the store JSON, so keep only the most recent ones.
const MAX_NOTIFICATIONS = 500;

export function notify(
  config: StoreConfig,
  input: Pick<AppNotification, "audience" | "title" | "body"> &
    Partial<Pick<AppNotification, "memberId" | "link">>,
) {
  const entry: AppNotification = {
    id: `N-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
    read: false,
    createdAt: new Date().toISOString(),
    ...input,
  };
  config.notifications = [entry, ...config.notifications].slice(0, MAX_NOTIFICATIONS);
}

export function markNotificationsRead(
  config: StoreConfig,
  match: (entry: AppNotification) => boolean,
) {
  config.notifications = config.notifications.map((entry) =>
    match(entry) ? { ...entry, read: true } : entry,
  );
}

export function memberNotifications(config: StoreConfig, memberId: string) {
  return config.notifications.filter(
    (entry) => entry.audience === "member" && entry.memberId === memberId,
  );
}

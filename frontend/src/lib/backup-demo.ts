// Backup Center — local demo store.
// Frontend-only prototype data; the shapes mirror the future backup API so the
// module can be pointed at a backend later without UI changes.

import { useCallback, useEffect, useState } from "react";
import type { BackupStatus, BackupType, StorageLocation, VerificationStatus } from "@/lib/backup";

export type DemoBackup = {
  id: string;
  backup_id: string;
  name: string;
  backup_type: BackupType;
  trigger_type: "manual" | "automatic" | "scheduled";
  status: BackupStatus | "scheduled";
  size_bytes: number;
  storage_location: StorageLocation;
  checksum: string;
  verification_status: VerificationStatus;
  restore_status: "not_restored" | "restoring" | "restored";
  created_by: string;
  notes: string | null;
  created_at: string;
  completed_at: string | null;
};

export type DemoSchedule = {
  id: string;
  name: string;
  frequency: "daily" | "weekly" | "monthly";
  backup_type: BackupType;
  run_time: string;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string;
};

export type DemoSettings = {
  auto_backup_enabled: boolean;
  frequency: "daily" | "weekly" | "monthly";
  backup_time: string;
  retention_days: number;
  max_backups: number;
  storage_target: "local" | "cloud" | "both";
  storage_quota_gb: number;
};

export type DemoRestore = {
  id: string;
  backup_name: string;
  scope: "full" | "database" | "files" | "configuration";
  status: BackupStatus;
  restored_by: string;
  created_at: string;
};

const KEY = "gobill.backup.demo";
const uid = () => Math.random().toString(36).slice(2, 10);
const iso = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString();
const isoIn = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

export const makeChecksum = () =>
  `sha256:${Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")}`;

export const SIZE_BY_TYPE: Record<BackupType, number> = {
  full: 5_260_000_000,
  database: 480_000_000,
  files: 1_100_000_000,
  media: 900_000_000,
  configuration: 3_400_000,
};

export const estimatedSize = (type: BackupType) =>
  Math.round(SIZE_BY_TYPE[type] * (0.85 + Math.random() * 0.3));

export type DemoState = {
  backups: DemoBackup[];
  schedules: DemoSchedule[];
  settings: DemoSettings;
  restores: DemoRestore[];
};

function seedBackup(
  i: number,
  name: string,
  type: BackupType,
  trigger: DemoBackup["trigger_type"],
  status: DemoBackup["status"],
  minutesAgo: number,
  by: string,
  verification: VerificationStatus = "verified",
): DemoBackup {
  return {
    id: `bkp-${i}`,
    backup_id: `BKP-${String(1000 + i)}`,
    name,
    backup_type: type,
    trigger_type: trigger,
    status,
    size_bytes: status === "completed" ? Math.round(SIZE_BY_TYPE[type] * (0.8 + (i % 5) / 10)) : 0,
    storage_location: i % 3 === 0 ? "local" : "cloud",
    checksum: makeChecksum(),
    verification_status: status === "completed" ? verification : "unverified",
    restore_status: i === 4 ? "restored" : "not_restored",
    created_by: by,
    notes: null,
    created_at: iso(minutesAgo),
    completed_at: status === "completed" ? iso(minutesAgo - 6) : null,
  };
}

export function seedState(): DemoState {
  return {
    backups: [
      seedBackup(
        1,
        "Nightly Full Backup",
        "full",
        "automatic",
        "completed",
        240,
        "System Scheduler",
      ),
      seedBackup(
        2,
        "Database Snapshot — Pre-update",
        "database",
        "manual",
        "completed",
        700,
        "Rahul Mehta",
      ),
      seedBackup(
        3,
        "Media Library Backup",
        "media",
        "automatic",
        "completed",
        1_500,
        "System Scheduler",
      ),
      seedBackup(
        4,
        "Configuration Backup",
        "configuration",
        "manual",
        "completed",
        2_600,
        "Anita Sharma",
      ),
      seedBackup(
        5,
        "Weekly Full Backup",
        "full",
        "automatic",
        "completed",
        4_100,
        "System Scheduler",
        "unverified",
      ),
      seedBackup(6, "Files Backup — Documents", "files", "manual", "failed", 5_400, "Vikram Nair"),
      seedBackup(
        7,
        "Database Snapshot — Month End",
        "database",
        "automatic",
        "completed",
        9_000,
        "System Scheduler",
      ),
      {
        ...seedBackup(
          8,
          "Upcoming Nightly Backup",
          "full",
          "scheduled",
          "scheduled",
          -600,
          "System Scheduler",
        ),
        completed_at: null,
        size_bytes: 0,
        verification_status: "unverified",
      },
    ],
    schedules: [
      {
        id: uid(),
        name: "Nightly Full Backup",
        frequency: "daily",
        backup_type: "full",
        run_time: "02:00",
        is_active: true,
        last_run_at: iso(240),
        next_run_at: isoIn(600),
      },
      {
        id: uid(),
        name: "Weekly Media Backup",
        frequency: "weekly",
        backup_type: "media",
        run_time: "23:30",
        is_active: true,
        last_run_at: iso(1_500),
        next_run_at: isoIn(4_320),
      },
      {
        id: uid(),
        name: "Monthly Archive",
        frequency: "monthly",
        backup_type: "database",
        run_time: "01:00",
        is_active: false,
        last_run_at: iso(9_000),
        next_run_at: isoIn(20_000),
      },
    ],
    settings: {
      auto_backup_enabled: true,
      frequency: "daily",
      backup_time: "02:00",
      retention_days: 365,
      max_backups: 60,
      storage_target: "both",
      storage_quota_gb: 100,
    },
    restores: [
      {
        id: uid(),
        backup_name: "Configuration Backup",
        scope: "configuration",
        status: "completed",
        restored_by: "Anita Sharma",
        created_at: iso(2_400),
      },
    ],
  };
}

/** Persisted demo state so actions survive navigation and reloads. */
export function useBackupDemo() {
  const [state, setState] = useState<DemoState>(() => seedState());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setState(JSON.parse(raw) as DemoState);
    } catch {
      /* keep seeded state */
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }, [state]);

  const reset = useCallback(() => setState(seedState()), []);
  return { state, setState, reset };
}

export const nextBackupId = (backups: DemoBackup[]) => `BKP-${1000 + backups.length + 1}`;

export const newUid = uid;

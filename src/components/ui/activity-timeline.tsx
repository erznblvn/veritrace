
"use client";

import {
  Activity as ActivityIcon,
  ArrowLeftRight,
  CheckCircle2,
  Plus,
  Wrench,
  ShieldCheck,
  Clock3,
  Radio,
} from "lucide-react";

type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: string;
};

type ActivityTimelineProps = {
  activities: ActivityItem[];
  isLoading?: boolean;
};

function getActivityStyle(title: string, icon?: string) {
  const normalized = `${title} ${icon || ""}`.toLowerCase();

  if (
    normalized.includes("registered") ||
    normalized.includes("register")
  ) {
    return {
      Icon: Plus,
      iconClass: "bg-blue-400/10 text-blue-300 ring-blue-400/20",
      dotClass: "bg-blue-400",
      badgeClass: "bg-blue-400/10 text-blue-300 border-blue-400/15",
      label: "Registration",
    };
  }

  if (
    normalized.includes("verified") ||
    normalized.includes("verification")
  ) {
    return {
      Icon: ShieldCheck,
      iconClass: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
      dotClass: "bg-emerald-400",
      badgeClass: "bg-emerald-400/10 text-emerald-300 border-emerald-400/15",
      label: "Verification",
    };
  }

  if (
    normalized.includes("service") ||
    normalized.includes("maintenance") ||
    normalized.includes("servis")
  ) {
    return {
      Icon: Wrench,
      iconClass: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
      dotClass: "bg-amber-400",
      badgeClass: "bg-amber-400/10 text-amber-300 border-amber-400/15",
      label: "Maintenance",
    };
  }

  if (
    normalized.includes("ownership") ||
    normalized.includes("transfer") ||
    normalized.includes("owner")
  ) {
    return {
      Icon: ArrowLeftRight,
      iconClass: "bg-violet-400/10 text-violet-300 ring-violet-400/20",
      dotClass: "bg-violet-400",
      badgeClass: "bg-violet-400/10 text-violet-300 border-violet-400/15",
      label: "Ownership",
    };
  }

  return {
    Icon: ActivityIcon,
    iconClass: "bg-white/[0.06] text-slate-300 ring-white/10",
    dotClass: "bg-slate-400",
    badgeClass: "bg-white/[0.06] text-slate-300 border-white/10",
    label: "Blockchain Event",
  };
}

function ActivitySkeleton() {
  return (
    <div className="space-y-6 px-5 py-6 sm:px-6">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex gap-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-white/[0.06]" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="h-3 w-40 animate-pulse rounded bg-white/[0.07]" />
            <div className="h-3 w-full max-w-sm animate-pulse rounded bg-white/[0.05]" />
            <div className="h-2.5 w-24 animate-pulse rounded bg-white/[0.04]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ActivityTimeline({
  activities,
  isLoading = false,
}: ActivityTimelineProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1626] shadow-[0_16px_50px_rgba(0,0,0,0.2)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] px-5 py-5 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/10 text-cyan-300">
              <ActivityIcon size={17} />
            </span>

            <div>
              <h3 className="font-semibold text-slate-100">
                Blockchain Activity
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Riwayat aktivitas perangkat secara on-chain
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1.5 text-[10px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Sepolia
          </span>

          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium tabular-nums text-slate-400">
            {activities.length}{" "}
            {activities.length === 1 ? "Activity" : "Activities"}
          </span>
        </div>
      </div>

      {/* Content */}
      {isLoading && activities.length === 0 ? (
        <ActivitySkeleton />
      ) : activities.length > 0 ? (
        <ol className="px-5 py-6 sm:px-6">
          {activities.map((activity, index) => {
            const style = getActivityStyle(
              activity.title,
              activity.icon,
            );
            const Icon = style.Icon;
            const isLast = index === activities.length - 1;

            return (
              <li
                key={activity.id}
                className="relative flex gap-4 pb-7 last:pb-0"
              >
                {/* Timeline line */}
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-[19px] top-11 w-px bg-gradient-to-b from-white/15 to-white/[0.03]"
                  />
                )}

                {/* Icon */}
                <span
                  className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${style.iconClass}`}
                >
                  <Icon
                    size={17}
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                </span>

                {/* Activity detail */}
                <div className="min-w-0 flex-1 rounded-xl border border-white/[0.06] bg-white/[0.015] p-4 transition hover:border-white/[0.11] hover:bg-white/[0.025]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-slate-100">
                          {activity.title}
                        </h4>

                        <span
                          className={`rounded-md border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${style.badgeClass}`}
                        >
                          {style.label}
                        </span>
                      </div>

                      <p className="mt-2 break-words text-xs leading-6 text-slate-400">
                        {activity.detail}
                      </p>
                    </div>

                    <span className="flex shrink-0 items-center gap-1.5 text-[10px] tabular-nums text-slate-500">
                      <Clock3 size={12} />
                      {activity.time}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.03] text-slate-500">
            {isLoading ? (
              <Radio size={22} className="animate-pulse" />
            ) : (
              <ActivityIcon size={22} />
            )}
          </span>

          <p className="mt-4 text-sm font-semibold text-slate-200">
            {isLoading
              ? "Mengambil aktivitas blockchain..."
              : "Belum ada aktivitas"}
          </p>

          <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
            {isLoading
              ? "Menghubungkan dan membaca riwayat dari Ethereum Sepolia."
              : "Aktivitas registrasi, verifikasi, perpindahan kepemilikan, dan servis akan muncul di sini."}
          </p>
        </div>
      )}

      {/* Footer */}
      {activities.length > 0 && (
        <div className="flex items-center gap-2 border-t border-white/[0.06] px-5 py-3.5 sm:px-6">
          <ShieldCheck size={13} className="text-emerald-400" />
          <p className="text-[10px] text-slate-500">
            Aktivitas ditampilkan berdasarkan data yang dibaca dari blockchain.
          </p>
        </div>
      )}
    </section>
  );
}

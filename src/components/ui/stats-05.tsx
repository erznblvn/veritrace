import * as React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

type StatItem = { label: string; value: string | number; detail: string; icon: React.ReactNode; tone?: "blue" | "emerald" | "amber" | "slate"; };
interface Stats05Props { items: StatItem[]; className?: string; }

const iconTones: Record<NonNullable<StatItem["tone"]>, string> = {
  blue: "bg-cyan-400/10 text-cyan-300 ring-cyan-400/15",
  emerald: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/15",
  amber: "bg-amber-400/10 text-amber-300 ring-amber-400/15",
  slate: "bg-white/[0.06] text-slate-300 ring-white/10",
};

export default function Stats05({ items, className }: Stats05Props) {
  return (
    <dl className={cn("grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {items.map((item, index) => (
        <div key={item.label} className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#111e32] to-[#0b1422] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/25 hover:shadow-[0_18px_55px_rgba(8,145,178,0.09)]">
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-cyan-400/[0.035] blur-2xl transition group-hover:bg-cyan-400/10" />
          <div className="relative flex items-start justify-between gap-3">
            <dt className="truncate pt-1 text-sm font-medium text-slate-400">{item.label}</dt>
            <span aria-hidden="true" className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ring-1 ring-inset", iconTones[item.tone ?? "slate"])}>{item.icon}</span>
          </div>
          <dd className="relative mt-3 text-3xl font-semibold tracking-tight text-white">{item.value}</dd>
          <p className="relative mt-1 text-xs text-slate-500">{item.detail}</p>
          <div className="mt-5 h-px w-full bg-gradient-to-r from-cyan-400/25 via-white/[0.05] to-transparent" />
          <p className="mt-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">VERITRACE METRICS · 0{index + 1}</p>
        </div>
      ))}
    </dl>
  );
}

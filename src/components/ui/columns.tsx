
"use client";

import { createColumnHelper } from "@tanstack/react-table";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  MoreHorizontal,
  ShieldAlert,
  ShieldCheck,
  Eye,
} from "lucide-react";
import { CONTRACT_ADDRESS } from "@/lib/contract";
import { type DataTableFeatures } from "./data-table-features";

export type DeviceRow = {
  id: number;
  name: string;
  brand: string;
  model: string;
  serialHash: string;
  currentOwner: string;
  verified: boolean;
  metadataCID: string;
};

const columnHelper = createColumnHelper<DataTableFeatures, DeviceRow>();

function shortenAddress(address: string) {
  if (!address) return "—";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function getIpfsGatewayUrl(cid: string) {
  const configuredGateway =
    process.env.NEXT_PUBLIC_GATEWAY_URL?.trim() ||
    "https://gateway.pinata.cloud";

  const gateway = /^https?:\/\//i.test(configuredGateway)
    ? configuredGateway.replace(/\/+$/, "")
    : `https://${configuredGateway.replace(/\/+$/, "")}`;

  return `${gateway}/ipfs/${encodeURIComponent(cid)}`;
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
  } catch (error) {
    console.error("Gagal menyalin teks:", error);
  }
}

export function createDeviceColumns(
  onViewDetails: (device: DeviceRow) => void,
) {
  return columnHelper.columns([
    columnHelper.accessor("name", {
      header: "Perangkat",
      cell: ({ row }) => (
        <div className="min-w-44">
          <p className="font-semibold text-slate-100">
            {row.original.name}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {row.original.brand} · {row.original.model}
          </p>
        </div>
      ),
      filterFn: "includesString",
      sortFn: "text",
    }),

    columnHelper.accessor("id", {
      header: "Device ID",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs font-medium text-slate-400">
          #{getValue()}
        </span>
      ),
      sortFn: "alphanumeric",
    }),

    columnHelper.accessor("currentOwner", {
      header: "Pemilik Saat Ini",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-slate-400">
          {shortenAddress(getValue())}
        </span>
      ),
      sortFn: "text",
    }),

    columnHelper.accessor("verified", {
      header: "Status",
      cell: ({ getValue }) =>
        getValue() ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
            <Check className="h-3 w-3" />
            Terverifikasi
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
            <ShieldAlert className="h-3 w-3" />
            Menunggu
          </span>
        ),
    }),

    columnHelper.display({
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const device = row.original;
        const cid = device.metadataCID?.trim() || "";
        const hasDocument = Boolean(cid);
        const documentUrl = hasDocument
          ? getIpfsGatewayUrl(cid)
          : "";

        return (
          <details className="group relative flex justify-end">
            <summary
              className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white [&::-webkit-details-marker]:hidden"
              aria-label={`Aksi perangkat ${device.name}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </summary>

            <div className="absolute right-0 top-9 z-20 w-56 rounded-xl border border-white/10 bg-[#111d30] p-1.5 shadow-2xl shadow-black/50">
              <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Aksi perangkat
              </p>

              <a
                href={`/verify?id=${device.id}`}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Verify Product
                <ExternalLink className="ml-auto h-3 w-3" />
              </a>

              <button
                type="button"
                onClick={() => onViewDetails(device)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-cyan-300 hover:bg-cyan-400/10"
              >
                <Eye className="h-3.5 w-3.5" />
                View Device Details
              </button>

              {hasDocument ? (
                <>
                  <a
                    href={documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-400/10"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Lihat dokumen IPFS
                    <ExternalLink className="ml-auto h-3 w-3" />
                  </a>

                  <button
                    type="button"
                    onClick={() => copyText(cid)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.07]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Salin CID dokumen
                  </button>
                </>
              ) : (
                <div className="px-3 py-2 text-xs leading-relaxed text-slate-500">
                  <FileText className="mb-2 h-4 w-4" />
                  Belum ada dokumen IPFS untuk perangkat ini.
                </div>
              )}

              <button
                type="button"
                onClick={() => copyText(String(device.id))}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.07]"
              >
                <Copy className="h-3.5 w-3.5" />
                Salin Device ID
              </button>

              <button
                type="button"
                onClick={() => copyText(device.currentOwner)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.07]"
              >
                <Copy className="h-3.5 w-3.5" />
                Salin alamat pemilik
              </button>

              <a
                href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.07]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Buka smart contract
              </a>
            </div>
          </details>
        );
      },
    }),
  ]);
}

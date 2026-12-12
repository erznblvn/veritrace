
"use client";

import { useState } from "react";
import { ExternalLink, FileText, X, ShieldCheck, Clock, UserRound, Hash } from "lucide-react";

type ServiceRecord = {
  id: string;
  deviceId: number;
  deviceName: string;
  description: string;
  documentCID: string;
  technician: string;
  timestamp: number;
};

type Props = {
  record: ServiceRecord;
};

const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";

const CONTRACT_ADDRESS =
  "0xA939bEB309c65860904CD14B50638d24ad36c846";

function formatDate(timestamp: number) {
  if (!timestamp) return "-";

  return new Date(timestamp * 1000).toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function shortenAddress(address: string) {
  if (!address) return "-";
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

export default function ServiceRecordDetail({ record }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/15"
      >
        <FileText size={15} />
        View Details
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-detail-title"
            className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#0d1626] shadow-2xl shadow-black/50"
          >
            <div className="relative border-b border-white/[0.08] bg-gradient-to-r from-[#12243b] to-[#0d1626] p-6">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup detail"
                className="absolute right-5 top-5 rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                <ShieldCheck size={15} />
                VeriTrace Service Record
              </div>

              <h2
                id="service-detail-title"
                className="mt-4 pr-10 text-2xl font-semibold text-white"
              >
                Detail Catatan Servis
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Informasi perawatan perangkat yang tercatat pada blockchain.
              </p>

              <div className="mt-5 inline-flex rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300">
                Device #{record.deviceId}
              </div>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <p className="text-xs text-slate-500">Nama perangkat</p>
                <h3 className="mt-1 text-lg font-semibold text-white">
                  {record.deviceName}
                </h3>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Deskripsi pekerjaan
                </p>
                <div className="rounded-xl border border-white/[0.08] bg-[#080f1c] p-4">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">
                    {record.description}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Clock size={15} />
                    <span className="text-xs">Tanggal pencatatan</span>
                  </div>
                  <p className="mt-2 text-sm font-medium leading-6 text-white">
                    {formatDate(record.timestamp)}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex items-center gap-2 text-slate-500">
                    <UserRound size={15} />
                    <span className="text-xs">Wallet teknisi</span>
                  </div>
                  <p
                    title={record.technician}
                    className="mt-2 break-all text-sm font-medium text-white"
                  >
                    {shortenAddress(record.technician)}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard.writeText(record.technician)
                    }
                    className="mt-2 text-xs text-cyan-300 hover:text-cyan-200"
                  >
                    Salin alamat wallet
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Hash size={15} />
                  <span className="text-xs">Identitas catatan</span>
                </div>
                <p className="mt-2 break-all text-xs text-slate-300">
                  {record.id}
                </p>
              </div>

              <div>
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Dokumen pendukung
                </p>

                {record.documentCID ? (
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium text-white">
                        <FileText size={16} className="text-cyan-300" />
                        Dokumen tersimpan di IPFS
                      </div>
                      <p className="mt-2 break-all text-xs text-slate-500">
                        CID: {record.documentCID}
                      </p>
                    </div>

                    <a
                      href={`${IPFS_GATEWAY}${encodeURIComponent(record.documentCID)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-400"
                    >
                      Buka Dokumen
                      <ExternalLink size={14} />
                    </a>
                  </div>
                ) : (
                  <p className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 text-sm text-slate-500">
                    Tidak ada dokumen pendukung untuk catatan ini.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#080f1c] p-4">
                <p className="text-xs text-slate-500">
                  Blockchain record
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  Ethereum Sepolia
                </p>
                <a
                  href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  Lihat Smart Contract
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>

            <div className="border-t border-white/[0.08] px-6 py-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
              >
                Tutup Detail
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

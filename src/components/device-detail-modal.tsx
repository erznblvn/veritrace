
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BrowserProvider,
  Contract,
} from "ethers";
import { QRCodeCanvas } from "qrcode.react";
import {
  X,
  ShieldCheck,
  ShieldAlert,
  Clock,
  UserRound,
  Hash,
  FileText,
  ExternalLink,
  Loader2,
  Smartphone,
  Copy,
  Check,
  ArrowRightLeft,
  History,
  QrCode,
  Download,
  Link2,
} from "lucide-react";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/lib/contract";
import type { DeviceRow } from "@/components/ui/columns";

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
  device: DeviceRow;
  serviceRecords: ServiceRecord[];
  onClose: () => void;
};

const IPFS_GATEWAY =
  process.env.NEXT_PUBLIC_GATEWAY_URL?.trim() ||
  "https://gateway.pinata.cloud";

function getIpfsUrl(cid: string) {
  const gateway = /^https?:\/\//i.test(IPFS_GATEWAY)
    ? IPFS_GATEWAY.replace(/\/+$/, "")
    : `https://${IPFS_GATEWAY.replace(/\/+$/, "")}`;

  return `${gateway}/ipfs/${encodeURIComponent(cid)}`;
}

function formatDate(timestamp: number) {
  if (!timestamp) return "—";

  return new Date(timestamp * 1000).toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function shortenAddress(address: string) {
  if (!address) return "—";
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

export default function DeviceDetailModal({
  device,
  serviceRecords,
  onClose,
}: Props) {
  const [ownershipHistory, setOwnershipHistory] = useState<string[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");

  const qrContainerRef = useRef<HTMLDivElement>(null);

  const sortedServices = useMemo(
    () =>
      [...serviceRecords].sort(
        (a, b) => b.timestamp - a.timestamp,
      ),
    [serviceRecords],
  );

  const transferCount = Math.max(ownershipHistory.length - 1, 0);

  // Membuat URL verifikasi unik untuk setiap perangkat.
  useEffect(() => {
    setVerificationUrl(
      `${window.location.origin}/verify?id=${device.id}`,
    );
  }, [device.id]);

  // Mengambil riwayat kepemilikan dari blockchain.
  useEffect(() => {
    let cancelled = false;

    async function loadOwnershipHistory() {
      try {
        setIsLoadingHistory(true);
        setHistoryError("");

        if (!window.ethereum) {
          throw new Error("MetaMask belum tersedia di browser.");
        }

        const provider = new BrowserProvider(window.ethereum);
        const contract = new Contract(
          CONTRACT_ADDRESS,
          CONTRACT_ABI,
          provider,
        );

        const result = await contract.getOwnershipHistory(device.id);
        const owners = Array.from(result as Iterable<string>);

        if (!cancelled) {
          setOwnershipHistory(owners);
        }
      } catch (error) {
        console.error("Gagal mengambil riwayat kepemilikan:", error);

        if (!cancelled) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : "Gagal mengambil riwayat kepemilikan.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingHistory(false);
        }
      }
    }

    loadOwnershipHistory();

    return () => {
      cancelled = true;
    };
  }, [device.id]);

  async function handleCopy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);

      window.setTimeout(() => {
        setCopiedKey((current) =>
          current === key ? "" : current,
        );
      }, 1800);
    } catch (error) {
      console.error("Gagal menyalin teks:", error);
    }
  }

  function handleDownloadQr() {
    const canvas =
      qrContainerRef.current?.querySelector("canvas");

    if (!canvas) {
      console.error("QR Code belum tersedia.");
      return;
    }

    const downloadUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = `VERITRACE-QR-Device-${device.id}.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function CopyButton({
    value,
    copyKey,
  }: {
    value: string;
    copyKey: string;
  }) {
    const copied = copiedKey === copyKey;

    return (
      <button
        type="button"
        onClick={() => handleCopy(value, copyKey)}
        title="Salin"
        aria-label="Salin teks"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[11px] font-medium text-slate-400 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-300"
      >
        {copied ? (
          <>
            <Check size={13} />
            Tersalin
          </>
        ) : (
          <>
            <Copy size={13} />
            Salin
          </>
        )}
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-detail-title"
        className="my-auto max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/10 bg-[#0d1626] shadow-2xl shadow-black/50"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-white/[0.08] bg-[#101d30]/95 p-5 backdrop-blur sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
              <ShieldCheck size={15} />
              VeriTrace Device Profile
            </div>

            <h2
              id="device-detail-title"
              className="mt-3 text-2xl font-semibold text-white"
            >
              Detail Perangkat
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Informasi dan rekam jejak perangkat pada blockchain.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail perangkat"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-7 p-5 sm:p-6">
          {/* Identitas perangkat */}
          <section className="rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.08] to-blue-500/[0.02] p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <Smartphone size={23} />
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Device #{device.id}
                  </p>
                  <h3 className="mt-1 text-xl font-semibold text-white">
                    {device.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    {device.brand} · {device.model}
                  </p>
                </div>
              </div>

              {device.verified ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <ShieldCheck size={14} />
                  Terverifikasi
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <ShieldAlert size={14} />
                  Menunggu verifikasi
                </span>
              )}
            </div>
          </section>

          {/* QR Code Verifikasi */}
          <section className="overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.07] to-blue-500/[0.03] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <QrCode size={18} className="text-cyan-300" />
              <h3 className="text-sm font-semibold text-white">
                QR Code Verifikasi Produk
              </h3>
            </div>

            <p className="mt-2 text-xs leading-5 text-slate-400">
              Scan QR Code ini untuk melihat keaslian dan riwayat
              perangkat melalui halaman Public Verification VERITRACE.
            </p>

            <div className="mt-5 flex flex-col items-center">
              <div
                ref={qrContainerRef}
                className="rounded-2xl bg-white p-4 shadow-xl shadow-black/20"
              >
                {verificationUrl ? (
                  <QRCodeCanvas
                    value={verificationUrl}
                    size={220}
                    level="H"
                    bgColor="#ffffff"
                    fgColor="#07111f"
                    includeMargin
                  />
                ) : (
                  <div className="flex h-[220px] w-[220px] items-center justify-center text-sm text-slate-500">
                    Membuat QR Code...
                  </div>
                )}
              </div>

              <p className="mt-4 text-xs font-semibold text-cyan-300">
                VERITRACE · DEVICE #{device.id}
              </p>
            </div>

            <div className="mt-5 rounded-xl border border-white/[0.08] bg-black/20 p-3">
              <div className="flex items-center gap-2 text-slate-500">
                <Link2 size={13} />
                <span className="text-[11px] font-medium">
                  Link Verifikasi
                </span>
              </div>

              <p className="mt-2 break-all font-mono text-xs leading-5 text-slate-300">
                {verificationUrl || "Menyiapkan link..."}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  handleCopy(verificationUrl, "verification-url")
                }
                disabled={!verificationUrl}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                {copiedKey === "verification-url" ? (
                  <>
                    <Check size={15} />
                    Link Tersalin
                  </>
                ) : (
                  <>
                    <Copy size={15} />
                    Salin Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!verificationUrl}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={15} />
                Download QR PNG
              </button>
            </div>
          </section>

          {/* Statistik */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2 text-slate-500">
                <History size={15} />
                <span className="text-xs">Pemilik</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {ownershipHistory.length || "—"}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Total tercatat
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2 text-slate-500">
                <ArrowRightLeft size={15} />
                <span className="text-xs">Perpindahan</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {isLoadingHistory ? "—" : transferCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Riwayat transfer
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:col-span-1">
              <div className="flex items-center gap-2 text-slate-500">
                <FileText size={15} />
                <span className="text-xs">Catatan servis</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {serviceRecords.length}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Total tercatat
              </p>
            </div>
          </section>

          {/* Informasi perangkat */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-white">
              Informasi Perangkat
            </h3>

            <div className="space-y-3">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-xs text-slate-500">
                  Pemilik saat ini
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p
                    title={device.currentOwner}
                    className="break-all font-mono text-sm text-white"
                  >
                    {shortenAddress(device.currentOwner)}
                  </p>
                  <CopyButton
                    value={device.currentOwner}
                    copyKey="current-owner"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-xs text-slate-500">Device ID</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">
                    #{device.id}
                  </p>
                  <CopyButton
                    value={String(device.id)}
                    copyKey="device-id"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Hash size={14} />
                  <span className="text-xs">Serial Number Hash</span>
                </div>
                <p className="mt-2 break-all font-mono text-xs leading-6 text-slate-300">
                  {device.serialHash || "Tidak tersedia"}
                </p>
                {device.serialHash && (
                  <div className="mt-3">
                    <CopyButton
                      value={device.serialHash}
                      copyKey="serial-hash"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Dokumen perangkat */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-white">
              Dokumen Perangkat
            </h3>

            {device.metadataCID ? (
              <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <FileText size={16} className="text-cyan-300" />
                  Dokumen tersimpan di IPFS
                </div>

                <p className="mt-3 break-all font-mono text-xs leading-5 text-slate-400">
                  {device.metadataCID}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={getIpfsUrl(device.metadataCID)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-400"
                  >
                    Buka Dokumen
                    <ExternalLink size={14} />
                  </a>

                  <CopyButton
                    value={device.metadataCID}
                    copyKey="metadata-cid"
                  />
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 text-sm text-slate-500">
                Belum ada dokumen IPFS untuk perangkat ini.
              </p>
            )}
          </section>

          {/* Riwayat kepemilikan */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <UserRound size={16} className="text-cyan-300" />
              <h3 className="text-sm font-semibold text-white">
                Riwayat Kepemilikan
              </h3>
            </div>

            {isLoadingHistory ? (
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] p-4 text-sm text-slate-400">
                <Loader2 size={16} className="animate-spin" />
                Mengambil riwayat dari blockchain...
              </div>
            ) : historyError ? (
              <p className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4 text-sm text-amber-300">
                {historyError}
              </p>
            ) : ownershipHistory.length > 0 ? (
              <div className="relative space-y-0 pl-1">
                {ownershipHistory.map((owner, index) => {
                  const isCurrent =
                    owner.toLowerCase() ===
                    device.currentOwner.toLowerCase();

                  const isLast = index === ownershipHistory.length - 1;

                  return (
                    <div
                      key={`${owner}-${index}`}
                      className="relative flex gap-4 pb-5 last:pb-0"
                    >
                      <div className="relative flex flex-col items-center">
                        <div
                          className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                            isCurrent
                              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                              : "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                          }`}
                        >
                          {isCurrent ? (
                            <Check size={14} />
                          ) : (
                            <UserRound size={14} />
                          )}
                        </div>

                        {!isLast && (
                          <div className="absolute top-8 h-full w-px bg-gradient-to-b from-cyan-400/30 to-white/5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-300">
                            Pemilik #{index + 1}
                          </p>

                          {isCurrent && (
                            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                              Pemilik sekarang
                            </span>
                          )}
                        </div>

                        <p className="mt-2 break-all font-mono text-xs leading-5 text-slate-400">
                          {owner}
                        </p>

                        <div className="mt-3">
                          <CopyButton
                            value={owner}
                            copyKey={`owner-${index}`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-white/[0.08] p-4 text-sm text-slate-500">
                Belum ada riwayat kepemilikan.
              </p>
            )}
          </section>

          {/* Riwayat servis */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Clock size={16} className="text-cyan-300" />
              <h3 className="text-sm font-semibold text-white">
                Riwayat Servis
              </h3>
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-400">
                {serviceRecords.length}
              </span>
            </div>

            {sortedServices.length > 0 ? (
              <div className="space-y-3">
                {sortedServices.map((record, index) => (
                  <article
                    key={record.id}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-cyan-400/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-300">
                        Catatan servis #{sortedServices.length - index}
                      </span>

                      <p className="text-xs text-slate-500">
                        {formatDate(record.timestamp)}
                      </p>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-200">
                      {record.description}
                    </p>

                    <div className="mt-4 border-t border-white/[0.07] pt-3">
                      <p className="text-xs text-slate-500">
                        Dicatat oleh teknisi
                      </p>
                      <p
                        title={record.technician}
                        className="mt-1 break-all font-mono text-xs text-slate-300"
                      >
                        {shortenAddress(record.technician)}
                      </p>
                    </div>

                    {record.documentCID && (
                      <div className="mt-4 rounded-lg border border-white/[0.07] bg-black/10 p-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                          <FileText size={14} className="text-cyan-300" />
                          Lampiran dokumen servis
                        </div>

                        <p className="mt-2 break-all font-mono text-[11px] text-slate-500">
                          {record.documentCID}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <a
                            href={getIpfsUrl(record.documentCID)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
                          >
                            Buka Dokumen
                            <ExternalLink size={12} />
                          </a>

                          <CopyButton
                            value={record.documentCID}
                            copyKey={`service-cid-${record.id}`}
                          />
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-white/[0.08] p-4 text-sm text-slate-500">
                Belum ada catatan servis untuk perangkat ini.
              </p>
            )}
          </section>

          {/* Blockchain */}
          <section className="rounded-xl border border-white/[0.08] bg-[#080f1c] p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
                <ShieldCheck size={17} />
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  Jaringan blockchain
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  Ethereum Sepolia
                </p>
              </div>
            </div>

            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              Lihat Smart Contract
              <ExternalLink size={13} />
            </a>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-white/[0.08] p-5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
          >
            Tutup Detail
          </button>
        </div>
      </section>
    </div>
  );
}


"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Contract, JsonRpcProvider } from "ethers";
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  UserRound,
  Clock,
  FileText,
  ExternalLink,
  ArrowLeft,
  Loader2,
  PackageCheck,
  History,
} from "lucide-react";

import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/lib/contract";

const RPC_URL = "https://ethereum-sepolia-rpc.publicnode.com";
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";

type DeviceData = {
  id: number;
  name: string;
  brand: string;
  model: string;
  serialHash: string;
  currentOwner: string;
  verified: boolean;
  metadataCID: string;
};

type ServiceRecord = {
  description: string;
  documentCID: string;
  technician: string;
  timestamp: number;
};

type VerificationResult = {
  device: DeviceData;
  ownershipHistory: string[];
  serviceHistory: ServiceRecord[];
};

function shortenAddress(address: string) {
  if (!address) return "-";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatDate(timestamp: number) {
  if (!timestamp) return "-";

  return new Date(timestamp * 1000).toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export default function VerifyPage() {
  const [deviceId, setDeviceId] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const verifyDevice = useCallback(async (id: number) => {
    if (!Number.isSafeInteger(id) || id < 1) {
      setError("Masukkan Device ID yang valid.");
      setResult(null);
      return;
    }

    try {
      setIsLoading(true);
      setError("");
      setResult(null);

      const provider = new JsonRpcProvider(RPC_URL);
      const contract = new Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        provider
      );

      const device = await contract.getDevice(id);

      if (!device.exists) {
        setError(`Device #${id} tidak ditemukan di blockchain.`);
        return;
      }

      const [ownershipHistory, serviceHistory] = await Promise.all([
        contract.getOwnershipHistory(id),
        contract.getServiceHistory(id),
      ]);

      const deviceData: DeviceData = {
        id: Number(device.id),
        name: String(device.name),
        brand: String(device.brand),
        model: String(device.model),
        serialHash: String(device.serialHash),
        currentOwner: String(device.currentOwner),
        verified: Boolean(device.verified),
        metadataCID: String(device.metadataCID),
      };

      const services: ServiceRecord[] = serviceHistory.map(
        (record: {
          description: string;
          documentCID: string;
          technician: string;
          timestamp: bigint;
        }) => ({
          description: String(record.description),
          documentCID: String(record.documentCID),
          technician: String(record.technician),
          timestamp: Number(record.timestamp),
        })
      );

      setResult({
        device: deviceData,
        ownershipHistory: Array.from(ownershipHistory).map(String),
        serviceHistory: services.sort(
          (a, b) => b.timestamp - a.timestamp
        ),
      });
    } catch (err) {
      console.error("Public verification error:", err);
      setError(
        "Gagal membaca data blockchain. Coba lagi beberapa saat."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get("id");

    if (!idParam) return;

    setDeviceId(idParam);

    const id = Number(idParam);

    if (!Number.isSafeInteger(id) || id < 1) {
      setError("Device ID pada URL tidak valid.");
      return;
    }

    void verifyDevice(id);
  }, [verifyDevice]);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await verifyDevice(Number(deviceId));
  }

  return (
    <main className="min-h-screen bg-[#070b14] px-4 py-8 text-slate-100 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
        >
          <ArrowLeft size={16} />
          Back to VERITRACE
        </a>

        <header className="mb-8 mt-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
            <ShieldCheck className="text-cyan-300" size={28} />
          </div>

          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-300">
            Public blockchain verification
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Verify Product Authenticity
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Periksa informasi produk, status verifikasi, kepemilikan,
            dan riwayat servis langsung dari blockchain Ethereum Sepolia.
          </p>
        </header>

        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 shadow-2xl shadow-black/20 sm:p-7">
          <form onSubmit={handleVerify}>
            <label
              htmlFor="deviceId"
              className="mb-2 block text-sm font-medium text-slate-200"
            >
              Device ID
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="deviceId"
                type="number"
                min="1"
                step="1"
                value={deviceId}
                onChange={(event) => setDeviceId(event.target.value)}
                placeholder="Contoh: 1"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080e19] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/10"
                required
              />

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    <Search size={17} />
                    Verify Product
                  </>
                )}
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Tidak perlu menghubungkan wallet atau melakukan login.
            </p>
          </form>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300"
            >
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {isLoading && (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-4 text-sm text-cyan-300">
              <Loader2 size={17} className="animate-spin" />
              Sedang mengambil data perangkat dari blockchain...
            </div>
          )}
        </section>

        {result && (
          <div className="mt-6 space-y-5">
            <section
              className={`rounded-2xl border p-5 sm:p-6 ${
                result.device.verified
                  ? "border-emerald-400/20 bg-gradient-to-br from-emerald-500/10 to-[#0d1626]"
                  : "border-amber-400/20 bg-gradient-to-br from-amber-500/10 to-[#0d1626]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                      result.device.verified
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-amber-400/10 text-amber-300"
                    }`}
                  >
                    {result.device.verified ? (
                      <ShieldCheck size={26} />
                    ) : (
                      <ShieldAlert size={26} />
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Product verification result
                    </p>
                    <h2
                      className={`mt-1 text-xl font-bold ${
                        result.device.verified
                          ? "text-emerald-300"
                          : "text-amber-300"
                      }`}
                    >
                      {result.device.verified
                        ? "Verified Product"
                        : "Pending Verification"}
                    </h2>
                  </div>
                </div>

                <span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-300">
                  Device #{result.device.id}
                </span>
              </div>

              <p className="mt-5 text-sm leading-6 text-slate-300">
                {result.device.verified
                  ? "Perangkat ini memiliki status verified yang tercatat pada smart contract VERITRACE."
                  : "Perangkat ini telah terdaftar di blockchain, tetapi belum mendapatkan konfirmasi verifikasi dari verifier."}
              </p>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Smartphone size={18} className="text-cyan-300" />
                <h3 className="font-semibold text-white">
                  Product Information
                </h3>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Product Name</p>
                  <p className="mt-1 font-medium text-white">
                    {result.device.name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Brand</p>
                  <p className="mt-1 font-medium text-white">
                    {result.device.brand}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Model</p>
                  <p className="mt-1 font-medium text-white">
                    {result.device.model}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Device ID</p>
                  <p className="mt-1 font-medium text-white">
                    #{result.device.id}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-white/[0.07] pt-5">
                <p className="text-xs text-slate-500">Serial Number Hash</p>
                <p className="mt-2 break-all rounded-lg bg-black/20 p-3 font-mono text-xs text-slate-300">
                  {result.device.serialHash}
                </p>
                <p className="mt-2 text-[11px] text-slate-500">
                  Nomor seri asli tidak ditampilkan. Data ini merupakan
                  hash yang tersimpan di blockchain.
                </p>
              </div>

              <div className="mt-5 border-t border-white/[0.07] pt-5">
                <p className="text-xs text-slate-500">Current Owner</p>
                <p className="mt-2 break-all font-mono text-xs text-slate-300">
                  {result.device.currentOwner}
                </p>
              </div>

              {result.device.metadataCID && (
                <a
                  href={`${IPFS_GATEWAY}${encodeURIComponent(result.device.metadataCID)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
                >
                  <FileText size={16} />
                  View Product Document
                  <ExternalLink size={14} />
                </a>
              )}
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <UserRound size={18} className="text-cyan-300" />
                <h3 className="font-semibold text-white">
                  Ownership History
                </h3>
                <span className="ml-auto rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs text-slate-400">
                  {result.ownershipHistory.length} records
                </span>
              </div>

              {result.ownershipHistory.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  Belum ada riwayat kepemilikan.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {result.ownershipHistory.map((owner, index) => (
                    <div
                      key={`${owner}-${index}`}
                      className="flex items-start gap-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-400/10 text-xs font-bold text-cyan-300">
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">
                          {index === 0
                            ? "Initial Owner"
                            : `Owner ${index + 1}`}
                        </p>
                        <p className="mt-1 break-all font-mono text-xs text-slate-300">
                          {owner}
                        </p>
                      </div>
                      {index === result.ownershipHistory.length - 1 && (
                        <span className="shrink-0 rounded-md bg-emerald-400/10 px-2 py-1 text-[10px] text-emerald-300">
                          Current
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <History size={18} className="text-cyan-300" />
                <h3 className="font-semibold text-white">
                  Service History
                </h3>
                <span className="ml-auto rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs text-slate-400">
                  {result.serviceHistory.length} records
                </span>
              </div>

              {result.serviceHistory.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  Belum ada riwayat servis untuk perangkat ini.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {result.serviceHistory.map((record, index) => (
                    <article
                      key={`${record.timestamp}-${index}`}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-cyan-300">
                          Service Record #{result.serviceHistory.length - index}
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Clock size={12} />
                          {formatDate(record.timestamp)}
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-slate-300">
                        {record.description}
                      </p>

                      <div className="mt-4 border-t border-white/[0.07] pt-3">
                        <p className="text-[11px] text-slate-500">
                          Technician
                        </p>
                        <p className="mt-1 break-all font-mono text-xs text-slate-400">
                          {record.technician}
                        </p>
                      </div>

                      {record.documentCID && (
                        <a
                          href={`${IPFS_GATEWAY}${encodeURIComponent(record.documentCID)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                        >
                          <FileText size={14} />
                          View Service Document
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-cyan-400/15 bg-[#0d1626] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <PackageCheck size={18} className="text-cyan-300" />
                <h3 className="font-semibold text-white">
                  Blockchain Record
                </h3>
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-400">
                Data produk di atas dibaca langsung dari smart contract
                VERITRACE pada jaringan Ethereum Sepolia.
              </p>

              <div className="mt-4 rounded-xl border border-white/[0.07] bg-black/20 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  Smart Contract Address
                </p>
                <p className="mt-2 break-all font-mono text-xs text-slate-300">
                  {CONTRACT_ADDRESS}
                </p>
              </div>

              <a
                href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200"
              >
                View Smart Contract on Etherscan
                <ExternalLink size={15} />
              </a>
            </section>
          </div>
        )}

        <footer className="mt-10 border-t border-white/[0.07] pt-5 text-center">
          <p className="text-xs font-semibold tracking-wider text-slate-400">
            VERITRACE
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            TRUST THE HISTORY · Powered by Ethereum Sepolia
          </p>
        </footer>
      </div>
    </main>
  );
}

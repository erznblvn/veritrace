
"use client";

import { useState } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/lib/contract";

type DeviceOption = {
  id: number;
  name: string;
  brand: string;
  model: string;
};

type Props = {
  devices: DeviceOption[];
  isVerifier: boolean;
  isSepolia: boolean;
  onSuccess: () => Promise<void> | void;
};

export default function AddServiceRecord({
  devices,
  isVerifier,
  isSepolia,
  onSuccess,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!window.ethereum) {
      setError("MetaMask tidak ditemukan.");
      return;
    }

    if (!isVerifier) {
      setError("Wallet ini tidak memiliki akses verifier.");
      return;
    }

    if (!isSepolia) {
      setError("Hubungkan wallet ke Ethereum Sepolia.");
      return;
    }

    if (!deviceId || !description.trim()) {
      setError("Pilih perangkat dan isi deskripsi servis.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      setMessage("");

      let documentCID = "";

      if (file) {
        setMessage("Mengunggah dokumen ke IPFS...");

        const formData = new FormData();
        formData.append("file", file);

        const uploadResponse = await fetch("/api/ipfs/upload", {
          method: "POST",
          body: formData,
        });

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.cid) {
          throw new Error(
            uploadResult.error || "Upload dokumen servis gagal."
          );
        }

        documentCID = String(uploadResult.cid);
      }

      setMessage("Menyiapkan transaksi blockchain...");

      const provider = new BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();

      const contract = new Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );

      const transaction = await contract.addServiceRecord(
        Number(deviceId),
        description.trim(),
        documentCID
      );

      setMessage("Transaksi dikirim. Menunggu konfirmasi Sepolia...");

      await transaction.wait();

      setMessage("Service record berhasil disimpan!");

      setDescription("");
      setDeviceId("");
      setFile(null);

      await onSuccess();

      setIsOpen(false);
      setMessage("");
    } catch (err) {
      console.error("Add service record error:", err);

      const errorMessage =
        err instanceof Error ? err.message : "Transaksi gagal.";

      if (errorMessage.toLowerCase().includes("user rejected")) {
        setError("Transaksi dibatalkan melalui MetaMask.");
      } else if (errorMessage.includes("Not authorized verifier")) {
        setError("Wallet tidak memiliki izin verifier.");
      } else {
        setError(
          "Gagal menyimpan service record. Periksa koneksi, saldo Sepolia ETH, dan dokumen."
        );
      }

      setMessage("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-400/15 bg-gradient-to-r from-[#102039] to-[#0d1626] p-5">
        <div>
          <h3 className="font-semibold text-white">Record a Service</h3>
          <p className="mt-1 text-sm text-slate-400">
            Tambahkan riwayat perawatan perangkat ke blockchain.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setMessage("");
            setIsOpen(true);
          }}
          disabled={!isVerifier || !isSepolia || devices.length === 0}
          className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          + Add Service Record
        </button>
      </div>

      {!isVerifier && (
        <p className="mt-2 text-xs text-amber-300">
          Wallet harus terdaftar sebagai verifier untuk menambahkan riwayat servis.
        </p>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-[#0d1626] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  Maintenance record
                </p>
                <h2 className="mt-2 text-xl font-semibold text-white">
                  Add Service Record
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Catat pekerjaan servis perangkat secara permanen.
                </p>
              </div>

              <button
                type="button"
                onClick={() => !isSubmitting && setIsOpen(false)}
                disabled={isSubmitting}
                className="rounded-lg px-3 py-2 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-40"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-xs font-medium text-slate-300">
                  Select Device
                </label>

                <select
                  value={deviceId}
                  onChange={(event) => setDeviceId(event.target.value)}
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-white/10 bg-[#111d30] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
                >
                  <option value="">Choose registered device</option>
                  {devices.map((device) => (
                    <option key={device.id} value={device.id}>
                      #{device.id} — {device.name} ({device.brand} {device.model})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-slate-300">
                  Service Description
                </label>

                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  required
                  disabled={isSubmitting}
                  rows={4}
                  maxLength={1000}
                  placeholder="Contoh: Penggantian keyboard, pembersihan kipas, dan pengecekan motherboard."
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#111d30] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
                />

                <p className="mt-1 text-right text-[10px] text-slate-500">
                  {description.length}/1000
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-slate-300">
                  Service Document
                  <span className="ml-2 text-slate-500">(Optional)</span>
                </label>

                <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center transition hover:border-cyan-400/40">
                  <span className="text-2xl text-cyan-300">⇧</span>

                  <span className="mt-2 text-sm font-medium text-slate-200">
                    {file ? file.name : "Choose service document"}
                  </span>

                  <span className="mt-1 text-xs text-slate-500">
                    Upload foto atau PDF bukti servis
                  </span>

                  <input
                    type="file"
                    accept="image/*,.pdf"
                    disabled={isSubmitting}
                    className="hidden"
                    onChange={(event) =>
                      setFile(event.target.files?.[0] ?? null)
                    }
                  />
                </label>

                {file && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    disabled={isSubmitting}
                    className="mt-2 text-xs text-red-300 hover:text-red-200"
                  >
                    Remove selected document
                  </button>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-sm text-cyan-300">
                  {message}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-white/[0.07] pt-5">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={isSubmitting}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-white/5 disabled:opacity-40"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !isVerifier || !isSepolia}
                  className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-wait disabled:opacity-50"
                >
                  {isSubmitting ? "Processing..." : "Submit Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import { Plus, Smartphone, UploadCloud, X, FileText } from "lucide-react";

export type DeviceFormData = {
  name: string;
  brand: string;
  model: string;
  serialNumber: string;
  file: File | null;
};

type Props = {
  onClose: () => void;
  onSubmit: (data: DeviceFormData) => Promise<void>;
  isSubmitting: boolean;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#080f1c] p-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/10";
const labelClass = "mb-2 block text-sm font-medium text-slate-300";

export default function RegisterDeviceForm({
  onClose,
  onSubmit,
  isSubmitting,
}: Props) {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");

  function handleFileChange(selectedFile?: File) {
    setFileError("");
    if (!selectedFile) {
      setFile(null);
      return;
    }

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowedTypes.includes(selectedFile.type)) {
      setFile(null);
      setFileError("Format file harus PDF, JPG, atau PNG.");
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setFile(null);
      setFileError("Ukuran dokumen maksimal 10 MB.");
      return;
    }
    setFile(selectedFile);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFileError("");
    await onSubmit({
      name: name.trim(),
      brand: brand.trim(),
      model: model.trim(),
      serialNumber: serialNumber.trim(),
      file,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#02050b]/80 p-4 backdrop-blur-md">
      <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-[#0d1728] shadow-[0_30px_100px_rgba(0,0,0,0.65)]">
        <div className="flex items-center justify-between border-b border-white/[0.07] p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <Smartphone />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white">Daftarkan Perangkat Baru</h2>
              <p className="text-xs text-slate-500">Tambahkan produk ke VERITRACE</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
            aria-label="Tutup"
          >
            <X />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label className={labelClass}>Nama Perangkat</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="iPhone 18 Pro Max" className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Merek</label>
              <input required value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Apple" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Model</label>
              <input required value={model} onChange={(e) => setModel(e.target.value)} placeholder="A0312" className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Nomor Seri</label>
            <input required value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="Masukkan nomor seri" className={inputClass} />
            <p className="mt-2 text-xs text-slate-500">Nomor seri akan di-hash sebelum disimpan ke blockchain.</p>
          </div>

          <div>
            <label className={labelClass}>Dokumen Pendukung (opsional)</label>
            <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-white/10 bg-white/[0.02] p-6 text-center transition hover:border-cyan-400/40 hover:bg-cyan-400/[0.03]">
              {file ? <FileText className="mb-2 text-cyan-300" /> : <UploadCloud className="mb-2 text-cyan-300" />}
              <span className="break-all text-sm text-slate-300">
                {file ? file.name : "Klik untuk mengunggah dokumen"}
              </span>
              <span className="mt-1 text-xs text-slate-500">PDF, JPG, atau PNG · Maksimal 10 MB</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="hidden"
                disabled={isSubmitting}
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
            {file && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setFile(null)}
                className="mt-2 text-xs text-slate-400 underline hover:text-white"
              >
                Hapus dokumen
              </button>
            )}
            {fileError ? (
              <p className="mt-2 text-xs text-red-300">{fileError}</p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Dokumen akan diunggah ke Pinata/IPFS dan CID-nya disimpan ke blockchain.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-white/[0.07] pt-5">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50">
              Batal
            </button>
            <button type="submit" disabled={isSubmitting || !!fileError} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/15 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-50">
              <Plus size={17} />
              {isSubmitting ? "Memproses..." : "Daftarkan Perangkat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

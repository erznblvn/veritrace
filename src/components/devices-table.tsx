
"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import {
  createDeviceColumns,
  type DeviceRow,
} from "@/components/ui/columns";
import DeviceDetailModal from "@/components/device-detail-modal";

type ServiceRecord = {
  id: string;
  deviceId: number;
  deviceName: string;
  description: string;
  documentCID: string;
  technician: string;
  timestamp: number;
};

interface DevicesTableProps {
  devices: DeviceRow[];
  isLoading: boolean;
  serviceRecords: ServiceRecord[];
}

export default function DevicesTable({
  devices,
  isLoading,
  serviceRecords,
}: DevicesTableProps) {
  const [query, setQuery] = useState("");
  const [selectedDevice, setSelectedDevice] =
    useState<DeviceRow | null>(null);

  const tableColumns = useMemo(
    () => createDeviceColumns((device) => setSelectedDevice(device)),
    [],
  );

  const filteredDevices = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    if (!normalized) return devices;

    return devices.filter((device) =>
      [
        device.name,
        device.brand,
        device.model,
        String(device.id),
        device.currentOwner,
      ].some((value) => value.toLowerCase().includes(normalized)),
    );
  }, [devices, query]);

  const selectedDeviceServices = useMemo(
    () =>
      selectedDevice
        ? serviceRecords.filter(
            (record) => record.deviceId === selectedDevice.id,
          )
        : [],
    [selectedDevice, serviceRecords],
  );

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1626] shadow-[0_16px_50px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col gap-4 border-b border-white/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-100">
              Daftar Perangkat
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Data perangkat yang tercatat di blockchain
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="relative block w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari perangkat..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#080f1c] pl-9 pr-9 text-xs text-slate-200 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/60 focus:bg-[#0b1423] focus:ring-2 focus:ring-cyan-400/10"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-white/[0.08] hover:text-white"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <span className="shrink-0 rounded-lg border border-cyan-400/15 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-300">
              {devices.length}
            </span>
          </div>
        </div>

        <DataTable
          columns={tableColumns}
          data={filteredDevices}
          emptyMessage={
            isLoading
              ? "Sedang mengambil data perangkat dari blockchain..."
              : query
                ? "Perangkat yang cocok tidak ditemukan."
                : "Belum ada perangkat di blockchain."
          }
        />
      </section>

      {selectedDevice && (
        <DeviceDetailModal
          device={selectedDevice}
          serviceRecords={selectedDeviceServices}
          onClose={() => setSelectedDevice(null)}
        />
      )}
    </>
  );
}

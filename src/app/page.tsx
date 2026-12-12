
"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import ServiceRecordDetail from "@/components/service-record-detail";
import AddServiceRecord from "@/components/add-service-record";
import { useCallback, useEffect, useState } from "react";
import {
  BrowserProvider,
  Contract,
  keccak256,
  toUtf8Bytes,
} from "ethers";

import RegisterDeviceForm, {
  type DeviceFormData,
} from "@/components/register-device-form";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/lib/contract";
import Stats05 from "@/components/ui/stats-05";
import ActivityTimeline from "@/components/ui/activity-timeline";
import DevicesTable from "@/components/devices-table";

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  removeListener: (
    event: string,
    callback: (...args: unknown[]) => void
  ) => void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

type Device = {
  id: number;
  name: string;
  brand: string;
  model: string;
  serialHash: string;
  currentOwner: string;
  verified: boolean;
  metadataCID: string;
};

type Activity = {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: string;
};

type ServiceRecord = {
  id: string;
  deviceId: number;
  deviceName: string;
  description: string;
  documentCID: string;
  technician: string;
  timestamp: number;
};

type Section =
  | "dashboard"
  | "devices"
  | "verification"
  | "services"
  | "settings";

const SEPOLIA_CHAIN_ID = "0xaa36a7";
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs/";

function shortenAddress(address: string) {
  if (!address) return "-";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatDate(timestamp: number) {
  if (!timestamp) return "-";

  return new Date(timestamp * 1000).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const navigation: {
  id: Section;
  label: string;
  icon: string;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "devices", label: "My Devices", icon: "▣" },
  { id: "verification", label: "Verification", icon: "◈" },
  { id: "services", label: "Service History", icon: "↻" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

const sectionTitles: Record<Section, string> = {
  dashboard: "Dashboard",
  devices: "My Devices",
  verification: "Verification Center",
  services: "Service History",
  settings: "Settings",
};

export default function Home() {
  const [activeSection, setActiveSection] = useState<Section>("dashboard");

  const [walletAddress, setWalletAddress] = useState("");
  const [walletError, setWalletError] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSepolia, setIsSepolia] = useState(false);

  const [devices, setDevices] = useState<Device[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [serviceRecords, setServiceRecords] = useState<ServiceRecord[]>([]);
  const [serviceCount, setServiceCount] = useState(0);

  const [isVerifier, setIsVerifier] = useState(false);
  const [contractOwner, setContractOwner] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [dataError, setDataError] = useState("");

  const [verifyingDeviceId, setVerifyingDeviceId] = useState<number | null>(
    null
  );
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationError, setVerificationError] = useState("");

  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [registerSuccess, setRegisterSuccess] = useState("");

  const loadBlockchainData = useCallback(async () => {
    const ethereum = window.ethereum;

    if (!ethereum) {
      setDataError("MetaMask tidak ditemukan. Instal atau aktifkan MetaMask.");
      return;
    }

    try {
      setIsLoading(true);
      setDataError("");

      const provider = new BrowserProvider(ethereum as any);
      const network = await provider.getNetwork();

      if (Number(network.chainId) !== 11155111) {
        setIsSepolia(false);
        setIsVerifier(false);
        setDevices([]);
        setActivities([]);
        setServiceRecords([]);
        setServiceCount(0);
        setDataError("Wallet belum terhubung ke jaringan Ethereum Sepolia.");
        return;
      }

      setIsSepolia(true);

      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      const accounts = (await ethereum.request({
        method: "eth_accounts",
      })) as string[];

      const currentWallet = accounts?.[0] ?? "";

      if (currentWallet) {
        const [owner, verifierStatus] = await Promise.all([
          contract.contractOwner(),
          contract.verifiers(currentWallet),
        ]);

        setContractOwner(String(owner));
        setIsVerifier(Boolean(verifierStatus));
      } else {
        setIsVerifier(false);
        setContractOwner("");
      }

      const nextId = Number(await contract.nextDeviceId());

      const loadedDevices: Device[] = [];
      const loadedActivities: Activity[] = [];
      const loadedServices: ServiceRecord[] = [];

      let totalServices = 0;

      for (let id = 1; id < nextId; id++) {
        const device = await contract.getDevice(id);

        if (!device.exists) continue;

        const item: Device = {
          id: Number(device.id),
          name: String(device.name),
          brand: String(device.brand),
          model: String(device.model),
          serialHash: String(device.serialHash),
          currentOwner: String(device.currentOwner),
          verified: Boolean(device.verified),
          metadataCID: String(device.metadataCID),
        };

        loadedDevices.push(item);

        loadedActivities.push({
          id: `registered-${id}`,
          title: "Device registered",
          detail: `${item.name} · Device #${item.id}`,
          time: `Device #${item.id}`,
          icon: "+",
        });

        const serviceHistory = await contract.getServiceHistory(id);

        totalServices += serviceHistory.length;

        serviceHistory.forEach((record: any, index: number) => {
          const timestamp = Number(record.timestamp);

          const service: ServiceRecord = {
            id: `service-${id}-${index}`,
            deviceId: id,
            deviceName: item.name,
            description: String(record.description),
            documentCID: String(record.documentCID),
            technician: String(record.technician),
            timestamp,
          };

          loadedServices.push(service);

          loadedActivities.push({
            id: service.id,
            title: "Service record added",
            detail: `${service.description} · Device #${id}`,
            time: formatDate(timestamp),
            icon: "↻",
          });
        });

        const ownershipHistory = await contract.getOwnershipHistory(id);

        if (ownershipHistory.length > 1) {
          loadedActivities.push({
            id: `ownership-${id}`,
            title: "Ownership transferred",
            detail: `${item.name} · ${ownershipHistory.length} owners`,
            time: `Device #${item.id}`,
            icon: "↗",
          });
        }
      }

      setDevices(loadedDevices);
      setServiceCount(totalServices);
      setServiceRecords(
        loadedServices.sort((a, b) => b.timestamp - a.timestamp)
      );
      setActivities(loadedActivities.reverse().slice(0, 8));
    } catch (error) {
      console.error("Blockchain data error:", error);
      setDataError(
        "Gagal membaca blockchain. Periksa alamat contract, ABI, dan jaringan Sepolia."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  async function handleRegisterDevice(data: DeviceFormData) {
    const ethereum = window.ethereum;

    if (!ethereum || !walletAddress || !isSepolia) {
      setRegisterError("Hubungkan MetaMask ke Sepolia terlebih dahulu.");
      return;
    }

    try {
      setIsRegistering(true);
      setRegisterError("");
      setRegisterSuccess("");

      const provider = new BrowserProvider(ethereum as any);
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const serialHash = keccak256(toUtf8Bytes(data.serialNumber.trim()));

      let metadataCID = "";

      if (data.file) {
        setRegisterSuccess("Mengunggah dokumen ke IPFS...");

        const uploadData = new FormData();
        uploadData.append("file", data.file);

        const uploadResponse = await fetch("/api/ipfs/upload", {
          method: "POST",
          body: uploadData,
        });

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.cid) {
          throw new Error(uploadResult.error || "Upload dokumen ke IPFS gagal.");
        }

        metadataCID = String(uploadResult.cid);
      }

      setRegisterSuccess(
        metadataCID
          ? "Dokumen berhasil diunggah. Mengirim registrasi ke Sepolia..."
          : "Mengirim registrasi ke Sepolia tanpa dokumen..."
      );

      const transaction = await contract.registerDevice(
        data.name.trim(),
        data.brand.trim(),
        data.model.trim(),
        serialHash,
        metadataCID
      );

      setRegisterSuccess("Transaksi dikirim. Menunggu konfirmasi Sepolia...");
      await transaction.wait();

      setShowRegisterForm(false);
      setRegisterSuccess("Device berhasil didaftarkan ke blockchain!");

      await loadBlockchainData();
    } catch (error) {
      console.error("Registration error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan yang tidak diketahui.";

      setRegisterError(
        message.includes("IPFS") || message.includes("Pinata")
          ? message
          : "Registrasi gagal atau transaksi ditolak. Pastikan saldo Sepolia ETH cukup."
      );

      setRegisterSuccess("");
    } finally {
      setIsRegistering(false);
    }
  }

  async function handleVerifyDevice(deviceId: number) {
    const ethereum = window.ethereum;

    if (!ethereum || !walletAddress || !isSepolia) {
      setVerificationError("Hubungkan MetaMask ke Sepolia terlebih dahulu.");
      return;
    }

    if (!isVerifier) {
      setVerificationError(
        "Wallet ini belum memiliki akses verifier pada smart contract."
      );
      return;
    }

    try {
      setVerifyingDeviceId(deviceId);
      setVerificationError("");
      setVerificationMessage("");

      const provider = new BrowserProvider(ethereum as any);
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const transaction = await contract.setDeviceVerification(deviceId, true);

      setVerificationMessage(
        `Transaksi verifikasi Device #${deviceId} dikirim. Menunggu konfirmasi...`
      );

      await transaction.wait();

      setVerificationMessage(
        `Device #${deviceId} berhasil diverifikasi di blockchain!`
      );

      await loadBlockchainData();
    } catch (error) {
      console.error("Verification error:", error);

      const message =
        error instanceof Error ? error.message : "Transaksi gagal.";

      if (message.toLowerCase().includes("user rejected")) {
        setVerificationError("Transaksi dibatalkan melalui MetaMask.");
      } else {
        setVerificationError(
          "Verifikasi gagal. Periksa akses verifier, jaringan Sepolia, dan saldo ETH."
        );
      }

      setVerificationMessage("");
    } finally {
      setVerifyingDeviceId(null);
    }
  }

  async function connectWallet() {
    const ethereum = window.ethereum;

    if (!ethereum) {
      setWalletError("MetaMask tidak ditemukan. Silakan instal MetaMask.");
      return;
    }

    try {
      setIsConnecting(true);
      setWalletError("");

      const accounts = (await ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];

      if (!accounts?.length) throw new Error("Wallet tidak ditemukan.");

      let chainId = (await ethereum.request({
        method: "eth_chainId",
      })) as string;

      if (chainId !== SEPOLIA_CHAIN_ID) {
        try {
          await ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_CHAIN_ID }],
          });
        } catch (switchError) {
          const error = switchError as { code?: number };

          if (error.code === 4902) {
            await ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: SEPOLIA_CHAIN_ID,
                  chainName: "Sepolia Test Network",
                  nativeCurrency: {
                    name: "Sepolia ETH",
                    symbol: "ETH",
                    decimals: 18,
                  },
                  rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
                  blockExplorerUrls: ["https://sepolia.etherscan.io"],
                },
              ],
            });
          } else {
            throw switchError;
          }
        }

        chainId = (await ethereum.request({
          method: "eth_chainId",
        })) as string;
      }

      setWalletAddress(accounts[0]);
      setIsSepolia(chainId === SEPOLIA_CHAIN_ID);

      if (chainId !== SEPOLIA_CHAIN_ID) {
        setWalletError("Pilih jaringan Sepolia di MetaMask.");
      } else {
        await loadBlockchainData();
      }
    } catch (error) {
      console.error("Wallet connection failed:", error);
      setWalletError("Koneksi gagal atau permintaan MetaMask ditolak.");
    } finally {
      setIsConnecting(false);
    }
  }

  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum) return;

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0] as string[] | undefined;
      const nextAccount = accounts?.[0] ?? "";

      setWalletAddress(nextAccount);
      setWalletError("");
      setRegisterError("");
      setRegisterSuccess("");
      setVerificationError("");
      setVerificationMessage("");

      if (nextAccount) {
        void loadBlockchainData();
      } else {
        setIsSepolia(false);
        setIsVerifier(false);
        setContractOwner("");
        setDevices([]);
        setActivities([]);
        setServiceRecords([]);
        setServiceCount(0);
        setDataError("");
      }
    };

    const handleChainChanged = (...args: unknown[]) => {
      const chainId = args[0] as string;
      const connectedToSepolia = chainId === SEPOLIA_CHAIN_ID;

      setIsSepolia(connectedToSepolia);

      if (walletAddress && connectedToSepolia) {
        void loadBlockchainData();
      } else {
        setIsVerifier(false);
        setDevices([]);
        setActivities([]);
        setServiceRecords([]);
        setServiceCount(0);

        if (walletAddress && !connectedToSepolia) {
          setDataError("Ganti jaringan MetaMask ke Ethereum Sepolia.");
        }
      }
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener("accountsChanged", handleAccountsChanged);
      ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [loadBlockchainData, walletAddress]);

  const verifiedCount = devices.filter((device) => device.verified).length;
  const pendingDevices = devices.filter((device) => !device.verified);
  const pendingCount = pendingDevices.length;

  const verificationRate =
    devices.length > 0 ? (verifiedCount / devices.length) * 100 : 0;

  const isOwner =
    !!walletAddress &&
    !!contractOwner &&
    walletAddress.toLowerCase() === contractOwner.toLowerCase();

  const canVerify = isVerifier;

  function navigateTo(section: Section) {
    setActiveSection(section);
    setVerificationError("");
    setVerificationMessage("");
  }

  function renderDashboard() {
    const today = new Date();

    const serviceActivity = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));

      const count = serviceRecords.filter((record) => {
        const recordDate = new Date(record.timestamp * 1000);

        return (
          recordDate.getFullYear() === date.getFullYear() &&
          recordDate.getMonth() === date.getMonth() &&
          recordDate.getDate() === date.getDate()
        );
      }).length;

      return {
        label: date.toLocaleDateString("id-ID", {
          weekday: "short",
        }),
        count,
      };
    });

    const maxServiceActivity = Math.max(
      ...serviceActivity.map((item) => item.count),
      1
    );

    const verifiedPercentage =
      devices.length > 0 ? (verifiedCount / devices.length) * 100 : 0;

    const pendingPercentage =
      devices.length > 0 ? (pendingCount / devices.length) * 100 : 0;

    const devicesWithDocuments = devices.filter(
      (device) => device.metadataCID.trim() !== ""
    ).length;

    const devicesWithServices = new Set(
      serviceRecords.map((record) => record.deviceId)
    ).size;

    return (
      <div className="space-y-8">
        {/* HERO */}
        <section className="relative isolate overflow-hidden rounded-3xl border border-cyan-400/15 bg-[radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.18),transparent_42%),linear-gradient(120deg,#101d32,#0a1220_60%,#0b1728)] p-6 shadow-[0_20px_70px_rgba(0,0,0,0.25)] sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">
              Blockchain product intelligence
            </p>

            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Verify the Past.{" "}
              <span className="text-cyan-300">Trust the Future.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
              Pantau keaslian produk, kepemilikan, dan riwayat servis dalam satu
              sumber data yang tercatat di blockchain.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                On-chain records
              </span>

              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
                Ethereum Sepolia
              </span>
            </div>
          </div>
        </section>

        {/* OVERVIEW */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-100">Overview</h3>

            <span className="text-xs text-slate-400">
              {isLoading ? "Loading..." : "Live Sepolia data"}
            </span>
          </div>

          <Stats05
            items={[
              {
                label: "Total Devices",
                value: devices.length,
                detail: "Registered on Ethereum Sepolia",
                icon: "▣",
                tone: "blue",
              },
              {
                label: "Verified Devices",
                value: verifiedCount,
                detail: "Verified product records",
                icon: "✓",
                tone: "emerald",
              },
              {
                label: "Pending Verification",
                value: pendingCount,
                detail: "Awaiting verification",
                icon: "◷",
                tone: "amber",
              },
              {
                label: "Service Records",
                value: serviceCount,
                detail: "Recorded maintenance events",
                icon: "↻",
                tone: "slate",
              },
            ]}
          />
        </section>

        {/* VERIFICATION ANALYTICS */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                Verification analytics
              </p>

              <h3 className="mt-2 text-lg font-semibold text-white">
                Product Verification Rate
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Persentase perangkat yang telah berhasil diverifikasi.
              </p>
            </div>

            <div className="text-right">
              <p className="text-3xl font-bold tracking-tight text-white">
                {verificationRate.toFixed(1)}%
              </p>

              <p className="mt-1 text-[10px] text-slate-500">
                Overall verification
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="h-3 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-700"
                style={{ width: `${verificationRate}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Verified:{" "}
                <strong className="text-emerald-300">{verifiedCount}</strong>
              </span>

              <span className="flex items-center gap-2 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Pending:{" "}
                <strong className="text-amber-300">{pendingCount}</strong>
              </span>
            </div>
          </div>

          {devices.length === 0 && (
            <p className="mt-4 text-xs text-slate-500">
              Belum ada perangkat untuk dianalisis. Daftarkan perangkat
              terlebih dahulu.
            </p>
          )}
        </section>

        {/* DATA VISUALIZATION */}
        <section>
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              Data visualization
            </p>

            <h3 className="mt-2 text-lg font-semibold text-white">
              Blockchain Analytics
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Visualisasi status perangkat dan aktivitas servis berdasarkan
              data blockchain.
            </p>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            {/* DEVICE STATUS */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
              <h4 className="font-semibold text-white">
                Device Status Distribution
              </h4>

              <p className="mt-1 text-xs text-slate-400">
                Perbandingan status seluruh perangkat.
              </p>

              <div className="mt-7 flex flex-col items-center gap-7 sm:flex-row">
                <div
                  className="relative flex h-44 w-44 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background:
                      devices.length === 0
                        ? "conic-gradient(#334155 0% 100%)"
                        : `conic-gradient(#34d399 0% ${verifiedPercentage}%, #fbbf24 ${verifiedPercentage}% 100%)`,
                  }}
                >
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-[#0d1626]">
                    <span className="text-3xl font-bold text-white">
                      {devices.length}
                    </span>

                    <span className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                      Total devices
                    </span>
                  </div>
                </div>

                <div className="w-full space-y-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        Verified
                      </span>

                      <span className="text-sm font-bold text-emerald-300">
                        {verifiedCount}
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-700"
                        style={{ width: `${verifiedPercentage}%` }}
                      />
                    </div>

                    <p className="mt-1 text-[10px] text-slate-500">
                      {verifiedPercentage.toFixed(1)}% of all devices
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        Pending
                      </span>

                      <span className="text-sm font-bold text-amber-300">
                        {pendingCount}
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-700"
                        style={{ width: `${pendingPercentage}%` }}
                      />
                    </div>

                    <p className="mt-1 text-[10px] text-slate-500">
                      {pendingPercentage.toFixed(1)}% of all devices
                    </p>
                  </div>
                </div>
              </div>

              {devices.length === 0 && (
                <p className="mt-5 text-center text-xs text-slate-500">
                  Belum ada data perangkat untuk ditampilkan.
                </p>
              )}
            </div>

            {/* SERVICE ACTIVITY */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-white">
                    Service Activity
                  </h4>

                  <p className="mt-1 text-xs text-slate-400">
                    Jumlah servis dalam 7 hari terakhir.
                  </p>
                </div>

                <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300">
                  {serviceActivity.reduce(
                    (total, item) => total + item.count,
                    0
                  )}{" "}
                  records
                </span>
              </div>

              <div className="mt-7 flex h-44 items-end justify-between gap-2 border-b border-white/[0.07] pb-2">
                {serviceActivity.map((item, index) => (
                  <div
                    key={`${item.label}-${index}`}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-[10px] font-semibold text-slate-400">
                      {item.count > 0 ? item.count : ""}
                    </span>

                    <div className="flex h-32 w-full items-end justify-center">
                      <div
                        className={`w-full max-w-10 rounded-t-lg transition-all duration-500 ${
                          item.count > 0
                            ? "bg-gradient-to-t from-blue-600 to-cyan-400"
                            : "bg-white/[0.04]"
                        }`}
                        style={{
                          height:
                            item.count > 0
                              ? `${Math.max(
                                  (item.count / maxServiceActivity) * 100,
                                  6
                                )}%`
                              : "4px",
                        }}
                      />
                    </div>

                    <span className="text-[10px] capitalize text-slate-500">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Total service records
                </span>

                <span className="font-semibold text-white">
                  {serviceCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* BLOCKCHAIN SUMMARY */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
          <div className="mb-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              Network overview
            </p>

            <h3 className="mt-2 font-semibold text-white">
              Blockchain Summary
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Ringkasan informasi perangkat dan dokumen pendukung yang tercatat.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Registered Devices",
                value: devices.length,
                icon: "▣",
                color: "text-blue-300",
              },
              {
                label: "Verified Products",
                value: verifiedCount,
                icon: "✓",
                color: "text-emerald-300",
              },
              {
                label: "Service Records",
                value: serviceCount,
                icon: "↻",
                color: "text-cyan-300",
              },
              {
                label: "IPFS Documents",
                value: devicesWithDocuments,
                icon: "▤",
                color: "text-violet-300",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {item.label}
                  </span>

                  <span className={`text-lg ${item.color}`}>
                    {item.icon}
                  </span>
                </div>

                <p className="mt-3 text-2xl font-bold text-white">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs">
            <span className="text-slate-500">
              Devices with service history
            </span>

            <span className="font-semibold text-cyan-300">
              {devicesWithServices} / {devices.length} devices
            </span>
          </div>
        </section>

        {/* WORKSPACE ACTIONS */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-white">Workspace Actions</h3>

              <p className="mt-1 text-xs text-slate-400">
                Register a product or refresh the latest Sepolia records.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  setRegisterError("");
                  setRegisterSuccess("");
                  setShowRegisterForm(true);
                }}
                disabled={!walletAddress || !isSepolia || isRegistering}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                + Register Device
              </button>

              <button
                onClick={loadBlockchainData}
                disabled={isLoading || !walletAddress || !isSepolia}
                className="rounded-xl border border-white/10 bg-[#17243a] px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? "Loading..." : "↻ Refresh Data"}
              </button>
            </div>
          </div>
        </section>

        {/* RECENT ACTIVITY */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">Recent Activity</h3>

              <p className="mt-1 text-xs text-slate-400">
                Latest events recorded on-chain.
              </p>
            </div>

            <button
              onClick={() => navigateTo("services")}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              View History →
            </button>
          </div>

          <ActivityTimeline activities={activities} isLoading={isLoading} />
        </section>
      </div>
    );
  }

  function renderDevices() {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">All Devices</h3>

            <p className="mt-1 text-sm text-slate-400">
              Semua perangkat yang sudah terdaftar pada smart contract.
            </p>
          </div>

          <button
            onClick={() => {
              setRegisterError("");
              setRegisterSuccess("");
              setShowRegisterForm(true);
            }}
            disabled={!walletAddress || !isSepolia}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            + Register Device
          </button>
        </div>

        <DevicesTable
          devices={devices}
          isLoading={isLoading}
          serviceRecords={serviceRecords}
        />
      </div>
    );
  }

  function renderVerification() {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-[#102039] to-[#0d1626] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                Verification center
              </p>

              <h3 className="mt-2 text-xl font-semibold text-white">
                Product Authenticity Review
              </h3>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
                Periksa data perangkat sebelum mengonfirmasi status
                keasliannya. Hasil verifikasi akan dicatat permanen di
                blockchain.
              </p>
            </div>

            <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3">
              <p className="text-xs text-amber-300">Pending review</p>

              <p className="mt-1 text-2xl font-bold text-white">
                {pendingCount}
              </p>
            </div>
          </div>
        </section>

        {verificationMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300"
          >
            {verificationMessage}
          </div>
        )}

        {verificationError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
          >
            {verificationError}
          </div>
        )}

        {!walletAddress && (
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5 text-sm text-amber-300">
            Hubungkan MetaMask terlebih dahulu untuk melihat akses verifikasi.
          </div>
        )}

        {walletAddress && !isSepolia && (
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5 text-sm text-amber-300">
            Pindahkan jaringan MetaMask ke Ethereum Sepolia.
          </div>
        )}

        {walletAddress && isSepolia && !canVerify && (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5">
            <h4 className="font-semibold text-red-300">Access restricted</h4>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Wallet ini belum terdaftar sebagai verifier. Hanya wallet yang
              diaktifkan oleh contract owner yang dapat melakukan verifikasi.
            </p>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-8 text-center text-sm text-slate-400">
            Loading device records...
          </div>
        ) : pendingDevices.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/10 text-2xl text-emerald-300">
              ✓
            </div>

            <h4 className="mt-4 font-semibold text-white">
              All devices verified
            </h4>

            <p className="mt-2 text-sm text-slate-400">
              Tidak ada perangkat yang menunggu verifikasi.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingDevices.map((device) => (
              <article
                key={device.id}
                className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 transition hover:border-cyan-400/20"
              >
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Pending
                      </span>

                      <span className="text-xs text-slate-500">
                        Device #{device.id}
                      </span>
                    </div>

                    <h4 className="mt-3 text-lg font-semibold text-white">
                      {device.name}
                    </h4>

                    <p className="mt-1 text-sm text-slate-400">
                      {device.brand} · {device.model}
                    </p>

                    <div className="mt-4 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                      <p>
                        Owner:{" "}
                        <span className="text-slate-300">
                          {shortenAddress(device.currentOwner)}
                        </span>
                      </p>

                      <p>
                        Serial hash:{" "}
                        <span className="text-slate-300">
                          {shortenAddress(device.serialHash)}
                        </span>
                      </p>
                    </div>

                    {device.metadataCID && (
                      <a
                        href={`${IPFS_GATEWAY}${encodeURIComponent(device.metadataCID)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex text-xs font-medium text-cyan-300 hover:text-cyan-200"
                      >
                        View supporting document ↗
                      </a>
                    )}

                    {!device.metadataCID && (
                      <p className="mt-3 text-xs text-slate-500">
                        No supporting document attached.
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-2 sm:min-w-40">
                    <button
                      onClick={() => handleVerifyDevice(device.id)}
                      disabled={
                        !canVerify ||
                        !isSepolia ||
                        verifyingDeviceId !== null
                      }
                      className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {verifyingDeviceId === device.id
                        ? "Verifying..."
                        : "✓ Verify Device"}
                    </button>

                    <span className="text-center text-[10px] text-slate-500">
                      Requires MetaMask confirmation
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-xs leading-6 text-slate-500">
          Verification akan mengubah nilai <code>verified</code> pada smart
          contract. Pastikan data perangkat dan dokumen pendukung sudah
          diperiksa sebelum menyetujui.
        </div>
      </div>
    );
  }

  function renderServices() {
    return (
      <div className="space-y-5">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Maintenance Records
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            Riwayat perawatan dan servis perangkat yang tersimpan di blockchain.
          </p>
        </div>

        <AddServiceRecord
          devices={devices}
          isVerifier={isVerifier}
          isSepolia={isSepolia}
          onSuccess={loadBlockchainData}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5">
            <p className="text-xs text-slate-400">Total service records</p>

            <p className="mt-2 text-3xl font-bold text-white">
              {serviceCount}
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5">
            <p className="text-xs text-slate-400">Devices with records</p>

            <p className="mt-2 text-3xl font-bold text-white">
              {new Set(serviceRecords.map((record) => record.deviceId)).size}
            </p>
          </div>
        </div>

        {serviceRecords.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-2xl text-cyan-300">
              ↻
            </div>

            <h4 className="mt-4 font-semibold text-white">
              No service records yet
            </h4>

            <p className="mt-2 text-sm text-slate-400">
              Riwayat servis perangkat akan muncul di sini setelah verifier
              menambahkannya ke blockchain.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {serviceRecords.map((record) => (
              <article
                key={record.id}
                className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 transition hover:border-cyan-400/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-cyan-300">
                      Device #{record.deviceId}
                    </p>

                    <h4 className="mt-1 font-semibold text-white">
                      {record.deviceName}
                    </h4>
                  </div>

                  <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-slate-400">
                    {formatDate(record.timestamp)}
                  </span>
                </div>

                <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-300">
                  {record.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                  <p className="text-xs text-slate-500">
                    Teknisi:{" "}
                    <span className="text-slate-300">
                      {shortenAddress(record.technician)}
                    </span>
                  </p>

                  <ServiceRecordDetail record={record} />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="space-y-5">
        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
          <h3 className="font-semibold text-white">Wallet Information</h3>

          <p className="mt-1 text-sm text-slate-400">
            Informasi wallet yang sedang terhubung ke VERITRACE.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <p className="text-xs text-slate-500">Connected wallet</p>

              <p className="mt-1 break-all text-sm text-slate-200">
                {walletAddress || "Not connected"}
              </p>
            </div>

            <div className="border-t border-white/[0.07] pt-4">
              <p className="text-xs text-slate-500">Network</p>

              <p className="mt-1 text-sm text-slate-200">
                {isSepolia ? "Ethereum Sepolia" : "Disconnected"}
              </p>
            </div>

            <div className="border-t border-white/[0.07] pt-4">
              <p className="text-xs text-slate-500">Verifier permission</p>

              <p
                className={`mt-1 text-sm font-medium ${
                  isVerifier ? "text-emerald-300" : "text-amber-300"
                }`}
              >
                {isVerifier ? "Authorized verifier" : "Not authorized"}
              </p>
            </div>

            <div className="border-t border-white/[0.07] pt-4">
              <p className="text-xs text-slate-500">Contract owner</p>

              <p className="mt-1 break-all text-sm text-slate-200">
                {contractOwner || "Not loaded"}
              </p>

              {isOwner && (
                <span className="mt-2 inline-flex rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-300">
                  Current wallet is owner
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#0d1626] p-5 sm:p-6">
          <h3 className="font-semibold text-white">Smart Contract</h3>

          <p className="mt-1 text-sm text-slate-400">
            Contract address dan blockchain explorer.
          </p>

          <p className="mt-4 break-all rounded-xl border border-white/[0.07] bg-black/20 p-3 text-xs text-slate-300">
            {CONTRACT_ADDRESS}
          </p>

          <a
            href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex text-sm font-semibold text-cyan-300 hover:text-cyan-200"
          >
            View on Sepolia Etherscan ↗
          </a>
        </section>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100 selection:bg-cyan-400/30 selection:text-white">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.06] bg-[#090f1d] px-5 py-7 text-white lg:flex">
          <button
            onClick={() => navigateTo("dashboard")}
            className="flex items-center gap-3 px-2 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-xl font-bold shadow-lg shadow-cyan-500/20">
              V
            </span>

            <span>
              <span className="block text-lg font-bold tracking-wide">
                VERITRACE
              </span>

              <span className="block text-[10px] tracking-[0.2em] text-slate-400">
                TRUST THE HISTORY
              </span>
            </span>
          </button>

          <div className="mt-12">
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              Workspace
            </p>

            <nav className="space-y-2">
              {navigation.map((item) => {
                const active = activeSection === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                      active
                        ? "bg-blue-500/15 text-blue-400"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="w-5 text-center">{item.icon}</span>

                    {item.label}

                    {item.id === "verification" && pendingCount > 0 && (
                      <span className="ml-auto rounded-md bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-300">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* PUBLIC VERIFICATION */}
              <Link
              href="/verify"
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/10 hover:text-cyan-200"
            >
              <span className="w-5 flex justify-center">
              <ArrowUpRight className="w-[18px] h-[18px]" strokeWidth={2} />
              </span>

              <span>Public Verification</span>

              <span className="ml-auto text-[10px] text-cyan-400/70">
                Public
              </span>
            </Link>
            </nav>
          </div>

          <div className="mt-auto rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-[#111d32] to-[#0b1220] p-4 shadow-[0_0_35px_rgba(34,211,238,0.06)]">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isSepolia ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />

              <p className="text-xs font-medium text-slate-300">
                Network status
              </p>
            </div>

            <p className="mt-2 text-sm font-semibold">
              {isSepolia ? "Sepolia Connected" : "Sepolia Disconnected"}
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Ethereum development network
            </p>

            {walletAddress && (
              <p className="mt-3 border-t border-white/[0.07] pt-3 text-[11px] text-slate-400">
                {shortenAddress(walletAddress)}
              </p>
            )}
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#0b1220]/95 px-5 py-4 backdrop-blur-xl sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">
                  VERITRACE / Workspace
                </p>

                <h2 className="mt-1 text-lg font-semibold">
                  {sectionTitles[activeSection]}
                </h2>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {walletAddress && (
                  <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-medium text-emerald-300">
                    {shortenAddress(walletAddress)}
                  </span>
                )}

                <button
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
                >
                  {isConnecting
                    ? "Connecting..."
                    : walletAddress
                      ? "Reconnect Wallet"
                      : "Connect Wallet"}
                </button>
              </div>
            </div>

            <nav className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
              {navigation.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    activeSection === item.id
                      ? "bg-blue-500/15 text-blue-300"
                      : "bg-white/[0.04] text-slate-400"
                  }`}
                >
                  {item.icon} {item.label}
                </button>
              ))}

              {/* PUBLIC VERIFICATION */}
              <Link
                href="/verify"
                target="_blank"
                className="shrink-0 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-300 transition hover:bg-cyan-400/15"
              >
                ↗ Public Verification
              </Link>
            </nav>
          </header>

          <div className="mx-auto max-w-7xl space-y-6 p-5 sm:p-8">
            {walletError && (
              <div
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
              >
                {walletError}
              </div>
            )}

            {dataError && (
              <div
                role="alert"
                className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-300"
              >
                {dataError}
              </div>
            )}

            {registerError && (
              <div
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
              >
                {registerError}
              </div>
            )}

            {registerSuccess && (
              <div
                role="status"
                className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300"
              >
                {registerSuccess}
              </div>
            )}

            {walletAddress && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  isSepolia
                    ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                    : "border-amber-400/20 bg-amber-400/10 text-amber-300"
                }`}
              >
                {isSepolia
                  ? "Wallet berhasil terhubung ke Ethereum Sepolia."
                  : "Wallet terhubung, tetapi belum berada di jaringan Sepolia."}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">Current workspace</p>

                <h1 className="mt-1 text-2xl font-semibold text-white">
                  {sectionTitles[activeSection]}
                </h1>
              </div>

              <button
                onClick={loadBlockchainData}
                disabled={isLoading || !walletAddress || !isSepolia}
                className="rounded-xl border border-white/10 bg-[#17243a] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? "Loading Blockchain..." : "↻ Refresh Data"}
              </button>
            </div>

            {activeSection === "dashboard" && renderDashboard()}
            {activeSection === "devices" && renderDevices()}
            {activeSection === "verification" && renderVerification()}
            {activeSection === "services" && renderServices()}
            {activeSection === "settings" && renderSettings()}

            <footer className="flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-5 text-xs text-slate-500 sm:flex-row">
              <p>VERITRACE © 2026 · Verify the Past. Trust the Future.</p>
              <p>Powered by Ethereum Sepolia</p>
            </footer>
          </div>
        </section>
      </div>

      {showRegisterForm && (
        <RegisterDeviceForm
          onClose={() => setShowRegisterForm(false)}
          onSubmit={handleRegisterDevice}
          isSubmitting={isRegistering}
        />
      )}
    </main>
  );
}

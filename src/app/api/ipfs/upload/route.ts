import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);

export async function POST(request: Request) {
  try {
    const jwt = process.env.PINATA_JWT;
    if (!jwt) {
      return NextResponse.json(
        { error: "Konfigurasi PINATA_JWT belum tersedia di .env.local." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Dokumen tidak ditemukan." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Format file harus PDF, JPG, atau PNG." },
        { status: 415 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Ukuran dokumen harus lebih dari 0 dan maksimal 10 MB." },
        { status: 413 }
      );
    }

    const pinataForm = new FormData();
    pinataForm.append("file", file, file.name);

    const pinataResponse = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: { Authorization: `Bearer ${jwt}` },
      body: pinataForm,
      cache: "no-store",
    });

    const pinataResult = await pinataResponse.json();

    if (!pinataResponse.ok || !pinataResult.IpfsHash) {
      console.error("Pinata upload failed:", pinataResult);
      return NextResponse.json(
        { error: "Pinata gagal menerima dokumen. Periksa JWT dan izin API key." },
        { status: 502 }
      );
    }

    const cid = String(pinataResult.IpfsHash);
    const gateway = process.env.NEXT_PUBLIC_GATEWAY_URL?.replace(/\/$/, "");
    const gatewayUrl = gateway ? `${gateway}/ipfs/${cid}` : `https://gateway.pinata.cloud/ipfs/${cid}`;

    return NextResponse.json({ cid, gatewayUrl });
  } catch (error) {
    console.error("IPFS upload route error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengunggah dokumen ke IPFS." },
      { status: 500 }
    );
  }
}

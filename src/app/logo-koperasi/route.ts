import logoBawaan from "@/public/images/koperasi-logo.jpg";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";

// logo koperasi dari Pengaturan → Koperasi & Struk (dipakai sidebar, login, kop laporan).
// Belum diganti → logo bawaan aplikasi.
// Browser selalu cek ulang (no-cache + ETag): logo sama → balasan 304 kecil, logo baru → langsung tampil.
export async function GET(req: NextRequest) {
    const logo = await PengaturanService.getLogo(true);
    const cocok = logo.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
    const etag = `"${createHash("sha1").update(logo).digest("hex").slice(0, 16)}"`;
    const header = { "Cache-Control": "no-cache", ETag: etag };

    if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: header });
    if (!cocok) return NextResponse.redirect(new URL(logoBawaan.src, req.url), { headers: header });
    return new NextResponse(Buffer.from(cocok[2], "base64"), {
        headers: { ...header, "Content-Type": cocok[1] },
    });
}

import logoBawaan from "@/public/images/koperasi-logo.jpg";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { NextRequest, NextResponse } from "next/server";

// logo koperasi dari Pengaturan → Koperasi & Struk (dipakai sidebar, login, kop laporan).
// Belum diganti → logo bawaan aplikasi.
export async function GET(req: NextRequest) {
    const logo = await PengaturanService.getLogo();
    const cocok = logo.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
    if (!cocok) {
        return NextResponse.redirect(new URL(logoBawaan.src, req.url), {
            headers: { "Cache-Control": "public, max-age=60" },
        });
    }
    return new NextResponse(Buffer.from(cocok[2], "base64"), {
        headers: {
            "Content-Type": cocok[1],
            "Cache-Control": "public, max-age=60",
        },
    });
}

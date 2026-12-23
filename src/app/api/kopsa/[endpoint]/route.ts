import { BASE_URL } from "@/src/lib/apiClient";
import { headerPengguna } from "@/src/lib/session";
import { NextRequest } from "next/server";

// perantara browser → API: token login disimpan di cookie httpOnly, jadi ditambahkan di sini (izin tetap dicek backend)
export async function POST(req: NextRequest, { params }: { params: Promise<{ endpoint: string }> }) {
    const { endpoint } = await params;
    if (!/^[a-z-]+$/.test(endpoint)) return Response.json({ message: "Alamat tidak ditemukan." }, { status: 404 });

    try {
        const response = await fetch(`${BASE_URL}/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json", ...(await headerPengguna()) },
            body: (await req.text()) || "{}",
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
        });
        return new Response(await response.text(), {
            status: response.status,
            headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store" },
        });
    } catch (error) {
        console.error(`API /${endpoint} Error:`, error);
        return Response.json({ message: "Gagal terhubung ke server, silakan coba lagi." }, { status: 502 });
    }
}

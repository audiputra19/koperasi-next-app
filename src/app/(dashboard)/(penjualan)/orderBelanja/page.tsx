import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import OrderBelanjaClient from "./OrderBelanjaClient";
import moment from "moment-timezone";

interface PageProps {
    searchParams: Promise<{ status?: string; dari?: string; sampai?: string }>;
}

export default async function OrderBelanjaPage({ searchParams }: PageProps) {
    const params = await searchParams;

    const status = ["menunggu", "selesai", "batal"].includes(params.status ?? "") ? String(params.status) : "menunggu";
    const hariIni = moment().tz("Asia/Jakarta");
    const tglDari = params.dari || hariIni.clone().startOf("month").format("YYYY-MM-DD");
    const tglSampai = params.sampai || hariIni.format("YYYY-MM-DD");

    // order yang menunggu selalu ditampilkan semua, tanpa filter periode
    const daftarOrder = status === "menunggu"
        ? await PenjualanService.getDaftarOrder(status)
        : await PenjualanService.getDaftarOrder(status, tglDari, tglSampai);

    return (
        <main className="p-5 w-full flex justify-center">
            <OrderBelanjaClient
                dataAwal={daftarOrder}
                status={status}
                tglDari={tglDari}
                tglSampai={tglSampai}
            />
        </main>
    );
}

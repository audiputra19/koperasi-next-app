'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { cekQrBelanja, prosesQrBelanja } from "@/src/features/penjualan/action";
import { BelanjaPreview } from "@/src/types/belanja";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Html5Qrcode } from "html5-qrcode";

interface FormScanQrProps {
    onSuccess: () => void;
}

const READER_ID = "qr-belanja-reader";

export default function FormScanQr({ onSuccess }: FormScanQrProps) {
    const [preview, setPreview] = useState<BelanjaPreview | null>(null);
    const [metode, setMetode] = useState("2");
    const [inputToken, setInputToken] = useState("");
    const [errorKamera, setErrorKamera] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const prosesRef = useRef(false);
    const gagalRef = useRef<string | null>(null);
    const { showToast } = useToast();

    const stopKamera = async () => {
        const scanner = scannerRef.current;
        scannerRef.current = null;
        if (!scanner) return;

        try {
            if (scanner.isScanning) await scanner.stop();
            scanner.clear();
        } catch (error) {
            console.error("Gagal menghentikan kamera:", error);
        }
    };

    const handleToken = (token: string) => {
        if (!token.trim() || prosesRef.current) return;
        prosesRef.current = true;

        startTransition(async () => {
            const result = await cekQrBelanja(token.trim());
            prosesRef.current = false;

            if (result.error || !result.data) {
                gagalRef.current = token.trim();
                showToast(result.error || "QR code tidak valid.", "error");
                return;
            }

            await stopKamera();
            setPreview(result.data);
        });
    };

    useEffect(() => {
        if (preview) return;

        let batal = false;

        const mulaiKamera = async () => {
            try {
                const { Html5Qrcode } = await import("html5-qrcode");
                if (batal) return;

                const scanner = new Html5Qrcode(READER_ID);
                scannerRef.current = scanner;

                await scanner.start(
                    { facingMode: "environment" },
                    { fps: 10, qrbox: 250 },
                    (text) => {
                        if (text.trim() !== gagalRef.current) handleToken(text);
                    },
                    () => {}
                );

                if (batal) await stopKamera();
            } catch (error) {
                console.error("Gagal membuka kamera:", error);
                setErrorKamera("Kamera tidak dapat dibuka. Gunakan alat scanner atau tempel kode QR di bawah.");
            }
        };

        mulaiKamera();

        return () => {
            batal = true;
            stopKamera();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preview]);

    const handleSimpan = () => {
        if (!preview) return;

        startTransition(async () => {
            const result = await prosesQrBelanja(preview.token, Number(metode));

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(result.success || "Transaksi berhasil disimpan!", "success");
            onSuccess();
        });
    };

    if (preview) {
        return (
            <div className="flex flex-col gap-4 text-sm">
                <div className="p-4 border border-base-300 rounded-lg space-y-2">
                    <div className="flex justify-between">
                        <span className="text-gray-500">Pelanggan:</span>
                        <span className="font-medium ml-5 text-right">
                            {preview.dataPelanggan.namaPelanggan} ({preview.dataPelanggan.kodePelanggan})
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-500">Tanggal:</span>
                        <span className="font-medium ml-5">
                            {preview.tanggal}
                        </span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="table table-sm">
                        <thead>
                            <tr>
                                <th>Barang</th>
                                <th className="text-center">Qty</th>
                                <th className="text-right">Harga</th>
                                <th className="text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {preview.dataKasir.map((item) => (
                                <tr key={item.kodeItem}>
                                    <td>{item.namaItem}</td>
                                    <td className="text-center">{item.jumlah} {item.satuan}</td>
                                    <td className="text-right">{item.harga.toLocaleString("id-ID")}</td>
                                    <td className="text-right">{(item.harga * item.jumlah).toLocaleString("id-ID")}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex justify-between border-t border-base-300 pt-3 font-bold">
                    <span>Total Tagihan:</span>
                    <span className="text-blue-600 text-base">Rp {preview.total.toLocaleString("id-ID")}</span>
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-500">Metode Pembayaran</label>
                    <select
                        value={metode}
                        onChange={(e) => setMetode(e.target.value)}
                        className="border border-base-300 p-2.5 rounded-lg w-full bg-base-100 text-sm outline-none focus:ring-2 focus:ring-blue-300"
                        disabled={isPending}
                    >
                        <option value="1">Tunai (Cash)</option>
                        <option value="2">Kredit</option>
                        <option value="3">QRIS / E-Wallet</option>
                    </select>
                </div>

                <div className="flex gap-3">
                    <Button
                        variant="ghost"
                        className="w-full"
                        disabled={isPending}
                        onClick={() => {
                            gagalRef.current = null;
                            setPreview(null);
                        }}
                    >
                        Scan Ulang
                    </Button>
                    <Button
                        variant="primary"
                        className="w-full"
                        isLoading={isPending}
                        onClick={handleSimpan}
                    >
                        Simpan Transaksi
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div id={READER_ID} className="w-full overflow-hidden rounded-lg bg-base-200" />

            {errorKamera && (
                <p className="text-xs text-error">{errorKamera}</p>
            )}

            <form
                className="flex flex-col gap-1"
                onSubmit={(e) => {
                    e.preventDefault();
                    handleToken(inputToken);
                    setInputToken("");
                }}
            >
                <label className="text-sm font-medium text-gray-500">Kode QR (alat scanner)</label>
                <input
                    autoFocus
                    className="input input-bordered w-full"
                    placeholder="Scan QR dengan alat scanner lalu Enter..."
                    value={inputToken}
                    onChange={(e) => setInputToken(e.target.value)}
                    disabled={isPending}
                />
            </form>

            {isPending && (
                <p className="flex items-center gap-2 text-xs text-base-content/60">
                    <span className="loading loading-spinner loading-xs" />
                    Memeriksa QR code...
                </p>
            )}
        </div>
    );
}

'use client';

import { useRouter } from "next/navigation";
import { useState } from "react";
import FormScanQr from "./FormScanQr";

export default function ScanQrClient() {
    const router = useRouter();
    // ganti key setelah transaksi tersimpan supaya form & kamera mulai dari awal lagi
    const [formKey, setFormKey] = useState(0);

    return (
        <div className="w-full max-w-xl p-6 border border-base-300 rounded-xl bg-base-100 space-y-4">
            <div>
                <h3 className="text-lg font-bold">Scan QR Belanja</h3>
            </div>

            <FormScanQr
                key={formKey}
                onSuccess={() => {
                    setFormKey((k) => k + 1);
                    router.refresh();
                }}
            />
        </div>
    );
}

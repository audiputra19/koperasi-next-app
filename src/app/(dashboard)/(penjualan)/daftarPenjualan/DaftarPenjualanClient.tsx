'use client';

import DaftarPenjualanTable from '@/src/components/penjualan/DaftarPenjualanTable';
import Modal from "@/src/components/ui/Modal";
import { Button } from "@/src/components/ui/Button";
import { SessionPayload } from '@/src/types/auth';
import { QrCode } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FormScanQr from "./FormScanQr";

interface DaftarPenjualanClientProps {
    dataAwal: [];
    session: SessionPayload | null;
    tglDari: string;
    tglSampai: string;
}

export default function DaftarPenjualanClient({ dataAwal, session, tglDari, tglSampai }: DaftarPenjualanClientProps) {
    const router = useRouter();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const canScan = session?.role === "Admin" || session?.role === "Kasir";

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1000px]">
            {canScan && (
                <div className="flex justify-end">
                    <Button
                        className="flex gap-2"
                        variant="primary"
                        size="sm"
                        onClick={() => setIsModalOpen(true)}
                    >
                        <QrCode size={18} />
                        Scan QR Belanja
                    </Button>
                </div>
            )}

            <DaftarPenjualanTable
                dataAwal={dataAwal}
                session={session}
                tglDari={tglDari}
                tglSampai={tglSampai}
            />

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Scan QR Belanja"
            >
                <FormScanQr
                    onSuccess={() => {
                        setIsModalOpen(false);
                        router.refresh();
                    }}
                />
            </Modal>
        </div>
    );
}

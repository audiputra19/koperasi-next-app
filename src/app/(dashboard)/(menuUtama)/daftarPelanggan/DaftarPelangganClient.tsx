'use client';

import { KeyRound, UserCog } from "lucide-react";

import DaftarPelangganTable from '@/src/components/daftarPelanggan/DaftarPelangganTable';
import Modal from '@/src/components/ui/Modal';
import { DaftarPelanggan } from '@/src/types/menu';
import { useState } from 'react';
import FormPelanggan from "./FormPelanggan";
import AkunAnggota from "./AkunAnggota";
import { SessionPayload } from '@/src/types/auth';

interface DaftarPelangganClientProps {
    dataAwal: [];
    session: SessionPayload | null;
    tanggalResetLimit?: string;
}

export default function DaftarPelangganClient({ dataAwal, session, tanggalResetLimit }: DaftarPelangganClientProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPelanggan, setSelectedPelanggan] = useState<DaftarPelanggan | null>(null);
    const isAnggota = session?.role === "Anggota";

    const handleOpenEditModal = (pelanggan: DaftarPelanggan) => {
        setSelectedPelanggan(pelanggan);
        setIsModalOpen(true);
    }

    const handleCloseModal = () => {
        setSelectedPelanggan(null);
        setIsModalOpen(false);
    };

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">

            {isAnggota ? (
                <AkunAnggota
                    pelanggan={(dataAwal as DaftarPelanggan[])[0] ?? null}
                    onEdit={handleOpenEditModal}
                    tanggalResetLimit={tanggalResetLimit}
                />
            ) : (
                <DaftarPelangganTable 
                    dataAwal={dataAwal} 
                    onEdit={handleOpenEditModal}
                />
            )}
            
            <Modal 
                isOpen={isModalOpen} 
                onClose={handleCloseModal} 
                title={isAnggota ? "Ubah Password" : "Edit Data Pelanggan"}
                subtitle={isAnggota ? "Kosongkan jika tidak ingin mengubah" : "Atur group, role, kredit, limit dan password"}
                icon={isAnggota ? <KeyRound size={20} /> : <UserCog size={20} />}
            >
                <FormPelanggan 
                    onClose={handleCloseModal} 
                    initialData={selectedPelanggan}
                    session={session}
                />
            </Modal>
        </div>
    );
}
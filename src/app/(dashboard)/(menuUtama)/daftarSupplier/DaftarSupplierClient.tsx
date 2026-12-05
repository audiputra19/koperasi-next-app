'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import DaftarSupplierTable from '@/src/components/daftarSupplier/DaftarSupplierTable';
import { Button } from '@/src/components/ui/Button';
import { Plus, SquarePen, Truck } from 'lucide-react';
import { useState } from 'react';
import FormSupplier from './FormSupplier';
import { DaftarSupplier } from '@/src/types/menu';
import Modal from '@/src/components/ui/Modal';
import { SessionPayload } from '@/src/types/auth';

interface DaftarSupplierClientProps {
    dataAwal: DaftarSupplier[];
    session: SessionPayload | null;
}

export default function DaftarSupplierClient({ dataAwal, session }: DaftarSupplierClientProps) {
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const bolehTambah = useBoleh()("supplier.tambah");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSupplier, setSelectedSupplier] = useState<DaftarSupplier | null>(null);

    const handleOpenModal = () => {
        setSelectedSupplier(null);
        setIsModalOpen(true);
    }

    const handleOpenEditModal = (supplier: DaftarSupplier) => {
        setSelectedSupplier(supplier);
        setIsModalOpen(true);
    }

    const handleCloseModal = () => {
        setSelectedSupplier(null);
        setIsModalOpen(false);
    };

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            {/* tombol Tambah ikut melayang ke toolbar tabel saat di-scroll */}
            <DaftarSupplierTable
                tombolAtas={bolehTambah ? (
                    <Button
                        className="flex gap-2 whitespace-nowrap"
                        variant="primary"
                        size="sm"
                        onClick={handleOpenModal}
                    >
                        <Plus size={18} />
                        Tambah Supplier
                    </Button>
                ) : undefined}
                dataAwal={dataAwal}
                onEdit={handleOpenEditModal}
                session={session}
            />

            <Modal
                isOpen={isModalOpen} 
                onClose={handleCloseModal} 
                title={selectedSupplier ? "Edit Data Supplier" : "Tambah Supplier Baru"}
                subtitle={selectedSupplier ? selectedSupplier.nama : "Lengkapi nama dan alamat supplier"}
                icon={selectedSupplier ? <SquarePen size={20} /> : <Truck size={20} />}
            >
                <FormSupplier 
                    onClose={handleCloseModal}
                    initialData={selectedSupplier}
                />
            </Modal>
        </div>
    );
}
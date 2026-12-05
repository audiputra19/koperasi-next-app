'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import Modal from "@/src/components/ui/Modal";
import DaftarItemTable from '@/src/components/daftarItem/DaftarItemTable';
import { Button } from "@/src/components/ui/Button";
import { DaftarItem } from '@/src/types/menu';
import { Boxes, History, PackagePlus, Plus, SquarePen } from "lucide-react";
import { useState } from 'react';
import FormItem from './FormItem';
import { SessionPayload } from "@/src/types/auth";
import FormStock from "./FormStock";
import FormHistoryHarga from "./FormHistoryHarga";

interface DaftarItemClientProps {
    dataAwal: [];
    session: SessionPayload | null;
}

type ModalMode = 'add' | 'edit' | 'stock' | 'history';

export default function DaftarItemClient({ dataAwal, session }: DaftarItemClientProps) {
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const bolehTambah = useBoleh()("item.tambah");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<DaftarItem | null>(null);
    const [modalMode, setModalMode] = useState<ModalMode>('add');

    const handleOpenModal = () => {
        setSelectedItem(null);
        setModalMode('add');
        setIsModalOpen(true);
    }

    const handleOpenEditModal = (item: DaftarItem) => {
        setSelectedItem(item);
        setModalMode('edit');
        setIsModalOpen(true);
    }

    const handleOpenStockModal = (item: DaftarItem) => {
        setSelectedItem(item);
        setModalMode('stock');
        setIsModalOpen(true);
    }

    const handleOpenHistoryModal = (item: DaftarItem) => {
        setSelectedItem(item);
        setModalMode('history');
        setIsModalOpen(true);
    }

    const handleCloseModal = () => {
        setSelectedItem(null);
        setIsModalOpen(false);
    };

    const modalTitle =
        modalMode === 'stock'
            ? "Kartu Stok"
            : modalMode === 'history'
            ? "History Harga"
            : selectedItem
                ? "Edit Data Harga"
                : "Tambah Item Baru";

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            {/* tombol Tambah ikut melayang ke toolbar tabel saat di-scroll */}
            <DaftarItemTable 
                tombolAtas={bolehTambah ? (
                    <Button 
                        className="flex gap-2 whitespace-nowrap"
                        variant="primary"
                        size="sm"
                        onClick={handleOpenModal}
                    >
                        <Plus size={18} />
                        Tambah Item    
                    </Button>
                ) : undefined}
                dataAwal={dataAwal} 
                onEdit={handleOpenEditModal}
                onStock={handleOpenStockModal}
                onHistory={handleOpenHistoryModal}
                session={session}
            />

            <Modal 
                isOpen={isModalOpen} 
                onClose={handleCloseModal} 
                title={modalTitle}
                subtitle={selectedItem ? `${selectedItem.nama}${selectedItem.barcode ? ` · ${selectedItem.barcode}` : ""}` : "Lengkapi data barang lalu simpan"}
                icon={modalMode === 'stock' ? <Boxes size={20} /> : modalMode === 'history' ? <History size={20} /> : selectedItem ? <SquarePen size={20} /> : <PackagePlus size={20} />}
                className={modalMode === 'stock' || modalMode === 'history' ? "max-w-[800px]" : "max-w-[580px]"}
            >
                {modalMode === 'stock' ? (
                    <FormStock
                        initialData={selectedItem}
                    />
                ) : modalMode === 'history' ? (
                    <FormHistoryHarga
                        initialData={selectedItem}
                    />
                ) : (
                    <FormItem 
                        onClose={handleCloseModal} 
                        initialData={selectedItem}
                    />
                )}
            </Modal>
        </div>
    );
}
import { create } from "zustand";
import { DataBelanja, DataPelanggan } from "../types/belanja";
import { createJSONStorage, persist } from "zustand/middleware";
import moment from "moment-timezone";

interface BelanjaState {
    listPelanggan: DataPelanggan | null; 
    listBarang: DataBelanja[];
    dateKasir: string;
    total: number;
    qrToken: string | null;

    setListPelanggan: (pelanggan: DataPelanggan) => void;
    addBarang: (barangBaru: Omit<DataBelanja, "jumlah">) => void; 
    updateQtyBarang: (kodeItem: string, jumlahBaru: number) => void;
    removeBarang: (kodeItem: string) => void;
    setQrToken: (token: string | null) => void;
    resetBelanja: () => void;
}

export const useBelanjaStore = create<BelanjaState>() (
    persist(
        (set) => ({
            listPelanggan: null,
            listBarang: [],
            qrToken: null,
            total: 0,
            dateKasir: moment().tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss"),

            setListPelanggan: (pelanggan) => set({ listPelanggan: pelanggan }),

            addBarang: (barangBaru) => set((state) => {
                const exists = state.listBarang.find((b) => b.kodeItem === barangBaru.kodeItem);
                let updatedList;
                
                if (exists) {
                    updatedList = state.listBarang.map((b) => 
                        b.kodeItem === barangBaru.kodeItem ? { ...b, jumlah: b.jumlah + 1 } : b
                    );
                } else {
                    updatedList = [...state.listBarang, { ...barangBaru, jumlah: 1 }];
                }

                const newTotal = updatedList.reduce((sum, item) => sum + (item.harga * item.jumlah), 0);
                return { listBarang: updatedList, total: newTotal, qrToken: null };
            }),

            updateQtyBarang: (kodeItem, jumlahBaru) => set((state) => {
                const updatedList = state.listBarang.map((b) => 
                    b.kodeItem === kodeItem ? { ...b, jumlah: Math.max(1, jumlahBaru) } : b
                );
                const newTotal = updatedList.reduce((sum, item) => sum + (item.harga * item.jumlah), 0);
                return { listBarang: updatedList, total: newTotal, qrToken: null };
            }),

            removeBarang: (kodeItem) => set((state) => {
                const updatedList = state.listBarang.filter((b) => b.kodeItem !== kodeItem);
                const newTotal = updatedList.reduce((sum, item) => sum + (item.harga * item.jumlah), 0);
                return { listBarang: updatedList, total: newTotal, qrToken: null };
            }),

            setQrToken: (token) => set({ qrToken: token }),

            resetBelanja: () => set({
                listPelanggan: null,
                listBarang: [],
                total: 0,
                qrToken: null,
                dateKasir: moment().tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss")
            }),
        }),
        {
            name: "koperasi-belanja-storage",
            storage: createJSONStorage(() => localStorage),
        }
    )
)
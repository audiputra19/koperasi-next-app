export interface DataBelanja {
    barcode: string;
    kodeItem: string;
    namaItem: string;
    jenis: string;
    jumlah: number;
    satuan: string;
    harga: number;
}

export interface DataPelanggan {
    kodePelanggan: string | undefined;
    namaPelanggan: string | undefined;
    sumberPelanggan?: string | undefined;
}

export interface DaftarBelanja {
    idTransaksi: string;
    tanggal: string;
    kdPelanggan: number;
    namaPelanggan: string;
    total: number;
    userBuat: string;
    userUbah: string;
    metode: number;
    sumber: string;
}

export type StatusOrderBelanja = "menunggu" | "selesai" | "batal";

export interface OrderBelanjaDetail {
    kodeItem: string;
    namaItem: string;
    jenis: string;
    jumlah: number;
    satuan: string;
    harga: number;
}

export interface OrderBelanja {
    idOrder: number;
    noOrder: string;
    tanggal: string;
    kdPelanggan: string;
    namaPelanggan: string;
    sumber: string;
    total: number;
    status: StatusOrderBelanja;
    idTransaksi: string | null;
    userProses: string | null;
    tanggalProses: string | null;
    items: OrderBelanjaDetail[];
}

export interface OrderBelanjaState {
    error?: string;
    success?: string;
    idOrder?: number;
    noOrder?: string;
}

// status yang dihitung backend dari status + periode
export type StatusPreOrder = "akan_datang" | "berlangsung" | "berakhir" | "ditutup" | "batal";

export interface PreOrderItem {
    kodeItem: string;
    namaItem: string;
    jenis: string;
    satuan: string;
    harga: number; // harga jual item saat ini
    kuota: number; // 0 = tanpa batas
    maksPerAnggota: number; // 0 = tanpa batas
    terpesan: number;
}

export interface PreOrder {
    idPo: number;
    noPo: string;
    judul: string;
    keterangan: string | null;
    tanggalMulai: string;
    tanggalSelesai: string;
    status: StatusPreOrder;
    userBuat: string | null;
    tanggalBuat: string | null;
    userUbah: string | null;
    tanggalUbah: string | null;
    pesananMenunggu: number;
    pesananSelesai: number;
    totalNilai: number;
    items: PreOrderItem[];
}

export interface PreOrderPayload {
    idPo?: number;
    judul: string;
    keterangan: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    items: { kodeItem: string; kuota: number; maksPerAnggota: number }[];
}

export interface PesananPreOrder {
    idPesanan: number;
    noPesanan: string;
    idPo: number;
    noPo: string;
    judulPo: string;
    tanggal: string;
    tanggalUbah: string | null;
    kdPelanggan: string;
    namaPelanggan: string;
    sumber: string;
    total: number;
    catatan: string | null;
    status: StatusOrderBelanja;
    idTransaksi: string | null;
    userProses: string | null;
    tanggalProses: string | null;
    userInput: string | null; // kasir/admin yang menginput atas nama anggota
    items: OrderBelanjaDetail[];
}

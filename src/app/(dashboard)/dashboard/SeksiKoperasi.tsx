import { INFO_JENIS, pinjamanBerjalan, progresPinjaman } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { BulanBonPayroll } from "@/src/types/bonKoperasi";
import { DataRekapTagihan } from "@/src/types/laporan";
import { JenisPinjaman, Pinjaman } from "@/src/types/pinjaman";
import { SaldoSimpanan } from "@/src/types/simpanan";
import { ChartColumn, ChartPie, HandCoins, HeartHandshake, PiggyBank, Scissors, Send, ShoppingBag, Wallet } from "lucide-react";
import moment from "moment-timezone";
import { ReactNode } from "react";
import GrafikBatang from "./Grafik";
import { BarisTindakan, BatangDatar, Donat, KartuAngka, NAMA_BULAN, TZ, judulKartu, kartu, kosong, lihat, ringkas, rupiah } from "./bagian";

const URUTAN_JENIS: JenisPinjaman[] = ["kredit_barang", "sukarela", "kasbon"];

export interface BolehKoperasi {
    prosesPinjaman: boolean;
    pinjaman: boolean;
    simpanan: boolean;
    potongan: boolean;
    kirimBon: boolean;
    menu: string[]; // halaman yang boleh dibuka (untuk link)
}

// null = gagal diambil (atau tidak boleh dilihat, lihat BolehKoperasi)
export interface DataKoperasi {
    pinjaman: Pinjaman[] | null;
    saldo: SaldoSimpanan[] | null;
    rekap: DataRekapTagihan | null; // potongan gaji bulan ini
    bon: BulanBonPayroll | null;
    gagal: string[];
}

interface Props {
    koperasi: Promise<DataKoperasi>;
    boleh: BolehKoperasi;
}

const jumlahSisaPokok = (list: Pinjaman[]) => list.reduce((s, p) => s + progresPinjaman(p).sisaPokok, 0);
const belumLunas = (list: Pinjaman[]) => list.filter((p) => p.status === "disetujui" && pinjamanBerjalan(p));
const buka = (boleh: BolehKoperasi, path: string) => (boleh.menu.includes(path) ? path : undefined);
// potongan sudah final setelah periode belanja bulan itu selesai (tanggal reset)
const potonganFinal = (rekap: DataRekapTagihan) => moment().tz(TZ).format("YYYY-MM-DD") > rekap.belanjaSampai;

// ===== kartu angka atas =====
export async function AngkaSimpanan({ koperasi, boleh }: Props) {
    const { saldo } = await koperasi;
    const total = (jenis: "pokok" | "wajib" | "sukarela") => (saldo ?? []).reduce((s, x) => s + Number(x[jenis] || 0), 0);
    const [pokok, wajib, sukarela] = [total("pokok"), total("wajib"), total("sukarela")];
    return (
        <KartuAngka
            judul="Total Simpanan" icon={<PiggyBank size={20} />} path={buka(boleh, "/simpanan")}
            nilai={saldo ? rupiah(pokok + wajib + sukarela) : "-"}
            ket={saldo ? `Pokok ${ringkas(pokok)} · Wajib ${ringkas(wajib)} · Sukarela ${ringkas(sukarela)}` : "Gagal dimuat"}
        />
    );
}

export async function AngkaPinjaman({ koperasi }: { koperasi: Promise<DataKoperasi> }) {
    const { pinjaman } = await koperasi;
    const berjalan = belumLunas(pinjaman ?? []);
    return (
        <KartuAngka
            judul="Sisa Pinjaman Anggota" icon={<HandCoins size={20} />}
            nilai={pinjaman ? rupiah(jumlahSisaPokok(berjalan)) : "-"}
            ket={pinjaman ? `${berjalan.length} pinjaman belum lunas` : "Gagal dimuat"}
        />
    );
}

// ===== baris di "Perlu Tindakan" =====
// satu baris per jenis pinjaman, langsung ke halamannya
const IKON_JENIS: Record<JenisPinjaman, ReactNode> = {
    kredit_barang: <ShoppingBag size={20} />,
    kasbon: <Wallet size={20} />,
    sukarela: <HeartHandshake size={20} />,
};

export async function TindakanPinjaman({ koperasi, menu }: { koperasi: Promise<DataKoperasi>; menu: string[] }) {
    const { pinjaman } = await koperasi;
    return URUTAN_JENIS.filter((jenis) => menu.includes(INFO_JENIS[jenis].path)).map((jenis) => {
        const menunggu = (pinjaman ?? []).filter((p) => p.jenis === jenis && p.status === "menunggu").length;
        return (
            <BarisTindakan
                key={jenis} judul={INFO_JENIS[jenis].nama} icon={IKON_JENIS[jenis]} path={INFO_JENIS[jenis].path}
                nilai={pinjaman ? String(menunggu) : "-"}
                ket={!pinjaman ? "gagal dimuat" : menunggu > 0 ? "pengajuan perlu di-acc" : "tidak ada pengajuan"}
                aktif={menunggu > 0}
            />
        );
    });
}

export async function TindakanBon({ koperasi }: { koperasi: Promise<DataKoperasi> }) {
    const { bon, rekap } = await koperasi;
    const bulan = NAMA_BULAN[moment().tz(TZ).month()];
    const terkirim = (bon?.data ?? []).filter((b) => b.jumlah !== null).length;
    const perlu = !!bon && terkirim === 0 && !!rekap && potonganFinal(rekap);
    return (
        <BarisTindakan
            judul="Bon Koperasi" icon={<Send size={20} />} path="/bonKoperasi"
            nilai={!bon ? "-" : terkirim > 0 ? "Terisi" : "Belum"}
            ket={!bon ? "gagal dimuat" : terkirim > 0 ? `${terkirim} orang di payroll ${bulan}` : perlu ? `kirim ke payroll ${bulan}` : `payroll ${bulan}, periode berjalan`}
            aktif={perlu}
        />
    );
}

// ===== grafik pinjaman & potongan gaji =====
export async function GrafikKoperasi({ koperasi, boleh }: Props) {
    const { pinjaman, rekap, gagal } = await koperasi;
    const sekarang = moment().tz(TZ);
    const semua = pinjaman ?? [];
    const berjalan = belumLunas(semua);

    // pinjaman yang disetujui per bulan (tanggal acc), 6 bulan terakhir
    const bulanAcc = (p: Pinjaman) => (p.tanggalProses ? moment(p.tanggalProses).tz(TZ).format("YYYY-MM") : "");
    const disetujui = semua.filter((p) => p.status === "disetujui" || p.status === "lunas");
    const perBulan = Array.from({ length: 6 }, (_, i) => {
        const b = sekarang.clone().startOf("month").subtract(5 - i, "month");
        const list = disetujui.filter((p) => bulanAcc(p) === b.format("YYYY-MM"));
        return {
            kunci: b.format("YYYY-MM"),
            label: NAMA_BULAN[b.month()].slice(0, 3),
            judul: `${NAMA_BULAN[b.month()]} ${b.year()}`,
            total: list.reduce((s, p) => s + Number(p.jumlah || 0), 0),
            ket: `${list.length} pinjaman`,
        };
    });

    // potongan gaji karyawan (pelanggan umum tidak digaji, sama dengan Bon Koperasi)
    const baris = (rekap?.baris ?? []).filter((b) => b.karyawan);
    const kolom = (nama: string, ambil: (b: (typeof baris)[number]) => number) => {
        const nilai = baris.reduce((s, b) => s + ambil(b), 0);
        return { nama, nilai, teks: rupiah(nilai) };
    };
    const potongan = [
        kolom("Belanja Kredit", (b) => b.bon),
        kolom("Kredit Barang", (b) => b.kbAngsuran),
        kolom("Kasbon & Pinjaman Sukarela", (b) => b.kasbon + b.pinjamanSukarela),
        kolom("Tagihan Pulsa", (b) => b.pulsa),
        kolom("Titipan Dana", (b) => Object.values(b.titipan).reduce((s, n) => s + n, 0)),
        kolom("Simpanan Wajib & Sukarela", (b) => b.wajib + b.sukarela),
    ].filter((x) => x.nilai > 0).sort((a, b) => b.nilai - a.nilai);

    return (
        <>
            {gagal.length > 0 && (
                <p className={cn(kartu, "px-5 py-3 text-sm text-error lg:col-span-2 xl:col-span-12")}>
                    Sebagian data gagal dimuat ({gagal.join(", ")}), jadi potongan gaji belum lengkap. Muat ulang halaman ini.
                </p>
            )}
            {boleh.pinjaman && (
                <div className={cn(kartu, "flex flex-col p-5", boleh.potongan ? "xl:col-span-4" : "xl:col-span-5")}>
                    {judulKartu(<ChartPie size={20} />, "Pinjaman Berjalan")}
                    {!pinjaman ? kosong("Data pinjaman gagal dimuat") : (
                        <Donat
                            tengah={ringkas(jumlahSisaPokok(berjalan))} ketTengah="sisa pokok"
                            data={URUTAN_JENIS.map((jenis) => {
                                const list = berjalan.filter((p) => p.jenis === jenis);
                                return {
                                    nama: INFO_JENIS[jenis].nama, nilai: jumlahSisaPokok(list), teks: rupiah(jumlahSisaPokok(list)), ket: `${list.length} pinjaman`,
                                    // tanpa izin proses, halaman pinjaman hanya berisi pinjaman milik sendiri → tidak dijadikan link
                                    path: boleh.prosesPinjaman ? buka(boleh, INFO_JENIS[jenis].path) : undefined,
                                };
                            })}
                        />
                    )}
                </div>
            )}
            {boleh.pinjaman && (!pinjaman ? (
                <div className={cn(kartu, "p-5", boleh.potongan ? "xl:col-span-4" : "xl:col-span-7")}>
                    {judulKartu(<ChartColumn size={20} />, "Pinjaman Disetujui")}
                    {kosong("Data pinjaman gagal dimuat")}
                </div>
            ) : (
                <GrafikBatang
                    judul="Pinjaman Disetujui" icon={<ChartColumn size={20} />}
                    className={boleh.potongan ? "xl:col-span-4" : "xl:col-span-7"}
                    periode={[{ id: "bulan", nama: "6 Bulan", data: perBulan }]}
                />
            ))}
            {boleh.potongan && (
                <div className={cn(kartu, "flex flex-col p-5 lg:col-span-2", boleh.pinjaman ? "xl:col-span-4" : "xl:col-span-12")}>
                    {judulKartu(<Scissors size={20} />, "Potongan Gaji", lihat(buka(boleh, "/bonKoperasi"), "Lihat"))}
                    <div className="-mt-1 mb-4">
                        <div className="text-xl font-bold leading-tight tracking-tight">{rekap ? rupiah(baris.reduce((s, b) => s + b.net, 0)) : "-"}</div>
                        <div className="text-xs text-base-content/60">{NAMA_BULAN[sekarang.month()]} · {baris.length} orang{rekap && ` · periode ${potonganFinal(rekap) ? "selesai" : "masih berjalan"}`}</div>
                    </div>
                    {potongan.length > 0 ? <BatangDatar data={potongan} /> : kosong("Belum ada potongan")}
                </div>
            )}
        </>
    );
}

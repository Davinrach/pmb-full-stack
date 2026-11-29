"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Printer, RefreshCw, AlertCircle, CheckCircle2, ShieldCheck, QrCode, Award } from "lucide-react";
import QRCode from "qrcode";
import { api, authStorage, fetchBerkasBlobUrl } from "@/lib/api";
import { trackGAEvent } from "@/lib/analytics";

function TtdStempelPanitia({
  isApproved,
  dateLine,
  roleLine,
  signerLabel,
}: {
  isApproved: boolean;
  dateLine: string;
  roleLine?: string;
  signerLabel: string;
}) {
  return (
    <div className="text-center min-w-[185px] select-none">
      <div className="text-[11px] text-slate-700 leading-snug">
        <span className="block">{dateLine}</span>
        {roleLine && <span className="block font-semibold text-slate-800 mt-0.5">{roleLine}</span>}
      </div>

      <div className="relative h-20 flex items-center justify-center my-1">
        {isApproved ? (
          <>
            {/* Stempel Resmi Digital Panitia PMB STAICI */}
            <svg
              viewBox="0 0 120 120"
              className="w-20 h-20 -ml-10 -rotate-12 opacity-80 text-[#0d3830]"
              aria-hidden="true"
            >
              <defs>
                <path id="topArc" d="M 18,60 A 42,42 0 1,1 102,60" />
                <path id="bottomArc" d="M 102,60 A 42,42 0 1,1 18,60" />
              </defs>
              <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="60" cy="60" r="32" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <text fontSize="8.5" fontWeight="800" fill="currentColor" letterSpacing="1.2">
                <textPath href="#topArc" startOffset="50%" textAnchor="middle">
                  STAI CENDEKIA INSANI
                </textPath>
              </text>
              <text fontSize="8" fontWeight="700" fill="currentColor" letterSpacing="1.3">
                <textPath href="#bottomArc" startOffset="50%" textAnchor="middle">
                  PANITIA PMB • SITUBONDO
                </textPath>
              </text>
              <line x1="30" y1="53" x2="90" y2="53" stroke="currentColor" strokeWidth="0.9" />
              <text x="60" y="63" textAnchor="middle" fontSize="9" fontWeight="900" fill="currentColor" letterSpacing="1">
                SAH PMB
              </text>
              <line x1="30" y1="67" x2="90" y2="67" stroke="currentColor" strokeWidth="0.9" />
            </svg>

            {/* Tanda Tangan Elektronik Kaligrafi */}
            <svg
              viewBox="0 0 180 70"
              className="w-36 h-16 absolute inset-0 m-auto text-slate-900"
              aria-hidden="true"
            >
              <path
                d="M22,50 C28,22 44,12 46,38 C47,49 34,54 32,44 C30,34 52,20 62,36 C68,46 58,52 68,42 C76,34 86,26 92,38 C96,46 88,50 98,41 C106,33 118,22 126,34 C132,42 124,48 140,36 C150,29 158,34 166,32"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M36,56 C74,51 118,47 156,49"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </>
        ) : (
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border border-dashed border-slate-300 px-2.5 py-1 rounded-md">
            Belum Disahkan (Draft)
          </span>
        )}
      </div>

      <div className="border-t border-slate-900 pt-1 font-bold text-slate-900 text-xs">
        {signerLabel}
      </div>
      {isApproved && (
        <span className="block text-[9px] text-slate-500 mt-0.5">
          Ditandatangani &amp; disahkan secara elektronik
        </span>
      )}
    </div>
  );
}

function CetakKartuContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type");
  const [docType, setDocType] = useState<"kartu" | "kelulusan">(
    typeParam === "kelulusan" ? "kelulusan" : "kartu"
  );
  const [pendaftar, setPendaftar] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeParam === "kartu") {
      setDocType("kartu");
    } else if (typeParam === "kelulusan") {
      setDocType("kelulusan");
    } else if (["lolos_seleksi", "daftar_ulang"].includes(pendaftar?.status_pendaftaran)) {
      setDocType("kelulusan");
    } else {
      setDocType("kartu");
    }
  }, [typeParam, pendaftar?.status_pendaftaran]);

  useEffect(() => {
    const currentUser = authStorage.getUser();
    if (currentUser && (currentUser.role === "admin_pmb" || currentUser.role === "super_admin")) {
      router.replace("/admincms");
      return;
    }

    const loadData = async () => {
      try {
        const [meRes, pendaftarRes] = await Promise.allSettled([
          api.get("/auth/me"),
          api.get("/pendaftar/my"),
        ]);

        const stored = authStorage.getUser() || {};
        const u: any = { ...stored };
        let p: any = {};

        const mergeNonEmpty = (target: any, source: any) => {
          if (!source || typeof source !== "object") return;
          Object.keys(source).forEach((k) => {
            if (source[k] !== undefined && source[k] !== null && source[k] !== "") {
              target[k] = source[k];
            }
          });
        };

        if (meRes.status === "fulfilled" && meRes.value?.data) {
          const res = meRes.value.data;
          const role = res.user?.role;
          if (role === "admin_pmb" || role === "super_admin") {
            router.replace("/admincms");
            return;
          }
          if (res.user) mergeNonEmpty(u, res.user);
          if (res.pendaftar) {
            p = { ...p, ...res.pendaftar };
            if (res.pendaftar.user) mergeNonEmpty(u, res.pendaftar.user);
          }
        }

        if (pendaftarRes.status === "fulfilled" && pendaftarRes.value?.data) {
          const pData = pendaftarRes.value.data.data || pendaftarRes.value.data;
          if (pData && typeof pData === "object") {
            p = { ...p, ...pData };
            if (pData.user) mergeNonEmpty(u, pData.user);
          }
        }

        p.user = u;
        setUserData(u);
        setPendaftar(p);
        if (!typeParam && ["lolos_seleksi", "daftar_ulang"].includes(p?.status_pendaftaran)) {
          setDocType("kelulusan");
        }
      } catch (err) {
        router.push("/login");
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [router]);

  // Syarat pencetakan kartu: berkas harus telah diverifikasi atau lolos seleksi
  const isLolosSeleksi = ["lolos_seleksi", "daftar_ulang"].includes(
    pendaftar?.status_pendaftaran
  );
  const isEligibleToPrint = [
    "berkas_diverifikasi",
    "mengikuti_ujian",
    "lolos_seleksi",
    "daftar_ulang",
  ].includes(pendaftar?.status_pendaftaran);
  const isKelulusanMode = docType === "kelulusan";
  const canPrintCurrentDoc = isKelulusanMode ? isLolosSeleksi : isEligibleToPrint;

  const handlePrint = () => {
    if (!canPrintCurrentDoc) {
      alert(
        isKelulusanMode
          ? "Bukti Kelulusan hanya dapat dicetak bagi peserta yang telah dinyatakan Lolos Seleksi (Diterima)."
          : "Kartu Ujian PMB belum dapat diterbitkan. Administrasi berkas atau pembayaran Anda masih dalam proses verifikasi panitia."
      );
      return;
    }
    trackGAEvent("cetak_dokumen", {
      document_type: isKelulusanMode ? "bukti_kelulusan" : "kartu_peserta",
    });
    window.print();
  };

  // Foto Pas Resmi Mahasiswa (Prioritaskan berkas Pas Foto 3x4 terdekripsi)
  const pasFoto = pendaftar?.berkas?.find(
    (b: any) => b.jenis_dokumen?.toLowerCase() === "foto"
  );

  useEffect(() => {
    let active = true;
    let createdBlobUrl: string | null = null;

    const loadPasFoto = async () => {
      if (!pasFoto?.id) {
        setFotoUrl(null);
        return;
      }
      try {
        const blobUrl = await fetchBerkasBlobUrl(pasFoto.id);
        if (!active) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        createdBlobUrl = blobUrl;
        setFotoUrl(blobUrl);
      } catch {
        if (active) setFotoUrl(null);
      }
    };

    loadPasFoto();

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [pasFoto?.id]);

  // Generator QR Code Verifikasi Dokumen Real (mengarah ke /verifikasi?no=...&doc=...)
  const nomorPendaftaran = pendaftar?.nomor_pendaftaran || "";
  const verifyPath = nomorPendaftaran
    ? `/verifikasi?no=${encodeURIComponent(nomorPendaftaran)}&doc=${isKelulusanMode ? "kelulusan" : "kartu"}`
    : "";

  useEffect(() => {
    let active = true;
    if (!canPrintCurrentDoc || !verifyPath) {
      setQrDataUrl(null);
      return;
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const fullVerifyUrl = `${origin}${verifyPath}`;

    QRCode.toDataURL(fullVerifyUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [canPrintCurrentDoc, verifyPath]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-[#0d3830]" />
          <span>Mempersiapkan dokumen kartu PMB...</span>
        </div>
      </div>
    );
  }

  const storedUser: any = authStorage.getUser() || {};
  const user = pendaftar?.user || userData || storedUser || {};
  const prodi = pendaftar?.program_studi;
  const gelombang = pendaftar?.gelombang;
  const orangTua = pendaftar?.data_orang_tua;

  // Nilai Biodata dengan Fallback Kuat
  const namaLengkap =
    user?.nama_lengkap ||
    userData?.nama_lengkap ||
    pendaftar?.user?.nama_lengkap ||
    storedUser?.nama_lengkap ||
    "-";

  const rawNik = (
    user?.nik ||
    userData?.nik ||
    pendaftar?.user?.nik ||
    storedUser?.nik ||
    ""
  ).trim();
  const nik = (rawNik && !rawNik.startsWith("v1:") ? rawNik : rawNik || "-").trim();

  const noHp =
    user?.no_hp ||
    userData?.no_hp ||
    pendaftar?.user?.no_hp ||
    storedUser?.no_hp ||
    "-";

  const email =
    user?.email ||
    userData?.email ||
    pendaftar?.user?.email ||
    storedUser?.email ||
    "-";

  // Nama Program Studi dengan fallback cerdas
  const getProdiNama = () => {
    if (prodi?.nama) return prodi.nama;
    if (pendaftar?.program_studi_id === 1) return "Manajemen Pendidikan Islam (S1)";
    if (pendaftar?.program_studi_id === 2) return "Ahwal Al-Syakhsiyyah / Hukum Keluarga Islam (S1)";
    if (pendaftar?.program_studi_id === 3) return "Komunikasi dan Penyiaran Islam (S1)";
    return "Manajemen Pendidikan Islam (S1)";
  };

  const isKip = Boolean(
    pendaftar?.jalur_pendaftaran?.toLowerCase()?.includes("kip")
  );

  const hasLunas = Array.isArray(pendaftar?.pembayaran) && pendaftar.pembayaran.some(
    (pay: any) => pay.status === "diterima"
  );
  const catatanSeleksi =
    pendaftar?.catatan_seleksi ||
    (isLolosSeleksi ? pendaftar?.catatan_revisi : "") ||
    "";

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white flex flex-col items-center p-4 sm:p-8 font-sans text-slate-900 selection:bg-emerald-200">
      {/* Alert Notice jika belum memenuhi syarat */}
      {!canPrintCurrentDoc && (
        <div className="max-w-3xl w-full mb-6 p-4 sm:p-5 bg-amber-50 border border-amber-300/80 rounded-2xl flex items-start gap-3.5 text-amber-900 print:hidden shadow-xs animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <h4 className="font-bold text-amber-950 text-sm">
              {isKelulusanMode ? "Bukti Kelulusan Belum Diterbitkan" : "Kartu Ujian PMB Belum Diterbitkan"}
            </h4>
            <p className="text-amber-800 leading-relaxed">
              {isKelulusanMode
                ? `Surat Bukti Kelulusan belum dapat dicetak karena status Anda saat ini masih "${pendaftar?.status_pendaftaran?.replace(/_/g, " ") || "dalam proses seleksi"}". Bukti kelulusan hanya diterbitkan setelah Anda dinyatakan Lolos Seleksi oleh Panitia PMB.`
                : `Kartu tanda bukti pendaftaran dan peserta ujian belum dapat dicetak karena status pendaftaran Anda saat ini masih "${pendaftar?.status_pendaftaran?.replace(/_/g, " ") || "Menunggu Verifikasi"}". Tombol cetak akan otomatis aktif setelah dokumen dan pembayaran Anda disetujui oleh Panitia PMB.`}
            </p>
          </div>
        </div>
      )}

      {/* Action Bar (Hidden on Print) */}
      <div className="max-w-3xl w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-6 print:hidden">
        <Link
          href="/dashboard"
          className="px-3.5 py-2 bg-white hover:bg-slate-50 rounded-xl text-slate-700 transition inline-flex items-center gap-1.5 text-xs font-bold border border-slate-200 shadow-2xs whitespace-nowrap w-fit"
        >
          <ArrowLeft className="w-4 h-4 flex-shrink-0" />
          <span>Kembali ke Dashboard</span>
        </Link>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {isLolosSeleksi && (
            <div className="inline-flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-2xs text-xs font-bold whitespace-nowrap">
              <button
                type="button"
                onClick={() => setDocType("kelulusan")}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  isKelulusanMode
                    ? "bg-[#0d3830] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Award className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Bukti Kelulusan</span>
              </button>
              <button
                type="button"
                onClick={() => setDocType("kartu")}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap ${
                  !isKelulusanMode
                    ? "bg-[#0d3830] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Kartu Peserta PMB
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrint}
            disabled={!canPrintCurrentDoc}
            aria-disabled={!canPrintCurrentDoc}
            className={`px-4 py-2.5 font-bold text-xs rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              canPrintCurrentDoc
                ? "bg-[#0d3830] hover:bg-[#165349] text-white shadow-md cursor-pointer"
                : "bg-slate-300 text-slate-500 cursor-not-allowed opacity-60 shadow-none"
            }`}
          >
            <Printer className="w-4 h-4 flex-shrink-0" />
            <span>
              {canPrintCurrentDoc
                ? "Cetak / Simpan PDF (Ctrl+P)"
                : isKelulusanMode
                ? "Bukti Kelulusan Belum Terbit"
                : "Kartu Ujian Belum Terbit"}
            </span>
          </button>
        </div>
      </div>

      {/* Printable Sheet (A4 Format) */}
      <div className="max-w-3xl w-full bg-white rounded-2xl print:rounded-none border border-slate-300 print:border-none p-4 sm:p-10 shadow-lg print:shadow-none space-y-5 print:p-4 print:space-y-3.5 print:break-inside-avoid print:max-w-full">
        {/* Banner Dokumen Draft jika belum memenuhi syarat */}
        {!canPrintCurrentDoc && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-center text-xs font-bold text-rose-700">
            {isKelulusanMode
              ? "DOKUMEN DRAFT SEMENTARA — BUKTI KELULUSAN RESMI BELUM DITERBITKAN"
              : "DOKUMEN DRAFT SEMENTARA — KARTU UJIAN RESMI BELUM DITERBITKAN OLEH PANITIA PMB"}
          </div>
        )}

        {/* Kop Surat Resmi */}
        <div
          className={`flex flex-col sm:flex-row print:flex-row items-center gap-3 sm:gap-5 pb-4 ${
            isKelulusanMode
              ? "border-b-4 border-double border-[#0d3830]"
              : "border-b-2 border-slate-900"
          }`}
        >
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0">
            <Image
              src="/logo-staici.png"
              alt="Logo STAICI"
              fill
              className="object-contain"
            />
          </div>
          <div className="text-center flex-1 space-y-0.5">
            <span className="text-[10px] sm:text-[11px] uppercase font-bold tracking-widest text-slate-600 block">
              Yayasan Cendekia Insani Panarukan Situbondo
            </span>
            <h1 className="text-base sm:text-xl font-extrabold uppercase tracking-tight text-slate-900 font-serif">
              STAI Cendekia Insani Situbondo
            </h1>
            <p className="text-[10px] sm:text-[11px] text-slate-600 leading-tight">
              Jalan Raya no. 25 Paowan Panarukan Situbondo 68351 • Telp/WA: +62 852-3343-2221
            </p>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-800">
              PANITIA PENERIMAAN MAHASISWA BARU (PMB) TA {gelombang?.tahun_akademik || "2026/2027"}
            </p>
          </div>
        </div>

        {isKelulusanMode ? (
          /* ================= DESAIN KHUSUS: SURAT BUKTI KELULUSAN SELEKSI PMB ================= */
          <div className="space-y-5 text-xs">
            {/* Judul & Nomor Surat */}
            <div className="text-center space-y-1 pt-1">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wider underline font-serif text-[#0d3830]">
                SURAT KETERANGAN KELULUSAN SELEKSI PMB
              </h2>
              <p className="font-mono text-[11px] font-semibold text-slate-600 break-all">
                Nomor: SKL/{pendaftar?.nomor_pendaftaran || "PMB-2026-0001"}/STAICI
              </p>
            </div>

            {/* Kalimat Pembuka Surat Resmi */}
            <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed text-justify">
              Berdasarkan hasil verifikasi berkas administrasi dan ketetapan seleksi Panitia Penerimaan Mahasiswa Baru (PMB) <strong>STAI Cendekia Insani Situbondo</strong> Tahun Akademik <strong>{gelombang?.tahun_akademik || "2026/2027"}</strong>, dengan ini menerangkan bahwa:
            </p>

            {/* Identitas Peserta Diterima (Layout Surat Resmi + Pas Foto) */}
            <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-white grid grid-cols-1 sm:grid-cols-4 print:grid-cols-4 gap-4 items-center">
              <div className="sm:col-span-3 print:col-span-3 space-y-2.5 sm:space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Nomor Registrasi</span>
                  <span className="sm:col-span-2 print:col-span-2 font-mono font-bold text-[#0d3830] break-all">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.nomor_pendaftaran || "PMB-2026-0001"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Nama Lengkap</span>
                  <span className="sm:col-span-2 print:col-span-2 font-bold text-slate-900 uppercase break-words">
                    <span className="hidden sm:inline print:inline">: </span>{namaLengkap}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">NIK (KTP / KK)</span>
                  <span className="sm:col-span-2 print:col-span-2 font-bold text-slate-900">
                    <span className="hidden sm:inline print:inline">: </span>{nik}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Tempat, Tgl Lahir</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.tempat_lahir || "-"},{" "}
                    {pendaftar?.tanggal_lahir
                      ? new Date(pendaftar.tanggal_lahir).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Asal Sekolah SLTA</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800 break-words">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.nama_sekolah || "-"} {pendaftar?.jurusan_sekolah ? `(${pendaftar.jurusan_sekolah})` : ""}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Alamat</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800 leading-snug break-words">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.alamat || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">No. Telepon / Email</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800 break-all">
                    <span className="hidden sm:inline print:inline">: </span>{noHp} • {email}
                  </span>
                </div>
              </div>

              {/* Pas Foto Resmi */}
              <div className="flex flex-col items-center justify-center">
                <div className="relative border-2 border-[#0d3830]/30 rounded-xl overflow-hidden h-36 w-28 bg-slate-50 flex items-center justify-center shadow-2xs">
                  {fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={fotoUrl}
                      alt={namaLengkap || "Pas Foto"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                      <span className="text-[10px] font-bold uppercase leading-tight">
                        Pas Foto<br />3 x 4 Resmi
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Kotak Keputusan Kelulusan */}
            <div className="p-4 sm:p-5 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-emerald-50 border-2 border-[#0d3830] rounded-2xl text-center space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0d3830] text-white text-[10px] sm:text-[11px] font-extrabold tracking-widest uppercase">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
                <span>DINYATAKAN DITERIMA / LOLOS SELEKSI</span>
              </span>
              <div>
                <span className="text-[11px] text-slate-600 block">Sebagai Calon Mahasiswa Baru pada Program Studi:</span>
                <h3 className="text-base sm:text-xl font-black text-[#0d3830] font-serif mt-0.5">
                  {getProdiNama()}
                </h3>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-700 pt-1">
                <span>
                  Jalur: <strong className="text-slate-900">{pendaftar?.jalur_pendaftaran || "Reguler"}</strong>
                </span>
                <span className="hidden sm:inline">•</span>
                <span>
                  Gelombang: <strong className="text-slate-900">{gelombang?.nama || "Gelombang 1"}</strong>
                </span>
                <span className="hidden sm:inline">•</span>
                <span>
                  TA: <strong className="text-slate-900">{gelombang?.tahun_akademik || "2026/2027"}</strong>
                </span>
              </div>
            </div>

            {/* Catatan Panitia jika ada */}
            {catatanSeleksi && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wide">
                  Catatan &amp; Arahan Panitia PMB:
                </span>
                <p className="text-slate-700 leading-relaxed">{catatanSeleksi}</p>
              </div>
            )}

            {/* Paragraf Penutup Surat */}
            <div className="space-y-2 text-xs text-slate-700 leading-relaxed text-justify">
              <p>
                Peserta yang dinyatakan diterima dimohon untuk menyimpan surat bukti kelulusan ini dan segera menghubungi <strong>Sekretariat / Panitia PMB STAI Cendekia Insani Situbondo</strong> (Telp/WA: <strong>+62 852-3343-2221</strong>, Jalan Raya No. 25 Paowan, Panarukan, Situbondo) untuk arahan kelanjutan.
              </p>
              <p>
                Demikian Surat Keterangan Kelulusan ini diterbitkan secara resmi melalui portal PMB STAI Cendekia Insani Situbondo untuk dapat dipergunakan sebagaimana mestinya.
              </p>
            </div>

            {/* Footer Tanda Tangan Surat */}
            <div className="pt-4 border-t-2 border-[#0d3830] flex flex-col sm:flex-row print:flex-row justify-between items-center sm:items-end print:items-end text-xs text-slate-800 gap-6 sm:gap-4">
              <div className="flex items-center gap-3 self-start sm:self-end">
                {canPrintCurrentDoc && qrDataUrl && verifyPath ? (
                  <a
                    href={verifyPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Pindai atau klik QR Code untuk verifikasi keaslian surat kelulusan"
                    className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-xl bg-white hover:border-[#0d3830] transition text-slate-700"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`QR Verifikasi ${nomorPendaftaran}`}
                      className="w-16 h-16 object-contain"
                    />
                    <span className="text-[8px] font-mono font-bold mt-1 tracking-tight text-slate-800">
                      {nomorPendaftaran}
                    </span>
                  </a>
                ) : (
                  <div className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-400">
                    <QrCode className="w-12 h-12" />
                    <span className="text-[8px] font-mono font-bold mt-1 tracking-tight">
                      DRAFT
                    </span>
                  </div>
                )}
                <div className="space-y-1 text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-700 text-white font-mono font-bold rounded text-[9px] uppercase">
                    <ShieldCheck className="w-3 h-3" />
                    SURAT RESMI PMB
                  </span>
                  <p>Terverifikasi sistem PMB &amp; EMIS STAICI</p>
                  {canPrintCurrentDoc && verifyPath && (
                    <a
                      href={verifyPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-semibold text-[#0d3830] underline hover:text-emerald-700 print:no-underline block"
                    >
                      Pindai / klik QR untuk cek keaslian
                    </a>
                  )}
                </div>
              </div>

              <TtdStempelPanitia
                isApproved={canPrintCurrentDoc}
                dateLine={`Ditetapkan di Situbondo, ${new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}`}
                roleLine="Ketua Panitia PMB STAICI,"
                signerLabel="( Panitia PMB STAI Cendekia Insani )"
              />
            </div>
          </div>
        ) : (
          /* ================= DESAIN KHUSUS: KARTU TANDA BUKTI PENDAFTARAN & PESERTA PMB ================= */
          <>
            {/* Title & Nomor Registrasi */}
            <div className="text-center py-1 border-b border-slate-200 pb-2">
              <h2 className="text-sm sm:text-lg font-black uppercase tracking-wider underline font-serif">
                KARTU TANDA BUKTI PENDAFTARAN &amp; PESERTA PMB
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-1.5 text-xs">
                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-300">
                  NOMOR REGISTRASI: {pendaftar?.nomor_pendaftaran || "PMB-2026-0001"}
                </span>
                <span className="font-semibold text-slate-600">
                  Jalur: <strong className="text-[#0d3830]">{pendaftar?.jalur_pendaftaran || "Reguler"}</strong>
                </span>
              </div>
            </div>

            {/* Baris Utama: Biodata + Pas Foto */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 print:grid-cols-4 gap-4 text-xs">
              <div className="sm:col-span-3 print:col-span-3 space-y-2.5 sm:space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Nama Lengkap</span>
                  <span className="sm:col-span-2 print:col-span-2 font-bold text-slate-900 uppercase break-words">
                    <span className="hidden sm:inline print:inline">: </span>{namaLengkap}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">NIK (KTP / KK)</span>
                  <span className="sm:col-span-2 print:col-span-2 font-bold text-slate-900">
                    <span className="hidden sm:inline print:inline">: </span>{nik}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Tempat, Tgl Lahir</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.tempat_lahir || "-"},{" "}
                    {pendaftar?.tanggal_lahir
                      ? new Date(pendaftar.tanggal_lahir).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Jenis Kelamin</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.jenis_kelamin || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Agama / Warganegara</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.agama || "Islam"} / {pendaftar?.status_warga_negara || "WNI"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Alamat Tempat Tinggal</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800 leading-snug break-words">
                    <span className="hidden sm:inline print:inline">: </span>{pendaftar?.alamat || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">No. Telepon / WA</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800">
                    <span className="hidden sm:inline print:inline">: </span>{noHp}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-0.5 sm:gap-2">
                  <span className="text-slate-500 font-medium">Alamat Email</span>
                  <span className="sm:col-span-2 print:col-span-2 text-slate-800 break-all">
                    <span className="hidden sm:inline print:inline">: </span>{email}
                  </span>
                </div>
              </div>

              {/* Pas Foto Box */}
              <div className="flex flex-col items-center justify-center">
                <div className="relative border-2 border-slate-300 rounded-xl overflow-hidden h-36 w-28 bg-white flex items-center justify-center shadow-2xs">
                  {fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={fotoUrl}
                      alt={namaLengkap || "Pas Foto"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                      <span className="text-[10px] font-bold uppercase leading-tight">
                        Pas Foto<br />3 x 4 Resmi
                      </span>
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-slate-400 font-mono mt-1 text-center">Pas Foto 3x4</span>
              </div>
            </div>

            {/* Data Akademik & Orang Tua */}
            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 text-xs">
              {/* Box Kiri: Pilihan Program Studi & Sekolah */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1 flex items-center justify-between">
                  <span>Pilihan Program Studi &amp; Sekolah</span>
                  <span className="text-[#0d3830] font-extrabold font-mono">STAICI</span>
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Program Studi:</span>
                    <strong className="text-[#0d3830] text-sm">{getProdiNama()}</strong>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Gelombang:</span>
                      <span className="font-semibold text-slate-800">{gelombang?.nama || "Gelombang 1"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Tahun Akademik:</span>
                      <span className="font-semibold text-slate-800">{gelombang?.tahun_akademik || "2026/2027"}</span>
                    </div>
                  </div>
                  <div className="pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 block text-[11px]">Asal Sekolah SLTA:</span>
                    <span className="font-semibold text-slate-800 break-words">
                      {pendaftar?.nama_sekolah || "-"} {pendaftar?.jurusan_sekolah ? `(${pendaftar.jurusan_sekolah})` : ""}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Tahun Lulus:</span>
                      <span className="font-semibold text-slate-800">{pendaftar?.tahun_lulus || "-"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Nilai Rata-rata:</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        {pendaftar?.nilai_rata_rata ? Number(pendaftar.nilai_rata_rata).toFixed(2) : "-"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Box Kanan: Data Orang Tua / Wali */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
                  Data Orang Tua / Wali Mahasiswa
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Nama Ayah &amp; Ibu:</span>
                    <span className="font-bold text-slate-900 break-words">
                      {orangTua?.nama_ayah || "-"} / {orangTua?.nama_ibu || "-"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Pekerjaan Ayah:</span>
                      <span className="text-slate-800">{orangTua?.pekerjaan_ayah || "-"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Pekerjaan Ibu:</span>
                      <span className="text-slate-800">{orangTua?.pekerjaan_ibu || "-"}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Pendidikan Ayah:</span>
                      <span className="text-slate-800">{orangTua?.pendidikan_ayah || "-"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Pendidikan Ibu:</span>
                      <span className="text-slate-800">{orangTua?.pendidikan_ibu || "-"}</span>
                    </div>
                  </div>
                  <div className="pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 block text-[11px]">Kontak Orang Tua / Wali:</span>
                    <span className="font-semibold text-slate-800 font-mono">
                      {orangTua?.no_hp_orang_tua_wali || noHp || "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Status Administrasi PMB */}
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex flex-col sm:flex-row print:flex-row items-start sm:items-center print:items-center justify-between gap-2.5 text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <div>
                  <span className="font-bold block">Status Administrasi PMB:</span>
                  <span className="text-[11px] text-emerald-800">
                    {isKip
                      ? "Pendaftar Beasiswa KIP-Kuliah (Bebas Biaya Pendaftaran)"
                      : hasLunas
                      ? "Biaya Pendaftaran Lunas & Berkas Lengkap Sah"
                      : "Berkas Terverifikasi Panitia PMB"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span className="px-2.5 py-1 bg-emerald-700 text-white font-mono font-bold text-[10px] rounded-lg tracking-wider uppercase">
                  VERIFIED EMIS
                </span>
              </div>
            </div>

            {/* Footer Signature & Verification Stamp */}
            <div className="pt-4 border-t-2 border-slate-900 flex flex-col sm:flex-row print:flex-row justify-between items-start sm:items-end print:items-end text-xs text-slate-800 gap-6 sm:gap-4">
              <div className="space-y-1 max-w-sm text-[11px] text-slate-600">
                <p className="font-bold text-slate-800">Ketentuan Penting Peserta:</p>
                <p>1. Kartu ini wajib dibawa atau ditunjukkan saat pelaksanaan seleksi/wawancara dan verifikasi panitia PMB.</p>
                <p>2. Nomor Registrasi &amp; QR Code digunakan untuk akses seleksi serta verifikasi keaslian kartu peserta.</p>
                <p>3. Data tersinkronisasi otomatis dengan EMIS Kopertais Wilayah IV Surabaya.</p>
              </div>

              <div className="w-full sm:w-auto print:w-auto flex flex-col sm:flex-row print:flex-row items-center sm:items-end print:items-end justify-between sm:justify-end gap-5">
                <div className="flex flex-col items-center">
                  {canPrintCurrentDoc && qrDataUrl && verifyPath ? (
                    <a
                      href={verifyPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Pindai atau klik QR Code untuk verifikasi keaslian kartu peserta"
                      className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-xl bg-white hover:border-[#0d3830] transition text-slate-700"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrDataUrl}
                        alt={`QR Verifikasi ${nomorPendaftaran}`}
                        className="w-16 h-16 object-contain"
                      />
                      <span className="text-[8px] font-mono font-bold mt-1 tracking-tight text-slate-800">
                        {nomorPendaftaran}
                      </span>
                    </a>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-400">
                      <QrCode className="w-12 h-12" />
                      <span className="text-[8px] font-mono font-bold mt-1 tracking-tight">
                        DRAFT
                      </span>
                    </div>
                  )}
                  {canPrintCurrentDoc && (
                    <span className="text-[8px] text-slate-500 mt-1 text-center">Pindai QR Verifikasi</span>
                  )}
                </div>

                <TtdStempelPanitia
                  isApproved={canPrintCurrentDoc}
                  dateLine={`Situbondo, ${new Date().toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}`}
                  signerLabel="( Panitia PMB STAICI )"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function CetakKartuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
          <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
            <RefreshCw className="w-5 h-5 animate-spin text-[#0d3830]" />
            <span>Mempersiapkan dokumen cetak PMB...</span>
          </div>
        </div>
      }
    >
      <CetakKartuContent />
    </Suspense>
  );
}
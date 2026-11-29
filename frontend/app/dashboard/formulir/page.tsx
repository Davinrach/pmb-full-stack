"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  User,
  GraduationCap,
  Users,
  BookOpen,
  UploadCloud,
  FileCheck,
  Lock,
  AlertCircle,
  Trash2,
  Eye,
  RefreshCw,
  Calendar,
  Sparkles,
} from "lucide-react";
import { api, authStorage, openProtectedBerkas } from "@/lib/api";
import { trackGAEvent } from "@/lib/analytics";

const PEKERJAAN_OPTIONS = [
  "Tidak Bekerja",
  "Pensiunan",
  "PNS",
  "TNI/Polisi",
  "Guru/Dosen",
  "Pegawai Swasta",
  "Pengusaha/Wiraswasta",
  "Pengacara/Hakim/Jaksa/Notaris",
  "Seniman/Pelukis/Artis",
  "Dokter/Bidan/Perawat",
  "Pilot/Pramugari",
  "Pedagang",
  "Petani/Peternak",
  "Nelayan",
  "Buruh",
  "Sopir/Masinis/Kondektur",
  "Politikus",
  "Pengurus Rumah Tangga",
  "Lainnya",
];

const PENGHASILAN_OPTIONS = [
  "di bawah Rp1.000.000",
  "Rp1.000.000–2.000.000",
  "Rp2.000.000–4.000.000",
  "Rp4.000.000–6.000.000",
  "di atas Rp6.000.000",
];

const PENDIDIKAN_OPTIONS = [
  "Tidak Sekolah",
  "SD / Sederajat",
  "SMP / MTs / Sederajat",
  "SMA / MA / SMK / Sederajat",
  "D1 / D2 / D3",
  "D4 / S1 (Sarjana)",
  "S2 (Magister)",
  "S3 (Doktor)",
  "Pesantren / Lainnya",
];

const STEPS = [
  { id: 1, title: "Identitas Diri", icon: User },
  { id: 2, title: "Asal Sekolah", icon: GraduationCap },
  { id: 3, title: "Data Orang Tua", icon: Users },
  { id: 4, title: "Pilihan Prodi & Jalur", icon: BookOpen },
  { id: 5, title: "Upload Berkas", icon: UploadCloud },
  { id: 6, title: "Review & Submit", icon: FileCheck },
];

const getGelombangStatus = (g: any) => {
  const now = new Date();
  const buka = g?.tanggal_buka ? new Date(g.tanggal_buka) : null;
  const tutup = g?.tanggal_tutup ? new Date(g.tanggal_tutup) : null;

  if (g?.is_aktif === false) {
    return { status: "tutup", label: "Ditutup Panitia", selectable: false };
  }
  if (buka && !isNaN(buka.getTime()) && now < buka) {
    return { status: "belum_buka", label: "Belum Dibuka", selectable: false };
  }
  if (tutup && !isNaN(tutup.getTime()) && now > tutup) {
    return { status: "tutup", label: "Pendaftaran Ditutup", selectable: false };
  }
  return { status: "buka", label: "Pendaftaran Dibuka", selectable: true };
};

const formatTanggalIndo = (dateStr?: string) => {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return dateStr;
  }
};

function FormulirPendaftaranContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [pendaftar, setPendaftar] = useState<any>(null);
  const [programStudis, setProgramStudis] = useState<any[]>([]);
  const [gelombangs, setGelombangs] = useState<any[]>([]);

  // Step 1: Identitas Diri
  const [identitas, setIdentitas] = useState({
    jenis_kelamin: "Laki-laki",
    alamat: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    status_warga_negara: "WNI",
    negara_wna: "",
    agama: "Islam",
    status_pernikahan: "Tidak Kawin",
  });

  // Step 2: Asal Sekolah
  const [asalSekolah, setAsalSekolah] = useState({
    nama_sekolah: "",
    status_sekolah: "Negeri",
    jurusan_sekolah: "IPA",
    nilai_rata_rata: "85.00",
    tahun_lulus: new Date().getFullYear(),
  });

  // Step 3: Data Orang Tua & Wali
  const [orangTua, setOrangTua] = useState({
    nama_ayah: "",
    nik_ayah: "",
    kk_ayah: "",
    tempat_lahir_ayah: "",
    tanggal_lahir_ayah: "",
    alamat_ayah: "",
    pendidikan_ayah: "SMA / MA / SMK / Sederajat",
    pekerjaan_ayah: "Wiraswasta",
    penghasilan_ayah: "Rp2.000.000–4.000.000",

    nama_ibu: "",
    nik_ibu: "",
    kk_ibu: "",
    tempat_lahir_ibu: "",
    tanggal_lahir_ibu: "",
    alamat_ibu: "",
    pendidikan_ibu: "SMA / MA / SMK / Sederajat",
    pekerjaan_ibu: "Pengurus Rumah Tangga",
    penghasilan_ibu: "di bawah Rp1.000.000",

    nama_wali: "",
    alamat_wali: "",
    no_hp_orang_tua_wali: "",
  });

  // Step 4: Jalur, Prodi & Gelombang
  const [jalurPendaftaran, setJalurPendaftaran] = useState("Reguler");
  const [prodiGelombang, setProdiGelombang] = useState({
    program_studi_id: 0,
    gelombang_id: 0,
  });

  // Step 5: Berkas
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [meRes, pmbRes] = await Promise.all([
        api.get("/auth/me"),
        api.get("/info-pmb"),
      ]);

      const availableGelombangs = pmbRes.data?.gelombang || [];
      const availableProdis = pmbRes.data?.program_studi || [];

      setProgramStudis(availableProdis);
      setGelombangs(availableGelombangs);

      // Cari gelombang yang aktif & terbuka sebagai default
      const defaultActiveWave = availableGelombangs.find((g: any) => getGelombangStatus(g).selectable) || availableGelombangs[0];

      if (meRes.data && meRes.data.pendaftar) {
        const p = meRes.data.pendaftar;
        const u = meRes.data.user || (typeof window !== "undefined" ? authStorage.getUser() : null);
        if (u) {
          p.user = { ...(u || {}), ...(p.user || {}) };
          if (u.nama_lengkap) p.user.nama_lengkap = u.nama_lengkap;
          if (u.nik && !u.nik.startsWith("v1:")) p.user.nik = u.nik;
        }
        setPendaftar(p);

        // Populate form states
        if (p.jenis_kelamin) {
          setIdentitas({
            jenis_kelamin: p.jenis_kelamin || "Laki-laki",
            alamat: p.alamat || "",
            tempat_lahir: p.tempat_lahir || "",
            tanggal_lahir: p.tanggal_lahir ? p.tanggal_lahir.split("T")[0] : "",
            status_warga_negara: p.status_warga_negara || "WNI",
            negara_wna: p.negara_wna || "",
            agama: p.agama || "Islam",
            status_pernikahan: p.status_pernikahan || "Tidak Kawin",
          });
        }

        if (p.nama_sekolah) {
          setAsalSekolah({
            nama_sekolah: p.nama_sekolah || "",
            status_sekolah: p.status_sekolah || "Negeri",
            jurusan_sekolah: p.jurusan_sekolah || "",
            nilai_rata_rata: String(p.nilai_rata_rata || "80.00"),
            tahun_lulus: p.tahun_lulus || new Date().getFullYear(),
          });
        }

        if (p.data_orang_tua) {
          const ot = p.data_orang_tua;
          setOrangTua({
            nama_ayah: ot.nama_ayah || "",
            nik_ayah: ot.nik_ayah || "",
            kk_ayah: ot.kk_ayah || "",
            tempat_lahir_ayah: ot.tempat_lahir_ayah || "",
            tanggal_lahir_ayah: ot.tanggal_lahir_ayah ? ot.tanggal_lahir_ayah.split("T")[0] : "",
            alamat_ayah: ot.alamat_ayah || "",
            pendidikan_ayah: ot.pendidikan_ayah || "SMA / MA / SMK / Sederajat",
            pekerjaan_ayah: ot.pekerjaan_ayah || "Wiraswasta",
            penghasilan_ayah: ot.penghasilan_ayah || "Rp2.000.000–4.000.000",

            nama_ibu: ot.nama_ibu || "",
            nik_ibu: ot.nik_ibu || "",
            kk_ibu: ot.kk_ibu || "",
            tempat_lahir_ibu: ot.tempat_lahir_ibu || "",
            tanggal_lahir_ibu: ot.tanggal_lahir_ibu ? ot.tanggal_lahir_ibu.split("T")[0] : "",
            alamat_ibu: ot.alamat_ibu || "",
            pendidikan_ibu: ot.pendidikan_ibu || "SMA / MA / SMK / Sederajat",
            pekerjaan_ibu: ot.pekerjaan_ibu || "Pengurus Rumah Tangga",
            penghasilan_ibu: ot.penghasilan_ibu || "di bawah Rp1.000.000",

            nama_wali: ot.nama_wali || "",
            alamat_wali: ot.alamat_wali || "",
            no_hp_orang_tua_wali: ot.no_hp_orang_tua_wali || meRes.data.user.no_hp || "",
          });
        }

        // Jalur Pendaftaran
        if (p.jalur_pendaftaran) {
          setJalurPendaftaran(p.jalur_pendaftaran);
        } else {
          const jalurParam = searchParams.get("jalur");
          if (jalurParam && jalurParam.toLowerCase().includes("kip")) {
            setJalurPendaftaran("KIP-Kuliah");
          } else {
            setJalurPendaftaran("Reguler");
          }
        }

        if (p.program_studi_id) {
          setProdiGelombang({
            program_studi_id: p.program_studi_id,
            gelombang_id: p.gelombang_id || defaultActiveWave?.id || 1,
          });
        } else {
          setProdiGelombang({
            program_studi_id: 0,
            gelombang_id: defaultActiveWave?.id || 1,
          });
        }

        // Jika ada permintaan revisi berkas dari panitia, otomatis arahkan awal ke Step 5 (Upload Berkas)
        const isRevisionStatus =
          p.status_pendaftaran === "belum_lengkap" ||
          p.status_pendaftaran === "ditolak_perlu_perbaikan";
        const isRevisi = Boolean(
          p.berkas?.some((b: any) => b.status_verifikasi === "invalid") ||
          (isRevisionStatus && p.catatan_revisi && p.catatan_revisi.trim() !== "")
        );
        const stepParam = searchParams.get("step");
        if (stepParam) {
          const s = parseInt(stepParam);
          if (!isNaN(s) && s >= 1 && s <= 6) setCurrentStep(s);
        } else if (isRevisi) {
          setCurrentStep(5);
        }
      } else {
        const jalurParam = searchParams.get("jalur");
        if (jalurParam && jalurParam.toLowerCase().includes("kip")) {
          setJalurPendaftaran("KIP-Kuliah");
        }
        setProdiGelombang({
          program_studi_id: 0,
          gelombang_id: defaultActiveWave?.id || 1,
        });
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memuat formulir");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token) {
      router.push("/login?redirect=/dashboard/formulir");
      return;
    }
    const currentUser = authStorage.getUser();
    if (currentUser && (currentUser.role === "admin_pmb" || currentUser.role === "super_admin")) {
      router.replace("/admincms");
      return;
    }
    loadData();
  }, []);

  const saveStep1 = async () => {
    setIsSaving(true);
    setErrorMessage("");
    try {
      const res = await api.put("/pendaftar/identitas", identitas);
      if (res.data) setPendaftar((prev: any) => ({ ...prev, ...identitas }));
      setSuccessMessage("Identitas diri berhasil disimpan");
      setCurrentStep(2);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan identitas");
    } finally {
      setIsSaving(false);
    }
  };

  const saveStep2 = async () => {
    setIsSaving(true);
    setErrorMessage("");
    try {
      const payload = {
        ...asalSekolah,
        nilai_rata_rata: parseFloat(asalSekolah.nilai_rata_rata) || 0,
        tahun_lulus: parseInt(String(asalSekolah.tahun_lulus)) || new Date().getFullYear(),
      };
      await api.put("/pendaftar/asal-sekolah", payload);
      setPendaftar((prev: any) => ({ ...prev, ...payload }));
      setSuccessMessage("Data asal sekolah berhasil disimpan");
      setCurrentStep(3);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan asal sekolah");
    } finally {
      setIsSaving(false);
    }
  };

  const saveStep3 = async () => {
    setIsSaving(true);
    setErrorMessage("");
    try {
      await api.put("/pendaftar/orang-tua", orangTua);
      setPendaftar((prev: any) => ({ ...prev, data_orang_tua: orangTua }));
      setSuccessMessage("Data orang tua & kontak berhasil disimpan");
      setCurrentStep(4);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan data orang tua");
    } finally {
      setIsSaving(false);
    }
  };

  const saveStep4 = async () => {
    setIsSaving(true);
    setErrorMessage("");
    try {
      const res = await api.put("/pendaftar/prodi-gelombang", {
        program_studi_id: Number(prodiGelombang.program_studi_id),
        gelombang_id: Number(prodiGelombang.gelombang_id),
        jalur_pendaftaran: jalurPendaftaran,
      });
      if (res.data) {
        setPendaftar((prev: any) => ({
          ...prev,
          ...res.data,
          user: prev?.user || res.data?.user || (typeof window !== "undefined" ? authStorage.getUser() : null),
          program_studi_id: Number(prodiGelombang.program_studi_id),
          gelombang_id: Number(prodiGelombang.gelombang_id),
          jalur_pendaftaran: jalurPendaftaran,
        }));
      }
      setSuccessMessage("Pilihan jalur, program studi, dan gelombang berhasil disimpan");
      setCurrentStep(5);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan pilihan prodi & gelombang");
    } finally {
      setIsSaving(false);
    }
  };

  const isStep1Valid = () => {
    return Boolean(
      identitas.jenis_kelamin &&
      identitas.alamat?.trim() &&
      identitas.tempat_lahir?.trim() &&
      identitas.tanggal_lahir &&
      identitas.agama
    );
  };

  const isStep2Valid = () => {
    return Boolean(
      asalSekolah.nama_sekolah?.trim() &&
      asalSekolah.jurusan_sekolah?.trim() &&
      asalSekolah.nilai_rata_rata &&
      asalSekolah.tahun_lulus
    );
  };

  const isStep3Valid = () => {
    return Boolean(
      orangTua.nama_ayah?.trim() &&
      orangTua.nama_ibu?.trim() &&
      orangTua.no_hp_orang_tua_wali?.trim()
    );
  };

  const isStep4Valid = () => {
    return Boolean(
      (pendaftar?.program_studi_id || prodiGelombang.program_studi_id > 0) &&
      prodiGelombang.gelombang_id &&
      jalurPendaftaran
    );
  };

  const isStep5Valid = () => {
    const berkasArr = pendaftar?.berkas || [];
    const map: Record<string, boolean> = {};
    berkasArr.forEach((b: any) => {
      // Berkas berstatus invalid tidak dianggap valid untuk submit
      if (b.jenis_dokumen && b.status_verifikasi !== "invalid") {
        map[b.jenis_dokumen.toLowerCase()] = true;
      }
    });
    const mandatoryBase = map["kk"] && map["ktp"] && map["ijazah"] && map["foto"];
    if (jalurPendaftaran === "KIP-Kuliah") {
      return Boolean(mandatoryBase && map["kip"]);
    }
    return Boolean(mandatoryBase);
  };

  // Deteksi apakah pendaftar memiliki berkas yang berstatus invalid dari panitia
  const hasRevisiBerkas = Boolean(
    pendaftar?.berkas?.some((b: any) => b.status_verifikasi === "invalid")
  );

  const isBerkasNeedRevision = (jenis: string) => {
    const b = getUploadedBerkas(jenis);
    if (b) {
      return b.status_verifikasi === "invalid";
    }
    return false;
  };

  const isStepValid = (stepId: number) => {
    switch (stepId) {
      case 1: return isStep1Valid();
      case 2: return isStep2Valid();
      case 3: return isStep3Valid();
      case 4: return isStep4Valid();
      case 5: return isStep5Valid();
      case 6: return isStep1Valid() && isStep2Valid() && isStep3Valid() && isStep4Valid() && isStep5Valid();
      default: return false;
    }
  };

  const isLocked = Boolean(
    !hasRevisiBerkas &&
    (pendaftar?.is_locked ||
      (pendaftar?.status_pendaftaran &&
        pendaftar.status_pendaftaran !== "draft" &&
        pendaftar.status_pendaftaran !== "akun_terdaftar" &&
        pendaftar.status_pendaftaran !== "belum_lengkap" &&
        pendaftar.status_pendaftaran !== "ditolak_perlu_perbaikan")) &&
      pendaftar?.status_pendaftaran !== "ditolak_perlu_perbaikan"
  );

  const canNavigateToStep = (targetStep: number) => {
    if (isLocked) return true;
    if (hasRevisiBerkas) return true;
    if (targetStep <= currentStep) return true;
    for (let i = 1; i < targetStep; i++) {
      if (!isStepValid(i)) return false;
    }
    return true;
  };

  const handleFileUpload = async (
    jenisDokumen: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran file melebihi batas maksimal 2 MB!");
      return;
    }

    setUploadingDoc(jenisDokumen);
    setErrorMessage("");

    const formData = new FormData();
    formData.append("jenis_dokumen", jenisDokumen);
    formData.append("file", file);

    try {
      await api.upload("/pendaftar/berkas", formData);
      await loadData();
      setSuccessMessage(`Berkas ${jenisDokumen.toUpperCase()} berhasil diunggah!`);
    } catch (err: any) {
      setErrorMessage(err.message || `Gagal mengunggah berkas ${jenisDokumen}`);
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleDeleteBerkas = async (berkasId: number) => {
    if (!confirm("Hapus berkas ini?")) return;
    try {
      await api.delete(`/pendaftar/berkas/${berkasId}`);
      await loadData();
      setSuccessMessage("Berkas berhasil dihapus");
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghapus berkas");
    }
  };

  const handleSubmitFinal = async () => {
    if (!confirm("Apakah Anda yakin seluruh data yang dimasukkan sudah benar? Data akan dikunci setelah Anda men-submit.")) {
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    try {
      const res = await api.post("/pendaftar/submit");
      trackGAEvent("submit_pendaftaran", {
        jalur: pendaftar?.jalur_pendaftaran || "Reguler",
      });
      alert(`Pendaftaran Berhasil Disubmit!\nNomor Registrasi Anda: ${res.data.nomor_pendaftaran}`);
      
      const hasPayment = Array.isArray(pendaftar?.pembayaran) && pendaftar.pembayaran.some(
        (pay: any) => pay.status === "diterima" || pay.status === "menunggu_verifikasi"
      );
      const isKip = Boolean(pendaftar?.jalur_pendaftaran?.toLowerCase()?.includes("kip"));

      if (res.data.status_pendaftaran === "menunggu_verifikasi" || hasPayment || isKip) {
        router.push("/dashboard");
      } else {
        router.push("/dashboard/pembayaran");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal melakukan submit final pendaftaran");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-[#0d3830]" />
          <span>Memuat data formulir...</span>
        </div>
      </div>
    );
  }

  const getUploadedBerkas = (jenis: string) => {
    return pendaftar?.berkas?.find(
      (b: any) => b.jenis_dokumen.toLowerCase() === jenis.toLowerCase()
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 pb-12">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2.5 sm:h-18 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline">Kembali ke Dashboard</span>
              <span className="sm:hidden">Dashboard</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xs text-slate-500 font-bold hidden sm:inline">
              Formulir PMB Terpadu:
            </span>
            <span className="text-[11px] sm:text-xs font-extrabold text-[#0d3830] font-mono bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {pendaftar?.nomor_pendaftaran || "Draft Baru"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 w-full flex-1 space-y-5 sm:space-y-6">
        {/* Prominent Revision Alert from Committee if Revision Requested */}
        {/* Banner Notifikasi Revisi Berkas (Clean & Minimalis) */}
        {hasRevisiBerkas && (
          <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold text-amber-950">Catatan Panitia PMB:</span>{" "}
                <span className="text-amber-800">{pendaftar?.catatan_revisi || "Silakan perbaiki berkas yang ditandai Perlu Revisi."}</span>
              </div>
            </div>
            {currentStep !== 5 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(5)}
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs flex-shrink-0 cursor-pointer self-start sm:self-auto transition"
              >
                Ke Upload Berkas (Step 5)
              </button>
            ) : (
              <span className="text-[11px] font-bold text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-md border border-amber-300 flex-shrink-0">
                Tahap 5: Upload Berkas
              </span>
            )}
          </div>
        )}

        {/* Prominent Lock Alert if Submitted */}
        {isLocked && !hasRevisiBerkas && (
          <div className="bg-gradient-to-r from-amber-50 via-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl p-5 shadow-xs text-amber-950 space-y-3.5 animate-fadeIn">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-amber-200 text-amber-900 rounded-xl flex-shrink-0 mt-0.5 shadow-2xs">
                <Lock className="w-5 h-5" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-sm sm:text-base text-amber-950">
                    Formulir Pendaftaran Telah Dikunci (Sudah Terisi &amp; Terkirim)
                  </h3>
                  {pendaftar?.nomor_pendaftaran && (
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-200/90 text-amber-900 border border-amber-300">
                      {pendaftar.nomor_pendaftaran}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
                  Anda telah menyelesaikan pengisian data pendaftaran. Seluruh isian formulir dan tombol aksi telah <strong>dinonaktifkan (dikunci)</strong> dan <strong>tidak dapat diedit kembali</strong>, kecuali jika panitia PMB meminta perbaikan berkas atau data pendaftaran (status revisi).
                </p>
              </div>
            </div>

            {/* Quick Action Navigation */}
            <div className="pt-2 border-t border-amber-200/70 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Gunakan tab tahapan di atas untuk meninjau kembali ringkasan data yang telah Anda kirimkan.</span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="px-3.5 py-2 bg-white hover:bg-amber-100/60 text-slate-800 border border-amber-300/80 rounded-xl transition flex items-center gap-1.5 shadow-2xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  href="/dashboard/pembayaran"
                  className="px-3.5 py-2 bg-[#0d3830] hover:bg-[#165349] text-white rounded-xl transition flex items-center gap-1.5 shadow-xs"
                >
                  <span>Menu Pembayaran</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/dashboard/cetak"
                  className="px-3.5 py-2 bg-white hover:bg-amber-100/60 text-slate-800 border border-amber-300/80 rounded-xl transition flex items-center gap-1.5 shadow-2xs"
                >
                  <span>Cetak Kartu</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Step Indicator Navigation */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs overflow-x-auto">
          <div className="flex items-center justify-between min-w-[640px] gap-2">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isActive = currentStep === s.id;
              const isDone = isStepValid(s.id);
              const isClickable = canNavigateToStep(s.id);
              const isRevisi = s.id === 5 && hasRevisiBerkas;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (isClickable) {
                      setErrorMessage("");
                      setCurrentStep(s.id);
                    } else {
                      setErrorMessage(`Harap lengkapi dan simpan tahapan sebelum melanjutkan ke ${s.title}.`);
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition flex-1 ${
                    isRevisi
                      ? isActive
                        ? "bg-amber-500 text-white shadow-xs ring-2 ring-amber-400"
                        : "bg-amber-100 text-amber-950 border-2 border-amber-400 hover:bg-amber-200/80 cursor-pointer shadow-2xs"
                      : isActive
                      ? "bg-[#0d3830] text-white shadow-xs"
                      : isDone
                      ? "bg-emerald-50 text-[#0d3830] hover:bg-emerald-100/70 cursor-pointer"
                      : isClickable
                      ? "text-slate-700 hover:bg-slate-100 cursor-pointer"
                      : "text-slate-400 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                      isRevisi
                        ? isActive
                          ? "bg-white text-amber-600"
                          : "bg-amber-300 text-amber-950"
                        : isActive
                        ? "bg-white text-[#0d3830]"
                        : isDone
                        ? "bg-emerald-200 text-[#0d3830]"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isRevisi ? (
                      <AlertCircle className="w-3.5 h-3.5" />
                    ) : isDone ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                      s.id
                    )}
                  </div>
                  <span className="truncate">{s.title}</span>
                  {isRevisi && (
                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${isActive ? "bg-amber-600 text-white border border-amber-400" : "bg-amber-200 text-amber-900 border border-amber-400"}`}>
                      Revisi
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Messages */}
        {errorMessage && (
          <div className="p-4 bg-rose-50/70 border border-rose-200/70 rounded-2xl text-xs sm:text-sm text-rose-800 flex items-center gap-2.5 animate-fadeIn">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600/80" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs sm:text-sm text-emerald-800 flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* STEP 1: IDENTITAS MAHASISWA */}
        {currentStep === 1 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                  Bagian 1: Identitas Calon Mahasiswa
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Data pribadi mengacu pada Formulir Lembar Penerimaan Mahasiswa Baru &amp; format EMIS.
                </p>
              </div>
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Terkunci (Hanya Baca)</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Jenis Kelamin *</label>
                <select
                  disabled={isLocked}
                  value={identitas.jenis_kelamin}
                  onChange={(e) => setIdentitas({ ...identitas, jenis_kelamin: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Agama *</label>
                <select
                  disabled={isLocked}
                  value={identitas.agama}
                  onChange={(e) => setIdentitas({ ...identitas, agama: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                >
                  <option value="Islam">Islam</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Tempat Lahir *</label>
                <input
                  type="text"
                  disabled={isLocked}
                  required
                  placeholder="Contoh: Situbondo"
                  value={identitas.tempat_lahir}
                  onChange={(e) => setIdentitas({ ...identitas, tempat_lahir: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Tanggal Lahir *</label>
                <input
                  type="date"
                  disabled={isLocked}
                  required
                  value={identitas.tanggal_lahir}
                  onChange={(e) => setIdentitas({ ...identitas, tanggal_lahir: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Kewarganegaraan *</label>
                <select
                  disabled={isLocked}
                  value={identitas.status_warga_negara}
                  onChange={(e) => setIdentitas({ ...identitas, status_warga_negara: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                >
                  <option value="WNI">WNI (Warga Negara Indonesia)</option>
                  <option value="WNA">WNA (Warga Negara Asing)</option>
                </select>
              </div>

              {identitas.status_warga_negara === "WNA" && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-900">Nama Negara Asal</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    placeholder="Nama Negara"
                    value={identitas.negara_wna}
                    onChange={(e) => setIdentitas({ ...identitas, negara_wna: e.target.value })}
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Status Pernikahan *</label>
                <select
                  disabled={isLocked}
                  value={identitas.status_pernikahan}
                  onChange={(e) => setIdentitas({ ...identitas, status_pernikahan: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                >
                  <option value="Tidak Kawin">Belum Menikah (Tidak Kawin)</option>
                  <option value="Kawin">Menikah (Kawin)</option>
                  <option value="Janda">Janda</option>
                  <option value="Duda">Duda</option>
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-bold text-slate-900">Alamat Tempat Tinggal Lengkap *</label>
                <textarea
                  disabled={isLocked}
                  required
                  rows={3}
                  placeholder="Jalan, RT/RW, Dusun, Desa/Kelurahan, Kecamatan, Kabupaten/Kota"
                  value={identitas.alamat}
                  onChange={(e) => setIdentitas({ ...identitas, alamat: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>
            </div>

            {isLocked ? (
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <Link
                  href="/dashboard"
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Dashboard</span>
                </Link>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Formulir Terkunci (Hanya Baca)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lihat Asal Sekolah</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={saveStep1}
                  disabled={isSaving}
                  className="px-6 py-3 bg-[#0d3830] hover:bg-[#165349] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
                >
                  <span>Simpan &amp; Lanjut</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: ASAL SEKOLAH SLTA */}
        {currentStep === 2 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                  Bagian 2: Data Asal Sekolah (SLTA)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Informasi sekolah menengah (SMA / MA / SMK / Pondok Pesantren).
                </p>
              </div>
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Terkunci (Hanya Baca)</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm">
              <div className="space-y-1.5 md:col-span-2">
                <label className="font-bold text-slate-900">Nama Sekolah Asal *</label>
                <input
                  type="text"
                  disabled={isLocked}
                  required
                  placeholder="Contoh: MAN 1 Situbondo / SMA Negeri 1 Panarukan"
                  value={asalSekolah.nama_sekolah}
                  onChange={(e) => setAsalSekolah({ ...asalSekolah, nama_sekolah: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Status Sekolah *</label>
                <select
                  disabled={isLocked}
                  value={asalSekolah.status_sekolah}
                  onChange={(e) => setAsalSekolah({ ...asalSekolah, status_sekolah: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                >
                  <option value="Negeri">Negeri</option>
                  <option value="Swasta">Swasta</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Program / Jurusan *</label>
                <input
                  type="text"
                  disabled={isLocked}
                  required
                  placeholder="Contoh: IPA / IPS / Keagamaan / TKJ"
                  value={asalSekolah.jurusan_sekolah}
                  onChange={(e) => setAsalSekolah({ ...asalSekolah, jurusan_sekolah: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Nilai Rata-rata / IP UAS *</label>
                <input
                  type="number"
                  step="0.01"
                  disabled={isLocked}
                  required
                  placeholder="Contoh: 85.50"
                  value={asalSekolah.nilai_rata_rata}
                  onChange={(e) => setAsalSekolah({ ...asalSekolah, nilai_rata_rata: e.target.value })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-900">Tahun Lulus *</label>
                <input
                  type="number"
                  disabled={isLocked}
                  required
                  placeholder="2026"
                  value={asalSekolah.tahun_lulus}
                  onChange={(e) => setAsalSekolah({ ...asalSekolah, tahun_lulus: Number(e.target.value) })}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#0d3830]"
                />
              </div>
            </div>

            {isLocked ? (
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Lihat Identitas Diri</span>
                </button>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Formulir Terkunci (Hanya Baca)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lihat Data Orang Tua</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={saveStep2}
                  disabled={isSaving}
                  className="px-6 py-3 bg-[#0d3830] hover:bg-[#165349] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
                >
                  <span>Simpan &amp; Lanjut</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: DATA ORANG TUA (AYAH & IBU) & WALI */}
        {currentStep === 3 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                  Bagian 3: Data Orang Tua &amp; Wali
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Data Ayah dan Ibu diisi terpisah untuk keperluan sinkronisasi EMIS &amp; Kopertais IV Surabaya.
                </p>
              </div>
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Terkunci (Hanya Baca)</span>
                </span>
              )}
            </div>

            {/* Data Ayah */}
            <div className="space-y-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/60">
              <h3 className="text-sm font-bold text-[#0d3830] uppercase tracking-wider flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>Data Ayah Kandung</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Nama Ayah *</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    required
                    placeholder="Nama lengkap Ayah"
                    value={orangTua.nama_ayah}
                    onChange={(e) => setOrangTua({ ...orangTua, nama_ayah: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">NIK &amp; No. KK Ayah *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={isLocked}
                      required
                      placeholder="NIK Ayah (16 digit)"
                      value={orangTua.nik_ayah}
                      onChange={(e) => setOrangTua({ ...orangTua, nik_ayah: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      disabled={isLocked}
                      required
                      placeholder="No. Kartu Keluarga"
                      value={orangTua.kk_ayah}
                      onChange={(e) => setOrangTua({ ...orangTua, kk_ayah: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Tempat &amp; Tgl Lahir Ayah</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={isLocked}
                      placeholder="Tempat Lahir"
                      value={orangTua.tempat_lahir_ayah}
                      onChange={(e) => setOrangTua({ ...orangTua, tempat_lahir_ayah: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                    <input
                      type="date"
                      disabled={isLocked}
                      value={orangTua.tanggal_lahir_ayah}
                      onChange={(e) => setOrangTua({ ...orangTua, tanggal_lahir_ayah: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Pendidikan Terakhir Ayah *</label>
                  <select
                    disabled={isLocked}
                    value={orangTua.pendidikan_ayah}
                    onChange={(e) => setOrangTua({ ...orangTua, pendidikan_ayah: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    {PENDIDIKAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Pekerjaan Ayah *</label>
                  <select
                    disabled={isLocked}
                    value={orangTua.pekerjaan_ayah}
                    onChange={(e) => setOrangTua({ ...orangTua, pekerjaan_ayah: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    {PEKERJAAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Penghasilan Bulanan Ayah *</label>
                  <select
                    disabled={isLocked}
                    value={orangTua.penghasilan_ayah}
                    onChange={(e) => setOrangTua({ ...orangTua, penghasilan_ayah: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    {PENGHASILAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="font-bold text-slate-900">Alamat Tempat Tinggal Ayah *</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    placeholder="Alamat Ayah"
                    value={orangTua.alamat_ayah}
                    onChange={(e) => setOrangTua({ ...orangTua, alamat_ayah: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Data Ibu */}
            <div className="space-y-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/60">
              <h3 className="text-sm font-bold text-[#0d3830] uppercase tracking-wider flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>Data Ibu Kandung</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Nama Ibu *</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    required
                    placeholder="Nama lengkap Ibu"
                    value={orangTua.nama_ibu}
                    onChange={(e) => setOrangTua({ ...orangTua, nama_ibu: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">NIK &amp; No. KK Ibu *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={isLocked}
                      required
                      placeholder="NIK Ibu (16 digit)"
                      value={orangTua.nik_ibu}
                      onChange={(e) => setOrangTua({ ...orangTua, nik_ibu: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      disabled={isLocked}
                      required
                      placeholder="No. Kartu Keluarga"
                      value={orangTua.kk_ibu}
                      onChange={(e) => setOrangTua({ ...orangTua, kk_ibu: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Tempat &amp; Tgl Lahir Ibu</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={isLocked}
                      placeholder="Tempat Lahir"
                      value={orangTua.tempat_lahir_ibu}
                      onChange={(e) => setOrangTua({ ...orangTua, tempat_lahir_ibu: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                    <input
                      type="date"
                      disabled={isLocked}
                      value={orangTua.tanggal_lahir_ibu}
                      onChange={(e) => setOrangTua({ ...orangTua, tanggal_lahir_ibu: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Pendidikan Terakhir Ibu *</label>
                  <select
                    disabled={isLocked}
                    value={orangTua.pendidikan_ibu}
                    onChange={(e) => setOrangTua({ ...orangTua, pendidikan_ibu: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    {PENDIDIKAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Pekerjaan Ibu *</label>
                  <select
                    disabled={isLocked}
                    value={orangTua.pekerjaan_ibu}
                    onChange={(e) => setOrangTua({ ...orangTua, pekerjaan_ibu: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    {PEKERJAAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Penghasilan Bulanan Ibu *</label>
                  <select
                    disabled={isLocked}
                    value={orangTua.penghasilan_ibu}
                    onChange={(e) => setOrangTua({ ...orangTua, penghasilan_ibu: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    {PENGHASILAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="font-bold text-slate-900">Alamat Tempat Tinggal Ibu *</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    placeholder="Alamat Ibu"
                    value={orangTua.alamat_ibu}
                    onChange={(e) => setOrangTua({ ...orangTua, alamat_ibu: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Data Wali & Kontak */}
            <div className="space-y-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/60">
              <h3 className="text-sm font-bold text-[#0d3830] uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Data Wali (Opsional) &amp; Kontak Kopertais</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="space-y-1">
                  <label className="font-bold text-slate-900">Nama Wali (Jika Ada)</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    placeholder="Nama Wali Calon Mahasiswa"
                    value={orangTua.nama_wali}
                    onChange={(e) => setOrangTua({ ...orangTua, nama_wali: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-900">No. HP Orang Tua / Wali *</label>
                  <input
                    type="tel"
                    disabled={isLocked}
                    required
                    placeholder="08xxxxxxxxxx"
                    value={orangTua.no_hp_orang_tua_wali}
                    onChange={(e) => setOrangTua({ ...orangTua, no_hp_orang_tua_wali: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="font-bold text-slate-900">Alamat Wali</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    placeholder="Alamat Wali"
                    value={orangTua.alamat_wali}
                    onChange={(e) => setOrangTua({ ...orangTua, alamat_wali: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {isLocked ? (
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Lihat Asal Sekolah</span>
                </button>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Formulir Terkunci (Hanya Baca)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lihat Pilihan Prodi &amp; Gelombang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={saveStep3}
                  disabled={isSaving}
                  className="px-6 py-3 bg-[#0d3830] hover:bg-[#165349] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
                >
                  <span>Simpan &amp; Lanjut</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: PILIHAN JALUR, PROGRAM STUDI & GELOMBANG */}
        {currentStep === 4 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                  Bagian 4: Pilihan Jalur, Program Studi &amp; Gelombang PMB
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Tentukan jalur pendaftaran, program studi yang diminati, dan gelombang PMB aktif.
                </p>
              </div>
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Terkunci (Hanya Baca)</span>
                </span>
              )}
            </div>

            {/* 1. Pilihan Jalur Pendaftaran */}
            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-900 text-xs sm:text-sm block">
                  Pilih Jalur Pendaftaran *
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan jalur masuk yang sesuai dengan kualifikasi dan berkas pendukung Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Card Reguler */}
                <div
                  onClick={() => !isLocked && setJalurPendaftaran("Reguler")}
                  className={`p-5 rounded-2xl border-2 transition flex flex-col justify-between ${
                    jalurPendaftaran === "Reguler"
                      ? "border-[#0d3830] bg-white shadow-xs ring-2 ring-[#0d3830]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  } ${isLocked ? "pointer-events-none opacity-90 cursor-default" : "cursor-pointer"}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200">
                        Jalur Reguler (Mandiri)
                      </span>
                      {jalurPendaftaran === "Reguler" && (
                        <CheckCircle2 className="w-5 h-5 text-[#0d3830]" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                        Seleksi Prestasi &amp; Nilai Rapor
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed mt-1">
                        Terbuka untuk seluruh lulusan SMA, SMK, MA, atau Pondok Pesantren sederajat. Seleksi berdasarkan kelayakan dokumen nilai rapor dan ijazah SLTA.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Biaya Formulir:</span>
                    <strong className="text-slate-900 font-bold">Tarif Normal Gelombang</strong>
                  </div>
                </div>

                {/* Card KIP-Kuliah */}
                <div
                  onClick={() => !isLocked && setJalurPendaftaran("KIP-Kuliah")}
                  className={`p-5 rounded-2xl border-2 transition flex flex-col justify-between ${
                    jalurPendaftaran === "KIP-Kuliah"
                      ? "border-[#0d3830] bg-white shadow-xs ring-2 ring-[#0d3830]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  } ${isLocked ? "pointer-events-none opacity-90 cursor-default" : "cursor-pointer"}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                        Beasiswa KIP-Kuliah (Pemerintah)
                      </span>
                      {jalurPendaftaran === "KIP-Kuliah" && (
                        <CheckCircle2 className="w-5 h-5 text-[#0d3830]" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                        Beasiswa Bebas Biaya Kuliah Penuh
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed mt-1">
                        Khusus bagi calon mahasiswa pemegang Kartu Indonesia Pintar (KIP), KKS, PKH, atau terdata dalam DTKS Kemensos RI. Wajib melampirkan berkas KIP di Bagian 5.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Biaya Formulir:</span>
                    <span className="font-extrabold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Rp 0 (Bebas Biaya)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Pilihan Program Studi */}
            <div className="space-y-3 pt-2">
              <label className="font-bold text-slate-900 text-xs sm:text-sm block">
                Pilih Program Studi *
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {programStudis.map((prodi) => {
                  const isSelected = Number(prodiGelombang.program_studi_id) === prodi.id;
                  return (
                    <div
                      key={prodi.id}
                      onClick={() => !isLocked && setProdiGelombang({ ...prodiGelombang, program_studi_id: prodi.id })}
                      className={`p-5 rounded-2xl border-2 transition flex flex-col justify-between ${
                        isSelected
                          ? "border-[#0d3830] bg-white shadow-xs ring-2 ring-[#0d3830]"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      } ${isLocked ? "pointer-events-none opacity-90 cursor-default" : "cursor-pointer"}`}
                    >
                      <div className="space-y-2">
                        <span className="text-[11px] font-extrabold px-2.5 py-1 rounded bg-[#0d3830] text-white inline-block">
                          {prodi.kode}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm">{prodi.nama}</h4>
                      </div>
                      <div className="pt-4 flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Jenjang {prodi.jenjang}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#0d3830]" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Pilihan Gelombang Pendaftaran Dinamis */}
            <div className="space-y-3 pt-2">
              <div>
                <label className="font-bold text-slate-900 text-xs sm:text-sm block">
                  Pilih Gelombang PMB *
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Gelombang pendaftaran yang terdaftar di sistem. Anda hanya dapat memilih gelombang yang berstatus <strong>Pendaftaran Dibuka</strong>.
                </p>
              </div>

              {gelombangs.length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                  Belum ada gelombang pendaftaran yang tersedia saat ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {gelombangs.map((g) => {
                    const waveStatus = getGelombangStatus(g);
                    const isSelected = Number(prodiGelombang.gelombang_id) === g.id;
                    const canSelect = waveStatus.selectable && !isLocked;

                    return (
                      <div
                        key={g.id}
                        onClick={() => {
                          if (canSelect) {
                            setProdiGelombang({ ...prodiGelombang, gelombang_id: g.id });
                          }
                        }}
                        className={`p-5 rounded-2xl border-2 transition flex flex-col justify-between ${
                          isSelected
                            ? "border-[#0d3830] bg-white shadow-xs ring-2 ring-[#0d3830]"
                            : canSelect
                            ? "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                            : "border-slate-200 bg-slate-50/70 opacity-70 cursor-not-allowed"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                              TA {g.tahun_akademik || "2026/2027"}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                waveStatus.status === "buka"
                                  ? "bg-emerald-100 text-[#0d3830] border border-emerald-300"
                                  : waveStatus.status === "belum_buka"
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : "bg-slate-200 text-slate-600 border border-slate-300"
                              }`}
                            >
                              {waveStatus.label}
                            </span>
                          </div>

                          <h4 className="font-bold text-slate-900 text-sm">{g.nama}</h4>

                          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>
                              {formatTanggalIndo(g.tanggal_buka)} – {formatTanggalIndo(g.tanggal_tutup)}
                            </span>
                          </div>
                        </div>

                        <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Biaya Formulir</span>
                            {jalurPendaftaran === "KIP-Kuliah" ? (
                              <span className="text-xs font-bold text-emerald-800">
                                Rp 0 (Bebas Biaya)
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-slate-900 font-mono">
                                Rp {Number(g.biaya_pendaftaran || 0).toLocaleString("id-ID")}
                              </span>
                            )}
                          </div>

                          {isSelected ? (
                            <div className="w-6 h-6 rounded-full bg-[#0d3830] text-white flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : canSelect ? (
                            <span className="text-[11px] font-bold text-[#0d3830]">Pilih</span>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Nonaktif</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {isLocked ? (
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Lihat Data Orang Tua</span>
                </button>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Formulir Terkunci (Hanya Baca)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lihat Upload Berkas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={saveStep4}
                  disabled={isSaving}
                  className="px-6 py-3 bg-[#0d3830] hover:bg-[#165349] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
                >
                  <span>Simpan &amp; Lanjut</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 5: UPLOAD BERKAS */}
        {currentStep === 5 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                  Bagian 5: Upload Berkas Persyaratan
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Format file didukung: JPG, PNG, PDF (Maksimal 2 MB per file).
                </p>
              </div>
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Terkunci (Hanya Baca)</span>
                </span>
              )}
            </div>

            {/* Alert Perbaikan Berkas jika ada revisi */}
            {/* Alert Jalur KIP jika dipilih */}
            {jalurPendaftaran === "KIP-Kuliah" && (
              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-start gap-3 text-slate-700 text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-slate-500 mt-0.5" />
                <p>
                  <strong>Perhatian Pendaftar KIP-Kuliah:</strong> Dokumen <strong>Kartu KIP / KKS / PKH / Bukti DTKS</strong> bersifat <strong>wajib diunggah</strong> untuk proses verifikasi beasiswa kuliah bebas biaya oleh panitia PMB.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { key: "kk", label: "Kartu Keluarga (KK)", wajib: true },
                { key: "ktp", label: "KTP Calon Mahasiswa", wajib: true },
                { key: "ijazah", label: "Ijazah / SKL SLTA", wajib: true },
                { key: "foto", label: "Pas Foto 3x4 Berwarna", wajib: true },
                { key: "kip", label: "Kartu KIP / KKS / PKH / DTKS", wajib: jalurPendaftaran === "KIP-Kuliah" },
                { key: "lainnya", label: "Dokumen Pendukung Lainnya", wajib: false },
              ].map((doc) => {
                const uploaded = getUploadedBerkas(doc.key);
                const isUploading = uploadingDoc === doc.key;
                const isNeedRevise = isBerkasNeedRevision(doc.key);
                const isValid = uploaded?.status_verifikasi === "valid";
                const isPending = uploaded && !isNeedRevise && !isValid;

                return (
                  <div
                    key={doc.key}
                    className={`p-4 rounded-2xl flex flex-col justify-between gap-3 transition-all ${
                      isNeedRevise
                        ? "bg-amber-50/50 border border-amber-300"
                        : isValid
                        ? "bg-emerald-50/30 border border-emerald-300/80"
                        : "bg-slate-50/80 border border-slate-200/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block">
                          {doc.label} {doc.wajib && <span className="text-red-500">*</span>}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {doc.wajib ? "Berkas Wajib" : "Berkas Opsional"}
                        </span>
                      </div>
                      {isNeedRevise ? (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-amber-700" />
                          <span>Perlu Revisi</span>
                        </span>
                      ) : isValid ? (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          <span>Terverifikasi Sah</span>
                        </span>
                      ) : uploaded ? (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>Terunggah</span>
                        </span>
                      ) : null}
                    </div>

                    {/* Catatan Admin jika berkas ditolak */}
                    {isNeedRevise && (uploaded?.catatan_admin || pendaftar?.catatan_revisi) && (
                      <div className="p-2.5 bg-amber-100/70 border border-amber-300/70 rounded-xl text-xs text-amber-950 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-700 flex-shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-900 block">
                            Catatan Panitia:
                          </span>
                          <span className="leading-relaxed font-medium">
                            {uploaded?.catatan_admin || pendaftar.catatan_revisi}
                          </span>
                        </div>
                      </div>
                    )}

                    {uploaded ? (
                      <div className="space-y-2">
                        <div className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${isNeedRevise ? "bg-white border-amber-200" : "bg-white border-slate-200"}`}>
                          <div className="min-w-0 flex-1">
                            <span className="font-medium text-slate-800 block truncate">
                              {uploaded.file_name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {(uploaded.file_size / 1024).toFixed(1)} KB
                              {isNeedRevise && <strong className="text-amber-700 ml-1.5 font-bold">• Perlu Diganti</strong>}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openProtectedBerkas(uploaded.id)}
                              className="p-1.5 text-slate-600 hover:text-[#0d3830] hover:bg-slate-100 rounded-lg cursor-pointer"
                              title="Lihat Berkas"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {(!isLocked || isNeedRevise) && (
                              <button
                                type="button"
                                onClick={() => handleDeleteBerkas(uploaded.id)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="Hapus Berkas"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Tombol Re-upload langsung jika berkas perlu revisi */}
                        {isNeedRevise && !isLocked && (
                          <label className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-xs transition cursor-pointer">
                            <UploadCloud className="w-4 h-4" />
                            <span>{isUploading ? "Mengunggah..." : "Pilih File Pengganti (Maks 2 MB)"}</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              disabled={isUploading}
                              onChange={(e) => handleFileUpload(doc.key, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    ) : (
                      <div className="pt-1">
                        {isLocked ? (
                          <div className="w-full py-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                            <span>Tidak ada berkas yang diunggah</span>
                          </div>
                        ) : (
                          <label className={`w-full py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition shadow-2xs cursor-pointer ${
                            isNeedRevise
                              ? "bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
                              : "bg-white border border-dashed border-slate-300 hover:border-[#0d3830] text-slate-700 hover:text-[#0d3830]"
                          }`}>
                            <UploadCloud className="w-4 h-4" />
                            <span>{isUploading ? "Mengunggah..." : isNeedRevise ? "Unggah File Revisi Sekarang (Maks 2 MB)" : "Pilih File (Maks 2 MB)"}</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              disabled={isLocked || isUploading}
                              onChange={(e) => handleFileUpload(doc.key, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {isLocked ? (
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Lihat Pilihan Prodi &amp; Gelombang</span>
                </button>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Formulir Terkunci (Hanya Baca)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(6)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lihat Review &amp; Submit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isStep5Valid()) {
                      setErrorMessage("");
                      setCurrentStep(6);
                    } else {
                      const invalidDocs = [
                        { key: "kk", label: "KK" },
                        { key: "ktp", label: "KTP" },
                        { key: "ijazah", label: "Ijazah / SKL" },
                        { key: "foto", label: "Pas Foto" },
                        { key: "kip", label: "Kartu KIP" },
                      ].filter((d) => isBerkasNeedRevision(d.key));

                      if (invalidDocs.length > 0) {
                        setErrorMessage(
                          `Terdapat berkas yang ditolak / perlu perbaikan (${invalidDocs.map((d) => d.label).join(", ")}). Harap unggah ulang berkas tersebut sebelum melanjutkan.`
                        );
                      } else {
                        setErrorMessage(
                          jalurPendaftaran === "KIP-Kuliah"
                            ? "Harap unggah seluruh berkas wajib (KK, KTP, Ijazah, Pas Foto, dan Kartu KIP/KKS/PKH) sebelum melanjutkan."
                            : "Harap unggah seluruh berkas wajib (KK, KTP, Ijazah, dan Pas Foto 3x4) sebelum melanjutkan."
                        );
                      }
                    }
                  }}
                  className={`px-6 py-3 font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer ${
                    hasRevisiBerkas
                      ? "bg-amber-500 hover:bg-amber-600 text-white"
                      : "bg-[#0d3830] hover:bg-[#165349] text-white"
                  }`}
                >
                  <span>Lanjut ke Review &amp; Submit</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 6: REVIEW & FINAL SUBMIT */}
        {currentStep === 6 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                  Bagian 6: Review &amp; Submit Pendaftaran
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Periksa kembali data Anda sebelum men-submit formulir final.
                </p>
              </div>
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-900 text-xs font-bold shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Terkunci (Hanya Baca)</span>
                </span>
              )}
            </div>

            <div className="space-y-4 text-xs sm:text-sm bg-slate-50/70 p-5 rounded-2xl border border-slate-200/60">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-200/60">
                <div>
                  <span className="text-slate-500 block text-xs">Nama Lengkap</span>
                  <strong className="text-slate-900 font-bold">
                    {(() => {
                      if (pendaftar?.user?.nama_lengkap) return pendaftar.user.nama_lengkap;
                      const userStorage = typeof window !== "undefined" ? authStorage.getUser() : null;
                      if (userStorage?.nama_lengkap) return userStorage.nama_lengkap;
                      return "-";
                    })()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">NIK (16 Digit)</span>
                  <strong className="text-slate-900 font-mono font-bold">
                    {(() => {
                      const nikVal = pendaftar?.user?.nik;
                      if (nikVal && !nikVal.startsWith("v1:")) return nikVal;
                      const userStorage = typeof window !== "undefined" ? authStorage.getUser() : null;
                      if (userStorage?.nik && !userStorage.nik.startsWith("v1:")) return userStorage.nik;
                      return nikVal || "-";
                    })()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Jalur Pendaftaran</span>
                  <strong className="text-[#0d3830] font-bold">
                    {jalurPendaftaran === "KIP-Kuliah" ? "Beasiswa KIP-Kuliah (Pemerintah)" : "Jalur Reguler (Mandiri)"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Program Studi Pilihan</span>
                  <strong className="text-[#0d3830] font-bold">
                    {programStudis.find((p) => p.id === Number(prodiGelombang.program_studi_id))?.nama || pendaftar?.program_studi?.nama || "Belum dipilih"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Gelombang Pendaftaran</span>
                  <strong className="text-slate-900 font-bold">
                    {gelombangs.find((g) => g.id === Number(prodiGelombang.gelombang_id))?.nama || pendaftar?.gelombang?.nama || "Gelombang 1"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Biaya Pendaftaran PMB</span>
                  <strong className="text-slate-900 font-bold">
                    {jalurPendaftaran === "KIP-Kuliah"
                      ? "Rp 0 (Bebas Biaya - Beasiswa KIP)"
                      : `Rp ${Number(gelombangs.find((g) => g.id === Number(prodiGelombang.gelombang_id))?.biaya_pendaftaran || 250000).toLocaleString("id-ID")}`}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 block text-xs">Asal Sekolah</span>
                  <strong className="text-slate-900 font-bold">
                    {asalSekolah.nama_sekolah} ({asalSekolah.jurusan_sekolah})
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Nama Ayah &amp; Ibu</span>
                  <strong className="text-slate-900 font-bold">
                    {orangTua.nama_ayah} / {orangTua.nama_ibu}
                  </strong>
                </div>
              </div>
            </div>

            {isLocked ? (
              <div className="p-6 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50 border border-emerald-200/90 rounded-2xl text-center space-y-3 shadow-2xs">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-2xs">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">Pendaftaran Berhasil Disubmit</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Nomor Registrasi PMB Anda: <strong className="font-mono text-[#0d3830] bg-emerald-100/80 px-2.5 py-0.5 rounded text-sm">{pendaftar.nomor_pendaftaran}</strong>
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">
                    Seluruh data formulir telah terkunci dan tidak dapat diedit kembali kecuali diminta oleh panitia PMB. Silakan lanjutkan ke instruksi pembayaran atau cetak kartu registrasi Anda.
                  </p>
                </div>
                <div className="pt-3 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(5)}
                    className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Lihat Berkas Sebelumnya</span>
                  </button>
                  <Link
                    href="/dashboard/pembayaran"
                    className="px-5 py-2.5 bg-[#0d3830] hover:bg-[#165349] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                  >
                    <span>Lanjut ke Pembayaran</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/dashboard/cetak"
                    className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl shadow-xs transition"
                  >
                    <span>Cetak Kartu Peserta</span>
                  </Link>
                  <Link
                    href="/dashboard"
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                  >
                    <span>Kembali ke Dashboard</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="pt-4 space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Dengan menekan tombol <strong>&quot;Submit Pendaftaran Final&quot;</strong>, sistem akan membuat Nomor Registrasi PMB resmi (format: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">PMB-2026-XXXX</code>) dan mengunci formulir. Anda akan langsung diarahkan ke instruksi pembayaran / konfirmasi administrasi.
                </p>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(5)}
                    className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitFinal}
                    disabled={isSaving}
                    className={`px-8 py-3.5 font-bold text-sm rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-75 ${
                      hasRevisiBerkas
                        ? "bg-amber-500 hover:bg-amber-600 text-white ring-2 ring-amber-300"
                        : "bg-[#0d3830] hover:bg-[#165349] text-white"
                    }`}
                  >
                    {isSaving
                      ? "Men-submit Pendaftaran..."
                      : hasRevisiBerkas
                      ? "Kirim Ulang Berkas Revisi Final"
                      : "Submit Pendaftaran Final"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function FormulirPendaftaranPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
          <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
            <RefreshCw className="w-5 h-5 animate-spin text-[#0d3830]" />
            <span>Memuat formulir pendaftaran...</span>
          </div>
        </div>
      }
    >
      <FormulirPendaftaranContent />
    </Suspense>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  FileText,
  CreditCard,
  Award,
  Printer,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ShieldCheck,
  FileCheck,
  RefreshCw,
  Home,
  ArrowLeft,
} from "lucide-react";
import { api, authStorage, UserSession } from "@/lib/api";
import ProfileModal from "@/components/ProfileModal";
import { useLanguage } from "@/lib/LanguageContext";

const getStatusConfig = (lang: "id" | "eng"): Record<
  string,
  { label: string; color: string; desc: string }
> => ({
  draft: {
    label: "Draft",
    color: "bg-slate-100 text-slate-700 border-slate-200",
    desc: lang === "eng"
      ? "Account created. Please start completing your application form."
      : "Akun telah dibuat. Silakan mulai melengkapi data formulir pendaftaran.",
  },
  akun_terdaftar: {
    label: lang === "eng" ? "Account Registered" : "Akun Terdaftar",
    color: "bg-slate-100 text-slate-700 border-slate-200",
    desc: lang === "eng"
      ? "Your account is active. Please complete applicant identity and upload documents."
      : "Akun Anda aktif. Silakan isi formulir data calon mahasiswa dan unggah berkas.",
  },
  belum_lengkap: {
    label: lang === "eng" ? "Incomplete" : "Belum Lengkap",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    desc: lang === "eng"
      ? "Application form or required documents are in progress or require revision."
      : "Formulir pendaftaran atau berkas wajib sedang dalam pengisian / memerlukan revisi.",
  },
  menunggu_pembayaran: {
    label: lang === "eng" ? "Awaiting Payment" : "Menunggu Pembayaran",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    desc: lang === "eng"
      ? "Form submitted. Please transfer the registration fee & upload payment proof."
      : "Formulir telah disubmit. Silakan transfer biaya pendaftaran & unggah bukti bayar.",
  },
  menunggu_verifikasi: {
    label: lang === "eng" ? "Awaiting Verification" : "Menunggu Verifikasi",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    desc: lang === "eng"
      ? "Documents & payment submitted. The admissions committee is verifying your data."
      : "Berkas & pembayaran Anda telah masuk. Panitia PMB sedang memverifikasi data Anda.",
  },
  berkas_diverifikasi: {
    label: lang === "eng" ? "Documents Verified" : "Berkas Diverifikasi",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    desc: lang === "eng"
      ? "All documents and payment verified. Awaiting selection schedule or announcement."
      : "Seluruh berkas dan pembayaran sah. Menunggu jadwal seleksi/pengumuman kelulusan.",
  },
  ditolak_perlu_perbaikan: {
    label: lang === "eng" ? "Revision Required" : "Perlu Perbaikan",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    desc: lang === "eng"
      ? "Some documents need revision. Please check the revision notes below."
      : "Terdapat berkas yang perlu diperbaiki. Silakan periksa catatan revisi di bawah.",
  },
  mengikuti_ujian: {
    label: lang === "eng" ? "Exam / Interview Scheduled" : "Mengikuti Ujian / Wawancara",
    color: "bg-blue-50 text-blue-800 border-blue-200",
    desc: lang === "eng"
      ? "You are scheduled for the STAICI PMB test/interview session. Please check the committee instructions below."
      : "Anda dijadwalkan mengikuti sesi tes/wawancara seleksi PMB STAICI. Silakan periksa arahan panitia di bawah.",
  },
  lolos_seleksi: {
    label: lang === "eng" ? "Passed Selection (Accepted)" : "Lolos Seleksi (Diterima)",
    color: "bg-[#0d3830] text-emerald-100 border-[#0d3830] font-bold",
    desc: lang === "eng"
      ? "Congratulations! You have PASSED the STAI Cendekia Insani PMB selection. Please contact the campus secretariat / PMB committee for next steps."
      : "Selamat! Anda dinyatakan LULUS seleksi PMB STAI Cendekia Insani Situbondo. Silakan hubungi pihak Sekretariat / Panitia PMB kampus untuk arahan selanjutnya.",
  },
  tidak_lolos: {
    label: lang === "eng" ? "Not Accepted" : "Tidak Lolos",
    color: "bg-rose-50 text-rose-800 border-rose-200",
    desc: lang === "eng"
      ? "We regret to inform you that you have not passed this selection period."
      : "Mohon maaf, Anda belum berhasil pada periode seleksi ini.",
  },
  kadaluarsa: {
    label: lang === "eng" ? "Expired" : "Kadaluarsa",
    color: "bg-slate-100 text-slate-700 border-slate-300",
    desc: lang === "eng"
      ? "Your registration period has expired. Please contact the PMB admissions committee."
      : "Masa pendaftaran Anda telah berakhir (kadaluarsa). Silakan hubungi panitia PMB.",
  },
});

export default function DashboardPage() {
  const router = useRouter();
  const { lang, setLang } = useLanguage();
  const [user, setUser] = useState<UserSession | null>(null);
  const [pendaftar, setPendaftar] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const fetchProfile = async () => {
    try {
      const res = await api.get("/auth/me");
      if (res.data && res.data.user) {
        const role = res.data.user.role;
        if (role === "admin_pmb" || role === "super_admin") {
          router.replace("/admincms");
          return;
        }
        setUser(res.data.user);
        setPendaftar(res.data.pendaftar);
      }
    } catch (err) {
      authStorage.clear();
      router.push("/login");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = authStorage.getToken();
    const currentUser = authStorage.getUser();
    if (!token) {
      router.push("/login");
      return;
    }
    if (currentUser && (currentUser.role === "admin_pmb" || currentUser.role === "super_admin")) {
      router.replace("/admincms");
      return;
    }
    fetchProfile();
  }, [router]);

  const handleLogout = () => {
    authStorage.clear();
    router.push("/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-[#0d3830]" />
          <span>Memuat Dashboard PMB...</span>
        </div>
      </div>
    );
  }

  // Evaluasi status efektif jika sudah upload bukti pembayaran yang menunggu verifikasi panitia
  const hasPendingOrApprovedPayment = Array.isArray(pendaftar?.pembayaran) && pendaftar.pembayaran.some(
    (pay: any) => pay.status === "diterima" || pay.status === "menunggu_verifikasi"
  );
  let currentStatus = pendaftar?.status_pendaftaran || "akun_terdaftar";
  if (currentStatus === "daftar_ulang") {
    currentStatus = "lolos_seleksi";
  }
  if (currentStatus === "menunggu_pembayaran" && hasPendingOrApprovedPayment) {
    currentStatus = "menunggu_verifikasi";
  }

  const statusConfig = getStatusConfig(lang);
  const statusInfo = statusConfig[currentStatus] || statusConfig.akun_terdaftar;
  const isEng = lang === "eng";

  // Pisahkan antara status revisi berkas/pembayaran vs hasil keputusan seleksi panitia
  const isRevisionStatus =
    currentStatus === "belum_lengkap" ||
    currentStatus === "ditolak_perlu_perbaikan" ||
    currentStatus === "menunggu_pembayaran";
  const hasRevisionAlert = Boolean(isRevisionStatus && pendaftar?.catatan_revisi);

  const isSelectionOutcome = ["lolos_seleksi", "mengikuti_ujian", "tidak_lolos"].includes(currentStatus);
  const selectionNote =
    pendaftar?.catatan_seleksi ||
    (isSelectionOutcome ? pendaftar?.catatan_revisi : "") ||
    "";

  // Deteksi target revisi (Pembayaran vs Berkas Dokumen)
  const isRevisiPembayaran = Boolean(
    currentStatus === "menunggu_pembayaran" ||
      (pendaftar?.catatan_revisi &&
        (pendaftar.catatan_revisi.toLowerCase().includes("pembayaran") ||
          pendaftar.catatan_revisi.toLowerCase().includes("transfer") ||
          pendaftar.catatan_revisi.toLowerCase().includes("nominal") ||
          pendaftar.catatan_revisi.toLowerCase().includes("bukti bayar")))
  );
  const revisiTargetLink = isRevisiPembayaran ? "/dashboard/pembayaran" : "/dashboard/formulir?step=5";
  const revisiButtonLabel = isRevisiPembayaran
    ? (isEng ? "Update Payment Proof Now" : "Perbaiki Bukti Pembayaran Sekarang")
    : (isEng ? "Revise Documents Now" : "Revisi Berkas Sekarang");

  // Calculate progress
  let completedSteps = 0;
  if (pendaftar?.jenis_kelamin) completedSteps += 1;
  if (pendaftar?.nama_sekolah) completedSteps += 1;
  if (pendaftar?.data_orang_tua?.nama_ayah) completedSteps += 1;
  if (pendaftar?.program_studi_id) completedSteps += 1;
  if (pendaftar?.berkas && pendaftar?.berkas?.length >= 3) completedSteps += 1;
  if (pendaftar?.is_locked) completedSteps = 6;
  const progressPercent = Math.round((completedSteps / 6) * 100);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0">
              <div className="relative w-9 h-9 sm:w-12 sm:h-12 flex-shrink-0 transition-transform group-hover:scale-105">
                <Image
                  src="/logo-staici.png"
                  alt="Logo STAICI"
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider truncate">
                  {isEng ? "Student Admission Portal" : "Portal PMB"}
                </span>
                <span className="text-xs sm:text-base font-extrabold text-[#0d3830] font-serif truncate">
                  STAI Cendekia Insani Situbondo
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="flex items-center gap-2 p-1 sm:p-1.5 sm:pr-3 hover:bg-slate-100 rounded-full border border-slate-200 transition shadow-2xs cursor-pointer group"
              title={isEng ? "Manage Profile & Password" : "Kelola Profil & Kata Sandi"}
            >
              <div className="w-8 h-8 rounded-full bg-[#0d3830] text-emerald-300 font-extrabold text-xs flex items-center justify-center flex-shrink-0 shadow-inner overflow-hidden border border-emerald-300/30">
                {(user?.nama_lengkap?.slice(0, 2) || "PMB").toUpperCase()}
              </div>
              <div className="hidden sm:flex flex-col text-left text-xs">
                <span className="font-bold text-slate-900 group-hover:text-[#0d3830] transition truncate max-w-[130px]">
                  {user?.nama_lengkap}
                </span>
                <span className="text-slate-500 font-mono text-[10px]">
                  {pendaftar?.nomor_pendaftaran || user?.nik}
                </span>
              </div>
            </button>

            {/* Language Switcher */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 text-[11px] sm:text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`px-2 sm:px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  lang === "id"
                    ? "bg-white text-slate-900 shadow-xs border border-slate-200/90 font-extrabold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang("eng")}
                className={`px-2 sm:px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  lang === "eng"
                    ? "bg-[#0d3830] text-white shadow-xs font-extrabold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ENG
              </button>
            </div>

            {/* Tombol Kembali ke Homepage */}
            <Link
              href="/"
              className="hidden sm:flex px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0d3830] hover:bg-emerald-50/80 rounded-xl transition items-center gap-1.5 border border-slate-200 cursor-pointer shadow-2xs group"
              title={isEng ? "Back to Homepage" : "Kembali ke Beranda"}
            >
              <Home className="w-4 h-4 text-emerald-800 group-hover:scale-110 transition-transform" />
              <span>{isEng ? "Homepage" : "Beranda"}</span>
            </Link>

            <button
              onClick={handleLogout}
              className="p-2 sm:px-3 sm:py-2 text-xs font-bold text-slate-600 hover:text-rose-700 hover:bg-rose-50/50 rounded-xl transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
              aria-label={isEng ? "Sign Out" : "Keluar"}
            >
              <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-600" />
              <span className="hidden sm:inline">{isEng ? "Sign Out" : "Keluar"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 w-full flex-1 space-y-5 sm:space-y-6">
        {/* Navigation Breadcrumb / Quick Back to Homepage */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#0d3830] hover:text-[#165349] bg-white hover:bg-emerald-50/80 px-3 py-1.5 rounded-xl border border-slate-200 transition-all shadow-2xs group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
            <span>{isEng ? "Back to Homepage" : "Kembali ke Beranda Utama"}</span>
          </Link>
        </div>
        {/* Welcome Card & Status Banner */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-8 shadow-xs relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#e8f8f2] text-[#0d3830] border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isEng ? "EMIS Verified Account" : "Akun Terverifikasi EMIS"}</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 font-serif break-words">
                {isEng ? `Welcome, ${user?.nama_lengkap}!` : `Ahlan wa Sahlan, ${user?.nama_lengkap}!`}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {statusInfo.desc}
              </p>
            </div>

            {/* Status Badge Box */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-2.5 w-full md:w-auto md:min-w-[260px] shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {isEng ? "Current Application Status" : "Status Pendaftaran Saat Ini"}
              </span>
              <div
                className={`px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between ${statusInfo.color}`}
              >
                <span>{statusInfo.label}</span>
                <Clock className="w-4 h-4 opacity-75" />
              </div>
              {pendaftar?.nomor_pendaftaran && (
                <div className="text-xs pt-1 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-slate-500">{isEng ? "Registration No.:" : "No. Registrasi:"}</span>
                  <strong className="font-mono font-bold text-[#0d3830]">
                    {pendaftar.nomor_pendaftaran}
                  </strong>
                </div>
              )}
            </div>
          </div>

          {/* Progress Bar (FR-6.3) */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-slate-700">
                {isEng
                  ? `Application & Document Completion (${completedSteps}/6 Sections Completed)`
                  : `Kelengkapan Formulir & Berkas PMB (${completedSteps}/6 Bagian Selesai)`}
              </span>
              <span className="text-[#0d3830]">{progressPercent}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0d3830] rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Rejection / Revision Alert Banner (ONLY when documents or payment require revision) */}
        {hasRevisionAlert && (
          <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-amber-900 shadow-2xs animate-fadeIn">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-700 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <h4 className="font-bold text-amber-950">
                {isEng ? "Revision Notes from Admissions Committee:" : "Catatan Perbaikan dari Panitia PMB:"}
              </h4>
              <p className="leading-relaxed text-amber-800">{pendaftar.catatan_revisi}</p>
              <div className="pt-2">
                <Link
                  href={revisiTargetLink}
                  className="inline-flex items-center gap-1.5 font-bold text-amber-950 hover:underline underline-offset-4"
                >
                  <span>{revisiButtonLabel}</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Selection Outcome & Committee Announcement Banner (Distinct from Revision Alert) */}
        {isSelectionOutcome && (
          <div
            className={`rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-2xs border animate-fadeIn ${
              currentStatus === "lolos_seleksi"
                ? "bg-emerald-50/90 border-emerald-300 text-emerald-950"
                : currentStatus === "mengikuti_ujian"
                ? "bg-blue-50/90 border-blue-300 text-blue-950"
                : "bg-rose-50/90 border-rose-300 text-rose-950"
            }`}
          >
            {currentStatus === "lolos_seleksi" ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-700 mt-0.5" />
            ) : currentStatus === "mengikuti_ujian" ? (
              <Clock className="w-5 h-5 flex-shrink-0 text-blue-700 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-700 mt-0.5" />
            )}
            <div className="space-y-1.5 text-xs sm:text-sm flex-1">
              <h4 className="font-bold">
                {currentStatus === "lolos_seleksi"
                  ? isEng
                    ? "Official Selection Result: Accepted"
                    : "Pengumuman & Arahan Kelulusan dari Panitia PMB:"
                  : currentStatus === "mengikuti_ujian"
                  ? isEng
                    ? "Test / Interview Schedule & Instructions:"
                    : "Jadwal & Arahan Tes / Wawancara dari Panitia PMB:"
                  : isEng
                  ? "Selection Result Note:"
                  : "Catatan Keputusan Seleksi dari Panitia PMB:"}
              </h4>
              <p className="leading-relaxed">
                {selectionNote ||
                  (currentStatus === "lolos_seleksi"
                    ? isEng
                      ? "Congratulations! You are accepted. Please print your Graduation Proof and contact the campus Secretariat (+62 852-3343-2221) for further instructions."
                      : "Selamat! Anda dinyatakan diterima. Silakan cetak Bukti Kelulusan Resmi dan hubungi pihak Sekretariat / Panitia PMB Kampus (+62 852-3343-2221) untuk arahan selanjutnya."
                    : currentStatus === "mengikuti_ujian"
                    ? isEng
                      ? "You are scheduled to attend a test / interview session. Please contact the PMB Secretariat (+62 852-3343-2221) for room and time details."
                      : "Anda dijadwalkan mengikuti sesi tes / wawancara. Silakan hubungi pihak Sekretariat Panitia PMB (+62 852-3343-2221) untuk konfirmasi jadwal dan ruangan."
                    : isEng
                    ? "We apologize, you did not qualify in this selection period. Please contact the PMB Secretariat for information on the next admission wave."
                    : "Mohon maaf, Anda belum memenuhi kualifikasi penerimaan pada periode ini. Silakan hubungi Sekretariat Panitia PMB untuk informasi gelombang berikutnya.")}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  href="/dashboard/pengumuman"
                  className="inline-flex items-center gap-1.5 font-bold hover:underline underline-offset-4"
                >
                  <span>{isEng ? "View Selection Announcement" : "Lihat Pengumuman Seleksi"}</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
                {currentStatus === "lolos_seleksi" && (
                  <Link
                    href="/dashboard/cetak?type=kelulusan"
                    className="inline-flex items-center gap-1.5 font-bold bg-[#0d3830] hover:bg-[#165349] text-white px-3.5 py-1.5 rounded-xl text-xs transition shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isEng ? "Print Graduation Proof (PDF)" : "Cetak Bukti Kelulusan (PDF)"}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Card 1: Formulir Biodata */}
          <Link
            href="/dashboard/formulir"
            className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-[#0d3830] hover:shadow-md transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0d3830] border border-slate-200/60 flex items-center justify-center group-hover:bg-[#0d3830] group-hover:text-white transition">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0d3830] transition">
                {isEng ? "Application Form" : "Formulir Pendaftaran"}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEng
                  ? "Fill in personal identity, secondary school history, parent/guardian info, and study program selection."
                  : "Isi identitas diri, data asal sekolah SLTA, data orang tua / wali, serta pilihan program studi."}
              </p>
            </div>
            <div className="pt-5 flex items-center justify-between text-xs font-bold text-[#0d3830]">
              <span>
                {pendaftar?.is_locked
                  ? (isEng ? "View Locked Form" : "Lihat Formulir Terkunci")
                  : (isEng ? "Open Form" : "Buka Formulir")}
              </span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 2: Pembayaran Manual */}
          <Link
            href="/dashboard/pembayaran"
            className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-[#0d3830] hover:shadow-md transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0d3830] border border-slate-200/60 flex items-center justify-center group-hover:bg-[#0d3830] group-hover:text-white transition">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0d3830] transition">
                {isEng ? "Payment Info & Receipts" : "Informasi & Bukti Pembayaran"}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEng
                  ? "View official bank accounts, wave registration fee details, and upload transfer receipts."
                  : "Lihat nomor rekening bank tujuan, rincian biaya pendaftaran gelombang, dan unggah bukti transfer."}
              </p>
            </div>
            <div className="pt-5 flex items-center justify-between text-xs font-bold text-[#0d3830]">
              <span>{isEng ? "Manage Payment" : "Kelola Pembayaran"}</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 3: Pengumuman Seleksi */}
          <Link
            href="/dashboard/pengumuman"
            className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-[#0d3830] hover:shadow-md transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0d3830] border border-slate-200/60 flex items-center justify-center group-hover:bg-[#0d3830] group-hover:text-white transition">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0d3830] transition">
                {isEng ? "Selection Results" : "Pengumuman Hasil Seleksi"}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEng
                  ? "Check your administrative/interview selection results, committee guidance, and graduation proof."
                  : "Cek hasil keputusan seleksi penerimaan mahasiswa baru, arahan panitia, dan bukti kelulusan resmi."}
              </p>
            </div>
            <div className="pt-5 flex items-center justify-between text-xs font-bold text-[#0d3830]">
              <span>{isEng ? "Check Announcement" : "Cek Pengumuman"}</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 4: Cetak Kartu & Bukti Pendaftaran */}
          <Link
            href="/dashboard/cetak?type=kartu"
            className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-[#0d3830] hover:shadow-md transition flex flex-col justify-between sm:col-span-2 lg:col-span-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition flex-shrink-0">
                  <Printer className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {isEng ? "Print PMB Registration Card & Proof (PDF)" : "Cetak Kartu & Bukti Pendaftaran PMB (PDF)"}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isEng
                      ? "Download or print official PMB participant exam card and registration proof."
                      : "Unduh atau cetak langsung kartu peserta PMB dan tanda bukti pendaftaran resmi STAICI."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0d3830] group-hover:translate-x-1 transition flex-shrink-0">
                <span>{isEng ? "Print Documents Now" : "Cetak Dokumen Sekarang"}</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          <span>
            {isEng
              ? "© 2026 STAI Cendekia Insani Situbondo — PMB Support Service: +62 852-3343-2221"
              : "© 2026 STAI Cendekia Insani Situbondo — Layanan Bantuan PMB: +62 852-3343-2221"}
          </span>
        </div>
      </footer>

      {/* Profile Management Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onUserUpdated={(updatedUser) => {
          setUser(updatedUser);
        }}
      />
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Menu, User as UserIcon, LogOut, LayoutDashboard, UserCheck, Settings } from "lucide-react";
import LoginModal from "@/components/LoginModal";
import ProfileModal from "@/components/ProfileModal";
import { authStorage, UserSession, api } from "@/lib/api";

import { useLanguage } from "@/lib/LanguageContext";

interface NavbarProps {
  activePage?: "beranda" | "pendaftaran" | "program-studi" | "faq" | "jalur";
}

export default function Navbar({ activePage = "beranda" }: NavbarProps) {
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const [currentActive, setCurrentActive] = useState<"beranda" | "pendaftaran" | "program-studi" | "faq" | "jalur">(activePage);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [prodiDropdownOpen, setProdiDropdownOpen] = useState(false);
  const [user, setUser] = useState<UserSession | null>(null);
  const [dynamicProdis, setDynamicProdis] = useState<any[]>([]);

  // Sinkronisasi activePage prop ke currentActive
  useEffect(() => {
    setCurrentActive(activePage);
  }, [activePage]);

  // Scrollspy & hash detection saat berada di halaman beranda
  useEffect(() => {
    if (typeof window === "undefined" || window.location.pathname !== "/") return;

    if (window.location.hash === "#faq") {
      setCurrentActive("faq");
    } else if (window.location.hash === "#jalur-pendaftaran") {
      setCurrentActive("jalur");
    } else if (window.location.hash === "#program-studi") {
      setCurrentActive("program-studi");
    }

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollPos = window.scrollY;
          const prodiEl = document.getElementById("program-studi");
          const jalurEl = document.getElementById("jalur-pendaftaran");
          const faqEl = document.getElementById("faq");
          const offset = 140;

          if (faqEl && scrollPos >= faqEl.offsetTop - offset) {
            setCurrentActive("faq");
          } else if (jalurEl && scrollPos >= jalurEl.offsetTop - offset) {
            setCurrentActive("jalur");
          } else if (prodiEl && scrollPos >= prodiEl.offsetTop - offset) {
            setCurrentActive("program-studi");
          } else {
            setCurrentActive("beranda");
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Fetch dynamic prodis for navbar dropdowns
  useEffect(() => {
    api.get("/program-studi")
      .then((res) => {
        const val = (res as any)?.data?.data || (res as any)?.data;
        if (Array.isArray(val) && val.length > 0) {
          setDynamicProdis(
            val.map((p: any) => ({
              id: (p.kode || String(p.id)).toLowerCase(),
              nama: p.nama,
              badge: p.jenjang || "S1",
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const activeProdiList = dynamicProdis.length > 0 ? dynamicProdis : t.prodiList;

  // Read auth state on mount and sync
  useEffect(() => {
    const checkAuth = () => {
      const token = authStorage.getToken();
      const currentUser = authStorage.getUser();
      if (token && currentUser) {
        setUser(currentUser);
      } else {
        setUser(null);
      }
    };

    checkAuth();

    // Listen for cross-tab or local storage changes & same-tab auth events
    window.addEventListener("storage", checkAuth);
    window.addEventListener("auth-changed", checkAuth);
    return () => {
      window.removeEventListener("storage", checkAuth);
      window.removeEventListener("auth-changed", checkAuth);
    };
  }, []);

  const handleLogout = () => {
    authStorage.clear();
    setUser(null);
    setUserDropdownOpen(false);
    window.location.href = "/";
  };

  const getInitials = (name?: string) => {
    if (!name) return "PM";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const dashboardUrl = user?.role === "admin_pmb" || user?.role === "super_admin" ? "/admincms" : "/dashboard";

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-t-2 border-[#0d3830] border-b border-slate-200/80 transition-all shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link
            href="/"
            onClick={(e) => {
              if (typeof window !== "undefined" && window.location.pathname === "/") {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="flex items-center py-1 group min-w-0 flex-shrink-0"
          >
            <div className="flex items-center flex-shrink-0 max-w-[200px] sm:max-w-none transition-transform duration-200 group-hover:scale-[1.02]">
              <Image
                src="/logo.png"
                alt="Portal Penerimaan Mahasiswa Baru STAI Cendekia Insani Situbondo"
                width={220}
                height={34}
                priority
                unoptimized
                className="h-7 sm:h-8 lg:h-8 xl:h-9 w-auto max-w-[165px] sm:max-w-[200px] lg:max-w-[175px] xl:max-w-none object-contain"
              />
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center lg:gap-4 xl:gap-7 text-[13px] xl:text-sm font-semibold text-slate-700 min-w-0">
            <Link
              href="/"
              onClick={(e) => {
                setCurrentActive("beranda");
                if (typeof window !== "undefined" && window.location.pathname === "/") {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={`whitespace-nowrap ${
                currentActive === "beranda"
                  ? "text-[#0d3830] hover:text-[#165349] font-bold border-b-2 border-[#0d3830] pb-0.5"
                  : "text-slate-600 hover:text-[#0d3830] transition-colors"
              }`}
            >
              {t.navbar.beranda}
            </Link>

            {/* Program Studi Link + Dropdown */}
            <div
              className="relative group py-2"
              onMouseEnter={() => setProdiDropdownOpen(true)}
              onMouseLeave={() => setProdiDropdownOpen(false)}
            >
              <Link
                href="/#program-studi"
                onClick={(e) => {
                  setCurrentActive("program-studi");
                  setProdiDropdownOpen(false);
                  if (typeof window !== "undefined" && window.location.pathname === "/") {
                    const el = document.getElementById("program-studi");
                    if (el) {
                      e.preventDefault();
                      const yOffset = -75;
                      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                      window.scrollTo({ top: y, behavior: "smooth" });
                    }
                  }
                }}
                className={`inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  currentActive === "program-studi"
                    ? "text-[#0d3830] font-bold border-b-2 border-[#0d3830] pb-0.5"
                    : "text-slate-600 hover:text-[#0d3830]"
                }`}
              >
                <span>{t.navbar.programStudi}</span>
                <ChevronDown className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${prodiDropdownOpen ? "rotate-180" : "group-hover:rotate-180"}`} />
              </Link>
              {/* Dropdown Options (pt-2 padding prevents hover gap bug) */}
              <div className={`absolute top-full left-0 pt-2 min-w-[280px] z-50 ${prodiDropdownOpen ? "block animate-fadeIn" : "hidden group-hover:block"}`}>
                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2 space-y-1">
                  {activeProdiList.map((prodi) => {
                    const cleanNama = prodi.nama.replace(/^S1\s+/i, "").replace(/\s*\(?S1\)?$/i, "").trim();
                    return (
                      <Link
                        key={prodi.id}
                        href={`/program-studi/${prodi.id}`}
                        onClick={() => {
                          setCurrentActive("program-studi");
                          setProdiDropdownOpen(false);
                        }}
                        className="block px-4 py-2.5 text-[15px] font-medium text-slate-800 hover:bg-slate-50 hover:text-[#0d3830] rounded-xl transition-colors"
                      >
                        {cleanNama}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Jalur Pendaftaran */}
            <Link
              href="/#jalur-pendaftaran"
              onClick={(e) => {
                setCurrentActive("jalur");
                if (typeof window !== "undefined" && window.location.pathname === "/") {
                  const el = document.getElementById("jalur-pendaftaran");
                  if (el) {
                    e.preventDefault();
                    const yOffset = -75;
                    const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    window.scrollTo({ top: y, behavior: "smooth" });
                  }
                }
              }}
              className={`inline-flex items-center cursor-pointer transition-colors whitespace-nowrap ${
                currentActive === "jalur"
                  ? "text-[#0d3830] font-bold border-b-2 border-[#0d3830] pb-0.5"
                  : "text-slate-600 hover:text-[#0d3830]"
              }`}
            >
              {t.navbar.jalur || "Jalur Pendaftaran"}
            </Link>

            {/* FAQ (Ditukar posisinya sebelum Pendaftaran) */}
            <Link
              href="/#faq"
              onClick={(e) => {
                setCurrentActive("faq");
                if (typeof window !== "undefined" && window.location.pathname === "/") {
                  const el = document.getElementById("faq");
                  if (el) {
                    e.preventDefault();
                    const yOffset = -75;
                    const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    window.scrollTo({ top: y, behavior: "smooth" });
                  }
                }
              }}
              className={`inline-flex items-center cursor-pointer transition-colors whitespace-nowrap ${
                currentActive === "faq"
                  ? "text-[#0d3830] font-bold border-b-2 border-[#0d3830] pb-0.5"
                  : "text-slate-600 hover:text-[#0d3830]"
              }`}
            >
              FAQ
            </Link>

            {/* Pendaftaran (Tombol Hijau Resmi) */}
            <Link
              href={user ? "/dashboard" : "/login?redirect=/dashboard"}
              onClick={() => setCurrentActive("pendaftaran")}
              className={`inline-flex items-center px-3 xl:px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs whitespace-nowrap ${
                currentActive === "pendaftaran"
                  ? "bg-[#0d3830] text-white ring-2 ring-emerald-600/30 shadow-sm"
                  : "bg-[#0d3830] hover:bg-[#165349] text-white shadow-xs hover:shadow-sm"
              }`}
            >
              <span>{user ? (t.navbar.dashboardPmb || "Dashboard PMB") : t.navbar.pendaftaran}</span>
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden lg:flex items-center gap-2 xl:gap-3 flex-shrink-0">
            {/* Language Switcher */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 text-xs font-bold flex-shrink-0">
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`px-2 xl:px-2.5 py-1 rounded-md transition-all cursor-pointer ${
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
                className={`px-2 xl:px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  lang === "eng"
                    ? "bg-[#0d3830] text-white shadow-xs font-extrabold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ENG
              </button>
            </div>

            {/* Auth State: Logged In vs Not Logged In */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 pr-2.5 xl:pr-3 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-full transition shadow-xs cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-full bg-[#0d3830] text-emerald-300 font-extrabold text-xs flex items-center justify-center flex-shrink-0 shadow-inner overflow-hidden border border-emerald-300/30">
                    {getInitials(user.nama_lengkap)}
                  </div>
                  <span className="text-xs font-bold text-slate-900 truncate max-w-[96px] xl:max-w-[130px]">
                    {user.nama_lengkap}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition" />
                </button>

                {/* User Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-1.5 z-50 animate-fadeIn overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/60">
                      <p className="text-[11px] font-semibold text-slate-400">{t.navbar.masukSebagai}</p>
                      <p className="text-xs font-bold text-slate-900 truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setProfileModalOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-[#0d3830] transition text-left cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-emerald-700" />
                        <span>Pengaturan Akun & Profil</span>
                      </button>

                      <Link
                        href={dashboardUrl}
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-[#0d3830] transition"
                      >
                        <LayoutDashboard className="w-4 h-4 text-emerald-700" />
                        <span>{t.navbar.dashboardPmb}</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-rose-700 hover:bg-slate-50 transition text-left cursor-pointer border-t border-slate-100"
                    >
                      <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-600" />
                      <span>{t.navbar.keluar}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/register"
                  className="px-3 xl:px-4 py-2 text-[13px] xl:text-sm font-bold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-sm transition whitespace-nowrap"
                >
                  {t.navbar.daftar}
                </Link>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="px-3 xl:px-4 py-2 text-[13px] xl:text-sm font-bold text-white bg-[#0e3831] hover:bg-[#165349] rounded-lg shadow-sm transition cursor-pointer whitespace-nowrap"
                >
                  {t.navbar.masuk}
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-700 rounded-lg hover:bg-slate-100"
            aria-label={t.navbar.bukaMenu}
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3 shadow-lg">
            <Link
              href="/"
              onClick={() => {
                setCurrentActive("beranda");
                setMobileMenuOpen(false);
                if (typeof window !== "undefined" && window.location.pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={`block text-sm font-bold ${
                currentActive === "beranda" ? "text-[#0d3830]" : "text-slate-700 hover:text-[#0d3830]"
              }`}
            >
              {t.navbar.beranda}
            </Link>

            <div className="space-y-1 pl-2 border-l-2 border-emerald-500">
              <Link
                href="/#program-studi"
                onClick={() => {
                  setCurrentActive("program-studi");
                  setMobileMenuOpen(false);
                  if (typeof window !== "undefined" && window.location.pathname === "/") {
                    const el = document.getElementById("program-studi");
                    if (el) {
                      const yOffset = -110;
                      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                      window.scrollTo({ top: y, behavior: "smooth" });
                    }
                  }
                }}
                className={`block text-xs uppercase tracking-wider mb-1 font-bold ${
                  currentActive === "program-studi" ? "text-emerald-700 font-extrabold" : "text-[#0d3830]"
                }`}
              >
                {t.navbar.programStudi} ↓
              </Link>
              {activeProdiList.map((prodi) => {
                const cleanNama = prodi.nama.replace(/^S1\s+/i, "").replace(/\s*\(?S1\)?$/i, "").trim();
                return (
                  <Link
                    key={prodi.id}
                    href={`/program-studi/${prodi.id}`}
                    onClick={() => {
                      setCurrentActive("program-studi");
                      setMobileMenuOpen(false);
                    }}
                    className="block text-sm font-medium text-slate-800 py-1.5 hover:text-[#0d3830]"
                  >
                    {cleanNama}
                  </Link>
                );
              })}
            </div>

            {/* Jalur Pendaftaran */}
            <Link
              href="/#jalur-pendaftaran"
              onClick={() => {
                setCurrentActive("jalur");
                setMobileMenuOpen(false);
                if (typeof window !== "undefined" && window.location.pathname === "/") {
                  const el = document.getElementById("jalur-pendaftaran");
                  if (el) {
                    const yOffset = -110;
                    const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    window.scrollTo({ top: y, behavior: "smooth" });
                  }
                }
              }}
              className={`block text-sm ${
                currentActive === "jalur" ? "font-bold text-[#0d3830]" : "font-medium text-slate-700 hover:text-[#0d3830]"
              }`}
            >
              {t.navbar.jalur || "Jalur Pendaftaran"}
            </Link>

            <Link
              href="/#faq"
              onClick={() => {
                setCurrentActive("faq");
                setMobileMenuOpen(false);
                if (typeof window !== "undefined" && window.location.pathname === "/") {
                  const el = document.getElementById("faq");
                  if (el) {
                    const yOffset = -110;
                    const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    window.scrollTo({ top: y, behavior: "smooth" });
                  }
                }
              }}
              className={`block text-sm ${
                currentActive === "faq" ? "font-bold text-[#0d3830]" : "font-medium text-slate-700 hover:text-[#0d3830]"
              }`}
            >
              FAQ PMB
            </Link>

            {/* Mobile Pendaftaran */}
            <Link
              href={user ? "/dashboard" : "/login?redirect=/dashboard"}
              onClick={() => {
                setCurrentActive("pendaftaran");
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-between p-2.5 rounded-xl bg-[#0d3830] text-white text-xs font-bold shadow-xs transition-all"
            >
              <span>{user ? (t.navbar.dashboardPmb || "Dashboard PMB") : t.navbar.pendaftaran}</span>
              <ChevronRight className="w-4 h-4 text-emerald-300" />
            </Link>

            {/* Mobile Language Switcher */}
            <div className="pt-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{t.navbar.bahasa}:</span>
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setLang("id")}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    lang === "id"
                      ? "bg-white text-slate-900 border border-slate-200 font-extrabold shadow-2xs"
                      : "text-slate-500"
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLang("eng")}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    lang === "eng"
                      ? "bg-[#0d3830] text-white font-extrabold shadow-2xs"
                      : "text-slate-500"
                  }`}
                >
                  ENG
                </button>
              </div>
            </div>

            {/* Mobile Auth Buttons */}
            {user ? (
              <div className="pt-2 space-y-2">
                <Link
                  href={dashboardUrl}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#0d3830] text-emerald-300 font-extrabold text-xs flex items-center justify-center">
                      {getInitials(user.nama_lengkap)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 truncate max-w-[160px]">{user.nama_lengkap}</p>
                      <p className="text-[11px] text-slate-600 font-medium">{t.navbar.dashboardBtn}</p>
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2 px-3 text-xs font-bold text-slate-600 hover:text-rose-700 bg-slate-100/80 hover:bg-rose-50/50 border border-slate-200/70 rounded-lg flex items-center justify-center gap-2 transition"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t.navbar.keluar}</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 flex items-center gap-2">
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-bold text-slate-800 border border-slate-300 rounded-lg"
                >
                  {t.navbar.daftar}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className="flex-1 text-center py-2 text-sm font-bold text-white bg-[#0e3831] rounded-lg cursor-pointer"
                >
                  {t.navbar.masuk}
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Login Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={(loggedUser) => {
          const u = loggedUser || authStorage.getUser();
          if (u) setUser(u);
          setLoginModalOpen(false);
          if (u?.role === "admin_pmb" || u?.role === "super_admin") {
            router.push("/admincms");
          } else {
            router.push("/dashboard");
          }
        }}
      />

      {/* Profile Management & Password Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onUserUpdated={(updatedUser) => {
          setUser(updatedUser);
        }}
      />
    </>
  );
}

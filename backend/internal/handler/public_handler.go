package handler

import (
	"net/http"
	"os"
	"strings"

	"pmb-staici-backend/internal/database"
	"pmb-staici-backend/internal/model"
	"pmb-staici-backend/internal/response"

	"github.com/gin-gonic/gin"
)

type PublicHandler struct{}

func NewPublicHandler() *PublicHandler {
	return &PublicHandler{}
}

// GetInfoPMB returns active waves, programs, and public registration info (FR-10.1)
func (h *PublicHandler) GetInfoPMB(c *gin.Context) {
	var listProdi []model.ProgramStudi
	database.DB.Where("is_aktif = ?", true).Order("id asc").Find(&listProdi)

	var activeGelombang []model.Gelombang
	database.DB.Order("tanggal_buka asc, id asc").Find(&activeGelombang)

	var faqs []model.FAQ
	database.DB.Where("is_aktif = ?", true).Order("urutan asc, id asc").Find(&faqs)

	var settings model.PengaturanSistem
	database.DB.First(&settings)

	// Normalized CMS dynamic tables
	var rekeningList []model.RekeningPembayaran
	database.DB.Where("is_aktif = ?", true).Order("urutan asc, id asc").Find(&rekeningList)

	var jalurList []model.JalurPendaftaran
	database.DB.Where("is_aktif = ?", true).Order("urutan asc, id asc").Find(&jalurList)

	var tataCaraList []model.TataCaraPendaftaran
	database.DB.Where("is_aktif = ?", true).Order("nomor_langkah asc, urutan asc, id asc").Find(&tataCaraList)

	var hotlineList []model.KontakHotline
	database.DB.Where("is_aktif = ?", true).Order("urutan asc, id asc").Find(&hotlineList)

	var persyaratanDokumenList []model.PersyaratanDokumen
	database.DB.Where("is_aktif = ?", true).Order("urutan asc, id asc").Find(&persyaratanDokumenList)

	// Persyaratan list (fallback if empty)
	persyaratanList := []string{
		"Scan/Foto Kartu Keluarga (KK) Asli/Legalisir (Format JPG/PDF maks 2 MB)",
		"Scan/Foto KTP Calon Mahasiswa (Format JPG/PDF maks 2 MB)",
		"Scan/Foto Ijazah / Surat Keterangan Lulus (SKL) SLTA Sederajat",
		"Pas Foto Resmi Berwarna 3x4 (Latar Belakang Merah/Biru)",
		"Bukti Transfer Pembayaran Biaya Pendaftaran PMB yang sah",
		"Scan Kartu KIP / KIP-Kuliah (Khusus Pendaftar Jalur Beasiswa KIP)",
	}
	if len(persyaratanDokumenList) > 0 {
		var docList []string
		for _, doc := range persyaratanDokumenList {
			label := doc.NamaDokumen
			if doc.Deskripsi != "" {
				label += " (" + doc.Deskripsi + ")"
			}
			docList = append(docList, label)
		}
		persyaratanList = docList
	} else if settings.PersyaratanPendaftaran != "" {
		lines := strings.Split(settings.PersyaratanPendaftaran, "\n")
		var customList []string
		for _, line := range lines {
			trimmed := strings.TrimSpace(line)
			if trimmed != "" {
				customList = append(customList, trimmed)
			}
		}
		if len(customList) > 0 {
			persyaratanList = customList
		}
	}

	response.Success(c, http.StatusOK, "Informasi publik PMB STAICI Situbondo", gin.H{
		"kampus": gin.H{
			"nama":          "STAI Cendekia Insani Situbondo",
			"singkatan":     "STAICI",
			"alamat":        settings.AlamatKampus,
			"email":         settings.EmailCS,
			"telepon":       settings.NoWhatsappCS,
			"jam_layanan":   "Senin - Sabtu: 08.00 - 16.00 WIB",
			"akreditasi":    "Terakreditasi BAN-PT & Kemenag RI",
			"website_url":   "https://staicisitubondo.ac.id/pmb",
		},
		"program_studi":          listProdi,
		"gelombang":              activeGelombang,
		"jalur_pendaftaran_info": settings.JalurPendaftaranInfo,
		"jalur_pendaftaran":      jalurList,
		"persyaratan":            persyaratanList,
		"persyaratan_dokumen":    persyaratanDokumenList,
		"tata_cara":              tataCaraList,
		"rekening":               rekeningList,
		"hotline":                hotlineList,
		"faq":                    faqs,
		"settings":               settings,
	})
}

// GetPublicFAQs returns all active FAQs for the public portal
func (h *PublicHandler) GetPublicFAQs(c *gin.Context) {
	var faqs []model.FAQ
	database.DB.Where("is_aktif = ?", true).Order("urutan asc, id asc").Find(&faqs)
	response.Success(c, http.StatusOK, "Daftar FAQ Publik PMB", faqs)
}

// GetSettings returns public dynamic settings for banner, contact, and payment rules
func (h *PublicHandler) GetSettings(c *gin.Context) {
	var settings model.PengaturanSistem
	err := database.DB.First(&settings).Error
	if err != nil {
		response.Success(c, http.StatusOK, "Default settings", gin.H{
			"banner_title":            "Pusat Pendaftaran Mahasiswa Baru & Informasi Program Studi",
			"banner_subtitle":         "Meneguhkan keilmuan Islam modern dan etika profesional santri. Mari bergabung bersama STAI Cendekia Insani Tahun Akademik 2026/2027.",
			"announcement_text":       "Penerimaan Mahasiswa Baru Gelombang 1 Resmi Dibuka",
			"bank_name":               "Bank Syariah Indonesia (BSI)",
			"nomor_rekening":          "7148899012",
			"atas_nama":               "STAI Cendekia Insani PMB",
			"petunjuk_pembayaran":     "1. Transfer nominal pendaftaran ke rekening resmi.\n2. Unggah bukti transfer sah maks 2MB.",
			"regulasi_bukti_bayar":     "Bukti harus memuat nominal, tanggal, dan nomor transaksi jelas.",
			"batas_waktu_konfirmasi": "1x24 Jam Kerja",
			"persyaratan_pendaftaran": "KK, KTP, Ijazah/SKL, Pas Foto 3x4, Bukti Transfer",
			"jalur_pendaftaran_info":   "Reguler & KIP-Kuliah",
			"no_whatsapp_cs":          "085233432221",
			"email_cs":                "pmb@staicisitubondo.ac.id",
			"alamat_kampus":           "Jl. Raya Panji No. 12, Situbondo, Jawa Timur",
			"google_analytics_id":     strings.TrimSpace(os.Getenv("GA4_MEASUREMENT_ID")),
		})
		return
	}
	if strings.TrimSpace(settings.GoogleAnalyticsID) == "" {
		settings.GoogleAnalyticsID = strings.TrimSpace(os.Getenv("GA4_MEASUREMENT_ID"))
	}
	response.Success(c, http.StatusOK, "Pengaturan sistem publik", settings)
}

// VerifyDokumen verifies document authenticity by nomor_pendaftaran without exposing sensitive PII
func (h *PublicHandler) VerifyDokumen(c *gin.Context) {
	no := strings.TrimSpace(c.Query("no"))
	if no == "" {
		response.BadRequest(c, "Nomor pendaftaran wajib disertakan", "Parameter 'no' kosong")
		return
	}

	var pendaftar model.Pendaftar
	err := database.DB.
		Preload("User").
		Preload("ProgramStudi").
		Preload("Gelombang").
		Where("LOWER(nomor_pendaftaran) = ?", strings.ToLower(no)).
		First(&pendaftar).Error
	if err != nil {
		response.NotFound(c, "Dokumen tidak ditemukan. Nomor registrasi tidak terdaftar di sistem PMB STAICI.")
		return
	}

	effectiveStatus := pendaftar.StatusPendaftaran
	if effectiveStatus == model.StatusDaftarUlang {
		effectiveStatus = model.StatusLolosSeleksi
	}

	statusLabel := "Dalam Proses Pendaftaran"
	switch effectiveStatus {
	case model.StatusBerkasDiverifikasi:
		statusLabel = "Berkas Terverifikasi Sah"
	case model.StatusMengikutiUjian:
		statusLabel = "Tahap Ujian / Wawancara"
	case model.StatusLolosSeleksi:
		statusLabel = "Lolos Seleksi (Diterima)"
	case model.StatusTidakLolos:
		statusLabel = "Tidak Lolos Seleksi"
	case model.StatusMenungguVerifikasi:
		statusLabel = "Menunggu Verifikasi Panitia"
	case model.StatusMenungguPembayaran:
		statusLabel = "Menunggu Pembayaran"
	case model.StatusBelumLengkap, model.StatusDitolak:
		statusLabel = "Belum Lengkap / Perlu Perbaikan"
	}

	kartuSah := effectiveStatus == model.StatusBerkasDiverifikasi ||
		effectiveStatus == model.StatusMengikutiUjian ||
		effectiveStatus == model.StatusLolosSeleksi
	kelulusanSah := effectiveStatus == model.StatusLolosSeleksi

	prodiNama := "-"
	jenjang := "S1"
	if pendaftar.ProgramStudi != nil {
		prodiNama = pendaftar.ProgramStudi.Nama
		if pendaftar.ProgramStudi.Jenjang != "" {
			jenjang = pendaftar.ProgramStudi.Jenjang
		}
	}

	gelombangNama := "-"
	tahunAkademik := "2026/2027"
	if pendaftar.Gelombang != nil {
		gelombangNama = pendaftar.Gelombang.Nama
		if pendaftar.Gelombang.TahunAkademik != "" {
			tahunAkademik = pendaftar.Gelombang.TahunAkademik
		}
	}

	regNo := no
	if pendaftar.NomorPendaftaran != nil && *pendaftar.NomorPendaftaran != "" {
		regNo = *pendaftar.NomorPendaftaran
	}

	response.Success(c, http.StatusOK, "Data verifikasi dokumen PMB ditemukan", gin.H{
		"nomor_pendaftaran":  regNo,
		"nama_lengkap":       pendaftar.User.NamaLengkap,
		"program_studi":      prodiNama,
		"jenjang":            jenjang,
		"jalur_pendaftaran":  pendaftar.JalurPendaftaran,
		"gelombang":          gelombangNama,
		"tahun_akademik":     tahunAkademik,
		"status_pendaftaran": effectiveStatus,
		"status_label":       statusLabel,
		"kartu_sah":          kartuSah,
		"kelulusan_sah":      kelulusanSah,
		"tanggal_pengesahan": pendaftar.UpdatedAt,
	})
}



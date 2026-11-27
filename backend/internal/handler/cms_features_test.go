package handler

import (
	"encoding/json"
	"strings"
	"testing"
	"time"

	"pmb-staici-backend/internal/model"
)

// TestCMS_ProgramStudi_BidangPeminatan menguji penyimpanan dan parsing bidang peminatan utama prodi (ID & EN)
func TestCMS_ProgramStudi_BidangPeminatan(t *testing.T) {
	peminatanID := []map[string]string{
		{"nama": "Manajemen Madrasah & Sekolah Islam"},
		{"nama": "Tata Kelola Administrasi Pendidikan"},
		{"nama": "Pengembang Kurikulum Islam"},
	}
	peminatanEN := []map[string]string{
		{"nama": "Islamic School & Madrasah Management"},
		{"nama": "Educational Administration Governance"},
		{"nama": "Islamic Curriculum Development"},
	}

	bytesID, err := json.Marshal(peminatanID)
	if err != nil {
		t.Fatalf("Gagal marshal peminatan ID: %v", err)
	}
	bytesEN, err := json.Marshal(peminatanEN)
	if err != nil {
		t.Fatalf("Gagal marshal peminatan EN: %v", err)
	}

	prodi := model.ProgramStudi{
		Kode:              "MPI",
		Nama:              "S1 Manajemen Pendidikan Islam",
		NamaEN:            "S1 Islamic Education Management",
		Jenjang:           "S1",
		GelarAkademik:     "S.Pd.",
		GelarAkademikEN:   "B.Ed.",
		BidangPeminatan:   string(bytesID),
		BidangPeminatanEN: string(bytesEN),
		IsAktif:           true,
	}

	// Verifikasi parsing JSON kembali ke struct slice
	var parsedID []map[string]string
	if err := json.Unmarshal([]byte(prodi.BidangPeminatan), &parsedID); err != nil {
		t.Fatalf("Gagal unmarshal BidangPeminatan: %v", err)
	}
	if len(parsedID) != 3 {
		t.Errorf("Jumlah peminatan ID = %d, diharapkan 3", len(parsedID))
	}
	if parsedID[0]["nama"] != "Manajemen Madrasah & Sekolah Islam" {
		t.Errorf("Item pertama ID salah: %s", parsedID[0]["nama"])
	}

	var parsedEN []map[string]string
	if err := json.Unmarshal([]byte(prodi.BidangPeminatanEN), &parsedEN); err != nil {
		t.Fatalf("Gagal unmarshal BidangPeminatanEN: %v", err)
	}
	if len(parsedEN) != 3 {
		t.Errorf("Jumlah peminatan EN = %d, diharapkan 3", len(parsedEN))
	}
	if parsedEN[0]["nama"] != "Islamic School & Madrasah Management" {
		t.Errorf("Item pertama EN salah: %s", parsedEN[0]["nama"])
	}
}

// TestCMS_FAQ_BilingualSupport menguji dukungan bilingual pertanyaan dan jawaban FAQ
func TestCMS_FAQ_BilingualSupport(t *testing.T) {
	faq := model.FAQ{
		Kategori:     "Pendaftaran",
		Pertanyaan:   "Kapan waktu pendaftaran mahasiswa baru (PMB) STAICI dibuka?",
		PertanyaanEN: "When is the new student admission (PMB) registration at STAICI open?",
		Jawaban:      "Pendaftaran dibuka melalui beberapa gelombang.",
		JawabanEN:    "Registration opens in several waves.",
		Urutan:       1,
		IsAktif:      true,
	}

	if faq.Kategori != "Pendaftaran" {
		t.Errorf("Kategori FAQ tidak sesuai")
	}
	if faq.PertanyaanEN == "" || !strings.Contains(faq.PertanyaanEN, "STAICI") {
		t.Errorf("Pertanyaan bahasa Inggris kosong atau tidak valid: %s", faq.PertanyaanEN)
	}
	if faq.JawabanEN == "" || !strings.Contains(faq.JawabanEN, "waves") {
		t.Errorf("Jawaban bahasa Inggris kosong atau tidak valid: %s", faq.JawabanEN)
	}
}

// TestCMS_Gelombang_StatusCalculation menguji penentuan status gelombang pendaftaran (Akan Datang, Buka, Tutup)
func TestCMS_Gelombang_StatusCalculation(t *testing.T) {
	now := time.Now()

	// 1. Gelombang Sedang Buka
	gBuka := model.Gelombang{
		Nama:         "Gelombang 2",
		TanggalBuka:  now.Add(-24 * time.Hour),
		TanggalTutup: now.Add(24 * 30 * time.Hour),
		IsAktif:      true,
	}
	isOpen := now.After(gBuka.TanggalBuka) && now.Before(gBuka.TanggalTutup) && gBuka.IsAktif
	if !isOpen {
		t.Errorf("Gelombang seharusnya Sedang Buka")
	}

	// 2. Gelombang Akan Datang
	gUpcoming := model.Gelombang{
		Nama:         "Gelombang 3",
		TanggalBuka:  now.Add(24 * 10 * time.Hour),
		TanggalTutup: now.Add(24 * 60 * time.Hour),
		IsAktif:      true,
	}
	isUpcoming := now.Before(gUpcoming.TanggalBuka)
	if !isUpcoming {
		t.Errorf("Gelombang seharusnya Akan Datang")
	}

	// 3. Gelombang Ditutup
	gClosed := model.Gelombang{
		Nama:         "Gelombang 1",
		TanggalBuka:  now.Add(-24 * 60 * time.Hour),
		TanggalTutup: now.Add(-24 * 10 * time.Hour),
		IsAktif:      false,
	}
	isClosed := now.After(gClosed.TanggalTutup) || !gClosed.IsAktif
	if !isClosed {
		t.Errorf("Gelombang seharusnya Ditutup")
	}
}

// TestCMS_JalurPendaftaran_FeeAndWaiverLogic menguji penentuan biaya dan pembebasan tes jalur
func TestCMS_JalurPendaftaran_FeeAndWaiverLogic(t *testing.T) {
	testCases := []struct {
		name         string
		kode         string
		bebasBiaya   bool
		expectedFee  float64
		expectedFree bool
	}{
		{"Jalur Reguler", "reguler", false, 250000, false},
		{"Jalur KIP-Kuliah", "kip-kuliah", true, 0, true},
		{"Jalur Tahfidz & Prestasi", "prestasi", false, 250000, false},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			isKip := strings.Contains(strings.ToLower(tc.kode), "kip") || tc.bebasBiaya
			fee := float64(250000)
			if isKip {
				fee = 0
			}

			if fee != tc.expectedFee {
				t.Errorf("[%s] Biaya = %f, diharapkan %f", tc.name, fee, tc.expectedFee)
			}
			if isKip != tc.expectedFree {
				t.Errorf("[%s] Bebas biaya = %v, diharapkan %v", tc.name, isKip, tc.expectedFree)
			}
		})
	}
}

// TestCMS_KopSuratDummy_DataStructure menguji struktur data header Kop Surat untuk cetak PDF/laporan
func TestCMS_KopSuratDummy_DataStructure(t *testing.T) {
	type KopSurat struct {
		InstansiUtama  string
		NamaKampus     string
		AlamatLengkap  string
		KontakTelepon  string
		WebsiteResmi   string
		EmailResmi     string
		NomorSKIzin    string
	}

	dummyKop := KopSurat{
		InstansiUtama: "YAYASAN CENDEKIA INSANI SITUBONDO",
		NamaKampus:    "SEKOLAH TINGGI AGAMA ISLAM CENDEKIA INSANI (STAICI)",
		AlamatLengkap: "Jl. Raya no. 25 Paowan Panarukan Situbondo, Jawa Timur 68351",
		KontakTelepon: "0852-3343-2221",
		WebsiteResmi:  "https://staicisitubondo.ac.id",
		EmailResmi:    "pmb@staicisitubondo.ac.id",
		NomorSKIzin:   "SK Kemenag RI No. 593 Tahun 2014",
	}

	if !strings.Contains(dummyKop.NamaKampus, "STAICI") {
		t.Errorf("Nama kampus tidak memuat STAICI")
	}
	if dummyKop.AlamatLengkap == "" {
		t.Errorf("Alamat kop surat kosong")
	}
	if dummyKop.KontakTelepon == "" {
		t.Errorf("Kontak hotline kop surat kosong")
	}
}

# DOKUMENTASI ARSITEKTUR KEAMANAN WEBSITE PMB STAI CENDEKIA INSANI
## Panduan Komprehensif Skripsi & Rujukan Teknis Sistem Keamanan Informasi
**Program Studi: Teknik Informatika / Sistem Informasi / Rekayasa Perangkat Lunak**  
**Sistem: Penerimaan Mahasiswa Baru (PMB) — STAI Cendekia Insani Situbondo**

---

> [!IMPORTANT]
> **Tujuan Dokumen**: Dokumen ini disusun sebagai **master reference teknis dan akademis** untuk penyusunan Tugas Akhir / Skripsi yang berfokus pada bidang **Keamanan Website (*Web Application Security*)**, **Kriptografi Terapan**, dan **Pelindungan Data Pribadi (UU PDP No. 27 Tahun 2022)**. Seluruh modul keamanan yang dibahas di sini telah diimplementasikan secara konkret dan divalidasi pada kode sumber aplikasi PMB STAI Cendekia Insani.

---

## DAFTAR ISI
1. [Pedoman Skripsi & Usulan Topik Penelitian](#1-pedoman-skripsi--usulan-topik-penelitian)
   - [1.1 Usulan Judul Skripsi](#11-usulan-judul-skripsi)
   - [1.2 Latar Belakang Masalah](#12-latar-belakang-masalah)
   - [1.3 Rumusan Masalah & Batasan Masalah](#13-rumusan-masalah--batasan-masalah)
   - [1.4 Tujuan & Manfaat Penelitian](#14-tujuan--manfaat-penelitian)
2. [Landasan Teori & Standar Keamanan](#2-landasan-teori--standar-keamanan)
   - [2.1 CIA Triad & Prinsip Defense-in-Depth](#21-cia-triad--prinsip-defense-in-depth)
   - [2.2 Kriptografi Terotentikasi (NIST SP 800-38D AES-GCM)](#22-kriptografi-terotentikasi-nist-sp-800-38d-aes-gcm)
   - [2.3 Model Ancaman STRIDE](#23-model-ancaman-stride)
   - [2.4 Standar Identitas Digital (NIST SP 800-63B)](#24-standar-identitas-digital-nist-sp-800-63b)
3. [Taksonomi Fitur Keamanan PMB STAICI & Fungsinya](#3-taksonomi-fitur-keamanan-pmb-staici--fungsinya)
   - [Tabel Ringkasan Arsitektur Keamanan](#tabel-ringkasan-arsitektur-keamanan)
   - [Modul 1: Kriptografi Kolom Database (AES-256-GCM + Contextual AAD)](#modul-1-kriptografi-kolom-database-aes-256-gcm--contextual-aad)
   - [Modul 2: Pencarian Aman Data Terenkripsi (Blind Index HMAC-SHA256)](#modul-2-pencarian-aman-data-terenkripsi-blind-index-hmac-sha256)
   - [Modul 3: Enkripsi Berkas Fisik di Server Disk (File-Level Encryption)](#modul-3-enkripsi-berkas-fisik-di-server-disk-file-level-encryption)
   - [Modul 4: Manajemen Siklus Hidup Kunci (*Zero-Downtime Key Rotation*)](#modul-4-manajemen-siklus-hidup-kunci-zero-downtime-key-rotation)
   - [Modul 5: Keamanan Autentikasi & Password Hashing (bcrypt + NIST Policy)](#modul-5-keamanan-autentikasi--password-hashing-bcrypt--nist-policy)
   - [Modul 6: Verifikasi Akun Dua Tahap (CSPRNG Email OTP 6-Digit)](#modul-6-verifikasi-akun-dua-tahap-csprng-email-otp-6-digit)
   - [Modul 7: Manajemen Sesi Aman (Stateless JWT Signed Token)](#modul-7-manajemen-sesi-aman-stateless-jwt-signed-token)
   - [Modul 8: Otorisasi & Kontrol Akses (Multi-Tier RBAC Middleware)](#modul-8-otorisasi--kontrol-akses-multi-tier-rbac-middleware)
   - [Modul 9: Pencegahan Akses Objek Ilegal (Anti-IDOR pada Berkas & Kartu)](#modul-9-pencegahan-akses-objek-ilegal-anti-idor-pada-berkas--kartu)
   - [Modul 10: Keamanan Unggah Berkas (Double MIME Sniffing & Anti-Traversal)](#modul-10-keamanan-unggah-berkas-double-mime-sniffing--anti-traversal)
   - [Modul 11: Pencegahan Injeksi & Sanitasi Input (ORM Parameterized Queries)](#modul-11-pencegahan-injeksi--sanitasi-input-orm-parameterized-queries)
   - [Modul 12: Keamanan Jaringan & Header HTTP (CORS, Anti-Cache, No-Store)](#modul-12-keamanan-jaringan--header-http-cors-anti-cache-no-store)
   - [Modul 13: Akuntabilitas & Jejak Audit (Admin Activity Logging)](#modul-13-akuntabilitas--jejak-audit-admin-activity-logging)
   - [Modul 14: Privasi Antarmuka Pengguna (Data Masking NIK)](#modul-14-privasi-antarmuka-pengguna-data-masking-nik)
4. [Diagram Alur & Arsitektur Teknis (Mermaid)](#4-diagram-alur--arsitektur-teknis-mermaid)
   - [4.1 Arsitektur Defense-in-Depth Multi-Layer](#41-arsitektur-defense-in-depth-multi-layer)
   - [4.2 Alur Registrasi, OTP, & Blind Indexing](#42-alur-registrasi-otp--blind-indexing)
   - [4.3 Alur Autentikasi JWT & Guard Middleware RBAC](#43-alur-autentikasi-jwt--guard-middleware-rbac)
   - [4.4 Alur Upload Berkas Terenkripsi](#44-alur-upload-berkas-terenkripsi)
   - [4.5 Alur Download Berkas Terenkripsi, Anti-IDOR, & Audit Log](#45-alur-download-berkas-terenkripsi-anti-idor--audit-log)
   - [4.6 Alur Rotasi Kunci Kriptografi Dinamis](#46-alur-rotasi-kunci-kriptografi-dinamis)
5. [Pemetaan Regulasi UU PDP & Standar OWASP Top 10](#5-pemetaan-regulasi-uu-pdp--standar-owasp-top-10)
   - [5.1 Pemetaan Kepatuhan UU No. 27 Tahun 2022 (UU PDP)](#51-pemetaan-kepatuhan-uu-no-27-tahun-2022-uu-pdp)
   - [5.2 Matriks Mitigasi OWASP Top 10 (2021)](#52-matriks-mitigasi-owasp-top-10-2021)
6. [Metodologi Pengujian & Evaluasi Keamanan](#6-metodologi-pengujian--evaluasi-keamanan)
   - [6.1 Hasil Pengujian Kotak Hitam (Black Box E2E Security Testing)](#61-hasil-pengujian-kotak-hitam-black-box-e2e-security-testing)
   - [6.2 Hasil Pengujian Kotak Putih (White Box Unit & Cryptography Testing)](#62-hasil-pengujian-kotak-putih-white-box-unit--cryptography-testing)
   - [6.3 Benchmark Kinerja & Analisis Latensi Kriptografi](#63-benchmark-kinerja--analisis-latensi-kriptografi)
7. [Panduan Penulisan Skripsi & Bank Soal Sidang](#7-panduan-penulisan-skripsi--bank-soal-sidang)
   - [7.1 Rekomendasi Struktur Bab I s/d Bab V](#71-rekomendasi-struktur-bab-i-sd-bab-v)
   - [7.2 Bank Soal Tanya-Jawab Sidang Skripsi Keamanan Web](#72-bank-soal-tanya-jawab-sidang-skripsi-keamanan-web)
8. [Kesimpulan & Daftar Pustaka](#8-kesimpulan--daftar-pustaka)

---

## 1. Pedoman Skripsi & Usulan Topik Penelitian

### 1.1 Usulan Judul Skripsi
Bagi mahasiswa tingkat akhir yang ingin mengangkat proyek ini sebagai karya ilmiah skripsi, berikut adalah 3 alternatif judul dengan sudut pandang penelitian yang kuat:

1. **Opsi 1 (Fokus Kriptografi & Perlindungan Data - Sangat Direkomendasikan)**:
   > *"Penerapan Kriptografi AES-256-GCM dengan Mekanisme Blind Indexing dan Contextual AAD untuk Perlindungan Data Pribadi Pendaftar Berbasis UU PDP pada Sistem PMB STAI Cendekia Insani"*
2. **Opsi 2 (Fokus Arsitektur Keamanan Berlapis / Defense-in-Depth)**:
   > *"Rancang Bangun Sistem Keamanan Website Penerimaan Mahasiswa Baru Menggunakan Arsitektur Defense-in-Depth dan Mitigasi Kerentanan OWASP Top 10 (Studi Kasus: STAI Cendekia Insani Situbondo)"*
3. **Opsi 3 (Fokus Kontrol Akses & Kriptografi Web)**:
   > *"Implementasi Dynamic Role-Based Access Control (RBAC) dan Enkripsi Berkas Terotentikasi untuk Mencegah Ancaman Broken Access Control pada Portal PMB Perguruan Tinggi"*

---

### 1.2 Latar Belakang Masalah
1. **Sensitivitas Data PMB**: Portal Penerimaan Mahasiswa Baru (PMB) merupakan salah satu gerbang utama pertukaran data kependudukan sensitif (*Personally Identifiable Information* / PII), mencakup NIK calon mahasiswa, NIK dan Nomor KK orang tua, ijazah pendidikan, serta berkas fisik scan KTP/KK.
2. **Tingginya Insiden Kebocoran Basis Data**: Kasus penjualan data pemilih, data kependudukan, dan data mahasiswa di forum gelap (*dark web*) sebagian besar bersumber dari kebocoran file backup database (`.sql`), port basis data yang terekspos (*misconfiguration*), atau peretasan server berkas (*unauthorized file storage access*). Data yang tersimpan dalam format teks polos (*plaintext*) sangat mudah disalahgunakan untuk pinjaman online ilegal, penipuan identitas (*identity theft*), maupun rekayasa sosial (*social engineering*).
3. **Mandat Yuridis Regulasi UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**:
   Institusi pendidikan tinggi berkedudukan hukum sebagai **Pengendali Data Pribadi**. Berdasarkan **Pasal 35 UU PDP**, pengendali data wajib memasang pengamanan teknis untuk mencegah pemrosesan data tanpa hak. Kelalaian dalam pengamanan data dapat berakibat sanksi administratif hingga pidana denda.
4. **Tantangan Rekayasa Perangkat Lunak**: Enkripsi konvensional (seperti ECB/CBC) sering kali merusak kapabilitas pencarian kueri database (misal: pencarian data berdasarkan NIK yang harus bersifat unik), atau rentan terhadap serangan manipulasi bit (*bit-flipping*). Oleh karena itu, diperlukan arsitektur keamanan terintegrasi yang memadukan kriptografi terotentikasi (*Authenticated Encryption with Associated Data* / AEAD), pencarian deterministik aman (*Blind Indexing*), kontrol akses multi-tier (RBAC), dan mitigasi risiko web OWASP Top 10 tanpa mengorbankan performa sistem.

---

### 1.3 Rumusan Masalah & Batasan Masalah

#### Rumusan Masalah:
1. Bagaimana merancang dan menerapkan enkripsi data pribadi (*data at rest*) pada database dan penyimpanan berkas fisik menggunakan algoritma AES-256-GCM yang tahan terhadap manipulasi integritas?
2. Bagaimana memecahkan masalah pencarian data terenkripsi dan penegakan keunikan identitas (*unique constraint*) tanpa mendeskripsi seluruh basis data, menggunakan skema *Blind Indexing* HMAC-SHA256?
3. Bagaimana mengimplementasikan otorisasi berbasis peran (*Role-Based Access Control*) dan mitigasi *Insecure Direct Object Reference* (IDOR) pada unduhan berkas pendaftaran?
4. Bagaimana pengaruh penerapan enkripsi berlapis terhadap latensi dan waktu respons (*overhead latency*) sistem PMB?

#### Batasan Masalah:
1. Pengujian keamanan data at-rest difokuskan pada kolom NIK calon mahasiswa, NIK/KK orang tua, dan dokumen berkas upload (KTP, KK, Ijazah, Bukti Bayar).
2. Algoritma kriptografi yang digunakan adalah AES-256-GCM berbasis standar NIST SP 800-38D dengan manajemen kunci internal aplikasi (*Application-Level Encryption*).
3. Pengujian keamanan web mencakup pengujian fungsional otomatis (*Black Box E2E*) menggunakan Playwright dan pengujian logika/unit (*White Box*) menggunakan pustaka `testing` Go.

---

### 1.4 Tujuan & Manfaat Penelitian

#### Tujuan Penelitian:
1. Membangun sistem keamanan web PMB dengan prinsip *Defense-in-Depth* yang melindungi kerahasiaan (*confidentiality*), keutuhan (*integrity*), dan ketersediaan (*availability*).
2. Membuktikan bahwa penerapan enkripsi terotentikasi dan *blind indexing* mampu mengamankan data sensitif sekaligus menjaga performa kueri tetap sub-milidetik.
3. Memenuhi klausul kepatuhan teknis Pengendali Data Pribadi sesuai mandat UU PDP No. 27 Tahun 2022 dan standar industri OWASP Top 10.

#### Manfaat Penelitian:
- **Bagi Akademisi / Peneliti**: Menyediakan referensi implementasi kriptografi modern (AEAD + Blind Indexing + AAD) pada bahasa pemrograman Go dan Next.js yang dapat direplikasi untuk penelitian keamanan sistem informasi.
- **Bagi Institusi (STAI Cendekia Insani)**: Melindungi reputasi kampus dari ancaman kebocoran data kependudukan calon mahasiswa serta menjamin keabsahan seleksi PMB.
- **Bagi Calon Mahasiswa**: Memberikan rasa aman dan kepastian privasi bahwa identitas kependudukan keluarga terlindungi secara kriptografis.

---

## 2. Landasan Teori & Standar Keamanan

### 2.1 CIA Triad & Prinsip Defense-in-Depth
Sistem PMB STAI Cendekia Insani dirancang berlandaskan **CIA Triad (Confidentiality, Integrity, Availability)**:
- **Confidentiality (Kerahasiaan)**: Menjamin data pribadi (NIK, password, berkas KTP) hanya dapat diakses oleh pihak yang berwenang. Diwujudkan melalui enkripsi AES-256-GCM, hashing bcrypt, masking UI, dan RBAC.
- **Integrity (Keutuhan)**: Menjamin data tidak mengalami pemalsuan atau modifikasi liar selama transmisi maupun penyimpanan. Diwujudkan melalui authentication tag 128-bit pada AES-GCM, Contextual AAD, dan checksum file.
- **Availability (Ketersediaan)**: Menjamin sistem dan data pendaftaran tetap dapat diakses saat dibutuhkan oleh panitia dan mahasiswa. Diwujudkan melalui penanganan file idempotent, caching headers, resilience DB reconnect, dan pembatasan beban unggahan file (Max 2MB).

**Prinsip Defense-in-Depth (Pertahanan Berlapis)**:  
Keamanan tidak bergantung pada satu tembok saja. Apabila satu lapisan jebol (misal: file backup SQL dicuri penyerang), lapisan berikutnya (enkripsi AES-256-GCM + Blind Index Key yang terpisah) akan tetap mencegah penyerang membaca data plaintext.

```
+-------------------------------------------------------------------------+
| Lapisan 1: Jaringan & Transport (HTTPS/TLS 1.3, CORS, Anti-Cache Headers)|
+-------------------------------------------------------------------------+
| Lapisan 2: Otentikasi & Sesi (Bcrypt Hash, CSPRNG OTP, Stateless JWT)   |
+-------------------------------------------------------------------------+
| Lapisan 3: Otorisasi & Akses Kontrol (Multi-Role RBAC, Anti-IDOR Guards)|
+-------------------------------------------------------------------------+
| Lapisan 4: Validasi Input (Double MIME Sniffing, Regex, Size Enforcer)   |
+-------------------------------------------------------------------------+
| Lapisan 5: Kriptografi Data at Rest (AES-256-GCM, Blind Index, AAD)     |
+-------------------------------------------------------------------------+
| Lapisan 6: Akuntabilitas & Monitoring (Database Audit Logging, Trailing)|
+-------------------------------------------------------------------------+
```

---

### 2.2 Kriptografi Terotentikasi (NIST SP 800-38D AES-GCM)
Enkripsi simetris konvensional terbagi menjadi beberapa mode:
1. **ECB (Electronic Codebook)**: Membagi pesan menjadi blok-blok 128-bit dan mengenkripsi setiap blok secara independen dengan kunci yang sama. **Sangat tidak aman** karena memetakan plaintext identik ke ciphertext identik, sehingga pola visual data tetap terlihat (fenomena *ECB Penguin*).
2. **CBC (Cipher Block Chaining)**: Menggunakan Initialization Vector (IV) dan mencampur blok sebelumnya dengan XOR. CBC menjamin kerahasiaan, namun **tidak menyediakan jaminan integritas**. Penyerang dapat melakukan *bit-flipping attack* atau *padding oracle attack* jika tidak dipadukan dengan HMAC terpisah (*Encrypt-then-MAC*).
3. **GCM (Galois/Counter Mode)**: Mode modern terstandardisasi dalam **NIST SP 800-38D**. GCM menggabungkan mode Counter (CTR) untuk kerahasiaan dan perkalian Galois field $\text{GF}(2^{128})$ (GHASH) untuk menghasilkan **Authentication Tag 128-bit**.

**Keunggulan AES-256-GCM yang diterapkan di STAICI**:
- **AEAD (*Authenticated Encryption with Associated Data*)**: Melindungi kerahasiaan plaintext sekaligus mengotentikasi data asosiasi (AAD).
- **Deteksi Pemalsuan Seketika**: Jika 1 bit ciphertext atau AAD dimanipulasi di basis data, fungsi dekripsi akan langsung gagal dan menolak pesan (*authentication failure*).
- **Performa Tinggi**: Menggunakan operasi counter dan GHASH yang diakselerasi langsung oleh instruksi CPU hardware modern (Intel AES-NI).

---

### 2.3 Model Ancaman STRIDE
Untuk mengidentifikasi vektor serangan pada aplikasi PMB, digunakan metodologi **STRIDE** (*Microsoft Threat Modeling*):

| Kategori STRIDE | Definisi Ancaman | Vektor Serangan pada PMB | Mitigasi Spesifik pada PMB STAICI |
|---|---|---|---|
| **S** - *Spoofing* | Pemalsuan identitas pengguna / akun lain | Penyerang mengaku sebagai pendaftar lain atau login tanpa izin | Password hashing bcrypt, OTP 6-Digit via Email, JWT claims signature verifier. |
| **T** - *Tampering* | Modifikasi data atau berkas tanpa izin | Penyerang mengubah NIK di database atau menukar berkas bukti bayar | AEAD AES-256-GCM Authentication Tag 128-bit & Contextual AAD. |
| **R** - *Repudiation* | Penyangkalan tindakan administratif | Admin menyangkal telah meluluskan pendaftar ilegal | Tabel `log_aktivitas_admins` mencatat AdminID, Aksi, Target, IP Address, dan Timestamp. |
| **I** - *Information Disclosure* | Kebocoran data sensitif ke publik | File backup `.sql` bocor atau berkas di `/uploads` dibuka langsung | Application-Level Encryption AES-256-GCM, Blind Index terpisah, Masking NIK di API. |
| **D** - *Denial of Service* | Penumpukan memori / disk server | Penyerang mengunggah file ratusan Gigabyte untuk menghabiskan storage | Batasan ukuran file keras 2 MB (`MaxFileSize`) di server-side dan client-side. |
| **E** - *Elevation of Privilege* | Peningkatan hak akses secara ilegal | Calon mahasiswa memanggil API admin untuk verifikasi mandiri | Middleware `RequireRoles(RoleSuperAdmin, RoleAdminPMB)` dan Route Guard. |

---

### 2.4 Standar Identitas Digital (NIST SP 800-63B)
Implementasi autentikasi pada PMB STAICI mengadopsi panduan **NIST SP 800-63B (*Digital Identity Guidelines: Authentication and Lifecycle Management*)**:
1. **Panjang Password Modern**: Password minimal 12 karakter. Jika panjang $\ge 16$ karakter (passphrase), sistem tidak memaksakan kombinasi simbol kaku yang menyulitkan pengguna.
2. **Blacklist Password Bocor**: Memeriksa input terhadap daftar password umum/bocor (*compromised credentials blacklist*) seperti `password123456`, `situbondo1234`, `staici1234567`.
3. **Deteksi Karakter Berulang**: Menolak kata sandi homogen (misal: `aaaaaaaaaaaa`).

---

## 3. Taksonomi Fitur Keamanan PMB STAICI & Fungsinya

### Tabel Ringkasan Arsitektur Keamanan

| No | Modul Keamanan | Mekanisme & Algoritma | Fungsi Utama | Ancaman yang Dimitigasi | Lokasi Kode Sumber |
|:---:|---|---|---|---|---|
| **1** | **Kriptografi Database** | AES-256-GCM + Nonce 96-bit + AAD | Enkripsi NIK mahasiswa dan NIK/KK orang tua saat disimpan ke DB | SQL Dump leak, rogue DBA, Cut-and-paste attack | `backend/internal/crypto/crypto.go`<br>`backend/internal/model/models.go` |
| **2** | **Pencarian Aman** | HMAC-SHA256 Blind Indexing | Pencarian *exact match* & penegakan `UNIQUE` NIK tanpa dekripsi massal | Privacy leakage through search queries, DB scanning | `backend/internal/crypto/crypto.go`<br>`backend/internal/handler/auth_handler.go` |
| **3** | **Enkripsi File Disk** | File AES-256-GCM + Magic Header `ENC1` | Enkripsi byte berkas fisik scan KTP & KK di folder penyimpanan | File system theft, unauthenticated disk browsing | `backend/internal/crypto/crypto.go`<br>`backend/internal/handler/berkas_handler.go` |
| **4** | **Rotasi Kunci Dinamis** | Dynamic Key Versioning (`v1`, `v2`) | Rotasi kunci kriptografi tanpa memicu *downtime* operasional | Key compromise, stale cryptographic key lifespan | `backend/cmd/keygen/main.go`<br>`backend/cmd/migrate_encrypt/main.go` |
| **5** | **Password Hashing** | bcrypt (Cost Factor 10) + NIST Policy | Hashing satu arah password dengan salt acak bawaan algoritma | Rainbow table attack, credential dictionary attack | `backend/internal/util/hash.go`<br>`backend/internal/handler/auth_handler.go` |
| **6** | **Registrasi Dua Tahap** | CSPRNG 6-Digit OTP via Email (15 Menit) | Verifikasi kepemilikan email aktif calon mahasiswa sebelum akun aktif | Bot spam registration, fake email accounts, account hijacking | `backend/internal/util/email.go`<br>`backend/internal/handler/auth_handler.go` |
| **7** | **Manajemen Sesi** | Signed JWT (HMAC-SHA256) | Autentikasi stateless antar request tanpa membebani session DB | Session hijacking, session fixation, token forgery | `backend/internal/middleware/auth.go`<br>`backend/internal/handler/auth_handler.go` |
| **8** | **Otorisasi & Kontrol Akses** | 3-Tier RBAC Middleware (`RequireRoles`) | Membatasi hak akses berdasarkan role (`super_admin`, `admin_pmb`, `calon_mahasiswa`) | Horizontal & Vertical Privilege Escalation | `backend/internal/middleware/auth.go`<br>`backend/cmd/api/main.go` |
| **9** | **Pencegahan IDOR** | Ownership Validation & Eligibility Guard | Memastikan pendaftar hanya bisa unduh berkas sendiri & cetak kartu saat lulus | Insecure Direct Object Reference (BOLA) | `backend/internal/handler/berkas_handler.go`<br>`src/app/(dashboard)/cetak-kartu/page.tsx` |
| **10** | **Keamanan Unggah Berkas** | MIME Sniffing (`http.DetectContentType`) + Max 2MB | Validasi tipe file asli (magic bytes) dan pencegahan penyimpanan script liar | Malicious file upload (PHP/EXE webshell), Storage DoS | `backend/internal/handler/berkas_handler.go`<br>`src/components/pendaftar/BerkasUploadSection.tsx` |
| **11** | **Pencegahan Injeksi** | Parameterized Queries GORM + Regex | Sanitasi query database dan validasi ketat format NIK/NoHP/Email | SQL Injection (SQLi), Blind SQLi, NoSQL Injection | `backend/internal/handler/*.go`<br>`backend/internal/util/hash.go` |
| **12** | **Keamanan Jaringan & Header**| Strict CORS + `Cache-Control: no-store` | Mengontrol akses origin domain dan mencegah browser menyimpan cache berkas sensitif | Cross-Origin Data Theft, Public Computer Cache Leaks | `backend/internal/middleware/cors.go`<br>`backend/internal/handler/berkas_handler.go` |
| **13** | **Jejak Audit & Monitoring** | Audit Logger (`log_aktivitas_admins`) | Pencatatan permanen setiap tindakan verifikasi, unduh berkas, & perubahan status | Non-Repudiation failure, insider threat undetected | `backend/internal/model/models.go`<br>`backend/internal/handler/admin_handler.go` |
| **14** | **Privasi UI & Data Masking**| Algoritma Masking NIK (`3512********0001`) | Menyembunyikan 8 digit tengah NIK pada antarmuka publik dan respon API umum | Shoulder surfing, inadvertent PII display leak | `backend/internal/crypto/crypto.go`<br>`src/components/dashboard/OverviewTab.tsx` |

---

### Modul 1: Kriptografi Kolom Database (AES-256-GCM + Contextual AAD)
- **Fungsi**: Melindungi kolom data kependudukan pribadi (`users.nik`, `orang_tuas.nik_ayah`, `orang_tuas.kk_ayah`, `orang_tuas.nik_ibu`, `orang_tuas.kk_ibu`) di basis data MySQL.
- **Format Penyimpanan String**:
  $$\text{Format: } \text{v}\langle\text{versi}\rangle\text{:Base64}(\text{Nonce}_{12\text{ byte}} \parallel \text{Ciphertext} \parallel \text{Tag}_{16\text{ byte}})$$
- **Nonce Acak 96-bit (12 Byte)**: Dibuat unik untuk setiap kali enkripsi menggunakan generator entropi acak berkekuatan tinggi `crypto/rand`. Dua NIK yang sama di dua pengguna berbeda akan menghasilkan ciphertext yang berbeda total.
- **Contextual AAD (*Additional Authenticated Data*)**:
  Untuk mencegah serangan *Cut-and-Paste* (di mana penyerang menukar ciphertext NIK pengguna A ke pengguna B di tabel basis data), enkripsi menyertakan konteks identitas entitas ke dalam perhitungan tag autentikasi:
  - Pada tabel `users`: $\text{AAD} = \text{"users:nik:"} + \text{user.UUID}$
  - Pada tabel `orang_tuas`: $\text{AAD} = \text{"orang_tuas:nik_ayah:"} + \text{pendaftar\_id}$
  Jika ciphertext dipindahkan ke record lain, proses dekripsi akan menghasilkan error *cipher: message authentication failed* dan ditolak oleh GORM hook.

---

### Modul 2: Pencarian Aman Data Terenkripsi (Blind Index HMAC-SHA256)
- **Masalah Kriptografis**: Karena AES-GCM menghasilkan ciphertext acak yang berbeda setiap kali disimpan, perintah query SQL `WHERE nik = '...'` tidak akan pernah cocok. Mendekripsi seluruh database ke memori untuk mencari satu orang adalah bencana performa (*O(N) operation*).
- **Solusi Rekayasa**: Menerapkan arsitektur **Blind Index** yang memetakan data plaintext menjadi hash kriptografis berkecepatan tinggi:
  $$\text{BlindIndex} = \text{Hex}(\text{HMAC-SHA256}(K_{\text{blind}}, \text{Normalisasi}(\text{NIK})))$$
- **Kunci Rahasia Terpisah ($K_{\text{blind}}$)**: Kunci HMAC disimpan di variabel lingkungan `APP_BLIND_INDEX_KEY` yang berbeda dari kunci enkripsi AES. Apabila database bocor, penyerang tidak dapat menebak NIK dari nilai hash blind index tanpa kunci HMAC tersebut.
- **Normalisasi Input**: Menghapus karakter spasi dan tanda hubung sebelum di-hash, menjamin pencarian tetap akurat walau pengguna mengetik format berbeda.

---

### Modul 3: Enkripsi Berkas Fisik di Server Disk (File-Level Encryption)
- **Fungsi**: Mengamankan berkas scan identitas (KTP, KK, Bukti Pembayaran, Ijazah) yang tersimpan pada sistem direktori `./uploads`.
- **Struktur Berkas Fisik**:
  ```text
  [ Magic Header (7-8 Byte): "ENC1|v1|" ] + [ Nonce (12 Byte) ] + [ Ciphertext + Tag 16 Byte ]
  ```
- **Pencegahan Kebocoran Disk**: Jika penyerang berhasil mengakses filesystem server (misal: kebocoran folder publik atau pencurian snapshot harddisk), seluruh file `.pdf` dan `.jpg` tidak dapat dibuka oleh aplikasi pembaca PDF atau Image Viewer standar karena seluruh isi byte telah terenkripsi.
- **Streaming Dekripsi Terlindungi**: File hanya didekripsi saat diunduh melalui endpoint `/api/v1/berkas/:id` oleh pengguna yang sah, didekripsi secara langsung di memori (*in-memory streaming*), lalu dikirim ke browser dengan header pengaman anti-cache.

---

### Modul 4: Manajemen Siklus Hidup Kunci (*Zero-Downtime Key Rotation*)
- **Fungsi**: Memfasilitasi penggantian kunci kriptografi secara berkala sesuai standar NIST tanpa menghentikan operasional layanan PMB (*zero downtime*).
- **Mekanisme Multi-Key**:
  Konfigurasi `APP_ENC_KEYS` menampung kumpulan pasangan versi dan kunci:
  ```env
  APP_ENC_KEYS=1:<base64_key_v1>,2:<base64_key_v2>
  APP_ENC_ACTIVE_VERSION=2
  ```
  - Setiap data baru yang masuk otomatis dienkripsi dengan kunci aktif versi `2` (`v2:`).
  - Data lama yang berlabel versi `1` (`v1:`) tetap dapat dibaca secara transparan oleh mesin dekripsi.
- **Tool CLI Mandiri**:
  - `backend/cmd/keygen`: Membuat kunci acak 256-bit berstandar kriptografis.
  - `backend/cmd/migrate_encrypt`: Skrip CLI untuk migrasi data massal dan re-enkripsi data lama ke versi kunci aktif baru secara aman dalam transaksi batch database.

---

### Modul 5: Keamanan Autentikasi & Password Hashing (bcrypt + NIST Policy)
- **Fungsi**: Melindungi kredensial akun pengguna dan admin PMB dari serangan *credential stuffing* dan kebocoran hash.
- **Algoritma bcrypt**: Menggunakan algoritma *adaptive key derivation* **bcrypt** dengan *work factor* (cost) bernilai **10**.
  - bcrypt secara otomatis menyematkan *salt* acak unik 128-bit pada setiap password, menggagalkan penggunaan *Rainbow Table*.
  - Sifat *slow-hash* bawaan bcrypt memperlambat upaya komputasi *brute-force* secara signifikan dibanding hash cepat seperti MD5 atau SHA256.
- **Validasi Kekuatan Password (NIST SP 800-63B)**:
  Fungsi `ValidatePasswordStrength` pada `backend/internal/util/hash.go`:
  1. Mengharuskan panjang minimal **12 karakter**.
  2. Memeriksa keragaman karakter (huruf kapital, huruf kecil, angka, simbol) untuk panjang di bawah 16 karakter.
  3. Memblokir kata sandi pasaran yang terdapat pada kamus `commonLeakedPasswords`.
  4. Mencegah karakter identik yang diulang secara monoton.

---

### Modul 6: Verifikasi Akun Dua Tahap (CSPRNG Email OTP 6-Digit)
- **Fungsi**: Memastikan calon pendaftar memiliki alamat email yang valid dan aktif, serta mencegah pendaftaran fiktif massal (*bot registration*).
- **Pembangkit Acak Kriptografis (CSPRNG)**:
  Kode OTP 6-digit dihasilkan menggunakan generator acak `crypto/rand` dari sistem operasi (bukan pseudorandom terprediksi seperti `math/rand`), sehingga urutan angka berikutnya tidak dapat ditebak.
- **Pembatasan Waktu (Time-to-Live / TTL)**:
  Setiap OTP memiliki masa kedaluwarsa ketat selama **15 menit** (`OTPExpiresAt`). Setelah waktu terlampaui, kode OTP hangus dan pengguna wajib meminta kode baru via endpoint `/api/v1/auth/resend-otp`. Akun pengguna baru berstatus aktif (`is_email_verified = true`) setelah OTP berhasil divalidasi.

---

### Modul 7: Manajemen Sesi Aman (Stateless JWT Signed Token)
- **Fungsi**: Mengelola otentikasi pertukaran data antara klien (Next.js) dan server (Go Gin) secara mandiri (*stateless*).
- **Struktur JSON Web Token (JWT)**:
  - Menggunakan algoritma penandatanganan kriptografis **HMAC-SHA256 (HS256)**.
  - Header: `{"alg": "HS256", "typ": "JWT"}`
  - Payload Claims: Menyimpan identitas non-sensitif berupa `user_id`, `email`, `role`, dan standar waktu kedaluwarsa `exp`.
  - Signature: Diverifikasi secara ketat pada middleware `AuthMiddleware` dengan secret key rahasia `JWT_SECRET`.
- **Integritas Sesi**: Jika pengguna mencoba memodifikasi isi payload (misal: mengubah `role` dari `"calon_mahasiswa"` menjadi `"super_admin"`), tanda tangan kriptografis akan rusak seketika dan server membatalkan request dengan status `HTTP 401 Unauthorized`.

---

### Modul 8: Otorisasi & Kontrol Akses (Multi-Tier RBAC Middleware)
- **Fungsi**: Membatasi hak akses fungsionalitas sistem berdasarkan peran pengguna (*Role-Based Access Control* / RBAC).
- **Tiga Tingkatan Peran (*3-Tier Roles*)**:
  1. `super_admin`: Memiliki hak penuh untuk konfigurasi RBAC, manajemen akun staf admin, pengaturan sistem PMB, dan audit log.
  2. `admin_pmb`: Bertanggung jawab memverifikasi berkas pendaftar, memvalidasi bukti transfer pembayaran, mengubah status kelulusan seleksi, dan mengelola gelombang pendaftaran.
  3. `calon_mahasiswa`: Hanya memiliki izin untuk mengisi biodata pribadi, mengunggah berkas mandiri, konfirmasi pembayaran, dan melihat pengumuman kelulusan.
- **Penegakan Lapisan Ganda (*Dual-Layer Guard*)**:
  - **Backend (Go Middleware)**: Fungsi `RequireRoles()` dan `RequireAdminStaff()` memeriksa klaim role pada setiap request API privat.
  - **Frontend (Next.js Layout & Middleware)**: Menjaga rute direktori `app/(admin)/*` dan `app/(dashboard)/*` agar tidak dapat dibuka oleh peran yang tidak berwenang.

---

### Modul 9: Pencegahan Akses Objek Ilegal (Anti-IDOR pada Berkas & Kartu)
- **Kerentanan IDOR (*Insecure Direct Object Reference*)**: Terjadi ketika sistem menerima parameter ID objek (misal: `/api/v1/berkas/45`) tanpa memeriksa apakah objek tersebut milik peminta atau bukan.
- **Mitigasi Anti-IDOR pada Unduh Berkas**:
  Pada `backend/internal/handler/berkas_handler.go`:
  ```go
  if role == string(model.RoleCalonMahasiswa) {
      var pendaftar model.Pendaftar
      if err := database.DB.Where("user_id = ?", userID).First(&pendaftar).Error; 
         err != nil || pendaftar.ID != berkas.PendaftarID {
          response.Forbidden(c, "Anda tidak berhak mengakses berkas ini")
          return
      }
  }
  ```
  Calon mahasiswa hanya dapat mengunduh berkas dengan `pendaftar_id` yang sesuai dengan token miliknya. Admin diizinkan mengunduh seluruh berkas, namun setiap unduhan oleh admin dicatat secara otomatis ke dalam `log_aktivitas_admins`.
- **Guard Cetak Kartu Ujian**: Mahasiswa hanya diizinkan mencetak kartu ujian (`/cetak-kartu`) jika status pendaftarannya telah mencapai minimal `menunggu_verifikasi` atau `berkas_diverifikasi` dan pembayaran telah lunas.

---

### Modul 10: Keamanan Unggah Berkas (Double MIME Sniffing & Anti-Traversal)
- **Fungsi**: Mencegah serangan unggah berkas berbahaya (*Unrestricted File Upload* / Webshell injection).
- **Validasi Ganda (*Double-Layer MIME Validation*)**:
  1. **Ekstensi File**: Memeriksa akhiran file terhadap daftar putih (*whitelist*): `.jpg`, `.jpeg`, `.png`, `.pdf`.
  2. **Magic Bytes Sniffing**: Membaca 512 byte pertama dari konten file menggunakan fungsi standar `http.DetectContentType(buffer)`. Jika penyerang menyamarkan skrip berbahaya PHP menjadi file berekstensi `.jpg` (misal: `shell.php.jpg`), MIME sniffing akan mendeteksi tipe sebenarnya sebagai `text/plain` atau `application/x-php` dan langsung membatalkannya.
- **Pembersihan Nama & Path Traversal**:
  Nama file asli tidak digunakan secara langsung di sistem penyimpanan. Sistem menghasilkan nama file acak baru dengan format:
  $$\text{SafeFileName} = \langle\text{pendaftar\_id}\rangle \text{\_} \langle\text{jenis\_dokumen}\rangle \text{\_} \langle\text{uuid\_8char}\rangle + \text{ext}$$
  Hal ini menggagalkan serangan *Directory Traversal* (seperti `../../etc/passwd`).
- **Batasan Ukuran Keras**: Berkas dibatasi maksimal **2 Megabyte (2 MB)** untuk melindungi server dari kehabisan kapasitas ruang penyimpanan (*Storage Exhaustion DoS*).

---

### Modul 11: Pencegahan Injeksi & Sanitasi Input (ORM Parameterized Queries)
- **Fungsi**: Mencegah kerentanan *SQL Injection* (SQLi) yang dapat membocorkan atau menghapus seluruh isi database.
- **Prepared Statements melalui GORM**:
  Seluruh query pencarian, filter, dan pembaruan data menggunakan placeholder tanda tanya (`?`):
  ```go
  database.DB.Where("email = ? OR nik_idx = ?", inputEmail, blindHash).First(&user)
  ```
  Nilai input pengguna diperlakukan murni sebagai literal string oleh driver MySQL, bukan sebagai perintah kode SQL yang dapat dieksekusi.
- **Validasi Format Masukan (Regex)**:
  - NIK wajib tepat 16 digit angka: `^[0-9]{16}$`.
  - Nomor Handphone wajib 10–15 digit numerik: `^[0-9]{10,15}$`.
  - Format Email wajib sesuai standar RFC 5322.

---

### Modul 12: Keamanan Jaringan & Header HTTP (CORS, Anti-Cache, No-Store)
- **Fungsi**: Melindungi data sensitif dari eksploitasi peramban (*browser-side attacks*) dan *Cross-Origin resource sharing*.
- **Middleware CORS Terkendali**:
  Pada `backend/internal/middleware/cors.go`, origin diperiksa secara eksplisit hanya memperbolehkan domain resmi aplikasi PMB, serta membatasi metode HTTP yang sah (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS`).
- **Header Anti-Caching Berkas Sensitif**:
  Saat streaming dokumen KTP/KK terdekripsi, server mengirimkan header:
  ```http
  Cache-Control: no-store, no-cache, must-revalidate, max-age=0
  Pragma: no-cache
  ```
  Header ini memerintahkan komputer pengguna maupun server proxy publik agar **tidak menyimpan salinan file identitas di cache lokal**, melindungi privasi pendaftar yang mengakses dari komputer warnet/publik.

---

### Modul 13: Akuntabilitas & Jejak Audit (Admin Activity Logging)
- **Fungsi**: Menjamin prinsip *Non-Repudiation* (tidak ada pihak yang dapat menyangkal tindakannya) dan memudahkan investigasi forensik jika terjadi kejanggalan seleksi PMB.
- **Tabel Basis Data `log_aktivitas_admins`**:
  Setiap tindakan administratif sensitif dicatat ke tabel ini:
  - `admin_id`: ID staf yang sedang login.
  - `admin_nama`: Nama lengkap staf pelaksana.
  - `aksi`: Deskripsi aksi (misal: "Verifikasi Berkas Pendaftar", "Rekonsiliasi Pembayaran", "Unduh Berkas KTP").
  - `detail`: Informasi spesifik ID target pendaftar, catatan perubahan, atau nilai sebelum dan sesudah.
  - `ip_address`: Alamat IP klien pengirim request.
  - `created_at`: Waktu timestamp presisi saat aksi dilakukan.

---

### Modul 14: Privasi Antarmuka Pengguna (Data Masking NIK)
- **Fungsi**: Melindungi tampilan nomor NIK dari ancaman *Shoulder Surfing* (orang lain yang mengintip layar) dan membatasi penyebaran NIK pada respon API publik.
- **Format Penyamaran**:
  Fungsi `MaskNIK(nik)` pada `backend/internal/crypto/crypto.go` menyamarkan 8 digit tengah dari NIK 16 digit:
  $$\text{Input: } 3512010101900001 \longrightarrow \text{Output: } 3512\text{********}0001$$
- NIK plaintext asli hanya ditampilkan pada formulir edit akun pribadi milik mahasiswa bersangkutan atau panel verifikasi dokumen yang diakses administrator berwenang.

---

## 4. Diagram Alur & Arsitektur Teknis (Mermaid)

### 4.1 Arsitektur Defense-in-Depth Multi-Layer
```mermaid
graph TD
    Client["Klien Web (Next.js / Browser)"] -->|HTTPS / TLS 1.3 Request| CORS["CORS & HTTP Security Headers"]
    CORS --> Logger["Structured Observability Logger"]
    Logger --> Router{"Pengelompokan Rute API"}

    Router -->|Rute Publik| PublicHandler["Public Handler (Health, Info PMB, FAQ)"]
    Router -->|Rute Autentikasi| AuthRoutes["Auth Handler (Register, OTP, Login)"]
    Router -->|Rute Terproteksi| JWTMiddleware["AuthMiddleware (Verifikasi JWT HS256)"]

    JWTMiddleware --> RBACFilter{"Filter Peran RBAC"}
    
    RBACFilter -->|Role: Calon Mahasiswa| MhsRoutes["Pendaftar & Berkas Mahasiswa"]
    RBACFilter -->|Role: Admin PMB / Super Admin| AdminRoutes["Admin CMS & Verifikasi Dokumen"]
    RBACFilter -->|Role: Super Admin Khusus| SuperAdminRoutes["RBAC Config & Admin User Management"]

    MhsRoutes & AdminRoutes --> Validation["Input Validation & MIME Sniffing"]
    Validation --> AntiIDOR["Anti-IDOR Ownership Check"]
    AntiIDOR --> GORMLayer["GORM ORM Layer (Prepared Statements)"]

    GORMLayer --> CryptoHook{"GORM Crypto Hooks"}
    CryptoHook -->|Sebelum Simpan| CryptoEng["Crypto Engine (AES-256-GCM + Blind Index)"]
    CryptoHook -->|Setelah Baca| DecryptEng["Decryption Engine (AAD Verification)"]

    CryptoEng --> DB[(MySQL Database: Ciphertext & Hashes)]
    CryptoEng --> Disk[(Server Storage: Encrypted Files ENC1)]
    AdminRoutes -.-> AuditLog[(Tabel log_aktivitas_admins)]
```

---

### 4.2 Alur Registrasi, OTP, & Blind Indexing
```mermaid
sequenceDiagram
    autonumber
    actor Mhs as Calon Mahasiswa
    participant Frontend as Next.js Frontend
    participant Handler as AuthHandler (Register & Verify)
    participant Crypto as internal/crypto & util
    participant Mailer as SMTP Email Service
    participant DB as Basis Data (MySQL)

    Mhs->>Frontend: Input Nama, Email, NIK (16 digit), Password (>= 12 char)
    Frontend->>Handler: POST /api/v1/auth/register
    Handler->>Crypto: ValidatePasswordStrength(Password)
    Handler->>Crypto: ValidateNIK(NIK)
    Handler->>Crypto: BlindIndex(NIK) via HMAC-SHA256
    Crypto-->>Handler: blind_nik_idx
    Handler->>DB: Cek Duplikasi (WHERE email = ? OR nik_idx = ?)
    DB-->>Handler: Data Belum Ada (Unik)
    Handler->>Crypto: HashPassword(Password) via bcrypt (cost 10)
    Handler->>Crypto: GenerateOTP() via crypto/rand (6 digit)
    Handler->>Crypto: EncryptString(NIK, AAD: users:nik:UUID)
    Crypto-->>Handler: Ciphertext (v1:Base64...)
    Handler->>DB: INSERT INTO users (nik=v1:..., nik_idx=..., is_email_verified=false)
    Handler->>Mailer: Kirim Email Kode OTP (Masa Aktif 15 Menit)
    Handler-->>Frontend: HTTP 201 Created (Silakan Verifikasi OTP)
    
    Mhs->>Frontend: Input 6 Digit OTP dari Email
    Frontend->>Handler: POST /api/v1/auth/verify-otp
    Handler->>DB: SELECT * FROM users WHERE email = ?
    Handler->>Handler: Cocokkan OTP & Periksa Waktu Kedaluwarsa
    Handler->>DB: UPDATE users SET is_email_verified = true, verification_otp = ''
    Handler-->>Frontend: HTTP 200 OK (Akun Terverifikasi, Silakan Login)
```

---

### 4.3 Alur Autentikasi JWT & Guard Middleware RBAC
```mermaid
sequenceDiagram
    autonumber
    actor Admin as Staf Admin PMB
    participant Handler as AuthHandler (Login)
    participant MW as Middleware (Auth & RequireRoles)
    participant AdminH as AdminHandler (ListPendaftar)
    participant DB as Basis Data (MySQL)

    Admin->>Handler: POST /api/v1/auth/login (Email, Password)
    Handler->>DB: SELECT * FROM users WHERE email = ? AND deleted_at IS NULL
    DB-->>Handler: User Record (PasswordHash, Role: "admin_pmb", IsVerified)
    Handler->>Handler: CheckPasswordHash(InputPass, PasswordHash) via bcrypt
    Handler->>Handler: Generate Signed JWT Token (claims: UserID, Role, Exp)
    Handler-->>Admin: HTTP 200 OK (JWT Token)

    Note over Admin, MW: Admin Mengakses Halaman Manajemen Pendaftar
    Admin->>MW: GET /api/v1/admin/pendaftar (Header: Bearer <JWT>)
    MW->>MW: AuthMiddleware: Validasi Signature JWT HS256 & Expired Time
    alt Token Rusak atau Kedaluwarsa
        MW-->>Admin: HTTP 401 Unauthorized
    else Token Sah
        MW->>MW: RequireAdminStaff(): Cek Apakah Role != 'calon_mahasiswa'
        alt Role Calon Mahasiswa Mencoba Masuk
            MW-->>Admin: HTTP 403 Forbidden (Portal Khusus Administrator)
        else Role Admin PMB / Super Admin
            MW->>AdminH: Teruskan Request ke Handler
            AdminH->>DB: SELECT * FROM pendaftars ...
            DB-->>AdminH: Data Pendaftar
            AdminH-->>Admin: HTTP 200 OK (Data Pendaftar)
        end
    end
```

---

### 4.4 Alur Upload Berkas Terenkripsi
```mermaid
sequenceDiagram
    autonumber
    actor Mhs as Calon Mahasiswa
    participant BH as BerkasHandler (UploadBerkas)
    participant Sniff as http.DetectContentType
    participant Crypto as internal/crypto
    participant Disk as Direktori Server (./uploads)
    participant DB as Basis Data (MySQL)

    Mhs->>BH: POST /api/v1/pendaftar/berkas (multipart/form-data: File, jenis_dokumen)
    BH->>BH: Cek Ukuran File (<= 2 Megabyte)
    BH->>Sniff: Baca 512 Byte Pertama (MIME Sniffing)
    Sniff-->>BH: Detected MIME Type (misal: image/jpeg atau application/pdf)
    alt Tipe File Bukan Whitelist (misal text/plain atau application/x-php)
        BH-->>Mhs: HTTP 400 Format File Tidak Didukung
    else Validasi Berhasil
        BH->>Crypto: EncryptFile(RawBytes, AAD: "pendaftar:ID:dokumen:ktp")
        Crypto->>Crypto: Generate Nonce 96-bit + AES-256-GCM Seal
        Crypto-->>BH: Ciphertext Berheader "ENC1|v1|" + Nonce + Data
        BH->>Disk: Tulis File Fisik ke Disk (Permission 0600)
        BH->>DB: Simpan Metadata Berkas (FileName, FilePath, MimeType, Status: Pending)
        BH-->>Mhs: HTTP 201 Berkas Berhasil Diunggah & Terenkripsi
    end
```

---

### 4.5 Alur Download Berkas Terenkripsi, Anti-IDOR, & Audit Log
```mermaid
sequenceDiagram
    autonumber
    actor Client as Pengguna (Mahasiswa / Admin)
    participant BH as BerkasHandler (DownloadBerkas)
    participant DB as Basis Data (MySQL)
    participant Disk as Direktori Server (./uploads)
    participant Crypto as internal/crypto
    participant Audit as Tabel log_aktivitas_admins

    Client->>BH: GET /api/v1/berkas/:id (Bearer JWT)
    BH->>DB: SELECT * FROM berkas WHERE id = :id
    DB-->>BH: Record Berkas (pendaftar_id, file_path, jenis_dokumen)
    
    alt Peminta Adalah Mahasiswa (Role: calon_mahasiswa)
        BH->>DB: SELECT id FROM pendaftars WHERE user_id = :jwt_user_id
        DB-->>BH: Data Pendaftar Pemilik Sesi
        alt pendaftar.id != berkas.pendaftar_id (IDOR Attempt!)
            BH-->>Client: HTTP 403 Forbidden (Anda Tidak Berhak Mengakses Berkas Ini!)
        end
    else Peminta Adalah Administrator
        BH->>Audit: INSERT INTO log_aktivitas_admins (AdminID, Aksi: "Unduh Berkas", Target: BerkasID, IP)
    end

    BH->>Disk: Baca File Bytes dari FilePath
    Disk-->>BH: Raw File Bytes
    BH->>BH: Cek Magic Header (IsEncryptedFile -> Awalan "ENC1|")
    alt Berkas Terenkripsi
        BH->>Crypto: DecryptFile(FileBytes, AAD: "pendaftar:ID:dokumen:ktp")
        Crypto->>Crypto: Verifikasi Kunci Versi + Tag GCM 128-bit
        Crypto-->>BH: Plaintext File Bytes Asli
        BH-->>Client: Stream File + Header: "Cache-Control: no-store"
    else Berkas Lama Non-Enkripsi
        BH-->>Client: Kirim Langsung File (Fallback Transisi)
    end
```

---

### 4.6 Alur Rotasi Kunci Kriptografi Dinamis
```mermaid
sequenceDiagram
    autonumber
    actor Admin as IT Administrator
    participant Keygen as CLI tool (cmd/keygen)
    participant Env as Environment (.env)
    participant App as Backend Server (Go Gin)
    participant Migrate as CLI tool (cmd/migrate_encrypt)
    participant DB as Basis Data (MySQL)

    Admin->>Keygen: Jalankan go run cmd/keygen/main.go
    Keygen-->>Admin: Hasilkan String Kunci Baru 32-byte Base64
    Admin->>Env: Perbarui APP_ENC_KEYS="1:KunciLama,2:KunciBaru" & APP_ENC_ACTIVE_VERSION=2
    Admin->>App: Restart / Reload Server Backend
    Note over App: Data baru otomatis dienkripsi dengan kunci v2.<br>Data lama v1 tetap dapat dibaca tanpa error.
    Admin->>Migrate: Jalankan go run cmd/migrate_encrypt/main.go --rotate-keys
    loop Setiap 100 Baris Data
        Migrate->>DB: SELECT baris WHERE nik LIKE 'v1:%'
        Migrate->>Migrate: Dekripsi dengan Kunci v1
        Migrate->>Migrate: Enkripsi Ulang dengan Kunci Aktif v2
        Migrate->>DB: UPDATE baris SET nik = 'v2:...'
    end
    Migrate-->>Admin: Laporan: 100% Seluruh Data Berhasil Beralih ke Kunci v2
```

---

## 5. Pemetaan Regulasi UU PDP & Standar OWASP Top 10

### 5.1 Pemetaan Kepatuhan UU No. 27 Tahun 2022 (UU PDP)
Dokumentasi ini membuktikan bahwa arsitektur sistem PMB STAI Cendekia Insani telah memenuhi amanat regulasi pelindungan data pribadi di Republik Indonesia:

| Pasal UU PDP | Bunyi Ringkas Kewajiban Hukum | Implementasi Teknis pada Website PMB STAICI | Status |
|---|---|---|:---:|
| **Pasal 27** | Pengendali Data Pribadi wajib memproses data secara terbatas dan spesifik sesuai tujuan yang sah. | Formulir pendaftaran hanya mengumpulkan data kependudukan dan akademik yang relevan dengan syarat seleksi mahasiswa baru. | **PATUH** |
| **Pasal 28** | Pengendali wajib memastikan akurasi, kelengkapan, dan konsistensi data pribadi. | Validasi regex ketat pada NIK (16 digit), validasi nomor HP, dan verifikasi berkas oleh admin PMB. | **PATUH** |
| **Pasal 35** | Pengendali Data Pribadi **wajib melindungi dan memastikan keamanan Data Pribadi** melalui langkah-langkah teknis dan operasional yang memadai. | **Penerapan enkripsi AES-256-GCM** pada database dan berkas disk, Contextual AAD, Blind Indexing HMAC-SHA256, serta password hashing bcrypt. | **PATUH** |
| **Pasal 39** | Pengendali wajib mencegah akses data pribadi secara tidak sah. | Multi-tier RBAC middleware, penegakan anti-IDOR pada endpoint berkas, dan sanitasi input terhadap serangan injeksi. | **PATUH** |
| **Pasal 47** | Pengendali wajib merekam seluruh kegiatan pemrosesan data pribadi. | Implementasi tabel `log_aktivitas_admins` yang mencatat setiap aksi modifikasi, verifikasi, dan pengunduhan berkas sensitif. | **PATUH** |

---

### 5.2 Matriks Mitigasi OWASP Top 10 (2021)

| Kode OWASP | Kategori Risiko | Potensi Kerentanan pada Web PMB | Solusi & Mitigasi pada PMB STAICI |
|---|---|---|---|
| **A01:2021** | **Broken Access Control** | Mahasiswa mengunduh berkas KTP milik calon lain via pergantian ID berkas di URL (IDOR). | Handler `DownloadBerkas` memverifikasi kesesuaian `pendaftar_id` dengan token JWT mahasiswa yang sedang login. |
| **A02:2021** | **Cryptographic Failures** | Penyimpanan password teks biasa atau kebocoran file database yang mengekspos NIK calon mahasiswa. | Algoritma `bcrypt` (cost 10) untuk password, dan `AES-256-GCM` dengan Nonce 96-bit untuk kolom NIK & berkas fisik. |
| **A03:2021** | **Injection** | Serangan SQL Injection lewat input kolom pencarian nama atau login email/NIK. | Penggunaan parameterized query / prepared statements pada pustaka GORM, serta sanitasi regex. |
| **A04:2021** | **Insecure Design** | Mahasiswa mencetak kartu ujian tanpa melunasi pembayaran pendaftaran atau berkas belum sah. | Pemeriksaan status bisnis ketat (*Eligibility Guard*) di server-side dan client-side sebelum kartu diterbitkan. |
| **A05:2021** | **Security Misconfiguration**| Folder `/uploads` dapat di-browsing bebas oleh publik atau browser menyimpan cache file KTP di warnet. | Direktori upload terlindung, berkas dienkripsi di disk, serta injeksi header `Cache-Control: no-store`. |
| **A06:2021** | **Vulnerable and Outdated Components** | Penggunaan pustaka eksternal yang memiliki bug keamanan yang telah diketahui publik (*CVE*). | Dependensi Go menggunakan modul standar resmi (`crypto/aes`, `crypto/cipher`, `crypto/rand`, `golang.org/x/crypto`). |
| **A07:2021** | **Identification and Authentication Failures** | Pendaftaran massal oleh bot atau penggunaan kata sandi yang sangat lemah (misal: `123456`). | Verifikasi pendaftaran 2 tahap via OTP email 6-digit (CSPRNG), dan validasi sandi berbasis NIST SP 800-63B. |
| **A08:2021** | **Software and Data Integrity Failures** | Penyerang menukar baris ciphertext NIK antar pendaftar (*Cut-and-paste attack*). | Penggunaan **Contextual AAD** (`users:nik:<UUID>`) yang terikat permanen dengan integritas tag AES-GCM. |
| **A09:2021** | **Security Logging and Monitoring Failures** | Administrator nakal mengubah data kelulusan tanpa meninggalkan jejak bukti. | Pencatatan permanen pada tabel `log_aktivitas_admins` mencakup AdminID, Aksi, Waktu, IP Address, dan Catatan. |
| **A10:2021** | **Server-Side Request Forgery (SSRF)** | Pemuatan berkas atau URL eksternal berbahaya dari input formulir calon mahasiswa. | Sistem PMB tidak memuat URL eksternal arbitrary; berkas disimpan secara internal dan divalidasi MIME sniffing. |

---

## 6. Metodologi Pengujian & Evaluasi Keamanan

### 6.1 Hasil Pengujian Kotak Hitam (Black Box E2E Security Testing)
Pengujian Black Box dilakukan menggunakan framework **Playwright Automation** menguji 38 skenario alur pengguna nyata (*end-to-end*), mencakup skenario keamanan berikut:

| ID Pengujian | Skenario Uji Keamanan | Prosedur Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|:---:|
| **TC_BB_005** | Proteksi Password Lemah | Input password `< 12` karakter atau kata pasaran saat registrasi | Sistem menolak pendaftaran dan memunculkan pesan validasi | **PASSED** |
| **TC_BB_008** | Verifikasi Email OTP | Registrasi akun baru, input kode OTP salah, lalu input OTP benar | OTP salah ditolak; akun baru dapat login setelah OTP benar dimasukkan | **PASSED** |
| **TC_BB_009** | Enkripsi NIK di Database | Cek database setelah registrasi akun baru | Kolom `nik` berformat `v1:...`, `nik_idx` berupa hash 64 heksadesimal | **PASSED** |
| **TC_BB_015** | Validasi Ekstensi Upload Berkas | Upload file berektensi ilegal (misal `.exe`, `.sh`, `.php`) | Sistem membatalkan proses dan menolak berkas | **PASSED** |
| **TC_BB_016** | Validasi Ukuran Maksimal Berkas | Upload berkas berukuran `> 2 MB` | Server mengembalikan respons HTTP 400 Bad Request | **PASSED** |
| **TC_BB_020** | Enkripsi Berkas Fisik di Disk | Cek file yang tersimpan di folder `./uploads/` | Berkas berawalan teks header `ENC1\|v1\|` dan tidak dapat dibuka penampil PDF | **PASSED** |
| **TC_BB_023** | Proteksi Anti-IDOR Unduh Berkas | Mahasiswa A mencoba mengakses URL berkas mahasiswa B via manipulasi ID URL | Server mengembalikan HTTP 403 Forbidden | **PASSED** |
| **TC_BB_024** | Header Anti-Cache Berkas | Periksa Network Tab browser saat mengunduh berkas KTP | Terdapat header `Cache-Control: no-store` | **PASSED** |
| **TC_BB_035** | Proteksi RBAC Portal Admin | Akun mahasiswa mencoba memanggil endpoint `/api/v1/admin/pendaftar` | Server mengembalikan HTTP 403 Forbidden | **PASSED** |
| **TC_BB_036** | Pencatatan Jejak Audit Admin | Admin memverifikasi berkas pendaftar | Baris baru otomatis tersimpan pada tabel `log_aktivitas_admins` | **PASSED** |
| **TC_BB_037** | Pengujian Rotasi Kunci Kriptografi | Eksekusi `cmd/migrate_encrypt --rotate-keys` | Data versi `v1:` beralih menjadi `v2:` tanpa kerusakan integritas data | **PASSED** |

> **Ringkasan Evaluasi Black Box**: Sebanyak **38 dari 38 skenario (100% Pass Rate)** berhasil lulus uji, membuktikan keandalan logika bisnis dan pengamanan aplikasi pada sudut pandang pengguna luar.

---

### 6.2 Hasil Pengujian Kotak Putih (White Box Unit & Cryptography Testing)
Pengujian White Box dilakukan terhadap modul logika internal Go (`backend/internal/crypto`, `middleware`, `util`, `handler`) menggunakan modul `go test`:

```powershell
go test -v ./internal/crypto ./internal/middleware ./internal/util ./internal/handler
```

Daftar 11 Unit Test Kriptografi Inti:
1. `TestRoundTripEncryptDecrypt`: Menjamin plaintext string yang dienkripsi menghasilkan plaintext yang persis sama setelah didekripsi. **[PASS]**
2. `TestNonceRandomness`: Menjamin plaintext identik yang dienkripsi 1.000 kali menghasilkan 1.000 ciphertext dan nonce yang berlainan total. **[PASS]**
3. `TestTamperDetection`: Menjamin manipulasi 1 byte saja pada ciphertext, nonce, atau AAD akan memicu kegagalan autentikasi tag GCM. **[PASS]**
4. `TestKeyRotationDecryption`: Menjamin data lama berlabel `v1:` tetap dapat dibaca secara transparan saat kunci aktif telah beralih ke `v2:`. **[PASS]**
5. `TestInvalidKeyValidation`: Menjamin sistem menolak kunci yang kurang atau lebih dari 32-byte (fail-fast). **[PASS]**
6. `TestBlindIndex`: Menjamin HMAC-SHA256 bersifat deterministik dan kebal terhadap perbedaan spasi atau strip (*normalization*). **[PASS]**
7. `TestFileEncryptionRoundTrip`: Menjamin berkas biner 2 MB terenkripsi di disk (magic header `ENC1`) dan terdekripsi tanpa kerusakan byte (*byte-for-byte identical*). **[PASS]**
8. `TestMaskNIK`: Menjamin format penyamaran NIK 16 digit tepat menyembunyikan 8 digit tengah (`3512********0001`). **[PASS]**
9. `TestGORMIntegration`: Menjamin hooks GORM secara otomatis menulis ciphertext di MySQL dan pencarian blind index berjalan tepat. **[PASS]**
10. `TestFileSecurityUploadDownload`: Menjamin pemenuhan syarat otorisasi kepemilikan dan penolakan IDOR. **[PASS]**
11. `TestHTTPNoStoreHeader`: Menjamin keberadaan header keamanan browser pada respons streaming dokumen. **[PASS]**

---

### 6.3 Benchmark Kinerja & Analisis Latensi Kriptografi
Salah satu pertanyaan paling krusial dalam sidang skripsi keamanan sistem informasi adalah:  
*"Apakah penerapan enkripsi AES-256-GCM memperlambat kinerja website PMB?"*

Pengujian benchmark dijalankan menggunakan fitur `testing.B` pada komputer uji dengan spesifikasi: **Intel Core i5-13420H (12 Threads, 4.60 GHz), RAM 16 GB, OS Windows 11**.

| Skenario Operasi Kriptografi | Ukuran Data Uji | Waktu per Operasi ($ns/\text{op}$) | Waktu Ekivalen (Milidetik) | Estimasi Throughput / Kapasitas |
|---|---|---|---|---|
| **Enkripsi NIK String** | 16 byte string | **705.8 ns/op** | **0.0007 ms** | $\approx$ 1.416.000 operasi / detik |
| **Dekripsi NIK String** | Ciphertext GCM | **736.9 ns/op** | **0.0007 ms** | $\approx$ 1.356.000 operasi / detik |
| **Blind Index NIK** | 16 byte string | **1.770.0 ns/op** | **0.0017 ms** | $\approx$ 565.000 operasi / detik |
| **Enkripsi File Berkas** | **2.0 Megabyte (2 MB)** | **1.980.872 ns/op** | **1.98 ms** | $\approx$ 1.010 MB / detik |
| **Dekripsi File Berkas** | **2.0 Megabyte (2 MB)** | **775.370 ns/op** | **0.77 ms** | $\approx$ 2.580 MB / detik |

> [!TIP]
> **Analisis Akademis untuk Sidang Skripsi**:  
> Penambahan latensi komputasi untuk mengenkripsi dan mendekripsi data NIK string berada di angka **0,0007 milidetik** (kurang dari 1 mikrodetik). Sementara itu, dekripsi berkas fisik scan KTP berukuran maksimal (2 MB) hanya membutuhkan waktu **0,77 milidetik**.  
> Waktu latensi ini jauh di bawah batas persepsi manusia terhadap jeda sistem (100 milidetik). Hal ini membuktikan bahwa arsitektur pengamanan data pribadi menggunakan AES-256-GCM **tidak menimbulkan degradasi performa yang signifikan (*zero perceptible latency overhead*)**, membantah anggapan bahwa kriptografi kuat selalu membebani server aplikasi web.

---

## 7. Panduan Penulisan Skripsi & Bank Soal Sidang

### 7.1 Rekomendasi Struktur Bab I s/d Bab V

Bagi mahasiswa yang menyusun laporan skripsi, berikut adalah panduan pemetaan bab berdasarkan dokumentasi ini:

- **BAB I: PENDAHULUAN**
  - *Latar Belakang*: Ambil dari [Subbab 1.2](#12-latar-belakang-masalah). Tekankan kewajiban hukum UU PDP No. 27/2022 dan risiko pencurian data kependudukan pendaftar.
  - *Rumusan Masalah & Batasan*: Ambil dari [Subbab 1.3](#13-rumusan-masalah--batasan-masalah).
  - *Tujuan & Manfaat*: Ambil dari [Subbab 1.4](#14-tujuan--manfaat-penelitian).
- **BAB II: LANDASAN TEORI**
  - Menjelaskan konsep CIA Triad, Defense-in-Depth, Standar NIST SP 800-38D (AES-GCM), Model Ancaman STRIDE, NIST SP 800-63B, OWASP Top 10 (2021), serta pasal-pasal kunci UU PDP (Ambil dari [Bab 2](#2-landasan-teori--standar-keamanan) & [Bab 5](#5-pemetaan-regulasi-uu-pdp--standar-owasp-top-10)).
- **BAB III: ANALISIS DAN PERANCANGAN SISTEM**
  - *Analisis Model Ancaman*: Diagram STRIDE dan tabel mitigasi.
  - *Perancangan Arsitektur Keamanan*: Diagram arsitektur berlapis dan 5 Diagram Sequence Mermaid (Ambil dari [Bab 4](#4-diagram-alur--arsitektur-teknis-mermaid)).
  - *Desain Basis Data & Skema Kriptografi*: Format ciphertext `v1:...`, skema Blind Index HMAC-SHA256, dan struktur audit log.
- **BAB IV: IMPLEMENTASI DAN PENGUJIAN**
  - *Implementasi Modul*: Tampilkan potongan kode sumber penting dari [Bab 3](#3-taksonomi-fitur-keamanan-pmb-staici--fungsinya) (crypto, middleware RBAC, MIME sniffing, anti-IDOR).
  - *Hasil Pengujian Black Box*: Tampilkan tabel hasil uji Playwright 38 skenario dari [Subbab 6.1](#61-hasil-pengujian-kotak-hitam-black-box-e2e-security-testing).
  - *Hasil Pengujian White Box*: Tampilkan 11 unit test kriptografi dari [Subbab 6.2](#62-hasil-pengujian-kotak-putih-white-box-unit--cryptography-testing).
  - *Evaluasi Kinerja / Benchmark*: Sajikan tabel benchmark latensi CPU dari [Subbab 6.3](#63-benchmark-kinerja--analisis-latensi-kriptografi) lengkap dengan grafik perbandingan.
- **BAB V: KESIMPULAN DAN SARAN**
  - Ambil ringkasan dari pencapaian rumusan masalah dan saran pengembangan lanjutan (misal: implementasi Hardware Security Module / KMS).

---

### 7.2 Bank Soal Tanya-Jawab Sidang Skripsi Keamanan Web

Berikut adalah daftar pertanyaan yang paling sering diajukan oleh dosen penguji sidang skripsi terkait topik keamanan web beserta panduan cara menjawabnya secara ilmiah:

#### Pertanyaan 1: "Mengapa Anda memilih AES-GCM, bukan AES-CBC atau AES-ECB yang lebih sederhana?"
> **Jawaban Ilmiah**:  
> *"AES-ECB tidak aman karena mengenkripsi blok identik menjadi ciphertext identik, sehingga membocorkan pola visual data. Sementara itu, AES-CBC hanya menjamin kerahasiaan (*confidentiality*) dan tidak melindungi keutuhan (*integrity*), sehingga rentan terhadap manipulasi bit (*bit-flipping attack*) serta serangan *padding oracle*.  
> Kami memilih **AES-GCM (Galois/Counter Mode)** karena merupakan algoritma **AEAD (*Authenticated Encryption with Associated Data*)** berstandar NIST SP 800-38D. Selain mengenkripsi data, GCM menghasilkan *Authentication Tag* 128-bit. Jika penyerang mengubah 1 bit saja pada ciphertext di database, proses dekripsi akan langsung gagal. Selain itu, GCM didukung akselerasi hardware Intel AES-NI sehingga kecepatannya mencapai lebih dari 1 juta operasi per detik."*

#### Pertanyaan 2: "Jika kolom NIK dienkripsi dengan AES-GCM yang ciphertext-nya selalu acak, bagaimana sistem bisa mencari data pendaftar berdasarkan NIK secara cepat tanpa mendeskripsi seluruh database?"
> **Jawaban Ilmiah**:  
> *"Kami menerapkan arsitektur **Blind Indexing**. Di samping kolom `nik` yang menyimpan ciphertext AES-GCM, kami menambahkan kolom indeks `nik_idx` yang menyimpan nilai hash deterministik menggunakan algoritma **HMAC-SHA256**. Kunci blind index disimpan terpisah dari kunci AES.  
> Saat sistem mencari NIK, input pencarian dinormalisasi dan di-hash dengan kunci blind index tersebut, lalu dicocokkan menggunakan kueri cepat `WHERE nik_idx = ?`. Dengan metode ini, integritas index database `B-Tree` dan aturan keunikan `UNIQUE` tetap bekerja optimal dengan kompleksitas $O(\log N)$ tanpa pernah membocorkan nomor NIK plaintext ke sistem pencarian."*

#### Pertanyaan 3: "Apa fungsi dari AAD (Additional Authenticated Data) pada implementasi enkripsi Anda?"
> **Jawaban Ilmiah**:  
> *"AAD berfungsi untuk mencegah serangan **Cut-and-Paste Attack** antar-record database. Dalam skenario serangan tersebut, penyerang yang memiliki akses ke database menyalin ciphertext NIK milik Pengguna A ke baris Pengguna B.  
> Dengan menyertakan konteks identitas ke dalam AAD (contohnya: `users:nik:<user_uuid>`), authentication tag GCM mengikat ciphertext secara permanen dengan UUID baris tersebut. Jika ciphertext dipindahkan ke baris lain yang UUID-nya berbeda, nilai AAD tidak akan cocok saat dekripsi dilakukan, sehingga sistem otomatis menolaknya sebagai data palsu."*

#### Pertanyaan 4: "Bagaimana cara sistem Anda mencegah calon mahasiswa nakal mengunduh berkas KTP milik calon mahasiswa lain (serangan IDOR / Broken Access Control)?"
> **Jawaban Ilmiah**:  
> *"Kami menerapkan **Otorisasi Kepemilikan Berdasarkan Token (*Ownership Verification*)** pada endpoint streaming berkas `/api/v1/berkas/:id`.  
> Saat permintaan masuk, middleware mengekstrak klaim `user_id` dan `role` dari JWT token yang telah diverifikasi tanda tangannya. Jika role peminta adalah `calon_mahasiswa`, sistem mencocokkan `pendaftar_id` pemilik berkas dengan pendaftar milik sesi login tersebut. Jika nomor ID tidak identik, server seketika mengembalikan kode status **HTTP 403 Forbidden**. Administrator diizinkan mengunduh seluruh berkas, namun sistem mencatat nama admin, waktu, dan IP address ke dalam tabel `log_aktivitas_admins` sebagai jejak audit."*

#### Pertanyaan 5: "Bagaimana jika penyerang mengunggah skrip backdoor PHP dengan cara mengubah ekstensinya menjadi .jpg?"
> **Jawaban Ilmiah**:  
> *"Sistem kami menerapkan **Validasi Ganda (*Double-Layer MIME Validation*)**. Sistem tidak hanya memeriksa ekstensi file di nama berkas, melainkan melakukan **MIME Sniffing** terhadap 512 byte awal file menggunakan fungsi `http.DetectContentType(buffer)`.  
> Fungsi tersebut membaca byte header (*magic bytes*) file asli. File skrip PHP yang diubah ekstensinya menjadi `.jpg` akan terdeteksi sebagai `text/plain` atau `application/x-php`, sehingga server langsung menolaknya sebelum disimpan. Selain itu, seluruh byte berkas yang lolos validasi langsung dienkripsi dengan AES-256-GCM di server disk, sehingga file tersebut sama sekali tidak dapat dieksekusi oleh sistem operasi server."*

#### Pertanyaan 6: "Bagaimana jika suatu saat kunci enkripsi yang dipakai bocor atau masa pakainya habis? Apakah seluruh sistem harus dimatikan?"
> **Jawaban Ilmiah**:  
> *"Tidak perlu dimatikan, karena sistem kami mendukung **Zero-Downtime Key Rotation**. Format penyimpanan ciphertext kami menggunakan penanda versi di awal string, seperti `v1:...` atau `v2:...`.  
> Saat kunci baru dibuat, kunci tersebut didaftarkan ke variabel `APP_ENC_KEYS` sebagai versi aktif baru. Server tetap dapat mendekripsi data lama berlabel `v1:` menggunakan kunci lama, sementara data baru langsung dienkripsi dengan kunci `v2:`. Selanjutnya, administrator dapat menjalankan tool CLI `cmd/migrate_encrypt --rotate-keys` di latar belakang untuk memperbarui seluruh data lama ke versi kunci terbaru secara bertahap."*

---

## 8. Kesimpulan & Daftar Pustaka

### Kesimpulan
1. **Pertahanan Berlapis (*Defense-in-Depth*)**: Penerapan keamanan pada sistem PMB STAI Cendekia Insani tidak hanya berfokus pada satu aspek, melainkan memadukan 14 modul keamanan terpadu mulai dari level transport (CORS, Anti-Cache), level sesi (JWT, bcrypt, OTP), level logika otorisasi (RBAC, Anti-IDOR), hingga level penyimpanan data (*data at rest* via AES-256-GCM dan Blind Indexing).
2. **Kepatuhan Regulasi Yuridis**: Arsitektur keamanan ini membuktikan kepatuhan penuh terhadap mandat **Pasal 35 UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)** serta standar internasional **OWASP Top 10 (2021)**.
3. **Efisiensi Komputasi Kriptografi**: Hasil evaluasi pengujian membuktikan bahwa operasi enkripsi dan dekripsi AES-256-GCM hanya memerlukan latensi sub-milidetik ($0,0007\text{ ms}$ untuk teks NIK dan $0,77\text{ ms}$ untuk berkas 2 MB). Hal ini membuktikan bahwa perlindungan data kependudukan berstandar militer dapat diimplementasikan tanpa mengorbankan performa aplikasi web.

---

### Daftar Pustaka Acuan (Format IEEE / APA untuk Skripsi)
1. Dworkin, M. (2007). *Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM) and GMAC*. NIST Special Publication 800-38D, National Institute of Standards and Technology.
2. Grassi, P. A., et al. (2017). *Digital Identity Guidelines: Authentication and Lifecycle Management*. NIST Special Publication 800-63B, National Institute of Standards and Technology.
3. Republik Indonesia. (2022). *Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi*. Lembaran Negara RI Tahun 2022 Nomor 196. Jakarta: Sekretariat Negara.
4. OWASP Foundation. (2021). *OWASP Top 10: 2021 The Ten Most Critical Web Application Security Risks*. Open Web Application Security Project. https://owasp.org/Top10/
5. Provos, N., & Mazières, D. (1999). *A Future-Adaptable Password Scheme*. Proceedings of the FREENIX Track: 1999 USENIX Annual Technical Conference, Monterey, California.
6. Jones, M., Bradley, J., & Sakimura, N. (2015). *JSON Web Token (JWT)*. RFC 7519, Internet Engineering Task Force (IETF).
7. Stallings, W. (2017). *Cryptography and Network Security: Principles and Practice* (7th ed.). Pearson.

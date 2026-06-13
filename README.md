# 📚 Sorgum Ledger - Sistem Informasi Akuntansi

> **Tugas Besar Sistem Informasi Akuntansi**  
> Aplikasi pembukuan double-entry berbasis web dengan fitur lengkap untuk mengelola keuangan, persediaan, dan aset tetap perusahaan.

![Tech Stack](https://img.shields.io/badge/React-19.2.6-blue)
![Vite](https://img.shields.io/badge/Vite-8.0.12-purple)
![Supabase](https://img.shields.io/badge/Supabase-2.108.0-green)
![License](https://img.shields.io/badge/License-Academic-orange)

---

## 📖 Deskripsi Projek

**Sorgum Ledger** adalah sistem informasi akuntansi berbasis web yang dirancang khusus untuk memenuhi kebutuhan tugas besar mata kuliah Sistem Informasi Akuntansi. Aplikasi ini mengimplementasikan konsep **double-entry bookkeeping** (pembukuan berpasangan) sesuai standar akuntansi Indonesia dengan fitur-fitur modern.

---

## 🏗️ Arsitektur Sistem

### 1. Arsitektur Aplikasi (3-Tier Architecture)

```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                       │
│  (React 19 + Vite - Single Page Application)                │
│  - Components: Dashboard, Transactions, Reports, etc.        │
│  - State Management: React Hooks (useState, useCallback)     │
│  - UI Framework: Custom CSS + Lucide Icons                   │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTPS/REST API
                        ↓
┌─────────────────────────────────────────────────────────────┐
│                     BUSINESS LOGIC LAYER                     │
│  (Supabase Backend-as-a-Service)                            │
│  - Authentication: JWT Token-based Auth                      │
│  - Authorization: Row Level Security (RLS)                   │
│  - API: Auto-generated REST & GraphQL                        │
│  - Real-time: WebSocket Subscriptions                        │
└───────────────────────┬─────────────────────────────────────┘
                        │ PostgreSQL Protocol
                        ↓
┌─────────────────────────────────────────────────────────────┐
│                       DATA LAYER                             │
│  (PostgreSQL Database - Supabase)                           │
│  - Tables: COA, Transactions, Journal, Inventory, etc.      │
│  - Constraints: Foreign Keys, Check Constraints              │
└─────────────────────────────────────────────────────────────┘
```

### 2. Database Schema

- **companies**: Data perusahaan (multi-tenant)
- **users**: Data pengguna dengan role-based access control
- **coa**: Chart of Accounts / Bagan Akun
- **transactions**: Transaksi keuangan dengan status workflow
- **journal_entries**: Header jurnal umum
- **journal_items**: Detail jurnal (debit/kredit per akun)
- **inventory**: Manajemen stok persediaan
- **fixed_assets**: Aset tetap
- **depreciation_records**: Riwayat penyusutan aset
- **closing_periods**: Tutup buku periodik
- **audit_logs**: Audit trail aktivitas pengguna
- **company_settings**: Pengaturan perusahaan

### 3. Teknologi Stack

| Layer          | Teknologi      | Versi   | Fungsi                                  |
|----------------|----------------|---------|-----------------------------------------|
| **Frontend**   | React          | 19.2.6  | UI Framework untuk SPA                  |
|                | Vite           | 8.0.12  | Build tool & dev server                 |
|                | Lucide React   | 1.17.0  | Icon library                            |
|                | CSS3           | -       | Styling & responsive design             |
| **Backend**    | Supabase       | 2.108.0 | BaaS (Backend as a Service)             |
|                | PostgreSQL     | 15+     | Relational database                     |

---

## 🎯 Fitur-Fitur Sistem

### 1. 💰 Manajemen Transaksi
- **Pencatatan Transaksi** dengan kategori akun dari Chart of Accounts
- **Workflow Approval**: Draft → Pending → Approved → Posted
- **Validasi Period Lock**: Tidak bisa edit transaksi pada periode yang sudah ditutup
- **Import Excel**: Import transaksi dari file Excel dengan format standar
- **Status Indikator**: Visual badge untuk setiap status transaksi

### 2. 📒 Jurnal Umum & Buku Besar
- **Auto-Generate Journal Entries** saat transaksi diposting
- **Double-Entry Validation**: Total Debit harus sama dengan Total Credit
- **Drill-Down Details**: Lihat detail journal items per entry
- **Filter by Date Range & Account**: Pencarian fleksibel
- **Balance Calculation**: Saldo real-time per akun

### 3. 📦 Manajemen Persediaan (Inventory)
- **Tracking Stok**: Real-time stock updates
- **Multi-Type**: Bahan Baku & Produk Jadi
- **HPP Calculation**: Cost price tracking per item
- **Stock Adjustment**: Penyesuaian stok manual dengan audit log

### 4. 🏢 Aset Tetap & Penyusutan
- **Asset Registration**: Catat pembelian aset tetap
- **Depreciation Posting**: Penyusutan bulanan
- **Straight-Line Method**: Metode penyusutan garis lurus
- **Auto Journal Entry**: Generate Beban Penyusutan & Akumulasi Penyusutan

### 5. 📊 Laporan Keuangan
- **Neraca (Balance Sheet)**: Aset, Kewajiban, Ekuitas
- **Laba Rugi (Income Statement)**: Pendapatan, HPP, Beban Operasional
- **Laporan Perubahan Modal**: Perubahan ekuitas pemilik
- **Filter Periode**: Lihat laporan per bulan & tahun

### 6. 📅 Tutup Buku Periodik
- **Monthly Closing**: Tutup buku per bulan
- **Sequential Validation**: Harus tutup bulan sebelumnya terlebih dahulu
- **Unposted Check**: Validasi tidak ada transaksi yang belum diposting
- **Auto Closing Entry**: Generate jurnal penutup otomatis
- **Lock Period**: Prevent edit transaksi setelah tutup buku

### 7. 👥 Manajemen Pengguna & RBAC
- **3 Role Levels**: Owner, Manager, Staff
- **Demo Mode**: Auto-login demo user dengan data transaksi contoh

### 8. ⚙️ Pengaturan Perusahaan
- **Company Profile**: Nama, alamat perusahaan
- **Default COA**: Bagan akun standar Indonesia

---

## 🚀 Cara Setup & Instalasi

### Prasyarat
- Node.js 18+ dan npm/yarn
- Git (opsional)

### Langkah Instalasi

1. **Clone/Download Projek**
   ```bash
   git clone <repository-url>
   cd Sorgum-Ledger-main
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Jalankan Aplikasi**
   ```bash
   npm run dev
   ```

4. **Buka di Browser**
   Akses `http://localhost:5173`

---

## 📁 Struktur Projek

```
Sorgum-Ledger-main/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── components/
│   │   ├── Auth.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Transactions.jsx
│   │   ├── JournalLedger.jsx
│   │   ├── Inventory.jsx
│   │   ├── Assets.jsx
│   │   ├── FinancialReports.jsx
│   │   ├── ClosingPeriod.jsx
│   │   ├── Settings.jsx
│   │   └── Sidebar.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── main.jsx
│   └── supabaseClient.js
├── schema.sql
├── .env.example
├── .gitignore
├── package.json
├── vite.config.js
└── README.md
```

---

## 📄 Lisensi

Projek ini dibuat untuk keperluan **akademik/tugas besar** Sistem Informasi Akuntansi.

---

## 👨‍💻 Author

**Tugas Besar Sistem Informasi Akuntansi**  
Case study: Sorgumology - perusahaan manufaktur produk sorgum organik.

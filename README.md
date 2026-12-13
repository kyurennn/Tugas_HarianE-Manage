# Student Directory

Aplikasi web sederhana untuk mengelola data mahasiswa (CRUD) menggunakan React (Vite) di sisi frontend dan NestJS + Prisma ORM + PostgreSQL di sisi backend.

## Tech Stack

- **Frontend:** React, Vite, JavaScript (JSX), CSS, Fetch API, Vitest
- **Backend:** Node.js, NestJS, TypeScript, Prisma ORM
- **Database:** PostgreSQL

## Prasyarat

- Node.js 18+
- PostgreSQL

## Menjalankan Secara Lokal

### 1. Siapkan Database

Buat database PostgreSQL bernama `student_directory`:

```sql
CREATE DATABASE student_directory;
```

### 2. Konfigurasi & Jalankan Backend

```bash
cd backend
cp .env.example .env
```

Sesuaikan `DATABASE_URL` di `backend/.env` dengan kredensial PostgreSQL lokal:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/student_directory?schema=public"
PORT=3001
```

Install dependency, jalankan migrasi, seed data awal, lalu jalankan server:

```bash
npm install
npx prisma migrate dev --name init
npm run seed
npm run start:dev
```

Backend berjalan di `http://localhost:3001`.

Untuk melihat data lewat Prisma Studio:

```bash
npx prisma studio
```

### 3. Jalankan Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`.

## Endpoint API

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/students` | Mengambil semua data mahasiswa (mendukung query `?search=...` dan `?entryYear=...`) |
| `GET` | `/students/stats` | Statistik jumlah total mahasiswa dan jumlah per angkatan |
| `GET` | `/students/:id` | Mengambil detail satu mahasiswa berdasarkan ID (`404` jika tidak ditemukan) |
| `POST` | `/students` | Menambahkan data mahasiswa baru (`409` jika NIM sudah terdaftar) |
| `PATCH` | `/students/:id` | Memperbarui data mahasiswa berdasarkan ID |
| `DELETE` | `/students/:id` | Menghapus data mahasiswa berdasarkan ID |

## Testing Frontend (Vitest)

Unit test ditulis pada `frontend/src/utils/studentUtils.test.js` dengan pola **Arrange–Act–Assert** untuk 3 fungsi JavaScript murni di `frontend/src/utils/studentUtils.js`:

1. `validateStudentForm(formData)` — memvalidasi field wajib, format NIM (8–15 digit angka), rentang angkatan (2000–2099), dan format email; menolak input kosong atau tidak valid.
2. `buildStudentsQuery(search, entryYear)` — menyusun query string `search` dan `entryYear` dengan trimming spasi; mengabaikan nilai kosong atau tahun tidak valid.
3. `paginateStudents(students, page, pageSize)` — memotong daftar mahasiswa per halaman beserta metadata pagination; menormalkan halaman di luar batas dan array kosong tanpa error.

Menjalankan test:

```bash
cd frontend
npm test
```

## Optimisasi Performa Frontend

Optimisasi yang diterapkan:

- **Debouncing input pencarian (`useDebounce` 300 ms + `AbortController`):** mencegah request API berulang pada setiap ketikan huruf dan membatalkan request lama yang belum selesai.
- **Menghindari render ulang berlebihan (`React.memo`, `useCallback`, `useMemo`):** membungkus `StudentTable` dengan `React.memo`, menstabilkan handler `Edit`/`Hapus` dengan `useCallback`, dan menyimpan hasil potongan pagination dengan `useMemo`.
- **Pagination (5 data per halaman):** membatasi jumlah baris DOM yang dirender sekaligus.
- **Stabilitas layout (CLS) & metadata:** mempertahankan ruang `.stats-box` dan `min-height` area tabel agar tata letak tidak bergeser saat data selesai dimuat, serta menambahkan `<meta name="description">`.

### Perbandingan Audit Lighthouse (Sebelum vs Sesudah)

Rekomendasi teratas pada audit awal (Performance 74):
1. **Avoid large layout shifts (`CLS 0.626`)** — kotak statistik baru muncul setelah fetch selesai sehingga mendorong layout halaman.
2. **Document does not have a meta description** — memengaruhi skor SEO (82).
3. **Reduce unused / unminified JavaScript** — berasal dari mode development Vite.

| Metrik | Sebelum | Sesudah |
|---|---|---|
| Performance | 74 | 97 |
| Cumulative Layout Shift (CLS) | 0.626 | 0 |
| Total Blocking Time (TBT) | 210 ms | 190 ms |
| Max Potential FID | 220 ms | 130 ms |
| SEO | 82 | 91 |

**Dampak perubahan:** Mempertahankan ruang `.stats-box` dan `min-height` area tabel menghilangkan pergeseran tata letak saat data selesai dimuat (`CLS` turun dari `0.626` ke `0`, menaikkan skor Performance dari `74` ke `97`). Pagination membatasi jumlah baris DOM yang dirender sekaligus, `React.memo`/`useCallback`/`useMemo` mencegah render ulang `StudentTable` yang tidak perlu saat mengetik di form/filter, dan debouncing 300 ms mengurangi jumlah request pencarian ke backend.

### Screenshot Tahapan (`docs/screenshots/`)

- [Hasil Unit Test Vitest](docs/screenshots/vitest_unit_test.png)
- [Audit Lighthouse Sebelum Optimisasi](docs/screenshots/lighthouse_before.png)
- [Audit Lighthouse Sesudah Optimisasi](docs/screenshots/lighthouse_after.png)
- [Tampilan Desktop](docs/screenshots/frontend_desktop_w12.png)
- [Tampilan Mobile](docs/screenshots/frontend_mobile_w12.png)

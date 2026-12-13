/**
 * Memvalidasi data input form mahasiswa sebelum dikirim ke API.
 * Kontrak:
 * - Seharusnya mengembalikan { valid: true, error: null } jika nim, name,
 *   studyProgram, entryYear (bilangan bulat 2000-2099), dan email valid.
 * - Tidak seharusnya meloloskan field kosong, email tanpa '@'/domain,
 *   atau angkatan yang bukan bilangan bulat dalam rentang wajar.
 */
export function validateStudentForm(formData) {
  if (!formData || typeof formData !== 'object') {
    return { valid: false, error: 'Data mahasiswa tidak valid' };
  }

  const nim = String(formData.nim ?? '').trim();
  const name = String(formData.name ?? '').trim();
  const studyProgram = String(formData.studyProgram ?? '').trim();
  const email = String(formData.email ?? '').trim();
  const entryYear = Number(formData.entryYear);

  if (!nim || !name || !studyProgram || !email) {
    return {
      valid: false,
      error: 'NIM, nama, program studi, dan email wajib diisi',
    };
  }

  if (!/^\d{8,15}$/.test(nim)) {
    return {
      valid: false,
      error: 'NIM harus berupa 8 hingga 15 digit angka',
    };
  }

  if (!Number.isInteger(entryYear) || entryYear < 2000 || entryYear > 2099) {
    return {
      valid: false,
      error: 'Angkatan harus berupa tahun bulat antara 2000 dan 2099',
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      valid: false,
      error: 'Format alamat email tidak valid',
    };
  }

  return { valid: true, error: null };
}

/**
 * Menyusun query string URL untuk endpoint GET /students berdasarkan search dan entryYear.
 * Kontrak:
 * - Seharusnya menghasilkan string seperti "search=joko&entryYear=2020" dengan spasi
 *   di awal/akhir dibersihkan.
 * - Tidak seharusnya menyertakan parameter kosong, hanya spasi, atau tahun tidak valid.
 */
export function buildStudentsQuery(search = '', entryYear = '') {
  const params = new URLSearchParams();

  const cleanedSearch = String(search ?? '').trim();
  if (cleanedSearch) {
    params.append('search', cleanedSearch);
  }

  const cleanedYear = String(entryYear ?? '').trim();
  if (cleanedYear && /^\d{4}$/.test(cleanedYear)) {
    params.append('entryYear', cleanedYear);
  }

  return params.toString();
}

/**
 * Memotong daftar mahasiswa sesuai halaman aktif dan ukuran halaman.
 * Kontrak:
 * - Seharusnya mengembalikan potongan items untuk halaman yang diminta beserta
 *   currentPage, totalPages, totalItems, startIndex, dan endIndex.
 * - Tidak seharusnya melempar error jika array kosong, page < 1, page > totalPages,
 *   atau pageSize <= 0 (otomatis dinormalisasi ke batas aman).
 */
export function paginateStudents(students, page = 1, pageSize = 5) {
  const safeList = Array.isArray(students) ? students : [];
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 5;
  const totalItems = safeList.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));

  const parsedPage = Number.isInteger(page) ? page : 1;
  const currentPage = Math.min(Math.max(1, parsedPage), totalPages);

  const startIndex = (currentPage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);
  const items = safeList.slice(startIndex, endIndex);

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
  };
}

import { describe, it, expect } from 'vitest';
import {
  validateStudentForm,
  buildStudentsQuery,
  paginateStudents,
} from './studentUtils';

describe('validateStudentForm', () => {
  it('mengembalikan valid: true untuk data mahasiswa yang lengkap dan benar (happy path)', () => {
    // Arrange
    const input = {
      nim: '103022400056',
      name: 'Muhammad Daffa Arifin',
      studyProgram: 'S1 Rekayasa Perangkat Lunak',
      entryYear: 2024,
      email: 'daffa@student.telkomuniversity.ac.id',
    };

    // Act
    const result = validateStudentForm(input);

    // Assert
    expect(result).toEqual({ valid: true, error: null });
  });

  it('menolak jika ada field wajib yang kosong atau hanya spasi', () => {
    // Arrange
    const input = {
      nim: '103022400056',
      name: '   ',
      studyProgram: 'S1 Rekayasa Perangkat Lunak',
      entryYear: 2024,
      email: 'daffa@student.telkomuniversity.ac.id',
    };

    // Act
    const result = validateStudentForm(input);

    // Assert
    expect(result.valid).toBe(false);
    expect(result.error).toContain('wajib diisi');
  });

  it('menolak NIM yang berisi huruf atau kurang dari 8 digit', () => {
    // Arrange
    const input = {
      nim: 'ABC123',
      name: 'Budi Santoso',
      studyProgram: 'S1 Rekayasa Perangkat Lunak',
      entryYear: 2023,
      email: 'budi@student.telkomuniversity.ac.id',
    };

    // Act
    const result = validateStudentForm(input);

    // Assert
    expect(result.valid).toBe(false);
    expect(result.error).toContain('NIM');
  });

  it('menolak angkatan di luar rentang 2000-2099 atau email tidak valid', () => {
    // Arrange
    const invalidYearInput = {
      nim: '103022400056',
      name: 'Budi Santoso',
      studyProgram: 'S1 Rekayasa Perangkat Lunak',
      entryYear: 1995,
      email: 'budi@student.telkomuniversity.ac.id',
    };
    const invalidEmailInput = {
      ...invalidYearInput,
      entryYear: 2024,
      email: 'budi-tanpa-domain',
    };

    // Act
    const yearResult = validateStudentForm(invalidYearInput);
    const emailResult = validateStudentForm(invalidEmailInput);

    // Assert
    expect(yearResult.valid).toBe(false);
    expect(emailResult.valid).toBe(false);
    expect(emailResult.error).toContain('email');
  });
});

describe('buildStudentsQuery', () => {
  it('menyusun query string search dan entryYear saat keduanya diisi (happy path)', () => {
    // Arrange
    const search = '  Joko Susilo  ';
    const entryYear = '2020';

    // Act
    const query = buildStudentsQuery(search, entryYear);

    // Assert
    expect(query).toBe('search=Joko+Susilo&entryYear=2020');
  });

  it('mengembalikan string kosong jika search dan entryYear kosong atau hanya spasi', () => {
    // Arrange
    const search = '   ';
    const entryYear = '';

    // Act
    const query = buildStudentsQuery(search, entryYear);

    // Assert
    expect(query).toBe('');
  });

  it('mengabaikan entryYear yang bukan 4 digit angka (edge case)', () => {
    // Arrange
    const search = 'Hadi';
    const invalidYear = 'abcd';

    // Act
    const query = buildStudentsQuery(search, invalidYear);

    // Assert
    expect(query).toBe('search=Hadi');
  });
});

describe('paginateStudents', () => {
  it('mengembalikan potongan data halaman ke-2 sesuai pageSize (happy path)', () => {
    // Arrange
    const students = Array.from({ length: 12 }, (_, idx) => ({
      id: `id-${idx + 1}`,
      name: `Mahasiswa ${idx + 1}`,
    }));

    // Act
    const result = paginateStudents(students, 2, 5);

    // Assert
    expect(result.items).toHaveLength(5);
    expect(result.items[0].id).toBe('id-6');
    expect(result.currentPage).toBe(2);
    expect(result.totalPages).toBe(3);
    expect(result.totalItems).toBe(12);
  });

  it('menormalkan halaman yang melebihi totalPages ke halaman terakhir (edge case)', () => {
    // Arrange
    const students = [
      { id: '1', name: 'A' },
      { id: '2', name: 'B' },
      { id: '3', name: 'C' },
    ];

    // Act
    const result = paginateStudents(students, 99, 2);

    // Assert
    expect(result.currentPage).toBe(2);
    expect(result.items).toEqual([{ id: '3', name: 'C' }]);
  });

  it('menangani array kosong atau input tidak valid dengan aman tanpa error', () => {
    // Arrange
    const emptyList = [];

    // Act
    const emptyResult = paginateStudents(emptyList, -5, 0);
    const nullResult = paginateStudents(null, 1, 5);

    // Assert
    expect(emptyResult.items).toEqual([]);
    expect(emptyResult.currentPage).toBe(1);
    expect(emptyResult.totalPages).toBe(1);
    expect(nullResult.totalItems).toBe(0);
  });
});

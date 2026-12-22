export interface StudentProfile {
  id: number;
  nama: string;
  kelas: string;
  tim: string | null;
}

export interface StudentSession {
  token: string;
  siswa: StudentProfile;
}

export interface TeacherProfile {
  id: number;
  nama: string;
  email: string;
  mapel?: string | null;
  sekolah?: string | null;
}

export interface TeacherSession {
  token: string;
  guru: TeacherProfile;
}

export interface RoomSession {
  id: number;
  nama: string;
  template: string;
  mode: string;
  status: string;
  kodeRoom: string;
  jumlahSoal: number;
  kuisJudul: string;
}

export interface MobileHome {
  siswa: StudentProfile;
  sesiBerlangsung: Array<{ id: number; nama: string; template: string; mode: string; kodeRoom: string; kuisJudul: string }>;
  statistik: { jumlahJawaban: number; akurasi: number; latihanSelesai: number; sesiDiikuti: number; poinSesi: number };
  latihanTerakhir: Array<{ percobaanId: number; kuisId: number; kuisJudul: string; skor: number }>;
}

export interface MobileTraining {
  id: number;
  judul: string;
  mapel: string;
  bab: string | null;
  kelasSasaran: string | null;
  jumlahSoal: number;
  skorTerakhir: number | null;
}

export interface TrainingQuestion {
  id: number;
  tipe: "pilihan_ganda" | "benar_salah" | "isian";
  teks: string;
  bloom: string;
  durasiDetik: number;
  opsi: Array<{ id: number; huruf: string; teks: string }>;
}

export interface TrainingAttempt {
  percobaanId: number;
  kuisId: number;
  kuisJudul: string;
  soal: TrainingQuestion[];
}

export interface TrainingAnswerResult {
  benar: boolean;
  kunciHuruf: string | null;
  kunciTeks: string;
  pembahasan: string;
  poin: number;
  percobaanSelesai: boolean;
}

export interface TrainingResult {
  percobaanId: number;
  kuisId: number;
  kuisJudul: string;
  skor: number;
  selesai: boolean;
  jumlahSoal: number;
  jumlahDijawab: number;
  jumlahBenar: number;
  akurasi: number;
  nomorSalah: number[];
  belumDijawab: number[];
}

export interface MobileRanking {
  periode: string;
  siswa: Array<{ id: number; nama: string; tim: string | null; poin: number; saya: boolean; peringkat: number }>;
  tim: Array<{ tim: string; poin: number; jumlahSiswa: number; peringkat: number }>;
}

const API_URL = (import.meta.env.VITE_DOLAN_API_URL || import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
const SESSION_KEY = "dolan-pti-student-session";

export class DolanApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DolanApiError";
    this.status = status;
  }
}

export function loadStudentSession(): StudentSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as Partial<StudentSession> | null;
    if (!value || typeof value.token !== "string" || !value.siswa || !Number.isFinite(value.siswa.id)) return null;
    return value as StudentSession;
  } catch {
    return null;
  }
}

export function saveStudentSession(session: StudentSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStudentSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

async function request<T>(path: string, token?: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new DolanApiError(`Tidak dapat terhubung ke DOLAN API di ${API_URL}. Pastikan backend dan database sedang berjalan.`, 0);
  }
  const envelope = await response.json().catch(() => null) as { data?: T | null; pesan?: string } | null;
  if (!response.ok || envelope?.data == null) {
    const message = envelope?.pesan || `Permintaan ke DOLAN API gagal (${response.status}).`;
    if (response.status === 401 && token) clearStudentSession();
    throw new DolanApiError(message, response.status);
  }
  return envelope.data;
}

export const loginStudent = (kodeKelas: string, nis: string) =>
  request<StudentSession>("/mobile/masuk", undefined, { kodeKelas: kodeKelas.trim(), nis: nis.trim() });

export const loginTeacher = (email: string, kataSandi: string) =>
  request<TeacherSession>("/auth/login", undefined, { email: email.trim().toLowerCase(), kataSandi });

export const fetchMobileHome = (token: string) => request<MobileHome>("/mobile/beranda", token);
export const joinRoom = (token: string, kodeRoom: string) =>
  request<{ sesi: RoomSession; peserta: { tim: string | null; poin: number } }>("/mobile/sesi/gabung", token, { kodeRoom });
export const fetchTrainings = (token: string) => request<MobileTraining[]>("/mobile/latihan", token);
export const startTraining = (token: string, kuisId: number) =>
  request<TrainingAttempt>(`/mobile/latihan/${kuisId}/mulai`, token, {});
export const submitTrainingAnswer = (token: string, percobaanId: number, answer: { soalId: number; opsiId?: number; isian?: string; waktuMs: number; yakin?: "ragu" | "cukup" | "yakin" }) =>
  request<TrainingAnswerResult>(`/mobile/latihan/percobaan/${percobaanId}/jawab`, token, answer);
export const fetchTrainingResult = (token: string, percobaanId: number) =>
  request<TrainingResult>(`/mobile/latihan/percobaan/${percobaanId}/hasil`, token);
export const fetchMobileRanking = (token: string, periode: "minggu" | "bulan") =>
  request<MobileRanking>(`/mobile/peringkat?periode=${periode}`, token);

import { put, list } from '@vercel/blob';
const KEY = 'state.json';
const SEED = {
  'bucket-akademik': ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  'bucket-dosen': ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  'bucket-materi': ['Materi_Pertemuan', 'Modul_Praktikum', 'Tugas_Mahasiswa'],
  'bucket-administrasi': ['Surat_Masuk', 'Surat_Keluar', 'Laporan_Keuangan'],
  'bucket-arsip': ['Arsip_2024', 'Arsip_2025', 'Arsip_Nilai']
};
export async function load() {
  const { blobs } = await list({ prefix: KEY });
  if (blobs.length) {
    const r = await fetch(blobs[0].url + '?t=' + Date.now());
    return await r.json();
  }
  const s = { buckets: {} };
  for (const [k, v] of Object.entries(SEED)) s.buckets[k] = { folders: v, files: [] };
  await save(s);
  return s;
}
export async function save(s) {
  await put(KEY, JSON.stringify(s), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json'
  });
}
export const fail = (res, e) => res.status(500).json({ error: String(e.message || e) });

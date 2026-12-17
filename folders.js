import { load, save, fail } from './_db.js';
import { requireSession } from './_auth.js';
export default async function handler(req, res) {
  try {
    if (!requireSession(req, res, 'admin')) return;
    if (req.method !== 'POST') return res.status(405).end();
    const { bucket, name } = req.body || {};
    const n = String(name || '').trim().replace(/\s+/g, '_');
    const s = await load();
    const b = s.buckets[bucket];
    if (!b) return res.status(404).json({ error: 'Bucket tidak ditemukan' });
    if (!n || b.folders.includes(n)) return res.status(400).json({ error: 'Nama folder kosong atau sudah ada' });
    b.folders.push(n);
    await save(s);
    res.json(s);
  } catch (e) { fail(res, e); }
}

let S = { buckets: {} }, cur = null, folder = '', q = '', timer, currentUser = null;
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const OK = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'];

async function api(path, opt) {
  const r = await fetch('/api/' + path, opt);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan');
  return j;
}
const post = (p, b) => api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
const run = async fn => { try { S = await fn(); if (!S.buckets[cur]) cur = Object.keys(S.buckets)[0] || null; render(); } catch (e) { alert(e.message); } };

function showApp(user) {
  currentUser = user;
  $('login').hidden = true;
  $('app').hidden = false;
  const admin = user.role === 'admin';
  $('identity').textContent = `${user.username} · ${user.role}`;
  $('newB').hidden = !admin;
  $('newF').hidden = !admin;
  $('delB').hidden = !admin;
}

function showLogin() {
  currentUser = null;
  $('app').hidden = true;
  $('login').hidden = false;
  $('password').value = '';
}

function render() {
  const names = Object.keys(S.buckets);
  let total = 0;
  $('list').innerHTML = names.map(n => {
    const b = S.buckets[n]; b.files.forEach(f => total += f.size);
    return `<div class="item ${n === cur ? 'on' : ''}" data-b="${esc(n)}" tabindex="0"><span>${esc(n)}</span><small>${b.files.length}</small></div>`;
  }).join('');
  $('total').textContent = `Total terpakai: ${fmt(total)} di ${names.length} bucket`;
  const b = S.buckets[cur];
  $('title').textContent = b ? cur + (folder ? ' / ' + folder : '') : 'Belum ada bucket';
  $('drop').innerHTML = b ? `Seret file ke sini untuk mengunggah ke <b>${esc(cur)}/${esc(folder)}${folder ? '/' : ''}</b>` : 'Buat bucket untuk mulai';
  if (q) return renderSearch();
  if (!b) { $('view').innerHTML = '<div class="empty">Klik "Buat bucket" untuk mulai.</div>'; return; }
  let h = '';
  if (folder) h += `<div class="row fold" data-back="1"><span class="nm">← Kembali ke ${esc(cur)}</span></div>`;
  else h += b.folders.map(f => `<div class="row fold" data-f="${esc(f)}"><span>📁</span><span class="nm">${esc(f)}</span><small>${b.files.filter(x => x.folder === f).length} file</small></div>`).join('');
  h += b.files.filter(f => f.folder === folder).map(f => `<div class="row"><span>📄</span><span class="nm"><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a></span><small>${fmt(f.size)}</small>${currentUser.role === 'admin' ? `<button class="x" data-del="${esc(f.id)}" aria-label="Hapus ${esc(f.name)}">Hapus</button>` : ''}</div>`).join('');
  $('view').innerHTML = h || '<div class="empty">Folder ini kosong. Unggah file atau buat folder baru.</div>';
}

async function renderSearch() {
  try {
    const { hasil } = await api('search?q=' + encodeURIComponent(q));
    $('view').innerHTML = hasil.length
      ? hasil.map(f => `<div class="row"><span>📄</span><span class="nm"><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a><br><small>${esc(f.bucket)}/${esc(f.folder)}</small></span><small>${fmt(f.size)}</small></div>`).join('')
      : `<div class="empty">Tidak ada file yang cocok dengan "${esc(q)}".</div>`;
  } catch (e) { $('view').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}

async function upload(files) {
  if (!cur) return alert('Pilih bucket dulu');
  for (const f of files) {
    const ext = f.name.split('.').pop().toLowerCase();
    if (!OK.includes(ext)) { alert(`${f.name}: format harus PDF, DOCX, XLSX, atau JPG`); continue; }
    if (f.size > 4 * 1024 * 1024) { alert(`${f.name}: ukuran maksimal 4 MB`); continue; }
    $('drop').textContent = 'Mengunggah ' + f.name + '...';
    try {
      S = await api(`files?bucket=${encodeURIComponent(cur)}&folder=${encodeURIComponent(folder)}&name=${encodeURIComponent(f.name)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'x-type': f.type }, body: f });
    } catch (e) { alert(f.name + ': ' + e.message); }
  }
  render();
}

$('list').onclick = e => { const i = e.target.closest('.item'); if (i) { cur = i.dataset.b; folder = ''; render(); } };
$('view').onclick = e => {
  const t = e.target;
  if (t.dataset.del) return confirm('Hapus file ini?') && run(() => api(`files?bucket=${encodeURIComponent(cur)}&id=${t.dataset.del}`, { method: 'DELETE' }));
  const r = t.closest('.fold');
  if (r) { folder = r.dataset.back ? '' : r.dataset.f; render(); }
};
$('newB').onclick = () => { const n = prompt('Nama bucket baru:'); if (n) run(() => post('buckets', { name: n })); };
$('newF').onclick = () => { if (!cur) return; const n = prompt('Nama folder baru:'); if (n) run(() => post('folders', { bucket: cur, name: n })); };
$('delB').onclick = () => { if (cur && confirm(`Hapus ${cur} beserta isinya?`)) run(() => api('buckets?name=' + encodeURIComponent(cur), { method: 'DELETE' })); };
$('logout').onclick = async () => { try { await api('auth', { method: 'DELETE' }); } finally { showLogin(); } };
$('loginForm').onsubmit = async e => {
  e.preventDefault();
  $('loginError').textContent = '';
  try {
    const { user } = await post('auth', { username: $('username').value.trim(), password: $('password').value });
    S = await api('buckets');
    cur = Object.keys(S.buckets)[0] || null;
    showApp(user);
    render();
  } catch (error) { $('loginError').textContent = error.message; }
};
$('up').onclick = () => $('file').click();
$('file').onchange = e => { upload([...e.target.files]); e.target.value = ''; };
$('q').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { q = e.target.value.trim(); render(); }, 250); };
['dragenter', 'dragover'].forEach(v => document.addEventListener(v, e => { e.preventDefault(); $('drop').classList.add('over'); }));
['dragleave', 'drop'].forEach(v => document.addEventListener(v, e => { e.preventDefault(); $('drop').classList.remove('over'); }));
document.addEventListener('drop', e => upload([...e.dataTransfer.files]));

api('auth').then(async ({ user }) => {
  if (!user) return showLogin();
  showApp(user);
  S = await api('buckets');
  cur = Object.keys(S.buckets)[0] || null;
  render();
}).catch(showLogin);

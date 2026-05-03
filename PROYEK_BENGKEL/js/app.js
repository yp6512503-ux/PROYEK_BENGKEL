/* ═══════════════════════════════════════
   ANTON BENGKEL – Application Logic (DB-connected)
   ═══════════════════════════════════════ */

const API = {
  auth: 'api/auth.php',
  barang: 'api/barang.php',
  kategori: 'api/kategori.php',
  profil: 'api/profil.php',
};


/* ─── STATE ─── */
let products = [];
let currentFilter = 'all';
let deleteTarget = null;
let kategoriList = [];

/* ─── HELPERS ─── */
function getStatus(stok) {
  if (stok > 20) return 'banyak';
  if (stok >= 10) return 'hampir';
  return 'habis';
}
function statusLabel(s) {
  return { banyak: 'Banyak', hampir: 'Hampir Habis', habis: 'Habis' }[s];
}
function badgeClass(s) {
  return { banyak: 'badge-banyak', hampir: 'badge-hampir', habis: 'badge-habis' }[s];
}
function badgeIcon(s) {
  return { banyak: 'fa-circle-check', hampir: 'fa-circle-exclamation', habis: 'fa-circle-xmark' }[s];
}
function formatDate() {
  return new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
}
function formatRupiah(n) {
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}
function getInitial(nama) {
  if (!nama) return 'A';
  return nama.trim().split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}
function setUserUI(nama, username, role) {
  const initial = getInitial(nama || username);
  const label = nama || username;
  // Topbar
  const ul = document.getElementById('userLabel');
  const ui = document.getElementById('userInitial');
  if (ul) ul.textContent = label;
  if (ui) ui.textContent = initial;
  // Sidebar profile card
  const spN = document.getElementById('spName');
  const spI = document.getElementById('spInitial');
  const spR = document.getElementById('spRole');
  if (spN) spN.textContent = label;
  if (spI) spI.textContent = initial;
  if (spR) spR.textContent = role ? (role.charAt(0).toUpperCase() + role.slice(1)) : 'Staff';
}

/* ─── FETCH HELPERS ─── */
async function apiFetch(url, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Terjadi kesalahan.');
  return json;
}

/* ─── LOADING OVERLAY ─── */
function showLoading(show) {
  document.getElementById('loadingOverlay').classList.toggle('hidden', !show);
}

/* ═══════════════════════════════
   LOGIN
═══════════════════════════════ */
async function handleLogin(e) {
  e.preventDefault();
  const u = document.getElementById('username').value.trim();
  const p = document.getElementById('password').value;
  const err = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Memproses...';
  err.classList.add('hidden');

  try {
    const res = await apiFetch(API.auth, 'POST', { action: 'login', username: u, password: p });
    const user = res.data;
    setUserUI(user.nama_lengkap, user.username, user.role);
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('appPage').classList.remove('hidden');
    initApp();
  } catch (ex) {
    err.querySelector('span').textContent = ex.message;
    err.classList.remove('hidden');
    document.getElementById('loginForm').classList.add('shake');
    setTimeout(() => document.getElementById('loginForm').classList.remove('shake'), 500);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Masuk</span><i class="fas fa-arrow-right"></i>';
  }
}

function togglePassword() {
  const inp = document.getElementById('password');
  const ico = document.getElementById('eyeIcon');
  if (inp.type === 'password') { inp.type = 'text'; ico.className = 'fas fa-eye-slash'; }
  else { inp.type = 'password'; ico.className = 'fas fa-eye'; }
}

async function logout() {
  try { await apiFetch(API.auth + '?action=logout', 'GET'); } catch (_) { }
  document.getElementById('appPage').classList.add('hidden');
  document.getElementById('loginPage').classList.remove('hidden');
  document.getElementById('loginForm').reset();
  document.getElementById('loginError').classList.add('hidden');
  products = [];
}

/* ═══════════════════════════════
   APP INIT
═══════════════════════════════ */
async function initApp() {
  showLoading(true);
  try {
    await Promise.all([loadBarang(), loadKategori()]);
    renderDashboard();
    renderStokTable();
    renderPreview();
    renderLaporan();
    checkNotifications();
  } catch (ex) {
    showToast('danger', 'fa-circle-xmark', 'Gagal memuat data: ' + ex.message);
  } finally {
    showLoading(false);
  }
}

async function loadBarang(search = '', filter = 'all') {
  const res = await apiFetch(`${API.barang}?search=${encodeURIComponent(search)}&filter=${filter}`);
  products = res.data.items || [];
  return res.data;
}

async function loadKategori() {
  const res = await apiFetch(API.kategori);
  kategoriList = res.data || [];
  // Isi dropdown form tambah
  const sel = document.getElementById('kategoriSelect');
  if (sel) {
    sel.innerHTML = '<option value="">-- Pilih Kategori --</option>';
    kategoriList.forEach(k => {
      sel.innerHTML += `<option value="${k.id}">${k.nama}</option>`;
    });
  }
}

/* ═══════════════════════════════
   NAVIGATION
═══════════════════════════════ */
function showSection(name, el) {
  document.querySelectorAll('.section').forEach(s => {
    s.classList.add('hidden'); s.classList.remove('active');
  });
  const sec = document.getElementById('sec-' + name);
  if (sec) { sec.classList.remove('hidden'); sec.classList.add('active'); }

  if (el) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    el.classList.add('active');
  }

  const titles = { dashboard: 'Dashboard', stok: 'Manajemen Stok', tambah: 'Tambah Produk', laporan: 'Laporan', profil: 'Profil Saya' };
  document.getElementById('pageTitle').textContent = titles[name] || '';

  if (name === 'dashboard') renderDashboard();
  if (name === 'stok') renderStokTable();
  if (name === 'tambah') { renderPreview(); loadKategori(); }
  if (name === 'laporan') renderLaporan();
  if (name === 'profil') loadProfil();

  if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

/* ═══════════════════════════════
   DASHBOARD
═══════════════════════════════ */
function renderDashboard() {
  const total = products.length;
  const banyak = products.filter(p => getStatus(p.stok) === 'banyak').length;
  const hampir = products.filter(p => getStatus(p.stok) === 'hampir').length;
  const habis = products.filter(p => getStatus(p.stok) === 'habis').length;

  document.getElementById('statGrid').innerHTML = `
    <div class="stat-card blue">
      <div class="stat-icon"><i class="fas fa-boxes-stacked"></i></div>
      <div class="stat-info"><div class="stat-num">${total}</div><div class="stat-label">Total Jenis Barang</div></div>
    </div>
    <div class="stat-card green">
      <div class="stat-icon"><i class="fas fa-circle-check"></i></div>
      <div class="stat-info"><div class="stat-num">${banyak}</div><div class="stat-label">Stok Banyak</div></div>
    </div>
    <div class="stat-card yellow">
      <div class="stat-icon"><i class="fas fa-circle-exclamation"></i></div>
      <div class="stat-info"><div class="stat-num">${hampir}</div><div class="stat-label">Stok Hampir Habis</div></div>
    </div>
    <div class="stat-card red">
      <div class="stat-icon"><i class="fas fa-circle-xmark"></i></div>
      <div class="stat-info"><div class="stat-num">${habis}</div><div class="stat-label">Stok Habis</div></div>
    </div>`;

  const rows = products.slice(0, 5).map((p, i) => {
    const s = getStatus(p.stok);
    return `<tr>
      <td>${i + 1}</td><td>${p.nama}</td><td><strong>${p.stok}</strong></td>
      <td><span class="badge ${badgeClass(s)}"><i class="fas ${badgeIcon(s)}"></i>${statusLabel(s)}</span></td>
    </tr>`;
  }).join('');

  document.getElementById('dashTable').innerHTML = `
    <div class="table-wrapper">
      <table class="data-table">
        <thead><tr><th>#</th><th>Nama Barang</th><th>Stok</th><th>Status</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" style="text-align:center;color:var(--muted)">Tidak ada data</td></tr>'}</tbody>
      </table>
    </div>`;

  // Alert panel
  const warns = products.filter(p => getStatus(p.stok) === 'hampir');
  const habiss = products.filter(p => getStatus(p.stok) === 'habis');
  let html = '';
  habiss.forEach(p => {
    html += `<div class="alert-item danger"><i class="fas fa-circle-xmark"></i><div><strong>${p.nama}</strong><br><small>Stok habis! Segera restok.</small></div></div>`;
  });
  warns.forEach(p => {
    html += `<div class="alert-item warn"><i class="fas fa-triangle-exclamation"></i><div><strong>${p.nama}</strong><br><small>Stok tersisa ${p.stok} unit.</small></div></div>`;
  });
  if (!html) html = `<div class="no-alert"><i class="fas fa-shield-halved"></i><span>Semua stok dalam kondisi baik!</span></div>`;
  document.getElementById('alertList').innerHTML = html;
}

/* ═══════════════════════════════
   STOK TABLE
═══════════════════════════════ */
async function renderStokTable() {
  const query = document.getElementById('searchInput')?.value || '';
  showLoading(true);
  try {
    await loadBarang(query, currentFilter);
    const tbody = document.getElementById('stokTbody');
    if (!products.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:2rem">Tidak ada data ditemukan.</td></tr>`;
      return;
    }
    tbody.innerHTML = products.map((p, i) => {
      const s = getStatus(p.stok);
      return `<tr>
        <td>${i + 1}</td>
        <td><strong>${p.nama}</strong>${p.kategori_nama ? `<br><small style="color:var(--muted)">${p.kategori_nama}</small>` : ''}</td>
        <td>${p.stok} <small style="color:var(--muted)">${p.satuan || ''}</small></td>
        <td><span class="badge ${badgeClass(s)}"><i class="fas ${badgeIcon(s)}"></i>${statusLabel(s)}</span></td>
        <td>
          <button class="btn-edit" onclick="openEdit(${p.id})"><i class="fas fa-pen"></i>Edit</button>
          <button class="btn-del"  onclick="openDelete(${p.id})"><i class="fas fa-trash"></i>Hapus</button>
        </td>
      </tr>`;
    }).join('');
    renderDashboard();
    checkNotifications();
  } catch (ex) {
    showToast('danger', 'fa-circle-xmark', ex.message);
  } finally {
    showLoading(false);
  }
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderStokTable();
}

/* ═══════════════════════════════
   TAMBAH PRODUK
═══════════════════════════════ */
async function tambahProduk(e) {
  e.preventDefault();
  const nama = document.getElementById('namaBaru').value.trim();
  const stok = parseInt(document.getElementById('stokBaru').value);
  const kategoriId = document.getElementById('kategoriSelect')?.value || null;
  const satuan = document.getElementById('satuanInput')?.value?.trim() || 'pcs';
  const harga = parseFloat(document.getElementById('hargaInput')?.value || '0');

  if (!nama || isNaN(stok) || stok < 0) return;

  const btn = e.submitter || document.querySelector('#tambahForm button[type=submit]');
  btn.disabled = true;

  try {
    const res = await apiFetch(API.barang, 'POST', { nama, stok, kategori_id: kategoriId || null, satuan, harga });
    products.push(res.data);

    document.getElementById('tambahForm').reset();
    const succ = document.getElementById('formSuccess');
    succ.classList.remove('hidden');
    setTimeout(() => succ.classList.add('hidden'), 3000);

    renderPreview();
    renderDashboard();
    checkNotifications();
    showToast('success', 'fa-circle-check', `"${nama}" berhasil ditambahkan ke database!`);
  } catch (ex) {
    showToast('danger', 'fa-circle-xmark', ex.message);
  } finally {
    btn.disabled = false;
  }
}

function renderPreview() {
  const tbody = document.getElementById('previewTbody');
  if (!tbody) return;
  tbody.innerHTML = products.map((p, i) => {
    const s = getStatus(p.stok);
    return `<tr>
      <td>${i + 1}</td><td>${p.nama}</td><td>${p.stok} <small style="color:var(--muted)">${p.satuan || ''}</small></td>
      <td><span class="badge ${badgeClass(s)}"><i class="fas ${badgeIcon(s)}"></i>${statusLabel(s)}</span></td>
    </tr>`;
  }).join('');
}

/* ═══════════════════════════════
   EDIT
═══════════════════════════════ */
function openEdit(id) {
  const p = products.find(x => x.id == id);
  if (!p) return;
  document.getElementById('editIndex').value = id;
  document.getElementById('editNama').value = p.nama;
  document.getElementById('editStok').value = p.stok;
  if (document.getElementById('editSatuan')) document.getElementById('editSatuan').value = p.satuan || 'pcs';
  if (document.getElementById('editHarga')) document.getElementById('editHarga').value = p.harga || 0;
  document.getElementById('editModal').classList.remove('hidden');
}

async function saveEdit() {
  const id = parseInt(document.getElementById('editIndex').value);
  const nama = document.getElementById('editNama').value.trim();
  const stok = parseInt(document.getElementById('editStok').value);
  if (!nama || isNaN(stok)) return;

  try {
    const res = await apiFetch(API.barang + '?id=' + id, 'PUT', { nama, stok });
    const idx = products.findIndex(x => x.id == id);
    if (idx > -1) products[idx] = res.data;
    document.getElementById('editModal').classList.add('hidden');
    renderStokTable();
    showToast('success', 'fa-circle-check', `"${nama}" berhasil diperbarui!`);
  } catch (ex) {
    showToast('danger', 'fa-circle-xmark', ex.message);
  }
}

/* ═══════════════════════════════
   DELETE
═══════════════════════════════ */
function openDelete(id) {
  deleteTarget = id;
  const p = products.find(x => x.id == id);
  document.getElementById('deleteNama').textContent = p?.nama || '';
  document.getElementById('deleteModal').classList.remove('hidden');
}

async function confirmDelete() {
  if (!deleteTarget) return;
  const p = products.find(x => x.id == deleteTarget);
  try {
    await apiFetch(API.barang + '?id=' + deleteTarget, 'DELETE');
    products = products.filter(x => x.id != deleteTarget);
    deleteTarget = null;
    document.getElementById('deleteModal').classList.add('hidden');
    renderStokTable();
    showToast('danger', 'fa-trash', `"${p?.nama}" berhasil dihapus.`);
  } catch (ex) {
    showToast('danger', 'fa-circle-xmark', ex.message);
  }
}

function closeModal(e) {
  if (e.target.classList.contains('modal-overlay')) {
    document.getElementById('editModal').classList.add('hidden');
    document.getElementById('deleteModal').classList.add('hidden');
  }
}

/* ═══════════════════════════════
   LAPORAN
═══════════════════════════════ */
function renderLaporan() {
  const banyak = products.filter(p => getStatus(p.stok) === 'banyak').length;
  const hampir = products.filter(p => getStatus(p.stok) === 'hampir').length;
  const habis = products.filter(p => getStatus(p.stok) === 'habis').length;

  document.getElementById('reportStats').innerHTML = `
    <h3 style="margin-bottom:1.2rem;font-size:1.05rem;font-weight:700">
      <i class="fas fa-chart-bar" style="color:var(--purple)"></i> Ringkasan Stok
    </h3>
    <div class="report-stat-row"><span class="label">Total Jenis Barang</span><span class="val" style="color:var(--blue-lt)">${products.length}</span></div>
    <div class="report-stat-row"><span class="label">Stok Banyak</span><span class="val" style="color:#4ade80">${banyak}</span></div>
    <div class="report-stat-row"><span class="label">Hampir Habis</span><span class="val" style="color:#fbbf24">${hampir}</span></div>
    <div class="report-stat-row"><span class="label">Stok Habis</span><span class="val" style="color:#f87171">${habis}</span></div>
    <div class="report-stat-row"><span class="label">Tanggal Laporan</span><span class="val" style="font-size:.85rem;font-weight:600">${formatDate()}</span></div>`;

  document.getElementById('laporanTbody').innerHTML = products.map((p, i) => {
    const s = getStatus(p.stok);
    return `<tr>
      <td>${i + 1}</td><td>${p.nama}</td>
      <td>${p.stok} <small style="color:var(--muted)">${p.satuan || ''}</small></td>
      <td><span class="badge ${badgeClass(s)}"><i class="fas ${badgeIcon(s)}"></i>${statusLabel(s)}</span></td>
    </tr>`;
  }).join('');
}

/* ═══════════════════════════════
   EXPORT PDF
═══════════════════════════════ */
function exportPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 35, 'F');
  doc.setFillColor(124, 58, 237);
  doc.rect(70, 0, 140, 35, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20); doc.setFont('helvetica', 'bold');
  doc.text('ANTON BENGKEL', 14, 18);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal');
  doc.text('Sistem Manajemen Bengkel Motor', 14, 26);
  doc.text(`Tanggal: ${formatDate()}`, 140, 18);

  doc.setTextColor(30, 30, 30);
  doc.setFontSize(13); doc.setFont('helvetica', 'bold');
  doc.text('LAPORAN STOK BARANG', 14, 48);

  doc.autoTable({
    startY: 54,
    head: [['No', 'Nama Barang', 'Jumlah Stok', 'Satuan', 'Status']],
    body: products.map((p, i) => [i + 1, p.nama, p.stok, p.satuan || 'pcs', statusLabel(getStatus(p.stok))]),
    theme: 'grid',
    headStyles: { fillColor: [124, 58, 237], textColor: 255, fontStyle: 'bold', fontSize: 10 },
    bodyStyles: { fontSize: 9, textColor: [30, 30, 30] },
    alternateRowStyles: { fillColor: [245, 247, 255] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 38, halign: 'center' },
    },
  });

  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(8); doc.setTextColor(150);
  doc.text('Dicetak oleh Sistem ANTON BENGKEL – ' + formatDate(), 14, finalY);
  doc.save(`Laporan_Stok_Anton_Bengkel_${new Date().toISOString().slice(0, 10)}.pdf`);
  showToast('success', 'fa-file-pdf', 'Laporan PDF berhasil diunduh!');
}

/* ═══════════════════════════════
   NOTIFICATIONS PANEL
═══════════════════════════════ */
function checkNotifications() {
  const count = products.filter(p => getStatus(p.stok) !== 'banyak').length;
  const badge = document.getElementById('notifBadge');
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);
}

function toggleNotifPanel() {
  const panel = document.getElementById('notifPanel');
  const overlay = document.getElementById('notifOverlay');
  const isOpen = !panel.classList.contains('hidden');
  if (isOpen) {
    panel.classList.add('hidden');
    overlay.classList.add('hidden');
  } else {
    renderNotifPanel();
    panel.classList.remove('hidden');
    overlay.classList.remove('hidden');
  }
}

function closeNotifPanel() {
  document.getElementById('notifPanel').classList.add('hidden');
  document.getElementById('notifOverlay').classList.add('hidden');
}

function renderNotifPanel() {
  const habiss = products.filter(p => getStatus(p.stok) === 'habis');
  const warns = products.filter(p => getStatus(p.stok) === 'hampir');
  const body = document.getElementById('notifPanelBody');

  if (!habiss.length && !warns.length) {
    body.innerHTML = `<div class="notif-empty">
      <i class="fas fa-shield-halved"></i>
      <p>Semua stok dalam kondisi baik!</p>
    </div>`;
    return;
  }

  let html = '';
  habiss.forEach(p => {
    html += `<div class="notif-item ni-habis">
      <div class="notif-item-icon"><i class="fas fa-circle-xmark"></i></div>
      <div class="notif-item-text">
        <div class="notif-item-title">${p.nama}</div>
        <div class="notif-item-desc">Stok habis! Segera lakukan pemesanan ulang.</div>
        <span class="notif-item-stok"><i class="fas fa-cubes"></i> Stok: 0 ${p.satuan || 'pcs'}</span>
      </div>
    </div>`;
  });
  warns.forEach(p => {
    html += `<div class="notif-item ni-hampir">
      <div class="notif-item-icon"><i class="fas fa-triangle-exclamation"></i></div>
      <div class="notif-item-text">
        <div class="notif-item-title">${p.nama}</div>
        <div class="notif-item-desc">Stok menipis, segera persiapkan restock.</div>
        <span class="notif-item-stok"><i class="fas fa-cubes"></i> Stok: ${p.stok} ${p.satuan || 'pcs'}</span>
      </div>
    </div>`;
  });
  body.innerHTML = html;
}

function showNotifDropdown() { toggleNotifPanel(); }

/* ═══════════════════════════════
   PROFIL
═══════════════════════════════ */
async function loadProfil() {
  try {
    const res = await apiFetch(API.profil);
    const user = res.data;
    const init = getInitial(user.nama_lengkap || user.username);

    document.getElementById('profilAvatar').textContent = init;
    document.getElementById('profilName').textContent = user.nama_lengkap || user.username;
    document.getElementById('profilUsername').textContent = '@' + user.username;
    document.getElementById('profilRoleBadge').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    document.getElementById('profilJoined').textContent = new Date(user.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('inputNamaLengkap').value = user.nama_lengkap || '';
  } catch (ex) {
    showToast('danger', 'fa-circle-xmark', 'Gagal memuat profil: ' + ex.message);
  }
}

async function updateNama(e) {
  e.preventDefault();
  const nama = document.getElementById('inputNamaLengkap').value.trim();
  const btn = document.getElementById('btnSimpanNama');
  const msg = document.getElementById('namaMsg');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Menyimpan...';
  msg.className = 'hidden';

  try {
    const res = await apiFetch(API.profil, 'POST', { action: 'update_nama', nama_lengkap: nama });
    // Update semua UI
    setUserUI(res.data.nama_lengkap, res.data.username, res.data.role);
    loadProfil();
    msg.className = 'msg-success';
    msg.innerHTML = '<i class="fas fa-check-circle"></i> Nama berhasil diperbarui!';
    showToast('success', 'fa-check-circle', 'Nama berhasil diperbarui!');
  } catch (ex) {
    msg.className = 'msg-error';
    msg.innerHTML = '<i class="fas fa-circle-xmark"></i> ' + ex.message;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-save"></i> Simpan Nama';
    setTimeout(() => { msg.className = 'hidden'; }, 4000);
  }
}

async function gantiPassword(e) {
  e.preventDefault();
  const lama = document.getElementById('passLama').value;
  const baru = document.getElementById('passBaru').value;
  const ulang = document.getElementById('passUlang').value;
  const btn = document.getElementById('btnGantiPass');
  const msg = document.getElementById('passMsg');

  if (baru !== ulang) {
    msg.className = 'msg-error';
    msg.innerHTML = '<i class="fas fa-circle-xmark"></i> Konfirmasi password tidak cocok!';
    return;
  }
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Memproses...';
  msg.className = 'hidden';

  try {
    await apiFetch(API.profil, 'POST', { action: 'ganti_password', password_lama: lama, password_baru: baru, password_ulang: ulang });
    msg.className = 'msg-success';
    msg.innerHTML = '<i class="fas fa-check-circle"></i> Password berhasil diperbarui!';
    document.getElementById('passForm').reset();
    showToast('success', 'fa-shield-halved', 'Password berhasil diperbarui!');
  } catch (ex) {
    msg.className = 'msg-error';
    msg.innerHTML = '<i class="fas fa-circle-xmark"></i> ' + ex.message;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-shield-halved"></i> Ganti Password';
    setTimeout(() => { msg.className = 'hidden'; }, 5000);
  }
}

/* ═══════════════════════════════
   TOAST
═══════════════════════════════ */
function showToast(type, icon, msg) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icon}"></i><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.cssText += 'opacity:0;transform:translateX(40px);transition:.4s;';
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

/* ─── SHAKE ANIMATION ─── */
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
  .shake{animation:shake .4s ease;}
  #loadingOverlay{position:fixed;inset:0;background:rgba(0,0,0,.5);backdrop-filter:blur(4px);z-index:999;display:flex;align-items:center;justify-content:center;}
  .spinner{width:48px;height:48px;border:4px solid rgba(124,58,237,.2);border-top-color:#7c3aed;border-radius:50%;animation:spin .8s linear infinite;}
  @keyframes spin{to{transform:rotate(360deg)}}
`;
document.head.appendChild(shakeStyle);

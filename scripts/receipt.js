// scripts/receipt.js — cetak & bagi invoice pinjaman (tanpa lib tambahan)

/** Normalisasi ke Date dari Firestore TS / ISO / Date */
function toDate(x) {
  if (!x) return new Date();
  if (x.toDate) return x.toDate();
  if (typeof x === 'string') return new Date(x);
  if (x.seconds) return new Date(x.seconds * 1000);
  return x instanceof Date ? x : new Date(x);
}

/** Format tanggal lokal */
function fmt(d) {
  try { return d.toLocaleString(); } catch { return d.toString(); }
}

/** HTML invoice */
function buildHTML(data) {
  const {
    id, userName, title, author, publisher, days,
    borrowedAt, dueAt, projectName = 'FaceLibrary'
  } = data;

  const bAt = toDate(borrowedAt);
  const dAt = toDate(dueAt);

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Invoice Pinjaman — ${projectName}</title>
<style>
  :root{ --fg:#0f172a; --muted:#475569; --acc:#2563eb; --bd:#e2e8f0; }
  *{ box-sizing:border-box; }
  body{ font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial;
        color:var(--fg); margin:0; background:#f8fafc; padding:24px; }
  .sheet{ max-width:720px; margin:0 auto; background:#fff; padding:24px; border:1px solid var(--bd); border-radius:16px; }
  .row{ display:flex; justify-content:space-between; align-items:flex-start; gap:16px; }
  h1{ font-size:20px; margin:0 0 4px; }
  .muted{ color:var(--muted); font-size:12px; }
  .grid{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:16px; }
  .card{ border:1px solid var(--bd); border-radius:12px; padding:12px; }
  .kv{ display:flex; justify-content:space-between; gap:12px; padding:6px 0; border-bottom:1px dashed #eee; }
  .kv:last-child{ border-bottom:0; }
  .kv b{ color:#0b1220; }
  .actions{ display:flex; gap:8px; margin-top:16px; }
  button{ padding:10px 14px; border-radius:10px; border:1px solid var(--bd); background:#fff; cursor:pointer; }
  button.primary{ background:var(--acc); color:#fff; border-color:var(--acc); }
  .foot{ margin-top:16px; font-size:12px; color:var(--muted); text-align:center; }
  @media print {
    .actions, .foot { display:none !important; }
    body{ background:#fff; padding:0; }
    .sheet{ border:0; border-radius:0; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="row">
      <div>
        <h1>Invoice Peminjaman</h1>
        <div class="muted">${projectName}</div>
      </div>
      <div style="text-align:right">
        <div><b>ID:</b> ${id}</div>
        <div class="muted">${fmt(new Date())}</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="kv"><span>Peminjam</span><b>${userName}</b></div>
        <div class="kv"><span>Tanggal Pinjam</span><b>${fmt(bAt)}</b></div>
        <div class="kv"><span>Jatuh Tempo</span><b>${fmt(dAt)}</b></div>
        <div class="kv"><span>Lama Pinjam</span><b>${days} hari</b></div>
      </div>

      <div class="card">
        <div class="kv"><span>Judul</span><b>${title}</b></div>
        <div class="kv"><span>Pengarang</span><b>${author}</b></div>
        <div class="kv"><span>Penerbit</span><b>${publisher}</b></div>
      </div>
    </div>

    <div class="actions">
      <button class="primary" id="btnPrint">Cetak / Simpan PDF</button>
      <button id="btnDownload">Download (HTML)</button>
      <button id="btnShare">Share</button>
    </div>

    <div class="foot">Simpan halaman ini sebagai PDF melalui dialog print browser.</div>
  </div>

<script>
  const raw = ${JSON.stringify({
    id, userName, title, author, publisher, days,
    borrowedAt: bAt.toISOString(),
    dueAt: dAt.toISOString(),
    projectName
  })};

  document.getElementById('btnPrint').onclick = () => window.print();

  document.getElementById('btnDownload').onclick = () => {
    const blob = new Blob([document.documentElement.outerHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = \`invoice-\${raw.id}.html\`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  };

  document.getElementById('btnShare').onclick = async () => {
    try {
      const blob = new Blob([document.documentElement.outerHTML], { type: 'text/html' });
      const file = new File([blob], \`invoice-\${raw.id}.html\`, { type: 'text/html' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'Invoice Pinjaman', text: 'Invoice pinjaman buku', files: [file] });
      } else {
        alert('Fitur Web Share tidak didukung. Gunakan tombol Download/Print.');
      }
    } catch (e) {
      alert('Gagal share: ' + (e.message || e));
    }
  };
</script>
</body>
</html>`;
}

/** Buka tab invoice siap cetak + unduh + share */
export function printReceipt(data) {
  const html = buildHTML(data);
  const w = window.open('', '_blank');
  if (!w) {
    alert('Popup diblokir. Izinkan pop-up untuk mencetak invoice.');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

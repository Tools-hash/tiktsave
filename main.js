const ENDPOINT = '/api/proxy';

const urlInput = document.getElementById('urlInput');
const btnGo = document.getElementById('btnGo');
const statusEl = document.getElementById('statusEl');
const resultEl = document.getElementById('resultEl');
const videoEl = document.getElementById('videoEl');
const metaTitle = document.getElementById('metaTitle');
const metaDur = document.getElementById('metaDur');
const qNotice = document.getElementById('qNotice');
const qNoticeText = document.getElementById('qNoticeText');
const btnDownload = document.getElementById('btnDownload');
const corsWarn = document.getElementById('corsWarn');
const corsToggle = document.getElementById('corsToggle');
const proxyBox = document.getElementById('proxyBox');
const dlOverlay = document.getElementById('dlOverlay');
const dlText = document.getElementById('dlText');
const dlFill = document.getElementById('dlFill');

let vData = null;

function setStatus(msg, type = 'info') {
  statusEl.className = 'status show ' + type;
  const ico = { info: 'fa-circle-info', error: 'fa-circle-xmark', success: 'fa-circle-check' };
  statusEl.innerHTML = `<i class="fas ${ico[type]}"></i> ${msg}`;
}

function clearStatus() {
  statusEl.className = 'status';
}

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

async function fetchVideo(url) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json'
    },
    body: `url=${encodeURIComponent(url)}&hd=1`
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.code !== 0 || !json.data) throw new Error(json.msg || 'Video tidak ditemukan');
  return json.data;
}

function renderResult(data) {
  const videoUrl = data.play;
  const cover = data.cover || '';
  const title = data.title || 'Video TikTok';
  const duration = data.duration || 0;

  if (!videoUrl) throw new Error('URL video tidak ditemukan');

  vData = {
    videoUrl: videoUrl,
    cover: cover,
    title: title,
    dur: duration
  };

  videoEl.poster = cover;
  videoEl.src = videoUrl;
  videoEl.load();

  const t = vData.title;
  metaTitle.textContent = t.length > 55 ? t.slice(0, 55) + '…' : t;
  metaDur.textContent = fmt(vData.dur);

  resultEl.classList.add('show');
  btnDownload.disabled = false;
  resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  
  setStatus('✅ Video siap diunduh!', 'success');
}

async function downloadVideo(url, filename) {
  dlOverlay.classList.add('show');
  dlText.textContent = 'Mempersiapkan video…';
  dlFill.style.width = '30%';
  
  await new Promise(resolve => setTimeout(resolve, 800));
  
  dlFill.style.width = '100%';
  dlText.textContent = 'Membuka video…';
  
  setTimeout(() => {
    dlOverlay.classList.remove('show');

    const newTab = window.open(url, '_blank');
    
    if (newTab) {
      setStatus(`✅ Video dibuka di tab baru. Klik kanan pada video → "Save video as..." untuk menyimpan sebagai ${filename}`, 'success');
    } else {
      setStatus(`⚠️ Popup mungkin diblokir. <a href="${url}" target="_blank" style="color:#2563eb">Klik di sini</a> untuk membuka video, lalu klik kanan save.`, 'info');
    }
  }, 500);
}

btnGo.addEventListener('click', async () => {
  const raw = urlInput.value.trim();
  if (!raw) { setStatus('Masukkan link TikTok terlebih dahulu.', 'error'); return; }
  if (!raw.includes('tiktok.com')) { setStatus('Link harus dari domain tiktok.com', 'error'); return; }

  resultEl.classList.remove('show');
  vData = null;
  corsWarn.classList.remove('show');
  clearStatus();

  btnGo.disabled = true;
  btnGo.innerHTML = '<span class="spin"></span> Memproses…';
  setStatus('Mengambil data video…');

  try {
    const data = await fetchVideo(raw);
    renderResult(data);
    clearStatus();
  } catch (err) {
    const msg = err.message || '';
    if (msg.toLowerCase().includes('fetch') || msg.toLowerCase().includes('network')) {
      corsWarn.classList.add('show');
      setStatus('Gagal terhubung ke API. Lihat catatan CORS di atas.', 'error');
    } else {
      setStatus(msg, 'error');
    }
  } finally {
    btnGo.disabled = false;
    btnGo.innerHTML = '<i class="fas fa-arrow-right"></i> <span>Proses</span>';
  }
});

urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') btnGo.click(); });

btnDownload.addEventListener('click', async () => {
  if (!vData) return;
  btnDownload.disabled = true;
  btnDownload.querySelector('span').textContent = 'Memproses…';
  setStatus('Membuka video di tab baru...', 'info');
  await downloadVideo(vData.videoUrl, 'tiksave_video.mp4');
  btnDownload.disabled = false;
  btnDownload.querySelector('span').textContent = 'Download Video';
});

corsToggle.addEventListener('click', e => {
  e.preventDefault();
  proxyBox.classList.toggle('show');
  proxyBox.scrollIntoView({ behavior: 'smooth' });
});
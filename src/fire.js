(function () {
  // ---------- Ember particle system ----------
  function makeEmbers(canvas, count, intense) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = canvas.clientWidth = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); window.addEventListener('resize', resize);
    const mk = (initial) => ({
      x: Math.random() * w, y: initial ? Math.random() * h : h + 10,
      r: Math.random() * 2.6 + 0.8, vy: Math.random() * (intense ? 2.6 : 1.5) + 0.6,
      vx: (Math.random() - 0.5) * 0.6, ph: Math.random() * 6.28, life: Math.random() * 0.5 + 0.5,
    });
    const ps = Array.from({ length: count }, () => mk(true));
    let t = 0;
    function frame() {
      t += 0.02; ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
      for (const p of ps) {
        p.y -= p.vy; p.x += p.vx + Math.sin(t * 2 + p.ph) * 0.5;
        const k = Math.max(p.y / h, 0);
        const a = (1 - k) * 0.9 * p.life + 0.1;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,${Math.floor(220 - 150 * (1 - k))},60,${a})`);
        g.addColorStop(0.4, `rgba(255,100,0,${a * 0.5})`);
        g.addColorStop(1, 'rgba(255,40,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.28); ctx.fill();
        if (p.y < -10) Object.assign(p, mk(false));
      }
      requestAnimationFrame(frame);
    }
    frame();
  }

  // ---------- Background layers ----------
  function injectBg() {
    if (document.querySelector('.bg-layer')) return;
    document.body.insertAdjacentHTML('afterbegin',
      '<div class="bg-layer"></div><div class="bg-glow"></div><canvas id="embers"></canvas><div class="vignette"></div>');
    makeEmbers(document.getElementById('embers'), window.innerWidth < 700 ? 35 : 80, false);
  }

  // ---------- Music ----------
  const music = document.getElementById('bgMusic');
  const musicBtn = document.getElementById('musicBtn');
  // Playlist: kill-this-love -> ho-oi -> beatbox -> (lặp lại)
  const playlist = ['/music/kill-this-love.mp3', '/music/ho-oi.mp3', '/music/beatbox-mientay.mp3'];
  let track = parseInt(sessionStorage.getItem('musicI') || '0', 10) || 0;
  if (track >= playlist.length) track = 0;
  if (music) {
    music.loop = false; music.removeAttribute('loop');
    music.innerHTML = ''; music.src = playlist[track];
    music.addEventListener('ended', () => {
      track = (track + 1) % playlist.length;
      music.src = playlist[track]; music.currentTime = 0; music.play().catch(() => {});
    });
  }
  function syncMusicBtn() { if (musicBtn && music) musicBtn.textContent = music.paused ? '🔇' : '🔊'; }
  if (musicBtn && music) {
    musicBtn.addEventListener('click', () => { music.paused ? music.play().catch(() => {}) : music.pause(); });
    music.addEventListener('play', syncMusicBtn); music.addEventListener('pause', syncMusicBtn);
    syncMusicBtn();
  }
  function tryPlay() {
    if (!music) return;
    const saved = parseFloat(sessionStorage.getItem('musicT') || '0');
    if (saved) music.addEventListener('loadedmetadata', () => { music.currentTime = saved; }, { once: true });
    music.volume = 0.6; music.play().catch(() => {});
  }
  window.addEventListener('pagehide', () => { if (music) { sessionStorage.setItem('musicT', music.currentTime); sessionStorage.setItem('musicI', track); } });

  // ---------- Preloader ----------
  const pre = document.getElementById('preloader');
  function startSite() { injectBg(); }
  if (pre) {
    document.body.classList.add('locked');
    const bar = pre.querySelector('.pl-bar i'), pct = pre.querySelector('.pl-pct'), sub = pre.querySelector('.pl-sub');
    makeEmbers(pre.querySelector('canvas'), 140, true);
    const msgs = ['Đang rèn vũ khí...', 'Đang thắp lửa chiến trường...', 'Tập hợp quân đội...', 'Chuẩn bị tấn công!'];
    let v = 0, loaded = document.readyState === 'complete';
    window.addEventListener('load', () => (loaded = true));
    const iv = setInterval(() => {
      v += Math.random() * 4 + 1;
      if (!loaded) v = Math.min(v, 90);
      if (v >= 100) { v = 100; clearInterval(iv); pre.classList.add('ready'); sub.textContent = 'Chiến trường đã sẵn sàng!'; }
      else sub.textContent = msgs[Math.min(3, Math.floor(v / 26))];
      bar.style.width = v + '%'; pct.textContent = Math.floor(v) + '%';
    }, 90);
    pre.querySelector('#enterBtn').addEventListener('click', () => {
      tryPlay();
      const flash = document.querySelector('.flash'); flash.classList.add('on');
      pre.classList.add('open');
      requestAnimationFrame(() => requestAnimationFrame(() => pre.classList.add('go')));
      document.body.classList.add('screen-shake');
      startSite();
      setTimeout(() => { pre.classList.add('done'); document.body.classList.remove('locked', 'screen-shake'); }, 1100);
      setTimeout(() => pre.remove(), 2000);
    });
  } else {
    startSite();
    tryPlay();
    window.addEventListener('click', () => { if (music && music.paused && !music.dataset.off) tryPlay(); }, { once: true });
  }

  // ---------- Scroll reveal ----------
  const io = new IntersectionObserver((es, o) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('active'); o.unobserve(e.target); }
  }), { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // ---------- Image popup ----------
  const popup = document.getElementById('imagePopup');
  if (popup) {
    const pi = document.getElementById('popupImage');
    document.querySelectorAll('.gallery-item').forEach(it => it.addEventListener('click', () => {
      pi.src = it.dataset.src; popup.classList.add('show');
    }));
    popup.addEventListener('click', () => { popup.classList.remove('show'); setTimeout(() => (pi.src = ''), 300); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') popup.click(); });
  }

  // ---------- Click sparks + war button shake ----------
  const sparkCanvas = document.createElement('canvas');
  Object.assign(sparkCanvas.style, { position: 'fixed', inset: 0, zIndex: 9000, pointerEvents: 'none' });
  document.body.appendChild(sparkCanvas);
  const sc = sparkCanvas.getContext('2d'); let sparks = [];
  const rs = () => { sparkCanvas.width = innerWidth; sparkCanvas.height = innerHeight; }; rs(); addEventListener('resize', rs);
  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = Math.random() * 6 + 2;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, l: 1, r: Math.random() * 3 + 1 });
    }
  }
  (function loop() {
    sc.clearRect(0, 0, sparkCanvas.width, sparkCanvas.height); sc.globalCompositeOperation = 'lighter';
    sparks = sparks.filter(p => p.l > 0);
    for (const p of sparks) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.vx *= 0.98; p.l -= 0.025;
      sc.fillStyle = `rgba(255,${Math.floor(120 + 120 * p.l)},40,${p.l})`;
      sc.beginPath(); sc.arc(p.x, p.y, p.r * p.l + 0.5, 0, 6.28); sc.fill();
    }
    requestAnimationFrame(loop);
  })();
  document.addEventListener('click', e => {
    burst(e.clientX, e.clientY, e.target.closest('.btn-coc') ? 26 : 12);
    const war = e.target.closest('.btn-war');
    if (war) { war.classList.add('shake'); setTimeout(() => war.classList.remove('shake'), 350); }
  });
})();

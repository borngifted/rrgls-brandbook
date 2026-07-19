/* ============ R&R GLOBAL LOGISTICS — BRAND BOOK ============
   Oji-style engine: fixed viewport, wheel/touch input drives a
   virtual timeline. Active scene zooms toward the viewer and
   dissolves while the next fades in beneath.                    */
document.getElementById('yr').textContent = new Date().getFullYear();

const scenes  = Array.from(document.querySelectorAll('.scene'));
const N       = scenes.length;
const reduce  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* stagger delays for reveal children of each scene */
scenes.forEach(sc => {
  sc.querySelectorAll('.rv').forEach((el, i) => el.style.setProperty('--d', (0.08 + i * 0.07).toFixed(2) + 's'));
});

/* ---------- PAGE COUNTER ---------- */
const pageCur   = document.getElementById('pageCur');
const pageTotal = document.getElementById('pageTotal');
const ringFg    = document.getElementById('ringFg');
const RING_C    = 2 * Math.PI * 46;
pageTotal.textContent = N;
ringFg.style.strokeDasharray = RING_C;

/* ---------- MENU ---------- */
const menu     = document.getElementById('menu');
const menuList = document.getElementById('menuList');
const toggle   = document.getElementById('menuToggle');
scenes.forEach((s, i) => {
  const li = document.createElement('li');
  const b  = document.createElement('button');
  b.innerHTML = `<i>${String(i + 1).padStart(2, '0')}</i>${s.dataset.label}`;
  b.addEventListener('click', () => { closeMenu(); goTo(i); });
  li.appendChild(b);
  menuList.appendChild(li);
});
const menuBtns = Array.from(menuList.querySelectorAll('button'));
function openMenu(){ menu.classList.add('open'); toggle.classList.add('open'); }
function closeMenu(){ menu.classList.remove('open'); toggle.classList.remove('open'); }
toggle.addEventListener('click', () => menu.classList.contains('open') ? closeMenu() : openMenu());
document.querySelector('.brand').addEventListener('click', () => { closeMenu(); goTo(0); });

const cue = document.getElementById('scrollcue');
cue.addEventListener('click', () => goTo(Math.min(Math.round(progress) + 1, N - 1)));

/* ================= ENGINE ================= */
let progress = 0;          // rendered position on the timeline (float, 0..N-1)
let target   = 0;          // where input wants us to be
let snapTimer = null;
let lastDir  = 1;          // last input direction (for direction-biased snapping)
let started  = false;      // becomes true when the loader finishes

function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function goTo(i){ target = clamp(i, 0, N - 1); scheduleSnapCancel(); }

/* input → target */
function addDelta(d){
  if (!started || menu.classList.contains('open')) return;
  if (d) lastDir = d > 0 ? 1 : -1;
  target = clamp(target + d, 0, N - 1);
  scheduleSnap();
}
/* snap in the direction of travel: even a single wheel notch advances a scene */
function scheduleSnap(){
  clearTimeout(snapTimer);
  snapTimer = setTimeout(() => {
    target = clamp(lastDir > 0 ? Math.ceil(target - 0.12) : Math.floor(target + 0.12), 0, N - 1);
  }, 260);
}
function scheduleSnapCancel(){ clearTimeout(snapTimer); }

/* wheel — allow inner scrollable areas to consume first */
window.addEventListener('wheel', e => {
  if (reduce) return;
  const scrollable = (e.target instanceof Element) ? e.target.closest('.scene__inner') : null;
  if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 4){
    const down  = e.deltaY > 0;
    const canGo = down
      ? scrollable.scrollTop + scrollable.clientHeight < scrollable.scrollHeight - 2
      : scrollable.scrollTop > 2;
    if (canGo) return;            // let the inner area scroll natively
  }
  e.preventDefault();
  addDelta(e.deltaY * 0.0024);
}, { passive: false });

/* touch */
let touchY = null;
window.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
window.addEventListener('touchmove', e => {
  if (reduce || touchY === null) return;
  const y  = e.touches[0].clientY;
  addDelta((touchY - y) * 0.004);
  touchY = y;
  e.preventDefault();
}, { passive: false });
window.addEventListener('touchend', () => { touchY = null; });

/* keyboard */
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeMenu();
  if (reduce) return;
  if (['ArrowDown','PageDown',' '].includes(e.key)){ e.preventDefault(); goTo(Math.round(target) + 1); }
  if (['ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); goTo(Math.round(target) - 1); }
  if (e.key === 'Home'){ e.preventDefault(); goTo(0); }
  if (e.key === 'End'){ e.preventDefault(); goTo(N - 1); }
});

/* ---------- RENDER LOOP ---------- */
const EASE_OUT = t => 1 - Math.pow(1 - t, 2);
let lastCur = -1;

function render(){
  scenes.forEach((sc, i) => {
    const d = progress - i;                    // <0 incoming · 0 current · >0 outgoing
    if (d <= -1 || d >= 1){
      sc.classList.remove('on', 'active');
      sc.style.opacity = 0;
      return;
    }
    sc.classList.add('on');
    sc.classList.toggle('active', Math.abs(d) < 0.5);
    if (d >= 0){
      /* outgoing: zoom toward viewer + dissolve (the Oji move) */
      const t = EASE_OUT(d);
      sc.style.transform = `scale(${1 + t * 0.9})`;
      sc.style.opacity   = clamp(1 - d * 1.6, 0, 1);
      sc.style.pointerEvents = d > 0.4 ? 'none' : '';
      sc.style.zIndex = 2;
    } else {
      /* incoming: sits beneath, gently sharpening into place */
      const t = 1 + d;                         // 0→1 as it arrives
      sc.style.transform = `scale(${0.94 + t * 0.06})`;
      sc.style.opacity   = clamp(t * 1.25, 0, 1);
      sc.style.pointerEvents = 'none';
      sc.style.zIndex = 1;
    }
  });

  /* counter + ring */
  const cur = clamp(Math.round(progress), 0, N - 1);
  if (cur !== lastCur){
    lastCur = cur;
    pageCur.textContent = cur + 1;
    menuBtns.forEach((b, k) => b.classList.toggle('active', k === cur));
  }
  ringFg.style.strokeDashoffset = RING_C * (1 - (N === 1 ? 1 : progress / (N - 1)));

  /* cue */
  cue.classList.toggle('hide', progress > 0.12);
}

let lastTickAt = 0;
function tick(){
  lastTickAt = performance.now();
  progress += (target - progress) * 0.085;
  if (Math.abs(target - progress) < 0.0004) progress = target;
  render();
  requestAnimationFrame(tick);
}
/* watchdog: keep the engine alive if rAF stalls (backgrounded tab etc.) */
let lastRendered = -1;
setInterval(() => {
  if (started && !reduce && performance.now() - lastTickAt > 120){
    progress += (target - progress) * 0.3;
    if (Math.abs(target - progress) < 0.0004) progress = target;
    if (progress !== lastRendered){ render(); lastRendered = progress; }
  }
}, 100);

/* ---------- LOADER ---------- */
(function loader(){
  const el  = document.getElementById('loader');
  const num = document.getElementById('loaderNum');
  const DURATION = 1600;                       // time-based: immune to background-tab throttling
  const t0 = performance.now();
  const iv = setInterval(() => {
    const p = Math.min(100, ((performance.now() - t0) / DURATION) * 100);
    num.textContent = Math.floor(p);
    if (p >= 100){ clearInterval(iv); setTimeout(done, 420); }
  }, 90);
  function done(){
    el.classList.add('done');
    started = true;
    /* deep link: ?scene=N (1-based) jumps straight to a scene */
    const q = parseInt(new URLSearchParams(location.search).get('scene'), 10);
    if (q >= 1 && q <= N){ progress = target = q - 1; }
    scenes[Math.round(progress)].classList.add('on', 'active');
    if (!reduce){ render(); requestAnimationFrame(tick); }
    else scenes.forEach(s => s.classList.add('on', 'active'));
  }
})();

/* ============ R&R GLOBAL LOGISTICS — BRAND BOOK ============ */
document.getElementById('yr').textContent = new Date().getFullYear();

const screens = Array.from(document.querySelectorAll('.screen'));
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- LOADER ---------- */
(function loader(){
  const el   = document.getElementById('loader');
  const fill = document.getElementById('loaderFill');
  const num  = document.getElementById('loaderNum');
  let p = 0;
  const tick = setInterval(() => {
    p += Math.random() * 12 + 4;
    if (p >= 100){ p = 100; clearInterval(tick); setTimeout(done, 350); }
    num.textContent = Math.floor(p);
    fill.style.width = p + '%';
  }, 130);
  function done(){
    el.classList.add('done');
    document.body.classList.add('loaded');
    startReveal(screens[0]);          // reveal intro immediately
  }
})();

/* ---------- SMOOTH SCROLL (Lenis) ---------- */
let lenis = null;
if (!reduce && window.Lenis){
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  function raf(t){ lenis.raf(t); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  if (window.ScrollTrigger){
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}
function goTo(i){
  const target = document.getElementById('s' + i) || screens[i];
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.3 });
  else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}

/* ---------- REVEALS + PARALLAX (GSAP) ---------- */
function startReveal(screen){
  screen.querySelectorAll('.reveal').forEach((el, i) => {
    setTimeout(() => el.classList.add('in'), 90 * i);
  });
}
if (window.ScrollTrigger){
  gsap.registerPlugin(ScrollTrigger);
  screens.forEach(sc => {
    // staggered reveal of children as the screen enters
    ScrollTrigger.create({
      trigger: sc, start: 'top 72%',
      onEnter: () => stagger(sc),
    });
    // parallax on the background layer
    const bg = sc.querySelector('.bg');
    if (bg && !reduce){
      gsap.fromTo(bg, { yPercent: -8 }, {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: sc, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
  });
}
function stagger(sc){
  const items = sc.querySelectorAll('.reveal:not(.in)');
  items.forEach((el, i) => setTimeout(() => el.classList.add('in'), 80 * i));
}

/* ---------- PROGRESS COUNTER ---------- */
const curEl = document.getElementById('counterCur');
const barEl = document.getElementById('counterBar');
const totalEl = document.getElementById('counterTotal');
totalEl.textContent = String(screens.length).padStart(2, '0');
const pad = n => String(n).padStart(2, '0');

let active = 0;
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting){
      active = screens.indexOf(e.target);
      curEl.textContent = pad(active + 1);
      barEl.style.width = ((active + 1) / screens.length * 100) + '%';
      setActiveMenu(active);
    }
  });
}, { threshold: 0.55 });
screens.forEach(s => io.observe(s));

/* ---------- SCROLL CUE ---------- */
const cue = document.getElementById('scrollcue');
window.addEventListener('scroll', () => {
  if (window.scrollY > window.innerHeight * 0.4) cue.classList.add('hide');
  else cue.classList.remove('hide');
}, { passive: true });

/* ---------- MENU ---------- */
const menu = document.getElementById('menu');
const menuList = document.getElementById('menuList');
const toggle = document.getElementById('menuToggle');
screens.forEach((s, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.innerHTML = `<i>${pad(i + 1)}</i>${s.dataset.label || 'Screen ' + i}`;
  b.addEventListener('click', () => { closeMenu(); goTo(i); });
  li.appendChild(b);
  menuList.appendChild(li);
});
const menuBtns = Array.from(menuList.querySelectorAll('button'));
function setActiveMenu(i){ menuBtns.forEach((b, k) => b.classList.toggle('active', k === i)); }
function openMenu(){ menu.classList.add('open'); toggle.classList.add('open'); }
function closeMenu(){ menu.classList.remove('open'); toggle.classList.remove('open'); }
toggle.addEventListener('click', () => menu.classList.contains('open') ? closeMenu() : openMenu());
document.querySelectorAll('[data-goto]').forEach(el =>
  el.addEventListener('click', e => { e.preventDefault(); goTo(+el.dataset.goto); }));

/* ---------- KEYBOARD NAV ---------- */
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMenu();
  if (e.key === 'ArrowDown' || e.key === 'PageDown'){ e.preventDefault(); goTo(Math.min(active + 1, screens.length - 1)); }
  if (e.key === 'ArrowUp'   || e.key === 'PageUp'){   e.preventDefault(); goTo(Math.max(active - 1, 0)); }
});

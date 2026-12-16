{
const $ = id => document.getElementById(id);
const root = document.documentElement;
root.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

// služby – zástupné, ceny doplní provozovna
const SVC = [['Pánský střih', ''], ['Fade / skin fade', ''], ['Úprava vousů', ''], ['Střih + vousy', ''], ['Dětský střih', '']];
$('svc').innerHTML = SVC.map((s, i) => `<li><small>${String(i + 1).padStart(2, '0')}</small><b>${s[0]}</b><span>— Kč<i>— min</i></span></li>`).join('');

// úvodní animace
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));

// navigace: pevná po scrollu, schová se při scrollu dolů
const nav = $('nav'), mbar = $('mbar');
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  nav.classList.toggle('solid', y > 40);
  nav.classList.toggle('hide', y > lastY && y > 400);
  lastY = y;
  const r = $('rezervace').getBoundingClientRect();
  mbar.classList.toggle('off', (r.top < innerHeight && r.bottom > 0) || y < innerHeight * 0.6);
  const st = $('stage').getBoundingClientRect();
  $('meter').style.width = Math.min(100, Math.max(0, -st.top / (st.height - innerHeight) * 100)) + '%';
}, { passive: true });

// odhalování
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); if (!e.target.classList.contains('step')) io.unobserve(e.target); } else if (e.target.classList.contains('step')) e.target.classList.remove('in'); }), { threshold: 0.35 });
document.querySelectorAll('.rv,.step,.final-a').forEach(el => io.observe(el));

// magnetická tlačítka
if (fine && !reduced) document.querySelectorAll('.mag').forEach(b => {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left - r.width / 2) * 0.25 + 'px'); b.style.setProperty('--my', (e.clientY - r.top - r.height / 2) * 0.35 + 'px'); });
  b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
});

// galerie
const gal = $('gal');
const step = d => { const f = gal.querySelector('figure'); gal.scrollBy({ left: d * (f.getBoundingClientRect().width + 16), behavior: reduced ? 'auto' : 'smooth' }); };
$('gp').addEventListener('click', () => step(-1)); $('gn').addEventListener('click', () => step(1));
gal.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });

// před / po
const bar = $('bar'), bav = bar.parentElement;
bar.addEventListener('input', () => bav.style.setProperty('--p', bar.value + '%'));

// kopírovat číslo
$('copy').addEventListener('click', async () => {
  const t = $('copyt');
  try { await navigator.clipboard.writeText('+420734293847'); t.textContent = 'Zkopírováno'; } catch { t.textContent = '+420 734 293 847'; }
  setTimeout(() => (t.textContent = '734 293 847'), 2200);
});

$('y').textContent = new Date().getFullYear();

// 3D až po vykreslení stránky, jen s WebGL a bez úsporného režimu dat
const canGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const save = navigator.connection && navigator.connection.saveData;
if (canGL && !save && !/no3d/.test(location.search) && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap')) {
  const go = () => import('./clipper.js').catch(err => console.warn('3D se nenačetlo, zůstává statický obrázek', err));
  // 3D startuje při první interakci; do té doby je vidět statický render téhož modelu (rychlé první načtení)
  const ev = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown', 'wheel'];
  const once = () => { ev.forEach(e => removeEventListener(e, once)); go(); };
  ev.forEach(e => addEventListener(e, once, { passive: true }));
}
}

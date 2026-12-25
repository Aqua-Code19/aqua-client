// Kleine Helfer der Webseite: Menü, Reiter, Einblenden, Schnee, Versionsnummer und die Figur zum Ausprobieren.
const $ = (selector) => document.querySelector(selector), all = (selector) => [...document.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Kopfzeile ---------- */
const nav = $('#nav'), menu = $('.menu'), header = $('header');
const show = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
menu.addEventListener('click', () => show(!nav.classList.contains('open')));
nav.addEventListener('click', () => show(false));
const scrolled = () => header.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', scrolled, { passive: true });
scrolled();

/* ---------- Version aus derselben Datei, die auch der Launcher liest ---------- */
fetch('version.json').then((answer) => answer.json()).then(({ text }) => {
  const { version, size } = JSON.parse(text);
  for (const node of all('[data-version]')) node.textContent = version;
  for (const node of all('[data-size]')) node.textContent = ` · ${Math.round(size / 1e6)} MB`;
}).catch(() => {});

/* ---------- Downloads zählen: nur eine Summe. Geladen wird immer direkt, auch wenn der Dienst gerade nicht antwortet ---------- */
for (const button of all('a[download]')) button.addEventListener('click', () => navigator.sendBeacon?.('https://dienst.aquastudio.duckdns.org/v1/download'));

/* ---------- Einblenden beim Scrollen ---------- */
if (!calm) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) {
      target.classList.add('in');
      seen.unobserve(target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const node of all('.reveal')) seen.observe(node);
  document.documentElement.classList.add('moving');
}

/* ---------- Reiter mit Bildern vom Launcher ---------- */
const tabs = all('[role="tab"]');
function choose(tab, focus = false) {
  for (const other of tabs) {
    const on = other === tab;
    other.setAttribute('aria-selected', on);
    other.tabIndex = on ? 0 : -1;
    document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
  }
  if (focus) tab.focus();
}
for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => choose(tab));
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    choose(tabs[(index + step + tabs.length) % tabs.length], true);
  });
}

// Bilder der anderen Reiter schon laden, bevor jemand klickt.
new IntersectionObserver(([{ isIntersecting }], watcher) => {
  if (!isIntersecting) return;
  watcher.disconnect();
  for (const image of all('.panels img')) image.loading = 'eager';
}, { rootMargin: '300px' }).observe($('.tour'));

/* ---------- Schnee im Einstieg ---------- */
const snow = $('#snow');
if (!calm) {
  const pen = snow.getContext('2d'), flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), size: 0.6 + Math.random() ** 3 * 2.6, speed: 0.02 + Math.random() * 0.04, sway: Math.random() * 6 }));
  let frame = 0, last = 0;
  const resize = () => {
    snow.width = snow.clientWidth;
    snow.height = snow.clientHeight;
  };
  const draw = (now) => {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    pen.clearRect(0, 0, snow.width, snow.height);
    pen.fillStyle = '#e4f3ff';
    for (const flake of flakes) {
      flake.y = (flake.y + flake.speed * delta) % 1;
      pen.globalAlpha = 0.25 + flake.size * 0.17;
      pen.beginPath();
      pen.arc((flake.x + Math.sin(now / 4000 + flake.sway) * 0.012) * snow.width, flake.y * snow.height, flake.size, 0, 7);
      pen.fill();
    }
    frame = requestAnimationFrame(draw);
  };
  resize();
  addEventListener('resize', resize);
  new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(frame);
    if (isIntersecting) frame = requestAnimationFrame(draw);
  }).observe(snow);
}

/* ---------- Figur zum Ausprobieren ---------- */
// Wird erst geladen, wenn man in die Nähe kommt. Ohne WebGL bleibt das Bild stehen.
const stage = $('#stage');
new IntersectionObserver(([{ isIntersecting }], watcher) => {
  if (!isIntersecting) return;
  watcher.disconnect();
  import('./figur.js').then(({ start }) => start($('#figure'), calm)).then((figure) => {
    stage.classList.add('ready');
    for (const button of all('[data-emote], [data-outfit]')) {
      button.disabled = false;
      button.addEventListener('click', () => {
        const { emote, outfit } = button.dataset, group = emote === undefined ? '[data-outfit]' : '[data-emote]';
        for (const other of all(group)) other.setAttribute('aria-pressed', other === button);
        if (emote === undefined) figure.wear(outfit);
        else figure.play(emote);
      });
    }
  }).catch(() => stage.classList.add('failed'));
}, { rootMargin: '500px' }).observe(stage);

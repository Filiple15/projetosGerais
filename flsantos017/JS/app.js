/* =========================================================
   Central de Links | João Filipe
   1. Configuração
   2. Tema claro/escuro
   3. Grupos do WhatsApp (ofertas e rifas)
   4. Navegação entre telas (hash) e animações
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 1. Configuração ----------
     Links dos grupos do WhatsApp. Exemplo: 'https://chat.whatsapp.com/XXXXXXXX'
     Enquanto um link estiver vazio, o card correspondente mostra "Em breve". */
  const OFERTAS_URL = 'https://chat.whatsapp.com/C0GobVY8Xe1AtbcU85ywnJ';
  const RIFAS_URL = '';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ---------- 2. Tema claro/escuro ---------- */
  const THEME_KEY = 'theme';
  const themeBtn = document.getElementById('themeToggle');
  const themeMeta = document.getElementById('themeColor');

  const readTheme = () => {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  };
  const saveTheme = (value) => {
    try { localStorage.setItem(THEME_KEY, value); } catch (e) { /* armazenamento indisponível */ }
  };

  function updateThemeColor() {
    if (!themeMeta) return;
    const dark = root.dataset.theme === 'dark';
    themeMeta.setAttribute('content', dark ? '#0a0a0b' : '#f6f6f7');
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
    updateThemeColor();
  }

  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');

  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    // Troca de tema com tinta, como no Nexus
    if (!document.startViewTransition || reduceMotion.matches) { applyTheme(next); return; }
    document.startViewTransition(() => applyTheme(next));
  });

  // Acompanha o tema do sistema enquanto a pessoa não escolher um manualmente
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    if (!readTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });

  /* ---------- 3. Grupos do WhatsApp ---------- */
  const groupLinks = [
    ['[data-offers]', OFERTAS_URL],
    ['[data-raffles]', RIFAS_URL],
  ];

  groupLinks.forEach(([selector, url]) => document.querySelectorAll(selector).forEach((el) => {
    if (url) {
      el.setAttribute('href', url);
      return;
    }
    el.classList.add('is-soon');
    el.removeAttribute('href');
    el.removeAttribute('target');
    el.removeAttribute('rel');
    el.setAttribute('aria-disabled', 'true');
    el.insertAdjacentHTML('beforeend', '<span class="badge">Em breve</span>');
  }));

  /* ---------- 4. Navegação entre telas ---------- */
  const views = {
    home:   { el: document.getElementById('view-home'),   title: 'João Filipe | Desenvolvedor' },
    topdev: { el: document.getElementById('view-topdev'), title: 'Top Dev | João Filipe' },
    sobre:  { el: document.getElementById('view-sobre'),  title: 'Sobre mim | João Filipe' },
  };
  const navLinks = document.querySelectorAll('[data-nav]');
  const curtain = document.getElementById('curtain');

  let active = null;
  let busy = false;
  // Seção que deve ficar em destaque ao abrir a próxima tela (ex.: card "Empresa Top Dev")
  let pendingSection = null;

  document.querySelectorAll('[data-goto]').forEach((link) => {
    link.addEventListener('click', () => { pendingSection = link.dataset.goto; });
  });

  const routeFromHash = () => {
    const key = location.hash.replace(/^#\/?/, '').split(/[?&]/)[0];
    return Object.prototype.hasOwnProperty.call(views, key) ? key : 'home';
  };

  function show(route, { moveFocus = true } = {}) {
    Object.entries(views).forEach(([key, view]) => {
      const on = key === route;
      view.el.hidden = !on;
      view.el.classList.toggle('is-active', on);
      view.el.classList.remove('is-leaving');
    });

    root.dataset.view = route;
    document.title = views[route].title;
    navLinks.forEach((link) => {
      if (link.dataset.nav === route) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    updateThemeColor();
    window.scrollTo(0, 0);

    const section = pendingSection ? views[route].el.querySelector('#' + pendingSection) : null;
    pendingSection = null;

    if (section) {
      // Leva a seção para o topo, logo abaixo da barra fixa
      const bar = document.querySelector('.topbar');
      const offset = (bar ? bar.offsetHeight : 0) + 20;
      const top = section.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      section.setAttribute('tabindex', '-1');
      section.focus({ preventScroll: true });
    } else if (moveFocus) {
      const target = views[route].el.querySelector('[data-focus]');
      if (target) target.focus({ preventScroll: true });
    }
  }

  // Troca simples: a tela atual some e a nova entra
  async function fadeTo(route) {
    const current = views[active].el;
    current.classList.add('is-leaving');
    await wait(180);
    show(route);
  }

  // Troca com a cortina: usada ao abrir a Top Dev
  async function curtainTo(route) {
    curtain.className = 'curtain is-covering';
    await wait(450);

    curtain.className = 'curtain is-covered is-loading';
    await wait(800);

    show(route);

    curtain.className = 'curtain is-revealing';
    await wait(560);

    curtain.className = 'curtain';
  }

  async function onRouteChange() {
    if (busy) return;
    const next = routeFromHash();
    if (next === active) return;

    busy = true;
    try {
      if (active === null) {
        show(next, { moveFocus: false });
      } else if (reduceMotion.matches) {
        show(next);
      } else if (next === 'topdev') {
        await curtainTo(next);
      } else {
        await fadeTo(next);
      }
      active = next;
    } finally {
      busy = false;
    }

    // Se a pessoa clicou em outra tela durante a animação, segue para ela
    if (routeFromHash() !== active) onRouteChange();
  }

  window.addEventListener('hashchange', onRouteChange);
  onRouteChange();
})();

/* ---------- Raposa ---------- */
(() => {
  const fox = document.getElementById('fox');
  const img = fox.querySelector('img');
  // 1 acena, 2 anda, 3 corre, 4 programa, 5 pula, 6 deita, 7 dorme, 8 comemora
  const poses = [1, 2, 3, 4, 5, 6, 7, 8];
  let i = 0, timer;
  const set = (n) => { img.src = './img/raposa/' + n + '.png'; };
  const next = () => { i = (i + 1) % poses.length; set(poses[i]); };
  const loop = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(next, 4500); };
  img.addEventListener('load', () => { fox.hidden = false; });
  poses.forEach((n) => { new Image().src = './img/raposa/' + n + '.png'; });
  set(1); loop();
  fox.addEventListener('click', () => { next(); loop(); });
})();

/* ---------- Top Dev ---------- */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.getElementById('troca');
  const palavras = ['programa', 'joga', 'estuda', 'cria'];
  let i = 0;
  setInterval(() => {
    i = (i + 1) % palavras.length;
    el.textContent = palavras[i];
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }, 2800);
  const olho = new IntersectionObserver((itens) => itens.forEach((it) => {
    if (it.isIntersecting) { it.target.classList.add('visto'); olho.unobserve(it.target); }
  }), { threshold: 0.08 });
  document.querySelectorAll('#view-topdev .group').forEach((s) => { s.classList.add('surge'); olho.observe(s); });
})();

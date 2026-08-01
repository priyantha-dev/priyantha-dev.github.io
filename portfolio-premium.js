(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector('.site-header');
  const nav = document.querySelector('#siteNav');
  const lang = ['pl', 'ru'].includes(root.lang) ? root.lang : 'en';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  root.classList.add('premium-ui');

  // Lightweight scroll progress and compact header state.
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  progressBar.innerHTML = '<span></span>';
  body.prepend(progressBar);
  const progressFill = progressBar.firstElementChild;

  let scrollQueued = false;
  const updateScrollUI = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    progressFill.style.transform = `scaleX(${ratio})`;
    header?.classList.toggle('is-scrolled', window.scrollY > 18);
    scrollQueued = false;
  };
  const queueScrollUpdate = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(updateScrollUI);
  };
  addEventListener('scroll', queueScrollUpdate, { passive: true });
  addEventListener('resize', queueScrollUpdate, { passive: true });
  updateScrollUI();

  // Keep body state synchronized with the existing mobile navigation.
  if (nav && 'MutationObserver' in window) {
    const syncNavState = () => body.classList.toggle('nav-open', nav.classList.contains('open'));
    new MutationObserver(syncNavState).observe(nav, { attributes: true, attributeFilter: ['class'] });
    syncNavState();
  }

  // Close mobile navigation when tapping outside the menu.
  document.addEventListener('pointerdown', event => {
    if (!nav?.classList.contains('open')) return;
    const menuButton = document.querySelector('#menuButton');
    if (nav.contains(event.target) || menuButton?.contains(event.target)) return;
    nav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });

  // Subtle card spotlight on pointer devices only.
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !reducedMotion.matches) {
    const cards = document.querySelectorAll('.skill-card,.about-profile-card,.project-card,.achievement-card,.journey-card,.market-card,.credential-card,.document-card,.channel-card,.contact-card');
    cards.forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  // Mobile quick-action dock. It appears after the user starts scrolling.
  const labels = {
    en: { home: 'Home', cv: 'CV', whatsapp: 'WhatsApp', contact: 'Contact', cvTitle: 'Professional CV - English', cvUrl: 'Priyantha-CV-English.pdf' },
    pl: { home: 'Start', cv: 'CV', whatsapp: 'WhatsApp', contact: 'Kontakt', cvTitle: 'CV zawodowe - Polski', cvUrl: 'Priyantha-CV-Polish.pdf' },
    ru: { home: 'Главная', cv: 'CV', whatsapp: 'WhatsApp', contact: 'Контакты', cvTitle: 'Профессиональное CV - English', cvUrl: 'Priyantha-CV-English.pdf' }
  }[lang];

  const dock = document.createElement('nav');
  dock.className = 'mobile-dock';
  dock.setAttribute('aria-label', lang === 'pl' ? 'Szybkie działania' : lang === 'ru' ? 'Быстрые действия' : 'Quick actions');
  dock.innerHTML = `
    <a href="#home" data-home class="dock-home" aria-label="${labels.home}"><span class="dock-icon" aria-hidden="true">⌂</span><span>${labels.home}</span></a>
    <a href="#" class="dock-cv protected-document-link" data-doc-title="${labels.cvTitle}" data-doc-url="${labels.cvUrl}" aria-label="${labels.cv}"><span class="dock-icon" aria-hidden="true">▤</span><span>${labels.cv}</span></a>
    <a href="https://wa.me/48696741450" class="dock-whatsapp" target="_blank" rel="noopener" aria-label="WhatsApp"><span class="dock-icon" aria-hidden="true">●</span><span>${labels.whatsapp}</span></a>
    <a href="#contact" class="dock-contact" aria-label="${labels.contact}"><span class="dock-icon" aria-hidden="true">✦</span><span>${labels.contact}</span></a>`;
  body.append(dock);

  const updateDock = () => {
    const shouldShow = window.innerWidth <= 700 && window.scrollY > 120 && !body.classList.contains('modal-open');
    dock.classList.toggle('visible', shouldShow);
    body.classList.toggle('mobile-dock-visible', shouldShow);
  };
  addEventListener('scroll', updateDock, { passive: true });
  addEventListener('resize', updateDock, { passive: true });
  if ('MutationObserver' in window) {
    new MutationObserver(updateDock).observe(body, { attributes: true, attributeFilter: ['class'] });
  }
  updateDock();

  // Improve external-link security without changing visible behaviour.
  document.querySelectorAll('a[target="_blank"]').forEach(link => {
    const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    link.setAttribute('rel', [...rel].join(' '));
  });
})();

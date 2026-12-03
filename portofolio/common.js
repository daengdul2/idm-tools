(() => {
  'use strict';

  const root = document.documentElement;
  const THEME_KEY = 'porto-theme';
  const CONTACT_EMAIL = 'daengdul2@gmail.com';
  const THEME_COLORS = { dark: '#0a0a0c', light: '#f3ede3' };

  const getTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

  function applyTheme(theme, persist = true) {
    root.dataset.theme = theme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[theme]);

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (error) {
        /* localStorage bisa diblokir; tema tetap berjalan untuk sesi ini */
      }
    }

    const button = document.getElementById('themeToggle');
    if (button) {
      const label = theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    }
  }

  function initTheme() {
    applyTheme(getTheme(), false);

    const button = document.getElementById('themeToggle');
    if (!button) return;

    button.addEventListener('click', () => {
      applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
    });
  }

  function initHeader() {
    const header = document.querySelector('.site-header');
    const progress = document.getElementById('scrollProgress');
    let ticking = false;

    const update = () => {
      const y = window.scrollY || window.pageYOffset || 0;

      if (header) header.classList.toggle('is-scrolled', y > 8);

      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const percent = max > 0 ? Math.min(100, (y / max) * 100) : 0;
        progress.style.width = `${percent}%`;
      }

      ticking = false;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function initNav() {
    const header = document.querySelector('.site-header');
    const menu = document.getElementById('menuToggle');
    const nav = document.getElementById('nav');

    if (!header || !menu || !nav) return;

    const setOpen = (open) => {
      header.classList.toggle('nav-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      document.body.classList.toggle('nav-lock', open);
    };

    menu.addEventListener('click', () => {
      setOpen(!header.classList.contains('nav-open'));
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });

    const desktop = window.matchMedia('(min-width: 761px)');
    const onChange = (event) => {
      if (event.matches) setOpen(false);
    };

    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    else desktop.addListener(onChange);
  }

  function initReveal() {
    const items = Array.from(document.querySelectorAll('.reveal'));
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    );

    items.forEach((item) => observer.observe(item));
  }

  function initFilters() {
    const buttons = Array.from(document.querySelectorAll('.filter'));
    const cards = Array.from(document.querySelectorAll('.work-card'));
    if (!buttons.length || !cards.length) return;

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const filter = button.dataset.filter || 'all';

        buttons.forEach((item) => {
          const active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });

        cards.forEach((card) => {
          const matches = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !matches);
          card.setAttribute('aria-hidden', String(!matches));

          if (matches) {
            window.setTimeout(() => card.classList.add('is-visible'), 40);
          }
        });
      });
    });
  }

  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    const image = document.getElementById('lightboxImg');
    const kind = document.getElementById('lightboxKind');
    const title = document.getElementById('lightboxTitle');
    const closeButton = document.getElementById('lightboxClose');
    const triggers = Array.from(document.querySelectorAll('.work-btn'));

    if (!lightbox || !image || !kind || !title || !closeButton) return;

    let lastTrigger = null;

    const open = (trigger) => {
      const source = trigger.querySelector('img');

      image.src = trigger.dataset.full || '';
      image.alt = source ? source.alt : trigger.dataset.title || '';
      kind.textContent = trigger.dataset.kind || '';
      title.textContent = trigger.dataset.title || '';
      lastTrigger = trigger;

      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      closeButton.focus();
    };

    const close = () => {
      if (lightbox.hidden) return;

      lightbox.hidden = true;
      document.body.classList.remove('lightbox-open');
      image.src = '';

      if (lastTrigger) lastTrigger.focus();
    };

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', () => open(trigger));
    });

    closeButton.addEventListener('click', close);

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) close();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });
  }

  function initForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const message = String(data.get('message') || '').trim();

      const subject = `Proyek dari ${name || 'portofolio'}`;
      const body = [
        'Halo Daengdul,',
        '',
        `Nama: ${name}`,
        `Email: ${email}`,
        '',
        message,
        '',
        '— dikirim dari porto.daengdul.my.id',
      ].join('\n');

      const button = form.querySelector('button[type="submit"]');
      const original = button ? button.innerHTML : '';

      if (button) {
        button.disabled = true;
        button.textContent = 'Membuka aplikasi email...';
      }

      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      window.setTimeout(() => {
        if (!button) return;
        button.disabled = false;
        button.innerHTML = original;
      }, 1800);
    });
  }

  function initYear() {
    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initHeader();
    initNav();
    initReveal();
    initFilters();
    initLightbox();
    initForm();
    initYear();
  });
})();

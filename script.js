(() => {
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const projects = Array.from(document.querySelectorAll('[data-categories]'));
  const layers = Array.from(document.querySelectorAll('.project-layer[data-layer]'));
  const countElement = document.getElementById('project-count');

  const applyFilter = (category) => {
    let visibleCount = 0;

    for (const item of projects) {
      const categories = (item.dataset.categories || '').split(/\s+/);
      const matches = category === 'all' || categories.includes(category);
      item.hidden = !matches;
      if (matches) visibleCount += 1;
    }

    for (const layer of layers) {
      const hasVisible = Array.from(layer.querySelectorAll('[data-categories]')).some(
        (item) => !item.hidden
      );
      layer.hidden = !hasVisible;
    }

    for (const btn of filterButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === category));
    }

    if (countElement) {
      countElement.textContent =
        visibleCount === 1 ? '1 projeto exibido' : `${visibleCount} projetos exibidos`;
    }
  };

  for (const btn of filterButtons) {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filter || 'all');
    });
  }

  // Scroll-spy na barra lateral.
  const navLinks = Array.from(document.querySelectorAll('.side-nav a[href^="#"]'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length === 0) return;

        const activeId = `#${visible[0].target.id}`;
        for (const link of navLinks) {
          if (link.getAttribute('href') === activeId) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      },
      { rootMargin: '-15% 0px -65% 0px', threshold: 0 }
    );

    for (const section of sections) {
      observer.observe(section);
    }
  }

  // Interação 3D suave apenas para ponteiros precisos e sem preferência por movimento reduzido.
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (finePointer && !reduceMotion) {
    const heroStage = document.querySelector('.hero-stage');
    const heroTilt = document.getElementById('hero-stack-tilt');
    if (heroStage && heroTilt) {
      let frameId = null;
      heroStage.addEventListener('pointermove', (event) => {
        const rect = heroStage.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        if (frameId) cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(() => {
          heroTilt.style.setProperty('--rx', `${(x * 14).toFixed(2)}deg`);
          heroTilt.style.setProperty('--ry', `${(-y * 12).toFixed(2)}deg`);
        });
      });

      heroStage.addEventListener('pointerleave', () => {
        heroTilt.style.setProperty('--rx', '0deg');
        heroTilt.style.setProperty('--ry', '0deg');
      });
    }

    const cards = Array.from(document.querySelectorAll('.featured-card'));
    for (const card of cards) {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        const rotateY = (px - 0.5) * 8;
        const rotateX = (0.5 - py) * 7;
        card.style.setProperty('--card-rx', `${rotateX.toFixed(2)}deg`);
        card.style.setProperty('--card-ry', `${rotateY.toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });

      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--card-rx', '0deg');
        card.style.setProperty('--card-ry', '0deg');
      });
    }
  }

  // Botão copiar e-mail.
  const TARGET_EMAIL = 'lucas_turuta@proton.me';
  const copyBtn = document.getElementById('copy-email-btn');
  const copyStatus = document.getElementById('copy-status');

  if (copyBtn && copyStatus) {
    let resetTimer = null;
    copyBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(TARGET_EMAIL);
        } else {
          const helper = document.createElement('textarea');
          helper.value = TARGET_EMAIL;
          helper.setAttribute('readonly', '');
          helper.style.position = 'absolute';
          helper.style.left = '-9999px';
          document.body.appendChild(helper);
          helper.select();
          document.execCommand('copy');
          document.body.removeChild(helper);
        }
        copyStatus.textContent = 'E-mail copiado';
      } catch {
        copyStatus.textContent = `Copie manualmente: ${TARGET_EMAIL}`;
      }

      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        copyStatus.textContent = '';
      }, 3000);
    });
  }

  // Formulário mailto.
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) {
        formStatus.textContent = 'Preencha todos os campos obrigatórios.';
        return;
      }

      const name = document.getElementById('contact-name').value.trim();
      const email = document.getElementById('contact-email').value.trim();
      const subject = document.getElementById('contact-subject').value.trim();
      const message = document.getElementById('contact-message').value.trim();

      const body = `Nome: ${name}\nE-mail: ${email}\n\n${message}`;
      const mailtoUrl = `mailto:${TARGET_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      contactForm.dataset.lastMailto = mailtoUrl;

      formStatus.textContent = '';
      const info = document.createTextNode(`Cliente de e-mail preparado para ${TARGET_EMAIL}. `);
      const fallbackLink = document.createElement('a');
      fallbackLink.href = mailtoUrl;
      fallbackLink.textContent = 'Abrir novamente';
      formStatus.append(info, fallbackLink);

      window.location.href = mailtoUrl;
    });
  }
})();

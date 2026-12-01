(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // 1. Filtros de projetos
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

  // 2. Scroll-spy na topbar
  const navLinks = Array.from(document.querySelectorAll('.top-nav a[href^="#"]'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length > 0) {
    const spyObserver = new IntersectionObserver(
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
      { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
    );

    for (const section of sections) {
      spyObserver.observe(section);
    }
  }

  // 3. Motor 3D em HTML5 Canvas no Hero (icosaedro + octaedro interno + anéis + pulsos)
  const heroSection = document.getElementById('topo');
  const heroCanvas = document.getElementById('hero-canvas');

  if (heroSection && heroCanvas && heroCanvas.getContext) {
    const ctx = heroCanvas.getContext('2d');
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawIco = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const icoVerts = rawIco.map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return [x / len, y / len, z / len];
    });
    const icoEdges = [];
    for (let i = 0; i < icoVerts.length; i++) {
      for (let j = i + 1; j < icoVerts.length; j++) {
        const d = Math.hypot(
          icoVerts[i][0] - icoVerts[j][0],
          icoVerts[i][1] - icoVerts[j][1],
          icoVerts[i][2] - icoVerts[j][2]
        );
        if (d < 1.15) icoEdges.push([i, j]);
      }
    }

    const octVerts = [
      [0.52, 0, 0], [-0.52, 0, 0],
      [0, 0.52, 0], [0, -0.52, 0],
      [0, 0, 0.52], [0, 0, -0.52],
    ];
    const octEdges = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ];

    const pulses = Array.from({ length: 7 }, (_, idx) => ({
      edge: (idx * 4) % icoEdges.length,
      t: idx / 7,
      speed: 0.006 + (idx % 3) * 0.0022,
    }));

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rotX = 0.36;
    let rotY = -0.45;
    let targetOffsetX = 0;
    let targetOffsetY = 0;
    let curOffsetX = 0;
    let curOffsetY = 0;
    let dragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let heroVisible = true;
    let rafId = null;

    const resizeHero = () => {
      const rect = heroSection.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      heroCanvas.width = Math.round(width * dpr);
      heroCanvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawHeroFrame(false);
    };

    const rotatePoint = ([x, y, z], ax, ay) => {
      const cosY = Math.cos(ay);
      const sinY = Math.sin(ay);
      const x1 = x * cosY + z * sinY;
      const z1 = -x * sinY + z * cosY;
      const cosX = Math.cos(ax);
      const sinX = Math.sin(ax);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      return [x1, y2, z2];
    };

    const project = ([x, y, z], cx, cy, radius) => {
      const fov = 3.8;
      const scale = fov / (fov + z);
      return [cx + x * radius * scale, cy + y * radius * scale, z, scale];
    };

    const drawHeroFrame = (advance) => {
      if (width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);

      if (advance && !reduceMotion) {
        if (!dragging) {
          rotY += 0.0032;
          rotX += 0.0011;
        }
        curOffsetX += (targetOffsetX - curOffsetX) * 0.08;
        curOffsetY += (targetOffsetY - curOffsetY) * 0.08;
      }

      const isWide = width >= 960;
      const cx = isWide ? width * 0.76 : width * 0.52;
      const cy = isWide ? height * 0.5 : height * 0.56;
      const radius = isWide ? Math.min(width * 0.19, height * 0.37, 210) : Math.min(width * 0.32, 145);

      const ax = rotX + curOffsetY * 0.45;
      const ay = rotY + curOffsetX * 0.55;

      // Grade espacial sutil de perspectiva abaixo do sólido
      ctx.save();
      ctx.strokeStyle = 'rgba(43, 63, 102, 0.28)';
      ctx.lineWidth = 1;
      for (let gx = -3; gx <= 3; gx++) {
        const p1 = project(rotatePoint([gx * 0.55, 1.45, -1.6], 0.18, ay * 0.2), cx, cy, radius);
        const p2 = project(rotatePoint([gx * 0.55, 1.45, 1.6], 0.18, ay * 0.2), cx, cy, radius);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
      for (let gz = -2; gz <= 2; gz++) {
        const p1 = project(rotatePoint([-1.65, 1.45, gz * 0.65], 0.18, ay * 0.2), cx, cy, radius);
        const p2 = project(rotatePoint([1.65, 1.45, gz * 0.65], 0.18, ay * 0.2), cx, cy, radius);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
      ctx.restore();

      // Anéis orbitais 3D
      const drawRing = (ringRadius, tiltX, tiltY, strokeStyle) => {
        ctx.beginPath();
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const pt = [Math.cos(angle) * ringRadius, 0, Math.sin(angle) * ringRadius];
          const p = project(rotatePoint(pt, tiltX, tiltY), cx, cy, radius);
          if (i === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 1;
        ctx.stroke();
      };

      drawRing(1.28, ax + 0.85, ay * 0.7, 'rgba(56, 189, 248, 0.22)');
      drawRing(1.42, ax - 0.65, -ay * 0.5, 'rgba(148, 163, 184, 0.14)');

      // Octaedro interno
      const projOct = octVerts.map((v) => project(rotatePoint(v, -ax * 0.9, -ay * 1.15), cx, cy, radius));
      ctx.lineWidth = 1;
      for (const [a, b] of octEdges) {
        const p1 = projOct[a];
        const p2 = projOct[b];
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }

      // Icosaedro externo ordenado por profundidade
      const projIco = icoVerts.map((v) => project(rotatePoint(v, ax, ay), cx, cy, radius));
      const sortedEdges = icoEdges
        .map(([a, b]) => ({ a, b, depth: (projIco[a][2] + projIco[b][2]) * 0.5 }))
        .sort((e1, e2) => e2.depth - e1.depth);

      for (const { a, b, depth } of sortedEdges) {
        const p1 = projIco[a];
        const p2 = projIco[b];
        const alpha = Math.max(0.14, Math.min(0.75, 0.45 - depth * 0.28));
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
        ctx.lineWidth = depth < 0 ? 1.45 : 0.95;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }

      // Vértices do icosaedro
      for (const p of projIco) {
        const alpha = Math.max(0.25, Math.min(0.95, 0.6 - p[2] * 0.3));
        ctx.fillStyle = `rgba(237, 242, 250, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p[0], p[1], p[2] < 0 ? 2.6 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pulsos de dados percorrendo arestas 3D
      for (const pulse of pulses) {
        if (advance && !reduceMotion) {
          pulse.t += pulse.speed;
          if (pulse.t >= 1) {
            pulse.t = 0;
            pulse.edge = (pulse.edge + 5) % icoEdges.length;
          }
        }
        const [a, b] = icoEdges[pulse.edge];
        const p1 = projIco[a];
        const p2 = projIco[b];
        const px = p1[0] + (p2[0] - p1[0]) * pulse.t;
        const py = p1[1] + (p2[1] - p1[1]) * pulse.t;
        ctx.fillStyle = '#7DD3FC';
        ctx.beginPath();
        ctx.arc(px, py, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tickHero = () => {
      if (!heroVisible || reduceMotion) {
        rafId = null;
        return;
      }
      drawHeroFrame(true);
      rafId = requestAnimationFrame(tickHero);
    };

    const startHeroLoop = () => {
      if (reduceMotion) {
        drawHeroFrame(false);
        return;
      }
      if (!rafId && heroVisible) {
        rafId = requestAnimationFrame(tickHero);
      }
    };

    resizeHero();
    startHeroLoop();

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        resizeHero();
        if (reduceMotion) drawHeroFrame(false);
      }).observe(heroSection);
    } else {
      window.addEventListener('resize', resizeHero);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) startHeroLoop();
        },
        { threshold: 0.05 }
      ).observe(heroSection);
    }

    if (!reduceMotion) {
      heroSection.addEventListener('pointermove', (event) => {
        const rect = heroSection.getBoundingClientRect();
        if (dragging) {
          const dx = event.clientX - lastPtrX;
          const dy = event.clientY - lastPtrY;
          rotY += dx * 0.008;
          rotX += dy * 0.008;
          lastPtrX = event.clientX;
          lastPtrY = event.clientY;
        } else if (finePointer) {
          targetOffsetX = ((event.clientX - rect.left) / rect.width - 0.5) * 1.1;
          targetOffsetY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.9;
        }
      });

      heroSection.addEventListener('pointerdown', (event) => {
        if (event.target.closest('a, button')) return;
        dragging = true;
        lastPtrX = event.clientX;
        lastPtrY = event.clientY;
      });

      window.addEventListener('pointerup', () => {
        dragging = false;
      });

      heroSection.addEventListener('pointerleave', () => {
        targetOffsetX = 0;
        targetOffsetY = 0;
      });
    }
  }

  // 4. Canvas Interativo de Fluxo na seção IA & Filosofia
  const aiCanvas = document.getElementById('ai-canvas');
  const stageTriggers = Array.from(document.querySelectorAll('[data-stage]'));

  if (aiCanvas && aiCanvas.getContext) {
    const actx = aiCanvas.getContext('2d');
    const stages = [
      { title: 'Especificação', sub: 'Contratos & domínio' },
      { title: 'IA + Zed', sub: 'Contexto delimitado' },
      { title: 'Testes reais', sub: 'Containers & suíte' },
      { title: 'Produção', sub: 'Revisão & deploy' },
    ];
    let aiW = 0;
    let aiH = 0;
    let activeStage = -1;
    let aiVisible = true;
    let aiRaf = null;
    let flowTick = 0;

    const resizeAi = () => {
      const rect = aiCanvas.getBoundingClientRect();
      aiW = Math.max(1, rect.width);
      aiH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      aiCanvas.width = Math.round(aiW * dpr);
      aiCanvas.height = Math.round(aiH * dpr);
      actx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawAiFrame(false);
    };

    const getNodes = () => {
      if (aiW < 560) {
        const cols = [aiW * 0.27, aiW * 0.73];
        const rows = [aiH * 0.29, aiH * 0.73];
        return [
          { x: cols[0], y: rows[0], w: Math.min(148, aiW * 0.4), h: 52 },
          { x: cols[1], y: rows[0], w: Math.min(148, aiW * 0.4), h: 52 },
          { x: cols[0], y: rows[1], w: Math.min(148, aiW * 0.4), h: 52 },
          { x: cols[1], y: rows[1], w: Math.min(148, aiW * 0.4), h: 52 },
        ];
      }
      const boxW = Math.min(205, (aiW - 120) / 4);
      const step = (aiW - 72) / 4;
      return stages.map((_, idx) => ({
        x: 36 + step * idx + step * 0.5,
        y: aiH * 0.5,
        w: boxW,
        h: 66,
      }));
    };

    const drawAiFrame = (advance) => {
      if (aiW === 0 || aiH === 0) return;
      actx.clearRect(0, 0, aiW, aiH);
      if (advance && !reduceMotion) {
        flowTick = (flowTick + 0.008) % 1;
      }

      const nodes = getNodes();

      // Conexões entre os estágios (0->1->2->3)
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const highlighted = activeStage === i || activeStage === i + 1;
        actx.strokeStyle = highlighted ? 'rgba(56, 189, 248, 0.75)' : 'rgba(43, 63, 102, 0.9)';
        actx.lineWidth = highlighted ? 1.8 : 1.25;
        actx.beginPath();
        actx.moveTo(a.x, a.y);
        actx.lineTo(b.x, b.y);
        actx.stroke();

        // Pacote luminoso viajando pela conexão
        const segT = (flowTick * 3 - i + 3) % 1;
        const px = a.x + (b.x - a.x) * segT;
        const py = a.y + (b.y - a.y) * segT;
        actx.fillStyle = '#38BDF8';
        actx.beginPath();
        actx.arc(px, py, 3.2, 0, Math.PI * 2);
        actx.fill();
      }

      // Caixas dos estágios
      nodes.forEach((node, idx) => {
        const isHot = activeStage === idx;
        const x = node.x - node.w / 2;
        const y = node.y - node.h / 2;

        actx.fillStyle = isHot ? '#151F35' : '#0A101D';
        actx.strokeStyle = isHot ? '#38BDF8' : '#2B3F66';
        actx.lineWidth = isHot ? 1.6 : 1;

        actx.beginPath();
        actx.roundRect(x, y, node.w, node.h, 7);
        actx.fill();
        actx.stroke();

        actx.fillStyle = isHot ? '#7DD3FC' : '#EDF2FA';
        actx.font = aiW < 560 ? '600 12px "IBM Plex Sans", sans-serif' : '600 13.5px "IBM Plex Sans", sans-serif';
        actx.textAlign = 'center';
        actx.textBaseline = 'middle';
        actx.fillText(stages[idx].title, node.x, node.y - 9);

        actx.fillStyle = '#94A3B8';
        actx.font = aiW < 560 ? '400 10.5px "IBM Plex Mono", monospace' : '400 11.5px "IBM Plex Mono", monospace';
        actx.fillText(stages[idx].sub, node.x, node.y + 11);
      });
    };

    const tickAi = () => {
      if (!aiVisible || reduceMotion) {
        aiRaf = null;
        return;
      }
      drawAiFrame(true);
      aiRaf = requestAnimationFrame(tickAi);
    };

    const startAiLoop = () => {
      if (reduceMotion) {
        drawAiFrame(false);
        return;
      }
      if (!aiRaf && aiVisible) {
        aiRaf = requestAnimationFrame(tickAi);
      }
    };

    resizeAi();
    startAiLoop();

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        resizeAi();
        if (reduceMotion) drawAiFrame(false);
      }).observe(aiCanvas);
    } else {
      window.addEventListener('resize', resizeAi);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        (entries) => {
          aiVisible = entries[0].isIntersecting;
          if (aiVisible) startAiLoop();
        },
        { threshold: 0.05 }
      ).observe(aiCanvas);
    }

    for (const el of stageTriggers) {
      const idx = Number(el.dataset.stage);
      const activate = () => {
        activeStage = idx;
        if (reduceMotion) drawAiFrame(false);
      };
      const deactivate = () => {
        activeStage = -1;
        if (reduceMotion) drawAiFrame(false);
      };
      el.addEventListener('pointerenter', activate);
      el.addEventListener('focusin', activate);
      el.addEventListener('pointerleave', deactivate);
      el.addEventListener('focusout', deactivate);
    }
  }

  // 5. Tilt 3D tátil nos cards em destaque
  if (finePointer && !reduceMotion) {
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

  // 6. Copiar e-mail e formulário mailto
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

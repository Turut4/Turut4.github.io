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

  // 3. Motor 3D Neuromancer Cyberspace em HTML5 Canvas (grade infinita + torres ICE + pacotes + telemetria)
  const heroSection = document.getElementById('topo');
  const heroCanvas = document.getElementById('hero-canvas');

  if (heroSection && heroCanvas && heroCanvas.getContext) {
    const ctx = heroCanvas.getContext('2d');

    const towers = [
      { gx: -2.2, gz: 2.2, w: 0.72, d: 0.72, h: 1.55, label: 'PG::16', rose: false, phase: 0.2 },
      { gx: -0.9, gz: 1.6, w: 0.82, d: 0.82, h: 2.45, label: 'GO::API', rose: true, phase: 1.1 },
      { gx: 0.55, gz: 1.3, w: 0.9, d: 0.9, h: 3.1, label: 'RAG::NLP', rose: false, phase: 2.0 },
      { gx: 1.95, gz: 2.0, w: 0.78, d: 0.78, h: 2.1, label: 'OCR::ONNX', rose: true, phase: 2.8 },
      { gx: -1.6, gz: 3.8, w: 0.85, d: 0.85, h: 2.25, label: 'DOCKER', rose: false, phase: 0.9 },
      { gx: -0.1, gz: 3.5, w: 0.95, d: 0.95, h: 3.5, label: 'NIX::KDE', rose: true, phase: 1.7 },
      { gx: 1.35, gz: 3.6, w: 0.82, d: 0.82, h: 2.65, label: 'NEST::TS', rose: false, phase: 3.4 },
      { gx: 2.25, gz: 3.7, w: 0.7, d: 0.7, h: 1.85, label: 'RUST::TUI', rose: false, phase: 4.1 },
      { gx: -2.5, gz: 5.2, w: 0.75, d: 0.75, h: 1.9, label: '', rose: false, phase: 2.3 },
      { gx: -0.9, gz: 5.4, w: 0.9, d: 0.9, h: 2.8, label: '', rose: false, phase: 0.5 },
      { gx: 0.75, gz: 5.2, w: 0.85, d: 0.85, h: 3.0, label: '', rose: true, phase: 3.9 },
      { gx: 2.2, gz: 5.1, w: 0.76, d: 0.76, h: 2.05, label: '', rose: false, phase: 1.4 },
    ];

    const packets = Array.from({ length: 14 }, (_, idx) => ({
      axis: idx % 2 === 0 ? 'z' : 'x',
      lane: ((idx % 7) - 3) * 0.95,
      pos: (idx * 0.71) % 7.5,
      speed: 0.032 + (idx % 4) * 0.011,
      rose: idx % 3 === 0,
    }));

    const codeSnippets = [
      '0x7F4A :: jwt.rs256',
      'POST /api/v1/jobs 202',
      'pg_trgm -> idx_scan',
      'ragas.faithfulness 0.94',
      'rapidocr.onnx [ready]',
      'outbox.worker -> ack',
      'hmac.sha256 verified',
      'zed::agent spec.ok',
    ];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let scrollZ = 0;
    let time = 0;
    let camYaw = -0.22;
    let camPitch = 0.24;
    let targetYaw = -0.22;
    let targetPitch = 0.24;
    let dragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let heroVisible = true;
    let rafId = null;

    const project3D = (x, y, z, cx, cy, scaleUnit) => {
      const cosY = Math.cos(camYaw);
      const sinY = Math.sin(camYaw);
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;

      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);
      const ry = y * cosP - rz1 * sinP;
      const rz = y * sinP + rz1 * cosP;

      const depth = rz + 5.6;
      if (depth <= 0.35) return null;
      const fov = 4.6;
      const s = (fov / depth) * scaleUnit;
      return [cx + rx * s, cy - ry * s, depth];
    };

    const drawLine3D = (a, b, stroke, lw = 1) => {
      if (!a || !b) return;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };

    const drawHeroFrame = (advance) => {
      if (width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);

      if (advance && !reduceMotion) {
        time += 0.018;
        scrollZ = (scrollZ + 0.024) % 1;
        camYaw += (targetYaw - camYaw) * 0.07;
        camPitch += (targetPitch - camPitch) * 0.07;
      }

      const isWide = width >= 960;
      const cx = isWide ? width * 0.7 : width * 0.56;
      const cy = isWide ? height * 0.64 : height * 0.66;
      const scaleUnit = isWide ? Math.min(width * 0.14, height * 0.26, 175) : Math.min(width * 0.24, 105);
      const floorY = -1.15;

      // 1. Grade perspectiva do Cyberspace (avançando continuamente)
      for (let gx = -5; gx <= 5; gx++) {
        const x = gx * 0.95;
        const pNear = project3D(x, floorY, -1.8, cx, cy, scaleUnit);
        const pFar = project3D(x, floorY, 7.6, cx, cy, scaleUnit);
        const edgeFade = 1 - Math.abs(gx) / 6.2;
        drawLine3D(pNear, pFar, `rgba(196, 181, 253, ${(0.16 * edgeFade).toFixed(3)})`, 1);
      }

      for (let gz = -1; gz <= 8; gz++) {
        const z = gz - scrollZ;
        const pLeft = project3D(-4.75, floorY, z, cx, cy, scaleUnit);
        const pRight = project3D(4.75, floorY, z, cx, cy, scaleUnit);
        const distFade = Math.max(0.03, Math.min(0.22, 0.24 - z * 0.025));
        drawLine3D(pLeft, pRight, `rgba(196, 181, 253, ${distFade.toFixed(3)})`, 1);
      }

      // 2. Pacotes de dados deslizando nos barramentos da grade
      for (const pkt of packets) {
        if (advance && !reduceMotion) {
          pkt.pos += pkt.speed;
          if (pkt.pos > 7.4) pkt.pos = -1.4;
        }
        const x1 = pkt.axis === 'z' ? pkt.lane : pkt.pos - 3.6;
        const z1 = pkt.axis === 'z' ? pkt.pos : pkt.lane + 2.8;
        const x2 = pkt.axis === 'z' ? pkt.lane : x1 + 0.55;
        const z2 = pkt.axis === 'z' ? z1 + 0.55 : z1;
        const a = project3D(x1, floorY, z1, cx, cy, scaleUnit);
        const b = project3D(x2, floorY, z2, cx, cy, scaleUnit);
        if (a && b) {
          drawLine3D(a, b, pkt.rose ? 'rgba(244, 184, 228, 0.78)' : 'rgba(196, 181, 253, 0.85)', 2);
          ctx.fillStyle = pkt.rose ? '#F4B8E4' : '#DDD6FE';
          ctx.beginPath();
          ctx.arc(b[0], b[1], 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Torres de dados 3D (ICE Monoliths) ordenadas de trás para frente
      const sortedTowers = towers
        .map((t) => {
          const center = project3D(t.gx, floorY + t.h * 0.5, t.gz, cx, cy, scaleUnit);
          return { t, depth: center ? center[2] : 999 };
        })
        .sort((a, b) => b.depth - a.depth);

      for (const { t, depth } of sortedTowers) {
        const hw = t.w * 0.5;
        const hd = t.d * 0.5;
        const pulseH = t.h + Math.sin(time * 1.4 + t.phase) * 0.08;
        const topY = floorY + pulseH;

        const b0 = project3D(t.gx - hw, floorY, t.gz - hd, cx, cy, scaleUnit);
        const b1 = project3D(t.gx + hw, floorY, t.gz - hd, cx, cy, scaleUnit);
        const b2 = project3D(t.gx + hw, floorY, t.gz + hd, cx, cy, scaleUnit);
        const b3 = project3D(t.gx - hw, floorY, t.gz + hd, cx, cy, scaleUnit);

        const t0 = project3D(t.gx - hw, topY, t.gz - hd, cx, cy, scaleUnit);
        const t1 = project3D(t.gx + hw, topY, t.gz - hd, cx, cy, scaleUnit);
        const t2 = project3D(t.gx + hw, topY, t.gz + hd, cx, cy, scaleUnit);
        const t3 = project3D(t.gx - hw, topY, t.gz + hd, cx, cy, scaleUnit);

        if (!b0 || !b1 || !b2 || !b3 || !t0 || !t1 || !t2 || !t3) continue;

        const fade = Math.max(0.22, Math.min(0.9, 1.15 - depth * 0.085));
        const edgeColor = t.rose
          ? `rgba(244, 184, 228, ${(fade * 0.72).toFixed(2)})`
          : `rgba(196, 181, 253, ${(fade * 0.72).toFixed(2)})`;

        // Faces translúcidas frontais e topo para dar volume real de monolito ICE
        ctx.fillStyle = `rgba(25, 22, 36, ${(0.58 * fade).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(b0[0], b0[1]);
        ctx.lineTo(b1[0], b1[1]);
        ctx.lineTo(t1[0], t1[1]);
        ctx.lineTo(t0[0], t0[1]);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = t.rose
          ? `rgba(244, 184, 228, ${(0.14 * fade).toFixed(2)})`
          : `rgba(196, 181, 253, ${(0.14 * fade).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(t0[0], t0[1]);
        ctx.lineTo(t1[0], t1[1]);
        ctx.lineTo(t2[0], t2[1]);
        ctx.lineTo(t3[0], t3[1]);
        ctx.closePath();
        ctx.fill();

        // Arestas wireframe do monolito
        drawLine3D(b0, b1, edgeColor, 1);
        drawLine3D(b1, b2, edgeColor, 0.8);
        drawLine3D(b3, b0, edgeColor, 0.8);
        drawLine3D(t0, t1, edgeColor, 1.35);
        drawLine3D(t1, t2, edgeColor, 1.1);
        drawLine3D(t2, t3, edgeColor, 1.1);
        drawLine3D(t3, t0, edgeColor, 1.35);
        drawLine3D(b0, t0, edgeColor, 1.2);
        drawLine3D(b1, t1, edgeColor, 1.2);
        drawLine3D(b2, t2, edgeColor, 0.85);
        drawLine3D(b3, t3, edgeColor, 0.85);

        // Barra interna de atividade subindo pelo bloco
        const scanRatio = (time * 0.35 + t.phase) % 1;
        const scanY = floorY + pulseH * scanRatio;
        const s0 = project3D(t.gx - hw, scanY, t.gz - hd, cx, cy, scaleUnit);
        const s1 = project3D(t.gx + hw, scanY, t.gz - hd, cx, cy, scaleUnit);
        drawLine3D(s0, s1, t.rose ? 'rgba(244, 184, 228, 0.85)' : 'rgba(221, 214, 254, 0.85)', 1.5);

        // Rótulo técnico sobre os monolitos principais
        if (t.label && isWide) {
          const topCenter = project3D(t.gx, topY + 0.24, t.gz, cx, cy, scaleUnit);
          if (topCenter) {
            ctx.font = '500 10.5px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = t.rose ? 'rgba(244, 184, 228, 0.88)' : 'rgba(221, 214, 254, 0.88)';
            ctx.fillText(t.label, topCenter[0], topCenter[1]);
          }
        }
      }

      // 4. Telemetria de código discreta no canto superior direito (desktop)
      if (isWide) {
        ctx.save();
        ctx.font = '400 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        const baseX = width - 28;
        const startY = 38;
        codeSnippets.forEach((line, idx) => {
          const activeLine = Math.floor(time * 1.4) % codeSnippets.length;
          const isCur = idx === activeLine;
          ctx.fillStyle = isCur ? 'rgba(221, 214, 254, 0.72)' : 'rgba(166, 158, 192, 0.26)';
          ctx.fillText(line, baseX, startY + idx * 18);
        });
        ctx.restore();
      }
    };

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
          targetYaw += dx * 0.004;
          targetPitch = Math.max(0.06, Math.min(0.55, targetPitch + dy * 0.003));
          lastPtrX = event.clientX;
          lastPtrY = event.clientY;
        } else if (finePointer) {
          const nx = (event.clientX - rect.left) / rect.width - 0.5;
          const ny = (event.clientY - rect.top) / rect.height - 0.5;
          targetYaw = -0.22 + nx * 0.32;
          targetPitch = 0.24 + ny * 0.16;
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
        if (!dragging) {
          targetYaw = -0.22;
          targetPitch = 0.24;
        }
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
        actx.strokeStyle = highlighted ? 'rgba(196, 181, 253, 0.8)' : 'rgba(62, 55, 87, 0.92)';
        actx.lineWidth = highlighted ? 1.8 : 1.25;
        actx.beginPath();
        actx.moveTo(a.x, a.y);
        actx.lineTo(b.x, b.y);
        actx.stroke();

        // Pacote luminoso viajando pela conexão
        const segT = (flowTick * 3 - i + 3) % 1;
        const px = a.x + (b.x - a.x) * segT;
        const py = a.y + (b.y - a.y) * segT;
        actx.fillStyle = '#C4B5FD';
        actx.beginPath();
        actx.arc(px, py, 3.2, 0, Math.PI * 2);
        actx.fill();
      }

      // Caixas dos estágios
      nodes.forEach((node, idx) => {
        const isHot = activeStage === idx;
        const x = node.x - node.w / 2;
        const y = node.y - node.h / 2;

        actx.fillStyle = isHot ? '#221E31' : '#14111D';
        actx.strokeStyle = isHot ? '#C4B5FD' : '#3E3757';
        actx.lineWidth = isHot ? 1.6 : 1;

        actx.beginPath();
        actx.roundRect(x, y, node.w, node.h, 7);
        actx.fill();
        actx.stroke();

        actx.fillStyle = isHot ? '#DDD6FE' : '#F2EFFA';
        actx.font = aiW < 560 ? '600 12px "IBM Plex Sans", sans-serif' : '600 13.5px "IBM Plex Sans", sans-serif';
        actx.textAlign = 'center';
        actx.textBaseline = 'middle';
        actx.fillText(stages[idx].title, node.x, node.y - 9);

        actx.fillStyle = '#A69EC0';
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

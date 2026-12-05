// Window controls, taskbar, start menu, tabs and the clock.
(() => {
  const wins = [...document.querySelectorAll('.win[data-task]')];
  const tasks = document.querySelector('.tasks');
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;

  wins.forEach((w) => {
    const name = w.dataset.task;
    const ctl = w.querySelector('.win__ctl');
    ctl.innerHTML =
      `<button type="button" data-a="min" aria-label="Minimize ${name}">${icon('i-min')}</button>` +
      `<button type="button" data-a="max" aria-label="Maximize ${name}">${icon('i-max')}</button>` +
      `<button type="button" class="x" data-a="close" aria-label="Close ${name}">${icon('i-x')}</button>`;
    const useId = w.querySelector('.win__icon use').getAttribute('href').slice(1);
    const t = document.createElement('button');
    t.type = 'button'; t.className = 'task'; t.innerHTML = icon(useId) + `<span>${name}</span>`;
    tasks.appendChild(t);
    w._task = t;
    // folder windows (writeups) start closed and have no taskbar button until opened
    const folder = w.hasAttribute('data-folder') || w.hasAttribute('data-app');
    if (folder) t.hidden = w.hidden;

    const restore = () => { w.hidden = false; t.hidden = false; w.classList.remove('is-min'); t.classList.remove('is-closed'); };
    t.addEventListener('click', () => { restore(); if (w.hasAttribute('data-app')) front(w); else w.scrollIntoView({ block: 'start' }); });
    ctl.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'min') { w.classList.toggle('is-min'); w.classList.remove('is-max'); }
      if (a === 'max') { w.classList.remove('is-min'); w.classList.toggle('is-max'); document.body.style.overflow = w.classList.contains('is-max') ? 'hidden' : ''; }
      if (a === 'close') { w.classList.remove('is-max'); document.body.style.overflow = ''; w.hidden = true; if (folder) t.hidden = true; else t.classList.add('is-closed'); }
    });
    w.querySelector('.win__bar').addEventListener('dblclick', () => ctl.querySelector('[data-a="max"]').click());
  });

  // drag windows by their title bar, like a desktop
  let top = 10;
  const front = (w) => { if (top > 30) { wins.forEach((x) => { x.style.zIndex = ''; }); top = 10; } w.style.zIndex = ++top; };
  const canDrag = () => matchMedia('(min-width: 640px) and (pointer: fine)').matches;
  wins.forEach((w) => {
    let sx, sy, ox = 0, oy = 0, base;
    const bar = w.querySelector('.win__bar');
    w.addEventListener('pointerdown', () => front(w));
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button') || w.classList.contains('is-max') || !canDrag()) return;
      sx = e.clientX; sy = e.clientY;
      const r = w.getBoundingClientRect(); base = { left: r.left - ox, top: r.top - oy, width: r.width };
      bar.setPointerCapture(e.pointerId); w.classList.add('is-dragging');
    });
    bar.addEventListener('pointermove', (e) => {
      if (!w.classList.contains('is-dragging')) return;
      let x = ox + e.clientX - sx, y = oy + e.clientY - sy;
      // keep the title bar reachable inside the screen
      const minX = 60 - base.left - base.width, maxX = innerWidth - 60 - base.left;
      const minY = 64 - base.top, maxY = innerHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--task-h')) - 34 - base.top;
      x = Math.min(maxX, Math.max(minX, x)); y = Math.min(maxY, Math.max(minY, y));
      w.style.transform = `translate(${x}px, ${y}px)`;
      w._x = x; w._y = y;
    });
    const end = () => {
      if (!w.classList.contains('is-dragging')) return;
      w.classList.remove('is-dragging'); ox = w._x || 0; oy = w._y || 0;
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  });

  // desktop icons: drag them anywhere, positions kept for the visit
  (() => {
    const icons = [...document.querySelectorAll('.desk .dicon')];
    if (!icons.length) return;
    let saved = {};
    try { saved = JSON.parse(sessionStorage.getItem('aj-icons') || '{}'); } catch (e) {}
    const key = (a) => a.getAttribute('href');
    const place = (a, x, y) => { a.style.transform = x || y ? `translate(${x}px, ${y}px)` : ''; a._x = x; a._y = y; };
    icons.forEach((a) => { const p = saved[key(a)]; place(a, p ? p[0] : 0, p ? p[1] : 0); });
    // an icon left off-screen on a smaller window goes back home
    const fit = () => icons.forEach((a) => { const r = a.getBoundingClientRect(); if (r.width && (r.right > innerWidth || r.bottom > innerHeight || r.left < 0)) place(a, 0, 0); });
    fit(); addEventListener('resize', fit);
    icons.forEach((a) => {
      let sx, sy, ox, oy, base, down = false, moved = false;
      a.addEventListener('dragstart', (e) => e.preventDefault());
      a.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !canDrag()) return;
        down = true; moved = false; sx = e.clientX; sy = e.clientY; ox = a._x; oy = a._y;
        const r = a.getBoundingClientRect(); base = { left: r.left - ox, top: r.top - oy, w: r.width, h: r.height };
        a.setPointerCapture(e.pointerId);
      });
      a.addEventListener('pointermove', (e) => {
        if (!down) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        moved = true; a.classList.add('is-dragging');
        const taskH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--task-h')) || 34;
        const x = Math.min(innerWidth - base.w - base.left - 4, Math.max(-base.left + 4, ox + dx));
        const y = Math.min(innerHeight - taskH - base.h - base.top - 4, Math.max(70 - base.top, oy + dy));
        place(a, Math.round(x), Math.round(y));
      });
      const end = () => {
        if (!down) return; down = false; a.classList.remove('is-dragging');
        if (!moved) return;
        saved[key(a)] = [a._x, a._y];
        try { sessionStorage.setItem('aj-icons', JSON.stringify(saved)); } catch (e) {}
        // a drag is not a click
        const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
        a.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => a.removeEventListener('click', stop, { capture: true }), 0);
      };
      a.addEventListener('pointerup', end);
      a.addEventListener('pointercancel', end);
    });
  })();

  // resize windows from the right edge, the bottom edge or the corner
  wins.forEach((w) => {
    ['e', 's', 'se'].forEach((dir) => {
      const h = document.createElement('div');
      h.className = `win__rs win__rs--${dir}`; h.setAttribute('aria-hidden', 'true');
      w.appendChild(h);
      let sx, sy, sw, sh;
      h.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !canDrag()) return;
        e.preventDefault(); front(w);
        const r = w.getBoundingClientRect();
        sx = e.clientX; sy = e.clientY; sw = r.width; sh = r.height;
        h.setPointerCapture(e.pointerId); w.classList.add('is-resizing');
      });
      h.addEventListener('pointermove', (e) => {
        if (!w.classList.contains('is-resizing')) return;
        const r = w.getBoundingClientRect();
        w.classList.add('is-sized');
        if (dir !== 's') w.style.width = Math.max(320, Math.min(innerWidth - r.left - 8, sw + e.clientX - sx)) + 'px';
        if (dir !== 'e') w.style.height = Math.max(160, sh + e.clientY - sy) + 'px';
      });
      const end = () => w.classList.remove('is-resizing');
      h.addEventListener('pointerup', end);
      h.addEventListener('pointercancel', end);
    });
  });

  // the window in view is the active task
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target._task && e.target._task.classList.toggle('is-active', e.isIntersecting)), { rootMargin: '-45% 0px -45% 0px' });
  wins.forEach((w) => io.observe(w));

  // start menu
  const start = document.querySelector('.start'), menu = document.getElementById('startmenu');
  const setMenu = (open) => { menu.hidden = !open; start.setAttribute('aria-expanded', String(open)); if (open) menu.querySelector('a').focus(); };
  start.addEventListener('click', (e) => { e.stopPropagation(); setMenu(menu.hidden); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!menu.hidden) { setMenu(false); start.focus(); }
    const max = document.querySelector('.win.is-max'); if (max) max.querySelector('[data-a="max"]').click();
  });

  // tabs
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const pick = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus();
      });
    });
  });

  // welcome screen, once per visit
  const boot = document.getElementById('boot');
  if (boot) {
    document.body.style.overflow = 'hidden';
    const done = () => {
      if (boot.classList.contains('is-done')) return;
      boot.classList.add('is-done'); document.body.style.overflow = '';
      try { sessionStorage.setItem('aj-booted', '1'); } catch (e) {}
      setTimeout(() => boot.remove(), 700);
    };
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 2600;
    setTimeout(done, wait);
    boot.addEventListener('click', done);
    document.addEventListener('keydown', done, { once: true });
  }

  // projects row: swipe with two fingers, drag with the mouse, or use the arrows
  document.querySelectorAll('.projects').forEach((row) => {
    const box = row.parentElement;
    const cards = [...row.querySelectorAll('.proj')];
    const btns = box.querySelectorAll('.proj-nav__btn');
    const count = box.querySelector('.proj-nav__count');
    if (!cards.length || !count) return;
    const step = () => (cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : row.clientWidth) || 1;
    const update = () => {
      const s = step(), first = Math.round(row.scrollLeft / s);
      const shown = Math.max(1, Math.round(row.clientWidth / s));
      const last = Math.min(cards.length, first + shown);
      count.textContent = `${first + 1}${last > first + 1 ? '–' + last : ''} of ${cards.length}`;
      btns[0].disabled = row.scrollLeft < 4;
      btns[1].disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
    };
    btns.forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: step() * Number(b.dataset.dir), behavior: 'smooth' })));
    row.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    row.addEventListener('keydown', (e) => {
      if (e.target !== row) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); btns[1].click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); btns[0].click(); }
    });
    // mouse drag (trackpads and touch already scroll natively)
    let down = false, moved = false, sx = 0, sl = 0;
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = row.scrollLeft;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; row.classList.add('is-grabbing'); }
      if (moved) row.scrollLeft = sl - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return; down = false;
      if (moved) {
        row.classList.remove('is-grabbing');
        const s = step(); row.scrollTo({ left: Math.round(row.scrollLeft / s) * s, behavior: 'smooth' });
        const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
        row.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => row.removeEventListener('click', stop, { capture: true }), 0);
      }
    });
    row.addEventListener('dragstart', (e) => e.preventDefault());
    row._update = update;
    update();
  });

  // desktop icons that open a program window (the CV viewer)
  document.querySelectorAll('[data-open]').forEach((a) => {
    const w = document.getElementById(a.dataset.open);
    if (!w) return;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      w.querySelectorAll('[data-src]').forEach((f) => { if (!f.getAttribute('src')) f.src = f.dataset.src; });
      w.hidden = false; w.classList.remove('is-min'); w._task.hidden = false; w._task.classList.remove('is-closed');
      front(w);
    });
  });

  // writeups: a folder opens its own window, one at a time
  const folders = wins.filter((w) => w.hasAttribute('data-folder'));
  if (folders.length) {
    const open = (w, scroll) => {
      folders.forEach((f) => { if (f !== w) { f.hidden = true; f._task.hidden = true; f.classList.remove('is-max'); } });
      w.hidden = false; w._task.hidden = false; w._task.classList.remove('is-closed'); w.classList.remove('is-min');
      front(w);
      const r = w.querySelector('.projects'); if (r) { r.scrollLeft = 0; r._update && r._update(); }
      if (scroll) w.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    };
    document.querySelectorAll('.folders a[href^="#"]').forEach((a) => {
      const w = document.getElementById(a.getAttribute('href').slice(1));
      if (!w || !folders.includes(w)) return;
      a.addEventListener('click', (e) => { e.preventDefault(); open(w, true); history.replaceState(null, '', '#' + w.id); });
    });
    const first = folders.find((f) => '#' + f.id === location.hash);
    if (first) open(first, true);
  }

  // clock
  const clock = document.getElementById('clock');
  const tick = () => { const d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); clock.dateTime = d.toISOString(); };
  tick(); setInterval(tick, 30000);
})();

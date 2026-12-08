(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const repoUrl = (repo) => `https://github.com/${GH_USER}/${repo}`;
  const zipUrl = (s) => `${repoUrl(s.repo)}/archive/refs/heads/${s.branch || 'main'}.zip`;

  WORKS.forEach((w, i) => { w.no = pad(i + 1); });

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  /* 首屏那朵花：身份切换时改 target，曲线会自己长过去 */
  const flower = { target: ROLES[0].k, dragging: false, onTap: null, onDrag: null, redraw: null };

  /* 花瓣：从一个点迸开 / 从顶上落下 */
  const PETALS = ['#C45C66', '#E8A87C', '#F7D6C8', '#FBF9F4'];
  function petal(x, y, size) {
    const p = document.createElement('i');
    p.className = 'petal';
    p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size * 1.6}px;background:${PETALS[Math.floor(Math.random() * PETALS.length)]}`;
    document.body.appendChild(p);
    return p;
  }
  function burst(x, y, n = 14, power = 1) {
    if (calm) return;
    for (let i = 0; i < n; i++) {
      const p = petal(x, y, 6 + Math.random() * 6);
      const a = Math.random() * Math.PI * 2, d = (50 + Math.random() * 90) * power, r0 = Math.random() * 360;
      p.animate([
        { transform: `translate(-50%,-50%) rotate(${r0}deg) scale(1)`, opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 50}px)) rotate(${r0 + Math.random() * 540 - 270}deg) scale(.3)`, opacity: 0 },
      ], { duration: 800 + Math.random() * 600, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }
  function petalRain() {
    if (calm) return;
    for (let i = 0; i < 80; i++) {
      const p = petal(Math.random() * innerWidth, -20, 7 + Math.random() * 8);
      const sway = Math.random() * 240 - 120, r0 = Math.random() * 360;
      p.animate([
        { transform: `translate(-50%,0) rotate(${r0}deg)`, opacity: 1 },
        { transform: `translate(calc(-50% + ${sway}px), ${innerHeight + 60}px) rotate(${r0 + Math.random() * 900 - 450}deg)`, opacity: .9 },
      ], { duration: 2400 + Math.random() * 2200, delay: Math.random() * 1400, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'backwards' }).onfinish = () => p.remove();
    }
  }

  /* ---------------------------------------------------------- 小组件 */
  const poster = (w) => {
    const g = w.glyph || w.title.slice(0, 1);
    return `<div class="poster-box"><div class="poster" style="--h:${w.tone ?? 30}"><b class="${g.length > 2 ? 'long' : ''}">${esc(g)}</b><span>${esc(w.en)}</span></div></div>`;
  };
  const cover = (w, eager) => (w.shot
    ? `<img src="${w.shot}" alt="${esc(w.title)} 截图" ${eager ? '' : 'loading="lazy"'} decoding="async">`
    : poster(w));

  const ICONS = {
    diagram: '<rect x="3" y="4" width="7" height="5" rx="1.2"/><rect x="14" y="4" width="7" height="5" rx="1.2"/><rect x="8.5" y="15" width="7" height="5" rx="1.2"/><path d="M6.5 9v3h11V9M12 12v3"/>',
    layers: '<path d="M12 3.5l9 4.5-9 4.5L3 8l9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16l9 4.5 9-4.5"/>',
    swatch: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="15" r="5.5"/>',
    search: '<path d="M13 3H6v18h5"/><path d="M13 3l5 5v3M13 3v5h5"/><circle cx="16" cy="16.5" r="3"/><path d="M18.2 18.7L21 21.5"/>',
    chart: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M8 16v-3M12 16V8M16 16v-5"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="M10 9.3v5.4l4.6-2.7z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
    merge: '<path d="M3 6h4c5 0 4 6 9 6h4M3 18h4c5 0 4-6 9-6"/><path d="M17.5 9l3 3-3 3"/>',
    book: '<path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5z"/><path d="M12 6.5v13"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    window: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M6.5 6.5h.01M9.5 6.5h.01"/>',
    down: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const sicon = (s, lg) => `<span class="sicon${lg ? ' lg' : ''}" style="--h:${s.tone}">${svg(s.icon)}</span>`;

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
  }

  async function copyText(text, msg = '已复制') {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      ta.remove();
    }
    toast(msg);
  }

  /* ---------------------------------------------------------- Hero */
  const hour = new Date().getHours();
  $('#greet').textContent = hour < 5 ? '夜深了' : hour < 11 ? '早上好' : hour < 13 ? '中午好' : hour < 18 ? '下午好' : hour < 23 ? '晚上好' : '夜深了';
  $('#awards').innerHTML = `<b>Awards</b>${PROFILE.awards.map((a) => `<span>${esc(a)}</span>`).join('')}`;

  const roleTabs = $('#roles');
  roleTabs.innerHTML = ROLES.map((r, i) => `
    <button class="role" type="button" role="tab" data-role="${i}" aria-selected="false">
      <span class="role-en">${esc(r.en)}</span>
      <b><span class="role-num" ${i === 0 ? 'id="stat-repos"' : ''} data-to="${esc(r.num)}">${esc(r.num)}</span>${r.unit ? `<sup>${esc(r.unit)}</sup>` : ''}</b>
      <span class="role-label">${esc(r.label)}</span>
    </button>`).join('');
  const roleText = $('#role-text');
  const roleLine = $('#role-line');
  let roleIdx = 0, autoRole = !calm, roleTimer = 0, swapTimer = 0;

  function setRole(i, animate = true) {
    roleIdx = (i + ROLES.length) % ROLES.length;
    const r = ROLES[roleIdx];
    $$('.role', roleTabs).forEach((t, j) => {
      t.classList.toggle('on', j === roleIdx);
      t.classList.toggle('auto', autoRole && j === roleIdx);
      t.setAttribute('aria-selected', j === roleIdx);
    });
    flower.target = r.k;
    if (flower.redraw) flower.redraw();
    clearTimeout(swapTimer);
    if (!animate || calm) {
      roleText.textContent = r.word;
      roleLine.textContent = r.line;
      return;
    }
    [roleText, roleLine].forEach((el) => { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); });
    swapTimer = setTimeout(() => { roleText.textContent = r.word; roleLine.textContent = r.line; }, 190);
  }
  function stopAutoRole() {
    autoRole = false;
    clearInterval(roleTimer);
    $$('.role', roleTabs).forEach((t) => t.classList.remove('auto'));
  }
  setRole(0, false);
  if (autoRole) {
    roleTimer = setInterval(() => {
      if (document.hidden || scrollY > innerHeight * 0.6 || flower.dragging) return;
      setRole(roleIdx + 1);
    }, 4200);
  }
  roleTabs.addEventListener('click', (e) => {
    const t = e.target.closest('.role');
    if (!t) return;
    stopAutoRole();
    setRole(+t.dataset.role);
  });
  $('#role-word').addEventListener('click', () => { stopAutoRole(); setRole(roleIdx + 1); });
  flower.onTap = (e) => { stopAutoRole(); setRole(roleIdx + 1); burst(e.clientX, e.clientY, 8, 0.7); };
  flower.onDrag = stopAutoRole;

  /* 数字滚动上来 */
  if (!calm) {
    $$('.role-num', roleTabs).forEach((el) => {
      if (!/^\d+$/.test(el.dataset.to)) return;
      const t0 = performance.now() + 500;
      el.textContent = '0';
      (function tick(now) {
        const p = Math.min(1, Math.max(0, (now - t0) / 1100));
        el.textContent = Math.round(+el.dataset.to * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(tick);
      }(performance.now()));
    });
  }

  /* ---------------------------------------------------------- 作品 */
  $('#spotlight').innerHTML = WORKS.filter((w) => w.shot).map((w, i) => `
    <a class="scard reveal" style="--d:${(i % 4) * 0.08}s" href="#/work/${w.id}" data-cat="${w.cat}" data-cursor="${w.live ? '预览' : '详情'}" data-tilt>
      <div class="media">${cover(w)}${w.live ? '<span class="media-pill"><i></i>实时预览</span>' : ''}</div>
      <div class="scard-meta">
        <span class="scard-kind">${esc(w.kind)}</span>
        <h3 class="scard-title">${esc(w.title)}</h3>
        <p class="scard-desc">${esc(w.desc)}</p>
      </div>
    </a>`).join('') + `
    <button class="lucky-tile reveal" id="lucky" type="button" data-cursor="试试" style="--d:.24s">
      <span class="lucky-mark" aria-hidden="true">?</span>
      <b>手气不错</b>
      <span>随机打开一个能玩的作品</span>
    </button>`;

  $('#index-count').textContent = WORKS.length;
  $('#index').innerHTML = WORKS.map((w) => `
    <li><a class="row" href="#/work/${w.id}" data-cat="${w.cat}" data-id="${w.id}">
      <span class="row-no">${w.no}</span>
      <span class="row-title">${esc(w.title)}<small>${esc(w.en)}</small></span>
      <span class="row-desc">${esc(w.desc)}</span>
      <span class="row-kind">${w.live ? '<i class="live"></i>' : ''}${esc(w.kind)}</span>
      <span class="row-go">${w.live ? '预览' : '详情'} →</span>
    </a></li>`).join('');

  function chips(el, cats, countOf, onPick) {
    el.innerHTML = cats.map((c, i) => `<button class="chip${i === 0 ? ' on' : ''}" type="button" role="tab" aria-selected="${i === 0}" data-cat="${c.id}">${esc(c.label)}<sup>${countOf(c.id)}</sup></button>`).join('');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      $$('.chip', el).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      onPick(b.dataset.cat);
    });
  }
  chips($('#work-chips'), WORK_CATS,
    (id) => (id === 'all' ? WORKS.length : WORKS.filter((w) => w.cat === id).length),
    (cat) => {
      const ok = (el) => cat === 'all' || el.dataset.cat === cat;
      $$('#index .row').forEach((r) => { r.parentElement.hidden = !ok(r); });
      let shown = 0;
      $$('#spotlight .scard').forEach((c) => { c.hidden = !ok(c); if (!c.hidden) { shown += 1; c.classList.add('in'); } });
      $('#lucky').hidden = cat !== 'all';
      $('#spotlight').hidden = shown === 0;
    });

  /* 手气不错：随机打开一个能玩的作品 */
  let lastLucky = '';
  $('#lucky').addEventListener('click', (e) => {
    const pool = WORKS.filter((w) => w.live && w.id !== lastLucky);
    const w = pool[Math.floor(Math.random() * pool.length)];
    lastLucky = w.id;
    burst(e.clientX, e.clientY, 10, 0.7);
    setTimeout(() => { location.hash = `#/work/${w.id}`; }, calm ? 0 : 260);
  });

  /* 列表悬停浮窗 */
  const peek = $('#peek');
  if (matchMedia('(hover: hover)').matches) {
    let cur = null;
    $('#index').addEventListener('pointermove', (e) => {
      const r = e.target.closest('.row');
      if (!r) { peek.classList.remove('on'); cur = null; return; }
      const w = WORKS.find((x) => x.id === r.dataset.id);
      // 只有真实截图的作品才弹预览图；只有字体海报的不弹
      if (!w || !w.shot) { peek.classList.remove('on'); cur = null; return; }
      if (cur !== w.id) {
        cur = w.id;
        peek.innerHTML = cover(w, true);
      }
      const x = Math.min(e.clientX + 28, innerWidth - 320);
      const y = Math.min(Math.max(e.clientY - 94, 12), innerHeight - 200);
      peek.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      peek.classList.add('on');
    });
    $('#index').addEventListener('pointerleave', () => { peek.classList.remove('on'); cur = null; });
    addEventListener('scroll', () => peek.classList.remove('on'), { passive: true });
  }

  /* ---------------------------------------------------------- Skill 商店 */
  const catLabel = (id) => (SKILL_CATS.find((c) => c.id === id) || {}).label || '';
  const installCmd = (s, tool = 'claude') => (s.root
    ? `git clone ${repoUrl(s.repo)}.git ~/.${tool}/skills/${s.repo}`
    : `git clone ${repoUrl(s.repo)}.git`);
  const starHtml = (s) => `<span class="star" data-stars="${s.repo}"${s.stars ? '' : ' hidden'}>★ ${s.stars}</span>`;

  const pick = SKILLS.find((s) => s.featured) || SKILLS[0];
  $('#store-hero').innerHTML = `
    <div class="store-feature reveal" data-skill="${pick.id}">
      <div>
        <p class="sf-label">本期推荐 · Editor’s Pick</p>
        <h3 class="sf-name">${esc(pick.name)}</h3>
        <p class="sf-tag">${esc(pick.tagline)}。${esc(pick.features[2])}。</p>
        <div class="sf-actions">
          <a class="btn btn-paper" href="${zipUrl(pick)}" data-get="${pick.id}">获取 ${svgInline('down')}</a>
          <button class="btn btn-line" type="button" data-copy="${pick.id}">复制安装命令</button>
        </div>
        <p class="sf-meta" style="margin-top:18px">${starHtml(pick)} ${esc(pick.lang)} · Claude Code / Cursor / Codex</p>
      </div>
      <div class="sf-art" aria-hidden="true">${figArt()}</div>
    </div>`;

  function svgInline(name) {
    return `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  }

  /* 推荐位插图：一张抽象的 Fig.1 */
  function figArt() {
    const box = (x, y, w, h, fill, label) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="11" font-family="ui-monospace,Menlo,monospace" fill="#16140F" opacity=".72">${label}</text></g>`;
    return `<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice">
      <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#F3F0E8" opacity=".6"/></marker></defs>
      <g stroke="#F3F0E8" stroke-opacity=".08">${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 34} 0V300"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 34 + 14}H480"/>`).join('')}</g>
      <rect x="150" y="44" width="180" height="212" rx="16" fill="none" stroke="#F3F0E8" stroke-opacity=".28" stroke-dasharray="4 5"/>
      <text x="162" y="64" font-size="10" font-family="ui-monospace,Menlo,monospace" fill="#F3F0E8" opacity=".5">METHOD</text>
      ${box(34, 126, 88, 48, '#F2C9BE', 'Input')}
      ${box(172, 80, 136, 40, '#F6E3B4', 'Encoder')}
      ${box(172, 132, 136, 40, '#CFE3D2', 'Agent Loop')}
      ${box(172, 184, 136, 40, '#C9D8EE', 'Fusion')}
      ${box(358, 126, 88, 48, '#E6C9E3', 'Output')}
      <g fill="none" stroke="#F3F0E8" stroke-opacity=".6" stroke-width="1.4" marker-end="url(#ah)">
        <path d="M122 150H140Q150 150 150 140V110Q150 100 160 100H170"/>
        <path d="M122 150H170"/>
        <path d="M122 150H140Q150 150 150 160V194Q150 204 160 204H170"/>
        <path d="M308 100H330Q340 100 340 110V140Q340 150 350 150H356"/>
        <path d="M308 152H356"/>
        <path d="M308 204H330Q340 204 340 194V160"/>
      </g>
      <text x="34" y="276" font-size="10" font-family="ui-monospace,Menlo,monospace" fill="#F3F0E8" opacity=".45">Fig. 1 — overview of the proposed framework</text>
    </svg>`;
  }

  $('#store-grid').innerHTML = SKILLS.map((s, i) => `
    <article class="skill reveal" style="--d:${(i % 3) * 0.08}s" data-cursor="详情" tabindex="0" role="button" aria-label="${esc(s.name)} 详情" data-skill="${s.id}" data-cat="${s.cat}"
      data-q="${esc([s.name, s.en, s.tagline, s.desc, catLabel(s.cat), s.repo].join(' ').toLowerCase())}">
      <div class="skill-top">
        ${sicon(s)}
        <div><h3 class="skill-name">${esc(s.name)}</h3><p class="skill-cat">${esc(catLabel(s.cat))} · ${esc(s.en)}</p></div>
        <a class="get" href="${zipUrl(s)}" data-get="${s.id}" data-cursor="" aria-label="下载 ${esc(s.name)}">获取</a>
      </div>
      <p class="skill-tagline">${esc(s.tagline)}</p>
      <p class="skill-desc">${esc(s.desc)}</p>
      <div class="skill-foot">
        <span class="skill-meta">${starHtml(s)}<span>${esc(s.lang)}</span><span>${esc(s.updated)}</span></span>
        <button class="copy" type="button" data-copy="${s.id}" data-cursor="">${svg('copy')}安装命令</button>
      </div>
    </article>`).join('');

  let skillCat = 'all';
  function filterSkills() {
    const q = $('#skill-search').value.trim().toLowerCase();
    let n = 0;
    $$('#store-grid .skill').forEach((el) => {
      const ok = (skillCat === 'all' || el.dataset.cat === skillCat) && (!q || el.dataset.q.includes(q));
      el.hidden = !ok;
      if (ok) { n += 1; el.classList.add('in'); }
    });
    $('#store-empty').hidden = n > 0;
  }
  chips($('#skill-chips'), SKILL_CATS,
    (id) => (id === 'all' ? SKILLS.length : SKILLS.filter((s) => s.cat === id).length),
    (cat) => { skillCat = cat; filterSkills(); });
  $('#skill-search').addEventListener('input', filterSkills);

  /* 商店里的点击：获取 / 复制 / 打开详情 */
  function onGet(a) {
    const b = a.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height / 2, 16);
    const s = SKILLS.find((x) => x.id === a.dataset.get);
    if (a.classList.contains('get')) {
      a.classList.add('done');
      a.textContent = '已获取';
      setTimeout(() => { a.classList.remove('done'); a.textContent = '获取'; }, 2600);
    }
    toast(`开始下载 ${s.repo}.zip`);
  }
  $('#skills').addEventListener('click', (e) => {
    const get = e.target.closest('[data-get]');
    if (get) { e.stopPropagation(); onGet(get); return; }
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      e.stopPropagation();
      copyText(installCmd(SKILLS.find((x) => x.id === cp.dataset.copy)), '已复制安装命令');
      burst(e.clientX, e.clientY, 8, 0.6);
      return;
    }
    const card = e.target.closest('[data-skill]');
    if (card) location.hash = `#/skill/${card.dataset.skill}`;
  });
  $('#skills').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.skill')) {
      e.preventDefault();
      location.hash = `#/skill/${e.target.dataset.skill}`;
    }
  });

  /* ---------------------------------------------------------- 关于 */
  $('#about-body').innerHTML = `
    <div class="reveal">
      <div class="about-who">
        <img class="avatar" src="${PROFILE.avatar}" alt="${esc(PROFILE.name)} 的头像" loading="lazy" onerror="this.style.visibility='hidden'">
        <div><b>${esc(PROFILE.name)} · ${esc(PROFILE.alias)}</b><span>${PROFILE.roles.map(esc).join(' · ')}</span></div>
      </div>
      <div class="about-bio">${PROFILE.bio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      <ul class="stack">${PROFILE.stack.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="contact">${PROFILE.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${esc(l.label)}<span>${esc(l.handle)} ↗</span></a>`).join('')}</div>
    </div>
    <div class="reveal" style="--d:.12s">
      <p class="hl-title">一些记号</p>
      <ul class="hl">${PROFILE.highlights.map((h) => `<li><span>${esc(h.year)}</span><p>${esc(h.text)}</p></li>`).join('')}</ul>
    </div>`;
  $$('.js-links').forEach((el) => { el.innerHTML = PROFILE.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(''); });

  /* ---------------------------------------------------------- 预览页 */
  const pv = $('#pv');
  const pvView = $('#pv-view');
  const pvFrame = $('#pv-frame');
  let pvWork = null;
  let coverTimer;

  function mountFrame(w) {
    clearTimeout(coverTimer);
    if (!w.live) {
      pvView.innerHTML = !w.shot ? '' : `<div class="pv-cover"><img src="${w.shot}" alt=""></div>
        <div class="pv-static"><p>这个作品暂时没有在线版本</p><a class="btn btn-paper btn-sm" href="${repoUrl(w.repo)}" target="_blank" rel="noopener">在 GitHub 查看源码 ↗</a></div>`;
      return;
    }
    pvView.innerHTML = `
      <iframe title="${esc(w.title)} 实时预览" src="${w.live}" allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope; clipboard-write" allowfullscreen></iframe>
      <div class="pv-cover">${w.shot ? `<img src="${w.shot}" alt="">` : ''}<span class="pv-loading"><i></i>正在加载实时预览</span></div>`;
    const cv = $('.pv-cover', pvView);
    const done = () => cv.classList.add('gone');
    $('iframe', pvView).addEventListener('load', done, { once: true });
    coverTimer = setTimeout(done, 12000);
    fitFrame();
  }

  /* 让嵌入的页面按「至少这么大」的画面渲染，放不下就整体等比缩小，避免内容被裁掉 */
  function fitFrame() {
    const f = $('iframe', pvView);
    if (!f || !pvWork) return;
    const W = pvView.clientWidth, H = pvView.clientHeight;
    if (!W || !H) return;
    const phone = pvFrame.dataset.device === 'phone' || innerWidth < 700;
    const [mw, mh] = phone ? [390, 760] : (pvWork.fit || [1280, 800]);
    const k = Math.min(1, W / mw, H / mh);
    f.style.width = `${W / k}px`;
    f.style.height = `${H / k}px`;
    f.style.transform = k < 1 ? `scale(${k})` : '';
  }
  if ('ResizeObserver' in window) new ResizeObserver(fitFrame).observe(pvView);

  function setDevice(d) {
    pvFrame.dataset.device = d;
    $$('#pv-device button').forEach((b) => b.classList.toggle('on', b.dataset.device === d));
  }

  function openPreview(id) {
    const i = WORKS.findIndex((w) => w.id === id);
    if (i < 0) return goHome();
    const w = WORKS[i];
    pvWork = w;
    const prev = WORKS[(i - 1 + WORKS.length) % WORKS.length];
    const next = WORKS[(i + 1) % WORKS.length];

    $('#pv-no').textContent = `No.${w.no}`;
    $('#pv-title').textContent = w.title;
    $('#pv-en').textContent = w.en;
    $('#pv-url').textContent = (w.live || repoUrl(w.repo)).replace(/^https?:\/\//, '').replace(/\/$/, '');
    const open = $('#pv-open');
    open.href = w.live || repoUrl(w.repo);
    open.innerHTML = `<span class="pv-open-label">${w.live ? '打开原站' : 'GitHub'}</span> <span aria-hidden="true">↗</span>`;
    $('#pv-device').hidden = !w.live;
    $('#pv-reload').hidden = !w.live;
    $('#pv-full').hidden = !w.live;
    pv.classList.toggle('pv--text', !w.live && !w.shot);
    $('.pv-body', pv).scrollTop = 0;
    setDevice('desktop');
    mountFrame(w);

    const links = [{ label: 'GitHub 仓库', repo: w.repo }, ...(w.more || [])];
    $('#pv-side').innerHTML = `
      <p class="pv-kind">${esc(w.kind)}${w.live ? '' : ' · 暂无在线版本'}</p>
      <h2 class="pv-name">${esc(w.title)}</h2>
      <p class="pv-lede">${esc(w.desc)}</p>
      <p class="pv-long">${esc(w.long)}</p>
      ${w.highlights ? `<div class="pv-block"><h4>亮点</h4><ul>${w.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
      ${w.controls ? `<div class="pv-block"><h4>操作</h4><p class="pv-keys">${esc(w.controls)}</p></div>` : ''}
      <div class="pv-block"><h4>标签</h4><div class="tags">${w.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>
      <div class="pv-block"><h4>链接</h4><div class="pv-links">${links.map((l) => `<a class="btn btn-line btn-sm" href="${repoUrl(l.repo)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div></div>
      <div class="pv-nav">
        <button type="button" data-go="${prev.id}"><small>← 上一个</small><b>${esc(prev.title)}</b></button>
        <button type="button" data-go="${next.id}"><small>下一个 →</small><b>${esc(next.title)}</b></button>
      </div>`;
    $('#pv-side').scrollTop = 0;

    if (pv.hidden) {
      pv.hidden = false;
      document.body.classList.add('locked');
      $('#pv-back').focus({ preventScroll: true });
    }
    document.title = `${w.title} · Daisy`;
  }

  function closePreview() {
    if (pv.hidden) return;
    clearTimeout(coverTimer);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    pv.hidden = true;
    pvView.innerHTML = '';
    pvWork = null;
  }

  $('#pv-back').addEventListener('click', goHome);
  $('#pv-device').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setDevice(b.dataset.device); });
  $('#pv-reload').addEventListener('click', () => pvWork && mountFrame(pvWork));
  $('#pv-full').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else (pvFrame.requestFullscreen || pvFrame.webkitRequestFullscreen)?.call(pvFrame);
  });
  $('#pv-side').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) location.replace(`#/work/${b.dataset.go}`);
  });

  /* ---------------------------------------------------------- Skill 详情 */
  const sheet = $('#sheet');
  const TOOLS = [['claude', 'Claude Code'], ['cursor', 'Cursor'], ['codex', 'Codex']];

  function openSheet(id) {
    const s = SKILLS.find((x) => x.id === id);
    if (!s) return goHome();
    $('#sheet-card').innerHTML = `
      <button class="sheet-close" type="button" data-close aria-label="关闭">×</button>
      <div class="sheet-head">
        ${sicon(s, true)}
        <div><h3 class="sheet-name" id="sheet-name">${esc(s.name)}</h3><p class="sheet-tag">${esc(s.tagline)}</p></div>
      </div>
      <div class="sheet-actions">
        <a class="btn btn-ink" href="${zipUrl(s)}" data-get="${s.id}">下载 ZIP ${svgInline('down')}</a>
        <a class="btn btn-ghost" href="${repoUrl(s.repo)}" target="_blank" rel="noopener">GitHub 仓库 ↗</a>
      </div>
      <div class="sheet-stats">
        <div><small>STAR</small><b data-stars-num="${s.repo}">${s.stars}</b></div>
        <div><small>语言</small><b>${esc(s.lang)}</b></div>
        <div><small>更新</small><b>${esc(s.updated)}</b></div>
        <div><small>价格</small><b>免费</b></div>
      </div>
      <p class="sheet-desc">${esc(s.desc)}</p>
      <h4>包含</h4>
      <ul class="sheet-feats">${s.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <div class="install-head">
        <h4>安装</h4>
        ${s.root ? `<div class="seg seg-light" id="tool-seg">${TOOLS.map(([k, l], i) => `<button type="button" data-tool="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>` : ''}
      </div>
      <div class="code"><code id="cmd">${esc(installCmd(s))}</code><button type="button" id="cmd-copy">复制</button></div>
      <p class="install-note">${s.root
    ? '在终端运行这一行，然后重新打开会话即可使用。也可以下载 ZIP，解压后放进对应的 skills 目录。'
    : '这个仓库里是一组技能与模版。克隆或下载后，按 README 把需要的目录放进你的 skills 文件夹。'}</p>`;
    sheet.hidden = false;
    document.body.classList.add('locked');
    $('.sheet-close', sheet).focus({ preventScroll: true });
    applyStars();

    $('#cmd-copy').onclick = () => copyText($('#cmd').textContent, '已复制安装命令');
    const seg = $('#tool-seg');
    if (seg) {
      seg.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        $$('button', seg).forEach((x) => x.classList.toggle('on', x === b));
        $('#cmd').textContent = installCmd(s, b.dataset.tool);
      };
    }
  }
  function closeSheet() { sheet.hidden = true; }
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return goHome();
    const get = e.target.closest('[data-get]');
    if (get) onGet(get);
  });

  /* ---------------------------------------------------------- 路由：预览页和 Skill 详情盖在页面上面 */
  const HOME_TITLE = document.title;
  function goHome() {
    history.replaceState(null, '', location.pathname + location.search);
    route();
  }
  function route() {
    const h = location.hash;
    let m;
    if ((m = h.match(/^#\/work\/([\w-]+)/))) {
      closeSheet();
      openPreview(m[1]);
    } else if ((m = h.match(/^#\/skill\/([\w-]+)/))) {
      closePreview();
      openSheet(m[1]);
    } else {
      closePreview();
      closeSheet();
      document.body.classList.remove('locked');
      document.title = HOME_TITLE;
    }
  }
  addEventListener('hashchange', route);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (!pv.hidden || !sheet.hidden) && !document.fullscreenElement) goHome();
  });

  /* ---------------------------------------------------------- 导航状态：滚到哪一段，滑块跟到哪一项 */
  const nav = $('#nav');
  const navInd = $('.nav-ind');
  const brandMark = $('.brand-mark');
  const secs = ['works', 'skills', 'about'].map((id) => $(`#${id}`));
  let curSec = null;
  $('.brand').addEventListener('click', (e) => burst(e.clientX, e.clientY, 12, 0.8));

  function moveInd() {
    const a = $('.nav-links a.on');
    navInd.style.opacity = a ? 1 : 0;
    if (a) { navInd.style.width = `${a.offsetWidth}px`; navInd.style.transform = `translateX(${a.offsetLeft}px)`; }
  }
  let ticking = false;
  function onScroll() {
    ticking = false;
    nav.classList.toggle('scrolled', scrollY > 8);
    const maxY = document.documentElement.scrollHeight - innerHeight;
    brandMark.style.transform = `rotate(${maxY > 0 ? (scrollY / maxY) * 360 : 0}deg)`;
    nav.classList.toggle('on-dark', $$('[data-dark]').some((el) => { const r = el.getBoundingClientRect(); return r.top <= 32 && r.bottom > 32; }));
    let cur = '';
    secs.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight * 0.4) cur = el.id; });
    if (cur !== curSec) {
      curSec = cur;
      $$('.nav-links a').forEach((a) => a.classList.toggle('on', a.dataset.nav === cur));
      moveInd();
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { onScroll(); moveInd(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  onScroll();

  /* ---------------------------------------------------------- 入场 */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('in'));
  }

  /* ---------------------------------------------------------- 玫瑰曲线 r = cos(kθ) */
  (function rose() {
    const c = $('#rose');
    if (!c) return;
    const ctx = c.getContext('2d');
    const label = $('#rose-k');
    const still = calm;
    let w = 0, h = 0, dpr = 1, mx = 0, tx = 0, visible = true, raf = 0, lastT = 0, kBase = flower.target;

    function resize() {
      const r = c.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      draw(lastT);
    }

    function draw(t) {
      lastT = t;
      mx += (tx - mx) * 0.04;
      kBase += (flower.target - kBase) * (still ? 1 : flower.dragging ? 0.25 : 0.05);
      if (Math.abs(flower.target - kBase) < 0.0004) kBase = flower.target;
      const k = kBase + 0.0035 + 0.0065 * (1 + Math.sin(t * 0.00025)) + mx * 0.008;
      const R = Math.min(w, h) * 0.43, cx = w / 2, cy = h / 2, rot = t * 0.00003 - Math.PI / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 坐标参考：外圈、刻度、十字轴
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(22,20,15,.13)';
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2, l = i % 6 === 0 ? 0.035 : 0.015;
        ctx.moveTo(cx + Math.cos(a) * R * 1.06, cy + Math.sin(a) * R * 1.06);
        ctx.lineTo(cx + Math.cos(a) * R * (1.06 + l), cy + Math.sin(a) * R * (1.06 + l));
      }
      ctx.stroke();
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(cx - R * 1.06, cy); ctx.lineTo(cx + R * 1.06, cy);
      ctx.moveTo(cx, cy - R * 1.06); ctx.lineTo(cx, cy + R * 1.06);
      ctx.stroke();
      ctx.setLineDash([]);

      // 曲线
      const turns = 16, N = turns * 240;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const th = (i / N) * turns * Math.PI * 2;
        const r = R * Math.cos(k * th);
        const x = cx + r * Math.cos(th + rot), y = cy + r * Math.sin(th + rot);
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = 'rgba(22,20,15,.5)';
      ctx.stroke();

      // 花心
      ctx.fillStyle = '#C45C66';
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, R * 0.022), 0, Math.PI * 2); ctx.fill();

      if (label) label.textContent = `k = ${k.toFixed(3)}`;
    }

    function loop(t) {
      if (visible) draw(t);
      raf = requestAnimationFrame(loop);
    }

    new ResizeObserver(resize).observe(c);
    resize();
    flower.redraw = still ? () => draw(lastT) : null;

    // 点一下：换下一个身份；按住拖：自己调 k
    let sx = 0, sk = 0, moved = 0;
    c.addEventListener('pointerdown', (e) => {
      sx = e.clientX; sk = flower.target; moved = 0;
      flower.dragging = true;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!flower.dragging) return;
      const dx = e.clientX - sx;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 5) flower.target = Math.min(12, Math.max(1, sk + dx * 0.012));
    });
    const end = (e) => {
      if (!flower.dragging) return;
      flower.dragging = false;
      if (moved > 5) {
        flower.target = Math.round(flower.target * 2) / 2;
        if (flower.onDrag) flower.onDrag();
        if (still) draw(lastT);
      } else if (e.type === 'pointerup' && flower.onTap) flower.onTap(e);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    if (still) return;
    addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; }, { passive: true });
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(c);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(loop);
    });
    raf = requestAnimationFrame(loop);
  }());

  /* ---------------------------------------------------------- GitHub 实时数据（失败就用本地数字） */
  let liveStars = null;
  function applyStars() {
    if (!liveStars) return;
    $$('[data-stars]').forEach((el) => {
      const n = liveStars[el.dataset.stars];
      if (n == null) return;
      el.textContent = `★ ${n}`;
      el.hidden = n === 0;
    });
    $$('[data-stars-num]').forEach((el) => {
      const n = liveStars[el.dataset.starsNum];
      if (n != null) el.textContent = n;
    });
  }
  (async function github() {
    try {
      const key = 'gh-repos-v1';
      let data = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (!data) {
        const res = await fetch(`https://api.github.com/users/${GH_USER}/repos?per_page=100`);
        if (!res.ok) return;
        const list = await res.json();
        data = { count: list.length, stars: Object.fromEntries(list.map((r) => [r.name, r.stargazers_count])) };
        sessionStorage.setItem(key, JSON.stringify(data));
      }
      liveStars = data.stars;
      applyStars();
      const el = $('#stat-repos');
      if (el && data.count) { el.dataset.to = data.count; el.textContent = data.count; }
    } catch { /* 离线或被限流：保持本地数字 */ }
  }());

  /* ---------------------------------------------------------- 跟随光标 */
  if (finePointer && !calm) {
    const cur = document.createElement('div');
    cur.className = 'cursor';
    cur.innerHTML = '<span></span>';
    document.body.appendChild(cur);
    const txt = cur.firstChild;
    let x = 0, y = 0, cx = 0, cy = 0, shown = false, moving = false;
    const step = () => {
      cx += (x - cx) * 0.24; cy += (y - cy) * 0.24;
      cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(x - cx) + Math.abs(y - cy) > 0.2) requestAnimationFrame(step); else moving = false;
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (!shown) { cx = x; cy = y; shown = true; cur.classList.add('show'); }
      const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      const label = t ? t.dataset.cursor : '';
      if (txt.textContent !== label) txt.textContent = label;
      cur.classList.toggle('big', !!label);
      if (!moving) { moving = true; requestAnimationFrame(step); }
    }, { passive: true });
    const hide = () => { shown = false; cur.classList.remove('show', 'big'); };
    document.documentElement.addEventListener('pointerleave', hide);
    addEventListener('pointerover', (e) => { if (e.target.tagName === 'IFRAME') hide(); });
    addEventListener('pointerdown', () => cur.classList.add('press'));
    addEventListener('pointerup', () => cur.classList.remove('press'));
  }

  /* ---------------------------------------------------------- 卡片跟着鼠标微微倾斜 */
  if (finePointer && !calm) {
    let tiltEl = null;
    const reset = () => {
      if (!tiltEl) return;
      const m = $('.media', tiltEl);
      m.classList.remove('tilting');
      m.style.transform = '';
      tiltEl = null;
    };
    addEventListener('pointermove', (e) => {
      const card = e.target.closest ? e.target.closest('[data-tilt]') : null;
      if (card !== tiltEl) reset();
      if (!card) return;
      tiltEl = card;
      const m = $('.media', card);
      const b = m.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      if (px < 0 || px > 1 || py < 0 || py > 1) { reset(); return; }
      m.classList.add('tilting');
      m.style.transform = `perspective(1100px) rotateX(${(0.5 - py) * 5}deg) rotateY(${(px - 0.5) * 6}deg)`;
      m.style.setProperty('--gx', `${px * 100}%`);
      m.style.setProperty('--gy', `${py * 100}%`);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
  }

  /* ---------------------------------------------------------- 彩蛋：敲出 daisy */
  let typed = '';
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target.matches && e.target.matches('input, textarea'))) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-5);
    if (typed === 'daisy') {
      typed = '';
      petalRain();
      toast('🌼 你发现了彩蛋：r = cos(kθ)');
    }
  });

  route();
})();

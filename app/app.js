(() => {
  'use strict';

  const STORAGE_KEY = 'shishu_sudhar_app_state_v1';
  const DEFAULT_DATA = window.SCHOOL_DEFAULT_DATA;
  const SCHOOL = DEFAULT_DATA.school;

  const ROLES = [
    { id: 'student', label: 'विद्यार्थी / अभिभावक', short: 'विद्यार्थी', desc: 'गृहकार्य, हाजिरी, नतिजा र सूचना' },
    { id: 'teacher', label: 'शिक्षक प्यानल', short: 'शिक्षक', desc: 'हाजिरी लगाउने, गृहकार्य र सूचना पठाउने' },
    { id: 'guest', label: 'अतिथि / भर्ना', short: 'अतिथि', desc: 'विद्यालय परिचय, कार्यक्रम र भर्ना' },
  ];

  const TABS = [
    { id: 'home', label: 'गृह', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"/>' },
    { id: 'notices', label: 'सूचना', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"/>' },
    { id: 'academics', label: 'शैक्षिक', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 14l9-5-9-5-9 5 9 5z"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 14l6.16-3.422A12.083 12.083 0 0121 15.6C18.2 17.5 15.2 18.5 12 18.5s-6.2-1-9-2.9a12.083 12.083 0 012.84-5.022L12 14z"/>' },
    { id: 'school', label: 'विद्यालय', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>' },
    { id: 'contact', label: 'सम्पर्क', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>' },
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function createInitialState() {
    const saved = loadPersisted();
    return {
      role: saved?.role || 'student',
      theme: saved?.theme || 'light',
      tab: 'home',
      academicSub: 'homework',
      noticeFilter: 'सबै',
      noticeSearch: '',
      selectedClass: 'कक्षा १०',
      resultQuery: '108001',
      notifUnread: typeof saved?.notifUnread === 'number' ? saved.notifUnread : 2,
      savedNotices: Array.isArray(saved?.savedNotices) ? saved.savedNotices : [1],
      notices: Array.isArray(saved?.notices) ? saved.notices : deepClone(DEFAULT_DATA.notices),
      homeworks: Array.isArray(saved?.homeworks) ? saved.homeworks : deepClone(DEFAULT_DATA.homeworks),
      students: Array.isArray(saved?.students) ? saved.students : deepClone(DEFAULT_DATA.students),
      admissions: Array.isArray(saved?.admissions) ? saved.admissions : [],
      feedbacks: Array.isArray(saved?.feedbacks) ? saved.feedbacks : [],
      admissionSubmitted: false,
      deferredInstallPrompt: null,
    };
  }

  let state = createInitialState();

  function persistState() {
    try {
      const payload = {
        role: state.role,
        theme: state.theme,
        notifUnread: state.notifUnread,
        savedNotices: state.savedNotices,
        notices: state.notices,
        homeworks: state.homeworks,
        students: state.students,
        admissions: state.admissions,
        feedbacks: state.feedbacks,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage full or disabled
    }
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#0b1220' : '#0f2d6b');
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    persistState();
    showToast(state.theme === 'dark' ? 'डार्क मोड सक्रिय भयो' : 'लाइट मोड सक्रिय भयो');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    const txt = document.getElementById('toast-message');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function openModal(html) {
    const backdrop = document.getElementById('modal-backdrop');
    const sheet = document.getElementById('modal-sheet');
    if (!backdrop || !sheet) return;
    sheet.innerHTML = html;
    backdrop.classList.remove('hidden');
    const closeBtn = sheet.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
  }

  function updateHash() {
    const next = state.tab === 'academics' ? `#academics/${state.academicSub}` : `#${state.tab}`;
    if (window.location.hash !== next) {
      history.replaceState(null, '', next);
    }
  }

  function parseHash() {
    const raw = (window.location.hash || '').replace(/^#/, '').trim();
    if (!raw) return;
    const [tab, sub] = raw.split('/');
    if (TABS.some((t) => t.id === tab)) {
      state.tab = tab;
      if (tab === 'academics' && ['homework', 'routine', 'attendance', 'result'].includes(sub)) {
        state.academicSub = sub;
      }
    }
  }

  function navigate(tabId, sub) {
    state.tab = tabId;
    if (sub) state.academicSub = sub;
    updateHash();
    renderNavigation();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setRole(roleId) {
    if (!ROLES.some((r) => r.id === roleId)) return;
    state.role = roleId;
    persistState();
    renderRoles();
    updateTopbarSubtitle();
    renderMain();
    const role = ROLES.find((r) => r.id === roleId);
    showToast(`भूमिका: ${role.label}`);
  }

  function updateTopbarSubtitle() {
    const el = document.getElementById('topbar-subtitle');
    const role = ROLES.find((r) => r.id === state.role);
    if (el && role) {
      el.textContent = `गाँजरी, डोटी • ${role.label}`;
    }
  }

  function renderRoles() {
    const sidebarRoles = document.getElementById('sidebar-roles');
    if (sidebarRoles) {
      sidebarRoles.innerHTML = ROLES.map((r) => `
        <button type="button" class="side-role-btn ${state.role === r.id ? 'active' : ''}" data-role="${r.id}">
          <div class="side-role-title">${escapeHtml(r.label)}</div>
          <div class="side-role-desc">${escapeHtml(r.desc)}</div>
        </button>
      `).join('');
    }
    const mobileBar = document.getElementById('mobile-role-bar');
    if (mobileBar) {
      mobileBar.innerHTML = ROLES.map((r) => `
        <button type="button" class="role-chip ${state.role === r.id ? 'active' : ''}" data-role="${r.id}">
          ${escapeHtml(r.short)}
        </button>
      `).join('');
    }
  }

  function renderNavigation() {
    const sideNav = document.getElementById('sidebar-nav');
    if (sideNav) {
      sideNav.innerHTML = TABS.map((t) => `
        <button type="button" class="side-nav-btn ${state.tab === t.id ? 'active' : ''}" data-nav="${t.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${state.tab === t.id ? '2.3' : '1.9'}">${t.icon}</svg>
          <span>${escapeHtml(t.label)}</span>
        </button>
      `).join('');
    }
    const bottomNav = document.getElementById('bottom-nav');
    if (bottomNav) {
      bottomNav.innerHTML = TABS.map((t) => `
        <button type="button" class="nav-item ${state.tab === t.id ? 'active' : ''}" data-nav="${t.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${state.tab === t.id ? '2.3' : '1.9'}">${t.icon}</svg>
          <span>${escapeHtml(t.label)}</span>
        </button>
      `).join('');
    }
  }

  function updateNotifBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    if (state.notifUnread > 0) {
      badge.textContent = String(state.notifUnread);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function tagClass(cat) {
    if (cat === 'परीक्षा') return 'tag-exam';
    if (cat === 'शुभकामना') return 'tag-wish';
    return 'tag-general';
  }

  function renderHome() {
    const pendingHw = state.homeworks.filter((h) => !h.done).length;
    const presentCount = state.students.filter((s) => s.status === 'P').length;
    const showInstallBanner = Boolean(state.deferredInstallPrompt);

    const roleStrip = state.role === 'teacher'
      ? `
        <div class="stats-grid">
          <button type="button" class="stat-card" data-academic="attendance">
            <div class="stat-val green">${presentCount}/${state.students.length}</div>
            <div class="stat-lbl">आज हाजिर</div>
          </button>
          <button type="button" class="stat-card" data-action="open-hw-modal">
            <div class="stat-val navy">+${pendingHw}</div>
            <div class="stat-lbl">गृहकार्य दिनुहोस्</div>
          </button>
          <button type="button" class="stat-card" data-action="open-admissions">
            <div class="stat-val gold">${state.admissions.length}</div>
            <div class="stat-lbl">भर्ना आवेदनहरू</div>
          </button>
        </div>`
      : state.role === 'student'
      ? `
        <div class="stats-grid">
          <button type="button" class="stat-card" data-academic="attendance">
            <div class="stat-val green">94%</div>
            <div class="stat-lbl">हाजिरी</div>
          </button>
          <button type="button" class="stat-card" data-academic="homework">
            <div class="stat-val navy">${pendingHw}</div>
            <div class="stat-lbl">बाँकी गृहकार्य</div>
          </button>
          <button type="button" class="stat-card" data-action="open-fees">
            <div class="stat-val green">चुक्ता</div>
            <div class="stat-lbl">शुल्क स्थिति</div>
          </button>
        </div>`
      : `
        <div class="card cta-row">
          <div>
            <div style="font-size:0.9rem;font-weight:800;">नयाँ शैक्षिक सत्रको भर्ना खुला!</div>
            <div class="muted-text">बालविकास (ECD) देखि कक्षा १० / १२ सम्म</div>
          </div>
          <button type="button" class="btn btn-primary" data-nav="school">अनलाइन आवेदन</button>
        </div>`;

    const actions = [
      { label: 'सूचना बोर्ड', color: 'blue', attr: 'data-nav="notices"', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"/>' },
      { label: 'गृहकार्य', color: 'green', attr: 'data-academic="homework"', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>' },
      { label: 'कक्षा तालिका', color: 'gold', attr: 'data-academic="routine"', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>' },
      { label: 'नतिजा जाँच', color: 'blue', attr: 'data-academic="result"', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>' },
      { label: 'हाजिरी', color: 'green', attr: 'data-academic="attendance"', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>' },
      { label: 'अनलाइन भर्ना', color: 'maroon', attr: 'data-nav="school"', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>' },
    ];

    const latest = state.notices.slice(0, 4);

    return `
      ${showInstallBanner ? `
        <div class="install-banner">
          <div>
            <div style="font-size:0.86rem;font-weight:800;">एप मोबाइलमा इन्स्टल गर्नुहोस्</div>
            <div style="font-size:0.74rem;color:#dbeafe;">होम स्क्रिनबाट एक ट्यापमै अफलाइन पनि चलाउन मिल्ने</div>
          </div>
          <button type="button" data-action="trigger-install">इन्स्टल</button>
        </div>` : ''}

      <div class="ticker" role="region" aria-label="ताजा सूचना">
        <span class="ticker-tag">ताजा</span>
        <div class="ticker-viewport">
          <div class="ticker-track">
            <span>📢 कक्षा १२ को परीक्षा आवेदन फाराम भर्ने सम्बन्धी सूचना जारी।</span>
            <span>🎓 कक्षा ९ रजिष्ट्रेसन र कक्षा १० परीक्षा फाराम यथासक्य चाँडो सम्पर्क गर्नुहोला।</span>
            <span>✨ स्थापना: ${escapeHtml(SCHOOL.established)} • ${escapeHtml(SCHOOL.tagline)}।</span>
            <span>📢 कक्षा १२ को परीक्षा आवेदन फाराम भर्ने सम्बन्धी सूचना जारी।</span>
            <span>🎓 कक्षा ९ रजिष्ट्रेसन र कक्षा १० परीक्षा फाराम यथासक्य चाँडो सम्पर्क गर्नुहोला।</span>
          </div>
        </div>
      </div>

      <section class="hero-card">
        <img src="./assets/campus-hero.jpg" alt="गाँजरी, डोटीको पहाडी विद्यालय परिसरको प्रतिनिधि दृश्य" class="hero-img" />
        <div class="hero-scrim"></div>
        <span class="hero-note">प्रतिनिधि तस्बिर</span>
        <div class="hero-body">
          <div class="hero-est">${escapeHtml(SCHOOL.established)} • ${escapeHtml(SCHOOL.address)}</div>
          <h2 class="hero-heading">${escapeHtml(SCHOOL.heroTitle)}</h2>
          <p class="hero-sub">${escapeHtml(SCHOOL.tagline)} — ${escapeHtml(SCHOOL.motto)}</p>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="section-title">
            ${state.role === 'teacher' ? 'शिक्षक ड्यासबोर्ड' : state.role === 'student' ? 'मेरो आजको विवरण' : 'भर्ना तथा जानकारी'}
            <span class="tag ${state.role === 'guest' ? 'tag-real' : 'tag-demo'}">${state.role === 'guest' ? 'वास्तविक' : 'नमुना डेटा'}</span>
          </h2>
          ${state.role === 'teacher' ? `<button type="button" class="link-btn" data-action="open-notice-modal">+ सूचना राख्नुहोस्</button>` : ''}
        </div>
        ${roleStrip}
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="section-title">द्रुत सेवाहरू</h2>
        </div>
        <div class="actions-grid">
          ${actions.map((a) => `
            <button type="button" class="action-tile" ${a.attr}>
              <div class="action-icon ${a.color}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${a.icon}</svg>
              </div>
              <span class="action-label">${escapeHtml(a.label)}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="section-title">हालका सूचनाहरू <span class="tag tag-real">Facebook</span></h2>
          <button type="button" class="link-btn" data-nav="notices">सबै हेर्नुहोस् →</button>
        </div>
        <div class="grid-2">
          ${latest.map((n) => `
            <button type="button" class="card card-interactive" data-open-notice="${n.id}">
              <div class="notice-meta">
                <span class="tag ${tagClass(n.cat)}">${escapeHtml(n.cat)}</span>
                <span class="subtle-text">${escapeHtml(n.date)}</span>
              </div>
              <h3 class="notice-title">${escapeHtml(n.title)}</h3>
              <p class="notice-summary">${escapeHtml(n.summary)}</p>
            </button>
          `).join('')}
        </div>
      </section>
    `;
  }

  function filteredNotices() {
    const q = state.noticeSearch.trim().toLowerCase();
    return state.notices.filter((n) => {
      const catOk = state.noticeFilter === 'सबै' || n.cat === state.noticeFilter;
      const qOk = !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }

  function buildNoticeListHtml() {
    const list = filteredNotices();
    if (!list.length) {
      return `<div class="card empty-state">कुनै सूचना भेटिएन। अर्को शब्द खोजेर हेर्नुहोस्।</div>`;
    }
    return list.map((n) => {
      const saved = state.savedNotices.includes(n.id);
      return `
        <article class="card">
          <div class="notice-meta">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              ${n.pinned ? '<span class="tag tag-exam">📌 मुख्य</span>' : ''}
              <span class="tag ${tagClass(n.cat)}">${escapeHtml(n.cat)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="subtle-text">${escapeHtml(n.date)}</span>
              <button type="button" class="save-btn ${saved ? 'saved' : ''}" data-save-notice="${n.id}" aria-label="${saved ? 'सेभ हटाउनुहोस्' : 'सेभ गर्नुहोस्'}">${saved ? '★' : '☆'}</button>
            </div>
          </div>
          <button type="button" class="card-interactive" style="border:0;padding:0;background:transparent;width:100%;text-align:left;" data-open-notice="${n.id}">
            <h3 class="notice-title">${escapeHtml(n.title)}</h3>
            <p class="notice-summary">${escapeHtml(n.summary)}</p>
          </button>
          <div class="notice-foot">
            <span>स्रोत: ${escapeHtml(n.source)}</span>
            <button type="button" class="link-btn" data-open-notice="${n.id}">पुरा पढ्नुहोस् →</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderNotices() {
    const cats = ['सबै', 'परीक्षा', 'सामान्य', 'शुभकामना'];
    return `
      <section class="section">
        <div class="section-head">
          <div>
            <h2 class="section-title">सूचना बोर्ड <span class="tag tag-real">वास्तविक</span></h2>
            <p class="muted-text" style="margin:2px 0 0;">स्कुलको Facebook पेजका हालका सूचनाहरू</p>
          </div>
          ${state.role === 'teacher' ? `<button type="button" class="btn btn-primary btn-sm" data-action="open-notice-modal">+ नयाँ सूचना</button>` : ''}
        </div>

        <div style="margin-bottom:10px;">
          <input type="search" id="notice-search" class="search-input" value="${escapeHtml(state.noticeSearch)}" placeholder="सूचना खोज्नुहोस्..." aria-label="सूचना खोज्नुहोस्" />
        </div>

        <div class="chip-row" style="margin-bottom:14px;">
          ${cats.map((c) => `
            <button type="button" class="filter-chip ${state.noticeFilter === c ? 'active' : ''}" data-notice-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>
          `).join('')}
        </div>

        <div class="grid-2" id="notice-list-grid">
          ${buildNoticeListHtml()}
        </div>
      </section>
    `;
  }

  function renderAcademics() {
    const subs = [
      { id: 'homework', label: 'गृहकार्य' },
      { id: 'routine', label: 'तालिका' },
      { id: 'attendance', label: 'हाजिरी' },
      { id: 'result', label: 'नतिजा' },
    ];
    let content = '';
    if (state.academicSub === 'homework') content = renderHomework();
    else if (state.academicSub === 'routine') content = renderRoutine();
    else if (state.academicSub === 'attendance') content = renderAttendance();
    else content = renderResult();

    return `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">शैक्षिक सेवाहरू <span class="tag tag-demo">नमुना डेटा</span></h2>
        </div>
        <div class="segmented" role="tablist">
          ${subs.map((s) => `
            <button type="button" role="tab" aria-selected="${state.academicSub === s.id}" class="seg-btn ${state.academicSub === s.id ? 'active' : ''}" data-academic="${s.id}">
              ${escapeHtml(s.label)}
            </button>
          `).join('')}
        </div>
        ${content}
      </section>
    `;
  }

  function renderHomework() {
    return `
      ${state.role === 'teacher' ? `
        <div style="margin-bottom:12px;">
          <button type="button" class="btn btn-primary btn-block" data-action="open-hw-modal">+ नयाँ गृहकार्य प्रकाशित गर्नुहोस्</button>
        </div>` : ''}
      <div class="grid-2">
        ${state.homeworks.map((h) => `
          <article class="card">
            <div class="hw-row">
              <button type="button" class="check-btn ${h.done ? 'done' : ''}" data-toggle-hw="${h.id}" aria-label="${h.done ? 'पूरा भएको' : 'पूरा चिन्ह लगाउनुहोस्'}">${h.done ? '✓' : ''}</button>
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span class="tag tag-general">${escapeHtml(h.subject)}</span>
                  <span class="subtle-text">म्याद: ${escapeHtml(h.due)}</span>
                </div>
                <div class="hw-title ${h.done ? 'done' : ''}">${escapeHtml(h.title)}</div>
                <div class="subtle-text">${escapeHtml(h.cls)} • ${escapeHtml(h.teacher)}</div>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderRoutine() {
    const classes = Object.keys(DEFAULT_DATA.routines);
    const rows = DEFAULT_DATA.routines[state.selectedClass] || [];
    return `
      <div class="chip-row" style="margin-bottom:12px;">
        ${classes.map((c) => `
          <button type="button" class="filter-chip ${state.selectedClass === c ? 'active' : ''}" data-routine-class="${escapeHtml(c)}">${escapeHtml(c)}</button>
        `).join('')}
      </div>
      <div class="list-card">
        ${rows.map((r) => `
          <div class="list-row ${r.isBreak ? 'is-break' : ''}">
            <div>
              <div style="font-size:0.86rem;font-weight:800;">${escapeHtml(r.sub)}</div>
              <div class="subtle-text mono">${escapeHtml(r.time)}</div>
            </div>
            ${r.room ? `<span class="tag tag-general">${escapeHtml(r.room)}</span>` : '<span class="tag tag-wish">ब्रेक</span>'}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderAttendance() {
    if (state.role === 'teacher') {
      const p = state.students.filter((s) => s.status === 'P').length;
      const a = state.students.filter((s) => s.status === 'A').length;
      const l = state.students.filter((s) => s.status === 'L').length;
      return `
        <div class="stats-grid" style="margin-bottom:12px;">
          <div class="stat-card"><div class="stat-val green">${p}</div><div class="stat-lbl">हाजिर (P)</div></div>
          <div class="stat-card"><div class="stat-val" style="color:var(--maroon-700);">${a}</div><div class="stat-lbl">अनुपस्थित (A)</div></div>
          <div class="stat-card"><div class="stat-val gold">${l}</div><div class="stat-lbl">ढिलो (L)</div></div>
        </div>
        <div class="list-card" style="margin-bottom:12px;">
          ${state.students.map((s) => `
            <div class="list-row">
              <div style="font-size:0.85rem;">
                <span class="mono subtle-text" style="margin-right:8px;">${escapeHtml(s.roll)}</span>
                <strong>${escapeHtml(s.name)}</strong>
              </div>
              <div class="att-controls">
                ${['P', 'A', 'L'].map((st) => `
                  <button type="button" class="att-btn ${s.status === st ? `active-${st}` : ''}" data-att-student="${s.id}" data-att-status="${st}">${st}</button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn btn-green btn-block" data-action="save-attendance">हाजिरी सेभ गर्नुहोस्</button>
      `;
    }

    return `
      <div class="stats-grid" style="margin-bottom:12px;">
        <div class="stat-card"><div class="stat-val green">94%</div><div class="stat-lbl">जम्मा हाजिरी</div></div>
        <div class="stat-card"><div class="stat-val navy">22</div><div class="stat-lbl">हाजिर दिन</div></div>
        <div class="stat-card"><div class="stat-val" style="color:var(--maroon-700);">1</div><div class="stat-lbl">अनुपस्थित</div></div>
      </div>
      <div class="card">
        <div style="font-size:0.86rem;font-weight:800;">मासिक हाजिरी विवरण (नमुना)</div>
        <div class="cal-grid">
          ${DEFAULT_DATA.studentAttendanceCalendar.map((d, i) => `
            <div class="cal-cell ${d}">${i + 1}</div>
          `).join('')}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;" class="subtle-text">
          <span>🟢 हाजिर (P)</span><span>🔴 अनुपस्थित (A)</span><span>🟡 ढिलो (L)</span><span>⚪ बिदा</span>
        </div>
      </div>
    `;
  }

  function renderResult() {
    const key = state.resultQuery.trim();
    const res = DEFAULT_DATA.results[key];
    return `
      <div class="card" style="margin-bottom:14px;">
        <label for="result-input" style="display:block;font-size:0.86rem;font-weight:800;margin-bottom:8px;">अनलाइन परीक्षा नतिजा जाँच</label>
        <form id="result-form" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="result-input" type="text" class="field mono" style="flex:1;min-width:160px;" value="${escapeHtml(state.resultQuery)}" placeholder="सिम्बल नं. (उदा: 108001)" />
          <button type="submit" class="btn btn-primary">नतिजा हेर्नुहोस्</button>
        </form>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px;" class="subtle-text">
          <span>नमुना सिम्बल नं.:</span>
          ${Object.keys(DEFAULT_DATA.results).map((k) => `
            <button type="button" class="filter-chip mono" style="padding:3px 10px;font-size:0.74rem;" data-sample-symbol="${k}">${k}</button>
          `).join('')}
        </div>
      </div>

      ${res ? `
        <div class="list-card">
          <div class="result-head">
            <div>
              <div style="font-size:1.05rem;font-weight:800;">${escapeHtml(res.name)}</div>
              <div style="font-size:0.78rem;color:#dbeafe;margin-top:2px;">${escapeHtml(res.cls)} • ${escapeHtml(res.exam)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.7rem;color:#e2e8f0;">GPA</div>
              <div class="gpa-num">${escapeHtml(res.gpa)}</div>
            </div>
          </div>
          <div class="marks-row header">
            <span>विषय</span><span class="num">प्राप्तांक</span><span style="text-align:right;">ग्रेड</span>
          </div>
          ${res.marks.map(([sub, score, grade]) => `
            <div class="marks-row">
              <strong>${escapeHtml(sub)}</strong>
              <span class="num mono">${escapeHtml(score)}</span>
              <span class="grade">${escapeHtml(grade)}</span>
            </div>
          `).join('')}
          <div class="result-foot">नतिजा: ${escapeHtml(res.status)} (नमुना मार्कसिट)</div>
        </div>
      ` : `
        <div class="card empty-state">सिम्बल नं. <strong>${escapeHtml(key)}</strong> भेटिएन। नमुनाको लागि 108001, 108002 वा 108003 प्रयोग गर्नुहोस्।</div>
      `}
    `;
  }

  function renderSchool() {
    return `
      <section class="section">
        <div class="card">
          <div style="display:flex;align-items:center;gap:14px;">
            <img src="./assets/crest.svg" alt="स्कुल लोगो" class="crest-inline" />
            <div>
              <h2 style="margin:0;font-size:1.05rem;font-weight:800;">${escapeHtml(SCHOOL.nameNp)}</h2>
              <p class="subtle-text" style="margin:3px 0 0;">${escapeHtml(SCHOOL.established)} • ${escapeHtml(SCHOOL.address)}</p>
            </div>
          </div>
          <p class="muted-text" style="margin:12px 0 0;font-size:0.84rem;line-height:1.65;">${escapeHtml(SCHOOL.about)}</p>
          <div class="quote-box">
            “${escapeHtml(SCHOOL.principalMessage)}”
            <div style="font-style:normal;font-weight:800;font-size:0.76rem;margin-top:6px;">— प्रधानाध्यापक, श्री शिशु सुधार मा.वि.</div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="section-title">शैक्षिक कार्यक्रमहरू <span class="tag tag-real">वेबसाइट / FB</span></h2>
        </div>
        <div class="grid-2">
          ${SCHOOL.programs.map((p) => `
            <article class="card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
                <h3 style="margin:0;font-size:0.88rem;font-weight:800;color:var(--navy-700);">${escapeHtml(p.title)}</h3>
                <span class="tag tag-general">${escapeHtml(p.source)}</span>
              </div>
              <p class="muted-text" style="margin:0;">${escapeHtml(p.desc)}</p>
            </article>
          `).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="section-title">विद्यालयका विशेषताहरू</h2>
        </div>
        <div class="grid-2">
          ${SCHOOL.highlights.map((h) => `
            <div class="card">
              <div style="font-size:0.86rem;font-weight:800;">${escapeHtml(h.title)}</div>
              <p class="muted-text" style="margin:4px 0 0;">${escapeHtml(h.desc)}</p>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="section">
        <div class="card">
          <div class="section-head" style="margin-bottom:12px;">
            <h2 class="section-title">अनलाइन भर्ना आवेदन <span class="tag tag-demo">स्थानीय सेभ</span></h2>
            ${state.admissions.length ? `<button type="button" class="link-btn" data-action="open-admissions">आवेदनहरू (${state.admissions.length})</button>` : ''}
          </div>
          ${state.admissionSubmitted ? `
            <div class="card" style="background:var(--green-50);border-color:rgba(22,101,52,0.28);">
              <div style="font-weight:800;font-size:0.88rem;color:var(--green-700);">✅ भर्ना आवेदन सुरक्षित भयो!</div>
              <p class="muted-text" style="margin:6px 0 10px;">तपाईंको आवेदन यही डिभाइसमा सुरक्षित गरिएको छ। शिक्षक प्यानलमा "आवेदनहरू" बाट हेर्न सकिन्छ।</p>
              <button type="button" class="btn btn-outline btn-sm" data-action="reset-admission-form">अर्को आवेदन भर्नुहोस्</button>
            </div>
          ` : `
            <form id="admission-form" class="form-grid">
              <input name="studentName" required type="text" class="field" placeholder="विद्यार्थीको पूरा नाम" />
              <div class="form-row-2">
                <select name="grade" class="field">
                  <option>बालविकास (ECD)</option>
                  <option>कक्षा १–५</option>
                  <option>कक्षा ६–८</option>
                  <option selected>कक्षा ९</option>
                  <option>कक्षा १०</option>
                  <option>कक्षा ११</option>
                </select>
                <input name="phone" required type="tel" class="field" placeholder="अभिभावकको फोन" />
              </div>
              <input name="address" type="text" class="field" placeholder="ठेगाना (वडा / टोल)" />
              <button type="submit" class="btn btn-primary btn-block">आवेदन पठाउनुहोस्</button>
            </form>
          `}
        </div>
      </section>
    `;
  }

  function renderContact() {
    return `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">सम्पर्क विवरण <span class="tag tag-real">वास्तविक</span></h2>
        </div>
        <div class="list-card">
          <a href="tel:${escapeHtml(SCHOOL.phone)}" class="contact-item">
            <div class="contact-icon green">📞</div>
            <div style="min-width:0;flex:1;">
              <div class="subtle-text">फोन नम्बर</div>
              <div style="font-size:0.88rem;font-weight:800;">${escapeHtml(SCHOOL.phone)}</div>
            </div>
            <span class="tag tag-real">कल गर्नुहोस्</span>
          </a>
          <a href="mailto:${escapeHtml(SCHOOL.email)}" class="contact-item">
            <div class="contact-icon blue">✉️</div>
            <div style="min-width:0;flex:1;">
              <div class="subtle-text">इमेल ठेगाना</div>
              <div style="font-size:0.86rem;font-weight:800;word-break:break-all;">${escapeHtml(SCHOOL.email)}</div>
            </div>
            <span class="tag tag-general">इमेल</span>
          </a>
          <div class="contact-item">
            <div class="contact-icon gold">📍</div>
            <div style="min-width:0;flex:1;">
              <div class="subtle-text">ठेगाना</div>
              <div style="font-size:0.86rem;font-weight:800;">${escapeHtml(SCHOOL.address)}</div>
              <div class="subtle-text">${escapeHtml(SCHOOL.distanceNote)}</div>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="grid-2">
          <a href="${escapeHtml(SCHOOL.facebook)}" target="_blank" rel="noopener" class="card card-interactive">
            <div style="font-weight:800;color:#1877f2;font-size:0.9rem;">Facebook पेज ↗</div>
            <div class="subtle-text" style="margin-top:3px;">${escapeHtml(SCHOOL.facebookFollowers)} • नवीनतम पोस्ट र फोटोहरू</div>
          </a>
          <a href="${escapeHtml(SCHOOL.website)}" target="_blank" rel="noopener" class="card card-interactive">
            <div style="font-weight:800;color:var(--navy-700);font-size:0.9rem;">आधिकारिक वेबसाइट ↗</div>
            <div class="subtle-text" style="margin-top:3px;">gaunlemedia.github.io/shishusudharmavi</div>
          </a>
        </div>
      </section>

      <section class="section">
        <div class="card">
          <h3 style="margin:0 0 10px;font-size:0.92rem;font-weight:800;">सुझाव तथा गुनासो पठाउनुहोस्</h3>
          <form id="feedback-form" class="form-grid">
            <input name="name" required type="text" class="field" placeholder="तपाईंको नाम" />
            <textarea name="message" required class="field" placeholder="तपाईंको सल्लाह वा प्रश्न लेख्नुहोस्..."></textarea>
            <button type="submit" class="btn btn-primary btn-block">सन्देश पठाउनुहोस्</button>
          </form>
        </div>
      </section>

      <section class="section mobile-only">
        <button type="button" class="btn btn-outline btn-block" data-action="open-data-tools">⚙️ डेटा ब्याकअप / रिसेट</button>
      </section>
    `;
  }

  function renderMain() {
    const el = document.getElementById('main-content');
    if (!el) return;
    let html = '';
    if (state.tab === 'home') html = renderHome();
    else if (state.tab === 'notices') html = renderNotices();
    else if (state.tab === 'academics') html = renderAcademics();
    else if (state.tab === 'school') html = renderSchool();
    else html = renderContact();
    el.innerHTML = `<div class="view-enter">${html}</div>`;
  }

  // Modals
  function openNoticeModal(id) {
    const n = state.notices.find((x) => x.id === id);
    if (!n) return;
    openModal(`
      <div class="modal-head">
        <span class="tag ${tagClass(n.cat)}">${escapeHtml(n.cat)} • ${escapeHtml(n.date)}</span>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      <h2 style="margin:0 0 10px;font-size:1.08rem;font-weight:800;line-height:1.35;">${escapeHtml(n.title)}</h2>
      <p class="muted-text" style="font-size:0.86rem;line-height:1.68;white-space:pre-line;margin:0 0 14px;">${escapeHtml(n.body)}</p>
      <div class="card" style="background:var(--surface-subtle);padding:11px 13px;font-size:0.78rem;margin-bottom:14px;">
        स्रोत: <strong>${escapeHtml(n.source)}</strong> • ${escapeHtml(SCHOOL.nameNp)}
      </div>
      <div class="form-row-2">
        <button type="button" class="btn btn-outline" data-share-notice="${n.id}">सेयर / कपी</button>
        <button type="button" class="btn btn-primary" data-close-modal>बन्द गर्नुहोस्</button>
      </div>
    `);
  }

  function openNotificationsModal() {
    state.notifUnread = 0;
    persistState();
    updateNotifBadge();
    openModal(`
      <div class="modal-head">
        <h2 style="margin:0;font-size:1rem;font-weight:800;">नोटिफिकेसनहरू</h2>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      <div class="stack">
        <div class="card" style="background:var(--navy-50);">
          <div style="font-size:0.84rem;font-weight:800;">कक्षा १२ परीक्षा आवेदन फाराम</div>
          <div class="muted-text" style="margin-top:3px;">नियमित तथा आंशिक परीक्षार्थीहरूको लागि सूचना प्रकाशित भएको छ।</div>
        </div>
        <div class="card" style="background:var(--gold-50);">
          <div style="font-size:0.84rem;font-weight:800;">गृहकार्य स्मरण (नमुना)</div>
          <div class="muted-text" style="margin-top:3px;">गणित विषयको अभ्यास ५.२ भोलि बुझाउनुपर्नेछ।</div>
        </div>
      </div>
    `);
  }

  function openFeeModal() {
    openModal(`
      <div class="modal-head">
        <div style="display:flex;align-items:center;gap:8px;">
          <h2 style="margin:0;font-size:1rem;font-weight:800;">शुल्क विवरण</h2>
          <span class="tag tag-demo">नमुना डेटा</span>
        </div>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      <div class="card" style="background:var(--green-50);margin-bottom:12px;">
        <div style="font-weight:800;color:var(--green-700);font-size:0.88rem;">अवस्था: सबै शुल्क चुक्ता छ ✅</div>
        <div class="muted-text">बाँकी रकम: रु. ०</div>
      </div>
      <div class="list-card" style="margin-bottom:12px;">
        ${DEFAULT_DATA.fees.map((f) => `
          <div class="list-row">
            <span style="font-size:0.84rem;">${escapeHtml(f.label)}</span>
            <span class="tag tag-real">${escapeHtml(f.status)}</span>
          </div>
        `).join('')}
      </div>
      <p class="subtle-text" style="margin:0;">भविष्यमा अनलाइन भुक्तानी (eSewa / Khalti) र डिजिटल रसिद जोड्न सकिनेछ।</p>
    `);
  }

  function openHomeworkModal() {
    openModal(`
      <div class="modal-head">
        <h2 style="margin:0;font-size:1rem;font-weight:800;">नयाँ गृहकार्य थप्नुहोस्</h2>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      <form id="add-hw-form" class="form-grid">
        <div class="form-row-2">
          <select name="cls" class="field">
            <option>कक्षा १०</option><option>कक्षा ९</option><option>कक्षा ८</option><option>कक्षा ११–१२</option>
          </select>
          <input name="subject" required type="text" class="field" placeholder="विषय (जस्तै: नेपाली)" />
        </div>
        <input name="title" required type="text" class="field" placeholder="गृहकार्यको विवरण लेख्नुहोस्..." />
        <input name="due" required type="text" class="field" value="भोलि" placeholder="बुझाउने म्याद" />
        <button type="submit" class="btn btn-primary btn-block">प्रकाशित गर्नुहोस्</button>
      </form>
    `);
  }

  function openAddNoticeModal() {
    openModal(`
      <div class="modal-head">
        <h2 style="margin:0;font-size:1rem;font-weight:800;">नयाँ सूचना प्रकाशित गर्नुहोस्</h2>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      <form id="add-notice-form" class="form-grid">
        <select name="cat" class="field">
          <option>सामान्य</option><option>परीक्षा</option><option>शुभकामना</option>
        </select>
        <input name="title" required type="text" class="field" placeholder="सूचनाको शीर्षक" />
        <textarea name="body" required class="field" placeholder="सूचनाको पूरा विवरण..."></textarea>
        <button type="submit" class="btn btn-primary btn-block">सूचना राख्नुहोस्</button>
      </form>
    `);
  }

  function openAdmissionsModal() {
    openModal(`
      <div class="modal-head">
        <h2 style="margin:0;font-size:1rem;font-weight:800;">प्राप्त भर्ना आवेदनहरू (${state.admissions.length})</h2>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      ${state.admissions.length ? `
        <div class="stack">
          ${state.admissions.map((a) => `
            <div class="card">
              <div style="font-weight:800;font-size:0.88rem;">${escapeHtml(a.studentName)}</div>
              <div class="muted-text">${escapeHtml(a.grade)} • फोन: ${escapeHtml(a.phone)}</div>
              ${a.address ? `<div class="subtle-text">${escapeHtml(a.address)}</div>` : ''}
            </div>
          `).join('')}
        </div>` : '<div class="empty-state">अहिलेसम्म कुनै भर्ना आवेदन छैन।</div>'}
    `);
  }

  function openDataToolsModal() {
    openModal(`
      <div class="modal-head">
        <h2 style="margin:0;font-size:1rem;font-weight:800;">डेटा व्यवस्थापन (Backup / Reset)</h2>
        <button type="button" class="modal-close" data-close-modal aria-label="बन्द">✕</button>
      </div>
      <p class="muted-text" style="margin:0 0 12px;">तपाईंले थप्नुभएको सूचना, गृहकार्य, हाजिरी र भर्ना आवेदन यही ब्राउजरमा सुरक्षित हुन्छन्।</p>
      <div class="stack">
        <button type="button" class="btn btn-primary btn-block" data-action="export-data">⬇️ JSON ब्याकअप डाउनलोड गर्नुहोस्</button>
        <label class="btn btn-outline btn-block" style="cursor:pointer;">
          ⬆️ JSON ब्याकअप लोड गर्नुहोस्
          <input type="file" accept="application/json" id="import-json-input" hidden />
        </label>
        <button type="button" class="btn btn-outline btn-block" style="color:var(--maroon-700);" data-action="reset-data">↺ सुरुको डिफल्ट डेटामा फर्काउनुहोस्</button>
      </div>
    `);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({
      notices: state.notices,
      homeworks: state.homeworks,
      students: state.students,
      admissions: state.admissions,
      feedbacks: state.feedbacks,
      savedNotices: state.savedNotices,
    }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shishu-sudhar-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('ब्याकअप फाइल डाउनलोड भयो');
  }

  async function triggerInstall() {
    if (!state.deferredInstallPrompt) {
      showToast('iPhone मा Share → Add to Home Screen गर्नुहोस्');
      return;
    }
    state.deferredInstallPrompt.prompt();
    const { outcome } = await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    updateInstallButtons();
    if (outcome === 'accepted') showToast('एप इन्स्टल भयो! 🎉');
    renderMain();
  }

  function updateInstallButtons() {
    const show = Boolean(state.deferredInstallPrompt);
    const dBtn = document.getElementById('desktop-install-btn');
    const mBtn = document.getElementById('mobile-install-btn');
    if (dBtn) dBtn.classList.toggle('hidden', !show);
    if (mBtn) mBtn.hidden = !show;
  }

  function updateConnectivity() {
    const online = navigator.onLine;
    const banner = document.getElementById('offline-banner');
    const pill = document.getElementById('connection-status-desktop');
    if (banner) banner.classList.toggle('hidden', online);
    if (pill) {
      pill.innerHTML = online
        ? '<span class="dot dot-online"></span><span>अनलाइन • अफलाइन तयार</span>'
        : '<span class="dot dot-offline"></span><span>अफलाइन मोड सक्रिय</span>';
    }
  }

  // Global Event Delegation
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) return navigate(navBtn.dataset.nav);

    const roleBtn = e.target.closest('[data-role]');
    if (roleBtn) return setRole(roleBtn.dataset.role);

    const acadBtn = e.target.closest('[data-academic]');
    if (acadBtn) return navigate('academics', acadBtn.dataset.academic);

    const openNotice = e.target.closest('[data-open-notice]');
    if (openNotice) return openNoticeModal(Number(openNotice.dataset.openNotice));

    const saveNotice = e.target.closest('[data-save-notice]');
    if (saveNotice) {
      const id = Number(saveNotice.dataset.saveNotice);
      if (state.savedNotices.includes(id)) {
        state.savedNotices = state.savedNotices.filter((x) => x !== id);
        showToast('सेभबाट हटाइयो');
      } else {
        state.savedNotices.push(id);
        showToast('सूचना सेभ गरियो');
      }
      persistState();
      return renderMain();
    }

    const catBtn = e.target.closest('[data-notice-cat]');
    if (catBtn) {
      state.noticeFilter = catBtn.dataset.noticeCat;
      return renderMain();
    }

    const hwBtn = e.target.closest('[data-toggle-hw]');
    if (hwBtn) {
      const id = Number(hwBtn.dataset.toggleHw);
      const item = state.homeworks.find((x) => x.id === id);
      if (item) {
        item.done = !item.done;
        persistState();
        showToast(item.done ? 'गृहकार्य पूरा चिन्ह लगाइयो' : 'गृहकार्य बाँकीमा सारियो');
        renderMain();
      }
      return;
    }

    const routineBtn = e.target.closest('[data-routine-class]');
    if (routineBtn) {
      state.selectedClass = routineBtn.dataset.routineClass;
      return renderMain();
    }

    const attBtn = e.target.closest('[data-att-student]');
    if (attBtn) {
      const id = Number(attBtn.dataset.attStudent);
      const student = state.students.find((x) => x.id === id);
      if (student) {
        student.status = attBtn.dataset.attStatus;
        renderMain();
      }
      return;
    }

    const symBtn = e.target.closest('[data-sample-symbol]');
    if (symBtn) {
      state.resultQuery = symBtn.dataset.sampleSymbol;
      return renderMain();
    }

    const shareBtn = e.target.closest('[data-share-notice]');
    if (shareBtn) {
      const n = state.notices.find((x) => x.id === Number(shareBtn.dataset.shareNotice));
      if (!n) return;
      const text = `${n.title}\n\n${n.body}\n— ${SCHOOL.nameNp}`;
      if (navigator.share) {
        navigator.share({ title: n.title, text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => showToast('सूचना कपी भयो!')).catch(() => {});
      } else {
        showToast('कपी गर्न सकिएन');
      }
      return;
    }

    if (e.target.closest('[data-close-modal]') || e.target.id === 'modal-backdrop') {
      return closeModal();
    }

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const act = actionEl.dataset.action;
      if (act === 'open-fees') return openFeeModal();
      if (act === 'open-hw-modal') return openHomeworkModal();
      if (act === 'open-notice-modal') return openAddNoticeModal();
      if (act === 'open-admissions') return openAdmissionsModal();
      if (act === 'open-data-tools') return openDataToolsModal();
      if (act === 'save-attendance') {
        persistState();
        return showToast('आजको हाजिरी सुरक्षित गरियो!');
      }
      if (act === 'reset-admission-form') {
        state.admissionSubmitted = false;
        return renderMain();
      }
      if (act === 'trigger-install') return triggerInstall();
      if (act === 'export-data') return exportData();
      if (act === 'reset-data') {
        localStorage.removeItem(STORAGE_KEY);
        state = createInitialState();
        applyTheme();
        renderRoles();
        renderNavigation();
        updateNotifBadge();
        updateTopbarSubtitle();
        closeModal();
        renderMain();
        return showToast('डेटा डिफल्ट अवस्थामा फर्कियो');
      }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'notice-search') {
      state.noticeSearch = e.target.value;
      const grid = document.getElementById('notice-list-grid');
      if (grid) grid.innerHTML = buildNoticeListHtml();
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'import-json-input') {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (Array.isArray(parsed.notices)) state.notices = parsed.notices;
          if (Array.isArray(parsed.homeworks)) state.homeworks = parsed.homeworks;
          if (Array.isArray(parsed.students)) state.students = parsed.students;
          if (Array.isArray(parsed.admissions)) state.admissions = parsed.admissions;
          if (Array.isArray(parsed.savedNotices)) state.savedNotices = parsed.savedNotices;
          persistState();
          closeModal();
          renderMain();
          showToast('ब्याकअप सफलतापूर्वक लोड भयो!');
        } catch {
          showToast('अमान्य JSON फाइल');
        }
      };
      reader.readAsText(file);
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (form.id === 'result-form') {
      e.preventDefault();
      state.resultQuery = document.getElementById('result-input')?.value || '';
      return renderMain();
    }
    if (form.id === 'add-hw-form') {
      e.preventDefault();
      const fd = new FormData(form);
      state.homeworks.unshift({
        id: Date.now(),
        cls: String(fd.get('cls') || 'कक्षा १०'),
        subject: String(fd.get('subject') || ''),
        title: String(fd.get('title') || ''),
        due: String(fd.get('due') || 'भोलि'),
        teacher: 'शिक्षक प्यानल',
        done: false,
      });
      persistState();
      closeModal();
      navigate('academics', 'homework');
      return showToast('नयाँ गृहकार्य प्रकाशित भयो!');
    }
    if (form.id === 'add-notice-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const body = String(fd.get('body') || '');
      state.notices.unshift({
        id: Date.now(),
        cat: String(fd.get('cat') || 'सामान्य'),
        date: 'आज',
        title: String(fd.get('title') || ''),
        summary: body.slice(0, 110),
        body,
        source: 'शिक्षक प्यानल',
        pinned: true,
      });
      state.notifUnread += 1;
      persistState();
      updateNotifBadge();
      closeModal();
      navigate('notices');
      return showToast('नयाँ सूचना बोर्डमा थपियो!');
    }
    if (form.id === 'admission-form') {
      e.preventDefault();
      const fd = new FormData(form);
      state.admissions.unshift({
        id: Date.now(),
        studentName: String(fd.get('studentName') || ''),
        grade: String(fd.get('grade') || ''),
        phone: String(fd.get('phone') || ''),
        address: String(fd.get('address') || ''),
      });
      state.admissionSubmitted = true;
      persistState();
      renderMain();
      return showToast('भर्ना आवेदन सुरक्षित भयो!');
    }
    if (form.id === 'feedback-form') {
      e.preventDefault();
      const fd = new FormData(form);
      state.feedbacks.unshift({
        id: Date.now(),
        name: String(fd.get('name') || ''),
        message: String(fd.get('message') || ''),
      });
      persistState();
      form.reset();
      return showToast('तपाईंको सन्देश सुरक्षित भयो!');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Static button bindings
  document.getElementById('notif-btn')?.addEventListener('click', openNotificationsModal);
  document.getElementById('theme-toggle-desktop')?.addEventListener('click', toggleTheme);
  document.getElementById('theme-toggle-mobile')?.addEventListener('click', toggleTheme);
  document.getElementById('data-tools-btn')?.addEventListener('click', openDataToolsModal);
  document.getElementById('desktop-install-btn')?.addEventListener('click', triggerInstall);
  document.getElementById('mobile-install-btn')?.addEventListener('click', triggerInstall);

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    updateInstallButtons();
    if (state.tab === 'home') renderMain();
  });

  window.addEventListener('online', updateConnectivity);
  window.addEventListener('offline', updateConnectivity);
  window.addEventListener('hashchange', () => {
    parseHash();
    renderNavigation();
    renderMain();
  });

  // Register Service Worker for offline PWA support
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Boot
  parseHash();
  applyTheme();
  renderRoles();
  renderNavigation();
  updateTopbarSubtitle();
  updateNotifBadge();
  updateConnectivity();
  renderMain();
})();

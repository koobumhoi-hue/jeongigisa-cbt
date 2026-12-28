// 전기기사 필기 7개년(2,300문항) 문답·X표 소거 + 필수 빈출 계산 변형 + 애플펜슬 연습장 컨트롤러
(function () {
  const STORAGE_KEY = 'jeongigisa_7year_ipad_v2';

  // 전기갤 공지글(400716) 추천 공부 순서 & 목표 점수 기준
  const SUBJ_META = {
    circuit: { label: '회로·제어', full: '4과목 · 회로이론 및 제어공학', target: 70, order: 1, tip: '제어공학(루스·블록선도·라플라스)에서 확실히 점수 확보' },
    power:   { label: '전력공학',  full: '2과목 · 전력공학',             target: 80, order: 2, tip: '실기 연계율 1위 효자 과목 — 80점 이상 목표' },
    machine: { label: '전기기기',  full: '3과목 · 전기기기',             target: 60, order: 3, tip: '빈출 계산(유도기·변압기·직류기) + 문답으로 60점+' },
    em:      { label: '전자기학',  full: '1과목 · 전기자기학',           target: 45, order: 4, tip: '실기 미연계! 복잡한 유도 문제는 문답으로 빠르게 면과락' },
    kec:     { label: 'KEC 규정', full: '5과목 · 전기설비기술기준(KEC)', target: 85, order: 5, tip: '비전공자 주력 점수밭 (2021년 이후 최신 KEC만 집중!)' }
  };

  const SCHEDULE_STEPS = [
    { id: 'r1_ck', label: '[1순환 · 3일] ① 회로·제어 1회독 문답' },
    { id: 'r1_pw', label: '[1순환 · 3일] ② 전력공학 1회독 문답' },
    { id: 'r1_mc', label: '[1순환 · 3일] ③ 전기기기 1회독 문답' },
    { id: 'r1_em', label: '[1순환 · 3일] ④ 전자기학 1회독 문답' },
    { id: 'r1_kc', label: '[1순환 · 3일] ⑤ KEC 규정 1회독 문답' },
    { id: 'r2_ck', label: '[2순환 · 2일] ① 회로·제어 실전+소거' },
    { id: 'r2_pw', label: '[2순환 · 2일] ② 전력공학 실전+소거' },
    { id: 'r2_mc', label: '[2순환 · 2일] ③ 전기기기 실전+소거' },
    { id: 'r2_em', label: '[2순환 · 2일] ④ 전자기학 실전+소거' },
    { id: 'r2_kc', label: '[2순환 · 2일] ⑤ KEC 규정 실전+소거' },
    { id: 'r3_ck', label: '[3순환 · 1일] ① 회로·제어 남은문항 소거' },
    { id: 'r3_pw', label: '[3순환 · 1일] ② 전력공학 남은문항 소거' },
    { id: 'r3_mc', label: '[3순환 · 1일] ③ 전기기기 남은문항 소거' },
    { id: 'r3_em', label: '[3순환 · 1일] ④ 전자기학 남은문항 소거' },
    { id: 'r3_kc', label: '[3순환 · 1일] ⑤ KEC 규정 남은문항 소거' },
    { id: 'fin_5d', label: '[파이널 · 5일] 전 과목 오답 + 최신 CBT 복원 총정리' }
  ];

  const DB = window.PAST_EXAMS_DB || { exams: [], questions: [], topics: [] };
  const QUESTION_MAP = new Map();
  DB.questions.forEach((q) => QUESTION_MAP.set(q.id, q));
  const TOPIC_MAP = new Map();
  (DB.topics || []).forEach((t) => TOPIC_MAP.set(t.id, t));

  function starsStr(n) {
    const s = Math.max(1, Math.min(5, Number(n) || 3));
    return '★'.repeat(s) + '☆'.repeat(5 - s);
  }

  function defaultState() {
    return {
      theme: 'light',
      padLayout: 'right',
      palmLockAll: false, // true면 버튼 클릭도 애플펜슬로만 가능(손바닥 오터치 100% 차단)
      pastSubmode: 'solve', // 'solve' | 'mundap'
      examScope: '7y',
      freqFilter: 'all', // 'all' | 'rep2' | 'rep3' | 'star5'
      orderMode: 'random', // 'random' | 'freq' | 'seq'
      randomOrder: true,
      shuffleChoices: true,
      hidePreKec: true,
      eliminatedIds: {},   // { [qid]: true } — X표 영구 소거
      wrongPastIds: {},    // { [qid]: 'wrong' | 'bookmark' }
      subjStats: {
        circuit: { solved: 0, correct: 0 },
        power:   { solved: 0, correct: 0 },
        machine: { solved: 0, correct: 0 },
        em:      { solved: 0, correct: 0 },
        kec:     { solved: 0, correct: 0 }
      },
      savedDynamic: [],
      scheduleDone: {}
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const p = JSON.parse(raw);
      const d = defaultState();
      return {
        ...d,
        ...p,
        eliminatedIds: p.eliminatedIds || {},
        wrongPastIds: p.wrongPastIds || {},
        subjStats: { ...d.subjStats, ...(p.subjStats || {}) },
        savedDynamic: Array.isArray(p.savedDynamic) ? p.savedDynamic : [],
        scheduleDone: p.scheduleDone || {}
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    });
  }

  const pad = new Scratchpad('scratch-canvas', 'canvas-wrap');

  // 텍스트 내 언더바(V_ab, R_th, a_z, ω_ns 등)를 실제 교과서 아래첨자(<sub>)로 변환
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const MULTI_SUB_RE = /_(loss|side|peak|mech|target|test|max|rms|out|int|abs|old|new|cu2|cu1|dc|DC|LL|th|ab|bc|ca|aN|bN|cN|An|Bn|AA|AB|BA|dB|e1|e2)/g;
  const PAREN_SUB_RE = /_\(([^()]{1,12})\)/g;
  const SINGLE_SUB_RE = /_([A-Za-z0-9α-ωΑ-ΩφΣ])/g;
  const SIMPLE_SUP_RE = /\^([A-Za-z0-9α-ωΑ-Ω+\-]{1,3})/g;

  function formatMathHTML(str) {
    return escapeHtml(str)
      .replace(PAREN_SUB_RE, '<sub>($1)</sub>')
      .replace(MULTI_SUB_RE, '<sub>$1</sub>')
      .replace(SINGLE_SUB_RE, '<sub>$1</sub>')
      .replace(SIMPLE_SUP_RE, '<sup>$1</sup>');
  }

  // =========================================================================
  // iPadOS Safari 확대(핀치 줌·더블탭 줌) 완전 차단 & 손바닥 오터치 방지 가드
  // =========================================================================
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) {
      e.preventDefault();
    }
  }, { passive: false });

  let lastTouchEndTime = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEndTime <= 300) {
      if (!e.target.closest('button, select, input, label')) {
        e.preventDefault();
      }
    }
    lastTouchEndTime = now;
  }, { passive: false });

  // 최근 입력 포인터 종류 추적 ('pen' | 'touch' | 'mouse')
  let lastPointerType = 'mouse';
  document.addEventListener('pointerdown', (e) => {
    lastPointerType = e.pointerType || 'mouse';
  }, true);
  document.addEventListener('touchstart', (e) => {
    if (e.changedTouches && e.changedTouches[0]) {
      if (e.changedTouches[0].touchType === 'stylus') {
        lastPointerType = 'pen';
      } else if (e.changedTouches[0].touchType === 'direct') {
        lastPointerType = 'touch';
      }
    }
  }, { capture: true, passive: true });

  // 1) 펜슬로 필기하는 도중 손바닥이 옆 버튼을 누르는 오작동 차단
  // 2) '🔒 전체 펜슬만' 잠금 시 손가락/손바닥 버튼 클릭을 무시(#palm-lock-btn 제외)
  document.addEventListener('click', (e) => {
    if (e.target.closest('#palm-lock-btn')) return;
    if (lastPointerType === 'touch') {
      if (state.palmLockAll || pad.isPenActiveRecently()) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
  }, true);

  let currentView = 'past'; // 'past' | 'freq' | 'cbt' | 'ox' | 'theory' | 'wrong' | 'stats'
  let currentSubj = 'all';
  let searchQuery = '';
  let activeTopicId = null; // 특정 빈출 유형 몰아풀기 필터

  // Past Exam Deck State
  let filteredDeck = [];
  let deckIndex = 0;
  let pastHistory = [];
  let currentPastQ = null;
  let pastAnswered = false;

  // Dynamic Calc State
  let currentGen = null;
  let currentDynQ = null;
  let dynAnswered = false;

  // Populate individual exam options in select dropdown (newest first!)
  const examOptGroup = document.getElementById('exam-optgroup');
  [...DB.exams].reverse().forEach((ex) => {
    const opt = document.createElement('option');
    opt.value = `exam:${ex.examId}`;
    opt.textContent = `${ex.title} (${ex.count}문항)`;
    examOptGroup.appendChild(opt);
  });

  // Theme & Scratchpad Layout
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.getElementById('theme-btn').textContent = state.theme === 'dark' ? '☀️' : '🌙';
    const inkDot = document.querySelector('.color-dot[data-color="ink"]');
    if (inkDot) inkDot.style.background = state.theme === 'dark' ? '#f1f5f9' : '#1e293b';
    pad.redraw();
  }

  function applyPalmLockUI() {
    const btn = document.getElementById('palm-lock-btn');
    if (!btn) return;
    if (state.palmLockAll) {
      btn.textContent = '🔒 전체: 펜슬만 클릭';
      btn.classList.add('locked');
    } else {
      btn.textContent = '🖐️ 버튼: 손+펜슬';
      btn.classList.remove('locked');
    }
  }

  function syncShellLock() {
    const shell = document.querySelector('.app-shell');
    const inSplitWorkspace = (currentView === 'past' || currentView === 'cbt' || currentView === 'ox') && state.padLayout === 'right';
    shell.classList.toggle('lock-split', inSplitWorkspace);
  }

  function applyPadLayout() {
    const ws = document.getElementById('view-workspace');
    ws.classList.remove('pad-bottom', 'pad-hidden');
    const btn = document.getElementById('layout-btn');
    if (state.padLayout === 'right') {
      btn.textContent = '🖊️ 연습장: 우측';
    } else if (state.padLayout === 'bottom') {
      ws.classList.add('pad-bottom');
      btn.textContent = '🖊️ 연습장: 하단';
    } else {
      ws.classList.add('pad-hidden');
      btn.textContent = '🖊️ 연습장: 숨김';
    }
    syncShellLock();
    requestAnimationFrame(() => pad.redraw());
  }

  // =========================================================================
  // 7-Year Past Exam Filtering & Deck Management
  // =========================================================================
  function matchesScope(q) {
    const sc = state.examScope;
    if (sc === '7y') return q.year >= 2020;
    if (sc === 'cbt_recent') return q.year >= 2025;
    if (sc === 'cbt_all') return q.sourceType === 'cbt_restore';
    if (sc === '8y') return q.year >= 2019;
    if (sc.startsWith('exam:')) return q.examId === sc.slice(5);
    return true;
  }

  function rebuildPastDeck(preserveCurrentId = null) {
    const kw = searchQuery.trim().toLowerCase();
    // Migrate legacy randomOrder boolean to 3-way orderMode
    if (!state.orderMode) {
      state.orderMode = state.randomOrder ? 'random' : 'seq';
    }

    const baseMatches = DB.questions.filter((q) => {
      if (!matchesScope(q)) return false;
      if (currentSubj !== 'all' && q.subj !== currentSubj) return false;
      if (state.hidePreKec && q.preKec && !state.examScope.startsWith('exam:')) return false;
      if (activeTopicId && q.topicId !== activeTopicId) return false;
      if (state.freqFilter === 'rep2' && (q.repeatCount || 1) < 2) return false;
      if (state.freqFilter === 'rep3' && (q.repeatCount || 1) < 3) return false;
      if (state.freqFilter === 'star5') {
        const tm = TOPIC_MAP.get(q.topicId);
        if (!tm || tm.stars < 5) return false;
      }
      if (kw) {
        const hay = (q.text + ' ' + q.choices.join(' ') + ' ' + q.exp).toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const activePool = baseMatches.filter((q) => !state.eliminatedIds[q.id]);

    if (state.orderMode === 'random') {
      filteredDeck = shuffle(activePool);
    } else if (state.orderMode === 'freq') {
      // 가장 많이 반복 출제된 문제부터 순서대로 정렬!
      filteredDeck = [...activePool].sort((a, b) => {
        const ra = a.repeatCount || 1;
        const rb = b.repeatCount || 1;
        if (rb !== ra) return rb - ra;
        const ta = TOPIC_MAP.get(a.topicId)?.count7y || 0;
        const tb = TOPIC_MAP.get(b.topicId)?.count7y || 0;
        if (tb !== ta) return tb - ta;
        return b.year - a.year;
      });
    } else {
      filteredDeck = [...activePool].sort((a, b) => {
        if (a.year !== b.year) return b.year - a.year;
        if (a.examId !== b.examId) return b.examId.localeCompare(a.examId);
        return a.qnum - b.qnum;
      });
    }

    // Active topic filter banner
    const topicBanner = document.getElementById('active-topic-banner');
    if (activeTopicId && TOPIC_MAP.get(activeTopicId)) {
      const tm = TOPIC_MAP.get(activeTopicId);
      document.getElementById('active-topic-text').textContent =
        `🔥 선택된 빈출 유형: [${starsStr(tm.stars)}] ${tm.title} (남은 ${activePool.length} / ${baseMatches.length}문항)`;
      topicBanner.classList.remove('hidden');
    } else {
      topicBanner.classList.add('hidden');
    }

    if (preserveCurrentId) {
      const idx = filteredDeck.findIndex((q) => q.id === preserveCurrentId);
      deckIndex = idx >= 0 ? idx : 0;
    } else {
      deckIndex = 0;
    }

    const elimCount = baseMatches.length - activePool.length;
    document.getElementById('pool-counter').textContent =
      `남은 기출 ${activePool.length.toLocaleString()} / ${baseMatches.length.toLocaleString()} (소거 ${elimCount.toLocaleString()})`;
    document.getElementById('stats-chip').textContent =
      `남은 기출: ${activePool.length.toLocaleString()}문항 · 소거: ${Object.keys(state.eliminatedIds).length.toLocaleString()}문항`;
    updateWrongBadge();
  }

  function updateWrongBadge() {
    const count = Object.keys(state.wrongPastIds).length + state.savedDynamic.length;
    const badge = document.getElementById('wrong-badge');
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count === 0);
  }

  function renderImageList(container, urls) {
    container.innerHTML = '';
    if (!urls || urls.length === 0) {
      container.classList.add('hidden');
      return;
    }
    urls.forEach((u) => {
      const box = document.createElement('div');
      box.className = 'q-img-box';
      const img = document.createElement('img');
      img.src = u;
      img.alt = '기출 도식/수식';
      img.loading = 'lazy';
      box.appendChild(img);
      container.appendChild(box);
    });
    container.classList.remove('hidden');
  }

  function showPastQuestion(specificQuestion = null) {
    const emptyEl = document.getElementById('past-empty-msg');
    const qContainer = document.getElementById('past-q-container');

    if (specificQuestion) {
      currentPastQ = specificQuestion;
    } else {
      if (filteredDeck.length === 0) {
        currentPastQ = null;
        qContainer.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        emptyEl.innerHTML = `
          <strong>현재 조건에 남은 기출문제가 없습니다! 🎉</strong><br/>
          모두 <strong>❌ 완벽암기 소거</strong>했거나 검색어에 맞는 문항이 없습니다.<br/>
          다른 과목/연도를 선택하거나 <strong>📊 진도·소거</strong> 탭에서 소거 목록을 관리할 수 있습니다.`;
        return;
      }
      if (deckIndex >= filteredDeck.length) deckIndex = 0;
      if (deckIndex < 0) deckIndex = filteredDeck.length - 1;
      currentPastQ = filteredDeck[deckIndex];
    }

    emptyEl.classList.add('hidden');
    qContainer.classList.remove('hidden');
    pastAnswered = false;
    pad.onNewQuestion();

    const q = currentPastQ;
    document.getElementById('past-exam-tag').textContent = q.examTitle;
    document.getElementById('past-subj-tag').textContent = SUBJ_META[q.subj]?.label || q.subj;
    document.getElementById('past-qnum-tag').textContent = `${q.qnum}번`;
    document.getElementById('past-prekec-warn').classList.toggle('hidden', !q.preKec);
    document.getElementById('past-q-text').innerHTML = formatMathHTML(q.text);

    // 빈출 횟수 배지 & 세부 유형 배지 표시 (전기기사닷컴 스타일!)
    const rep = q.repeatCount || 1;
    const freqBadge = document.getElementById('past-freq-badge');
    if (rep >= 3) {
      freqBadge.textContent = `🔥🔥 10년간 ${rep}회 반복출제`;
      freqBadge.className = 'freq-badge';
    } else if (rep === 2) {
      freqBadge.textContent = `🔥 10년간 2회 출제`;
      freqBadge.className = 'freq-badge';
    } else {
      freqBadge.textContent = `단독 기출(1회)`;
      freqBadge.className = 'freq-badge low';
    }

    const tm = TOPIC_MAP.get(q.topicId);
    const topicChip = document.getElementById('past-topic-chip');
    if (tm) {
      topicChip.textContent = `${'★'.repeat(tm.stars)} ${tm.title.split('·')[0].trim()}`;
      topicChip.classList.remove('hidden');
      topicChip.onclick = () => {
        if (activeTopicId === tm.id) {
          activeTopicId = null;
        } else {
          activeTopicId = tm.id;
        }
        rebuildPastDeck(q.id);
      };
    } else {
      topicChip.classList.add('hidden');
    }

    renderImageList(document.getElementById('past-q-images'), q.qImages);

    const isElim = Boolean(state.eliminatedIds[q.id]);
    const elimBtn = document.getElementById('past-elim-btn');
    elimBtn.textContent = isElim ? '↩ 소거 해제' : '❌ 완벽암기 소거';
    elimBtn.classList.toggle('eliminated', isElim);

    const savedState = state.wrongPastIds[q.id];
    document.getElementById('past-bookmark-btn').textContent =
      savedState ? '★ 저장됨' : '☆ 오답노트';

    // Build 4 choice objects preserving (origIdx, text, cImages, isCorrect)
    let choiceObjs = [0, 1, 2, 3].map((origIdx) => ({
      origIdx,
      text: q.choices[origIdx] || '',
      imgs: (q.cImages && q.cImages[origIdx]) ? q.cImages[origIdx] : [],
      isCorrect: q.answers.includes(origIdx)
    }));

    if (state.shuffleChoices && !state.examScope.startsWith('exam:')) {
      choiceObjs = shuffle(choiceObjs);
    }

    const grid = document.getElementById('past-choices-grid');
    const hasLong = choiceObjs.some((c) => c.text.length > 22);
    grid.classList.toggle('long-choices', hasLong);
    grid.innerHTML = '';

    const isMundap = state.pastSubmode === 'mundap';
    const circles = ['①', '②', '③', '④'];

    choiceObjs.forEach((cObj, dispIdx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.dataset.correct = cObj.isCorrect ? '1' : '0';

      const numSpan = document.createElement('span');
      numSpan.textContent = circles[dispIdx];
      btn.appendChild(numSpan);

      if (cObj.text) {
        const txtSpan = document.createElement('span');
        txtSpan.innerHTML = formatMathHTML(cObj.text);
        btn.appendChild(txtSpan);
      }

      if (cObj.imgs && cObj.imgs.length > 0) {
        cObj.imgs.forEach((imgUrl) => {
          const pill = document.createElement('span');
          pill.className = 'choice-img-pill';
          const im = document.createElement('img');
          im.src = imgUrl;
          im.alt = '수식 보기';
          pill.appendChild(im);
          btn.appendChild(pill);
        });
      }

      if (isMundap) {
        // 전기갤 공지글 4-2절 문답 모드: 정답 선지만 형광펜 강조, 오답 선지는 흐리게!
        if (cObj.isCorrect) {
          btn.classList.add('mundap-answer');
        } else {
          btn.classList.add('mundap-dim');
        }
        btn.addEventListener('click', () => {
          document.getElementById('past-solution-box').classList.toggle('hidden');
        });
      } else {
        btn.addEventListener('click', () => handlePastChoiceClick(dispIdx, choiceObjs));
      }

      grid.appendChild(btn);
    });

    const mundapBar = document.getElementById('mundap-bar');
    const solBox = document.getElementById('past-solution-box');
    const solExp = document.getElementById('past-solution-exp');
    const solStatus = document.getElementById('past-solution-status');

    const topicTipEl = document.getElementById('past-topic-tip');
    if (tm) {
      const repInfo = (q.repeatExams && q.repeatExams.length > 1)
        ? `\n📅 유사 문제 출제 회차: ${q.repeatExams.join(', ')}회`
        : '';
      topicTipEl.textContent = `📌 [${tm.title} · 7개년 ${tm.count7y}문항 출제]\n${tm.tip}${repInfo}`;
      topicTipEl.classList.remove('hidden');
    } else {
      topicTipEl.classList.add('hidden');
    }

    solExp.innerHTML = formatMathHTML(q.exp || '등록된 텍스트 해설이 없습니다.');
    renderImageList(document.getElementById('past-exp-images'), q.expImages);

    // 쌍둥이 유사 기출 바로 비교 버튼들
    const twinsBox = document.getElementById('past-twins-box');
    const twinQs = (q.twins || []).map((tid) => QUESTION_MAP.get(tid)).filter(Boolean);
    if (twinQs.length > 0) {
      twinsBox.innerHTML = `<div class="twins-title">🔁 거의 똑같이 반복 출제된 쌍둥이 기출 (${twinQs.length}건 — 터치해 바로 비교)</div><div class="twins-list"></div>`;
      const tList = twinsBox.querySelector('.twins-list');
      twinQs.forEach((tq) => {
        const b = document.createElement('button');
        b.className = 'twin-pill';
        b.textContent = `${tq.examTitle} ${tq.qnum}번 보기 →`;
        b.addEventListener('click', () => {
          if (currentPastQ) pastHistory.push(currentPastQ.id);
          showPastQuestion(tq);
        });
        tList.appendChild(b);
      });
      twinsBox.classList.remove('hidden');
    } else {
      twinsBox.classList.add('hidden');
    }

    if (isMundap) {
      mundapBar.classList.remove('hidden');
      solStatus.textContent = '🖍️ 문답 모드 해설';
      solStatus.className = 'status-label ok';
      solBox.classList.add('hidden');
    } else {
      mundapBar.classList.add('hidden');
      solBox.classList.add('hidden');
    }
  }

  function handlePastChoiceClick(selectedDispIdx, choiceObjs) {
    if (pastAnswered || !currentPastQ) return;
    pastAnswered = true;

    const q = currentPastQ;
    const picked = choiceObjs[selectedDispIdx];
    const isCorrect = picked.isCorrect;

    if (!state.subjStats[q.subj]) {
      state.subjStats[q.subj] = { solved: 0, correct: 0 };
    }
    state.subjStats[q.subj].solved += 1;
    if (isCorrect) {
      state.subjStats[q.subj].correct += 1;
    } else {
      state.wrongPastIds[q.id] = state.wrongPastIds[q.id] || 'wrong';
    }
    saveState();
    updateWrongBadge();
    document.getElementById('past-bookmark-btn').textContent =
      state.wrongPastIds[q.id] ? '★ 저장됨' : '☆ 오답노트';

    const btns = document.getElementById('past-choices-grid').querySelectorAll('.choice-btn');
    const correctLabels = [];
    const circles = ['①', '②', '③', '④'];

    btns.forEach((btn, idx) => {
      btn.disabled = true;
      if (choiceObjs[idx].isCorrect) {
        btn.classList.add('correct');
        correctLabels.push(circles[idx]);
      } else if (idx === selectedDispIdx && !isCorrect) {
        btn.classList.add('wrong');
      }
    });

    const solStatus = document.getElementById('past-solution-status');
    solStatus.textContent = isCorrect
      ? '정답입니다! 완벽히 외웠다면 [❌ 완벽암기 소거]로 지워보세요.'
      : `오답입니다 (정답: ${correctLabels.join(', ')}) — 오답노트에 자동 저장됨`;
    solStatus.className = 'status-label ' + (isCorrect ? 'ok' : 'no');
    document.getElementById('past-solution-box').classList.remove('hidden');
  }

  function goNextPast() {
    if (currentPastQ) pastHistory.push(currentPastQ.id);
    if (pastHistory.length > 80) pastHistory.shift();
    deckIndex += 1;
    showPastQuestion();
  }

  function goPrevPast() {
    if (pastHistory.length > 0) {
      const prevId = pastHistory.pop();
      const prevQ = QUESTION_MAP.get(prevId);
      if (prevQ) {
        showPastQuestion(prevQ);
        return;
      }
    }
    deckIndex -= 1;
    showPastQuestion();
  }

  function toggleEliminateCurrent(advanceAfter = true) {
    if (!currentPastQ) return;
    const qid = currentPastQ.id;
    if (state.eliminatedIds[qid]) {
      delete state.eliminatedIds[qid];
      saveState();
      rebuildPastDeck(qid);
      showPastQuestion(currentPastQ);
    } else {
      state.eliminatedIds[qid] = true;
      saveState();
      // Remove from active filteredDeck at current spot so deckIndex naturally points to next item!
      const idx = filteredDeck.findIndex((x) => x.id === qid);
      if (idx >= 0) filteredDeck.splice(idx, 1);
      rebuildPastDeck(filteredDeck[idx]?.id || null);
      if (advanceAfter) {
        showPastQuestion();
      }
    }
  }

  // =========================================================================
  // Dynamic Calculation & KEC OX Mode
  // =========================================================================
  function loadDynamicQuestion(specificGen = null) {
    dynAnswered = false;
    document.getElementById('solution-box').classList.add('hidden');
    document.getElementById('hint-drawer').classList.add('hidden');
    pad.onNewQuestion();

    if (currentView === 'ox') {
      currentGen = null;
      currentDynQ = generateKecOx();
      document.getElementById('q-subj-tag').textContent = SUBJ_META.kec.label;
      document.getElementById('q-topic-tag').textContent = '1분 OX 스피드 체크';
      document.getElementById('same-type-btn').classList.add('hidden');
    } else {
      document.getElementById('same-type-btn').classList.remove('hidden');
      if (specificGen) {
        currentGen = specificGen;
      } else {
        const pool = currentSubj === 'all'
          ? GENERATORS
          : GENERATORS.filter((g) => g.subj === currentSubj);
        currentGen = pick(pool);
      }
      currentDynQ = currentGen.gen();
      document.getElementById('q-subj-tag').textContent = SUBJ_META[currentGen.subj].label;
      document.getElementById('q-topic-tag').textContent = currentGen.topic;
    }

    document.getElementById('q-text').textContent = currentDynQ.text;
    const diagEl = document.getElementById('q-diagram');
    if (currentDynQ.svg) {
      diagEl.innerHTML = currentDynQ.svg;
      diagEl.classList.remove('hidden');
    } else {
      diagEl.innerHTML = '';
      diagEl.classList.add('hidden');
    }

    document.getElementById('hint-content').textContent = currentGen ? currentGen.hint : currentDynQ.hint;

    const grid = document.getElementById('choices-grid');
    grid.classList.toggle('long-choices', currentDynQ.choices.some((c) => c.length > 18));
    grid.innerHTML = '';

    const prefixes = currentDynQ.type === 'ox' ? ['', ''] : ['① ', '② ', '③ ', '④ '];
    currentDynQ.choices.forEach((cText, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (currentDynQ.type === 'ox' ? ' ox-choice' : '');
      btn.textContent = prefixes[idx] + cText;
      btn.addEventListener('click', () => handleDynamicAnswer(idx));
      grid.appendChild(btn);
    });
  }

  function handleDynamicAnswer(selectedIdx) {
    if (dynAnswered) return;
    dynAnswered = true;

    const correct = selectedIdx === currentDynQ.answerIdx;
    const subj = currentGen ? currentGen.subj : 'kec';
    state.subjStats[subj].solved += 1;
    if (correct) {
      state.subjStats[subj].correct += 1;
    } else {
      saveDynamicItem('wrong');
    }
    saveState();
    updateWrongBadge();

    const btns = document.getElementById('choices-grid').querySelectorAll('.choice-btn');
    btns.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === currentDynQ.answerIdx) btn.classList.add('correct');
      else if (idx === selectedIdx && !correct) btn.classList.add('wrong');
    });

    const ansLabel = currentDynQ.type === 'ox'
      ? currentDynQ.choices[currentDynQ.answerIdx]
      : ['①', '②', '③', '④'][currentDynQ.answerIdx];

    const statusEl = document.getElementById('solution-status');
    statusEl.textContent = correct ? '정답입니다!' : `오답입니다 (정답: ${ansLabel})`;
    statusEl.className = 'status-label ' + (correct ? 'ok' : 'no');
    document.getElementById('solution-formula').textContent = currentDynQ.formula;
    document.getElementById('solution-tip').textContent = '💡 ' + currentDynQ.tip;
    document.getElementById('sol-retry-btn').classList.toggle('hidden', currentView === 'ox');
    document.getElementById('solution-box').classList.remove('hidden');
  }

  function saveDynamicItem(reason) {
    const genId = currentGen ? currentGen.id : 'kec_ox_mode';
    const idx = state.savedDynamic.findIndex((x) => x.genId === genId);
    const entry = {
      genId,
      subj: currentGen ? currentGen.subj : 'kec',
      topic: currentGen ? currentGen.topic : 'KEC 1분 OX',
      sampleText: currentDynQ.text,
      formula: currentDynQ.formula,
      reason
    };
    if (idx >= 0) state.savedDynamic[idx] = entry;
    else state.savedDynamic.unshift(entry);
    saveState();
    updateWrongBadge();
  }

  // =========================================================================
  // Frequent Archetype Ranking Rendering (전기기사닷컴 스타일 빈출 순서 학습)
  function renderFreqRanking() {
    const grid = document.getElementById('freq-grid');
    grid.innerHTML = '';

    let topics = [...(DB.topics || [])];
    if (currentSubj !== 'all') {
      topics = topics.filter((t) => t.subj === currentSubj);
      topics.sort((a, b) => a.rank - b.rank);
    } else {
      // 전 과목일 때는 출제 문항 수 내림차순으로 전체 TOP 랭킹 표시!
      topics.sort((a, b) => (a.id.endsWith('_general') ? 1 : 0) - (b.id.endsWith('_general') ? 1 : 0) || (b.count7y - a.count7y));
    }

    topics.forEach((t, idx) => {
      const pool = DB.questions.filter((q) => q.topicId === t.id && matchesScope(q) && !(state.hidePreKec && q.preKec));
      const elim = pool.filter((q) => state.eliminatedIds[q.id]).length;
      const remain = pool.length - elim;
      const pct = pool.length > 0 ? Math.round((elim / pool.length) * 100) : 0;

      const card = document.createElement('article');
      card.className = 'theory-card';
      card.innerHTML = `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="subj-tag">${SUBJ_META[t.subj]?.label || t.subj} · 빈출 ${idx + 1}위</span>
            <span class="stars-gold" title="7개년 출제 비중 ${t.sharePct}%">${starsStr(t.stars)}</span>
          </div>
          <h3 style="margin:8px 0 6px; line-height:1.4;">${t.title}</h3>
          <div style="font-size:12.5px; font-weight:700; color:var(--primary-text); margin-bottom:8px;">
            📊 최신 7개년 ${t.count7y}문항 출제 (과목 비중 ${t.sharePct}%) · 남은 문제 ${remain}/${pool.length}
          </div>
          <div class="prog-track">
            <div class="prog-fill" style="width:${pct}%;"></div>
          </div>
          <div class="tip-box" style="margin-top:8px; font-size:13px;">${t.tip}</div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button class="btn-primary start-topic-solve">🎯 실전 몰아풀기</button>
          <button class="btn-secondary start-topic-mundap">🖍️ 문답 눈바르기</button>
        </div>
      `;

      card.querySelector('.start-topic-solve').addEventListener('click', () => {
        activeTopicId = t.id;
        state.pastSubmode = 'solve';
        state.orderMode = 'freq';
        saveState();
        syncPastControlStates();
        switchView('past');
      });

      card.querySelector('.start-topic-mundap').addEventListener('click', () => {
        activeTopicId = t.id;
        state.pastSubmode = 'mundap';
        state.orderMode = 'freq';
        saveState();
        syncPastControlStates();
        switchView('past');
      });

      grid.appendChild(card);
    });
  }

  // Theory Cards, Wrong Notebook & 3-2-1-5 Progress Dashboard
  // =========================================================================
  function renderTheoryCards() {
    const grid = document.getElementById('theory-grid');
    const ordered = [...GENERATORS].sort((a, b) => SUBJ_META[a.subj].order - SUBJ_META[b.subj].order);
    const list = currentSubj === 'all' ? ordered : ordered.filter((g) => g.subj === currentSubj);

    grid.innerHTML = '';
    list.forEach((g) => {
      const card = document.createElement('article');
      card.className = 'theory-card';
      card.innerHTML = `
        <div>
          <span class="subj-tag">${SUBJ_META[g.subj].label}</span>
          <h3>${g.theoryTitle}</h3>
          <div class="theory-formula">${g.theoryFormula}</div>
          <p class="theory-desc" style="margin-top:8px;">${g.theoryDesc}</p>
        </div>
        <button class="btn-primary" style="width:100%;">이 공식 숫자 바꿔 연습하기 →</button>
      `;
      card.querySelector('button').addEventListener('click', () => switchView('cbt', g));
      grid.appendChild(card);
    });
  }

  function renderWrongNotebook() {
    const container = document.getElementById('wrong-list');
    container.innerHTML = '';

    const pastEntries = Object.keys(state.wrongPastIds)
      .map((qid) => QUESTION_MAP.get(qid))
      .filter((q) => q && (currentSubj === 'all' || q.subj === currentSubj));

    const dynEntries = state.savedDynamic.filter(
      (item) => currentSubj === 'all' || item.subj === currentSubj
    );

    if (pastEntries.length === 0 && dynEntries.length === 0) {
      container.innerHTML = `
        <div class="card empty-box">
          저장된 오답이나 북마크가 없습니다.<br/>
          7개년 기출을 풀다 틀리거나 <strong>☆ 오답노트</strong> 버튼을 누르면 이곳에 모입니다.
        </div>`;
      return;
    }

    const circles = ['①', '②', '③', '④'];

    pastEntries.forEach((q) => {
      const row = document.createElement('div');
      row.className = 'wrong-item';
      const ansText = q.answers.map((a) => `${circles[a]} ${q.choices[a] || '(수식 이미지)'}`).join(' / ');
      row.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px;">
          <div class="tag-group">
            <span class="exam-badge">${q.examTitle} ${q.qnum}번</span>
            <span class="subj-tag">${SUBJ_META[q.subj].label}</span>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn-primary jump-past-btn">이 기출 다시 풀기 →</button>
            <button class="btn-elim elim-from-wrong-btn">❌ 완벽암기 소거</button>
            <button class="btn-secondary del-wrong-btn">삭제</button>
          </div>
        </div>
        <p style="margin:2px 0; font-weight:600; line-height:1.55;"></p>
        <div class="tip-box"></div>
      `;
      row.querySelector('p').textContent = q.text;
      row.querySelector('.tip-box').textContent = `정답: ${ansText}`;

      row.querySelector('.jump-past-btn').addEventListener('click', () => {
        switchView('past', null, q);
      });
      row.querySelector('.elim-from-wrong-btn').addEventListener('click', () => {
        state.eliminatedIds[q.id] = true;
        delete state.wrongPastIds[q.id];
        saveState();
        rebuildPastDeck();
        renderWrongNotebook();
      });
      row.querySelector('.del-wrong-btn').addEventListener('click', () => {
        delete state.wrongPastIds[q.id];
        saveState();
        updateWrongBadge();
        renderWrongNotebook();
      });
      container.appendChild(row);
    });

    dynEntries.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'wrong-item';
      row.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px;">
          <div class="tag-group">
            <span class="subj-tag">${SUBJ_META[item.subj]?.label || 'KEC'}</span>
            <span class="level-tag">[필수계산 변형] ${item.topic}</span>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn-primary retry-dyn-btn">숫자 바꿔 다시 풀기 →</button>
            <button class="btn-secondary del-dyn-btn">삭제</button>
          </div>
        </div>
        <p style="margin:2px 0; font-weight:600;"></p>
        <pre class="formula-pre"></pre>
      `;
      row.querySelector('p').textContent = item.sampleText;
      row.querySelector('pre').textContent = item.formula;

      row.querySelector('.retry-dyn-btn').addEventListener('click', () => {
        if (item.genId === 'kec_ox_mode') switchView('ox');
        else switchView('cbt', GENERATORS.find((g) => g.id === item.genId) || null);
      });
      row.querySelector('.del-dyn-btn').addEventListener('click', () => {
        state.savedDynamic = state.savedDynamic.filter((x) => x.genId !== item.genId);
        saveState();
        updateWrongBadge();
        renderWrongNotebook();
      });
      container.appendChild(row);
    });
  }

  function renderStatsDashboard() {
    const grid = document.getElementById('subj-progress-grid');
    grid.innerHTML = '';

    const orderedSubjs = ['circuit', 'power', 'machine', 'em', 'kec'];
    orderedSubjs.forEach((sk) => {
      const meta = SUBJ_META[sk];
      const pool7y = DB.questions.filter((q) => q.subj === sk && q.year >= 2020 && !(state.hidePreKec && q.preKec));
      const elimInSubj = pool7y.filter((q) => state.eliminatedIds[q.id]).length;
      const remain = pool7y.length - elimInSubj;
      const elimPct = pool7y.length > 0 ? Math.round((elimInSubj / pool7y.length) * 100) : 0;

      const st = state.subjStats[sk] || { solved: 0, correct: 0 };
      const acc = st.solved > 0 ? Math.round((st.correct / st.solved) * 100) : 0;
      const passColor = st.solved === 0
        ? 'var(--text-muted)'
        : (acc >= meta.target ? 'var(--success)' : 'var(--warn)');

      const card = document.createElement('div');
      card.className = 'theory-card';
      card.innerHTML = `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="subj-tag">순서 ${meta.order} · ${meta.label}</span>
            <span style="font-size:13px; font-weight:800; color:${passColor};">
              정답률 ${acc}% / 목표 ${meta.target}점+
            </span>
          </div>
          <h3 style="margin:10px 0 4px;">7개년 남은 문항: ${remain} / ${pool7y.length}문항</h3>
          <div class="prog-track">
            <div class="prog-fill" style="width:${elimPct}%;"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:12.5px; color:var(--text-muted);">
            <span>❌ 소거 완료: ${elimInSubj}문항 (${elimPct}%)</span>
            <span>풀이 누적: ${st.correct}/${st.solved}</span>
          </div>
          <p class="theory-desc" style="margin-top:8px;">${meta.tip}</p>
        </div>
        <button class="btn-primary" style="width:100%;">이 과목 남은 기출 풀기 →</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        selectSubjectFilter(sk);
        switchView('past');
      });
      grid.appendChild(card);
    });

    const schedGrid = document.getElementById('schedule-grid');
    schedGrid.innerHTML = '';
    SCHEDULE_STEPS.forEach((step) => {
      const done = Boolean(state.scheduleDone[step.id]);
      const btn = document.createElement('button');
      btn.className = 'sched-item' + (done ? ' done' : '');
      btn.textContent = (done ? '✅ ' : '⬜ ') + step.label;
      btn.addEventListener('click', () => {
        state.scheduleDone[step.id] = !state.scheduleDone[step.id];
        saveState();
        renderStatsDashboard();
      });
      schedGrid.appendChild(btn);
    });
  }

  // =========================================================================
  // View & Filter Switching
  // =========================================================================
  function selectSubjectFilter(subj) {
    currentSubj = subj;
    document.querySelectorAll('.subj-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.subj === subj);
    });
  }

  function switchView(view, specificGen = null, specificPastQ = null) {
    currentView = view;
    document.querySelectorAll('.mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === view);
    });

    const inWorkspace = view === 'past' || view === 'cbt' || view === 'ox';
    document.getElementById('view-workspace').classList.toggle('hidden', !inWorkspace);
    document.getElementById('card-past').classList.toggle('hidden', view !== 'past');
    document.getElementById('card-dynamic').classList.toggle('hidden', !(view === 'cbt' || view === 'ox'));
    document.getElementById('view-freq').classList.toggle('hidden', view !== 'freq');
    document.getElementById('view-theory').classList.toggle('hidden', view !== 'theory');
    document.getElementById('view-wrong').classList.toggle('hidden', view !== 'wrong');
    document.getElementById('view-stats').classList.toggle('hidden', view !== 'stats');
    document.getElementById('subject-bar').classList.toggle('hidden', view === 'ox' || view === 'stats');
    document.getElementById('layout-btn').classList.toggle('hidden', !inWorkspace);
    syncShellLock();

    if (view === 'past') {
      rebuildPastDeck(specificPastQ ? specificPastQ.id : (currentPastQ ? currentPastQ.id : null));
      showPastQuestion(specificPastQ);
      requestAnimationFrame(() => pad.redraw());
    } else if (view === 'freq') {
      renderFreqRanking();
    } else if (view === 'cbt' || view === 'ox') {
      loadDynamicQuestion(specificGen);
      requestAnimationFrame(() => pad.redraw());
    } else if (view === 'theory') {
      renderTheoryCards();
    } else if (view === 'wrong') {
      renderWrongNotebook();
    } else if (view === 'stats') {
      renderStatsDashboard();
    }
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('.subj-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectSubjectFilter(btn.dataset.subj);
      if (currentView === 'past') {
        if (activeTopicId && TOPIC_MAP.get(activeTopicId)?.subj !== currentSubj && currentSubj !== 'all') {
          activeTopicId = null;
        }
        rebuildPastDeck();
        showPastQuestion();
      } else if (currentView === 'freq') {
        renderFreqRanking();
      } else if (currentView === 'cbt') {
        loadDynamicQuestion();
      } else if (currentView === 'theory') {
        renderTheoryCards();
      } else if (currentView === 'wrong') {
        renderWrongNotebook();
      }
    });
  });

  // Past Submodes (Solve vs Mun-dap)
  function syncPastControlStates() {
    document.getElementById('submode-solve').classList.toggle('active', state.pastSubmode === 'solve');
    document.getElementById('submode-mundap').classList.toggle('active', state.pastSubmode === 'mundap');
    document.getElementById('exam-scope-select').value = state.examScope;
    document.getElementById('freq-filter-select').value = state.freqFilter || 'all';

    if (!state.orderMode) state.orderMode = state.randomOrder ? 'random' : 'seq';
    const orderBtn = document.getElementById('order-btn');
    if (state.orderMode === 'random') {
      orderBtn.textContent = '🔀 랜덤순';
      orderBtn.classList.add('active');
    } else if (state.orderMode === 'freq') {
      orderBtn.textContent = '🔥 다빈출순';
      orderBtn.classList.add('active');
    } else {
      orderBtn.textContent = '🔢 번호순';
      orderBtn.classList.remove('active');
    }

    const shufBtn = document.getElementById('shuffle-choices-btn');
    shufBtn.textContent = state.shuffleChoices ? '선지셔플 ON' : '선지셔플 OFF';
    shufBtn.classList.toggle('active', state.shuffleChoices);

    const preKecBtn = document.getElementById('hide-prekec-btn');
    preKecBtn.textContent = state.hidePreKec ? '구법규 제외 ON' : '구법규 포함';
    preKecBtn.classList.toggle('active', state.hidePreKec);
  }

  document.getElementById('submode-solve').addEventListener('click', () => {
    state.pastSubmode = 'solve';
    saveState();
    syncPastControlStates();
    showPastQuestion(currentPastQ);
  });

  document.getElementById('submode-mundap').addEventListener('click', () => {
    state.pastSubmode = 'mundap';
    saveState();
    syncPastControlStates();
    showPastQuestion(currentPastQ);
  });

  document.getElementById('exam-scope-select').addEventListener('change', (e) => {
    state.examScope = e.target.value;
    if (state.examScope.startsWith('exam:')) {
      state.orderMode = 'seq';
    }
    saveState();
    syncPastControlStates();
    rebuildPastDeck();
    showPastQuestion();
  });

  document.getElementById('freq-filter-select').addEventListener('change', (e) => {
    state.freqFilter = e.target.value;
    saveState();
    syncPastControlStates();
    rebuildPastDeck();
    showPastQuestion();
  });

  document.getElementById('clear-topic-btn').addEventListener('click', () => {
    activeTopicId = null;
    rebuildPastDeck();
    showPastQuestion();
  });

  document.getElementById('order-btn').addEventListener('click', () => {
    const modes = ['random', 'freq', 'seq'];
    const cur = state.orderMode || 'random';
    state.orderMode = modes[(modes.indexOf(cur) + 1) % modes.length];
    saveState();
    syncPastControlStates();
    rebuildPastDeck();
    showPastQuestion();
  });

  document.getElementById('shuffle-choices-btn').addEventListener('click', () => {
    state.shuffleChoices = !state.shuffleChoices;
    saveState();
    syncPastControlStates();
    showPastQuestion(currentPastQ);
  });

  document.getElementById('hide-prekec-btn').addEventListener('click', () => {
    state.hidePreKec = !state.hidePreKec;
    saveState();
    syncPastControlStates();
    rebuildPastDeck();
    showPastQuestion();
  });

  let searchTimer = null;
  document.getElementById('search-input').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchQuery = e.target.value || '';
      rebuildPastDeck();
      showPastQuestion();
    }, 180);
  });

  document.getElementById('past-next-btn').addEventListener('click', goNextPast);
  document.getElementById('past-prev-btn').addEventListener('click', goPrevPast);
  document.getElementById('past-sol-next-btn').addEventListener('click', goNextPast);
  document.getElementById('mundap-next-btn').addEventListener('click', goNextPast);

  document.getElementById('past-elim-btn').addEventListener('click', () => toggleEliminateCurrent(true));
  document.getElementById('past-sol-elim-btn').addEventListener('click', () => toggleEliminateCurrent(true));
  document.getElementById('mundap-elim-next-btn').addEventListener('click', () => toggleEliminateCurrent(true));

  document.getElementById('mundap-toggle-exp-btn').addEventListener('click', () => {
    document.getElementById('past-solution-box').classList.toggle('hidden');
  });

  document.getElementById('past-bookmark-btn').addEventListener('click', () => {
    if (!currentPastQ) return;
    if (state.wrongPastIds[currentPastQ.id]) {
      delete state.wrongPastIds[currentPastQ.id];
    } else {
      state.wrongPastIds[currentPastQ.id] = 'bookmark';
    }
    saveState();
    updateWrongBadge();
    document.getElementById('past-bookmark-btn').textContent =
      state.wrongPastIds[currentPastQ.id] ? '★ 저장됨' : '☆ 오답노트';
  });

  // Dynamic Calc Controls
  document.getElementById('next-q-btn').addEventListener('click', () => loadDynamicQuestion());
  document.getElementById('sol-next-btn').addEventListener('click', () => loadDynamicQuestion());
  document.getElementById('same-type-btn').addEventListener('click', () => loadDynamicQuestion(currentGen));
  document.getElementById('sol-retry-btn').addEventListener('click', () => loadDynamicQuestion(currentGen));
  document.getElementById('hint-btn').addEventListener('click', () => {
    document.getElementById('hint-drawer').classList.toggle('hidden');
  });
  document.getElementById('bookmark-btn').addEventListener('click', () => saveDynamicItem('bookmark'));

  // Wrong & Stats Management
  document.getElementById('clear-wrong-btn').addEventListener('click', () => {
    state.wrongPastIds = {};
    state.savedDynamic = [];
    saveState();
    updateWrongBadge();
    renderWrongNotebook();
  });

  document.getElementById('reset-elim-btn').addEventListener('click', () => {
    if (confirm('X표로 소거한 모든 문항을 다시 복원하시겠습니까?')) {
      state.eliminatedIds = {};
      saveState();
      rebuildPastDeck();
      renderStatsDashboard();
    }
  });

  document.getElementById('export-data-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `전기기사_학습기록_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('import-data-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        state = { ...defaultState(), ...imported };
        saveState();
        applyTheme();
        applyPadLayout();
        syncPastControlStates();
        rebuildPastDeck();
        renderStatsDashboard();
        alert('학습 기록을 성공적으로 불러왔습니다!');
      } catch {
        alert('올바른 백업 JSON 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
  });

  // Global Theme & Pad Layout
  document.getElementById('theme-btn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  });

  document.getElementById('palm-lock-btn').addEventListener('click', () => {
    state.palmLockAll = !state.palmLockAll;
    saveState();
    applyPalmLockUI();
  });

  document.getElementById('layout-btn').addEventListener('click', () => {
    const order = ['right', 'bottom', 'hidden'];
    state.padLayout = order[(order.indexOf(state.padLayout) + 1) % order.length];
    saveState();
    applyPadLayout();
  });

  // Boot
  applyTheme();
  applyPalmLockUI();
  applyPadLayout();
  syncPastControlStates();
  rebuildPastDeck();
  showPastQuestion();
})();

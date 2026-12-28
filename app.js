// 전기기사 필기 동적 CBT & 공식노트 메인 컨트롤러 (localStorage 오답·북마크·통계 영구 저장)
(function () {
  const STORAGE_KEY = 'jeongigisa_ipad_state_v1';

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { theme: 'light', padLayout: 'right', solved: 0, correct: 0, savedItems: [] };
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme || 'light',
        padLayout: parsed.padLayout || 'right',
        solved: Number(parsed.solved) || 0,
        correct: Number(parsed.correct) || 0,
        savedItems: Array.isArray(parsed.savedItems) ? parsed.savedItems : []
      };
    } catch {
      return { theme: 'light', padLayout: 'right', solved: 0, correct: 0, savedItems: [] };
    }
  }

  const state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }

  // Register Service Worker for offline PWA support on iPad
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const pad = new Scratchpad('scratch-canvas', 'canvas-wrap');

  let currentView = 'cbt'; // 'cbt' | 'theory' | 'ox' | 'wrong'
  let currentSubj = 'all';
  let currentGen = null;
  let currentQ = null;
  let isAnswered = false;

  // DOM Elements
  const workspaceEl = document.getElementById('view-cbt');
  const theoryViewEl = document.getElementById('view-theory');
  const wrongViewEl = document.getElementById('view-wrong');
  const subjectBarEl = document.getElementById('subject-bar');
  const statsChipEl = document.getElementById('stats-chip');
  const wrongBadgeEl = document.getElementById('wrong-badge');

  const qSubjTag = document.getElementById('q-subj-tag');
  const qTopicTag = document.getElementById('q-topic-tag');
  const qText = document.getElementById('q-text');
  const qDiagram = document.getElementById('q-diagram');
  const hintBtn = document.getElementById('hint-btn');
  const hintDrawer = document.getElementById('hint-drawer');
  const hintContent = document.getElementById('hint-content');
  const bookmarkBtn = document.getElementById('bookmark-btn');
  const choicesGrid = document.getElementById('choices-grid');
  const solutionBox = document.getElementById('solution-box');
  const solutionStatus = document.getElementById('solution-status');
  const solutionFormula = document.getElementById('solution-formula');
  const solutionTip = document.getElementById('solution-tip');

  // Theme & Layout Setup
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = document.getElementById('theme-btn');
    btn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    // Update default ink swatch dot color preview
    const inkDot = document.querySelector('.color-dot[data-color="ink"]');
    if (inkDot) {
      inkDot.style.background = state.theme === 'dark' ? '#f1f5f9' : '#1e293b';
    }
    pad.redraw();
  }

  function applyPadLayout() {
    workspaceEl.classList.remove('pad-bottom', 'pad-hidden');
    const btn = document.getElementById('layout-btn');
    if (state.padLayout === 'right') {
      btn.textContent = '🖊️ 연습장: 우측';
    } else if (state.padLayout === 'bottom') {
      workspaceEl.classList.add('pad-bottom');
      btn.textContent = '🖊️ 연습장: 하단';
    } else {
      workspaceEl.classList.add('pad-hidden');
      btn.textContent = '🖊️ 연습장: 숨김';
    }
    requestAnimationFrame(() => pad.redraw());
  }

  function updateStatsUI() {
    const pct = state.solved > 0 ? Math.round((state.correct / state.solved) * 100) : 0;
    statsChipEl.textContent = `누적 정답률: ${state.correct} / ${state.solved} (${pct}%)`;
    wrongBadgeEl.textContent = String(state.savedItems.length);
    wrongBadgeEl.classList.toggle('hidden', state.savedItems.length === 0);
  }

  function isBookmarked(genId) {
    return state.savedItems.some((item) => item.genId === genId && item.reason === 'bookmark');
  }

  function updateBookmarkBtn() {
    const activeId = currentGen ? currentGen.id : 'kec_ox_mode';
    const saved = isBookmarked(activeId);
    bookmarkBtn.textContent = saved ? '★ 저장됨' : '☆ 저장';
  }

  function saveWrongOrBookmark(reason) {
    const genId = currentGen ? currentGen.id : 'kec_ox_mode';
    const existingIdx = state.savedItems.findIndex((i) => i.genId === genId);
    const entry = {
      genId,
      subj: currentGen ? currentGen.subj : 'kec',
      topic: currentGen ? currentGen.topic : 'KEC 1분 OX 최신 규정',
      sampleText: currentQ.text,
      formula: currentQ.formula,
      tip: currentQ.tip,
      reason,
      savedAt: Date.now()
    };
    if (existingIdx >= 0) {
      if (reason === 'bookmark' && state.savedItems[existingIdx].reason === 'bookmark') {
        state.savedItems.splice(existingIdx, 1);
      } else {
        state.savedItems[existingIdx] = entry;
      }
    } else {
      state.savedItems.unshift(entry);
    }
    saveState();
    updateStatsUI();
    updateBookmarkBtn();
  }

  // Question Rendering
  function loadNewQuestion(specificGen = null) {
    isAnswered = false;
    solutionBox.classList.add('hidden');
    hintDrawer.classList.add('hidden');
    pad.onNewQuestion();

    if (currentView === 'ox') {
      currentGen = null;
      currentQ = generateKecOx();
      qSubjTag.textContent = SUBJECT_NAMES.kec;
      qTopicTag.textContent = '1분 OX 스피드 체크';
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
      currentQ = currentGen.gen();
      qSubjTag.textContent = SUBJECT_NAMES[currentGen.subj];
      qTopicTag.textContent = currentGen.topic;
    }

    qText.textContent = currentQ.text;
    if (currentQ.svg) {
      qDiagram.innerHTML = currentQ.svg;
      qDiagram.classList.remove('hidden');
    } else {
      qDiagram.innerHTML = '';
      qDiagram.classList.add('hidden');
    }

    hintContent.textContent = currentGen ? currentGen.hint : currentQ.hint;
    updateBookmarkBtn();

    const hasLongChoice = currentQ.choices.some((c) => c.length > 18);
    choicesGrid.classList.toggle('long-choices', hasLongChoice);
    choicesGrid.innerHTML = '';

    const prefixes = currentQ.type === 'ox' ? ['', ''] : ['① ', '② ', '③ ', '④ '];
    currentQ.choices.forEach((choiceText, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (currentQ.type === 'ox' ? ' ox-choice' : '');
      btn.textContent = prefixes[idx] + choiceText;
      btn.addEventListener('click', () => handleAnswer(idx));
      choicesGrid.appendChild(btn);
    });
  }

  function handleAnswer(selectedIdx) {
    if (isAnswered) return;
    isAnswered = true;

    const correct = selectedIdx === currentQ.answerIdx;
    state.solved += 1;
    if (correct) {
      state.correct += 1;
    } else {
      saveWrongOrBookmark('wrong');
    }
    saveState();
    updateStatsUI();

    const buttons = choicesGrid.querySelectorAll('.choice-btn');
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === currentQ.answerIdx) {
        btn.classList.add('correct');
      } else if (idx === selectedIdx && !correct) {
        btn.classList.add('wrong');
      }
    });

    const ansLabel = currentQ.type === 'ox'
      ? currentQ.choices[currentQ.answerIdx]
      : ['①', '②', '③', '④'][currentQ.answerIdx];

    solutionStatus.textContent = correct
      ? '정답입니다!'
      : `오답입니다 (정답: ${ansLabel}) — 오답노트에 자동 추가됨`;
    solutionStatus.className = 'status-label ' + (correct ? 'ok' : 'no');
    solutionFormula.textContent = currentQ.formula;
    solutionTip.textContent = '💡 ' + currentQ.tip;

    document.getElementById('sol-retry-btn').classList.toggle('hidden', currentView === 'ox');
    solutionBox.classList.remove('hidden');
  }

  // Theory Cards Rendering
  function renderTheoryCards() {
    const grid = document.getElementById('theory-grid');
    const list = currentSubj === 'all'
      ? GENERATORS
      : GENERATORS.filter((g) => g.subj === currentSubj);

    grid.innerHTML = '';
    list.forEach((g) => {
      const card = document.createElement('article');
      card.className = 'theory-card';
      card.innerHTML = `
        <div>
          <span class="subj-tag">${SUBJECT_NAMES[g.subj]}</span>
          <h3>${g.theoryTitle}</h3>
          <div class="theory-formula">${g.theoryFormula}</div>
          <p class="theory-desc" style="margin-top:8px;">${g.theoryDesc}</p>
        </div>
        <button class="btn-primary" style="width:100%;">이 공식 숫자 바꿔 풀어보기 →</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        switchView('cbt', g);
      });
      grid.appendChild(card);
    });
  }

  // Wrong / Bookmark Notebook Rendering
  function renderWrongNotebook() {
    const container = document.getElementById('wrong-list');
    container.innerHTML = '';

    const items = currentSubj === 'all'
      ? state.savedItems
      : state.savedItems.filter((item) => item.subj === currentSubj);

    if (items.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align:center; padding:36px 20px; color:var(--text-muted);">
          아직 저장된 오답이나 북마크가 없습니다.<br/>
          문제를 풀다 틀리거나 <strong>☆ 저장</strong> 버튼을 누르면 이곳에 자동으로 모입니다.
        </div>`;
      return;
    }

    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'wrong-item';
      const badgeText = item.reason === 'bookmark' ? '★ 저장한 유형' : '❗ 틀린 유형';
      row.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px;">
          <div class="tag-group">
            <span class="subj-tag">${SUBJECT_NAMES[item.subj] || '5과목 · KEC 규정'}</span>
            <span class="level-tag">${item.topic}</span>
            <span class="level-tag">${badgeText}</span>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn-primary retry-wrong-btn">숫자 바꿔 다시 풀기 →</button>
            <button class="btn-secondary remove-wrong-btn">삭제</button>
          </div>
        </div>
        <p style="margin:2px 0; font-weight:600; line-height:1.55;">${item.sampleText}</p>
        <pre class="formula-pre">${item.formula}</pre>
      `;

      row.querySelector('.retry-wrong-btn').addEventListener('click', () => {
        if (item.genId === 'kec_ox_mode') {
          switchView('ox');
        } else {
          const gen = GENERATORS.find((g) => g.id === item.genId);
          switchView('cbt', gen || null);
        }
      });

      row.querySelector('.remove-wrong-btn').addEventListener('click', () => {
        state.savedItems = state.savedItems.filter((x) => x.genId !== item.genId);
        saveState();
        updateStatsUI();
        renderWrongNotebook();
      });

      container.appendChild(row);
    });
  }

  // View Switching
  function switchView(view, specificGen = null) {
    currentView = view;
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    const showCbtPane = view === 'cbt' || view === 'ox';
    workspaceEl.classList.toggle('hidden', !showCbtPane);
    theoryViewEl.classList.toggle('hidden', view !== 'theory');
    wrongViewEl.classList.toggle('hidden', view !== 'wrong');
    subjectBarEl.classList.toggle('hidden', view === 'ox');
    document.getElementById('layout-btn').classList.toggle('hidden', !showCbtPane);

    if (view === 'cbt' || view === 'ox') {
      loadNewQuestion(specificGen);
      requestAnimationFrame(() => pad.redraw());
    } else if (view === 'theory') {
      renderTheoryCards();
    } else if (view === 'wrong') {
      renderWrongNotebook();
    }
  }

  // Event Bindings
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('.subj-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSubj = btn.dataset.subj;
      document.querySelectorAll('.subj-btn').forEach((b) => b.classList.toggle('active', b === btn));
      if (currentView === 'cbt') loadNewQuestion();
      else if (currentView === 'theory') renderTheoryCards();
      else if (currentView === 'wrong') renderWrongNotebook();
    });
  });

  document.getElementById('next-q-btn').addEventListener('click', () => loadNewQuestion());
  document.getElementById('sol-next-btn').addEventListener('click', () => loadNewQuestion());
  document.getElementById('same-type-btn').addEventListener('click', () => loadNewQuestion(currentGen));
  document.getElementById('sol-retry-btn').addEventListener('click', () => loadNewQuestion(currentGen));

  hintBtn.addEventListener('click', () => {
    hintDrawer.classList.toggle('hidden');
  });

  bookmarkBtn.addEventListener('click', () => {
    saveWrongOrBookmark('bookmark');
  });

  document.getElementById('clear-wrong-btn').addEventListener('click', () => {
    state.savedItems = [];
    saveState();
    updateStatsUI();
    renderWrongNotebook();
  });

  document.getElementById('theme-btn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  });

  document.getElementById('layout-btn').addEventListener('click', () => {
    const order = ['right', 'bottom', 'hidden'];
    state.padLayout = order[(order.indexOf(state.padLayout) + 1) % order.length];
    saveState();
    applyPadLayout();
  });

  // Initialize
  applyTheme();
  applyPadLayout();
  updateStatsUI();
  loadNewQuestion();
})();

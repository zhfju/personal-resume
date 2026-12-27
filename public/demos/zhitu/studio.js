(() => {
  'use strict';

  const STAGE_ORDER = [
    { key: 'not_started', label: '尚未開始', shortLabel: '未開始', step: 0 },
    { key: 'understanding', label: '理解題意', shortLabel: '理解題意', step: 1 },
    { key: 'reasoning', label: '手動推演與方法', shortLabel: '手動推演', step: 2 },
    { key: 'coding', label: '撰寫與除錯', shortLabel: '撰寫程式', step: 3 },
    { key: 'testing', label: '程式驗證', shortLabel: '程式驗證', step: 4 },
    { key: 'reflection', label: '學習檢核與反思', shortLabel: '檢核反思', step: 5 },
    { key: 'completed', label: '已完成', shortLabel: '已完成', step: 6 },
  ];

  const WEEKS = [
    {
      id: 'w1',
      label: '第 1 週',
      numsText: '1/9/66/13/412',
      locked: false,
      problems: [
        { num: 1, title: 'Two Sum' },
        { num: 9, title: 'Palindrome Number' },
        { num: 66, title: 'Plus One' },
        { num: 13, title: 'Roman to Integer' },
        { num: 412, title: 'Fizz Buzz' },
      ],
    },
    { id: 'w2', label: '第 2 週', numsText: '14/28/27/67/70', locked: true, problems: [] },
    { id: 'w3', label: '第 3 週', numsText: '7/26/58/69/53', locked: true, problems: [] },
    { id: 'w4', label: '第 4 週', numsText: '118/121/217/202/268', locked: true, problems: [] },
    { id: 'w5', label: '第 5 週', numsText: '38/119/1380/2373/2500', locked: true, problems: [] },
    { id: 'w6', label: '第 6 週', numsText: '728/1184/1768/1822/1844', locked: true, problems: [] },
  ];

  const INITIAL_TOPICS = [
    {
      id: 't-1',
      num: 1,
      title: '1. Two Sum',
      stage: 'completed',
      summary: '學生已正確使用 HashMap<Integer, Integer> 在單次遍歷完成 O(n) 查找，並理解為何必須「先查表再 put」以避開同元素重複使用。',
      messages: [
        {
          role: 'student',
          time: '21:14',
          text: '老師，我用 `HashMap` 記住看過的數字和索引，時間複雜度就能壓到 O(n) 對嗎？',
          code: {
            lang: 'java',
            content:
`class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) return new int[] { seen.get(need), i };
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}`,
          },
        },
        {
          role: 'ai',
          time: '21:14',
          text: '方向完全正確！查詢從 `O(n)` 降為平均 `O(1)`，整體時間與空間都是 `O(n)`。\n\n追問一個細節：若輸入 `nums = [3, 3]`, `target = 6`，為何不會誤回傳 `[0, 0]` 也不會漏掉第二個 `3`？',
        },
        {
          role: 'student',
          time: '21:16',
          text: '因為在 `i = 1` 時會先執行 `seen.containsKey(3)` 查到索引 `0` 並 `return`，之後才輪到 `put` 覆蓋！',
        },
      ],
    },
    {
      id: 't-9',
      num: 9,
      title: '9. Palindrome Number',
      stage: 'completed',
      summary: '學生掌握負數直接回傳 false 與僅反轉一半數字（x > reverted）的作法，成功避免 int 溢位問題。',
      messages: [
        {
          role: 'student',
          time: '21:28',
          text: '如果不轉成 String，是不是可以只反轉後半段數字就好？',
          code: {
            lang: 'java',
            content:
`if (x < 0 || (x % 10 == 0 && x != 0)) return false;
int rev = 0;
while (x > rev) {
    rev = rev * 10 + x % 10;
    x /= 10;
}
return x == rev || x == rev / 10;`,
          },
        },
        {
          role: 'ai',
          time: '21:28',
          text: '寫得非常俐落！而且你還記得把 `x % 10 == 0 && x != 0` 這條邊界先擋掉（例如 `10`、`120`）。最後的 `x == rev / 10` 也正好處理掉奇數位數中間那位數。',
        },
      ],
    },
    {
      id: 't-13',
      num: 13,
      title: '13. Roman to Integer',
      stage: 'coding',
      summary: '正在實作「若當前字元值小於右鄰字元值則改為減法」的一趟掃描邏輯，準備測試 MCMXCIV。',
      messages: [
        {
          role: 'student',
          time: '22:05',
          text: '遇到像 `IV` 或 `MCMXCIV` 這種減法組合時，只要看 `curr < next` 就扣掉 `curr`，否則加上 `curr`，對嗎？',
        },
        {
          role: 'ai',
          time: '22:05',
          text: '沒錯！這個觀察把所有特殊規則都統一成單一條件。實作迴圈最後一個字元 `s.length() - 1` 時記得留意不要超出字串邊界，先試著寫出 `valueOf(char c)` helper 看看吧。',
        },
      ],
    },
    {
      id: 't-ask',
      num: null,
      title: 'ask',
      stage: 'not_started',
      summary: '尚未開始自由提問對話。',
      messages: [
        {
          role: 'ai',
          time: '22:10',
          text: '嗨！想從哪個 Java 或 LeetCode 問題開始？可以直接從上方「本週題目速切列」點選題號，或貼上你的程式碼讓我幫你看。',
        },
      ],
    },
  ];

  const state = {
    enabled: true,
    mode: 'human', // 'human' | 'ai' | 'off'
    aiFocusRecent: false,
    theme: 'dark',
    accent: 'iris',
    collapseLocked: true,
    sidebarCollapsed: false,
    persona: 'none',
    activeView: 'chat',
    activeTopicId: 't-1',
    topics: structuredClone(INITIAL_TOPICS),
    quota: 98,
    latencyMs: 142,
    hudOpen: false,
    hudTab: 'diag',
    apiLogs: [
      { time: '22:10:04', method: 'GET', path: '/chat/topics?week=1', status: 200, ms: 142 },
      { time: '22:05:19', method: 'POST', path: '/chat/message', status: 200, ms: 468 },
      { time: '21:28:41', method: 'GET', path: '/chat/self-check', status: 200, ms: 96 },
    ],
    dropdownQuery: '',
    pendingStarterPrompt: '',
  };

  const rootEl = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  if (params.get('cover') === '1') {
    rootEl.setAttribute('data-cover', '1');
  }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const els = {
    extSwitch: $('#btn-ext-toggle'),
    extSwitchLabel: $('#ext-switch-label'),
    extControls: $('#ext-quick-controls'),
    extThemeBtn: $('#btn-ext-theme'),
    extThemeLabel: $('#ext-theme-label'),
    weeksList: $('#weeks-list'),
    btnToggleLocked: $('#btn-toggle-locked'),
    activeTopicLabel: $('#active-topic-label'),
    topicDropdown: $('#topic-dropdown'),
    topicSearchInput: $('#topic-search-input'),
    topicDropdownList: $('#topic-dropdown-list'),
    stageDots: $('#stage-dots'),
    stageLabel: $('#stage-label'),
    stagePopover: $('#stage-popover'),
    stageStepBadge: $('#stage-step-badge'),
    stageStepsList: $('#stage-steps-list'),
    stageSummaryText: $('#stage-summary-text'),
    chipsBar: $('#week-chips-bar'),
    chatStream: $('#chat-stream'),
    nativeTopicName: $('#native-topic-name'),
    nativeStagePill: $('#native-stage-pill'),
    nativeDrawer: $('#native-config-drawer'),
    nativeSelect: $('#native-topic-select'),
    nativeNewInput: $('#native-new-input'),
    apiHudPanel: $('#api-hud-panel'),
    apiHudBody: $('#api-hud-body'),
    btnApiHud: $('#btn-api-hud'),
    hudStageText: $('#hud-stage-text'),
    hudQuotaText: $('#hud-quota-text'),
    hudLatencyText: $('#hud-latency-text'),
    composerBox: $('#composer-box'),
    composerInput: $('#composer-input'),
    codeSuggestPill: $('#code-suggest-pill'),
    plusMenu: $('#plus-menu'),
    courseMapGrid: $('#course-map-grid'),
    toast: $('#zt-toast'),
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.hidden = true;
    }, 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatRichText(text) {
    return String(text || '')
      .split('\n\n')
      .map((para) => {
        let html = escapeHtml(para);
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/`([^`]+)`/g, '<code class="zt-inline-code">$1</code>');
        return `<p>${html.replace(/\n/g, '<br>')}</p>`;
      })
      .join('');
  }

  function getMessageCombinedText(msg) {
    const base = String(msg.text || '').trim();
    if (!msg.code || !msg.code.content) return base;
    const lang = msg.code.lang || 'java';
    const fence = `\`\`\`${lang}\n${msg.code.content}\n\`\`\``;
    return base ? `${base}\n\n${fence}` : fence;
  }

  function createRichCodeBlockElement(seg) {
    const CodeEngine = window.ZhituCodeBlocks;
    const lang = CodeEngine ? (CodeEngine.normalizeExplicitLang(seg.lang) || 'code') : (seg.lang || 'java');
    const langLabel = CodeEngine ? CodeEngine.getLanguageLabel(lang) : lang;
    const lineFrags = CodeEngine ? CodeEngine.tokenizeCodeToLines(seg.code, lang) : null;

    const block = document.createElement('div');
    block.className = 'zt-rich-code-block';

    const head = document.createElement('div');
    head.className = 'zt-rich-code-head';

    const langSpan = document.createElement('span');
    langSpan.className = 'zt-rich-code-lang';
    langSpan.textContent = langLabel;

    const headRight = document.createElement('div');
    headRight.className = 'zt-code-head-right';

    const linesCount = String(seg.code || '').replace(/\r\n?/g, '\n').split('\n').length;
    const countSpan = document.createElement('span');
    countSpan.className = 'zt-code-lines-count';
    countSpan.textContent = `${linesCount} 行`;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'zt-code-inline-copy';
    copyBtn.textContent = '複製';
    copyBtn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      try {
        await navigator.clipboard.writeText(seg.code);
      } catch {
        // Clipboard may be restricted inside nested contexts
      }
      copyBtn.textContent = '已複製 ✓';
      showToast('程式碼已複製到剪貼簿');
      window.setTimeout(() => {
        if (copyBtn.isConnected) copyBtn.textContent = '複製';
      }, 1400);
    });

    headRight.append(countSpan, copyBtn);
    head.append(langSpan, headRight);

    const scroll = document.createElement('div');
    scroll.className = 'zt-rich-code-scroll';
    const pre = document.createElement('pre');
    const codeEl = document.createElement('code');
    codeEl.className = `language-${lang}`;

    const linesWrap = document.createElement('span');
    linesWrap.className = 'code-lines';

    if (lineFrags) {
      lineFrags.forEach((frag, idx) => {
        const lineSpan = document.createElement('span');
        lineSpan.className = 'code-line';
        lineSpan.dataset.line = String(idx + 1);
        const contentSpan = document.createElement('span');
        contentSpan.className = 'code-content';
        contentSpan.appendChild(frag);
        lineSpan.appendChild(contentSpan);
        linesWrap.appendChild(lineSpan);
      });
    } else {
      String(seg.code || '').split('\n').forEach((ln, idx) => {
        const lineSpan = document.createElement('span');
        lineSpan.className = 'code-line';
        lineSpan.dataset.line = String(idx + 1);
        const contentSpan = document.createElement('span');
        contentSpan.className = 'code-content';
        contentSpan.textContent = ln;
        lineSpan.appendChild(contentSpan);
        linesWrap.appendChild(lineSpan);
      });
    }

    codeEl.appendChild(linesWrap);
    pre.appendChild(codeEl);
    scroll.appendChild(pre);
    block.append(head, scroll);
    return block;
  }

  function getActiveTopic() {
    return state.topics.find((t) => t.id === state.activeTopicId) ?? state.topics[0];
  }

  function getStageMeta(key) {
    return STAGE_ORDER.find((s) => s.key === key) ?? STAGE_ORDER[0];
  }

  function pushApiLog(method, path, ms) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    state.latencyMs = ms;
    state.apiLogs.unshift({ time, method, path, status: 200, ms });
    if (state.apiLogs.length > 10) state.apiLogs.pop();
  }

  function syncRootAttributes() {
    const isHuman = state.mode === 'human';
    const isAi = state.mode === 'ai';
    rootEl.setAttribute('data-zt-active', isHuman ? '1' : '0');
    rootEl.setAttribute('data-zt-mode', state.mode);
    rootEl.setAttribute('data-zt-theme', state.theme);
    rootEl.setAttribute('data-zt-accent', state.accent);
    rootEl.setAttribute('data-zt-sidebar-collapsed', state.sidebarCollapsed ? '1' : '0');

    els.extSwitch.setAttribute('aria-checked', isHuman || isAi ? 'true' : 'false');
    els.extSwitchLabel.textContent =
      state.mode === 'human'
        ? '重構套件：正常人模式'
        : state.mode === 'ai'
          ? '重構套件：AI 專用模式'
          : '重構套件：已停用（原版）';
    els.extControls.classList.toggle('is-disabled', !isHuman);

    $$('.zt-ext-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.extState === state.mode);
    });

    const aiStatus = $('#zt-ai-status');
    const aiFocusBtn = $('#btn-ai-focus');
    if (aiStatus) {
      const topic = getActiveTopic();
      const stage = getStageMeta(topic.stage);
      aiStatus.textContent = `[第 1 週 | ${topic.title} | ${stage.label}]`;
    }
    if (aiFocusBtn) {
      aiFocusBtn.textContent = state.aiFocusRecent ? '顯示全部對話' : '僅看最新 2 則';
      aiFocusBtn.setAttribute('aria-pressed', state.aiFocusRecent ? 'true' : 'false');
      aiFocusBtn.classList.toggle('is-active', state.aiFocusRecent);
    }

    $$('.zt-swatch, .zt-setting-swatches button').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.accent === state.accent);
    });

    els.extThemeLabel.textContent = state.theme === 'dark' ? '暮色深灰' : '純淨淺色';
    $$('#settings-theme-group button').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.setTheme === state.theme);
    });

    const collapseLockCheckbox = $('#set-collapse-locked');
    const collapseSidebarCheckbox = $('#set-sidebar-collapsed');
    if (collapseLockCheckbox) collapseLockCheckbox.checked = state.collapseLocked;
    if (collapseSidebarCheckbox) collapseSidebarCheckbox.checked = state.sidebarCollapsed;
  }

  function renderSidebarWeeks() {
    const hideLocked = state.enabled && state.collapseLocked;
    els.btnToggleLocked.textContent = state.collapseLocked ? '展開鎖定 (5)' : '收合鎖定 (5)';

    els.weeksList.innerHTML = '';
    for (const week of WEEKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isHidden = hideLocked && week.locked;
      btn.className = `zt-week-card${!week.locked ? ' is-active' : ' is-locked'}${isHidden ? ' is-hidden-locked' : ''}`;
      btn.innerHTML = `
        <div class="zt-week-card-title">
          <span>${week.locked ? '🔒 ' : ''}${escapeHtml(week.label)}</span>
        </div>
        <div class="zt-week-card-nums">${escapeHtml(week.numsText)}</div>
      `;
      btn.addEventListener('click', () => {
        if (week.locked) {
          showToast(`${week.label} 尚未解鎖，可先在目前週次體驗或前往課程地圖`);
        } else {
          switchView('chat');
        }
      });
      els.weeksList.appendChild(btn);
    }
  }

  function renderTopbarsAndChips() {
    const topic = getActiveTopic();
    const stage = getStageMeta(topic.stage);

    els.activeTopicLabel.textContent = topic.title;
    els.nativeTopicName.textContent = topic.title;
    els.nativeStagePill.textContent = stage.label;
    els.stageLabel.textContent = stage.label;
    els.stageStepBadge.textContent = `Step ${stage.step} / 6`;
    els.stageSummaryText.textContent = topic.summary;

    els.stageDots.innerHTML = Array.from({ length: 6 }, (_, i) => {
      const cls =
        topic.stage === 'completed'
          ? 'is-done'
          : i < stage.step
            ? 'is-filled'
            : '';
      return `<i class="${cls}"></i>`;
    }).join('');

    els.stageStepsList.innerHTML = STAGE_ORDER.slice(1)
      .map((s) => {
        const cls = s.step < stage.step ? 'is-passed' : s.step === stage.step ? 'is-current' : '';
        const mark = s.step < stage.step ? '✓' : s.step === stage.step ? '●' : '○';
        return `<li class="${cls}"><span>${mark}</span><span>${s.step}. ${s.label}</span></li>`;
      })
      .join('');

    // Render Week Quick-Switch Chips
    els.chipsBar.innerHTML = '';
    const label = document.createElement('span');
    label.className = 'zt-chips-label';
    label.textContent = '本週題目';
    els.chipsBar.appendChild(label);

    const week1 = WEEKS[0];
    for (const prob of week1.problems) {
      const matched = state.topics.find((t) => t.num === prob.num);
      const chip = document.createElement('button');
      chip.type = 'button';

      if (matched) {
        const isDone = matched.stage === 'completed';
        const isActive = matched.id === state.activeTopicId;
        chip.className = `zt-chip${isDone ? ' is-done' : ''}${isActive ? ' is-active' : ''}`;
        chip.innerHTML = `<span>#${prob.num} ${escapeHtml(prob.title)}</span><span>${isDone ? '✓' : '•'}</span>`;
        chip.addEventListener('click', () => selectTopic(matched.id));
      } else {
        chip.className = 'zt-chip is-unstarted';
        chip.innerHTML = `<span>#${prob.num} ${escapeHtml(prob.title)}</span><span>+</span>`;
        chip.addEventListener('click', () => openNewTopicModal(`${prob.num}. ${prob.title}`));
      }
      els.chipsBar.appendChild(chip);
    }

    const extraTopics = state.topics.filter((t) => t.num === null || !week1.problems.some((p) => p.num === t.num));
    if (extraTopics.length > 0) {
      const sep = document.createElement('span');
      sep.className = 'zt-chips-sep';
      els.chipsBar.appendChild(sep);

      const extraLabel = document.createElement('span');
      extraLabel.className = 'zt-chips-label';
      extraLabel.textContent = '自訂題目';
      els.chipsBar.appendChild(extraLabel);

      for (const extra of extraTopics) {
        const chip = document.createElement('button');
        chip.type = 'button';
        const isActive = extra.id === state.activeTopicId;
        chip.className = `zt-chip${extra.stage === 'completed' ? ' is-done' : ''}${isActive ? ' is-active' : ''}`;
        chip.innerHTML = `<span>• ${escapeHtml(extra.title)}</span>`;
        chip.addEventListener('click', () => selectTopic(extra.id));
        els.chipsBar.appendChild(chip);
      }
    }

    // Sync Native Select & Dropdown List
    els.nativeSelect.innerHTML = state.topics
      .map((t) => `<option value="${escapeHtml(t.id)}"${t.id === state.activeTopicId ? ' selected' : ''}>${escapeHtml(t.title)}</option>`)
      .join('');

    renderDropdownList();
  }

  function renderDropdownList() {
    const q = state.dropdownQuery.trim().toLowerCase();
    const filtered = state.topics.filter((t) => t.title.toLowerCase().includes(q));
    els.topicDropdownList.innerHTML = '';

    if (filtered.length === 0) {
      els.topicDropdownList.innerHTML = '<div style="padding:8px;font-size:12px;color:var(--zt-text-faint)">找不到符合的題目</div>';
      return;
    }

    for (const topic of filtered) {
      const stage = getStageMeta(topic.stage);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `zt-dropdown-item${topic.id === state.activeTopicId ? ' is-active' : ''}`;
      btn.innerHTML = `<span>${escapeHtml(topic.title)}</span><span style="font-size:11px;color:var(--zt-text-faint)">${stage.shortLabel}</span>`;
      btn.addEventListener('click', () => {
        selectTopic(topic.id);
        els.topicDropdown.hidden = true;
      });
      els.topicDropdownList.appendChild(btn);
    }
  }

  function renderChatStream(scrollToBottom = false) {
    const topic = getActiveTopic();
    const CodeEngine = window.ZhituCodeBlocks;
    els.chatStream.innerHTML = '';

    const totalMessages = topic.messages.length;
    const hideOlderCount =
      state.mode === 'ai' && state.aiFocusRecent && totalMessages > 2 ? totalMessages - 2 : 0;

    if (hideOlderCount > 0) {
      const notice = document.createElement('div');
      notice.className = 'zt-ai-fold-notice';
      notice.textContent = `[已摺疊較早的 ${hideOlderCount} 則對話，點上方「顯示全部對話」展開]`;
      els.chatStream.appendChild(notice);
    }

    const visibleMessages = topic.messages.slice(hideOlderCount);
    visibleMessages.forEach((msg, localIdx) => {
      const msgNumber = hideOlderCount + localIdx + 1;
      const row = document.createElement('div');
      row.className = `zt-msg-row ${msg.role === 'student' ? 'is-user' : 'is-ai'}`;

      const avatar = document.createElement('div');
      avatar.className = 'zt-avatar';
      avatar.textContent = msg.role === 'student' ? 'Z' : 'AI';

      const bubble = document.createElement('div');
      bubble.className = 'zt-bubble';

      if (state.mode === 'ai') {
        const badge = document.createElement('div');
        badge.className = 'zt-ai-msg-badge';
        badge.textContent = `[#${msgNumber} ${msg.role === 'student' ? '學生' : '助教'}]`;
        bubble.appendChild(badge);
      }

      if (state.enabled && CodeEngine) {
        const combined = getMessageCombinedText(msg);
        const segments = CodeEngine.parseMessageToSegments(combined, {
          autoDetectRawCode: msg.role === 'student',
          allowUnclosedTrailingFence: true,
        });
        const hasCode = segments.some((s) => s.type === 'code');

        if (hasCode) {
          const richWrap = document.createElement('div');
          richWrap.className = 'zt-rich-msg';
          for (const seg of segments) {
            if (seg.type === 'code') {
              richWrap.appendChild(createRichCodeBlockElement(seg));
            } else if (seg.type === 'text' && seg.text.trim()) {
              const proseDiv = document.createElement('div');
              proseDiv.innerHTML = formatRichText(seg.text);
              richWrap.appendChild(proseDiv);
            }
          }
          bubble.appendChild(richWrap);
        } else {
          bubble.innerHTML = formatRichText(msg.text);
        }
      } else if (msg.role === 'student') {
        // Native unrefactored student bubble: plain text only (no inline code pills or code card)
        const plainP = document.createElement('p');
        plainP.className = 'zt-native-plain-text';
        plainP.textContent = getMessageCombinedText(msg);
        bubble.appendChild(plainP);
      } else {
        // Native AI bubble
        bubble.innerHTML = formatRichText(msg.text);
        if (msg.code) {
          const block = document.createElement('div');
          block.className = 'zt-code-block';
          block.innerHTML = `
            <div class="zt-code-head">
              <span>${escapeHtml(msg.code.lang)}</span>
              <button type="button" class="zt-code-copy">複製</button>
            </div>
            <pre class="zt-code-pre"><code>${escapeHtml(msg.code.content)}</code></pre>
          `;
          bubble.appendChild(block);
        }
      }

      const time = document.createElement('div');
      time.className = 'zt-msg-time';
      time.textContent = msg.time;
      bubble.appendChild(time);

      row.appendChild(avatar);
      row.appendChild(bubble);
      els.chatStream.appendChild(row);
    });

    if (scrollToBottom) {
      els.chatStream.scrollTop = els.chatStream.scrollHeight;
    } else {
      els.chatStream.scrollTop = 0;
    }
  }

  function renderHud() {
    const topic = getActiveTopic();
    const stage = getStageMeta(topic.stage);
    els.hudStageText.textContent = stage.shortLabel;
    els.hudQuotaText.textContent = `${state.quota}/100`;
    els.hudLatencyText.textContent = `${state.latencyMs}ms`;
    els.apiHudPanel.hidden = !state.hudOpen;
    els.btnApiHud.setAttribute('aria-expanded', state.hudOpen ? 'true' : 'false');

    if (!state.hudOpen) return;

    if (state.hudTab === 'diag') {
      els.apiHudBody.innerHTML = `
        <dl class="zt-hud-kv">
          <dt>目前題目</dt><dd>${escapeHtml(topic.title)}</dd>
          <dt>學習階段</dt><dd>${stage.label} (${stage.step}/6)</dd>
          <dt>今日額度</dt><dd>${state.quota} / 100 則（00:00 重置）</dd>
          <dt>個資遮蔽</dt><dd>已開啟本地檢查 · pii_types: []</dd>
        </dl>
        <div style="padding-top:6px;border-top:1px solid var(--zt-border);color:var(--zt-text-soft)">
          <strong style="display:block;margin-bottom:3px;color:var(--zt-text)">助教內部評量摘要</strong>
          ${escapeHtml(topic.summary)}
        </div>
      `;
    } else if (state.hudTab === 'logs') {
      els.apiHudBody.innerHTML = state.apiLogs
        .map(
          (log) => `
          <div class="zt-hud-log-row">
            <span style="color:var(--zt-text-faint)">${log.time}</span>
            <span><strong>${log.method}</strong> ${escapeHtml(log.path)}</span>
            <span class="zt-status-200">${log.status}</span>
            <span>${log.ms}ms</span>
          </div>`,
        )
        .join('');
    } else {
      const doneCount = state.topics.filter((t) => t.stage === 'completed').length;
      els.apiHudBody.innerHTML = `
        <dl class="zt-hud-kv">
          <dt>目前週次</dt><dd>第 1 週（1/9/66/13/412）</dd>
          <dt>本週完成</dt><dd>${doneCount} / 5 題已完成</dd>
          <dt>回應模式</dt><dd>JSON 非串流（端點校時同步）</dd>
          <dt>快捷指令</dt><dd>按 Alt+\` 收合，按 ? 看全部快捷鍵</dd>
        </dl>
      `;
    }
  }

  function renderCourseMap() {
    els.courseMapGrid.innerHTML = WEEKS.map((w) => `
      <div class="zt-map-card${!w.locked ? ' is-open' : ''}">
        <div class="zt-map-card-top">
          <span>${w.locked ? '🔒 ' : '✨ '}${escapeHtml(w.label)}</span>
          <span style="font-size:11px;color:${w.locked ? 'var(--zt-text-faint)' : 'var(--zt-ok)'}">${w.locked ? '尚未開放' : '進行中'}</span>
        </div>
        <div class="zt-map-card-probs">${escapeHtml(w.numsText)}</div>
        ${
          !w.locked
            ? '<button type="button" class="zt-tool-btn zt-tool-primary" style="margin-top:4px;justify-content:center" data-enter-w1="1">進入當週工作台</button>'
            : '<span style="font-size:11.5px;color:var(--zt-text-faint)">隨課程進度自動解鎖</span>'
        }
      </div>
    `).join('');

    const enterBtn = els.courseMapGrid.querySelector('[data-enter-w1]');
    if (enterBtn) {
      enterBtn.addEventListener('click', () => switchView('chat'));
    }
  }

  // =========================================================
  // Smart Block Composer (Synced with v1.1.0 Extension)
  // =========================================================
  const composerBlockState = {
    active: false,
    blocks: [],
    blockSeq: 0,
    autoDetectDismissed: false,
    blocksHostEl: null,
    lastFocusedBlockId: null,
    lastCompositionEndAt: 0,
    pendingPaste: null,
    suggestCandidate: null,
  };

  function nextComposerBlockId() {
    composerBlockState.blockSeq += 1;
    return `ztb_${composerBlockState.blockSeq}`;
  }

  function makeComposerBlock(type, value = '', lang = 'java', fenced = true) {
    const CodeEngine = window.ZhituCodeBlocks;
    return {
      id: nextComposerBlockId(),
      type,
      value: String(value || ''),
      lang: type === 'code' ? (CodeEngine?.normalizeExplicitLang(lang) || 'java') : undefined,
      fenced: Boolean(fenced),
    };
  }

  function isImeConfirmingEvent(event) {
    if (!event) return false;
    if (event.isComposing || event.keyCode === 229) return true;
    if (composerBlockState.lastCompositionEndAt && Math.abs(event.timeStamp - composerBlockState.lastCompositionEndAt) < 50) {
      return true;
    }
    return false;
  }

  function syncCodeEditorSize(ta, gutterEl) {
    if (!ta) return;
    const lineCount = Math.max(1, String(ta.value || '').split('\n').length);
    if (gutterEl && Number(gutterEl.dataset.lineCount || 0) !== lineCount) {
      gutterEl.dataset.lineCount = String(lineCount);
      gutterEl.textContent = Array.from({ length: lineCount }, (_, idx) => idx + 1).join('\n');
    }
    ta.style.height = '0px';
    const overflowPad = ta.scrollWidth > ta.clientWidth ? 14 : 0;
    const targetH = Math.max(62, ta.scrollHeight + overflowPad);
    ta.style.height = `${targetH}px`;
    if (gutterEl) {
      gutterEl.style.minHeight = `${targetH}px`;
    }
  }

  function syncProseEditorSize(ta) {
    if (!ta) return;
    ta.style.height = '0px';
    const sh = ta.scrollHeight;
    ta.style.overflowY = sh > 140 ? 'auto' : 'hidden';
    ta.style.height = `${Math.max(28, Math.min(140, sh))}px`;
  }

  function normalizeComposerBlocks(rawBlocks) {
    const cleaned = [];
    for (const b of rawBlocks || []) {
      if (!b) continue;
      if (b.type === 'text') {
        const prev = cleaned[cleaned.length - 1];
        if (prev && prev.type === 'text') {
          const joiner = prev.value && b.value ? '\n' : '';
          prev.value = `${prev.value}${joiner}${b.value}`;
        } else {
          cleaned.push(b);
        }
      } else {
        cleaned.push(b);
      }
    }
    while (cleaned.length > 0 && cleaned[0].type === 'text' && !cleaned[0].value.trim()) {
      cleaned.shift();
    }
    const last = cleaned[cleaned.length - 1];
    if (!last || last.type !== 'text') {
      cleaned.push(makeComposerBlock('text', ''));
    }
    return cleaned;
  }

  function renderCodeSuggestPill(candidate = null) {
    composerBlockState.suggestCandidate = candidate;
    if (!state.enabled || state.activeView !== 'chat' || composerBlockState.active || !candidate || !window.ZhituCodeBlocks) {
      els.codeSuggestPill.hidden = true;
      return;
    }
    const langLabel = window.ZhituCodeBlocks.getLanguageLabel(candidate.lang).toUpperCase();
    els.codeSuggestPill.innerHTML = '';

    const dot = document.createElement('span');
    dot.className = 'zt-code-suggest-dot';
    const label = document.createElement('span');
    label.className = 'zt-code-suggest-label';
    label.textContent = `偵測到 ${langLabel} 程式碼`;

    const convertBtn = document.createElement('button');
    convertBtn.type = 'button';
    convertBtn.className = 'zt-code-suggest-btn';
    convertBtn.textContent = '轉為程式碼區塊';
    convertBtn.addEventListener('click', () => convertPlainDraftToCodeBlock(candidate.lang));

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'zt-code-suggest-dismiss';
    dismissBtn.setAttribute('aria-label', '忽略程式碼偵測提示');
    dismissBtn.title = '暫不轉換';
    dismissBtn.textContent = '✕';
    dismissBtn.addEventListener('click', () => {
      composerBlockState.autoDetectDismissed = true;
      renderCodeSuggestPill(null);
    });

    els.codeSuggestPill.append(dot, label, convertBtn, dismissBtn);
    els.codeSuggestPill.hidden = false;
  }

  function syncBlocksToNative() {
    if (!window.ZhituCodeBlocks) return '';
    const serialized = window.ZhituCodeBlocks.serializeBlocks(composerBlockState.blocks);
    els.composerInput.value = serialized;
    return serialized;
  }

  function focusComposerBlock(blockId, caretPos = null) {
    const host = composerBlockState.blocksHostEl;
    if (!host) return;
    const target = host.querySelector(`[data-block-id="${blockId}"]`);
    if (!target) return;
    composerBlockState.lastFocusedBlockId = blockId;
    target.focus();
    const pos = caretPos === null ? target.value.length : Math.max(0, Math.min(caretPos, target.value.length));
    try {
      target.setSelectionRange(pos, pos);
    } catch {
      // ignore
    }
  }

  function deactivateBlockMode(options = {}) {
    const { restoreText = null, focus = false, resetDismissed = false } = options;
    els.composerBox.classList.remove('zt-has-blocks');
    if (composerBlockState.blocksHostEl) {
      composerBlockState.blocksHostEl.remove();
      composerBlockState.blocksHostEl = null;
    }
    els.composerInput.removeAttribute('tabindex');
    els.composerInput.removeAttribute('aria-hidden');
    composerBlockState.active = false;
    composerBlockState.blocks = [];
    composerBlockState.lastFocusedBlockId = null;
    if (resetDismissed) {
      composerBlockState.autoDetectDismissed = false;
    }
    if (restoreText !== null) {
      els.composerInput.value = String(restoreText);
    }
    if (focus) {
      els.composerInput.focus();
    }
  }

  function unwrapCodeBlockToPlain(blockId) {
    const idx = composerBlockState.blocks.findIndex((b) => b.id === blockId);
    if (idx === -1) return;
    const target = composerBlockState.blocks[idx];
    const nextBlocks = composerBlockState.blocks.map((b) =>
      b.id === blockId ? makeComposerBlock('text', target.value) : b,
    );
    const normalized = normalizeComposerBlocks(nextBlocks);
    composerBlockState.autoDetectDismissed = true;

    if (!normalized.some((b) => b.type === 'code')) {
      const plainText = normalized.map((b) => b.value).join('\n').replace(/^\n+|\n+$/g, '');
      deactivateBlockMode({ restoreText: plainText, focus: true });
      return;
    }

    composerBlockState.blocks = normalized;
    renderComposerBlocks();
    syncBlocksToNative();
  }

  function removeCodeBlock(blockId) {
    const idx = composerBlockState.blocks.findIndex((b) => b.id === blockId);
    if (idx === -1) return;
    const remaining = composerBlockState.blocks.filter((b) => b.id !== blockId);
    if (!remaining.some((b) => b.type === 'code')) {
      const plainText = remaining.map((b) => b.value).filter((s) => s.trim()).join('\n\n');
      deactivateBlockMode({ restoreText: plainText, focus: true });
      return;
    }
    composerBlockState.blocks = normalizeComposerBlocks(remaining);
    const focusBlock = composerBlockState.blocks[Math.min(idx, composerBlockState.blocks.length - 1)];
    renderComposerBlocks(focusBlock ? { blockId: focusBlock.id, caretPos: 0 } : null);
    syncBlocksToNative();
  }

  function activateBlockMode(blocks, focusTarget = null) {
    if (!state.enabled) return;
    els.composerInput.setAttribute('tabindex', '-1');
    els.composerInput.setAttribute('aria-hidden', 'true');
    els.composerBox.classList.add('zt-has-blocks');
    composerBlockState.active = true;
    composerBlockState.blocks = normalizeComposerBlocks(blocks);
    renderCodeSuggestPill(null);

    if (!composerBlockState.blocksHostEl || !els.composerBox.contains(composerBlockState.blocksHostEl)) {
      const host = document.createElement('div');
      host.className = 'zt-composer-blocks';
      host.setAttribute('role', 'group');
      host.setAttribute('aria-label', '訊息與程式碼區塊編輯區');
      composerBlockState.blocksHostEl = host;
      els.composerBox.insertBefore(host, els.composerInput);
    }

    renderComposerBlocks(focusTarget);
    syncBlocksToNative();
  }

  function buildBlocksAndFocusFromSegments(segments, caretPos = null) {
    let focusTarget = null;
    const newBlocks = segments.map((seg) => {
      const b =
        seg.type === 'code'
          ? makeComposerBlock('code', seg.code, seg.lang, seg.fenced)
          : makeComposerBlock('text', seg.text);
      if (
        caretPos !== null &&
        typeof seg.contentStart === 'number' &&
        typeof seg.contentEnd === 'number' &&
        caretPos >= seg.contentStart &&
        caretPos <= seg.contentEnd
      ) {
        focusTarget = { blockId: b.id, caretPos: caretPos - seg.contentStart };
      }
      return b;
    });
    if (!focusTarget) {
      const lastBlock = newBlocks[newBlocks.length - 1];
      const lastCode = [...newBlocks].reverse().find((b) => b.type === 'code');
      if (
        lastBlock &&
        lastBlock.type === 'text' &&
        caretPos !== null &&
        caretPos > (segments[segments.length - 1]?.contentStart ?? 0)
      ) {
        focusTarget = { blockId: lastBlock.id, caretPos: lastBlock.value.length };
      } else if (lastCode) {
        focusTarget = { blockId: lastCode.id, caretPos: lastCode.value.length };
      }
    }
    return { newBlocks, focusTarget };
  }

  function spliceSegmentsIntoBlock(blockId, segs, caretPos = null) {
    const idx = composerBlockState.blocks.findIndex((b) => b.id === blockId);
    if (idx === -1) return;
    const { newBlocks, focusTarget } = buildBlocksAndFocusFromSegments(segs, caretPos);
    const nextAll = [
      ...composerBlockState.blocks.slice(0, idx),
      ...newBlocks,
      ...composerBlockState.blocks.slice(idx + 1),
    ];
    composerBlockState.blocks = normalizeComposerBlocks(nextAll);
    renderComposerBlocks(focusTarget);
    syncBlocksToNative();
  }

  function promotePlainTextWithSegments(rawText, caretPos = null, allowUnclosed = false) {
    if (!state.enabled || !window.ZhituCodeBlocks) return false;
    const segs = window.ZhituCodeBlocks.parseMessageToSegments(rawText, {
      autoDetectRawCode: true,
      allowUnclosedTrailingFence: allowUnclosed,
    });
    if (!segs.some((s) => s.type === 'code')) return false;
    const { newBlocks, focusTarget } = buildBlocksAndFocusFromSegments(segs, caretPos);
    activateBlockMode(newBlocks, focusTarget);
    return true;
  }

  function convertPlainDraftToCodeBlock(lang = 'java') {
    const raw = els.composerInput.value || '';
    const caret = els.composerInput.selectionStart ?? raw.length;
    if (promotePlainTextWithSegments(raw, caret, true)) return;
    const codeBlock = makeComposerBlock('code', raw, lang, true);
    activateBlockMode([codeBlock, makeComposerBlock('text', '')], {
      blockId: codeBlock.id,
      caretPos: caret,
    });
  }

  function insertCodeBlockInComposer(lang = 'java') {
    if (!state.enabled || !window.ZhituCodeBlocks) return;
    if (!composerBlockState.active) {
      const prev = els.composerInput.value || '';
      const segs = prev.trim()
        ? window.ZhituCodeBlocks.parseMessageToSegments(prev, {
            autoDetectRawCode: true,
            allowUnclosedTrailingFence: true,
          })
        : [];
      const baseBlocks = segs.map((s) =>
        s.type === 'code' ? makeComposerBlock('code', s.code, s.lang, s.fenced) : makeComposerBlock('text', s.text),
      );
      const newCode = makeComposerBlock('code', '', lang, true);
      baseBlocks.push(newCode, makeComposerBlock('text', ''));
      activateBlockMode(baseBlocks, { blockId: newCode.id, caretPos: 0 });
      return;
    }

    const newCode = makeComposerBlock('code', '', lang, true);
    const focusIdx = composerBlockState.blocks.findIndex(
      (b) => b.id === composerBlockState.lastFocusedBlockId,
    );
    const insertAt = focusIdx >= 0 ? focusIdx + 1 : Math.max(0, composerBlockState.blocks.length - 1);
    const nextBlocks = [
      ...composerBlockState.blocks.slice(0, insertAt),
      newCode,
      ...composerBlockState.blocks.slice(insertAt),
    ];
    composerBlockState.blocks = normalizeComposerBlocks(nextBlocks);
    renderComposerBlocks({ blockId: newCode.id, caretPos: 0 });
    syncBlocksToNative();
  }

  function renderComposerBlocks(focusTarget = null) {
    const host = composerBlockState.blocksHostEl;
    const CodeEngine = window.ZhituCodeBlocks;
    if (!host || !CodeEngine) return;
    host.innerHTML = '';

    const blocks = composerBlockState.blocks;
    blocks.forEach((block, index) => {
      if (block.type === 'code') {
        const card = document.createElement('div');
        card.className = 'zt-cm-code-card';

        const head = document.createElement('div');
        head.className = 'zt-cm-code-head';

        const headLeft = document.createElement('div');
        headLeft.className = 'zt-cm-code-head-left';
        headLeft.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';

        const langSelect = document.createElement('select');
        langSelect.className = 'zt-cm-lang-select';
        langSelect.setAttribute('aria-label', '程式碼區塊語言');
        for (const opt of CodeEngine.SUPPORTED_LANGUAGES) {
          const optionEl = document.createElement('option');
          optionEl.value = opt.id;
          optionEl.textContent = opt.label;
          langSelect.appendChild(optionEl);
        }
        langSelect.value = CodeEngine.SUPPORTED_LANGUAGES.some((o) => o.id === block.lang)
          ? block.lang
          : 'java';
        langSelect.addEventListener('change', (ev) => {
          block.lang = ev.target.value;
          syncBlocksToNative();
        });
        headLeft.appendChild(langSelect);

        const headRight = document.createElement('div');
        headRight.className = 'zt-cm-code-head-right';

        const hintSpan = document.createElement('span');
        hintSpan.className = 'zt-cm-hint';
        hintSpan.textContent = 'Enter 換行 · Tab 縮排 · Ctrl+Enter 送出';

        const unwrapBtn = document.createElement('button');
        unwrapBtn.type = 'button';
        unwrapBtn.className = 'zt-cm-head-btn';
        unwrapBtn.title = '將此程式碼區塊轉回純文字';
        unwrapBtn.textContent = '轉純文字';
        unwrapBtn.addEventListener('click', () => unwrapCodeBlockToPlain(block.id));

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'zt-cm-head-btn is-danger';
        removeBtn.setAttribute('aria-label', '移除程式碼區塊');
        removeBtn.title = '移除程式碼區塊';
        removeBtn.textContent = '✕';
        removeBtn.addEventListener('click', () => removeCodeBlock(block.id));

        headRight.append(hintSpan, unwrapBtn, removeBtn);
        head.append(headLeft, headRight);

        const body = document.createElement('div');
        body.className = 'zt-cm-code-body';

        const gutterEl = document.createElement('div');
        gutterEl.className = 'zt-cm-code-gutter';
        gutterEl.setAttribute('aria-hidden', 'true');

        const codeTa = document.createElement('textarea');
        codeTa.className = 'zt-cm-code';
        codeTa.dataset.blockId = block.id;
        codeTa.rows = 3;
        codeTa.wrap = 'off';
        codeTa.spellcheck = false;
        codeTa.placeholder = '在此貼上或輸入程式碼（Tab 縮排、Enter 換行、Ctrl+Enter 送出）…';
        codeTa.setAttribute('aria-label', `${CodeEngine.getLanguageLabel(block.lang)} 程式碼編輯區`);
        codeTa.value = block.value;

        codeTa.addEventListener('focus', () => {
          composerBlockState.lastFocusedBlockId = block.id;
        });
        codeTa.addEventListener('compositionend', (ev) => {
          composerBlockState.lastCompositionEndAt = ev.timeStamp;
        });
        codeTa.addEventListener('input', () => {
          block.value = codeTa.value;
          syncCodeEditorSize(codeTa, gutterEl);
          syncBlocksToNative();
        });
        codeTa.addEventListener('keydown', (ev) => {
          ev.stopPropagation();
          if (isImeConfirmingEvent(ev)) return;

          if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) {
            ev.preventDefault();
            sendMessage();
            return;
          }

          if (ev.key === 'Tab' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
            ev.preventDefault();
            const val = codeTa.value;
            const start = codeTa.selectionStart;
            const end = codeTa.selectionEnd;

            if (start === end && !ev.shiftKey) {
              codeTa.setRangeText('    ', start, end, 'end');
            } else {
              const lineStart = val.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
              const lineEndIdx = val.indexOf('\n', end);
              const blockEnd = lineEndIdx === -1 ? val.length : lineEndIdx;
              const selectedSlice = val.slice(lineStart, blockEnd);
              const lines = selectedSlice.split('\n');
              let firstDelta = 0;
              let totalDelta = 0;
              const nextLines = lines.map((ln, li) => {
                if (ev.shiftKey) {
                  const rm = ln.match(/^( {1,4}|\t)/);
                  const delta = rm ? rm[1].length : 0;
                  if (li === 0) firstDelta = -delta;
                  totalDelta -= delta;
                  return ln.slice(delta);
                }
                if (li === 0) firstDelta = 4;
                totalDelta += 4;
                return `    ${ln}`;
              });
              codeTa.setRangeText(nextLines.join('\n'), lineStart, blockEnd, 'select');
              const nextStart = Math.max(lineStart, start + firstDelta);
              const nextEnd = Math.max(nextStart, end + totalDelta);
              codeTa.setSelectionRange(nextStart, nextEnd);
            }
            block.value = codeTa.value;
            syncCodeEditorSize(codeTa, gutterEl);
            syncBlocksToNative();
            return;
          }

          if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
            ev.preventDefault();
            const val = codeTa.value;
            const start = codeTa.selectionStart;
            const end = codeTa.selectionEnd;
            const lineStart = val.lastIndexOf('\n', start - 1) + 1;
            const lineBefore = val.slice(lineStart, start);
            const lineAfterIdx = val.indexOf('\n', end);
            const lineAfter = val.slice(end, lineAfterIdx === -1 ? val.length : lineAfterIdx);

            if (!ev.shiftKey && /^\s*```\s*$/.test(lineBefore) && !lineAfter.trim()) {
              const stripped = (val.slice(0, lineStart).replace(/\n$/, '') + val.slice(end)).replace(/\n+$/, '');
              block.value = stripped;
              codeTa.value = stripped;
              syncCodeEditorSize(codeTa, gutterEl);
              syncBlocksToNative();
              const nextBlock = composerBlockState.blocks[index + 1];
              if (nextBlock) focusComposerBlock(nextBlock.id, 0);
              return;
            }

            const baseIndent = (lineBefore.match(/^([ \t]*)/) || ['', ''])[1];
            const trimmedBefore = lineBefore.trimEnd();
            const shouldExtraIndent =
              trimmedBefore.endsWith('{') || (block.lang === 'python' && trimmedBefore.endsWith(':'));
            const extra = shouldExtraIndent ? '    ' : '';
            const charAfter = val.slice(end, end + 1);
            if (shouldExtraIndent && charAfter === '}') {
              const insertStr = `\n${baseIndent}${extra}\n${baseIndent}`;
              codeTa.setRangeText(insertStr, start, end, 'end');
              const midPos = start + 1 + baseIndent.length + extra.length;
              codeTa.setSelectionRange(midPos, midPos);
            } else {
              codeTa.setRangeText(`\n${baseIndent}${extra}`, start, end, 'end');
            }
            block.value = codeTa.value;
            syncCodeEditorSize(codeTa, gutterEl);
            syncBlocksToNative();
            return;
          }

          if (ev.key === 'Backspace' && codeTa.value === '') {
            ev.preventDefault();
            removeCodeBlock(block.id);
            return;
          }

          if (ev.key === 'ArrowDown' && codeTa.selectionStart === codeTa.value.length && codeTa.selectionEnd === codeTa.value.length) {
            const nextBlock = composerBlockState.blocks[index + 1];
            if (nextBlock) {
              ev.preventDefault();
              focusComposerBlock(nextBlock.id, 0);
            }
          } else if (ev.key === 'ArrowUp' && codeTa.selectionStart === 0 && codeTa.selectionEnd === 0) {
            const prevBlock = composerBlockState.blocks[index - 1];
            if (prevBlock) {
              ev.preventDefault();
              focusComposerBlock(prevBlock.id, prevBlock.value.length);
            }
          }
        });

        body.append(gutterEl, codeTa);
        card.append(head, body);
        host.appendChild(card);
        requestAnimationFrame(() => syncCodeEditorSize(codeTa, gutterEl));
      } else {
        const isLast = index === blocks.length - 1;
        const proseTa = document.createElement('textarea');
        proseTa.className = 'zt-cm-prose';
        proseTa.dataset.blockId = block.id;
        proseTa.rows = 1;
        proseTa.placeholder = isLast ? '補充說明或提問（Enter 送出，Shift+Enter 換行）…' : '前導說明文字…';
        proseTa.setAttribute('aria-label', isLast ? '補充說明或提問輸入框' : '前導說明文字輸入框');
        proseTa.value = block.value;

        proseTa.addEventListener('focus', () => {
          composerBlockState.lastFocusedBlockId = block.id;
        });
        proseTa.addEventListener('compositionend', (ev) => {
          composerBlockState.lastCompositionEndAt = ev.timeStamp;
        });
        proseTa.addEventListener('paste', (ev) => {
          if (composerBlockState.autoDetectDismissed) return;
          const clip = ev.clipboardData?.getData('text/plain') || '';
          if (!clip) return;
          composerBlockState.pendingPaste = {
            blockId: block.id,
            expectedCaret: (proseTa.selectionStart ?? 0) + clip.length,
            at: Date.now(),
          };
        });
        proseTa.addEventListener('input', (ev) => {
          block.value = proseTa.value;
          syncProseEditorSize(proseTa);
          const pasteInfo = composerBlockState.pendingPaste;
          composerBlockState.pendingPaste = null;
          const fromPaste = Boolean(
            pasteInfo && pasteInfo.blockId === block.id && Date.now() - pasteInfo.at < 250,
          );
          if (!ev.isComposing && !composerBlockState.autoDetectDismissed) {
            const segs = CodeEngine.parseMessageToSegments(block.value, {
              autoDetectRawCode: true,
              allowUnclosedTrailingFence: fromPaste,
            });
            if (segs.some((s) => s.type === 'code')) {
              const caretPos = fromPaste ? pasteInfo.expectedCaret : proseTa.selectionStart;
              spliceSegmentsIntoBlock(block.id, segs, caretPos);
              return;
            }
          }
          syncBlocksToNative();
        });
        proseTa.addEventListener('blur', () => {
          if (!isLast && !block.value.trim()) {
            composerBlockState.blocks = normalizeComposerBlocks(
              composerBlockState.blocks.filter((b) => b.id !== block.id),
            );
            renderComposerBlocks();
            syncBlocksToNative();
          }
        });
        proseTa.addEventListener('keydown', (ev) => {
          ev.stopPropagation();
          if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) {
            ev.preventDefault();
            sendMessage();
            return;
          }
          if (ev.key === 'Enter' && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
            if (isImeConfirmingEvent(ev)) return;
            const before = proseTa.value.slice(0, proseTa.selectionStart);
            const openFence = CodeEngine.detectOpenFenceLine(before);
            if (openFence) {
              ev.preventDefault();
              const after = proseTa.value.slice(proseTa.selectionEnd).replace(/^\n+/, '');
              const replacement = [];
              if (openFence.prefixText.trim()) {
                replacement.push(makeComposerBlock('text', openFence.prefixText));
              }
              const newCode = makeComposerBlock('code', '', openFence.lang, true);
              replacement.push(newCode);
              if (after.trim() || index === blocks.length - 1) {
                replacement.push(makeComposerBlock('text', after));
              }
              const nextAll = [
                ...composerBlockState.blocks.slice(0, index),
                ...replacement,
                ...composerBlockState.blocks.slice(index + 1),
              ];
              composerBlockState.blocks = normalizeComposerBlocks(nextAll);
              renderComposerBlocks({ blockId: newCode.id, caretPos: 0 });
              syncBlocksToNative();
              return;
            }
            if (!ev.shiftKey) {
              ev.preventDefault();
              sendMessage();
              return;
            }
          }
          if (ev.key === 'ArrowUp' && proseTa.selectionStart === 0 && proseTa.selectionEnd === 0) {
            const prevBlock = composerBlockState.blocks[index - 1];
            if (prevBlock) {
              ev.preventDefault();
              focusComposerBlock(prevBlock.id, prevBlock.value.length);
            }
          } else if (
            ev.key === 'ArrowDown' &&
            proseTa.selectionStart === proseTa.value.length &&
            proseTa.selectionEnd === proseTa.value.length
          ) {
            const nextBlock = composerBlockState.blocks[index + 1];
            if (nextBlock) {
              ev.preventDefault();
              focusComposerBlock(nextBlock.id, 0);
            }
          }
        });

        host.appendChild(proseTa);
        requestAnimationFrame(() => syncProseEditorSize(proseTa));
      }
    });

    if (focusTarget && focusTarget.blockId) {
      focusComposerBlock(focusTarget.blockId, focusTarget.caretPos ?? null);
    }
  }

  function selectTopic(topicId) {
    if (composerBlockState.active) {
      deactivateBlockMode({ restoreText: '', focus: false, resetDismissed: true });
    } else {
      els.composerInput.value = '';
      composerBlockState.autoDetectDismissed = false;
      renderCodeSuggestPill(null);
    }
    state.activeTopicId = topicId;
    pushApiLog('GET', `/chat/topic?id=${topicId}`, Math.floor(85 + Math.random() * 90));
    renderAll();
  }

  function switchView(viewName) {
    state.activeView = viewName;
    $$('.zt-nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
    $$('.zt-view').forEach((sec) => {
      sec.classList.toggle('is-active', sec.id === `view-${viewName}`);
    });
    if (viewName === 'map') renderCourseMap();
  }

  function generateTutorReply(topic, userText) {
    const lower = userText.toLowerCase();
    const hasCodeFence = /```/.test(userText);
    let core = '';
    if (lower.includes('複雜度') || lower.includes('complexity')) {
      core = '這個作法只需線性掃描一次，時間複雜度是 `O(n)`；輔助空間僅使用額外暫存結構，空間複雜度最多 `O(n)`。';
    } else if (lower.includes('邊界') || lower.includes('edge')) {
      core = '建議優先驗證三個邊界情況：空陣列或長度為 `1`、輸入含重複或負數、以及結果剛好落在最後兩個元素時索引是否正確。';
    } else if (hasCodeFence && /plusone|digits|carry/i.test(userText)) {
      core = '這段 `plusOne` 由陣列尾端往前判斷進位很直覺！當 `digits[i] < 9` 時直接加一並 `return digits` 就能提早結束；若迴圈跑完代表全為 `9`，最後再建一個長度 `n + 1` 且 `res[0] = 1` 的陣列即可。';
    } else if (hasCodeFence) {
      core = '程式碼結構已經很清楚！你可以先用一組最小邊界測資手算追蹤迴圈索引與條件分支，確認沒有多算或漏判最後一個元素。';
    } else if (topic.num === 66) {
      core = '做 `Plus One` 時記得從陣列尾端往前處理進位：遇到 `9` 歸零繼續進位；若整排都是 `9`（例如 `[9, 9]`），最後要回傳一個長度 `n + 1` 且首位為 `1` 的新陣列。';
    } else {
      core = `收到！針對 **${topic.title}** 這段想法方向不錯，建議先用手算跑過一組含邊界條件的小測資，確認每次迴圈不變量都成立。`;
    }

    if (state.persona === 'concise') {
      return `• 重點確認：邏輯主軸正確\n• 下一步：檢查迴圈邊界與 null/空值條件\n• ${core}`;
    }
    if (state.persona === 'metaphor') {
      return `可以把資料結構想像成一本貼好索引標籤的通訊錄：邊找邊記，不用每次都從第一頁重翻。\n\n${core}`;
    }
    if (state.persona === 'strict') {
      return `[除錯檢查] 先別急著交卷：你的條件判斷如果遇到極值或重複元素會怎麼走？${core}`;
    }
    return core;
  }

  function sendMessage(customText) {
    let raw = '';
    if (customText !== undefined) {
      raw = String(customText).trim();
    } else if (composerBlockState.active && window.ZhituCodeBlocks) {
      raw = window.ZhituCodeBlocks.serializeBlocks(composerBlockState.blocks).trim();
    } else {
      raw = els.composerInput.value.trim();
    }
    if (!raw) return;

    const topic = getActiveTopic();
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    topic.messages.push({ role: 'student', time, text: raw });
    if (topic.stage === 'not_started') topic.stage = 'coding';

    if (customText === undefined) {
      composerBlockState.autoDetectDismissed = false;
      renderCodeSuggestPill(null);
      if (composerBlockState.active) {
        deactivateBlockMode({ restoreText: '', focus: true, resetDismissed: true });
      } else {
        els.composerInput.value = '';
      }
    }

    state.quota = Math.max(0, state.quota - 1);
    const delay = Math.floor(260 + Math.random() * 240);
    pushApiLog('POST', '/chat/message', delay);
    renderAll(true);

    window.setTimeout(() => {
      topic.messages.push({
        role: 'ai',
        time,
        text: generateTutorReply(topic, raw),
      });
      renderAll(true);
    }, delay);
  }

  function openNewTopicModal(prefillTitle = '') {
    const dialog = $('#new-topic-dialog');
    const input = $('#new-topic-input');
    const promptInput = $('#new-topic-prompt');
    const chipsBox = $('#dialog-unstarted-chips');

    input.value = prefillTitle;
    promptInput.value = '';

    const unstarted = WEEKS[0].problems.filter((p) => !state.topics.some((t) => t.num === p.num));
    chipsBox.innerHTML = unstarted.length
      ? unstarted
          .map((p) => `<button type="button" data-pick="${p.num}. ${escapeHtml(p.title)}">#${p.num} ${escapeHtml(p.title)}</button>`)
          .join('')
      : '<span style="font-size:11.5px;color:var(--zt-text-faint)">本週題目已全數建立！可直接輸入自訂討論名稱。</span>';

    chipsBox.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.pick ?? '';
      });
    });

    dialog.showModal();
  }

  function createTopicFromModal(titleRaw, promptRaw) {
    const title = titleRaw.trim();
    if (!title) return;

    const match = title.match(/^(\d+)\./);
    const num = match ? Number.parseInt(match[1], 10) : null;
    const newId = `t-${Date.now()}`;

    state.topics.push({
      id: newId,
      num,
      title,
      stage: promptRaw.trim() ? 'understanding' : 'not_started',
      summary: `剛建立「${title}」討論，待釐清題意與解題思路。`,
      messages: [
        {
          role: 'ai',
          time: '剛剛',
          text: `已為你開啟 **${title}** 工作區！想先從題意理解、手動推演還是檢查 Java 程式碼開始？`,
        },
      ],
    });

    state.activeTopicId = newId;
    pushApiLog('POST', '/chat/topics', 164);
    renderAll();

    if (promptRaw.trim()) {
      sendMessage(promptRaw.trim());
    }
  }

  function renderAll(scrollToBottom = false) {
    syncRootAttributes();
    renderSidebarWeeks();
    renderTopbarsAndChips();
    renderChatStream(scrollToBottom);
    renderHud();
  }

  function applyMode(nextMode) {
    if (state.mode === nextMode) return;
    state.mode = nextMode;
    state.enabled = nextMode === 'human';
    if (nextMode === 'ai') {
      state.activeView = 'chat';
      $$('.zt-view').forEach((v) => v.classList.toggle('is-active', v.id === 'view-chat'));
      $$('.zt-nav-item[data-view]').forEach((b) => b.classList.toggle('is-active', b.dataset.view === 'chat'));
    }
    if (!state.enabled) {
      renderCodeSuggestPill(null);
      if (composerBlockState.active && window.ZhituCodeBlocks) {
        const serialized = window.ZhituCodeBlocks.serializeBlocks(composerBlockState.blocks);
        deactivateBlockMode({ restoreText: serialized, focus: false });
      }
    } else if (!composerBlockState.autoDetectDismissed && els.composerInput.value.trim()) {
      promotePlainTextWithSegments(els.composerInput.value, els.composerInput.value.length, true);
    }
    renderAll();
  }

  function applyExtensionToggle(nextEnabled) {
    applyMode(nextEnabled ? 'human' : 'off');
  }

  // Event Bindings
  els.extSwitch.addEventListener('click', () => {
    const next = state.mode === 'off' ? 'human' : state.mode === 'human' ? 'ai' : 'off';
    applyMode(next);
    showToast(
      next === 'human'
        ? '已切換至正常人模式（Zhitu Studio）'
        : next === 'ai'
          ? '已切換至 AI 專用極簡模式'
          : '已停用套件，顯示原版知途畫面',
    );
  });

  $$('.zt-ext-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetMode = btn.dataset.extState;
      if (targetMode === 'human' || targetMode === 'ai' || targetMode === 'off') {
        applyMode(targetMode);
      }
    });
  });

  $('#btn-ai-focus')?.addEventListener('click', () => {
    state.aiFocusRecent = !state.aiFocusRecent;
    renderAll();
  });

  $('#btn-topbar-ai-mode')?.addEventListener('click', () => {
    applyMode('ai');
    showToast('已切換至 AI 專用極簡模式');
  });

  $('#btn-ai-exit')?.addEventListener('click', () => {
    applyMode('human');
    showToast('已切回正常人模式');
  });

  $('#btn-native-open-new')?.addEventListener('click', () => openNewTopicModal());
  $('#btn-native-export')?.addEventListener('click', () => $('#btn-export-chat')?.click());

  $$('.zt-swatch, .zt-setting-swatches button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.accent = btn.dataset.accent ?? 'iris';
      syncRootAttributes();
    });
  });

  const toggleTheme = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    syncRootAttributes();
  };
  els.extThemeBtn.addEventListener('click', toggleTheme);
  $('#btn-theme-toggle').addEventListener('click', toggleTheme);

  $$('#settings-theme-group button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.setTheme ?? 'dark';
      syncRootAttributes();
    });
  });

  $$('.zt-nav-item[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view ?? 'chat'));
  });

  $('#btn-resume-last').addEventListener('click', () => switchView('chat'));

  els.btnToggleLocked.addEventListener('click', () => {
    state.collapseLocked = !state.collapseLocked;
    renderSidebarWeeks();
    syncRootAttributes();
  });

  $('#set-collapse-locked').addEventListener('change', (ev) => {
    state.collapseLocked = ev.target.checked;
    renderSidebarWeeks();
  });

  const toggleSidebar = () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    syncRootAttributes();
  };
  $('#btn-sidebar-collapse').addEventListener('click', toggleSidebar);
  $('#btn-sidebar-expand').addEventListener('click', toggleSidebar);
  $('#set-sidebar-collapsed').addEventListener('change', (ev) => {
    state.sidebarCollapsed = ev.target.checked;
    syncRootAttributes();
  });

  $$('#settings-persona-group button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.persona = btn.dataset.persona ?? 'none';
      $$('#settings-persona-group button').forEach((b) =>
        b.classList.toggle('is-active', b === btn),
      );
      showToast('已更新 AI 助教說話風格');
    });
  });

  // Popovers
  $('#btn-topic-picker').addEventListener('click', (ev) => {
    ev.stopPropagation();
    const open = els.topicDropdown.hidden;
    els.stagePopover.hidden = true;
    els.plusMenu.hidden = true;
    els.topicDropdown.hidden = !open;
    if (open) {
      els.topicSearchInput.focus();
    }
  });

  els.topicSearchInput.addEventListener('input', (ev) => {
    state.dropdownQuery = ev.target.value;
    renderDropdownList();
  });

  $('#btn-stage-pill').addEventListener('click', (ev) => {
    ev.stopPropagation();
    els.topicDropdown.hidden = true;
    els.plusMenu.hidden = true;
    els.stagePopover.hidden = !els.stagePopover.hidden;
  });

  $('#btn-week-pill').addEventListener('click', () => switchView('map'));

  $('#btn-composer-plus').addEventListener('click', (ev) => {
    ev.stopPropagation();
    els.topicDropdown.hidden = true;
    els.stagePopover.hidden = true;
    els.plusMenu.hidden = !els.plusMenu.hidden;
  });

  $$('#plus-menu .zt-menu-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.insert;
      els.plusMenu.hidden = true;
      if (action === 'code-block') {
        insertCodeBlockInComposer('java');
        return;
      }
      if (action === 'demo-java-paste') {
        const sampleDraft = [
          '老師，這段寫法有漏掉全部都是 9 的進位情況嗎？',
          'public int[] plusOne(int[] digits) {',
          '    for (int i = digits.length - 1; i >= 0; i--) {',
          '        if (digits[i] < 9) {',
          '            digits[i]++;',
          '            return digits;',
          '        }',
          '        digits[i] = 0;',
          '    }',
          '    int[] res = new int[digits.length + 1];',
          '    res[0] = 1;',
          '    return res;',
          '}',
        ].join('\n');
        composerBlockState.autoDetectDismissed = false;
        if (!promotePlainTextWithSegments(sampleDraft, sampleDraft.length, true)) {
          els.composerInput.value = sampleDraft;
          els.composerInput.focus();
        }
        showToast('已自動將貼上的 Java 程式碼轉為智慧區塊');
        return;
      }
      if (action === 'edge-check') {
        const msg = '這題我寫完了，可以幫我檢查還有沒有漏掉的邊界條件嗎？';
        if (composerBlockState.active) {
          const last = composerBlockState.blocks[composerBlockState.blocks.length - 1];
          if (last && last.type === 'text') {
            last.value = msg;
            renderComposerBlocks({ blockId: last.id, caretPos: msg.length });
            syncBlocksToNative();
            return;
          }
        }
        els.composerInput.value = msg;
      } else if (action === 'complexity') {
        const msg = '想確認這個作法的時間複雜度與空間複雜度是否達到最佳？';
        if (composerBlockState.active) {
          const last = composerBlockState.blocks[composerBlockState.blocks.length - 1];
          if (last && last.type === 'text') {
            last.value = msg;
            renderComposerBlocks({ blockId: last.id, caretPos: msg.length });
            syncBlocksToNative();
            return;
          }
        }
        els.composerInput.value = msg;
      }
      els.composerInput.focus();
    });
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.zt-topic-picker-wrap')) els.topicDropdown.hidden = true;
    if (!ev.target.closest('.zt-stage-wrap')) els.stagePopover.hidden = true;
    if (!ev.target.closest('.zt-attach-wrap')) els.plusMenu.hidden = true;
  });

  // Native Mode Controls
  $('#btn-native-config').addEventListener('click', () => {
    els.nativeDrawer.hidden = !els.nativeDrawer.hidden;
  });
  els.nativeSelect.addEventListener('change', (ev) => selectTopic(ev.target.value));
  $('#btn-native-create').addEventListener('click', () => {
    createTopicFromModal(els.nativeNewInput.value, '');
    els.nativeNewInput.value = '';
    els.nativeDrawer.hidden = true;
  });
  $('#btn-native-attach').addEventListener('click', () => showToast('原版介面測試：附加圖片按鈕'));

  // API HUD
  els.btnApiHud.addEventListener('click', () => {
    state.hudOpen = !state.hudOpen;
    renderHud();
  });
  $('#btn-hud-close').addEventListener('click', () => {
    state.hudOpen = false;
    renderHud();
  });
  $$('.zt-api-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.hudTab = tab.dataset.hudTab ?? 'diag';
      $$('.zt-api-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
      renderHud();
    });
  });

  // Dialogs
  $('#btn-new-topic').addEventListener('click', () => openNewTopicModal());
  $$('#dialog-starter-prompts button').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#new-topic-prompt').value = btn.dataset.starter ?? '';
    });
  });
  $('#btn-confirm-new-topic').addEventListener('click', () => {
    const title = $('#new-topic-input').value;
    const prompt = $('#new-topic-prompt').value;
    if (!title.trim()) {
      showToast('請輸入題目名稱');
      return;
    }
    createTopicFromModal(title, prompt);
    $('#new-topic-dialog').close();
  });

  $('#btn-export-chat').addEventListener('click', () => {
    const topic = getActiveTopic();
    const md = [
      `# ${topic.title}`,
      '',
      topic.messages
        .map((m) => {
          const who = m.role === 'student' ? '### 學生' : '### 知途 AI';
          const code = m.code ? `\n\n\`\`\`${m.code.lang}\n${m.code.content}\n\`\`\`` : '';
          return `${who} (${m.time})\n\n${m.text}${code}`;
        })
        .join('\n\n---\n\n'),
    ].join('\n');
    $('#export-preview-code').textContent = md;
    $('#export-dialog').showModal();
  });

  $('#btn-copy-export').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('#export-preview-code').textContent ?? '');
    } catch {
      // Ignore sandboxed clipboard error
    }
    showToast('已複製 Markdown 筆記');
  });

  $('#btn-shortcuts').addEventListener('click', () => $('#shortcuts-dialog').showModal());
  $$('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeDialog ?? '');
      if (target && typeof target.close === 'function') target.close();
    });
  });

  // Composer Send, Smart Code Detection & Shortcuts
  $('#btn-send').addEventListener('click', () => sendMessage());
  els.composerInput.addEventListener('compositionend', (ev) => {
    composerBlockState.lastCompositionEndAt = ev.timeStamp;
  });
  els.composerInput.addEventListener('paste', (ev) => {
    if (!state.enabled || composerBlockState.active || composerBlockState.autoDetectDismissed) return;
    const clip = ev.clipboardData?.getData('text/plain') || '';
    if (!clip) return;
    composerBlockState.pendingPaste = {
      expectedCaret: (els.composerInput.selectionStart ?? 0) + clip.length,
      at: Date.now(),
    };
  });
  els.composerInput.addEventListener('input', (ev) => {
    if (!state.enabled || composerBlockState.active || !window.ZhituCodeBlocks) return;
    const val = els.composerInput.value || '';
    if (!val.trim()) {
      composerBlockState.autoDetectDismissed = false;
      renderCodeSuggestPill(null);
      return;
    }
    const pasteInfo = composerBlockState.pendingPaste;
    composerBlockState.pendingPaste = null;
    const fromPaste = Boolean(pasteInfo && Date.now() - pasteInfo.at < 250);
    if (!ev.isComposing && !composerBlockState.autoDetectDismissed) {
      const caret = fromPaste ? pasteInfo.expectedCaret : (els.composerInput.selectionStart ?? val.length);
      if (promotePlainTextWithSegments(val, caret, fromPaste)) {
        return;
      }
      const cand = window.ZhituCodeBlocks.detectSingleLineCodeCandidate(val);
      renderCodeSuggestPill(cand);
    }
  });
  els.composerInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      if (isImeConfirmingEvent(ev)) return;
      if (state.enabled && !composerBlockState.active && window.ZhituCodeBlocks) {
        const val = els.composerInput.value || '';
        const selStart = els.composerInput.selectionStart ?? val.length;
        const selEnd = els.composerInput.selectionEnd ?? selStart;
        const openFence = window.ZhituCodeBlocks.detectOpenFenceLine(val.slice(0, selStart));
        if (openFence) {
          ev.preventDefault();
          const after = val.slice(selEnd).replace(/^\n+/, '');
          const blocks = [];
          if (openFence.prefixText.trim()) {
            blocks.push(makeComposerBlock('text', openFence.prefixText));
          }
          const codeBlock = makeComposerBlock('code', '', openFence.lang, true);
          blocks.push(codeBlock, makeComposerBlock('text', after));
          activateBlockMode(blocks, { blockId: codeBlock.id, caretPos: 0 });
          return;
        }
      }
      ev.preventDefault();
      sendMessage();
    }
  });
  $('#btn-logout-demo').addEventListener('click', () => showToast('展示沙盒模式：登出功能已鎖定'));

  document.addEventListener('keydown', (ev) => {
    const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName ?? '');
    if (ev.key === 'Escape') {
      els.topicDropdown.hidden = true;
      els.stagePopover.hidden = true;
      els.plusMenu.hidden = true;
      if (inField) document.activeElement.blur();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      els.topicDropdown.hidden = false;
      els.topicSearchInput.focus();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'b') {
      ev.preventDefault();
      toggleSidebar();
      return;
    }
    if (ev.altKey && ev.key.toLowerCase() === 'd') {
      ev.preventDefault();
      toggleTheme();
      return;
    }
    if (ev.altKey && ev.key.toLowerCase() === 'n') {
      ev.preventDefault();
      openNewTopicModal();
      return;
    }
    if (ev.altKey && ev.key === '`') {
      ev.preventDefault();
      state.hudOpen = !state.hudOpen;
      renderHud();
      return;
    }
    if (!inField && ev.key === '/') {
      ev.preventDefault();
      if (composerBlockState.active && composerBlockState.blocks.length > 0) {
        const targetId =
          composerBlockState.lastFocusedBlockId ||
          composerBlockState.blocks[composerBlockState.blocks.length - 1].id;
        focusComposerBlock(targetId);
      } else {
        els.composerInput.focus();
      }
    } else if (!inField && ev.key === '?') {
      ev.preventDefault();
      $('#shortcuts-dialog').showModal();
    }
  });

  renderAll();
})();

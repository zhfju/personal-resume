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
    { id: 'w6', label: '第 6 週', numsText: '1768/1822/1844/728/1184', locked: true, problems: [] },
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
    composerInput: $('#composer-input'),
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

  function highlightJava(code) {
    const tokens = [];
    let out = escapeHtml(code);
    out = out.replace(/(\/\/[^\n]*)/g, (m) => {
      const id = tokens.push(`<span class="tok-cmt">${m}</span>`) - 1;
      return `\u0000${id}\u0000`;
    });
    out = out.replace(/(&quot;[^&]*?&quot;)/g, (m) => {
      const id = tokens.push(`<span class="tok-str">${m}</span>`) - 1;
      return `\u0000${id}\u0000`;
    });
    out = out.replace(
      /\b(class|public|private|static|int|boolean|void|for|while|if|else|return|new)\b/g,
      '<span class="tok-kw">$1</span>',
    );
    out = out.replace(
      /\b(Map|HashMap|Integer|String|Solution)\b/g,
      '<span class="tok-type">$1</span>',
    );
    out = out.replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
    return out.replace(/\u0000(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] ?? '');
  }

  function formatRichText(text) {
    return text
      .split('\n\n')
      .map((para) => {
        const html = escapeHtml(para).replace(/`([^`]+)`/g, '<code class="zt-inline-code">$1</code>');
        return `<p>${html.replace(/\n/g, '<br>')}</p>`;
      })
      .join('');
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
    rootEl.setAttribute('data-zt-active', state.enabled ? '1' : '0');
    rootEl.setAttribute('data-zt-theme', state.theme);
    rootEl.setAttribute('data-zt-accent', state.accent);
    rootEl.setAttribute('data-zt-sidebar-collapsed', state.sidebarCollapsed ? '1' : '0');

    els.extSwitch.setAttribute('aria-checked', state.enabled ? 'true' : 'false');
    els.extSwitchLabel.textContent = state.enabled ? '重構套件：已開啟' : '重構套件：已關閉（原版）';
    els.extControls.classList.toggle('is-disabled', !state.enabled);

    $$('.zt-ext-pill').forEach((btn) => {
      const want = btn.dataset.extState === 'on';
      btn.classList.toggle('is-active', want === state.enabled);
    });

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
    els.chatStream.innerHTML = '';

    for (const msg of topic.messages) {
      const row = document.createElement('div');
      row.className = `zt-msg-row ${msg.role === 'student' ? 'is-user' : 'is-ai'}`;

      const avatar = document.createElement('div');
      avatar.className = 'zt-avatar';
      avatar.textContent = msg.role === 'student' ? 'Z' : 'AI';

      const bubble = document.createElement('div');
      bubble.className = 'zt-bubble';
      bubble.innerHTML = formatRichText(msg.text);

      if (msg.code) {
        const block = document.createElement('div');
        block.className = 'zt-code-block';
        block.innerHTML = `
          <div class="zt-code-head">
            <span>${escapeHtml(msg.code.lang)}</span>
            <button type="button" class="zt-code-copy">複製</button>
          </div>
          <pre class="zt-code-pre"><code>${highlightJava(msg.code.content)}</code></pre>
        `;
        block.querySelector('.zt-code-copy').addEventListener('click', async (ev) => {
          const btn = ev.currentTarget;
          try {
            await navigator.clipboard.writeText(msg.code.content);
          } catch {
            // Clipboard may be restricted inside nested contexts
          }
          btn.textContent = '已複製 ✓';
          showToast('程式碼已複製到剪貼簿');
          window.setTimeout(() => {
            btn.textContent = '複製';
          }, 1400);
        });
        bubble.appendChild(block);
      }

      const time = document.createElement('div');
      time.className = 'zt-msg-time';
      time.textContent = msg.time;
      bubble.appendChild(time);

      row.appendChild(avatar);
      row.appendChild(bubble);
      els.chatStream.appendChild(row);
    }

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

  function selectTopic(topicId) {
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
    let core = '';
    if (lower.includes('複雜度') || lower.includes('complexity')) {
      core = '這個作法只需線性掃描一次，時間複雜度是 `O(n)`；輔助空間僅使用額外暫存結構，空間複雜度最多 `O(n)`。';
    } else if (lower.includes('邊界') || lower.includes('edge')) {
      core = '建議優先驗證三個邊界情況：空陣列或長度為 `1`、輸入含重複或負數、以及結果剛好落在最後兩個元素時索引是否正確。';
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
    const raw = (customText ?? els.composerInput.value).trim();
    if (!raw) return;

    const topic = getActiveTopic();
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    topic.messages.push({ role: 'student', time, text: raw });
    if (topic.stage === 'not_started') topic.stage = 'coding';

    if (!customText) {
      els.composerInput.value = '';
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

  // Event Bindings
  els.extSwitch.addEventListener('click', () => {
    state.enabled = !state.enabled;
    renderAll();
    showToast(state.enabled ? '已開啟 Zhitu Studio 重構套件' : '已切換回原版知途畫面');
  });

  $$('.zt-ext-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.extState === 'on';
      if (state.enabled !== next) {
        state.enabled = next;
        renderAll();
      }
    });
  });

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
      if (action === 'java-template') {
        els.composerInput.value = '請幫我看這段 Java 寫法有沒有可以優化的地方？';
      } else if (action === 'edge-check') {
        els.composerInput.value = '這題我寫完了，可以幫我檢查還有沒有漏掉的邊界條件嗎？';
      } else if (action === 'complexity') {
        els.composerInput.value = '想確認這個作法的時間複雜度與空間複雜度是否達到最佳？';
      }
      els.plusMenu.hidden = true;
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

  // Composer Send & Shortcuts
  $('#btn-send').addEventListener('click', () => sendMessage());
  els.composerInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      sendMessage();
    }
  });
  $('#btn-voice-sim').addEventListener('click', () => showToast('完整保留外部語音輸入腳本按鈕位置'));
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
      els.composerInput.focus();
    } else if (!inField && ev.key === '?') {
      ev.preventDefault();
      $('#shortcuts-dialog').showModal();
    }
  });

  renderAll();
})();

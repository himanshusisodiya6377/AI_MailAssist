(function () {
  'use strict';

  if (window.__mailAssistInjected) return;
  window.__mailAssistInjected = true;

  const SELECTORS = {
    gmail: {
      compose: '[data-message-id] [aria-label="Message Body"], .Am.Al.editable[contenteditable="true"], div[role="textbox"][aria-label*="Message Body"]',
      subject: 'input[name="subjectbox"]',
    },
    outlook: {
      compose: 'div[aria-label="Message body"], div[role="textbox"][aria-label*="body"]',
      subject: 'input[aria-label*="Subject"], input[placeholder*="Add a subject"]',
    },
    yahoo: {
      compose: '#editor-container [contenteditable="true"], div[data-test-id="compose-body"]',
      subject: 'input[name="subject"], input[placeholder*="Subject"]',
    },
    generic: {
      compose: 'textarea',
      subject: null,
    },
  };

  function getHostType() {
    const host = location.hostname;
    if (host.includes('mail.google.com')) return 'gmail';
    if (host.includes('outlook.live.com') || host.includes('outlook.office.com')) return 'outlook';
    if (host.includes('mail.yahoo.com')) return 'yahoo';
    return 'generic';
  }

  function getSubject() {
    const hostType = getHostType();
    const sel = SELECTORS[hostType].subject;
    if (!sel) return '';
    const el = document.querySelector(sel);
    return el ? el.value || el.textContent || '' : '';
  }

  function getComposeText(composeEl) {
    if (!composeEl) return '';
    if (composeEl.tagName === 'TEXTAREA') return composeEl.value;
    return composeEl.innerText || composeEl.textContent || '';
  }

  function injectButton(composeEl) {
    if (composeEl.__mailAssistBtn) return;
    composeEl.__mailAssistBtn = true;

    const btn = document.createElement('button');
    btn.className = 'mailassist-trigger-btn';
    btn.title = 'Open MailAssist';
    btn.setAttribute('aria-label', 'Open MailAssist email helper');
    btn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect width="16" height="16" rx="4" fill="#4F46E5"/>
        <path d="M3 5.5L8 9L13 5.5" stroke="white" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M3 5.5V11.5H13V5.5" stroke="white" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="11.5" cy="4.5" r="2.5" fill="#34D399" stroke="white" stroke-width="0.8"/>
      </svg>
      <span>MailAssist</span>
    `;

    const wrapper = document.createElement('div');
    wrapper.className = 'mailassist-btn-wrapper';
    wrapper.appendChild(btn);

    const parent = composeEl.closest('form') || composeEl.parentElement;
    parent?.appendChild(wrapper);

    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      openPanel(composeEl);
    });
  }

  function openPanel(composeEl) {
    if (document.getElementById('mailassist-panel')) {
      document.getElementById('mailassist-panel').classList.toggle('mailassist-panel--open');
      return;
    }

    const panel = document.createElement('div');
    panel.id = 'mailassist-panel';
    panel.className = 'mailassist-panel mailassist-panel--open';

    const existingText = getComposeText(composeEl).trim();
    const subject = getSubject().trim();
    const isImproveMode = existingText.length > 40;

    panel.innerHTML = buildPanelHTML(existingText, subject, isImproveMode);
    document.body.appendChild(panel);

    setupPanelListeners(panel, composeEl);
  }

  function buildPanelHTML(existingText, subject, isImproveMode) {
    return `
    <div class="ma-panel-inner">
      <div class="ma-header">
        <div class="ma-logo">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect width="18" height="18" rx="5" fill="#4F46E5"/>
            <path d="M3 6L9 10.5L15 6" stroke="white" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M3 6V13H15V6" stroke="white" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="ma-title">MailAssist</span>
        </div>
        <div class="ma-header-actions">
          <button class="ma-icon-btn" id="ma-toggle-mode" title="${isImproveMode ? 'Switch to draft mode' : 'Switch to improve mode'}">
            ${isImproveMode ? 'Draft instead' : 'Improve existing'}
          </button>
          <button class="ma-icon-btn ma-close-btn" id="ma-close" aria-label="Close panel">✕</button>
        </div>
      </div>

      <div class="ma-tabs">
        <button class="ma-tab ${!isImproveMode ? 'ma-tab--active' : ''}" data-tab="draft">Draft email</button>
        <button class="ma-tab ${isImproveMode ? 'ma-tab--active' : ''}" data-tab="improve">Improve text</button>
        <button class="ma-tab" data-tab="history">History</button>
      </div>

      <div id="ma-tab-draft" class="ma-tab-content ${!isImproveMode ? '' : 'ma-hidden'}">
        ${subject ? `<div class="ma-subject-badge">Subject: ${escHtml(subject)}</div>` : ''}
        <div class="ma-form-group">
          <label class="ma-label" for="ma-prompt">What should the email say?</label>
          <textarea id="ma-prompt" class="ma-textarea" rows="3" placeholder="e.g. Tell John the meeting is pushed to Friday, keep it friendly"></textarea>
          <div class="ma-char-count" id="ma-char-count">0 / 500</div>
        </div>
        <div class="ma-form-group">
          <label class="ma-label" for="ma-template-select">Quick template</label>
          <select id="ma-template-select" class="ma-template-select">
            <option value="">— Choose a template —</option>
          </select>
        </div>
        <div class="ma-form-group">
          <label class="ma-label">Tone</label>
          <div class="ma-tone-grid">
            <button class="ma-tone-btn ma-tone-btn--active" data-tone="professional">Professional</button>
            <button class="ma-tone-btn" data-tone="friendly">Friendly</button>
            <button class="ma-tone-btn" data-tone="formal">Formal</button>
            <button class="ma-tone-btn" data-tone="concise">Concise</button>
          </div>
        </div>
      </div>

      <div id="ma-tab-improve" class="ma-tab-content ${isImproveMode ? '' : 'ma-hidden'}">
        <div class="ma-form-group">
          <label class="ma-label" for="ma-improve-instruction">How should I improve it?</label>
          <textarea id="ma-improve-instruction" class="ma-textarea" rows="2" placeholder='e.g. "Make it shorter" or "More formal tone"'></textarea>
        </div>
        <div class="ma-existing-preview">${escHtml(existingText.slice(0, 200))}${existingText.length > 200 ? '…' : ''}</div>
        <div class="ma-form-group" style="margin-top:10px;">
          <label class="ma-label">Tone</label>
          <div class="ma-tone-grid">
            <button class="ma-tone-btn ma-tone-btn--active" data-tone="professional">Professional</button>
            <button class="ma-tone-btn" data-tone="friendly">Friendly</button>
            <button class="ma-tone-btn" data-tone="formal">Formal</button>
            <button class="ma-tone-btn" data-tone="concise">Concise</button>
          </div>
        </div>
      </div>

      <div id="ma-tab-history" class="ma-tab-content ma-hidden">
        <div class="ma-history-header">
          <span class="ma-label">Previous drafts</span>
          <button class="ma-icon-btn" id="ma-history-clear" title="Clear all history">Clear all</button>
        </div>
        <div id="ma-history-list" class="ma-history-list"></div>
      </div>

      <div class="ma-actions">
        <button class="ma-btn-generate" id="ma-generate">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1L9 6H14L10 9L11.5 14L7 11L2.5 14L4 9L0 6H5L7 1Z" fill="currentColor"/></svg>
          Generate
        </button>
      </div>

      <div id="ma-result-area" class="ma-result-area ma-hidden">
        <div class="ma-result-header">
          <span class="ma-result-label">Draft</span>
          <div class="ma-result-actions">
            <button class="ma-btn-sm" id="ma-copy">Copy</button>
            <button class="ma-btn-sm ma-btn-sm--primary" id="ma-insert">Insert into email</button>
          </div>
        </div>
        <div id="ma-result-text" class="ma-result-text"></div>
        <div class="ma-result-footer">
          <button class="ma-btn-ghost" id="ma-regenerate">↻ Regenerate</button>
          <button class="ma-btn-ghost" id="ma-stop" style="display:none;color:var(--ma-red)">◼ Stop</button>
        </div>
      </div>

      <div id="ma-error-area" class="ma-error-area ma-hidden"></div>
    </div>
    `;
  }

  function setupPanelListeners(panel, composeEl) {
    let abortController = null;
    let currentTone = 'professional';
    let currentTab = panel.querySelector('.ma-tab--active')?.dataset.tab || 'draft';

    panel.querySelector('#ma-close').addEventListener('click', () => {
      panel.classList.remove('mailassist-panel--open');
      setTimeout(() => panel.remove(), 300);
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.getElementById('mailassist-panel')) {
        panel.querySelector('#ma-close').click();
      }
    }, { once: true });

    panel.querySelectorAll('.ma-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        panel.querySelectorAll('.ma-tab').forEach(t => t.classList.remove('ma-tab--active'));
        tab.classList.add('ma-tab--active');
        currentTab = tab.dataset.tab;
        panel.querySelector('#ma-tab-draft')?.classList.toggle('ma-hidden', currentTab !== 'draft');
        panel.querySelector('#ma-tab-improve')?.classList.toggle('ma-hidden', currentTab !== 'improve');
        panel.querySelector('#ma-tab-history')?.classList.toggle('ma-hidden', currentTab !== 'history');
        if (currentTab === 'history') renderHistory(panel, composeEl);
      });
    });

    panel.querySelectorAll('.ma-tone-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        panel.querySelectorAll('.ma-tone-btn').forEach(b => b.classList.remove('ma-tone-btn--active'));
        btn.classList.add('ma-tone-btn--active');
        currentTone = btn.dataset.tone;
      });
    });

    const promptEl = panel.querySelector('#ma-prompt');
    const charCount = panel.querySelector('#ma-char-count');
    if (promptEl && charCount) {
      promptEl.addEventListener('input', () => {
        const len = promptEl.value.length;
        charCount.textContent = `${len} / 500`;
        charCount.style.color = len > 450 ? 'var(--ma-amber)' : '';
      });
    }

    const templateSelect = panel.querySelector('#ma-template-select');
    if (templateSelect) {
      (async () => {
        const { TEMPLATES } = await import(chrome.runtime.getURL('src/content/templates.js'));
        TEMPLATES.forEach(t => {
          const opt = document.createElement('option');
          opt.value = t.id;
          opt.textContent = t.label;
          templateSelect.appendChild(opt);
        });
      })();

      templateSelect.addEventListener('change', () => {
        const val = templateSelect.value;
        if (!val || !promptEl) return;
        (async () => {
          const { TEMPLATES } = await import(chrome.runtime.getURL('src/content/templates.js'));
          const tmpl = TEMPLATES.find(t => t.id === val);
          if (tmpl) {
            promptEl.value = tmpl.prompt;
            promptEl.dispatchEvent(new Event('input', { bubbles: true }));
          }
        })();
      });
    }

    panel.querySelector('#ma-generate').addEventListener('click', () => {
      generate(panel, composeEl, currentTab, currentTone, abortController, (ctrl) => { abortController = ctrl; });
    });

    panel.querySelector('#ma-regenerate')?.addEventListener('click', () => {
      generate(panel, composeEl, currentTab, currentTone, abortController, (ctrl) => { abortController = ctrl; });
    });

    panel.querySelector('#ma-stop')?.addEventListener('click', () => {
      abortController?.abort();
    });

    panel.querySelector('#ma-copy')?.addEventListener('click', () => {
      const text = panel.querySelector('#ma-result-text')?.innerText;
      if (text) {
        navigator.clipboard.writeText(text);
        const btn = panel.querySelector('#ma-copy');
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
      }
    });

    panel.querySelector('#ma-insert')?.addEventListener('click', () => {
      const text = panel.querySelector('#ma-result-text')?.innerText;
      if (!text) return;
      insertIntoCompose(composeEl, text);
      panel.querySelector('#ma-insert').textContent = 'Inserted!';
      setTimeout(() => { panel.querySelector('#ma-insert').textContent = 'Insert into email'; }, 1500);
    });

    panel.querySelector('#ma-history-clear')?.addEventListener('click', async () => {
      await chrome.storage.local.set({ emailHistory: [] });
      renderHistory(panel, composeEl);
    });
  }

  const MAX_HISTORY = 20;

  async function saveToHistory(text, tone) {
    if (!text || !text.trim()) return;
    const { emailHistory = [] } = await chrome.storage.local.get('emailHistory');
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text: text.trim(),
      tone: tone || 'professional',
      timestamp: Date.now(),
    };
    emailHistory.unshift(entry);
    if (emailHistory.length > MAX_HISTORY) emailHistory.length = MAX_HISTORY;
    await chrome.storage.local.set({ emailHistory });
  }

  function formatTime(ts) {
    const diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return new Date(ts).toLocaleDateString();
  }

  async function renderHistory(panel, composeEl) {
    const list = panel.querySelector('#ma-history-list');
    if (!list) return;
    const { emailHistory = [] } = await chrome.storage.local.get('emailHistory');
    if (emailHistory.length === 0) {
      list.innerHTML = '<div class="ma-history-empty">No saved drafts yet.</div>';
      return;
    }
    list.innerHTML = emailHistory.map(e => `
      <div class="ma-history-item" data-id="${e.id}">
        <div class="ma-history-item-text">${escHtml(e.text.slice(0, 120))}${e.text.length > 120 ? '…' : ''}</div>
        <div class="ma-history-item-footer">
          <span class="ma-history-item-time">${formatTime(e.timestamp)}</span>
          <span class="ma-history-item-tone">${e.tone}</span>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.ma-history-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.id;
        const entry = emailHistory.find(e => e.id === id);
        if (entry) {
          insertIntoCompose(composeEl, entry.text);
          item.classList.add('ma-history-item--used');
          setTimeout(() => item.classList.remove('ma-history-item--used'), 1000);
          panel.classList.remove('mailassist-panel--open');
          setTimeout(() => panel.remove(), 300);
        }
      });
    });
  }

  async function generate(panel, composeEl, currentTab, tone, abortController, setAbort) {
    const stored = await chrome.storage.local.get(['apiKey', 'apiKeys', 'provider', 'model', 'ollamaUrl', 'customModel']);
    if (!stored.apiKeys && stored.apiKey) {
      stored.apiKeys = { [stored.provider || 'gemini']: stored.apiKey };
      chrome.storage.local.set({ apiKeys: stored.apiKeys }).catch(() => {});
    }

    if (!stored.provider) {
      showError(panel, 'No provider configured. Click the MailAssist icon to set one up.');
      return;
    }

    const apiKey = stored.apiKeys?.[stored.provider] || '';

    if (stored.provider !== 'ollama' && !apiKey) {
      showError(panel, 'No API key configured. Click the MailAssist icon in your toolbar to set one up.');
      return;
    }

    const model = stored.model === '__custom__'
      ? (stored.customModel || '')
      : stored.model;

    if (!model) {
      showError(panel, 'No model selected. Open the MailAssist popup to choose one.');
      return;
    }

    let userPrompt = '';
    if (currentTab === 'draft') {
      const promptInput = panel.querySelector('#ma-prompt');
      userPrompt = promptInput?.value?.trim();
      if (!userPrompt) { promptInput?.focus(); return; }
      const subject = getSubject().trim();
      if (subject) userPrompt = `Email subject: ${subject}\n\n${userPrompt}`;
    } else {
      const instruction = panel.querySelector('#ma-improve-instruction')?.value?.trim();
      if (!instruction) { panel.querySelector('#ma-improve-instruction')?.focus(); return; }
      const existingText = getComposeText(composeEl).trim();
      userPrompt = `Here is an existing email:\n\n${existingText}\n\nInstruction: ${instruction}`;
    }

    const ctrl = new AbortController();
    setAbort(ctrl);

    const resultArea  = panel.querySelector('#ma-result-area');
    const resultText  = panel.querySelector('#ma-result-text');
    const stopBtn     = panel.querySelector('#ma-stop');
    const generateBtn = panel.querySelector('#ma-generate');
    const regenBtn    = panel.querySelector('#ma-regenerate');
    const errorArea   = panel.querySelector('#ma-error-area');

    resultArea.classList.remove('ma-hidden');
    errorArea?.classList.add('ma-hidden');
    resultText.textContent = '';
    resultText.classList.add('ma-streaming');
    stopBtn.style.display = 'inline-block';
    generateBtn.disabled = true;
    if (regenBtn) regenBtn.disabled = true;

    const systemPrompt = buildSystemPrompt(tone);

    let generatedText = '';

    try {
      const { streamGenerate } = await import(chrome.runtime.getURL('src/utils/api.js'));
      for await (const token of streamGenerate({
        apiKey,
        provider:   stored.provider,
        model,
        systemPrompt,
        userPrompt,
        signal:     ctrl.signal,
        ollamaUrl:  stored.ollamaUrl || 'http://localhost:11434',
      })) {
        resultText.textContent += token;
        resultText.scrollTop = resultText.scrollHeight;
      }
      generatedText = resultText.textContent;
    } catch (e) {
      if (e.name !== 'AbortError') {
        showError(panel, e.message || 'Something went wrong.', e.retryable ? () => {
          generate(panel, composeEl, currentTab, tone, null, setAbort);
        } : null);
      }
    }

    if (generatedText && generatedText.trim()) {
      saveToHistory(generatedText, tone);
    }

    resultText.classList.remove('ma-streaming');
    stopBtn.style.display = 'none';
    generateBtn.disabled = false;
    if (regenBtn) regenBtn.disabled = false;
  }

  function buildSystemPrompt(tone) {
    const toneMap = {
      professional: 'professional and clear',
      friendly: 'warm, friendly, and conversational',
      formal: 'formal and polished',
      concise: 'very concise and to the point — no filler',
    };
    return `You are an expert email writer. Write ONLY the email body — no subject line, no preamble, no markdown. Write in a ${toneMap[tone] || 'professional'} tone. Just the email body text itself.`;
  }

  function insertIntoCompose(composeEl, text) {
    if (!composeEl) return;
    if (composeEl.tagName === 'TEXTAREA') {
      composeEl.value = text;
      composeEl.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    composeEl.focus();
    composeEl.dispatchEvent(new Event('input', { bubbles: true }));
    document.execCommand('selectAll', false, null);
    document.execCommand('insertText', false, text);
  }

  function showError(panel, msg, retryFn) {
    const errorArea = panel.querySelector('#ma-error-area');
    if (!errorArea) return;
    errorArea.innerHTML = '';
    const textEl = document.createElement('span');
    textEl.textContent = msg;
    errorArea.appendChild(textEl);
    const oldBtn = errorArea.querySelector('.ma-retry-btn');
    if (oldBtn) oldBtn.remove();
    if (retryFn) {
      const btn = document.createElement('button');
      btn.className = 'ma-retry-btn';
      btn.textContent = 'Retry';
      btn.addEventListener('click', retryFn);
      errorArea.appendChild(btn);
    }
    errorArea.classList.remove('ma-hidden');
  }

  function escHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function observeCompose() {
    const hostType = getHostType();
    const selectors = SELECTORS[hostType];

    function tryInject() {
      const composeEls = document.querySelectorAll(selectors.compose);
      composeEls.forEach(el => {
        if (el.offsetParent !== null && !el.__mailAssistBtn) {
          injectButton(el);
        }
      });

      if (hostType === 'generic') {
        document.querySelectorAll('textarea').forEach(el => {
          if (el.offsetHeight > 80 && !el.__mailAssistBtn) {
            injectButton(el);
          }
        });
      }
    }

    tryInject();

    const observer = new MutationObserver(() => tryInject());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeCompose);
  } else {
    observeCompose();
  }
})();

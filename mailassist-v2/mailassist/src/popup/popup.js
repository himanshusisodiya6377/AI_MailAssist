import { PROVIDERS, MODELS, maskKey, validateKeyFormat, testApiKey } from '../utils/api.js';

const $ = id => document.getElementById(id);

const EL = {
  statusDot:           $('status-dot'),
  sectionSetup:        $('section-setup'),
  sectionConfigured:   $('section-configured'),
  providerSelect:      $('provider-select'),
  keyHint:             $('key-hint'),
  keyFieldGroup:       $('key-field-group'),
  apiKeyInput:         $('api-key-input'),
  ollamaUrlGroup:      $('ollama-url-group'),
  ollamaUrlInput:      $('ollama-url-input'),
  modelSelect:         $('model-select'),
  customModelGroup:    $('custom-model-group'),
  customModelInput:    $('custom-model-input'),
  btnSave:             $('btn-save'),
  displayProvider:     $('display-provider'),
  displayModel:        $('display-model'),
  displayKeyRow:       $('display-key-row'),
  displayKey:          $('display-key'),
  displayUrlRow:       $('display-url-row'),
  displayUrl:          $('display-url'),
  modelSelectEdit:     $('model-select-edit'),
  customModelEditGroup:$('custom-model-edit-group'),
  customModelEditInput:$('custom-model-edit-input'),
  btnTest:             $('btn-test'),
  testResult:          $('test-result'),
  btnChangeKey:        $('btn-change-key'),
};

function populateModelSelect(selectEl, provider, currentModel = null) {
  selectEl.innerHTML = '';
  const models = MODELS[provider] || [];
  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    if (currentModel && m.id === currentModel) opt.selected = true;
    selectEl.appendChild(opt);
  });
}

function applyProviderUI(provider) {
  const info = PROVIDERS[provider];
  const isOllama = provider === 'ollama';

  EL.keyFieldGroup.classList.toggle('hidden', isOllama);
  EL.apiKeyInput.placeholder = info?.keyPlaceholder || 'API key…';

  EL.ollamaUrlGroup.classList.toggle('hidden', !isOllama);

  if (info?.keyHint) {
    EL.keyHint.innerHTML = `<svg width="13" height="13" viewBox="0 0 12 12" fill="none" style="flex-shrink:0;margin-top:1px"><path d="M6 1L2 3v3c0 2.2 1.7 4.2 4 4.7C8.3 10.2 10 8.2 10 6V3L6 1z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg> ${info.keyHint}`;
    EL.keyHint.classList.remove('hidden');
  } else {
    EL.keyHint.classList.add('hidden');
  }

  populateModelSelect(EL.modelSelect, provider);
  handleModelSelectChange(EL.modelSelect, EL.customModelGroup);

  loadApiKeyForProvider(provider);
}

async function loadApiKeyForProvider(provider) {
  const { apiKeys = {} } = await chrome.storage.local.get('apiKeys');
  EL.apiKeyInput.value = apiKeys[provider] || '';
}

function handleModelSelectChange(selectEl, customGroup) {
  const isCustom = selectEl.value === '__custom__';
  customGroup?.classList.toggle('hidden', !isCustom);
}

async function migrateStorage(data) {
  if (data.apiKey && !data.apiKeys) {
    const provider = data.provider || 'gemini';
    const apiKeys = { [provider]: data.apiKey };
    await chrome.storage.local.set({ apiKeys });
    await chrome.storage.local.remove('apiKey');
    data.apiKeys = apiKeys;
  }
  return data;
}

async function loadState() {
  let data = await chrome.storage.local.get(['apiKey', 'apiKeys', 'provider', 'model', 'ollamaUrl', 'customModel']);
  data = await migrateStorage(data);

  if (!data.provider || !data.apiKeys?.[data.provider] && data.provider !== 'ollama') {
    showSetup();
  } else {
    showConfigured(data);
  }
}

function showSetup() {
  EL.sectionSetup.classList.remove('hidden');
  EL.sectionConfigured.classList.add('hidden');
  EL.statusDot.className = 'status-dot status-dot--unconfigured';
  EL.statusDot.title = 'Not configured';
  applyProviderUI(EL.providerSelect.value);
}

function showConfigured(data) {
  EL.sectionSetup.classList.add('hidden');
  EL.sectionConfigured.classList.remove('hidden');
  EL.statusDot.className = 'status-dot status-dot--ok';
  EL.statusDot.title = 'Connected';

  const providerInfo = PROVIDERS[data.provider];
  EL.displayProvider.textContent = providerInfo?.label || data.provider;

  const resolvedModel = data.model === '__custom__' ? (data.customModel || '—') : data.model;
  const modelInfo = MODELS[data.provider]?.find(m => m.id === data.model);
  EL.displayModel.textContent = modelInfo?.label.split('  —')[0] || resolvedModel || '—';

  if (data.provider === 'ollama') {
    EL.displayKeyRow.classList.add('hidden');
    EL.displayUrlRow.classList.remove('hidden');
    EL.displayUrl.textContent = data.ollamaUrl || 'http://localhost:11434';
  } else {
    EL.displayKeyRow.classList.remove('hidden');
    EL.displayUrlRow.classList.add('hidden');
    EL.displayKey.textContent = maskKey(data.apiKeys?.[data.provider] || '');
  }

  populateModelSelect(EL.modelSelectEdit, data.provider, data.model);
  handleModelSelectChange(EL.modelSelectEdit, EL.customModelEditGroup);
  if (data.model === '__custom__' && data.customModel) {
    EL.customModelEditInput.value = data.customModel;
  }
}

// ── Event wiring ──

EL.providerSelect.addEventListener('change', () => {
  applyProviderUI(EL.providerSelect.value);
});

EL.modelSelect.addEventListener('change', () => {
  handleModelSelectChange(EL.modelSelect, EL.customModelGroup);
});

EL.modelSelectEdit.addEventListener('change', async () => {
  handleModelSelectChange(EL.modelSelectEdit, EL.customModelEditGroup);
  const val = EL.modelSelectEdit.value;
  await chrome.storage.local.set({ model: val });
  if (val !== '__custom__') {
    const data = await chrome.storage.local.get('provider');
    const m = MODELS[data.provider]?.find(x => x.id === val);
    EL.displayModel.textContent = m?.label.split('  —')[0] || val;
  }
});

EL.customModelEditInput.addEventListener('change', async () => {
  const custom = EL.customModelEditInput.value.trim();
  await chrome.storage.local.set({ customModel: custom });
  EL.displayModel.textContent = custom || '—';
});

EL.btnSave.addEventListener('click', async () => {
  const provider  = EL.providerSelect.value;
  const key       = EL.apiKeyInput.value.trim();
  const ollamaUrl = EL.ollamaUrlInput.value.trim() || 'http://localhost:11434';
  let   model     = EL.modelSelect.value;
  const customModel = model === '__custom__' ? EL.customModelInput.value.trim() : '';

  if (provider !== 'ollama') {
    const err = validateKeyFormat(key, provider);
    if (err) { showInlineError(EL.apiKeyInput, err); return; }
  }

  if (model === '__custom__' && !customModel) {
    EL.customModelInput.focus();
    showInlineError(EL.customModelInput, 'Enter the model name');
    return;
  }

  EL.btnSave.disabled = true;
  EL.btnSave.innerHTML = '<span class="spinner"></span> Saving…';

  const { apiKeys = {} } = await chrome.storage.local.get('apiKeys');
  apiKeys[provider] = key;
  await chrome.storage.local.set({ apiKeys, provider, model, ollamaUrl, customModel });

  EL.btnSave.disabled = false;
  EL.btnSave.textContent = 'Save and activate';
  showConfigured({ apiKeys, provider, model, ollamaUrl, customModel });
});

EL.btnTest.addEventListener('click', async () => {
  EL.testResult.className = 'test-result';
  EL.testResult.textContent = 'Testing…';
  EL.btnTest.disabled = true;

  const data = await chrome.storage.local.get(['apiKeys', 'provider', 'model', 'ollamaUrl', 'customModel']);
  const key = data.apiKeys?.[data.provider] || '';
  const model = data.model === '__custom__' ? data.customModel : data.model;
  const result = await testApiKey(key, data.provider, model, data.ollamaUrl);

  EL.btnTest.disabled = false;
  if (result.ok) {
    EL.testResult.textContent = result.info ? `✓ ${result.info}` : '✓ Connected';
    EL.testResult.className = 'test-result ok';
    EL.statusDot.className = 'status-dot status-dot--ok';
  } else {
    EL.testResult.textContent = result.error || 'Connection failed';
    EL.testResult.title = result.type ? `Error type: ${result.type}` : '';
    EL.testResult.className = 'test-result err';
    EL.statusDot.className = 'status-dot status-dot--error';
  }
});

EL.btnChangeKey.addEventListener('click', () => {
  EL.sectionConfigured.classList.add('hidden');
  EL.sectionSetup.classList.remove('hidden');
  EL.apiKeyInput.value = '';
  applyProviderUI(EL.providerSelect.value);
});

function showInlineError(input, message) {
  input.style.borderColor = 'var(--red)';
  let el = input.parentNode.querySelector('.inline-error');
  if (!el) {
    el = document.createElement('p');
    el.className = 'inline-error';
    el.style.cssText = 'font-size:11px;color:var(--red);margin-top:4px;';
    input.parentNode.appendChild(el);
  }
  el.textContent = message;
  input.addEventListener('input', () => { input.style.borderColor = ''; el.remove(); }, { once: true });
}

loadState();

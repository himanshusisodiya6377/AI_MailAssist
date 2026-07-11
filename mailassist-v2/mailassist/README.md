# MailAssist – AI Email Drafting Chrome Extension

Draft and improve emails using AI, powered by your own API key.
Nothing is stored on any server — your API key and email content stay on your device.

## What it does

- **Draft emails from scratch** — type a quick prompt ("tell Sarah the meeting is Tuesday, keep it brief") and get a full email body
- **Improve existing drafts** — highlight an existing email and ask "make this more formal" or "shorten it"
- **4 tone presets** — Professional, Friendly, Formal, Concise
- **Streaming output** — watch the email appear word-by-word
- **Works in** Gmail, Outlook Web, Yahoo Mail
- **Supports** OpenAI (GPT-4o, GPT-4o-mini) and Anthropic (Claude Haiku, Sonnet)

---

## Project structure

```
mailassist/
├── manifest.json              Chrome extension manifest (MV3)
├── icons/                     Extension icons (16/32/48/128px)
├── src/
│   ├── popup/
│   │   ├── popup.html         Extension popup (API key setup)
│   │   ├── popup.css          Popup styles
│   │   └── popup.js           Popup logic
│   ├── content/
│   │   └── content.js         Injected into Gmail/Outlook — detects compose windows
│   ├── panel/
│   │   └── panel.css          Styles for the floating assist panel
│   ├── background/
│   │   └── background.js      Service worker (icon state management)
│   └── utils/
│       └── api.js             Shared: model list, key validation, streaming API calls
```

---

## Local development & testing

### 1. Load the extension unpacked

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `mailassist/` folder (the one containing `manifest.json`)
5. The extension will appear with the MailAssist icon in your toolbar

### 2. Set up your API key

1. Click the MailAssist icon in the Chrome toolbar
2. Select your AI provider (OpenAI or Anthropic)
3. Paste your API key
4. Choose a model (GPT-4o-mini or Claude Haiku are cheapest)
5. Click **Save and activate**
6. Optionally click **Test connection** to verify

### 3. Use it

1. Go to Gmail (`mail.google.com`)
2. Click **Compose**
3. Look for the **MailAssist** button injected near the compose toolbar
4. Click it → the side panel opens
5. Type what the email should say → click **Generate**

---

## Getting API keys

### OpenAI
1. Go to https://platform.openai.com/api-keys
2. Click **Create new secret key**
3. Copy the key (starts with `sk-`)
4. Add billing at https://platform.openai.com/account/billing

### Anthropic (Claude)
1. Go to https://console.anthropic.com/
2. Click **API Keys** in the sidebar
3. Click **Create Key**
4. Copy the key (starts with `sk-ant-`)

### Estimated cost
- GPT-4o-mini: ~$0.0002 per email draft (very cheap)
- Claude Haiku: ~$0.0001 per email draft (cheapest)
- GPT-4o: ~$0.003 per email draft

---

## Publishing to Chrome Web Store

### Step 1 — Prepare the ZIP

Do NOT include:
- `.git/` folder
- `node_modules/` (there are none here)
- Any `*.md` files if you want a cleaner submission
- The `README.md`

Create the ZIP from inside the `mailassist/` folder:

**Mac/Linux:**
```bash
cd /path/to/mailassist
zip -r ../mailassist-v1.0.0.zip . --exclude "*.DS_Store" --exclude ".git/*"
```

**Windows (PowerShell):**
```powershell
Compress-Archive -Path ".\mailassist\*" -DestinationPath ".\mailassist-v1.0.0.zip"
```

### Step 2 — Create a Chrome Web Store developer account

1. Go to https://chrome.google.com/webstore/devconsole
2. Pay the one-time $5 developer registration fee
3. Verify your account

### Step 3 — Create a new item

1. In the Developer Dashboard, click **New item**
2. Upload your ZIP file
3. Fill in the store listing:
   - **Name:** MailAssist – AI Email Drafting
   - **Short description:** Draft and improve emails with AI using your own API key. Works in Gmail, Outlook, and Yahoo Mail.
   - **Category:** Productivity
   - **Language:** English

### Step 4 — Screenshots (required)

Chrome Web Store requires at least 1 screenshot at 1280×800 or 640×400 px.

Suggested screenshots:
1. The popup showing API key setup
2. Gmail with the MailAssist button visible in the compose toolbar
3. The side panel with a generated email draft

### Step 5 — Privacy policy (required for extensions that handle sensitive data)

Since MailAssist handles API keys (even though it only stores locally), Google requires a privacy policy URL.

Create a simple one-page policy at a public URL (e.g. GitHub Pages) that states:
- No data is collected or transmitted to any server operated by MailAssist
- API keys are stored only in the user's local browser storage
- Email content is sent only to the user's chosen AI provider (OpenAI/Anthropic)

### Step 6 — Submit for review

1. Click **Submit for review**
2. Google reviews take 1–7 business days for new items
3. You'll receive an email when approved or if changes are needed

### Step 7 — After approval

Your extension will be live at:
`https://chrome.google.com/webstore/detail/{your-extension-id}`

---

## Distributing without the Web Store (for testing or internal use)

### Option A — Share the ZIP directly

1. Recipient downloads the ZIP and unzips it
2. Goes to `chrome://extensions` → Enable Developer mode → Load unpacked
3. Selects the unzipped folder

### Option B — Enterprise / organisation deployment

Use Chrome's group policy to force-install the extension from a CRX package.
See: https://support.google.com/chrome/a/answer/187202

---

## Troubleshooting

### The MailAssist button doesn't appear in Gmail
- Refresh the Gmail page after installing
- Check `chrome://extensions` that MailAssist is enabled
- Open DevTools → Console and look for any errors from `content.js`

### "API key not configured" error in the panel
- Click the MailAssist toolbar icon and make sure a key is saved
- Try clicking "Test connection" to confirm the key works

### "403 Forbidden" or "invalid_api_key" errors
- Double-check your API key is copied correctly with no extra spaces
- Ensure your OpenAI/Anthropic account has active billing

### Panel doesn't appear (only the button)
- Try clicking the MailAssist button again to toggle it open
- Check if another extension is conflicting with the z-index

### Extension updates
When you update the code:
1. Make your changes to the files
2. Go to `chrome://extensions`
3. Click the **refresh** icon on the MailAssist card
4. Reload any Gmail/Outlook tabs

---

## Security notes

- Your API key is stored in `chrome.storage.local` — it does not sync to other devices
- The extension only requests permissions for `mail.google.com`, `outlook.live.com`, `outlook.office.com`, and `mail.yahoo.com` — it cannot access any other sites
- No analytics, no telemetry, no external servers involved

---

## Changelog

### v1.0.0
- Initial release
- Draft emails from a prompt
- Improve existing email text
- 4 tone presets
- Streaming output
- OpenAI + Anthropic support
- Gmail, Outlook Web, Yahoo Mail support

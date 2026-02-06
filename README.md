# Page Summarizer Chrome Extension

A Chrome extension that summarizes any webpage into a single paragraph using OpenAI's GPT-4o-mini model.

## Features

- 🔑 Securely store your OpenAI API key locally
- 📄 Extract and summarize any webpage content
- 📋 One-click copy summary to clipboard
- 🎨 Clean, modern UI
- ⚡ Fast summarization using GPT-4o-mini

## Installation

### Step 1: Get an OpenAI API Key
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new API key (starts with `sk-`)
5. Copy and save it securely

### Step 2: Install the Extension
1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `page-summarizer-extension` folder
5. The extension icon should appear in your toolbar

## Usage

1. Click the extension icon in your Chrome toolbar
2. Enter your OpenAI API key and click **Save**
3. Navigate to any webpage you want to summarize
4. Click **Summarize This Page**
5. Wait for the summary to appear
6. Click **Copy** to copy the summary to your clipboard

## How It Works

1. The extension extracts the main content from the current webpage
2. It prioritizes `<article>` and `<main>` tags for better content extraction
3. Removes navigation, headers, footers, and other non-content elements
4. Sends the cleaned content to OpenAI's GPT-4o-mini model
5. Returns a concise one-paragraph summary

## Privacy & Security

- Your API key is stored locally in Chrome's storage
- No data is sent anywhere except to OpenAI's API
- Page content is only processed when you click "Summarize"

## Troubleshooting

**"Invalid API key"**: Make sure your API key starts with `sk-` and is copied correctly.

**"Rate limit exceeded"**: Wait a moment and try again, or check your OpenAI usage limits.

**"Insufficient credits"**: Add credits to your OpenAI account.

**"Not enough content"**: The page may have very little text content or use dynamic loading.

## Files Structure

```
page-summarizer-extension/
├── manifest.json      # Extension configuration
├── popup.html         # Extension popup UI
├── popup.css          # Popup styling
├── popup.js           # Main extension logic
├── icons/
│   ├── icon16.png     # 16x16 icon
│   ├── icon48.png     # 48x48 icon
│   └── icon128.png    # 128x128 icon
└── README.md          # This file
```

## License

MIT License - Feel free to modify and use as needed.

// DOM Elements
const apiKeyInput = document.getElementById('api-key-input');
const saveKeyBtn = document.getElementById('save-key-btn');
const toggleKeyBtn = document.getElementById('toggle-key-btn');
const apiInputGroup = document.getElementById('api-input-group');
const apiStatus = document.getElementById('api-status');
const summarizeBtn = document.getElementById('summarize-btn');
const errorSection = document.getElementById('error-section');
const errorContent = document.getElementById('error-content');
const btnText = summarizeBtn.querySelector('.btn-text');
const btnLoading = summarizeBtn.querySelector('.btn-loading');

// State
let apiKey = '';

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Load saved API key
  const result = await chrome.storage.local.get(['openai_api_key']);
  if (result.openai_api_key) {
    apiKey = result.openai_api_key;
    showApiKeySaved();
    enableSummarize();
  } else {
    showApiKeyInput();
  }
}

// API Key Management
function showApiKeySaved() {
  apiInputGroup.classList.add('hidden');
  toggleKeyBtn.classList.remove('hidden');
  apiStatus.textContent = '✓ API key saved';
  apiStatus.className = 'status success';
}

function showApiKeyInput() {
  apiInputGroup.classList.remove('hidden');
  toggleKeyBtn.classList.add('hidden');
  apiStatus.textContent = '';
  apiKeyInput.focus();
}

toggleKeyBtn.addEventListener('click', () => {
  showApiKeyInput();
  apiKeyInput.value = '';
});

saveKeyBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();

  if (!key) {
    apiStatus.textContent = 'Please enter an API key';
    apiStatus.className = 'status error';
    return;
  }

  if (!key.startsWith('sk-')) {
    apiStatus.textContent = 'Invalid API key format';
    apiStatus.className = 'status error';
    return;
  }

  // Save to Chrome storage
  await chrome.storage.local.set({ openai_api_key: key });
  apiKey = key;

  showApiKeySaved();
  enableSummarize();
});

function enableSummarize() {
  summarizeBtn.disabled = false;
}

// Generate cache key from URL
function getCacheKey(url) {
  return `summary_cache_${url}`;
}

// Inject content script into tab
async function injectContentScript(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js']
  });
}

// Send message to content script
async function sendToContentScript(tabId, message) {
  return chrome.tabs.sendMessage(tabId, message);
}

// Summarize Functionality
summarizeBtn.addEventListener('click', async () => {
  hideError();
  setLoading(true);

  let tab;
  try {
    // Get active tab
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = activeTab;

    if (!tab) {
      throw new Error('No active tab found');
    }

    // Inject content script first
    await injectContentScript(tab.id);

    // Check cache
    const cacheKey = getCacheKey(tab.url);
    const cached = await chrome.storage.local.get([cacheKey]);

    if (cached[cacheKey]) {
      // Show cached summary in modal
      await sendToContentScript(tab.id, {
        type: 'SHOW_SUMMARY',
        summary: cached[cacheKey].summary,
        title: cached[cacheKey].title
      });
      window.close();
      return;
    }

    // No cache - need to generate summary
    // Extract page content
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageContent
    });

    if (!results || !results[0] || !results[0].result) {
      throw new Error('Could not extract page content');
    }

    const pageContent = results[0].result;

    if (pageContent.error) {
      throw new Error(pageContent.error);
    }

    // Call OpenAI API
    const summary = await summarizeWithOpenAI(pageContent.text, pageContent.title);

    // Cache the summary
    await chrome.storage.local.set({
      [cacheKey]: {
        summary: summary,
        title: pageContent.title,
        timestamp: Date.now()
      }
    });

    // Show modal with summary
    await sendToContentScript(tab.id, {
      type: 'SHOW_SUMMARY',
      summary: summary,
      title: pageContent.title
    });

    // Close popup
    window.close();

  } catch (error) {
    showError(error.message);
    setLoading(false);
  }
});

// Extract page content (runs in page context)
function extractPageContent() {
  try {
    const title = document.title || '';
    let text = '';

    // Priority: article > main > body
    const article = document.querySelector('article');
    const main = document.querySelector('main');

    if (article) {
      text = article.innerText;
    } else if (main) {
      text = main.innerText;
    } else {
      const body = document.body.cloneNode(true);
      const unwanted = body.querySelectorAll('nav, footer, aside, header, script, style, noscript, iframe, [role="navigation"], [role="banner"], [role="contentinfo"]');
      unwanted.forEach(el => el.remove());
      text = body.innerText;
    }

    // Clean up the text
    text = text
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, '\n')
      .trim();

    // Limit text length
    const maxLength = 12000;
    if (text.length > maxLength) {
      text = text.substring(0, maxLength) + '...';
    }

    if (!text || text.length < 50) {
      return { error: 'Not enough content found on this page' };
    }

    return { title, text };
  } catch (e) {
    return { error: 'Failed to extract page content: ' + e.message };
  }
}

// OpenAI API Call
async function summarizeWithOpenAI(text, title) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that summarizes web page content. Provide a clear, concise summary in exactly ONE paragraph. Focus on the main points and key takeaways. Keep the summary informative yet brief (3-5 sentences).'
        },
        {
          role: 'user',
          content: `Please summarize the following web page content into one paragraph.\n\nTitle: ${title}\n\nContent:\n${text}`
        }
      ],
      max_tokens: 300,
      temperature: 0.5
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    if (response.status === 401) {
      throw new Error('Invalid API key. Please check your OpenAI API key.');
    } else if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please try again later.');
    } else if (response.status === 402) {
      throw new Error('Insufficient credits. Please check your OpenAI account.');
    } else {
      throw new Error(error.error?.message || `API error: ${response.status}`);
    }
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

// UI Helpers
function setLoading(loading) {
  summarizeBtn.disabled = loading;
  btnText.classList.toggle('hidden', loading);
  btnLoading.classList.toggle('hidden', !loading);
}

function showError(message) {
  errorContent.textContent = message;
  errorSection.classList.remove('hidden');
}

function hideError() {
  errorSection.classList.add('hidden');
}

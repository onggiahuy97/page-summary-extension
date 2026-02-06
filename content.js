// Content script for displaying summary modal on the page

let modal = null;

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SHOW_SUMMARY') {
    showModal(message.summary, message.title);
    sendResponse({ success: true });
  } else if (message.type === 'SHOW_LOADING') {
    showModal(null, message.title, true);
    sendResponse({ success: true });
  } else if (message.type === 'SHOW_ERROR') {
    showModal(message.error, message.title, false, true);
    sendResponse({ success: true });
  } else if (message.type === 'CLOSE_MODAL') {
    closeModal();
    sendResponse({ success: true });
  }
  return true;
});

function showModal(content, pageTitle, isLoading = false, isError = false) {
  // Remove existing modal if any
  closeModal();

  // Create modal elements
  modal = document.createElement('div');
  modal.id = 'page-summarizer-modal';
  modal.innerHTML = `
    <div class="ps-overlay"></div>
    <div class="ps-dialog">
      <div class="ps-header">
        <h2 class="ps-title">Page Summary</h2>
        <button class="ps-close">&times;</button>
      </div>
      <div class="ps-page-title">${escapeHtml(pageTitle || document.title)}</div>
      <div class="ps-content ${isLoading ? 'ps-loading' : ''} ${isError ? 'ps-error' : ''}">
        ${isLoading ? `
          <div class="ps-spinner"></div>
          <span>Generating summary...</span>
        ` : escapeHtml(content)}
      </div>
      ${!isLoading && !isError ? `
        <div class="ps-footer">
          <button class="ps-copy-btn">Copy to Clipboard</button>
        </div>
      ` : ''}
    </div>
  `;

  // Add styles
  const styles = document.createElement('style');
  styles.id = 'page-summarizer-styles';
  styles.textContent = `
    #page-summarizer-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    }

    #page-summarizer-modal .ps-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(2px);
    }

    #page-summarizer-modal .ps-dialog {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 600px;
      width: 90%;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
      animation: ps-fade-in 0.2s ease-out;
    }

    @keyframes ps-fade-in {
      from {
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.95);
      }
      to {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
    }

    #page-summarizer-modal .ps-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px;
      border-bottom: 1px solid #e9ecef;
    }

    #page-summarizer-modal .ps-title {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      color: #1a1a2e;
    }

    #page-summarizer-modal .ps-close {
      background: none;
      border: none;
      font-size: 24px;
      color: #868e96;
      cursor: pointer;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      transition: background 0.2s, color 0.2s;
    }

    #page-summarizer-modal .ps-close:hover {
      background: #f1f3f5;
      color: #495057;
    }

    #page-summarizer-modal .ps-page-title {
      padding: 12px 20px;
      font-size: 13px;
      color: #868e96;
      background: #f8f9fa;
      border-bottom: 1px solid #e9ecef;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #page-summarizer-modal .ps-content {
      padding: 20px;
      font-size: 15px;
      line-height: 1.7;
      color: #343a40;
      overflow-y: auto;
      flex: 1;
    }

    #page-summarizer-modal .ps-content.ps-loading {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      color: #868e96;
      padding: 40px 20px;
    }

    #page-summarizer-modal .ps-content.ps-error {
      color: #c53030;
      background: #fff5f5;
    }

    #page-summarizer-modal .ps-spinner {
      width: 20px;
      height: 20px;
      border: 2px solid #e9ecef;
      border-top-color: #4361ee;
      border-radius: 50%;
      animation: ps-spin 0.8s linear infinite;
    }

    @keyframes ps-spin {
      to { transform: rotate(360deg); }
    }

    #page-summarizer-modal .ps-footer {
      padding: 12px 20px;
      border-top: 1px solid #e9ecef;
      display: flex;
      justify-content: flex-end;
    }

    #page-summarizer-modal .ps-copy-btn {
      background: linear-gradient(135deg, #4361ee 0%, #3a56d4 100%);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    #page-summarizer-modal .ps-copy-btn:hover {
      background: linear-gradient(135deg, #3a56d4 0%, #2f47b8 100%);
      transform: translateY(-1px);
    }
  `;

  document.head.appendChild(styles);
  document.body.appendChild(modal);

  // Event listeners
  modal.querySelector('.ps-overlay').addEventListener('click', closeModal);
  modal.querySelector('.ps-close').addEventListener('click', closeModal);

  const copyBtn = modal.querySelector('.ps-copy-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(content).then(() => {
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.textContent = 'Copy to Clipboard';
        }, 2000);
      });
    });
  }

  // Close on Escape key
  document.addEventListener('keydown', handleEscape);
}

function handleEscape(e) {
  if (e.key === 'Escape') {
    closeModal();
  }
}

function closeModal() {
  if (modal) {
    modal.remove();
    modal = null;
  }
  const styles = document.getElementById('page-summarizer-styles');
  if (styles) {
    styles.remove();
  }
  document.removeEventListener('keydown', handleEscape);
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

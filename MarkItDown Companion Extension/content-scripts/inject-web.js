/**
 * MarkItDown Companion — Main World Web Interceptor & Bridge
 * Runs in the host page's MAIN world at document_start.
 * Intercepts auth tokens, RPC parameters, and global variables for ChatGPT & Gemini.
 */
(() => {
  'use strict';

  const BRIDGE_MARKER = 'markitdown-web-bridge';

  // State
  let chatgptAuth = {
    authorization: null,
    extraHeaders: {},
    updatedAt: 0
  };

  let geminiReqId = null;
  let geminiReqIdUpdatedAt = 0;
  let geminiExtHeaders = {};

  // ==========================================
  // Helper: Extract Header Value
  // ==========================================
  function getHeaderValue(headers, targetName) {
    if (!headers) return null;
    const lowerTarget = targetName.toLowerCase();

    if (headers instanceof Headers) {
      return headers.get(targetName) || null;
    }
    if (Array.isArray(headers)) {
      for (const [key, val] of headers) {
        if (key && key.toLowerCase() === lowerTarget) return val;
      }
      return null;
    }
    if (typeof headers === 'object') {
      for (const [key, val] of Object.entries(headers)) {
        if (key && key.toLowerCase() === lowerTarget) return val;
      }
    }
    return null;
  }

  function headersToObject(headers) {
    const result = {};
    if (!headers) return result;

    if (headers instanceof Headers) {
      headers.forEach((val, key) => {
        result[key] = val;
      });
      return result;
    }
    if (Array.isArray(headers)) {
      for (const [key, val] of headers) {
        if (key) result[key] = val;
      }
      return result;
    }
    if (typeof headers === 'object') {
      return { ...headers };
    }
    return result;
  }

  // ==========================================
  // ChatGPT Interceptor
  // ==========================================
  function setupChatGPTInterceptor() {
    const isChatGPT = window.location.hostname.includes('chatgpt.com') ||
                      window.location.hostname.includes('openai.com');
    if (!isChatGPT) return;

    // Hook fetch
    const originalFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string'
          ? input
          : input instanceof Request
            ? input.url
            : input instanceof URL
              ? input.href
              : '';

        if (url && url.includes('/backend-api/')) {
          const headers = (init && init.headers) || (input instanceof Request ? input.headers : null);
          if (headers) {
            const auth = getHeaderValue(headers, 'Authorization');
            if (auth) {
              chatgptAuth.authorization = auth;
              chatgptAuth.updatedAt = Date.now();
            }

            const allHeaders = headersToObject(headers);
            const extra = {};
            for (const [k, v] of Object.entries(allHeaders)) {
              const lower = k.toLowerCase();
              if (lower.startsWith('oai-') || lower.startsWith('chatgpt-')) {
                extra[lower] = v;
              }
            }
            if (Object.keys(extra).length > 0) {
              chatgptAuth.extraHeaders = { ...chatgptAuth.extraHeaders, ...extra };
              chatgptAuth.updatedAt = Date.now();
            }
          }
        }
      } catch {
        // Silent fail to preserve page functionality
      }
      return originalFetch.apply(this, arguments);
    };

    // Hook XHR as well
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    const originalXHRSetHeader = XMLHttpRequest.prototype.setRequestHeader;

    XMLHttpRequest.prototype.open = function (method, url) {
      this._mid_url = url;
      this._mid_headers = {};
      return originalXHROpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.setRequestHeader = function (header, value) {
      if (this._mid_headers) {
        this._mid_headers[header] = value;
      }
      return originalXHRSetHeader.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function () {
      try {
        const url = this._mid_url || '';
        if (typeof url === 'string' && url.includes('/backend-api/')) {
          const headers = this._mid_headers || {};
          const auth = getHeaderValue(headers, 'Authorization');
          if (auth) {
            chatgptAuth.authorization = auth;
            chatgptAuth.updatedAt = Date.now();
          }
          const extra = {};
          for (const [k, v] of Object.entries(headers)) {
            const lower = k.toLowerCase();
            if (lower.startsWith('oai-') || lower.startsWith('chatgpt-')) {
              extra[lower] = v;
            }
          }
          if (Object.keys(extra).length > 0) {
            chatgptAuth.extraHeaders = { ...chatgptAuth.extraHeaders, ...extra };
            chatgptAuth.updatedAt = Date.now();
          }
        }
      } catch {
        // Silent
      }
      return originalXHRSend.apply(this, arguments);
    };
  }

  // ==========================================
  // Gemini Interceptor
  // ==========================================
  function setupGeminiInterceptor() {
    const isGemini = window.location.hostname.includes('gemini.google.com');
    if (!isGemini) return;

    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    const originalXHRSetHeader = XMLHttpRequest.prototype.setRequestHeader;

    XMLHttpRequest.prototype.open = function (method, url) {
      this._mid_gemini_url = url;
      this._mid_gemini_headers = {};
      return originalXHROpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.setRequestHeader = function (header, value) {
      if (this._mid_gemini_headers && typeof header === 'string') {
        if (header.toLowerCase().startsWith('x-goog-ext-')) {
          this._mid_gemini_headers[header] = value;
        }
      }
      return originalXHRSetHeader.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function () {
      try {
        const url = this._mid_gemini_url;
        if (url && typeof url === 'string' && url.includes('/data/batchexecute')) {
          try {
            const parsedUrl = new URL(url, window.location.origin);
            const reqId = parsedUrl.searchParams.get('_reqid');
            if (reqId) {
              geminiReqId = reqId;
              geminiReqIdUpdatedAt = Date.now();
            }
          } catch {
            // Ignore parse errors
          }

          const headers = this._mid_gemini_headers;
          if (headers && Object.keys(headers).length > 0) {
            geminiExtHeaders = { ...geminiExtHeaders, ...headers };
          }
        }
      } catch {
        // Silent
      }
      return originalXHRSend.apply(this, arguments);
    };
  }

  // ==========================================
  // PostMessage Bridge
  // ==========================================
  function setupBridge() {
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      const data = event.data;
      if (!data || data.mid !== BRIDGE_MARKER) return;
      if (data.type !== 'REQUEST') return;

      const { requestId, action } = data;

      try {
        switch (action) {
          case 'getGeminiGlobalData': {
            const wiz = window.WIZ_global_data || null;
            postResponse(requestId, true, wiz);
            break;
          }
          case 'getGeminiLatestReqId': {
            postResponse(requestId, true, {
              reqId: geminiReqId,
              updatedAt: geminiReqIdUpdatedAt
            });
            break;
          }
          case 'getGeminiExtHeaders': {
            postResponse(requestId, true, geminiExtHeaders);
            break;
          }
          case 'getChatGPTAuthHeader': {
            postResponse(requestId, true, chatgptAuth);
            break;
          }
          default:
            postResponse(requestId, false, null, `Unknown bridge action: ${action}`);
        }
      } catch (err) {
        postResponse(requestId, false, null, err.message || String(err));
      }
    });
  }

  function postResponse(requestId, success, data, error = null) {
    window.postMessage({
      mid: BRIDGE_MARKER,
      type: 'RESPONSE',
      requestId,
      success,
      data,
      error
    }, '*');
  }

  // Initialize
  try {
    setupChatGPTInterceptor();
    setupGeminiInterceptor();
    setupBridge();
    console.log('[MarkItDown] inject-web initialized successfully');
  } catch (err) {
    console.warn('[MarkItDown] inject-web init error:', err);
  }
})();

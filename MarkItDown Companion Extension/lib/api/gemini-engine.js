/**
 * MarkItDown Companion — Gemini Ingestion Engine
 * batchexecute RPC (ID: hNvQHb) invocation, wrb.fr framing chunk unpacking,
 * Imagen image extraction, thinking block recovery, and citation resolution.
 */

// eslint-disable-next-line no-unused-vars
const GeminiEngine = (() => {
  'use strict';

  const BRIDGE_MARKER = 'markitdown-web-bridge';
  const RPC_ID = 'hNvQHb';
  const CHUNK_MARKER = 'wrb.fr';
  const PAGE_SIZE = 100;

  /**
   * Request data from main world inject-web.js
   */
  function requestFromBridge(action, payload = {}) {
    return new Promise((resolve) => {
      const requestId = 'mid-gem-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      const timeout = setTimeout(() => {
        window.removeEventListener('message', onMessage);
        resolve(null);
      }, 1500);

      function onMessage(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (!data || data.mid !== BRIDGE_MARKER || data.type !== 'RESPONSE') return;
        if (data.requestId === requestId) {
          clearTimeout(timeout);
          window.removeEventListener('message', onMessage);
          resolve(data.success ? data.data : null);
        }
      }

      window.addEventListener('message', onMessage);
      window.postMessage({
        mid: BRIDGE_MARKER,
        type: 'REQUEST',
        requestId,
        action,
        payload
      }, '*');
    });
  }

  /**
   * Extract Conversation ID from pathname
   */
  /**
   * Extract Conversation ID from pathname (must be a genuine ID, not 'app' or 'gem')
   */
  function getConversationId() {
    const pathname = window.location.pathname;
    const match = pathname.match(/\/(?:app|gem\/[^/]+)\/([a-zA-Z0-9_-]+)/i) ||
                  pathname.match(/\/app\/([a-zA-Z0-9_-]+)/i);
    if (match && match[1] && match[1] !== 'app' && match[1] !== 'gem') return match[1];

    const parts = pathname.split('/').filter(Boolean);
    const last = parts.length > 0 ? parts[parts.length - 1] : null;
    if (last && last !== 'app' && last !== 'gem' && last.length >= 8) {
      return last;
    }
    return null;
  }

  /**
   * Fallback scanner: extract WIZ_global_data from DOM inline script tags
   */
  function extractWizFromDom() {
    try {
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        const text = script.textContent || '';
        if (text.includes('WIZ_global_data') || text.includes('SNlM0e')) {
          const fSidMatch = text.match(/"FdrFJe":\s*"([^"]+)"/);
          const blMatch = text.match(/"cfb2h":\s*"([^"]+)"/);
          const atMatch = text.match(/"SNlM0e":\s*"([^"]+)"/);
          const basePathMatch = text.match(/"Im6cmf":\s*"([^"]+)"/);
          if (fSidMatch && atMatch) {
            return {
              FdrFJe: fSidMatch[1],
              cfb2h: blMatch ? blMatch[1] : '',
              SNlM0e: atMatch[1],
              Im6cmf: basePathMatch ? basePathMatch[1] : '/_/BardChatUi'
            };
          }
        }
      }
    } catch {}
    return null;
  }

  /**
   * Helper to safely traverse nested arrays/objects by path
   */
  function getNested(obj, path, fallback = undefined) {
    let curr = obj;
    for (const key of path) {
      if (curr === null || curr === undefined) return fallback;
      curr = curr[key];
    }
    return curr !== undefined ? curr : fallback;
  }

  /**
   * Flatten and collect strings from nested array
   */
  function collectStrings(arr) {
    if (!arr) return [];
    if (typeof arr === 'string') return [arr.trim()].filter(Boolean);
    if (Array.isArray(arr)) {
      const result = [];
      for (const item of arr) {
        result.push(...collectStrings(item));
      }
      return result;
    }
    return [];
  }

  /**
   * Parse batchexecute response text into parsed arrays
   */
  function parseBatchExecuteResponse(rawText) {
    try {
      let text = rawText;
      if (text.startsWith(")]}'\n") || text.startsWith(")]}'\r\n")) {
        text = text.replace(/^\)\]\}'\s*\r?\n/, '');
      }

      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      let startIndex = 0;

      for (let i = 0; i < lines.length; i++) {
        if (/^\d+$/.test(lines[i].trim())) {
          startIndex = i + 1;
          break;
        }
      }

      const parsedArrays = [];
      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!/^\d+$/.test(line) && line.startsWith('[') && line.endsWith(']')) {
          try {
            const parsed = JSON.parse(line);
            parsedArrays.push(parsed);
          } catch {
            // Ignore parse errors on individual frames
          }
        }
      }

      return parsedArrays;
    } catch (err) {
      throw new Error(`Failed to parse Gemini RPC envelope: ${err.message}`, { cause: err });
    }
  }

  /**
   * Extract chat data from parsed RPC arrays
   */
  function extractChatDataFromRPC(parsedArrays) {
    try {
      for (const group of parsedArrays) {
        if (!Array.isArray(group)) continue;
        for (const item of group) {
          if (Array.isArray(item) && item[0] === CHUNK_MARKER && item[1] === RPC_ID && item[2]) {
            const inner = JSON.parse(item[2]);
            const rawTurns = getNested(inner, [0], []);
            const continueCursor = getNested(inner, [1], '');

            return {
              continueCursor,
              rawTurns: Array.isArray(rawTurns) ? rawTurns : []
            };
          }
        }
      }
    } catch (err) {
      console.warn('[MarkItDown] Error extracting chat data from RPC:', err);
    }
    return null;
  }

  /**
   * Extract Imagen generated images from turn data (recursive search across all nodes)
   */
  function extractImagenImages(turn) {
    const images = [];
    const seen = new Set();

    const walker = (node) => {
      if (!node) return;
      if (typeof node === 'string') {
        if (/^https:\/\/lh\d*\.googleusercontent\.com\/gg/i.test(node)) {
          if (!seen.has(node)) {
            seen.add(node);
            images.push(node);
          }
        }
        return;
      }
      if (Array.isArray(node)) {
        for (const child of node) {
          walker(child);
        }
      }
    };

    try {
      walker(getNested(turn, [3], []));
    } catch {}

    return images;
  }

  /**
   * Clean citation markers like [cite_start] and [cite: 1]
   */
  function cleanCitations(text) {
    if (!text || typeof text !== 'string') return '';
    return text.replace(/\[cite_start\]/g, '').replace(/\[cite:\s*[^\]]+\]/g, '').trim();
  }

  /**
   * Transform a raw turn into user and assistant turns
   */
  function transformTurn(turn, convId) {
    const result = [];
    if (!Array.isArray(turn)) return result;

    // Detect timestamp if available in turn metadata
    let turnTimestamp = '';
    const rawTs = getNested(turn, [1], null) || getNested(turn, [4], null);
    if (typeof rawTs === 'number') {
      if (rawTs > 1000000000000) {
        turnTimestamp = new Date(rawTs).toLocaleString();
      } else if (rawTs > 1000000000) {
        turnTimestamp = new Date(rawTs * 1000).toLocaleString();
      }
    }

    // 1. User Ask Turn
    const askTexts = collectStrings(getNested(turn, [2, 0, 0], []));
    const userImages = [];

    // User attachments
    const attachments = getNested(turn, [2, 0, 4, 0, 3], []);
    if (Array.isArray(attachments)) {
      for (const att of attachments) {
        const url = getNested(att, [3], '');
        if (url && /^https?:\/\//.test(url)) {
          userImages.push(url);
        }
      }
    }

    if (askTexts.length > 0 || userImages.length > 0) {
      result.push({
        id: `${convId}_user_${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content: askTexts.join('\n\n').trim(),
        images: userImages,
        timestamp: turnTimestamp
      });
    }

    // 2. Assistant Answer Turn
    const answerFragments = collectStrings(getNested(turn, [3, 0, 0, 1], []));
    let answerText = cleanCitations(answerFragments.join('\n\n'));

    // Thinking block
    const thinkingParts = collectStrings(getNested(turn, [3, 0, 0, 37, 0, 0], []));
    if (thinkingParts.length > 0) {
      const thinkingFormatted = `> 💭 *Thinking:*\n> ${thinkingParts.join('\n> ').trim()}`;
      answerText = answerText ? `${thinkingFormatted}\n\n${answerText}` : thinkingFormatted;
    }

    // Imagen images
    const imagenImages = extractImagenImages(turn);

    if (answerText || imagenImages.length > 0) {
      result.push({
        id: `${convId}_assistant_${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        content: answerText,
        images: imagenImages,
        timestamp: turnTimestamp
      });
    }

    return result;
  }

  /**
   * Single page query to batchexecute
   */
  async function queryBatchExecutePage(convId, cursor = null) {
    let webData = await requestFromBridge('getGeminiGlobalData') || {};
    let fSid = webData.FdrFJe || '';
    let bl = webData.cfb2h || '';
    let at = webData.SNlM0e || '';
    let basePath = webData.Im6cmf || '/_/BardChatUi';

    // If bridge tokens are missing, fall back to DOM script extraction
    if (!fSid || !bl || !at) {
      const domWiz = extractWizFromDom();
      if (domWiz) {
        fSid = fSid || domWiz.FdrFJe;
        bl = bl || domWiz.cfb2h;
        at = at || domWiz.SNlM0e;
        basePath = basePath || domWiz.Im6cmf;
      }
    }

    if (!fSid || !bl || !at) {
      throw new Error(`Gemini global parameters missing (fSid=${fSid ? 'ok' : 'missing'}, bl=${bl ? 'ok' : 'missing'}, at=${at ? 'ok' : 'missing'})`);
    }

    const latestReqIdInfo = await requestFromBridge('getGeminiLatestReqId');
    let reqId = '100000';
    if (latestReqIdInfo?.reqId) {
      const parsed = parseInt(latestReqIdInfo.reqId, 10);
      if (!isNaN(parsed)) {
        reqId = (parsed + 100000).toString();
      }
    }

    const extHeaders = await requestFromBridge('getGeminiExtHeaders') || {};

    const url = new URL(`https://gemini.google.com${basePath}/data/batchexecute`);
    url.searchParams.set('rpcids', RPC_ID);
    url.searchParams.set('source-path', window.location.pathname);
    url.searchParams.set('bl', bl);
    url.searchParams.set('f.sid', fSid);
    url.searchParams.set('hl', 'en');
    url.searchParams.set('_reqid', reqId);
    url.searchParams.set('rt', 'c');

    const reqPayload = [
      `c_${convId}`,
      PAGE_SIZE,
      cursor || null,
      1,
      [0],
      [4],
      null,
      1
    ];

    const bodyParams = new URLSearchParams();
    bodyParams.append('f.req', JSON.stringify([[[RPC_ID, JSON.stringify(reqPayload), null, 'generic']]]));
    bodyParams.append('at', at);

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      ...extHeaders
    };

    const res = await fetch(url.toString(), {
      method: 'POST',
      credentials: 'include',
      headers,
      body: bodyParams.toString()
    });

    if (!res.ok) {
      throw new Error(`Gemini batchexecute returned status ${res.status}`);
    }

    const rawText = await res.text();
    const parsedArrays = parseBatchExecuteResponse(rawText);
    const chatData = extractChatDataFromRPC(parsedArrays);

    return chatData;
  }

  /**
   * Fetch full conversation via batchexecute pagination
   */
  async function fetchConversation(conversationId) {
    const convId = conversationId || getConversationId();
    if (!convId) {
      throw new Error('Could not extract Gemini conversation ID');
    }

    let cursor = null;
    const allTurns = [];
    const maxPages = 50;

    for (let page = 0; page < maxPages; page++) {
      const pageData = await queryBatchExecutePage(convId, cursor);
      if (!pageData || !pageData.rawTurns || pageData.rawTurns.length === 0) {
        break;
      }

      // Prepend turns (API returns newest to oldest)
      allTurns.unshift(...pageData.rawTurns);

      if (pageData.rawTurns.length < PAGE_SIZE || !pageData.continueCursor) {
        break;
      }

      cursor = pageData.continueCursor;
    }

    if (allTurns.length === 0) {
      throw new Error('No turns returned from Gemini batchexecute');
    }

    const rawMessages = [];
    for (const turn of allTurns) {
      const turns = transformTurn(turn, convId);
      rawMessages.push(...turns);
    }

    const messages = [];
    for (const msg of rawMessages) {
      const prev = messages.length > 0 ? messages[messages.length - 1] : null;
      if (prev && prev.role === msg.role) {
        if (msg.content) {
          prev.content = prev.content ? `${prev.content}\n\n${msg.content}` : msg.content;
        }
        if (msg.images && msg.images.length > 0) {
          prev.images = [...(prev.images || []), ...msg.images];
        }
        if (msg.timestamp) prev.timestamp = msg.timestamp;
      } else {
        messages.push({ ...msg });
      }
    }

    return {
      title: document.title.replace(/\s*-\s*Gemini.*$/i, '').trim() || 'Gemini Conversation',
      platform: 'Gemini',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
      messages
    };
  }

  return {
    getConversationId,
    fetchConversation,
    transformTurn,
    parseBatchExecuteResponse
  };
})();

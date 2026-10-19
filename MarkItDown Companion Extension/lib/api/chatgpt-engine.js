/**
 * MarkItDown Companion — ChatGPT Ingestion Engine
 * High-fidelity API ingestion with DAG branch reconstruction and AQ 6-worker pool
 * for resolving sediment:// and file-service:// private images.
 */

// eslint-disable-next-line no-unused-vars
const ChatGPTEngine = (() => {
  'use strict';

  const BRIDGE_MARKER = 'markitdown-web-bridge';

  /**
   * Request data from main world inject-web.js
   */
  function requestFromBridge(action, payload = {}) {
    return new Promise((resolve) => {
      const requestId = 'mid-req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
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
   * Extract Conversation ID from current URL
   */
  /**
   * Extract Conversation ID from current URL
   */
  function getConversationId() {
    const href = window.location.href;
    const cMatch = href.match(/\/c\/([a-f0-9-]+)/i);
    if (cMatch) return cMatch[1];
    const shareMatch = href.match(/\/share\/([a-f0-9-]+)/i);
    if (shareMatch) return shareMatch[1];
    return null;
  }

  /**
   * Check if current page is a public shared chat
   */
  function isSharedConversation() {
    return window.location.pathname.startsWith('/share/');
  }

  /**
   * Retrieve Auth Token via bridge or session endpoint fallback
   */
  async function getAuthToken() {
    // 1. Try intercepted token from inject-web
    try {
      const bridgeData = await requestFromBridge('getChatGPTAuthHeader');
      if (bridgeData && bridgeData.authorization) {
        return {
          token: bridgeData.authorization,
          extraHeaders: bridgeData.extraHeaders || {}
        };
      }
    } catch {
      // Ignore bridge failure and try fallback
    }

    // 2. Fallback to /api/auth/session endpoint
    try {
      const res = await fetch('/api/auth/session?unstable_client=true', {
        method: 'GET',
        credentials: 'include'
      });
      if (res.ok) {
        const session = await res.json();
        if (session && session.accessToken) {
          return {
            token: `Bearer ${session.accessToken}`,
            extraHeaders: {}
          };
        }
      }
    } catch (e) {
      console.warn('[MarkItDown] ChatGPT session fetch error:', e);
    }

    return null;
  }

  /**
   * Get device ID from cookie (direct or via background service worker)
   */
  async function getDeviceId() {
    try {
      const match = document.cookie.match(/(?:^|;\s*)oai-did=([^;]+)/);
      if (match) return decodeURIComponent(match[1]);
    } catch {}

    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        const res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: 'GET_COOKIE', url: 'https://chatgpt.com', name: 'oai-did' }, (response) => {
            if (chrome.runtime.lastError) resolve(null);
            else resolve(response?.value || null);
          });
        });
        if (res) return res;
      }
    } catch {}

    return null;
  }

  /**
   * Extract file ID from asset pointer URI (supports both file- and file_)
   */
  function extractFileId(uri) {
    if (!uri || typeof uri !== 'string') return null;
    const clean = uri.replace(/^(?:sediment|file-service):\/\//, '').split('?')[0];
    return /^file[-_][a-zA-Z0-9_-]+$/.test(clean) ? clean : null;
  }

  /**
   * AQ 6-worker pool: Resolve private asset pointers to signed download URLs
   */
  async function resolvePrivateAssets(mapping, conversationId, headers) {
    const fileTargets = new Map();

    const registerTarget = (fileId, updater) => {
      if (!fileId) return;
      const list = fileTargets.get(fileId) || [];
      list.push(updater);
      fileTargets.set(fileId, list);
    };

    // Scan all turns for asset pointers and attachments
    for (const node of Object.values(mapping || {})) {
      const message = node?.message;
      if (!message) continue;

      // Check content parts
      const parts = message.content?.parts || [];
      for (const part of parts) {
        if (typeof part === 'object' && part !== null) {
          if (part.content_type === 'image_asset_pointer' && part.asset_pointer) {
            const fid = extractFileId(part.asset_pointer);
            if (fid) {
              registerTarget(fid, (signedUrl) => {
                part.asset_pointer = signedUrl;
              });
            }
          }
        }
      }

      // Check attachments in metadata
      const attachments = message.metadata?.attachments || [];
      for (const att of attachments) {
        if (att.mime_type && att.mime_type.startsWith('image/') && !att.url && att.id) {
          const fid = extractFileId(att.id);
          if (fid) {
            registerTarget(fid, (signedUrl) => {
              att.url = signedUrl;
            });
          }
        }
      }
    }

    const fileIds = Array.from(fileTargets.keys());
    if (fileIds.length === 0) return;

    if (typeof ChatExporter !== 'undefined' && typeof ChatExporter.showHUD === 'function') {
      ChatExporter.showHUD(
        'Resolving High-Res Images...',
        'Chats with images take a little extra time to fetch authenticated media. Please wait while everything is properly loaded...'
      );
    }

    let index = 0;
    const concurrency = Math.min(6, fileIds.length);

    const worker = async () => {
      while (index < fileIds.length) {
        const fileId = fileIds[index++];
        const url = new URL(`/backend-api/files/download/${encodeURIComponent(fileId)}`, window.location.origin);
        url.searchParams.set('conversation_id', conversationId);
        url.searchParams.set('download_intent', 'false');
        url.searchParams.set('inline', 'true');
        url.searchParams.set('include_library_file_state', 'true');

        try {
          const res = await fetch(url.pathname + url.search, {
            method: 'GET',
            credentials: 'include',
            headers
          });

          if (!res.ok) continue;
          const data = await res.json();
          if (data && data.status === 'success' && data.download_url) {
            const updaters = fileTargets.get(fileId);
            if (updaters) {
              updaters.forEach((update) => update(data.download_url));
            }
          }
        } catch (err) {
          console.warn(`[MarkItDown] Could not resolve file ${fileId}:`, err);
        }
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }

  /**
   * Reconstruct conversation path from DAG mapping
   */
  function reconstructDAGBranch(mapping, currentNodeId) {
    if (!mapping || Object.keys(mapping).length === 0) return [];

    // 1. Identify root
    let root = mapping['client-created-root'];
    if (!root) {
      for (const node of Object.values(mapping)) {
        if (node && node.parent == null) {
          root = node;
          break;
        }
      }
    }
    if (!root) return [];

    // 2. Identify leaf node
    let leaf;
    if (currentNodeId && mapping[currentNodeId]) {
      leaf = mapping[currentNodeId];
    } else {
      // Find all reachable nodes from root
      const reachable = new Set();
      const queue = [root.id];
      while (queue.length > 0) {
        const curId = queue.pop();
        if (!curId || reachable.has(curId)) continue;
        reachable.add(curId);
        const node = mapping[curId];
        const children = Array.isArray(node?.children) ? node.children : [];
        queue.push(...children);
      }

      // Find leaves: reachable nodes without children in reachable set
      const leaves = [];
      for (const id of reachable) {
        const node = mapping[id];
        if (!node?.message) continue;
        const validChildren = (Array.isArray(node.children) ? node.children : []).filter((c) => reachable.has(c));
        if (validChildren.length === 0) {
          leaves.push(node);
        }
      }

      // Pick latest leaf by create_time
      leaves.sort((a, b) => (b.message?.create_time || 0) - (a.message?.create_time || 0));
      leaf = leaves[0] || null;
    }

    if (!leaf) return [];

    // 3. Walk backward from leaf to root
    const path = [];
    const visited = new Set();
    let curr = leaf.id;

    while (curr && !visited.has(curr)) {
      visited.add(curr);
      path.push(curr);
      if (curr === root.id) break;
      const node = mapping[curr];
      curr = node?.parent;
    }

    path.reverse();

    // 4. Extract turns along path
    const messages = [];

    for (const nodeId of path) {
      const node = mapping[nodeId];
      const msg = node?.message;
      if (!msg) continue;

      // Skip visually hidden or system messages
      if (msg.metadata?.is_visually_hidden_from_conversation === true) continue;
      const role = msg.author?.role;
      if (role !== 'user' && role !== 'assistant' && role !== 'tool') continue;

      // Filter out internal browser / search query logs from cluttering user turns
      if (role === 'tool' && (msg.author?.name === 'browser' || msg.author?.name === 'search' || msg.author?.name === 'dalle.text2im')) {
        const hasImgs = (msg.content?.parts || []).some((p) => p?.content_type === 'image_asset_pointer' || p?.image_url);
        if (!hasImgs && (!msg.metadata?.attachments || msg.metadata.attachments.length === 0)) {
          continue;
        }
      }

      const isToolMessage = role === 'tool';
      const isAssistantToolCall = role === 'assistant' && !!msg.recipient && msg.recipient !== 'all';

      const extracted = parseMessageContent(msg);

      // Internal tool execution nodes or assistant tool calls:
      // Never render raw JSON parameters or [Tool: ...] badges into conversation turns!
      // But preserve any images produced by internal tools (e.g. DALL-E, Code Interpreter plots).
      if (isToolMessage || isAssistantToolCall) {
        if (extracted.images.length > 0) {
          const prevMsg = messages.length > 0 ? messages[messages.length - 1] : null;
          if (prevMsg && prevMsg.role === 'assistant') {
            const set = new Set(prevMsg.images || []);
            extracted.images.forEach((img) => set.add(img));
            prevMsg.images = Array.from(set);
          } else {
            messages.push({
              id: msg.id || nodeId,
              role: 'assistant',
              content: '',
              htmlContent: '',
              images: extracted.images,
              timestamp: msg.create_time ? new Date(msg.create_time * 1000).toLocaleString() : '',
              metadata: {
                model: msg.metadata?.model_slug || ''
              }
            });
          }
        }
        continue;
      }

      if (extracted.content || extracted.images.length > 0) {
        const turnContent = extracted.content;
        const timestamp = msg.create_time ? new Date(msg.create_time * 1000).toLocaleString() : '';
        const model = msg.metadata?.model_slug || '';

        const prevMsg = messages.length > 0 ? messages[messages.length - 1] : null;

        if (role === 'assistant' && prevMsg && prevMsg.role === 'assistant') {
          if (turnContent) {
            prevMsg.content = prevMsg.content ? `${prevMsg.content}\n\n${turnContent}` : turnContent;
          }
          if (extracted.htmlContent) {
            prevMsg.htmlContent = prevMsg.htmlContent ? `${prevMsg.htmlContent}<br><br>${extracted.htmlContent}` : extracted.htmlContent;
          }
          if (extracted.images.length > 0) {
            const set = new Set(prevMsg.images || []);
            extracted.images.forEach((img) => set.add(img));
            prevMsg.images = Array.from(set);
          }
          if (timestamp) prevMsg.timestamp = timestamp;
          if (model) prevMsg.metadata = { ...(prevMsg.metadata || {}), model };
        } else {
          messages.push({
            id: msg.id || nodeId,
            role,
            content: turnContent,
            htmlContent: extracted.htmlContent,
            images: extracted.images,
            timestamp,
            metadata: {
              model
            }
          });
        }
      }
    }

    return messages;
  }

  /**
   * Helper to detect internal tool invocation/result JSON strings
   */
  function isInternalToolJson(str) {
    if (typeof str !== 'string') return false;
    const trimmed = str.trim();
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return false;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        if ('prompt' in parsed || 'skipped_mainline' in parsed || 'action' in parsed || 'command' in parsed || 'sandbox' in parsed || 'silent' in parsed || 'arguments' in parsed) {
          return true;
        }
      }
    } catch {}
    return false;
  }

  /**
   * Parse content parts, images, attachments, and code blocks from message
   */
  function parseMessageContent(msg) {
    const textParts = [];
    const images = [];

    // Direct content text if present
    if (typeof msg.content === 'string' && msg.content.trim()) {
      if (!isInternalToolJson(msg.content)) textParts.push(msg.content.trim());
    } else if (typeof msg.content?.text === 'string' && msg.content.text.trim()) {
      if (!isInternalToolJson(msg.content.text)) textParts.push(msg.content.text.trim());
    }

    // 1. Content parts
    const parts = msg.content?.parts || [];
    for (const part of parts) {
      if (typeof part === 'string' && part.trim()) {
        if (!isInternalToolJson(part)) {
          textParts.push(part);
        }
      } else if (typeof part === 'object' && part !== null) {
        // Skip internal tool payload objects
        if (part.prompt || part.skipped_mainline) {
          // Internal tool parameters — omit from conversational text
        } else if (typeof part.text === 'string' && part.text.trim()) {
          if (!isInternalToolJson(part.text)) {
            textParts.push(part.text.trim());
          }
        }
        // Image pointer
        if (part.content_type === 'image_asset_pointer' && part.asset_pointer) {
          if (/^https?:\/\//i.test(part.asset_pointer) || part.asset_pointer.startsWith('data:')) {
            images.push(part.asset_pointer);
          }
        } else if (part.content_type === 'audio_transcription' && part.text) {
          textParts.push(part.text);
        } else if (part.image_url) {
          images.push(part.image_url);
        }
      }
    }

    // 2. Attachments
    const attachments = msg.metadata?.attachments || [];
    for (const att of attachments) {
      if (att.url && (/^https?:\/\//i.test(att.url) || att.url.startsWith('data:'))) {
        images.push(att.url);
      } else if (att.extracted_content) {
        textParts.push(att.extracted_content);
      }
    }

    // 3. Aggregate result charts/images (e.g. Code Interpreter generated plots)
    const aggMessages = msg.metadata?.aggregate_result?.messages || [];
    for (const agg of aggMessages) {
      const aggParts = agg?.content?.parts || [];
      for (const p of aggParts) {
        if (typeof p === 'object' && p !== null) {
          if (p.asset_pointer && (/^https?:\/\//i.test(p.asset_pointer) || p.asset_pointer.startsWith('data:'))) {
            images.push(p.asset_pointer);
          } else if (p.image_url) {
            images.push(p.image_url);
          }
        }
      }
    }

    // 4. Thoughts / Reasoning blocks (if present)
    const thoughts = msg.metadata?.writing_blocks || [];
    for (const thought of thoughts) {
      if (thought.text && typeof thought.text === 'string' && thought.text.trim()) {
        textParts.unshift(`> 💭 *Thinking:*\n> ${thought.text.trim().replace(/\n/g, '\n> ')}`);
      }
    }

    const fullText = textParts.join('\n\n').trim();

    return {
      content: fullText,
      htmlContent: '',
      images
    };
  }

  /**
   * Fetch conversation from API (supports standard and public share links)
   */
  async function fetchConversation(conversationId) {
    const isShared = isSharedConversation();
    let auth = null;
    if (!isShared) {
      auth = await getAuthToken();
      if (!auth || !auth.token) {
        throw new Error('ChatGPT authentication token not available');
      }
    }

    const deviceId = await getDeviceId();
    const headers = {
      Accept: 'application/json'
    };
    if (auth && auth.token) {
      headers.Authorization = auth.token;
      Object.assign(headers, auth.extraHeaders || {});
    }
    if (deviceId) {
      headers['oai-device-id'] = deviceId;
    }

    const endpoint = isShared
      ? `/backend-api/share/${encodeURIComponent(conversationId)}`
      : `/backend-api/conversation/${encodeURIComponent(conversationId)}`;

    const res = await fetch(endpoint, {
      method: 'GET',
      credentials: 'include',
      headers
    });

    if (!res.ok) {
      throw new Error(`ChatGPT API returned status ${res.status}`);
    }

    const data = await res.json();

    // Resolve private assets if authenticated
    if (data && data.mapping && !isShared && auth) {
      await resolvePrivateAssets(data.mapping, conversationId, headers);
    }

    // Reconstruct active branch
    const messages = reconstructDAGBranch(data.mapping, data.current_node);

    return {
      title: data.title || 'ChatGPT Conversation',
      platform: 'ChatGPT',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
      messages
    };
  }

  return {
    getConversationId,
    getAuthToken,
    fetchConversation,
    reconstructDAGBranch,
    resolvePrivateAssets
  };
})();

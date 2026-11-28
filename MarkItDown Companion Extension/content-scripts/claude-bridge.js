/**
 * MarkItDown Companion — Claude Main World Bridge Script
 * Runs in the host page's context to:
 *   1. Capture page-context fetch traffic (SSE stream rate limit events).
 *   2. Query Claude's utilization REST endpoint using page credentials.
 *   3. Monitor SPA navigation events for active tabs.
 */
(() => {
  'use strict';

  const MARKER = 'MarkItDownBridge';

  // Capture original fetch before any framework/extension wrapping
  const originalFetch = window.fetch;

  // Wrap SPA history navigation methods
  const originalPushState = history.pushState.bind(history);
  const originalReplaceState = history.replaceState.bind(history);

  history.pushState = function (...args) {
    const result = originalPushState(...args);
    window.dispatchEvent(new CustomEvent('mid:urlchange'));
    return result;
  };

  history.replaceState = function (...args) {
    const result = originalReplaceState(...args);
    window.dispatchEvent(new CustomEvent('mid:urlchange'));
    return result;
  };

  // Intercept window fetch to capture SSE utilization updates and conversation loads
  window.fetch = async (...args) => {
    const url = toAbsoluteUrl(args[0]);
    const opts = args[1] || {};

    if (url && opts.method === 'POST' && (url.includes('/completion') || url.includes('/retry_completion'))) {
      post('mid:generation_start', {});
    }

    const response = await originalFetch.apply(window, args);

    try {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('event-stream')) {
        handleEventStream(response);
      }

      if (url && url.includes('/chat_conversations/') && url.includes('tree=')) {
        const meta = getConversationMeta(url);
        if (meta) {
          handleConversationResponse(meta, response);
        }
      }
    } catch (e) {
      // Best-effort; do not break host page
    }

    return response;
  };

  function toAbsoluteUrl(input) {
    if (typeof input === 'string') {
      if (input.startsWith('/')) return `${window.location.origin}${input}`;
      return input;
    }
    if (input instanceof URL) return input.href;
    if (input instanceof Request) return input.url;
    return '';
  }

  // Parse SSE data streams for message limit payloads
  async function handleEventStream(response) {
    try {
      const cloned = response.clone();
      const reader = cloned.body?.getReader?.();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r\n|\r|\n/);
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;

          try {
            const json = JSON.parse(raw);
            if (json?.type === 'message_limit' && json.message_limit) {
              post('mid:message_limit', json.message_limit);
            }
          } catch {
            // Ignore parse errors on individual SSE frames
          }
        }
      }
    } catch (e) {
      // Best-effort
    }
  }

  function getConversationMeta(url) {
    const match = url.match(/^https:\/\/(?:claude\.ai|claude\.nexustool\.in)\/api\/organizations\/([^/]+)\/chat_conversations\/([^/?]+)/);
    return match ? { orgId: match[1], conversationId: match[2] } : null;
  }

  async function handleConversationResponse({ orgId, conversationId }, response) {
    try {
      const cloned = response.clone();
      const data = await cloned.json();
      post('mid:conversation', { orgId, conversationId, data });
    } catch (e) {
      // Ignore parse failures
    }
  }

  function post(type, payload) {
    window.postMessage({ mid: MARKER, type, payload }, '*');
  }

  function postResponse(requestId, ok, payload, error) {
    window.postMessage({ mid: MARKER, type: 'mid:response', requestId, ok, payload, error }, '*');
  }

  // Handle requests from Content Script
  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.mid !== MARKER) return;
    if (data.type !== 'mid:request') return;

    const { requestId, kind, payload } = data;
    try {
      if (kind === 'usage') {
        const orgId = payload?.orgId;
        if (!orgId) throw new Error('Missing orgId');

        const res = await originalFetch(`${window.location.origin}/api/organizations/${orgId}/usage`, {
          method: 'GET',
          credentials: 'include'
        });

        if (!res.ok) {
          throw new Error(`API returned status ${res.status}`);
        }

        const json = await res.json();
        postResponse(requestId, true, json, null);
        return;
      }

      if (kind === 'conversation') {
        const orgId = payload?.orgId;
        const conversationId = payload?.conversationId;
        if (!orgId || !conversationId) throw new Error('Missing orgId/conversationId');

        const url = `${window.location.origin}/api/organizations/${orgId}/chat_conversations/${conversationId}?tree=true&rendering_mode=messages&render_all_tools=true`;
        const res = await originalFetch(url, {
          method: 'GET',
          credentials: 'include'
        });

        if (!res.ok) {
          throw new Error(`API returned status ${res.status}`);
        }

        const json = await res.json();
        post('mid:conversation', { orgId, conversationId, data: json });
        postResponse(requestId, true, json, null);
        return;
      }

      throw new Error(`Unknown request kind: ${kind}`);
    } catch (e) {
      postResponse(requestId, false, null, e?.message || String(e));
    }
  });

  console.log('[MarkItDown] Page-context bridge active');
})();

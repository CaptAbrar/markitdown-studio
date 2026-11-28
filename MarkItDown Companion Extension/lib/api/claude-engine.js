/**
 * MarkItDown Companion — Claude Ingestion Engine
 * Zero-hook cookie authentication, tree reconstruction, thinking block & artifact parsing,
 * image prefetching as base64, and cowork session event pagination.
 */

// eslint-disable-next-line no-unused-vars
const ClaudeEngine = (() => {
  'use strict';

  const ROOT_UUID = '00000000-0000-4000-8000-000000000000';

  function getApiOrigin() {
    try {
      if (window.location?.origin && window.location.origin !== 'null') {
        return window.location.origin;
      }
      if (window.location?.href) {
        return new URL(window.location.href).origin;
      }
    } catch {}
    return 'https://claude.ai';
  }

  /**
   * Extract Conversation or Session ID from URL
   */
  /**
   * Extract Conversation or Session ID from URL
   */
  function getConversationMeta() {
    const pathname = window.location.pathname;

    const coworkMatch = pathname.match(/^\/cowork\/(cse_[A-Za-z0-9_-]+)/i);
    if (coworkMatch) {
      return { id: coworkMatch[1], isCowork: true };
    }

    const chatMatch = pathname.match(/\/(?:chat|c|project\/[^/]+)\/([a-f0-9-]+)/i) ||
                      pathname.match(/\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
    if (chatMatch) {
      return { id: chatMatch[1], isCowork: false };
    }

    return null;
  }

  /**
   * Zero-hook auth: read lastActiveOrg cookie with background service worker fallback
   */
  async function getOrgId() {
    try {
      const match = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([^;]+)/);
      if (match) return decodeURIComponent(match[1]);
    } catch {}

    // Fallback: Query background service worker using "cookies" permission
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        const res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: 'GET_COOKIE', url: getApiOrigin(), name: 'lastActiveOrg' }, (response) => {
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
   * Map MIME type or language string to markdown language tag
   */
  function mapLanguage(typeOrMime) {
    if (!typeOrMime) return '';
    const map = {
      'application/vnd.ant.react': 'jsx',
      'application/vnd.ant.jsx': 'jsx',
      'text/jsx': 'jsx',
      'application/javascript': 'javascript',
      'text/javascript': 'javascript',
      'application/typescript': 'typescript',
      'text/typescript': 'typescript',
      'text/x-python': 'python',
      'application/x-python-code': 'python',
      'application/json': 'json',
      'text/json': 'json',
      'image/svg+xml': 'svg',
      'application/xml': 'xml',
      'text/xml': 'xml',
      'text/html': 'html',
      'application/xhtml+xml': 'html',
      'text/css': 'css',
      'text/markdown': 'markdown',
      'text/x-sh': 'bash',
      'application/x-sh': 'bash',
      'application/sql': 'sql',
      'text/x-sql': 'sql',
      'text/x-go': 'go',
      'text/x-rust': 'rust',
      'text/x-java': 'java',
      'text/x-c': 'c',
      'text/x-c++': 'cpp',
      'text/yaml': 'yaml'
    };

    if (map[typeOrMime]) return map[typeOrMime];
    const lower = typeOrMime.toLowerCase();
    for (const key of ['javascript', 'typescript', 'python', 'json', 'html', 'css', 'markdown', 'rust', 'go', 'java', 'sql', 'bash']) {
      if (lower.includes(key)) return key;
    }
    return 'text';
  }

  /**
   * Convert blob/attachment to base64 data URI (with background SW proxy fallback)
   */
  async function fetchImageAsBase64(url) {
    if (!url) return '';
    if (url.startsWith('data:')) return url;

    // 1. Try direct fetch
    try {
      const res = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'image/*' }
      });
      if (res.ok) {
        const blob = await res.blob();
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }
    } catch {
      // Fall through to background proxy
    }

    // 2. Try background service worker (bypasses CORS restrictions)
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        const b64 = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_AS_BASE64', url }, (response) => {
            if (chrome.runtime.lastError || !response?.success) resolve(null);
            else resolve(response.base64);
          });
        });
        if (b64) return b64;
      }
    } catch {}

    return url;
  }

  /**
   * Internal tool names that should NEVER be rendered in conversational exports
   */
  const INTERNAL_TOOL_NAMES = new Set([
    'view',
    'read_file',
    'write_file',
    'edit',
    'str_replace_editor',
    'bash',
    'repl',
    'memory_read',
    'memory_write',
    'memory_edit',
    'read_skill',
    'skill_read',
    'directory_list',
    'file_creator',
    'create_file',
    'glob',
    'grep'
  ]);

  /**
   * Parse message contents: text, thinking, artifacts, images, tools
   */
  async function parseTurnContent(msg) {
    const textBlocks = [];
    const images = [];

    const rawContent = Array.isArray(msg?.content) ? msg.content : [];

    for (const item of rawContent) {
      if (!item) continue;

      if (item.type === 'text' && typeof item.text === 'string' && item.text.trim()) {
        textBlocks.push(item.text.trim());
      } else if (item.type === 'thinking' && typeof item.thinking === 'string' && item.thinking.trim()) {
        textBlocks.push(`> 💭 *Thinking:*\n> ${item.thinking.trim().replace(/\n/g, '\n> ')}`);
      } else if (item.type === 'tool_use') {
        // Only keep user-facing artifacts or widgets! Strictly filter out all internal tools
        if (item.name === 'artifacts' && item.input) {
          const title = item.input.title ? `**${item.input.title}**\n` : '';
          const lang = mapLanguage(item.input.language || item.input.type);
          const code = item.input.content || '';
          textBlocks.push(`${title}\`\`\`${lang}\n${code}\n\`\`\``);
        } else if (item.name === 'visualize:show_widget' || item.input?.widget_code) {
          const code = item.input?.widget_code || item.input?.code || '';
          textBlocks.push(`\`\`\`html\n${code}\n\`\`\``);
        } else if (INTERNAL_TOOL_NAMES.has(item.name)) {
          // Internal tool call (view, memory_read, etc.) — strictly skip
        }
        // ALL other internal tool invocations are omitted!
      } else if (item.type === 'tool_result') {
        // Only extract user-facing images from tool results (e.g. image gallery)
        if (Array.isArray(item.content)) {
          for (const sub of item.content) {
            if (sub.type === 'image_gallery' && Array.isArray(sub.images)) {
              for (const img of sub.images) {
                if (img.url && /^https?:\/\//.test(img.url)) {
                  images.push(img.url);
                }
              }
            } else if (sub.type === 'image' && sub.source?.data) {
              const mediaType = sub.source.media_type || 'image/png';
              images.push(`data:${mediaType};base64,${sub.source.data}`);
            }
          }
        }
        // Never dump raw internal tool output text (file contents, memory status, bash logs) into conversation text!
      } else if (item.type === 'image' && item.source?.data) {
        // Direct base64 source
        const mediaType = item.source.media_type || 'image/png';
        images.push(`data:${mediaType};base64,${item.source.data}`);
      }
    }

    // Top-level msg.text fallback/preservation:
    // If msg.text exists and contains conversational text not yet included, add it or replace snippet
    if (typeof msg?.text === 'string' && msg.text.trim()) {
      const topText = msg.text.trim();
      const existingIdx = textBlocks.findIndex((b) => b.includes(topText) || topText.includes(b));
      if (existingIdx !== -1) {
        // If topText is longer than the snippet in textBlocks, upgrade snippet to the full text
        if (topText.length > textBlocks[existingIdx].length) {
          textBlocks[existingIdx] = topText;
        }
      } else {
        textBlocks.push(topText);
      }
    }

    // Attachments
    const attachments = Array.isArray(msg?.attachments) ? msg.attachments : [];
    for (const att of attachments) {
      if (att.extracted_content && typeof att.extracted_content === 'string') {
        const attText = att.extracted_content.trim();
        if (!textBlocks.some((b) => b.includes(attText))) {
          textBlocks.push(attText);
        }
      }
      if (att.url && /^https?:\/\//.test(att.url)) {
        const b64 = await fetchImageAsBase64(att.url);
        images.push(b64);
      }
    }

    // Files (uploaded by user)
    const files = Array.isArray(msg?.files) ? msg.files : [];
    for (const f of files) {
      if (f.file_url) {
        const b64 = await fetchImageAsBase64(f.file_url);
        images.push(b64);
      }
    }

    return {
      content: textBlocks.join('\n\n').trim(),
      images
    };
  }

  /**
   * Helper: Check if a node contains conversational text, artifacts, or images
   */
  function nodeHasContent(node) {
    if (!node) return false;
    if (typeof node.text === 'string' && node.text.trim().length > 0) return true;
    if (Array.isArray(node.content)) {
      for (const item of node.content) {
        if (!item) continue;
        if (item.type === 'text' && typeof item.text === 'string' && item.text.trim().length > 0) return true;
        if (item.type === 'thinking' && typeof item.thinking === 'string' && item.thinking.trim().length > 0) return true;
        if (item.type === 'tool_use' && (item.name === 'artifacts' || item.name === 'visualize:show_widget')) return true;
        if (item.type === 'image' && item.source?.data) return true;
      }
    }
    if (Array.isArray(node.attachments) && node.attachments.length > 0) return true;
    if (Array.isArray(node.files) && node.files.length > 0) return true;
    return false;
  }

  /**
   * Helper: Check if a node or any of its subtree descendants has conversational content
   */
  function subtreeHasContent(nodeUuid, childrenMap, byUuid, visitedSubtree = new Set()) {
    if (!nodeUuid || visitedSubtree.has(nodeUuid)) return false;
    visitedSubtree.add(nodeUuid);
    const node = byUuid.get(nodeUuid);
    if (nodeHasContent(node)) return true;
    const children = childrenMap.get(nodeUuid) || [];
    for (const child of children) {
      if (subtreeHasContent(child.uuid, childrenMap, byUuid, visitedSubtree)) return true;
    }
    return false;
  }

  /**
   * Reconstruct active conversation branch from chat_messages tree
   */
  function reconstructTreeBranch(data) {
    const messages = Array.isArray(data.chat_messages) ? data.chat_messages : [];
    if (messages.length === 0) return [];

    const byUuid = new Map(messages.filter((m) => m?.uuid).map((m) => [m.uuid, m]));

    // Build parent -> children map for robust tree descent
    const childrenMap = new Map();
    for (const m of messages) {
      if (m?.parent_message_uuid) {
        if (!childrenMap.has(m.parent_message_uuid)) {
          childrenMap.set(m.parent_message_uuid, []);
        }
        childrenMap.get(m.parent_message_uuid).push(m);
      }
    }

    // Find leaf
    let leafUuid = data.current_leaf_message_uuid;

    // If current_leaf_message_uuid exists, verify if it has children in the tree.
    // If it has children (e.g. an intermediate tool execution node), descend down to the true leaf!
    const descentVisited = new Set();
    if (leafUuid && byUuid.has(leafUuid)) {
      while (childrenMap.has(leafUuid) && childrenMap.get(leafUuid).length > 0 && !descentVisited.has(leafUuid)) {
        descentVisited.add(leafUuid);
        const children = childrenMap.get(leafUuid);
        children.sort((a, b) => {
          // 1. Prioritize child (or its subtree) that actually contains conversational content
          const hasContentA = subtreeHasContent(a.uuid, childrenMap, byUuid);
          const hasContentB = subtreeHasContent(b.uuid, childrenMap, byUuid);
          if (hasContentA !== hasContentB) return hasContentB ? 1 : -1;

          // 2. Sort by updated_at / created_at
          const tA = new Date(a.updated_at || a.created_at || 0).getTime();
          const tB = new Date(b.updated_at || b.created_at || 0).getTime();
          if (tB !== tA) return tB - tA;

          // 3. Sort by index
          return (b.index || 0) - (a.index || 0);
        });
        leafUuid = children[0].uuid;
      }
    }

    // If leafUuid is missing or points to a node without content, check if another leaf has content
    const selectedLeafNode = leafUuid ? byUuid.get(leafUuid) : null;
    const selectedLeafHasContent = nodeHasContent(selectedLeafNode);

    if (!leafUuid || !selectedLeafHasContent) {
      // Find all potential leaves (nodes without children)
      const potentialLeaves = messages.filter((m) => !childrenMap.has(m.uuid) || childrenMap.get(m.uuid).length === 0);

      if (potentialLeaves.length > 0) {
        potentialLeaves.sort((a, b) => {
          const hasContentA = nodeHasContent(a);
          const hasContentB = nodeHasContent(b);
          if (hasContentA !== hasContentB) return hasContentB ? 1 : -1;

          const idxA = a.index ?? -1;
          const idxB = b.index ?? -1;
          if (idxB !== idxA && idxA !== -1 && idxB !== -1) return idxB - idxA;

          const tA = new Date(a.updated_at || a.created_at || 0).getTime();
          const tB = new Date(b.updated_at || b.created_at || 0).getTime();
          return tB - tA;
        });

        if (!leafUuid || nodeHasContent(potentialLeaves[0])) {
          leafUuid = potentialLeaves[0]?.uuid || leafUuid;
        }
      }
    }

    if (!leafUuid) {
      return [...messages].sort((a, b) => (a.index || 0) - (b.index || 0));
    }

    // Walk backward to root
    const branch = [];
    const visited = new Set();
    let curr = leafUuid;

    while (curr && curr !== ROOT_UUID && !visited.has(curr)) {
      visited.add(curr);
      const m = byUuid.get(curr);
      if (!m) break;
      branch.push(m);
      curr = m.parent_message_uuid;
    }

    if (branch.length === 0 && messages.length > 0) {
      return [...messages].sort((a, b) => (a.index || 0) - (b.index || 0));
    }

    return branch.reverse();
  }

  /**
   * Fetch standard Claude chat conversation
   */
  async function fetchStandardConversation(orgId, conversationId) {
    const url = `${getApiOrigin()}/api/organizations/${encodeURIComponent(orgId)}/chat_conversations/${encodeURIComponent(conversationId)}?tree=True&rendering_mode=messages&render_all_tools=true`;

    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      }
    });

    if (!res.ok) {
      throw new Error(`Claude API returned status ${res.status}`);
    }

    const data = await res.json();
    const branch = reconstructTreeBranch(data);

    const parsedMessages = [];
    for (const turn of branch) {
      // Determine if this message is purely a tool result
      const isToolResultOnly = Array.isArray(turn.content) &&
        turn.content.length > 0 &&
        turn.content.every((c) => c?.type === 'tool_result');

      const role = (turn.sender === 'human' && !isToolResultOnly) ? 'user' : 'assistant';
      const parsed = await parseTurnContent(turn);

      // Skip nodes that yielded zero user-facing content (e.g. intermediate tool executions or file reads)
      if (!parsed.content && parsed.images.length === 0) continue;

      const timestamp = turn.created_at ? new Date(turn.created_at).toLocaleString() : '';
      const model = turn.model || '';

      const prevMsg = parsedMessages.length > 0 ? parsedMessages[parsedMessages.length - 1] : null;

      // Consolidate consecutive assistant messages into a single coherent turn
      if (role === 'assistant' && prevMsg && prevMsg.role === 'assistant') {
        if (parsed.content) {
          prevMsg.content = prevMsg.content ? `${prevMsg.content}\n\n${parsed.content}` : parsed.content;
        }
        if (parsed.images.length > 0) {
          prevMsg.images = [...(prevMsg.images || []), ...parsed.images];
        }
        if (timestamp) {
          prevMsg.timestamp = timestamp;
        }
        if (model) {
          prevMsg.metadata = { ...(prevMsg.metadata || {}), model };
        }
      } else {
        parsedMessages.push({
          id: turn.uuid,
          role,
          content: parsed.content,
          htmlContent: '',
          images: parsed.images,
          timestamp,
          metadata: {
            model
          }
        });
      }
    }

    return {
      title: data.name || 'Claude Conversation',
      platform: 'Claude',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
      messages: parsedMessages
    };
  }

  /**
   * Fetch and reconstruct Claude Cowork Session
   */
  async function fetchCoworkSession(orgId, sessionId) {
    const maxPages = 100;
    const eventsMap = new Map();
    let cursor = null;

    for (let page = 0; page < maxPages; page++) {
      const url = new URL(`${getApiOrigin()}/v1/code/sessions/${encodeURIComponent(sessionId)}/events`);
      url.searchParams.set('limit', '100');
      if (cursor) url.searchParams.set('cursor', cursor);

      const headers = {
        Accept: 'application/json',
        'anthropic-beta': 'ccr-byoc-2025-07-29',
        'anthropic-client-feature': 'ccr',
        'anthropic-client-platform': 'web_claude_ai'
      };
      if (orgId) headers['x-organization-uuid'] = orgId;

      const res = await fetch(url.toString(), {
        method: 'GET',
        credentials: 'include',
        headers
      });

      if (!res.ok) {
        throw new Error(`Cowork API returned status ${res.status}`);
      }

      const body = await res.json();
      const events = Array.isArray(body.data) ? body.data : [];

      for (const ev of events) {
        const id = ev.event_id || `${ev.sequence_num}:${ev.event_type}`;
        eventsMap.set(id, ev);
      }

      const nextCursor = body.next_cursor;
      if (!nextCursor || events.length === 0 || nextCursor === cursor) break;
      cursor = nextCursor;
    }

    const sortedEvents = Array.from(eventsMap.values()).sort(
      (a, b) => Number(a.sequence_num || 0) - Number(b.sequence_num || 0)
    );

    // Transform cowork events into turns
    const messages = [];
    for (const ev of sortedEvents) {
      if (ev.event_type === 'user_message') {
        let text = '';
        if (typeof ev.payload?.text === 'string') {
          text = ev.payload.text;
        } else if (typeof ev.payload?.content === 'string') {
          text = ev.payload.content;
        } else if (Array.isArray(ev.payload?.content)) {
          text = ev.payload.content
            .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('\n\n');
        }
        if (text && text.trim()) {
          messages.push({
            id: ev.event_id,
            role: 'user',
            content: text.trim(),
            images: [],
            timestamp: ev.created_at ? new Date(ev.created_at).toLocaleString() : ''
          });
        }
      } else if (ev.event_type === 'assistant_message') {
        let text = '';
        if (typeof ev.payload?.text === 'string') {
          text = ev.payload.text;
        } else if (typeof ev.payload?.content === 'string') {
          text = ev.payload.content;
        } else if (Array.isArray(ev.payload?.content)) {
          text = ev.payload.content
            .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('\n\n');
        }
        if (text && text.trim()) {
          const prev = messages.length > 0 ? messages[messages.length - 1] : null;
          if (prev && prev.role === 'assistant') {
            prev.content = prev.content ? `${prev.content}\n\n${text.trim()}` : text.trim();
            if (ev.created_at) prev.timestamp = new Date(ev.created_at).toLocaleString();
          } else {
            messages.push({
              id: ev.event_id,
              role: 'assistant',
              content: text.trim(),
              images: [],
              timestamp: ev.created_at ? new Date(ev.created_at).toLocaleString() : ''
            });
          }
        }
      }
    }

    return {
      title: `Claude Cowork Session (${sessionId})`,
      platform: 'Claude',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
      messages
    };
  }

  /**
   * Main entry point for Claude conversation fetching
   */
  async function fetchConversation() {
    const meta = getConversationMeta();
    if (!meta) {
      throw new Error('Could not extract conversation or session ID from URL');
    }

    const orgId = await getOrgId();
    if (!orgId) {
      throw new Error('Claude organization ID (lastActiveOrg) cookie not found');
    }

    if (meta.isCowork) {
      return await fetchCoworkSession(orgId, meta.id);
    } else {
      return await fetchStandardConversation(orgId, meta.id);
    }
  }

  return {
    getConversationMeta,
    getOrgId,
    fetchConversation,
    fetchStandardConversation,
    fetchCoworkSession
  };
})();

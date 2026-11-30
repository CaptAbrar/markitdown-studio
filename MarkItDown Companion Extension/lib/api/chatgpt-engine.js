/**
 * MarkItDown Companion — ChatGPT Ingestion Engine (v2)
 * High-fidelity ChatGPT API & Share Page ingestion engine:
 *  - Auth + extraHeaders (chatgpt-*, oai-*) merging with session fallback
 *  - Active DAG branch reconstruction with multi-node assistant turn consolidation
 *  - 6-worker concurrent media resolver (files/download -> estuary/content -> DOM fallback)
 *  - Full content_references & Unicode PUA token (\uE200-\uE202) resolution
 *    (citations, entities, image_group, shopping_card, charts_widget_v2, writing_block)
 *  - :::writing{...} & Canvas (canmore.create_textdoc / update_textdoc) recovery
 *  - model_dil_v* fallbackMarkdown & opGenui AsyncImage/AsyncImageGroup extraction
 *  - sandbox:/mnt/data/... delivered_files & non-image user attachments
 *  - Reasoning / thoughts (content_type === 'thoughts') preservation
 *  - Code-safe LaTeX delimiter normalization (\[...\], \(...\), \\[...\\], \\(...\\))
 */

// eslint-disable-next-line no-unused-vars
const ChatGPTEngine = (() => {
  'use strict';

  const BRIDGE_MARKER = 'markitdown-web-bridge';
  const PUA_START = '\uE200';
  const PUA_END = '\uE201';
  const PUA_SEP = '\uE202';
  const MAX_IMAGE_GROUP_ITEMS = 6;
  const MAX_PRODUCT_IMAGES = 3;
  const MAX_GENUI_IMAGES = 15;

  const IGNORED_PATH_FOLDERS = new Set([
    'claude', 'home', 'outputs', 'output', 'user-data', 'mnt', 'tmp', 'workspace', 'files'
  ]);

  const EXT_TO_MIME = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    zip: 'application/zip',
    md: 'text/markdown',
    txt: 'text/plain',
    csv: 'text/csv',
    html: 'text/html',
    htm: 'text/html',
    json: 'application/json',
    py: 'text/x-python',
    js: 'application/javascript',
    ts: 'application/typescript',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml'
  };

  function isPlainObject(val) {
    return typeof val === 'object' && val !== null && !Array.isArray(val);
  }

  function isHttpUrl(val) {
    return typeof val === 'string' && /^https?:\/\//i.test(val.trim());
  }

  function isHttpOrDataUrl(val) {
    return typeof val === 'string' && (/^https?:\/\//i.test(val.trim()) || val.trim().startsWith('data:image/'));
  }

  function nonEmptyStr(val) {
    return typeof val === 'string' && val.trim() ? val.trim() : undefined;
  }

  function toFiniteNum(val) {
    const n = typeof val === 'number'
      ? val
      : (typeof val === 'string' && val.trim() ? Number(val) : NaN);
    return Number.isFinite(n) ? n : undefined;
  }

  function safeJsonParse(str) {
    if (typeof str !== 'string') return undefined;
    try {
      return JSON.parse(str);
    } catch {
      return undefined;
    }
  }

  function escapeMdBrackets(str) {
    return String(str || '').replace(/[\\[\]]/g, '\\$&').replace(/\s+/g, ' ').trim();
  }

  function guessMimeFromPath(filePath) {
    const name = String(filePath || '').split('/').filter(Boolean).pop() || '';
    const ext = name.includes('.') ? (name.split('.').pop() || '').toLowerCase() : '';
    return EXT_TO_MIME[ext] || 'application/octet-stream';
  }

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
   * Order matters: check /c/ before /g/ so Custom GPT chats (/g/g-xxx/c/uuid) match the conversation UUID.
   */
  function getConversationId() {
    const href = window.location.href;
    const cMatch = href.match(/\/c\/([a-f0-9-]+)/i);
    if (cMatch) return cMatch[1];
    const shareMatch = href.match(/\/share\/([a-f0-9-]+)/i);
    if (shareMatch) return shareMatch[1];
    const ggMatch = href.match(/\/gg\/([a-f0-9-]+)/i);
    if (ggMatch) return ggMatch[1];
    const gMatch = href.match(/\/g\/([a-f0-9-]{8,})(?:[/?#]|$)/i);
    if (gMatch) return gMatch[1];
    return null;
  }

  /**
   * Check if current page is a public shared chat
   */
  function isSharedConversation() {
    return /^\/share\/[a-f0-9-]+(?:\/|$)/i.test(window.location.pathname);
  }

  /**
   * Retrieve Auth Token via bridge or session endpoint fallback,
   * ALWAYS preserving captured extraHeaders (e.g. chatgpt-account-id for Team/Enterprise workspaces).
   */
  async function getAuthToken() {
    let bridgeData = null;
    try {
      bridgeData = await requestFromBridge('getChatGPTAuthHeader');
    } catch {
      // Ignore bridge failure
    }

    const extraHeaders = (bridgeData && isPlainObject(bridgeData.extraHeaders))
      ? { ...bridgeData.extraHeaders }
      : {};

    if (bridgeData && bridgeData.authorization) {
      return {
        token: bridgeData.authorization,
        extraHeaders
      };
    }

    // Fallback to /api/auth/session endpoint while keeping captured extraHeaders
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
            extraHeaders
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
          chrome.runtime.sendMessage(
            { type: 'GET_COOKIE', url: window.location.origin || 'https://chatgpt.com', name: 'oai-did' },
            (response) => {
              if (chrome.runtime.lastError) resolve(null);
              else resolve(response?.value || null);
            }
          );
        });
        if (res) return res;
      }
    } catch {}

    return null;
  }

  /**
   * Extract file ID from asset pointer URI (supports sediment://, file-service://, file_..., file-...)
   */
  function extractFileId(uri) {
    if (!uri || typeof uri !== 'string') return null;
    if (/^https?:\/\//i.test(uri) || uri.startsWith('data:')) return null;
    const clean = uri.replace(/^(?:sediment|file-service):\/\//i, '').split('?')[0].trim();
    return /^file[-_][a-zA-Z0-9_-]+$/.test(clean) ? clean : null;
  }

  /**
   * Extract query parameters embedded inside sediment:// or file-service:// URIs
   */
  function extractPointerParams(uri) {
    if (!uri || typeof uri !== 'string') return new URLSearchParams();
    const qIdx = uri.indexOf('?');
    return new URLSearchParams(qIdx === -1 ? '' : uri.slice(qIdx + 1));
  }

  /**
   * Convert a Blob into a Base64 data URI
   */
  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Scan live DOM <img> elements for an already-loaded image matching a ChatGPT fileId
   */
  function findLiveDomImageForFileId(fileId) {
    if (!fileId || typeof document === 'undefined') return null;
    try {
      const imgs = document.querySelectorAll('img');
      for (const img of imgs) {
        const src = img.currentSrc || img.src || img.getAttribute('data-src') || '';
        if (!src || !src.includes(fileId)) continue;
        // Prefer drawing already-loaded DOM image straight to base64 if not tainted
        if (img.complete && img.naturalWidth > 0) {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');
            if (dataUrl && dataUrl.length > 100) return dataUrl;
          } catch {
            // Tainted canvas — return live URL
          }
        }
        if (isHttpOrDataUrl(src)) return src;
      }
    } catch {}
    return null;
  }

  /**
   * 6-worker concurrent pool: Resolve ALL private asset pointers (parts, attachments,
   * and Code Interpreter aggregate_result plots) to signed download URLs or inline data URIs.
   * Supports both authenticated chats (conversation_id) and shared chats (shared_conversation_id).
   */
  async function resolvePrivateAssets(mapping, conversationId, headers, options = {}) {
    const isShared = !!options.isShared;
    const fileTargets = new Map();

    const registerTarget = (rawUri, updater) => {
      const fileId = extractFileId(rawUri);
      if (!fileId) return;
      let entry = fileTargets.get(fileId);
      if (!entry) {
        entry = { rawUri, updaters: [] };
        fileTargets.set(fileId, entry);
      }
      entry.updaters.push(updater);
    };

    const scanParts = (parts) => {
      if (!Array.isArray(parts)) return;
      for (const part of parts) {
        if (!isPlainObject(part)) continue;
        if (part.content_type === 'image_asset_pointer' && typeof part.asset_pointer === 'string') {
          registerTarget(part.asset_pointer, (resolved) => {
            part.asset_pointer = resolved;
          });
        } else if (typeof part.asset_pointer === 'string' && extractFileId(part.asset_pointer)) {
          registerTarget(part.asset_pointer, (resolved) => {
            part.asset_pointer = resolved;
          });
        }
      }
    };

    // Scan every node in the conversation mapping
    for (const node of Object.values(mapping || {})) {
      const message = node?.message;
      if (!message) continue;

      // 1. Direct content.parts
      scanParts(message.content?.parts);

      // 2. Metadata attachments (images)
      const attachments = Array.isArray(message.metadata?.attachments) ? message.metadata.attachments : [];
      for (const att of attachments) {
        if (!isPlainObject(att)) continue;
        const isImg = typeof att.mime_type === 'string' && att.mime_type.startsWith('image/');
        if (isImg) {
          if (typeof att.url === 'string' && extractFileId(att.url)) {
            registerTarget(att.url, (resolved) => { att.url = resolved; });
          } else if (!att.url && typeof att.id === 'string') {
            registerTarget(att.id, (resolved) => { att.url = resolved; });
          }
        }
      }

      // 3. Code Interpreter aggregate_result.messages (matplotlib / seaborn / PIL outputs)
      const aggMessages = Array.isArray(message.metadata?.aggregate_result?.messages)
        ? message.metadata.aggregate_result.messages
        : [];
      for (const agg of aggMessages) {
        scanParts(agg?.content?.parts);
        if (typeof agg?.image_url === 'string' && extractFileId(agg.image_url)) {
          registerTarget(agg.image_url, (resolved) => { agg.image_url = resolved; });
        }
      }
    }

    const fileEntries = Array.from(fileTargets.entries());
    if (fileEntries.length === 0) return;

    if (typeof ChatExporter !== 'undefined' && typeof ChatExporter.showHUD === 'function') {
      ChatExporter.showHUD(
        'Resolving High-Res Images...',
        `Fetching ${fileEntries.length} authenticated ChatGPT image${fileEntries.length > 1 ? 's' : ''}...`
      );
    }

    let cursor = 0;
    const concurrency = Math.min(6, fileEntries.length);

    const resolveSingleFile = async (fileId, rawUri) => {
      const origin = window.location.origin || 'https://chatgpt.com';

      // Layer 1: /backend-api/files/download/<fileId>
      try {
        const url = new URL(`/backend-api/files/download/${encodeURIComponent(fileId)}`, origin);
        if (isShared) {
          const params = extractPointerParams(rawUri);
          if (!params.has('shared_conversation_id') && conversationId) {
            params.set('shared_conversation_id', conversationId);
          }
          url.search = params.toString();
        } else {
          if (conversationId) url.searchParams.set('conversation_id', conversationId);
          url.searchParams.set('download_intent', 'false');
          url.searchParams.set('inline', 'true');
          url.searchParams.set('include_library_file_state', 'true');
        }

        const res = await fetch(url.pathname + url.search, {
          method: 'GET',
          credentials: 'include',
          headers
        });

        if (res.ok) {
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('application/json')) {
            const data = await res.json();
            if (data && data.status === 'success' && isHttpUrl(data.download_url)) {
              return data.download_url;
            }
          } else if (ct.startsWith('image/')) {
            const blob = await res.blob();
            const dataUrl = await blobToDataUrl(blob);
            if (dataUrl && dataUrl.startsWith('data:image/')) return dataUrl;
          }
        }
      } catch (err) {
        console.warn(`[MarkItDown] files/download failed for ${fileId}:`, err);
      }

      // Layer 2: /backend-api/estuary/content?id=<fileId> (modern ChatGPT sediment media endpoint)
      if (!isShared) {
        try {
          const estuaryUrl = new URL('/backend-api/estuary/content', origin);
          estuaryUrl.searchParams.set('id', fileId);
          if (conversationId) estuaryUrl.searchParams.set('conversation_id', conversationId);
          const estuaryHeaders = { ...headers, Accept: 'image/*,*/*' };
          const res = await fetch(estuaryUrl.pathname + estuaryUrl.search, {
            method: 'GET',
            credentials: 'include',
            headers: estuaryHeaders
          });
          if (res.ok) {
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (ct.startsWith('image/')) {
              const blob = await res.blob();
              const dataUrl = await blobToDataUrl(blob);
              if (dataUrl && dataUrl.startsWith('data:image/')) return dataUrl;
            }
          }
        } catch (err) {
          console.warn(`[MarkItDown] estuary/content failed for ${fileId}:`, err);
        }
      }

      // Layer 3: Live DOM fallback (if image is already rendered on the page)
      return findLiveDomImageForFileId(fileId);
    };

    const worker = async () => {
      while (cursor < fileEntries.length) {
        const [fileId, entry] = fileEntries[cursor++];
        const resolved = await resolveSingleFile(fileId, entry.rawUri);
        if (resolved) {
          entry.updaters.forEach((update) => update(resolved));
        }
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }

  // =========================================================================
  // LaTeX Delimiter Normalization (Code-Fence & Inline-Code Safe)
  // =========================================================================

  /**
   * Normalize ChatGPT's LaTeX delimiters outside code fences and inline code:
   *  - \[...\] and \\[...\\] -> $$...$$
   *  - \(...\) and \\(...\\) -> $...$
   *  - \$\$...\$\$ -> $$...$$
   *  - \$...\$ -> $...$
   */
  function normalizeMathDelimiters(text) {
    if (typeof text !== 'string' || !text) return text || '';

    // Split text into protected code tokens (fenced blocks & inline code) and raw markdown segments
    const codePlaceholders = [];
    const tokenPrefix = '\u0000MIDCODE';
    const tokenSuffix = '\u0000';

    // Protect fenced code blocks first (``` or ~~~), then inline code (`...`)
    let masked = text.replace(/(^|\n)( {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n {0,3}\3[ \t]*(?=\n|$))/g, (m, lead, block) => {
      const idx = codePlaceholders.push(block) - 1;
      return `${lead}${tokenPrefix}${idx}${tokenSuffix}`;
    });

    masked = masked.replace(/(`+)([^\n`]|`(?!\1))+?\1/g, (m) => {
      const idx = codePlaceholders.push(m) - 1;
      return `${tokenPrefix}${idx}${tokenSuffix}`;
    });

    // Normalize display math: \[ ... \] and \\[ ... \\]
    masked = masked.replace(/\\{1,2}\[([\s\S]*?)\\{1,2}\]/g, (_m, inner) => {
      const trimmed = inner.trim();
      if (!trimmed) return '';
      return trimmed.includes('\n') ? `\n$$\n${trimmed}\n$$\n` : `$$${trimmed}$$`;
    });

    // Normalize inline math: \( ... \) and \\( ... \\)
    masked = masked.replace(/\\{1,2}\(([\s\S]*?)\\{1,2}\)/g, (_m, inner) => {
      const trimmed = inner.trim();
      if (!trimmed) return '';
      return `$${trimmed}$`;
    });

    // Normalize escaped $$ and $
    masked = masked.replace(/\\\$\$([\s\S]*?)\\\$\$/g, (_m, inner) => `$$${inner}$$`);
    masked = masked.replace(/\\\$([^\n$]+?)\\\$/g, (_m, inner) => `$${inner}$`);

    // Restore protected code blocks
    if (codePlaceholders.length > 0) {
      // eslint-disable-next-line no-control-regex
      masked = masked.replace(/\u0000MIDCODE(\d+)\u0000/g, (_m, idxStr) => codePlaceholders[Number(idxStr)] || '');
    }

    return masked;
  }

  // =========================================================================
  // Charts (charts_widget_v2) Parser & Markdown Table Serializer
  // =========================================================================

  function extractNumericSeries(rows, key) {
    const vals = rows.map((r) => toFiniteNum(r[key]));
    return vals.every((v) => v !== undefined) ? vals : undefined;
  }

  function parseChartWidgetContent(content) {
    if (!isPlainObject(content)) return undefined;
    const style = content.chartType;
    if (style !== 'bar' && style !== 'line' && style !== 'scatter' && style !== 'pie') return undefined;
    if (!Array.isArray(content.data) || content.data.length === 0 || !content.data.every(isPlainObject)) return undefined;

    const rows = content.data;
    const meta = isPlainObject(content.meta) ? content.meta : {};
    const base = {
      title: nonEmptyStr(meta.title),
      description: nonEmptyStr(meta.description),
      footer: nonEmptyStr(meta.footer),
      style
    };

    if (style === 'pie') {
      const nameKey = nonEmptyStr(content.nameKey);
      const valueKey = nonEmptyStr(content.valueKey);
      const values = valueKey ? extractNumericSeries(rows, valueKey) : undefined;
      if (!nameKey || !valueKey || !values) return undefined;
      const seriesMeta = Array.isArray(content.series)
        ? content.series.find((s) => isPlainObject(s) && s.dataKey === valueKey)
        : undefined;
      return {
        ...base,
        xAxis: {
          title: nonEmptyStr(content.xAxis?.label) || nonEmptyStr(content.xAxis?.title),
          data: rows.map((r, idx) => String(r[nameKey] ?? idx + 1))
        },
        yAxis: {
          title: nonEmptyStr(content.yAxis?.label) || nonEmptyStr(content.yAxis?.title)
        },
        series: [{
          name: (isPlainObject(seriesMeta) && nonEmptyStr(seriesMeta.label)) || valueKey,
          values,
          prefix: isPlainObject(seriesMeta) ? nonEmptyStr(seriesMeta.valuePrefix) : undefined,
          suffix: isPlainObject(seriesMeta) ? nonEmptyStr(seriesMeta.valueSuffix) : undefined
        }]
      };
    }

    const xKey = nonEmptyStr(content.xKey) || nonEmptyStr(content.xAxis?.dataKey);
    const seriesSpecs = Array.isArray(content.series) ? content.series : [];
    const parsedSeries = [];

    for (const s of seriesSpecs) {
      if (!isPlainObject(s)) continue;
      const dataKey = nonEmptyStr(s.dataKey);
      if (!dataKey) continue;
      const values = extractNumericSeries(rows, dataKey);
      if (!values) continue;
      const item = {
        name: nonEmptyStr(s.label) || dataKey,
        values,
        prefix: nonEmptyStr(s.valuePrefix),
        suffix: nonEmptyStr(s.valueSuffix)
      };
      if (style === 'scatter' && xKey) {
        const xVals = extractNumericSeries(rows, xKey);
        if (!xVals) continue;
        item.xValues = xVals;
      }
      parsedSeries.push(item);
    }

    if (parsedSeries.length === 0) return undefined;

    return {
      ...base,
      xAxis: {
        title: nonEmptyStr(content.xAxis?.label) || nonEmptyStr(content.xAxis?.title),
        data: style === 'scatter'
          ? undefined
          : rows.map((r, idx) => String((xKey && r[xKey] !== undefined ? r[xKey] : undefined) ?? idx + 1))
      },
      yAxis: {
        title: nonEmptyStr(content.yAxis?.label) || nonEmptyStr(content.yAxis?.title),
        min: toFiniteNum(content.yAxis?.min)
      },
      series: parsedSeries
    };
  }

  function formatChartVal(val, series) {
    if (val === undefined || val === null) return '—';
    const num = Number.isFinite(val) ? Number(val.toFixed(2)) : val;
    return `${series?.prefix || ''}${num}${series?.suffix || ''}`;
  }

  function chartToMarkdown(chart) {
    if (!chart || !Array.isArray(chart.series) || chart.series.length === 0) return '';
    const escCell = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const buildTable = (headers, rows, aligns) => {
      const headLine = `| ${headers.map(escCell).join(' | ')} |`;
      const sepLine = `| ${aligns.join(' | ')} |`;
      const bodyLines = rows.map((r) => `| ${r.map(escCell).join(' | ')} |`);
      return [headLine, sepLine, ...bodyLines].join('\n');
    };

    const parts = [];
    if (chart.title) parts.push(`**${chart.title}**`);
    if (chart.description) parts.push(`_${chart.description}_`);

    if (chart.style === 'pie') {
      const s = chart.series[0];
      const labels = chart.xAxis?.data || [];
      const sum = s.values.reduce((a, b) => a + b, 0);
      const showPct = (s.suffix || '').trim() !== '%';
      const headers = [chart.xAxis?.title || 'Category', s.name, ...(showPct ? ['%'] : [])];
      const aligns = ['---', '---:', ...(showPct ? ['---:'] : [])];
      const rows = s.values.map((v, i) => [
        labels[i] ?? String(i + 1),
        formatChartVal(v, s),
        ...(showPct ? [sum > 0 ? `${Number(((v / sum) * 100).toFixed(1))}%` : '—'] : [])
      ]);
      parts.push(buildTable(headers, rows, aligns));
    } else if (chart.style === 'scatter') {
      const headers = ['Series', chart.xAxis?.title || 'x', chart.yAxis?.title || 'y'];
      const aligns = ['---', '---:', '---:'];
      const rows = chart.series.flatMap((s) =>
        s.values.map((v, i) => [s.name, String(s.xValues?.[i] ?? i + 1), formatChartVal(v, s)])
      );
      parts.push(buildTable(headers, rows, aligns));
    } else {
      const labels = chart.xAxis?.data || [];
      const rowCount = Math.max(labels.length, ...chart.series.map((s) => s.values.length));
      const headers = [chart.xAxis?.title || 'Category', ...chart.series.map((s) => s.name)];
      const aligns = ['---', ...chart.series.map(() => '---:')];
      const rows = Array.from({ length: rowCount }, (_u, i) => [
        labels[i] ?? String(i + 1),
        ...chart.series.map((s) => formatChartVal(s.values[i], s))
      ]);
      parts.push(buildTable(headers, rows, aligns));
    }

    if (chart.footer) parts.push(`_${chart.footer}_`);
    return parts.filter(Boolean).join('\n\n');
  }

  // =========================================================================
  // Writing Blocks (:::writing{...} & metadata.writing_blocks) + Canvas
  // =========================================================================

  function formatOptionBlocks(options) {
    return options
      .map((opt, idx) => {
        const cleanLabel = String(opt.label || '').replace(/[\\`*_{}[\]<>]/g, '').replace(/\s+/g, ' ').trim();
        return `**${cleanLabel || `Option ${idx + 1}`}**\n\n${opt.content}`;
      })
      .join('\n\n---\n\n');
  }

  function resolveInlineWritingOptions(content) {
    if (typeof content !== 'string') return '';
    const split = content.split(/^---option[ \t]*(.*)$/m);
    if (split.length < 3) return content;
    const opts = [];
    for (let i = 1; i + 1 < split.length; i += 2) {
      opts.push({ label: split[i].trim() || undefined, content: split[i + 1].trim() });
    }
    return [split[0].trim(), opts.length > 1 ? formatOptionBlocks(opts) : (opts[0]?.content || '')]
      .filter(Boolean)
      .join('\n\n');
  }

  function parseWritingBlockDirectives(text, writingBlocksMap) {
    const fallback = [{ type: 'text', content: text }];
    if (typeof text !== 'string' || !text.includes(':::writing{')) return fallback;

    try {
      const blocks = [];
      const lines = text.match(/[^\n]*\n|[^\n]+$/g) || [];
      let buffer = '';
      let activeFence = null;

      const flushBuffer = () => {
        if (buffer.trim()) {
          blocks.push({ type: 'text', content: buffer.trim() });
        }
        buffer = '';
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})(.*)\r?\n?$/);
        if (fenceMatch) {
          if (activeFence) {
            if (fenceMatch[1][0] === activeFence.char && fenceMatch[1].length >= activeFence.len && !fenceMatch[2].trim()) {
              activeFence = null;
            }
          } else {
            activeFence = { char: fenceMatch[1][0], len: fenceMatch[1].length };
          }
          buffer += line;
          continue;
        }

        const openMatch = !activeFence && line.match(/^ {0,3}:::writing\{(.*)\}[ \t]*\r?\n?$/);
        if (!openMatch) {
          buffer += line;
          continue;
        }

        let endIdx = i + 1;
        let innerFence = null;
        for (; endIdx < lines.length; endIdx++) {
          const innerFenceMatch = lines[endIdx].match(/^ {0,3}(`{3,}|~{3,})(.*)\r?\n?$/);
          if (innerFenceMatch) {
            if (innerFence) {
              if (innerFenceMatch[1][0] === innerFence.char && innerFenceMatch[1].length >= innerFence.len && !innerFenceMatch[2].trim()) {
                innerFence = null;
              }
            } else {
              innerFence = { char: innerFenceMatch[1][0], len: innerFenceMatch[1].length };
            }
          }
          if (!innerFence && /^ {0,3}:::[ \t]*\r?\n?$/.test(lines[endIdx])) {
            break;
          }
        }

        if (endIdx === lines.length) {
          buffer += line;
          continue;
        }

        const attrs = {};
        for (const m of openMatch[1].matchAll(/([\w-]+)\s*=\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s}]+)/g)) {
          const rawVal = m[2];
          attrs[m[1]] = /^["']/.test(rawVal)
            ? rawVal.slice(1, -1).replace(/\\([\\"'])/g, '$1')
            : rawVal;
        }

        const blockId = attrs.id;
        const stored = blockId && isPlainObject(writingBlocksMap) && Object.prototype.hasOwnProperty.call(writingBlocksMap, blockId)
          ? writingBlocksMap[blockId]
          : undefined;

        const rawInner = lines.slice(i + 1, endIdx).join('').trim();
        const blockContent = typeof stored?.content === 'string'
          ? stored.content
          : resolveInlineWritingOptions(rawInner);

        flushBuffer();
        blocks.push({
          type: 'writing_block',
          content: blockContent,
          title: stored?.title || stored?.metadata?.subject || attrs.title || attrs.subject || undefined,
          writingBlock: {
            id: blockId,
            variant: stored?.variant || attrs.variant || 'document',
            edited: stored?.edited,
            updatedAt: stored?.updated_at
          }
        });

        i = endIdx;
      }

      flushBuffer();
      return blocks.length > 0 ? blocks : fallback;
    } catch {
      return fallback;
    }
  }

  function writingBlockToMarkdown(block) {
    const variant = String(block.writingBlock?.variant || 'document')
      .replace(/_/g, ' ')
      .replace(/^./, (c) => c.toUpperCase());
    const heading = block.title ? `${variant}: ${block.title}` : variant;
    const body = (block.content || '').trim();
    if (!body) return '';
    return `> **${heading}**\n>\n${body.split('\n').map((l) => `> ${l}`).join('\n')}`;
  }

  // =========================================================================
  // model_dil_v* & opGenui Fallback Handling + PUA Token Cleanup
  // =========================================================================

  function extractLatestModelDil(metadata) {
    if (!isPlainObject(metadata)) return undefined;
    let latest;
    for (const [key, val] of Object.entries(metadata)) {
      const m = key.match(/^model_dil_v(\d+)$/);
      if (!m || !isPlainObject(val)) continue;
      const version = Number(m[1]);
      if (!latest || version > latest.version) {
        latest = { version, source: val };
      }
    }
    return latest;
  }

  function buildOpGenuiCitationMap(appData) {
    const map = new Map();
    const results = appData?.opGenui?.componentResults;
    if (!isPlainObject(results)) return map;
    for (const comp of Object.values(results)) {
      if (!isPlainObject(comp) || comp.status !== 'resolved' || !isPlainObject(comp.state)) continue;
      const items = Array.isArray(comp.state.items) ? comp.state.items : [];
      for (const item of items) {
        if (!isPlainObject(item)) continue;
        const refId = nonEmptyStr(item.ref_id);
        if (!refId || map.has(refId)) continue;
        const title = nonEmptyStr(item.title);
        map.set(refId, {
          url: nonEmptyStr(item.url),
          title,
          sourceLabel: nonEmptyStr(item.source_label) || title || 'Source',
          refId
        });
      }
    }
    return map;
  }

  function resolvePuaCitations(text, appData, keepUnresolved = false) {
    if (!text || !text.includes(`${PUA_START}cite`)) return text;
    const refMap = buildOpGenuiCitationMap(appData);
    const citeRe = new RegExp(`${PUA_START}cite((?:${PUA_SEP}[^${PUA_START}-${PUA_SEP}]+)+)${PUA_END}`, 'g');
    return text.replace(citeRe, (full, body) => {
      const links = body.split(PUA_SEP).filter(Boolean).flatMap((refId) => {
        const ref = refMap.get(refId);
        if (!ref) return [];
        return [isHttpUrl(ref.url) ? `[${escapeMdBrackets(ref.sourceLabel)}](${ref.url})` : ref.sourceLabel];
      });
      if (links.length > 0) return ` ${links.join(' ')}`;
      return keepUnresolved ? full : '';
    });
  }

  function cleanPuaTokens(text) {
    if (typeof text !== 'string' || !text) return '';
    if (!text.includes(PUA_START) && !text.includes(PUA_END) && !text.includes(PUA_SEP)) {
      return text;
    }

    const genuiRe = new RegExp(`${PUA_START}genui${PUA_SEP}([^${PUA_END}]*)${PUA_END}`, 'g');
    const entityRe = new RegExp(`${PUA_START}entity${PUA_SEP}([^${PUA_END}]*)${PUA_END}`, 'g');
    const urlRe = new RegExp(`${PUA_START}url${PUA_SEP}([^${PUA_SEP}${PUA_END}]*)${PUA_SEP}([^${PUA_END}]*)${PUA_END}`, 'g');
    const imgGroupRe = new RegExp(`${PUA_START}image_group${PUA_SEP}[^${PUA_END}]*${PUA_END}[ \\t]*\\n{0,2}`, 'g');
    const citeStripRe = new RegExp(`${PUA_START}cite(?:${PUA_SEP}[^${PUA_START}-${PUA_SEP}\\s]+)+${PUA_END}?`, 'g');
    const anyTokenRe = new RegExp(`${PUA_START}[a-zA-Z0-9_]+(?:${PUA_SEP}[^${PUA_END}]*)?${PUA_END}?`, 'g');

    return text
      .replace(genuiRe, (_m, rawJson) => {
        const parsed = safeJsonParse(rawJson);
        const chart = parseChartWidgetContent(parsed?.charts_widget_v2?.content);
        return chart ? `\n\n${chartToMarkdown(chart)}\n\n` : '';
      })
      .replace(entityRe, (_m, rawJson) => {
        const parsed = safeJsonParse(rawJson);
        if (Array.isArray(parsed) && typeof parsed[1] === 'string') return parsed[1];
        return '';
      })
      .replace(urlRe, (_m, label, url) => (isHttpUrl(url) ? `[${escapeMdBrackets(label.trim() || url)}](${url})` : label))
      .replace(imgGroupRe, '')
      .replace(citeStripRe, '')
      .replace(anyTokenRe, '')
      .replaceAll(PUA_START, '')
      .replaceAll(PUA_END, '')
      .replaceAll(PUA_SEP, '');
  }

  function normalizeForComparison(str) {
    return String(str || '')
      .replace(/\\([\\`*_{}[\]()#+\-.!|>~$])/g, '$1')
      .replace(/[\uE200-\uE202]/g, '')
      .replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/gm, '|-|')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanDilFallbackPlaceholders(str) {
    return String(str || '')
      .replace(/^(#{1,6} \d+)\\\./gm, '$1.')
      .replace(/^> \*\*Slider\*\*\n>\n> Current value unavailable\.\n>\n> \*\*Range:\*\* (-?[\d.]+) to (-?[\d.]+)(?:\n>\n> \*\*Step:\*\* (-?[\d.]+))?/gm,
        (_m, min, max, step) => `*(Adjustable slider: ${min} – ${max}${step ? `, step ${step}` : ''})*`)
      .replace(/^\[(?:Input|Textarea) placeholder: (.+)\] \(Current value unavailable\.\)$/gm, '*$1*')
      .replace(/^\[(?:Input|Textarea|Select)[^\]\n]*unavailable\]\n?/gm, '')
      .replace(/[ \t]*\\?\(Current (?:selection|value) unavailable\.\)/g, '')
      .replace(/^Current (?:selection|value) unavailable\.\n?/gm, '');
  }

  function resolveModelDilFallback(dilSource, primaryText) {
    const fallbackMd = typeof dilSource?.fallbackMarkdown === 'string' ? dilSource.fallbackMarkdown : '';
    if (!fallbackMd.trim() || normalizeForComparison(fallbackMd) === normalizeForComparison(primaryText)) {
      return { text: primaryText, usedFallback: false };
    }
    const appData = isPlainObject(dilSource.appData) ? dilSource.appData : undefined;
    const withCites = resolvePuaCitations(fallbackMd, appData, true);
    return { text: cleanPuaTokens(cleanDilFallbackPlaceholders(withCites)), usedFallback: true };
  }

  function extractOpGenuiImages(appData) {
    const results = isPlainObject(appData) && isPlainObject(appData.opGenui)
      ? appData.opGenui.componentResults
      : undefined;
    if (!isPlainObject(results)) return [];

    const images = [];
    const seen = new Set();
    for (const comp of Object.values(results)) {
      if (images.length >= MAX_GENUI_IMAGES) break;
      if (!isPlainObject(comp) || comp.status !== 'resolved' || !isPlainObject(comp.state)) continue;
      const limit = comp.componentName === 'AsyncImageGroup' ? 3 : comp.componentName === 'AsyncImage' ? 1 : 0;
      if (!limit) continue;
      let count = 0;
      const list = Array.isArray(comp.state.images) ? comp.state.images : [];
      for (const img of list) {
        if (count >= limit || images.length >= MAX_GENUI_IMAGES) break;
        if (!isPlainObject(img)) continue;
        const src = [img.content_url, img.thumbnail_url].find(isHttpUrl);
        if (!src || seen.has(src)) continue;
        seen.add(src);
        images.push({
          imageUrl: src,
          thumbnailUrl: isHttpUrl(img.thumbnail_url) ? img.thumbnail_url : undefined,
          linkType: 'public',
          linkUrl: isHttpUrl(img.url) ? img.url : undefined,
          title: typeof img.title === 'string' ? img.title.trim() : undefined
        });
        count++;
      }
    }
    return images;
  }

  // =========================================================================
  // Content References Engine (Citations, Image Groups, Shopping Cards, Charts)
  // =========================================================================

  /**
   * Convert a Unicode code-point index (from Python/ChatGPT backend) into a JS UTF-16 offset.
   */
  function codePointToUtf16Index(str, cpIdx) {
    if (cpIdx <= 0) return 0;
    let utf16 = 0;
    let cp = 0;
    for (const ch of str) {
      if (cp >= cpIdx) break;
      utf16 += ch.length;
      cp++;
    }
    return utf16;
  }

  function isPuaMatchedText(matched) {
    return typeof matched === 'string' && matched.startsWith(PUA_START) && matched.includes(PUA_END);
  }

  function replaceLastOccurrence(str, needle, replacement) {
    const idx = str.lastIndexOf(needle);
    if (idx === -1) return { text: str, replaced: false };
    return {
      text: str.slice(0, idx) + replacement + str.slice(idx + needle.length),
      replaced: true
    };
  }

  function buildCitationFallback(ref) {
    if (nonEmptyStr(ref.alt)) return ref.alt;
    const items = Array.isArray(ref.items) ? ref.items : [];
    const links = items
      .map((item) => {
        const url = nonEmptyStr(item?.url);
        const label = nonEmptyStr(item?.attribution) || nonEmptyStr(item?.title) || (url ? (() => {
          try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Source'; }
        })() : '');
        if (!label) return '';
        return isHttpUrl(url) ? `[${escapeMdBrackets(label)}](${url})` : label;
      })
      .filter(Boolean);
    return links.length > 0 ? ` ${links.join(' ')}` : '';
  }

  function parseProductEntity(prod, parentRef) {
    const title = nonEmptyStr(prod?.title);
    if (!title) return null;
    const url = nonEmptyStr(prod?.url) ||
      (Array.isArray(parentRef?.safe_urls) ? parentRef.safe_urls.find((u) => isHttpUrl(u))?.trim() : undefined);
    const query = nonEmptyStr(prod?.product_lookup_data?.request_query) || title;
    const imgs = (Array.isArray(prod?.image_urls) ? prod.image_urls : [])
      .filter((u) => isHttpUrl(u))
      .slice(0, MAX_PRODUCT_IMAGES);

    return {
      title,
      url: url || `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(query)}`,
      price: nonEmptyStr(prod?.price),
      image: imgs[0],
      images: imgs,
      description: nonEmptyStr(prod?.description),
      rating: typeof prod?.rating === 'number' ? prod.rating : undefined,
      reviewCount: typeof prod?.num_reviews === 'number' ? prod.num_reviews : undefined,
      merchant: nonEmptyStr(prod?.merchants)
    };
  }

  /**
   * Apply ChatGPT metadata.content_references to text blocks, turning inline PUA markers into:
   *  - Clean markdown citation links ([Source](url))
   *  - Structured image_group blocks (web searched image grids)
   *  - Structured shopping_card blocks
   *  - Structured chart blocks (charts_widget_v2)
   *  - Clean entity display text
   */
  function applyContentReferences(blocks, contentRefs, options = {}) {
    if (!Array.isArray(contentRefs) || contentRefs.length === 0) return blocks;

    let textBlockIdx = -1;
    let text = '';
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].type === 'text' || blocks[i].type === 'markdown') {
        textBlockIdx = i;
        text = blocks[i].content || '';
        break;
      }
    }
    if (textBlockIdx === -1 || text.length === 0) return blocks;

    const shoppingCards = new Map();
    const imageGroups = new Map();
    const widgetBlocks = new Map();

    const makeShoppingTokens = (products, parentRef) => {
      const tokens = [];
      for (const prod of products) {
        const parsed = parseProductEntity(prod, parentRef);
        if (!parsed) continue;
        const id = shoppingCards.size;
        shoppingCards.set(id, parsed);
        tokens.push(`__MID_SHOPPING_CARD_${id}__`);
      }
      return tokens.join('\n\n');
    };

    const makeImageGroupToken = (ref) => {
      const imgs = (Array.isArray(ref.images) ? ref.images : [])
        .flatMap((entry) => {
          const r = entry?.image_result || entry;
          if (!isPlainObject(r)) return [];
          const imageUrl = nonEmptyStr(r.content_url) || nonEmptyStr(r.original_content_url) || nonEmptyStr(r.thumbnail_url);
          if (!imageUrl || !isHttpOrDataUrl(imageUrl)) return [];
          return [{
            imageUrl,
            thumbnailUrl: nonEmptyStr(r.thumbnail_url),
            linkType: 'public',
            linkUrl: r.show_url === false ? undefined : nonEmptyStr(r.url),
            title: nonEmptyStr(r.title),
            width: r.content_size?.width,
            height: r.content_size?.height,
            cropCenterX: r.thumbnail_crop_info?.center_x_percent,
            cropCenterY: r.thumbnail_crop_info?.center_y_percent
          }];
        })
        .slice(0, MAX_IMAGE_GROUP_ITEMS);

      if (imgs.length === 0) return ref.alt || '';
      const id = imageGroups.size;
      imageGroups.set(id, {
        images: imgs,
        aspectRatio: nonEmptyStr(ref.aspect_ratio),
        columns: imgs.length <= 2 ? imgs.length : 3
      });
      return `\n\n__MID_IMAGE_GROUP_${id}__\n\n`;
    };

    const makeChartToken = (ref) => {
      const data = ref.data;
      if (data?.widget_type !== 'charts_widget_v2') return '';
      const chart = parseChartWidgetContent(data.content);
      if (!chart) return '';
      const id = widgetBlocks.size;
      widgetBlocks.set(id, { type: 'chart', chart });
      return `\n\n__MID_WIDGET_BLOCK_${id}__\n\n`;
    };

    const makeAppBlockToken = (ref) => {
      const data = ref.data;
      const content = typeof data?.content === 'string' ? data.content.trim() : '';
      if (!content) return '';
      const title = nonEmptyStr(data?.title) || 'Interactive HTML Widget';
      const id = widgetBlocks.size;
      widgetBlocks.set(id, {
        type: 'writing_block',
        title,
        content: `\`\`\`${nonEmptyStr(data?.language) || 'html'}\n${content}\n\`\`\``,
        writingBlock: { variant: 'html_widget' }
      });
      return `\n\n__MID_WIDGET_BLOCK_${id}__\n\n`;
    };

    // Sort descending by start_idx so replacements don't shift earlier offsets
    const sorted = [...contentRefs].sort((a, b) => (b.start_idx ?? 0) - (a.start_idx ?? 0));

    for (const ref of sorted) {
      if (!isPlainObject(ref)) continue;
      if (ref.type === 'client_defined_widget' && ref.category === 'code_block') continue;
      if (ref.type === 'client_defined_widget' && ref.category === 'writing_block') continue;

      let replacement;
      let endAdjust = 0;

      if (ref.type === 'alt_text') {
        replacement = ref.alt || '';
      } else if (ref.type === 'grouped_webpages') {
        replacement = buildCitationFallback(ref);
        endAdjust = 1;
      } else if (ref.type === 'image_group') {
        replacement = makeImageGroupToken(ref);
      } else if (ref.type === 'webpage_extended' && ref.attribution) {
        replacement = isHttpUrl(ref.url)
          ? ` [${escapeMdBrackets(ref.attribution)}](${ref.url}) `
          : ` ${ref.attribution} `;
      } else if (ref.type === 'entity') {
        replacement = ref.alt || '';
      } else if (ref.type === 'product_entity' && ref.product) {
        replacement = makeShoppingTokens([ref.product], ref);
      } else if (ref.type === 'products' && Array.isArray(ref.products)) {
        replacement = makeShoppingTokens(ref.products, ref);
      } else if (options.clientWidgets && ref.type === 'client_defined_widget' && ref.category === 'visualization') {
        replacement = makeChartToken(ref);
      } else if (options.clientWidgets && ref.type === 'client_defined_widget' && ref.category === 'app_block') {
        replacement = makeAppBlockToken(ref);
      } else if (ref.type === 'sources_footnote' || ref.type === 'nav_list' || ref.type === 'hidden') {
        replacement = '';
      } else if (nonEmptyStr(ref.alt)) {
        replacement = ref.alt;
      } else {
        replacement = '';
      }

      if (isPuaMatchedText(ref.matched_text)) {
        const res = replaceLastOccurrence(text, ref.matched_text, replacement);
        if (res.replaced) {
          text = res.text;
          continue;
        }
      }

      if (typeof ref.start_idx === 'number' && typeof ref.end_idx === 'number') {
        const startUtf16 = codePointToUtf16Index(text, ref.start_idx);
        const endUtf16 = codePointToUtf16Index(text, ref.end_idx + endAdjust);
        if (startUtf16 >= 0 && endUtf16 <= text.length && startUtf16 <= endUtf16) {
          text = text.slice(0, startUtf16) + replacement + text.slice(endUtf16);
        }
      }
    }

    text = cleanPuaTokens(text);

    const outBlocks = [...blocks];
    const target = outBlocks[textBlockIdx];

    if (shoppingCards.size > 0 || imageGroups.size > 0 || widgetBlocks.size > 0) {
      const splitBlocks = [];
      const placeholderRe = /__MID_(SHOPPING_CARD|IMAGE_GROUP|WIDGET_BLOCK)_(\d+)__/g;
      let lastIdx = 0;
      let match;

      while ((match = placeholderRe.exec(text)) !== null) {
        const before = text.slice(lastIdx, match.index);
        if (before.trim()) {
          splitBlocks.push({ ...target, content: normalizeMathDelimiters(before.trim()) });
        }
        const id = Number(match[2]);
        if (match[1] === 'SHOPPING_CARD') {
          const card = shoppingCards.get(id);
          if (card) splitBlocks.push({ type: 'shopping_card', shoppingCard: card });
        } else if (match[1] === 'IMAGE_GROUP') {
          const group = imageGroups.get(id);
          if (group) splitBlocks.push({ type: 'image_group', imageGroup: group });
        } else if (match[1] === 'WIDGET_BLOCK') {
          const widget = widgetBlocks.get(id);
          if (widget) splitBlocks.push(widget);
        }
        lastIdx = match.index + match[0].length;
      }

      const after = text.slice(lastIdx);
      if (after.trim()) {
        splitBlocks.push({ ...target, content: normalizeMathDelimiters(after.trim()) });
      }
      outBlocks.splice(textBlockIdx, 1, ...splitBlocks);
    } else {
      outBlocks[textBlockIdx] = { ...target, content: normalizeMathDelimiters(text) };
    }

    return outBlocks;
  }

  // =========================================================================
  // Sandbox Delivered Files Extractor
  // =========================================================================

  function extractDeliveredFilesFromParts(parts, createTime) {
    if (!Array.isArray(parts)) return null;
    const raw = parts
      .filter((p) => typeof p === 'string')
      .join('\n')
      .replace(/```[\s\S]*?```/g, '');

    if (!raw.includes('sandbox:')) return null;

    const paths = new Set();
    const linkRe = /(!?)\[[^\]]*\]\((sandbox:[^)\s]+)\)/g;
    for (const m of raw.matchAll(linkRe)) {
      if (m[1]) continue; // skip images
      let decoded = m[2].replace(/^sandbox:/, '');
      try { decoded = decodeURIComponent(decoded); } catch {}
      const fileName = decoded.split('/').filter(Boolean).pop();
      if (fileName && !decoded.endsWith('/')) {
        paths.add(decoded);
      }
    }

    if (paths.size === 0) return null;

    const files = Array.from(paths).map((fullPath) => {
      const cleanPath = fullPath.replace(/^\/mnt\/data\//, '');
      const segments = cleanPath.split('/').filter(Boolean);
      const name = segments.pop() || cleanPath;
      const parentFolder = segments.length >= 1 ? segments[segments.length - 1] : undefined;
      return {
        name,
        folder: parentFolder && !IGNORED_PATH_FOLDERS.has(parentFolder.toLowerCase()) ? parentFolder : undefined,
        mimeType: guessMimeFromPath(cleanPath)
      };
    });

    return {
      type: 'delivered_files',
      deliveredFiles: {
        deliveredAt: createTime ? Math.floor(createTime) * 1000 : undefined,
        files
      }
    };
  }

  function cleanSandboxLinks(text) {
    if (typeof text !== 'string' || !text.includes('sandbox:')) return text;
    return text.replace(/\[([^\]]+)\]\(sandbox:[^)\s]+\)/g, '**$1**');
  }

  // =========================================================================
  // Canvas (canmore) & Internal Tool JSON Helpers
  // =========================================================================

  function isInternalToolJson(str) {
    if (typeof str !== 'string') return false;
    const trimmed = str.trim();
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return false;
    const parsed = safeJsonParse(trimmed);
    if (!isPlainObject(parsed)) return false;
    return (
      'prompt' in parsed ||
      'skipped_mainline' in parsed ||
      'action' in parsed ||
      'command' in parsed ||
      'sandbox' in parsed ||
      'silent' in parsed ||
      'arguments' in parsed ||
      'search_query' in parsed ||
      'open_url' in parsed ||
      'response_length' in parsed
    );
  }

  function extractCanmoreCanvasBlock(msg) {
    const recipient = msg?.recipient || '';
    if (!recipient.startsWith('canmore.')) return null;

    const rawText = typeof msg.content?.text === 'string'
      ? msg.content.text
      : (Array.isArray(msg.content?.parts) ? msg.content.parts.filter((p) => typeof p === 'string').join('\n') : '');
    const parsed = safeJsonParse(rawText);
    if (!isPlainObject(parsed)) return null;

    if (recipient === 'canmore.create_textdoc' && typeof parsed.content === 'string' && parsed.content.trim()) {
      const docType = typeof parsed.type === 'string' ? parsed.type : 'document';
      const isCode = docType.startsWith('code/');
      const lang = isCode ? docType.slice(5) : '';
      const body = isCode ? `\`\`\`${lang}\n${parsed.content}\n\`\`\`` : normalizeMathDelimiters(parsed.content);
      return {
        type: 'writing_block',
        title: nonEmptyStr(parsed.name) || 'Canvas Document',
        content: body,
        writingBlock: {
          variant: isCode ? `code (${lang})` : 'canvas'
        }
      };
    }

    return null;
  }

  // =========================================================================
  // Message Content Extraction -> Ordered Typed Contents + Markdown + Images
  // =========================================================================

  function extractSingleNodeBlocks(msg) {
    if (!msg) return [];
    if (msg.metadata?.is_visually_hidden_from_conversation === true) return [];

    const role = msg.author?.role;
    const contentType = msg.content?.content_type;

    // 1. Reasoning / Thinking blocks (o1 / o3 / o4 / GPT-5 thinking models)
    if (contentType === 'thoughts' && Array.isArray(msg.content?.thoughts)) {
      const thoughtTexts = msg.content.thoughts
        .map((t) => {
          if (!isPlainObject(t)) return '';
          const summary = nonEmptyStr(t.summary);
          const body = nonEmptyStr(t.content);
          if (summary && body) return `**${summary}**\n\n${body}`;
          return body || summary || '';
        })
        .filter(Boolean);
      if (thoughtTexts.length > 0) {
        return [{
          type: 'thinking',
          content: normalizeMathDelimiters(thoughtTexts.join('\n\n'))
        }];
      }
      return [];
    }

    if (contentType === 'reasoning_recap') {
      return [];
    }

    // 2. Canvas (canmore.create_textdoc) assistant tool calls
    if (role === 'assistant' && typeof msg.recipient === 'string' && msg.recipient.startsWith('canmore.')) {
      const canvasBlock = extractCanmoreCanvasBlock(msg);
      return canvasBlock ? [canvasBlock] : [];
    }

    // 3. Tool nodes: keep generated images (multimodal_text, DALL-E, GPT-Image, Code Interpreter plots)
    if (role === 'tool') {
      const blocks = [];
      const seenUrls = new Set();
      const pushImg = (url) => {
        if (!isHttpOrDataUrl(url) || seenUrls.has(url)) return;
        seenUrls.add(url);
        blocks.push({
          type: 'image',
          imageUrl: url,
          imageOrigin: 'generated',
          imageAccess: 'private'
        });
      };

      if (contentType === 'multimodal_text' && Array.isArray(msg.content?.parts)) {
        for (const p of msg.content.parts) {
          if (isPlainObject(p) && p.content_type === 'image_asset_pointer' && p.asset_pointer) {
            pushImg(p.asset_pointer);
          } else if (isPlainObject(p) && p.image_url) {
            pushImg(p.image_url);
          }
        }
      }

      // Also inspect Code Interpreter aggregate_result plots
      const aggMsgs = Array.isArray(msg.metadata?.aggregate_result?.messages)
        ? msg.metadata.aggregate_result.messages
        : [];
      for (const agg of aggMsgs) {
        if (isHttpOrDataUrl(agg?.image_url)) pushImg(agg.image_url);
        for (const p of (Array.isArray(agg?.content?.parts) ? agg.content.parts : [])) {
          if (isPlainObject(p) && p.asset_pointer) pushImg(p.asset_pointer);
          else if (isPlainObject(p) && p.image_url) pushImg(p.image_url);
        }
      }

      return blocks;
    }

    // 4. Skip internal assistant tool calls (recipient !== 'all' and not canmore)
    if (role === 'assistant' && msg.recipient && msg.recipient !== 'all') {
      // Preserve any aggregate_result images if attached to the tool-call node
      const blocks = [];
      const aggMsgs = Array.isArray(msg.metadata?.aggregate_result?.messages)
        ? msg.metadata.aggregate_result.messages
        : [];
      for (const agg of aggMsgs) {
        for (const p of (Array.isArray(agg?.content?.parts) ? agg.content.parts : [])) {
          if (isPlainObject(p) && isHttpOrDataUrl(p.asset_pointer)) {
            blocks.push({ type: 'image', imageUrl: p.asset_pointer, imageOrigin: 'generated', imageAccess: 'private' });
          } else if (isPlainObject(p) && isHttpOrDataUrl(p.image_url)) {
            blocks.push({ type: 'image', imageUrl: p.image_url, imageOrigin: 'generated', imageAccess: 'private' });
          }
        }
      }
      return blocks;
    }

    if (role !== 'user' && role !== 'assistant') return [];

    // 5. Standard User or Assistant (recipient === 'all') turn
    const blocks = [];
    const attachments = Array.isArray(msg.metadata?.attachments) ? msg.metadata.attachments : [];
    const writingBlocksMap = isPlainObject(msg.metadata?.writing_blocks) ? msg.metadata.writing_blocks : undefined;
    const contentRefs = Array.isArray(msg.metadata?.content_references) ? msg.metadata.content_references : [];
    const modelDil = role === 'assistant' ? extractLatestModelDil(msg.metadata) : undefined;
    let usedDilFallback = false;

    // 5a. Attachments (user uploads: both images and documents like PDF/CSV/code)
    const attachmentImgUrls = new Set();
    for (const att of attachments) {
      if (!isPlainObject(att)) continue;
      const isImg = typeof att.mime_type === 'string' && att.mime_type.startsWith('image/');
      if (isImg && isHttpOrDataUrl(att.url)) {
        attachmentImgUrls.add(att.url);
      }
      blocks.push({
        type: 'attachment',
        attachment: {
          id: att.id || '',
          name: att.name || 'Attachment',
          size: typeof att.size === 'number' ? att.size : 0,
          mime_type: att.mime_type || guessMimeFromPath(att.name),
          url: isHttpOrDataUrl(att.url) ? att.url : undefined,
          width: att.width,
          height: att.height
        }
      });
    }

    // 5b. Content parts
    const parts = Array.isArray(msg.content?.parts) ? msg.content.parts : [];
    if (contentType === 'text' || !contentType) {
      const textStrings = [];
      for (const p of parts) {
        if (typeof p === 'string' && p.trim() && !isInternalToolJson(p)) {
          textStrings.push(p);
        }
      }
      if (textStrings.length === 0 && typeof msg.content?.text === 'string' && msg.content.text.trim() && !isInternalToolJson(msg.content.text)) {
        textStrings.push(msg.content.text);
      }

      if (textStrings.length > 0) {
        let combined = textStrings.join('\n\n');
        if (role === 'assistant' && modelDil) {
          const dilRes = resolveModelDilFallback(modelDil.source, combined);
          combined = dilRes.text;
          usedDilFallback = dilRes.usedFallback;
        }
        blocks.push({ type: 'text', content: combined });

        // Apply content_references to the text block
        const refsToApply = usedDilFallback
          ? contentRefs.filter((r) => r?.type !== 'client_defined_widget' && r?.matched_text && combined.includes(r.matched_text))
          : contentRefs;

        if (refsToApply.length > 0) {
          const textOnlyIdx = blocks.length - 1;
          const applied = applyContentReferences([blocks[textOnlyIdx]], refsToApply, { clientWidgets: !modelDil });
          blocks.splice(textOnlyIdx, 1, ...applied);
        } else {
          blocks[blocks.length - 1].content = normalizeMathDelimiters(cleanPuaTokens(blocks[blocks.length - 1].content));
        }
      }
    } else if (contentType === 'multimodal_text') {
      const textIdxStart = blocks.length;
      for (const part of parts) {
        if (typeof part === 'string' && part.trim() && !isInternalToolJson(part)) {
          blocks.push({ type: 'text', content: part });
        } else if (isPlainObject(part)) {
          if (part.content_type === 'image_asset_pointer' && isHttpOrDataUrl(part.asset_pointer)) {
            // Avoid duplicating an image already emitted via metadata.attachments
            if (!attachmentImgUrls.has(part.asset_pointer)) {
              blocks.push({
                type: 'image',
                imageUrl: part.asset_pointer,
                imageOrigin: role === 'user' ? 'uploaded' : 'generated',
                imageAccess: 'private',
                width: part.width,
                height: part.height
              });
            }
          } else if (part.content_type === 'audio_transcription' && typeof part.text === 'string' && part.text.trim()) {
            blocks.push({ type: 'text', content: part.text.trim() });
          } else if (part.image_url && isHttpOrDataUrl(part.image_url) && !attachmentImgUrls.has(part.image_url)) {
            blocks.push({
              type: 'image',
              imageUrl: part.image_url,
              imageOrigin: role === 'user' ? 'uploaded' : 'generated',
              imageAccess: 'private'
            });
          } else if (!part.prompt && !part.skipped_mainline && typeof part.text === 'string' && part.text.trim() && !isInternalToolJson(part.text)) {
            blocks.push({ type: 'text', content: part.text.trim() });
          }
        }
      }

      // Apply content_references if present on multimodal text blocks
      if (contentRefs.length > 0) {
        for (let i = textIdxStart; i < blocks.length; i++) {
          if (blocks[i].type === 'text') {
            const applied = applyContentReferences([blocks[i]], contentRefs, { clientWidgets: !modelDil });
            blocks.splice(i, 1, ...applied);
            i += applied.length - 1;
          }
        }
      }
    } else if (contentType === 'tether_quote' && typeof msg.content?.text === 'string' && msg.content.text.trim()) {
      const quoteDomain = nonEmptyStr(msg.content.domain) || nonEmptyStr(msg.content.title);
      const quoteUrl = nonEmptyStr(msg.content.url);
      const header = quoteDomain
        ? (isHttpUrl(quoteUrl) ? `> **[${escapeMdBrackets(quoteDomain)}](${quoteUrl})**\n>\n` : `> **${quoteDomain}**\n>\n`)
        : '';
      blocks.push({
        type: 'text',
        content: header + msg.content.text.trim().split('\n').map((l) => `> ${l}`).join('\n')
      });
    } else if (typeof msg.content?.text === 'string' && msg.content.text.trim() && !isInternalToolJson(msg.content.text)) {
      blocks.push({ type: 'text', content: msg.content.text.trim() });
    }

    // 5c. Expand :::writing{...} directives & normalize math/PUA/sandbox links on every text block
    const expanded = [];
    for (const blk of blocks) {
      if (blk.type !== 'text' || typeof blk.content !== 'string') {
        expanded.push(blk);
        continue;
      }
      const cleaned = cleanSandboxLinks(cleanPuaTokens(blk.content));
      if (role === 'assistant' && cleaned.includes(':::writing{')) {
        const subBlocks = parseWritingBlockDirectives(cleaned, writingBlocksMap);
        for (const sub of subBlocks) {
          expanded.push({
            ...sub,
            content: normalizeMathDelimiters(sub.content || '')
          });
        }
      } else {
        const normalized = normalizeMathDelimiters(cleaned).trim();
        if (normalized) {
          expanded.push({ ...blk, content: normalized });
        }
      }
    }

    // 5d. Append opGenui AsyncImage / AsyncImageGroup images when model_dil_v* used fallback
    if (role === 'assistant' && modelDil && usedDilFallback) {
      const genuiImgs = extractOpGenuiImages(modelDil.source.appData);
      if (genuiImgs.length > 0) {
        expanded.push({
          type: 'image_group',
          imageGroup: {
            images: genuiImgs,
            columns: genuiImgs.length <= 2 ? genuiImgs.length : 3
          }
        });
      }
    }

    // 5e. Extract sandbox:/mnt/data/... delivered files card
    if (role === 'assistant' && contentType === 'text') {
      const delivered = extractDeliveredFilesFromParts(parts, msg.create_time);
      if (delivered) expanded.push(delivered);
    }

    // 5f. Also extract any aggregate_result plots attached directly to an assistant turn
    const aggMsgs = Array.isArray(msg.metadata?.aggregate_result?.messages)
      ? msg.metadata.aggregate_result.messages
      : [];
    for (const agg of aggMsgs) {
      for (const p of (Array.isArray(agg?.content?.parts) ? agg.content.parts : [])) {
        if (isPlainObject(p) && isHttpOrDataUrl(p.asset_pointer)) {
          expanded.push({ type: 'image', imageUrl: p.asset_pointer, imageOrigin: 'generated', imageAccess: 'private' });
        } else if (isPlainObject(p) && isHttpOrDataUrl(p.image_url)) {
          expanded.push({ type: 'image', imageUrl: p.image_url, imageOrigin: 'generated', imageAccess: 'private' });
        }
      }
    }

    return expanded;
  }

  /**
   * Compile ordered structured `contents` blocks into a clean Markdown string & flat image list
   * (maintains full compatibility with Markdown, Word .docx, Retina PNG, and legacy consumers).
   */
  function compileContentsToTurn(contents) {
    const mdParts = [];
    const images = [];
    const seenImages = new Set();

    const addImage = (url) => {
      if (!isHttpOrDataUrl(url) || seenImages.has(url)) return;
      seenImages.add(url);
      images.push(url);
    };

    for (const item of contents) {
      if (!item) continue;
      switch (item.type) {
        case 'text':
        case 'markdown':
          if (item.content && item.content.trim()) {
            mdParts.push(item.content.trim());
          }
          break;
        case 'writing_block': {
          const md = writingBlockToMarkdown(item);
          if (md) mdParts.push(md);
          break;
        }
        case 'chart': {
          const md = chartToMarkdown(item.chart);
          if (md) mdParts.push(md);
          break;
        }
        case 'image':
          if (item.imageUrl) addImage(item.imageUrl);
          break;
        case 'image_group': {
          const groupImgs = item.imageGroup?.images || [];
          const lines = [];
          for (const g of groupImgs) {
            const url = g.imageUrl || g.thumbnailUrl;
            if (!url) continue;
            addImage(url);
            const alt = escapeMdBrackets(g.title || 'Image');
            lines.push(g.linkUrl ? `[![${alt}](${url})](${g.linkUrl})` : `![${alt}](${url})`);
          }
          if (lines.length > 0) mdParts.push(lines.join('\n\n'));
          break;
        }
        case 'shopping_card': {
          const sc = item.shoppingCard;
          if (!sc) break;
          const details = [sc.price, sc.merchant, sc.rating ? `★ ${sc.rating}${sc.reviewCount ? ` (${sc.reviewCount})` : ''}` : '']
            .filter(Boolean)
            .join(' · ');
          const titleLine = isHttpUrl(sc.url) ? `**[${escapeMdBrackets(sc.title)}](${sc.url})**` : `**${sc.title}**`;
          mdParts.push(details ? `> ${titleLine} — ${details}` : `> ${titleLine}`);
          if (sc.image && isHttpOrDataUrl(sc.image)) addImage(sc.image);
          break;
        }
        case 'delivered_files': {
          const files = item.deliveredFiles?.files || [];
          if (files.length > 0) {
            const list = files.map((f) => `- **${f.name}**${f.folder ? ` (${f.folder})` : ''}`).join('\n');
            mdParts.push(`**Generated Files:**\n${list}`);
          }
          break;
        }
        case 'attachment': {
          const att = item.attachment;
          if (!att) break;
          if (att.mime_type?.startsWith('image/') && isHttpOrDataUrl(att.url)) {
            addImage(att.url);
          } else if (att.name) {
            const sizeStr = att.size > 0
              ? ` (${att.size < 1024 ? `${att.size} B` : att.size < 1048576 ? `${(att.size / 1024).toFixed(1)} KB` : `${(att.size / 1048576).toFixed(1)} MB`})`
              : '';
            mdParts.push(`> 📎 **Attachment:** ${att.name}${sizeStr}`);
          }
          break;
        }
        case 'thinking':
          // Kept in `contents` so Preview/PDF can show collapsible thinking when enabled,
          // without cluttering plain Markdown body unless desired.
          break;
        default:
          if (typeof item.content === 'string' && item.content.trim()) {
            mdParts.push(item.content.trim());
          }
      }
    }

    return {
      content: mdParts.join('\n\n').trim(),
      images
    };
  }

  function hasRenderableContent(contents) {
    return Array.isArray(contents) && contents.some((item) => {
      if (!item) return false;
      if ((item.type === 'text' || item.type === 'markdown' || item.type === 'writing_block') && item.content?.trim()) return true;
      if (item.type === 'image' && item.imageUrl) return true;
      if (item.type === 'attachment' && item.attachment) return true;
      if (item.type === 'image_group' && item.imageGroup?.images?.length > 0) return true;
      if (item.type === 'shopping_card' && item.shoppingCard) return true;
      if (item.type === 'chart' && item.chart) return true;
      if (item.type === 'delivered_files' && item.deliveredFiles?.files?.length > 0) return true;
      return false;
    });
  }

  // =========================================================================
  // DAG Branch Reconstruction (Active / Latest Leaf Path)
  // =========================================================================

  function reconstructDAGBranch(mapping, currentNodeId, defaultModelSlug = '') {
    if (!isPlainObject(mapping) || Object.keys(mapping).length === 0) return [];

    // 1. Identify root node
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

    // 2. Identify active/latest leaf node
    let leaf;
    if (currentNodeId && mapping[currentNodeId]) {
      leaf = mapping[currentNodeId];
    } else {
      const reachable = new Set();
      const stack = [root.id];
      while (stack.length > 0) {
        const id = stack.pop();
        if (!id || reachable.has(id)) continue;
        reachable.add(id);
        const node = mapping[id];
        const children = Array.isArray(node?.children) ? node.children : [];
        stack.push(...children);
      }

      const leaves = [];
      for (const id of reachable) {
        const node = mapping[id];
        if (!node?.message) continue;
        const validChildren = (Array.isArray(node.children) ? node.children : []).filter((c) => reachable.has(c));
        if (validChildren.length === 0) leaves.push(node);
      }

      leaves.sort((a, b) => (b.message?.create_time || 0) - (a.message?.create_time || 0));
      leaf = leaves[0] || null;
    }

    if (!leaf) return [];

    // 3. Walk backward from leaf to root, then reverse
    const path = [];
    const visited = new Set();
    let curr = leaf.id;
    while (curr && !visited.has(curr)) {
      visited.add(curr);
      path.push(curr);
      if (curr === root.id) break;
      curr = mapping[curr]?.parent;
    }
    path.reverse();

    // 4. Traverse path, accumulating multi-node assistant turns (thinking -> tools -> images -> answer)
    const messages = [];
    let pendingContents = [];
    let pendingIds = [];
    let lastTimestamp = '';
    let lastModel = '';

    for (let i = 0; i < path.length; i++) {
      const nodeId = path[i];
      const node = mapping[nodeId];
      const msg = node?.message;
      if (!msg) continue;

      const nextNode = i + 1 < path.length ? mapping[path[i + 1]] : null;
      const nextMsg = nextNode?.message;
      const role = msg.author?.role;

      if (role === 'system') continue;

      const blocks = extractSingleNodeBlocks(msg);
      pendingIds.push(msg.id || nodeId);
      if (blocks.length > 0) {
        pendingContents.push(...blocks);
      }

      if (msg.create_time) {
        lastTimestamp = new Date(msg.create_time * 1000).toLocaleString();
      }
      const slug = msg.metadata?.model_slug || msg.metadata?.default_model_slug || defaultModelSlug || '';
      if (slug) lastModel = slug;

      const isTurnEnd =
        role === 'user' ||
        msg.end_turn === true ||
        nextMsg?.author?.role === 'user' ||
        !nextNode;

      if (isTurnEnd && hasRenderableContent(pendingContents)) {
        const turnRole = role === 'user' ? 'user' : 'assistant';
        const compiled = compileContentsToTurn(pendingContents);

        // Consolidate if previous emitted turn had the exact same role (e.g. split assistant segments)
        const prev = messages.length > 0 ? messages[messages.length - 1] : null;
        if (turnRole === 'assistant' && prev && prev.role === 'assistant') {
          prev.contents = [...(prev.contents || []), ...pendingContents];
          prev.ids = [...(prev.ids || [prev.id]), ...pendingIds];
          const recompiled = compileContentsToTurn(prev.contents);
          prev.content = recompiled.content;
          prev.images = recompiled.images;
          if (lastTimestamp) prev.timestamp = lastTimestamp;
          if (lastModel) prev.metadata = { ...(prev.metadata || {}), model: lastModel };
        } else {
          messages.push({
            id: msg.id || nodeId,
            ids: [...pendingIds],
            role: turnRole,
            content: compiled.content,
            contents: [...pendingContents],
            htmlContent: '',
            images: compiled.images,
            timestamp: lastTimestamp,
            metadata: {
              model: lastModel
            }
          });
        }

        pendingContents = [];
        pendingIds = [];
        lastTimestamp = '';
        lastModel = '';
      } else if (role === 'user') {
        pendingContents = [];
        pendingIds = [];
      }
    }

    return messages;
  }

  // =========================================================================
  // Share Page Fetcher (API + HTML Turbo-Stream Fallback)
  // =========================================================================

  async function fetchShareConversationData(shareId) {
    const origin = window.location.origin || 'https://chatgpt.com';
    const endpoint = new URL(`/backend-api/share/${encodeURIComponent(shareId)}`, origin);

    try {
      const res = await fetch(endpoint.toString(), {
        method: 'GET',
        credentials: 'omit',
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        const json = await res.json();
        if (isPlainObject(json) && isPlainObject(json.mapping)) {
          return json;
        }
      }
    } catch {
      // Try authenticated share fetch next
    }

    const res2 = await fetch(endpoint.toString(), {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    });
    if (res2.ok) {
      const json = await res2.json();
      if (isPlainObject(json) && isPlainObject(json.mapping)) {
        return json;
      }
    }

    throw new Error(`ChatGPT share API returned status ${res2.status}`);
  }

  /**
   * Fetch conversation from ChatGPT API (supports standard, Custom GPT, and public share links)
   */
  async function fetchConversation(conversationId) {
    const isShared = isSharedConversation();

    let data;
    const headers = { Accept: 'application/json' };

    if (isShared) {
      data = await fetchShareConversationData(conversationId);
      if (data && isPlainObject(data.mapping)) {
        await resolvePrivateAssets(data.mapping, data.conversation_id || conversationId, headers, { isShared: true });
      }
    } else {
      const auth = await getAuthToken();
      if (!auth || !auth.token) {
        throw new Error('ChatGPT authentication token not available');
      }

      const deviceId = await getDeviceId();
      Object.assign(headers, auth.extraHeaders || {});
      headers.Authorization = auth.token;
      if (deviceId) {
        headers['oai-device-id'] = deviceId;
      }

      const endpoint = `/backend-api/conversation/${encodeURIComponent(conversationId)}`;
      const res = await fetch(endpoint, {
        method: 'GET',
        credentials: 'include',
        headers
      });

      if (!res.ok) {
        throw new Error(`ChatGPT API returned status ${res.status}`);
      }

      data = await res.json();

      if (data && isPlainObject(data.mapping)) {
        await resolvePrivateAssets(data.mapping, data.conversation_id || conversationId, headers, { isShared: false });
      }
    }

    const messages = reconstructDAGBranch(data.mapping, data.current_node, data.default_model_slug || '');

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
    isSharedConversation,
    getAuthToken,
    fetchConversation,
    reconstructDAGBranch,
    resolvePrivateAssets,
    normalizeMathDelimiters,
    compileContentsToTurn,
    chartToMarkdown
  };
})();

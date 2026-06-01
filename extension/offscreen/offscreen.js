/**
 * MarkItDown Companion — Offscreen Document Script
 * Responsible for creating Blob URLs from text content to enable downloading files with proper names.
 */

'use strict';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target === 'offscreen') {
    switch (message.type) {
      case 'CREATE_BLOB_URL':
        try {
          const blob = new Blob([message.content], { type: message.mimeType || 'text/markdown' });
          const blobUrl = URL.createObjectURL(blob);
          sendResponse({ success: true, blobUrl });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
        break;

      case 'REVOKE_BLOB_URL':
        try {
          URL.revokeObjectURL(message.blobUrl);
          sendResponse({ success: true });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
        break;

      default:
        sendResponse({ success: false, error: 'Unknown message type' });
    }
    return true; // Keep channel open for async if needed
  }
});

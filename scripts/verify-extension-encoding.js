import fs from 'fs';
import path from 'path';

const EXTENSION_DIR = path.resolve('MarkItDown Companion Extension');

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.otf',
]);

/**
 * Validates a buffer against Chromium's base::IsStringUTF8 algorithm:
 * - Must be structurally valid UTF-8
 * - Prohibits Unicode non-characters (such as U+FFFF, U+FFFE, and U+FDD0..U+FDEF)
 *   which Chrome/Chromium extensions reject when loading content scripts.
 */
export function validateChromiumUtf8(buf, _filename = '') {
  let i = 0;
  const len = buf.length;

  // 1. Check for BOMs
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return { valid: false, error: 'UTF-8 BOM detected at beginning of file' };
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return { valid: false, error: 'UTF-16 LE BOM detected' };
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return { valid: false, error: 'UTF-16 BE BOM detected' };
  }

  // 2. Strict UTF-8 decoder + Chromium base::IsStringUTF8 non-character check
  while (i < len) {
    const b0 = buf[i++];

    if (b0 <= 0x7f) {
      continue;
    }

    let cp;
    if (b0 >= 0xc2 && b0 <= 0xdf) {
      if (i >= len) return { valid: false, error: `Truncated 2-byte sequence at offset ${i - 1}` };
      const b1 = buf[i++];
      if ((b1 & 0xc0) !== 0x80) return { valid: false, error: `Invalid continuation byte at offset ${i - 1}` };
      cp = ((b0 & 0x1f) << 6) | (b1 & 0x3f);
    } else if (b0 >= 0xe0 && b0 <= 0xef) {
      if (i + 1 >= len) return { valid: false, error: `Truncated 3-byte sequence at offset ${i - 1}` };
      const b1 = buf[i++];
      const b2 = buf[i++];
      if ((b1 & 0xc0) !== 0x80 || (b2 & 0xc0) !== 0x80) {
        return { valid: false, error: `Invalid continuation byte at offset ${i - 2}` };
      }
      if (b0 === 0xe0 && b1 < 0xa0) return { valid: false, error: `Overlong 3-byte sequence at offset ${i - 3}` };
      if (b0 === 0xed && b1 >= 0xa0) return { valid: false, error: `Surrogate code point in UTF-8 at offset ${i - 3}` };
      cp = ((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f);
    } else if (b0 >= 0xf0 && b0 <= 0xf4) {
      if (i + 2 >= len) return { valid: false, error: `Truncated 4-byte sequence at offset ${i - 1}` };
      const b1 = buf[i++];
      const b2 = buf[i++];
      const b3 = buf[i++];
      if ((b1 & 0xc0) !== 0x80 || (b2 & 0xc0) !== 0x80 || (b3 & 0xc0) !== 0x80) {
        return { valid: false, error: `Invalid continuation byte at offset ${i - 3}` };
      }
      if (b0 === 0xf0 && b1 < 0x90) return { valid: false, error: `Overlong 4-byte sequence at offset ${i - 4}` };
      if (b0 === 0xf4 && b1 > 0x8f) return { valid: false, error: `Out of Unicode range at offset ${i - 4}` };
      cp = ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
    } else {
      return { valid: false, error: `Invalid UTF-8 lead byte 0x${b0.toString(16)} at offset ${i - 1}` };
    }

    // Chromium base::IsStringUTF8 rejects Unicode non-characters:
    if ((cp & 0xfffe) === 0xfffe || (cp >= 0xfdd0 && cp <= 0xfdef)) {
      return {
        valid: false,
        error: `Chromium rejected non-character U+${cp.toString(16).toUpperCase()} at offset ${i - 1}`,
      };
    }
  }

  return { valid: true };
}

export async function verifyExtensionEncoding(rootDir = EXTENSION_DIR) {
  let fileCount = 0;
  let passedCount = 0;
  const errors = [];

  async function walk(dir) {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === '_metadata' || entry.name === '.git' || entry.name.startsWith('.')) {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (BINARY_EXTENSIONS.has(ext)) continue;

        fileCount++;
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        const buf = await fs.promises.readFile(fullPath);
        const result = validateChromiumUtf8(buf, relPath);

        if (!result.valid) {
          errors.push({ file: relPath, error: result.error });
        } else {
          if (relPath === 'lib/docx.min.js') {
            const str = buf.toString('utf8');
            if (str.includes('\\\\uffff') || str.includes('\\\\uFFFF')) {
              errors.push({ file: relPath, error: 'Accidental double-escaped noncharacter (\\\\uffff) detected in docx.min.js' });
            } else if (str.includes('\\\\ufeff') || str.includes('\\\\uFEFF')) {
              errors.push({ file: relPath, error: 'Accidental double-escaped BOM token (\\\\ufeff) detected in docx.min.js' });
            } else if (str.includes('\\\\ufffd') || str.includes('\\\\uFFFD')) {
              errors.push({ file: relPath, error: 'Accidental double-escaped replacement char (\\\\ufffd) detected in docx.min.js' });
            } else {
              passedCount++;
            }
          } else {
            passedCount++;
          }
        }
      }
    }
  }

  await walk(rootDir);
  return { fileCount, passedCount, errors };
}

// If executed directly from CLI:
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve('scripts/verify-extension-encoding.js')) {
  console.log('Verifying extension files encoding and UTF-8 validity without BOM...');
  verifyExtensionEncoding()
    .then(({ fileCount, passedCount, errors }) => {
      console.log(`Scanned ${fileCount} text/script files in extension.`);
      if (errors.length > 0) {
        console.error(`\x1b[31mFound ${errors.length} encoding errors:\x1b[0m`);
        for (const err of errors) {
          console.error(`  - ${err.file}: ${err.error}`);
        }
        process.exit(1);
      } else {
        console.log(`\x1b[32mAll ${passedCount} files are valid UTF-8 without BOM and comply with Chromium extension standards.\x1b[0m`);
        process.exit(0);
      }
    })
    .catch((err) => {
      console.error('Verification failed with unhandled error:', err);
      process.exit(1);
    });
}

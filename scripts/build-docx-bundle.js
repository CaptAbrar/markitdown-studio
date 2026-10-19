import fs from 'fs';
import path from 'path';

const SRC_PATH = path.resolve('node_modules/docx/dist/index.iife.js');
const DEST_PATH = path.resolve('MarkItDown Companion Extension/lib/docx.min.js');

export function reencodeDocxBundle() {
  if (!fs.existsSync(SRC_PATH)) {
    throw new Error(`Upstream docx bundle not found at ${SRC_PATH}`);
  }

  const raw = fs.readFileSync(SRC_PATH, 'utf8');

  // Strip BOM if present
  let content = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;

  // Escape raw non-characters and sensitive code points into standard JS ASCII escapes:
  // - U+FFFF: Unicode noncharacter (0xEF 0xBF 0xBF) rejected by Chromium's base::IsStringUTF8()
  // - U+FEFF: Zero-width non-break space / BOM character inside XML parser
  // - U+FFFD: Unicode replacement character inside string_decoder polyfill
  //
  // NOTE: String.replace with '\\uXXXX' inserts 6 ASCII chars (\, u, X, X, X, X).
  // When parsed as JS source, this evaluates to a single Unicode code point (length === 1).
  content = content
    .replace(/\uffff/g, '\\uFFFF')
    .replace(/\ufeff/g, '\\uFEFF')
    .replace(/\ufffd/g, '\\uFFFD');

  // Ensure output directory exists
  const destDir = path.dirname(DEST_PATH);
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  fs.writeFileSync(DEST_PATH, content, { encoding: 'utf8' });
  console.log(`Successfully re-encoded docx bundle: ${DEST_PATH} (${Buffer.byteLength(content, 'utf8')} bytes)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve('scripts/build-docx-bundle.js')) {
  reencodeDocxBundle();
}

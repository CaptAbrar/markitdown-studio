import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { verifyExtensionEncoding } from './verify-extension-encoding.js';

const EXTENSION_DIR = path.resolve('MarkItDown Companion Extension');
const DIST_DIR = path.resolve('dist-extension');

async function getFilesRecursively(dir) {
  const dirents = await fs.promises.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(dirents.map((dirent) => {
    if (dirent.name === '_metadata' || dirent.name === '.git' || dirent.name.startsWith('.')) {
      return [];
    }
    const res = path.resolve(dir, dirent.name);
    return dirent.isDirectory() ? getFilesRecursively(res) : res;
  }));
  return files.flat();
}

async function createZip(manifestType) {
  const zip = new JSZip();
  const files = await getFilesRecursively(EXTENSION_DIR);

  for (const file of files) {
    const relativePath = path.relative(EXTENSION_DIR, file).replace(/\\/g, '/');
    
    // Ignore internal browser-generated directories and hidden files
    if (relativePath.startsWith('_metadata/') || relativePath === '_metadata' || relativePath.startsWith('.')) continue;

    // Ignore manifests that don't match the target browser
    if (relativePath === 'manifest.firefox.json' && manifestType === 'chrome') continue;
    if (relativePath === 'manifest.json' && manifestType === 'firefox') continue;

    let content = await fs.promises.readFile(file);

    if (relativePath === 'manifest.json' && manifestType === 'chrome') {
      // Chrome uses manifest.json as-is
      zip.file('manifest.json', content);
    } else if (relativePath === 'manifest.firefox.json' && manifestType === 'firefox') {
      // Firefox uses manifest.firefox.json renamed to manifest.json
      zip.file('manifest.json', content);
    } else {
      zip.file(relativePath, content);
    }
  }

  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  const zipName = manifestType === 'chrome' ? 'MarkItDown-Companion-Chrome.zip' : 'MarkItDown-Companion-Firefox.zip';
  const outputPath = path.join(DIST_DIR, zipName);

  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  await fs.promises.writeFile(outputPath, buffer);
  console.log(`Created zip: ${outputPath}`);
}

async function main() {
  console.log('Verifying extension files encoding...');
  const { errors, passedCount } = await verifyExtensionEncoding(EXTENSION_DIR);
  if (errors.length > 0) {
    console.error(`Encoding verification failed with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err.file}: ${err.error}`);
    }
    process.exit(1);
  }
  console.log(`Verified ${passedCount} files: valid UTF-8 without BOM.`);

  console.log('Packaging extensions...');
  await createZip('chrome');
  await createZip('firefox');
  console.log('Packaging complete!');
}

main().catch(console.error);

import fs from 'fs';
import vm from 'vm';

const code = fs.readFileSync('MarkItDown Companion Extension/lib/docx.min.js', 'utf8');

const ctx = {
  setTimeout, clearTimeout, setImmediate, clearImmediate,
  Buffer, console, TextEncoder, TextDecoder, Uint8Array, Blob,
  process
};
vm.createContext(ctx);
vm.runInContext(code, ctx);

console.log('1. docx symbols loaded:', Object.keys(ctx.docx).length);

// Check SPLIT_TOKEN
const splitIdx = code.indexOf('var SPLIT_TOKEN = ');
const splitSnippet = code.slice(splitIdx, splitIdx + 30);
console.log('2. SPLIT_TOKEN snippet:', JSON.stringify(splitSnippet));
const splitVal = eval(code.slice(splitIdx + 18, splitIdx + 26).replace(';', ''));
console.log('   SPLIT_TOKEN length:', splitVal.length, 'codePoint:', splitVal.codePointAt(0).toString(16));
if (splitVal.length !== 1 || splitVal.codePointAt(0) !== 0xFFFF) {
  throw new Error('SPLIT_TOKEN runtime value is corrupt!');
}

// Check sax-js BOM check
const saxIdx = code.indexOf('c === "\\uFEFF"');
console.log('3. sax-js BOM snippet found:', saxIdx !== -1);
if (saxIdx === -1) {
  throw new Error('sax-js BOM check is corrupt!');
}

// Check string_decoder
const sdIdx = code.indexOf('return "\\uFFFD"');
console.log('4. string_decoder snippet found:', sdIdx !== -1);
if (sdIdx === -1) {
  throw new Error('string_decoder replacement character is corrupt!');
}

const { Document, Paragraph, TextRun, Packer, patchDocument, PatchType } = ctx.docx;
const doc = new Document({
  sections: [{
    children: [
      new Paragraph({ children: [new TextRun('Hello {{name}}!')] })
    ]
  }]
});

const buf = await Packer.toBuffer(doc);
const patched = await patchDocument({
  outputType: 'nodebuffer',
  data: buf,
  patches: {
    name: {
      type: PatchType.PARAGRAPH,
      children: [new TextRun('World')]
    }
  }
});
console.log('5. patchDocument success, patched bytes:', patched.length);
console.log('ALL DOCX CHECKS PASSED PERFECTLY!');

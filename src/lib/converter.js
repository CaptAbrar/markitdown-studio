import * as mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString()

/**
 * Convert a PDF file to Markdown text
 */
async function convertPdf(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const totalPages = pdf.numPages
  let markdownLines = []

  markdownLines.push(`# ${file.name.replace(/\.pdf$/i, '')}`)
  markdownLines.push('')

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()

    let lastY = null
    let line = ''

    for (const item of textContent.items) {
      if (item.str.trim() === '') continue

      if (lastY !== null && Math.abs(item.transform[5] - lastY) > 2) {
        if (line.trim()) markdownLines.push(line.trim())
        line = ''
      }
      line += item.str + ' '
      lastY = item.transform[5]
    }
    if (line.trim()) markdownLines.push(line.trim())

    if (i < totalPages) {
      markdownLines.push('')
      markdownLines.push('---')
      markdownLines.push('')
    }
  }

  return {
    markdown: markdownLines.join('\n'),
    pageCount: totalPages,
  }
}

/**
 * Convert a DOCX file to Markdown text
 */
async function convertDocx(file) {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToMarkdown({ arrayBuffer })

  let markdown = result.value
  if (result.messages.length > 0) {
    const warnings = result.messages
      .filter(m => m.type === 'warning')
      .map(m => `<!-- Warning: ${m.message} -->`)
      .join('\n')
    if (warnings) {
      markdown = warnings + '\n\n' + markdown
    }
  }

  return {
    markdown,
    pageCount: null,
  }
}

/**
 * Convert a PPTX file to Markdown text
 * Uses JSZip-based extraction of slide XML content
 */
async function convertPptx(file) {
  const arrayBuffer = await file.arrayBuffer()
  const JSZip = (await import('jszip')).default
  const zip = await JSZip.loadAsync(arrayBuffer)

  const slideFiles = Object.keys(zip.files)
    .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)/)[1])
      const numB = parseInt(b.match(/slide(\d+)/)[1])
      return numA - numB
    })

  let markdownLines = []
  markdownLines.push(`# ${file.name.replace(/\.pptx$/i, '')}`)
  markdownLines.push('')

  for (let i = 0; i < slideFiles.length; i++) {
    const slideXml = await zip.files[slideFiles[i]].async('text')
    const textContent = extractTextFromXml(slideXml)

    markdownLines.push(`## Slide ${i + 1}`)
    markdownLines.push('')

    if (textContent.length > 0) {
      for (const text of textContent) {
        markdownLines.push(text)
      }
    } else {
      markdownLines.push('*[No text content]*')
    }

    markdownLines.push('')
    if (i < slideFiles.length - 1) {
      markdownLines.push('---')
      markdownLines.push('')
    }
  }

  return {
    markdown: markdownLines.join('\n'),
    pageCount: slideFiles.length,
  }
}

/**
 * Extract text nodes from PPTX XML slide content
 */
function extractTextFromXml(xml) {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'text/xml')

  const texts = []
  const textElements = doc.querySelectorAll('*')

  let currentParagraph = ''

  for (const el of textElements) {
    if (el.localName === 'p' && el.namespaceURI?.includes('drawingml')) {
      if (currentParagraph.trim()) {
        texts.push(currentParagraph.trim())
      }
      currentParagraph = ''
    }
    if (el.localName === 't' && el.namespaceURI?.includes('drawingml')) {
      currentParagraph += el.textContent
    }
  }
  if (currentParagraph.trim()) {
    texts.push(currentParagraph.trim())
  }

  return texts.filter(t => t.length > 0)
}

/**
 * Main conversion dispatcher
 */
export async function convertFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  const startTime = performance.now()

  let result

  switch (ext) {
    case 'pdf':
      result = await convertPdf(file)
      break
    case 'docx':
      result = await convertDocx(file)
      break
    case 'pptx':
      result = await convertPptx(file)
      break
    default:
      throw new Error(`Unsupported format: .${ext}`)
  }

  const processingTime = Math.round(performance.now() - startTime)

  return {
    ...result,
    processingTimeMs: processingTime,
    fileName: file.name,
    fileSize: file.size,
    fileType: ext,
  }
}

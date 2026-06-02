/**
 * Generate extension icons as PNG files.
 * Run: node extension/icons/generate-icons.js
 *
 * Creates icon16.png, icon48.png, icon128.png
 * Using a simple canvas approach — black document icon on cream background.
 */

const { createCanvas } = (() => {
  try {
    return require('canvas')
  } catch {
    // Fallback: create placeholder PNGs using raw PNG buffer
    return { createCanvas: null }
  }
})()

const fs = require('fs')
const path = require('path')

// Minimal 1x1 PNG for fallback (transparent)
const MINIMAL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

function generateIcon(size) {
  if (!createCanvas) {
    // If canvas module not available, create a simple placeholder
    console.log(`[Icon] canvas module not available, creating placeholder ${size}x${size}`)
    return MINIMAL_PNG
  }

  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')
  const scale = size / 128

  // Background: cream
  ctx.fillStyle = '#F4F4F0'
  ctx.fillRect(0, 0, size, size)

  // Border
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 4 * scale

  // Document icon body
  const docX = 28 * scale
  const docY = 12 * scale
  const docW = 72 * scale
  const docH = 96 * scale
  const foldSize = 20 * scale

  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.moveTo(docX, docY)
  ctx.lineTo(docX + docW - foldSize, docY)
  ctx.lineTo(docX + docW, docY + foldSize)
  ctx.lineTo(docX + docW, docY + docH)
  ctx.lineTo(docX, docY + docH)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Fold triangle
  ctx.beginPath()
  ctx.moveTo(docX + docW - foldSize, docY)
  ctx.lineTo(docX + docW - foldSize, docY + foldSize)
  ctx.lineTo(docX + docW, docY + foldSize)
  ctx.closePath()
  ctx.strokeStyle = '#000000'
  ctx.stroke()

  // Lines inside document
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 3 * scale
  const lineY = docY + 36 * scale
  const lineGap = 14 * scale

  for (let i = 0; i < 4; i++) {
    const y = lineY + i * lineGap
    const width = i === 3 ? docW * 0.45 : docW * 0.65
    ctx.beginPath()
    ctx.moveTo(docX + 12 * scale, y)
    ctx.lineTo(docX + 12 * scale + width, y)
    ctx.stroke()
  }

  // Arrow (send/export indicator) bottom right
  const arrowX = docX + docW - 8 * scale
  const arrowY = docY + docH + 4 * scale
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 3 * scale
  ctx.beginPath()
  ctx.moveTo(arrowX - 16 * scale, arrowY)
  ctx.lineTo(arrowX, arrowY)
  ctx.lineTo(arrowX - 6 * scale, arrowY - 6 * scale)
  ctx.stroke()

  return canvas.toBuffer('image/png')
}

const sizes = [16, 48, 128]
const dir = path.dirname(__filename || __dirname)

sizes.forEach((size) => {
  const buffer = generateIcon(size)
  const filename = path.join(dir, `icon${size}.png`)
  fs.writeFileSync(filename, buffer)
  console.log(`Created ${filename} (${buffer.length} bytes)`)
})

console.log('Done! Icon files generated.')

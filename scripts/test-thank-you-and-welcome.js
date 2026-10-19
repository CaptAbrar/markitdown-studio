import fs from 'fs'
import path from 'path'
import JSZip from 'jszip'
import { validateChromiumUtf8 } from './verify-extension-encoding.js'

async function runTests() {
  console.log('=== VERIFYING THANK YOU PAGE & INSTALLATION WELCOME ONBOARDING ===\n')

  let passed = 0
  let failed = 0

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ Pass: ${message}`)
      passed++
    } else {
      console.error(`  ✗ FAIL: ${message}`)
      failed++
    }
  }

  // 1. Service Worker Checks
  console.log('[Suite 1] Verifying Extension Service Worker...')
  const swPath = path.resolve('MarkItDown Companion Extension/background/service-worker.js')
  const swContent = fs.readFileSync(swPath, 'utf8')
  assert(swContent.includes('function setupUninstallURL()'), 'service-worker.js defines setupUninstallURL')
  assert(swContent.includes('chrome.runtime.setUninstallURL(uninstallUrl'), 'service-worker.js calls chrome.runtime.setUninstallURL')
  assert(swContent.includes('utm_source=extension_uninstall'), 'service-worker.js includes utm_source=extension_uninstall')
  assert(swContent.includes("details?.reason === 'install'") || swContent.includes("details.reason === 'install'"), 'service-worker.js checks details.reason === "install"')
  assert(swContent.includes("chrome.runtime.getURL('welcome/welcome.html')"), 'service-worker.js opens welcome/welcome.html on install')

  // 2. Manifest Web Accessible Resources
  console.log('\n[Suite 2] Verifying Manifests Web Accessible Resources...')
  const chromeManifest = JSON.parse(fs.readFileSync('MarkItDown Companion Extension/manifest.json', 'utf8'))
  const firefoxManifest = JSON.parse(fs.readFileSync('MarkItDown Companion Extension/manifest.firefox.json', 'utf8'))
  const chromeHasWelcome = chromeManifest.web_accessible_resources?.some(r => r.resources.includes('welcome/*'))
  const firefoxHasWelcome = firefoxManifest.web_accessible_resources?.some(r => r.resources.includes('welcome/*'))
  assert(chromeHasWelcome, 'manifest.json includes "welcome/*" in web_accessible_resources')
  assert(firefoxHasWelcome, 'manifest.firefox.json includes "welcome/*" in web_accessible_resources')

  // 3. Welcome Onboarding Files & Encoding
  console.log('\n[Suite 3] Verifying Welcome Onboarding Page Files & Content...')
  const welcomeFiles = [
    'MarkItDown Companion Extension/welcome/welcome.html',
    'MarkItDown Companion Extension/welcome/welcome.css',
    'MarkItDown Companion Extension/welcome/welcome.js'
  ]
  for (const wf of welcomeFiles) {
    const fullPath = path.resolve(wf)
    assert(fs.existsSync(fullPath), `${wf} exists`)
    const buf = fs.readFileSync(fullPath)
    const validResult = validateChromiumUtf8(buf, wf)
    assert(validResult.valid, `${wf} is valid UTF-8 without BOM: ${validResult.valid ? 'OK' : validResult.error}`)
  }

  const welcomeHtml = fs.readFileSync('MarkItDown Companion Extension/welcome/welcome.html', 'utf8')
  assert(welcomeHtml.includes('PIN MARKITDOWN COMPANION'), 'welcome.html has header PIN MARKITDOWN COMPANION')
  assert(welcomeHtml.includes('extension'), 'welcome.html mentions puzzle piece extension icon')
  assert(welcomeHtml.includes('push_pin'), 'welcome.html mentions pin icon')
  assert(welcomeHtml.includes('btn-got-it'), 'welcome.html includes "Got it" button')
  assert(welcomeHtml.includes('OPEN WEB CONVERTER'), 'welcome.html includes "OPEN WEB CONVERTER" link')
  assert(welcomeHtml.includes('Abrar Nabil • NeoSparkX'), 'welcome.html includes author attribution')

  // 4. React App Routes & Thank You Page
  console.log('\n[Suite 4] Verifying React App Routes & ThankYouPage...')
  const appJsx = fs.readFileSync('src/App.jsx', 'utf8')
  assert(appJsx.includes('import ThankYouPage from \'./pages/ThankYouPage\''), 'src/App.jsx imports ThankYouPage')
  assert(appJsx.includes('path="/thank-you" element={<ThankYouPage />}'), 'src/App.jsx registers /thank-you route')
  assert(appJsx.includes('path="/uninstall" element={<ThankYouPage />}'), 'src/App.jsx registers /uninstall route')

  const thankYouPath = path.resolve('src/pages/ThankYouPage.jsx')
  assert(fs.existsSync(thankYouPath), 'src/pages/ThankYouPage.jsx exists')
  const thankYouContent = fs.readFileSync(thankYouPath, 'utf8')
  assert(thankYouContent.includes('THANK YOU FOR TRYING MARKITDOWN COMPANION'), 'ThankYouPage has required header')
  assert(thankYouContent.includes('FEEDBACK_OPTIONS'), 'ThankYouPage has 1-click feedback options')
  assert(thankYouContent.includes('feedback-comments'), 'ThankYouPage has optional comments textarea')
  assert(thankYouContent.includes('FEEDBACK RECEIVED'), 'ThankYouPage has thank-you confirmation toast')
  assert(thankYouContent.includes('OPEN MARKITDOWN WEB CONVERTER'), 'ThankYouPage has "Open MarkItDown Web Converter" link')
  assert(thankYouContent.includes('RE-INSTALL EXTENSION'), 'ThankYouPage has "Re-install Extension" link')
  assert(thankYouContent.includes('Abrar Nabil') && thankYouContent.includes('NeoSparkX'), 'ThankYouPage has attribution "Created by Abrar Nabil • NeoSparkX"')

  // 5. Packaged Distribution Zips
  console.log('\n[Suite 5] Verifying Packaged Distribution Zips...')
  const chromeZipBuf = fs.readFileSync('dist-extension/MarkItDown-Companion-Chrome.zip')
  const chromeZip = await JSZip.loadAsync(chromeZipBuf)
  assert(Boolean(chromeZip.file('welcome/welcome.html')), 'Chrome zip contains welcome/welcome.html')
  assert(Boolean(chromeZip.file('welcome/welcome.css')), 'Chrome zip contains welcome/welcome.css')
  assert(Boolean(chromeZip.file('welcome/welcome.js')), 'Chrome zip contains welcome/welcome.js')

  const ffZipBuf = fs.readFileSync('dist-extension/MarkItDown-Companion-Firefox.zip')
  const ffZip = await JSZip.loadAsync(ffZipBuf)
  assert(Boolean(ffZip.file('welcome/welcome.html')), 'Firefox zip contains welcome/welcome.html')
  assert(Boolean(ffZip.file('welcome/welcome.css')), 'Firefox zip contains welcome/welcome.css')
  assert(Boolean(ffZip.file('welcome/welcome.js')), 'Firefox zip contains welcome/welcome.js')

  console.log(`\n========================================`)
  console.log(`TOTAL: ${passed} Passed, ${failed} Failed`)
  console.log(`========================================`)

  if (failed > 0) {
    process.exit(1)
  }
}

runTests().catch((err) => {
  console.error('Test script crashed:', err)
  process.exit(1)
})

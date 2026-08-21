import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const src1 = 'C:\\Users\\capta\\.gemini\\antigravity-ide\\brain\\1eeb23db-b744-42f1-9f97-06e73fae3a57\\.user_uploaded\\media_1787342673839.png'
const src2 = 'C:\\Users\\capta\\.gemini\\antigravity-ide\\brain\\1eeb23db-b744-42f1-9f97-06e73fae3a57\\.user_uploaded\\media_1787342678573.jpg'

const dest1 = path.resolve(__dirname, '../public/smartscreen-step1.png')
const dest2 = path.resolve(__dirname, '../public/smartscreen-step2.jpg')

fs.copyFileSync(src1, dest1)
fs.copyFileSync(src2, dest2)
console.log('Copied smartscreen images to public folder successfully!')

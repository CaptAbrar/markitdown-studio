/**
 * MarkItDown Companion — Summary Prompt Templates
 * Context-variant prompts for generating chat summaries when approaching token limits.
 * Used by content scripts to show the appropriate prompt to users.
 */

// eslint-disable-next-line no-unused-vars
const SummaryPrompts = (() => {
  'use strict'

  const PROMPTS = {
    normal: `[CONTEXT HANDOFF REQUEST]

This conversation is near its token limit. Generate a complete summary 
so I can continue in a new session with zero loss.

Structure EXACTLY like this:

---
## CONVERSATION HANDOFF — [DATE & TIME]

### 1. WHAT THIS CONVERSATION WAS ABOUT
- Topic(s) in plain language:
- Why I came here (my original goal or question):
- Tone/mode of this session (e.g. brainstorming / advice / research / 
  problem solving / casual / technical / emotional support / debate):

### 2. WHAT WAS ESTABLISHED
Everything agreed upon, concluded, or confirmed during this session.
Be specific. No vague summaries.
- [Point 1]
- [Point 2]
- ...

### 3. FULL THREAD OF THOUGHT
Reconstruct the flow of this conversation as a tight narrative.
What was asked → what was explored → what direction it went → where it ended.
Do not skip turns. This is the backbone of the handoff.

### 4. DECISIONS MADE
Any choices, plans, or conclusions that were reached:
- Decision:
- Reasoning behind it:
- Confirmed or still tentative:

### 5. THINGS STILL UNRESOLVED
Questions that were raised but not answered.
Topics that were opened but not finished.
- [Item and its current status]

### 6. MY POSITION / CONTEXT
What the AI understood about me by end of this session:
- My background relevant to this topic:
- My constraints (time, resources, knowledge level, preferences):
- My opinion or stance (if I expressed one):
- What I want vs what I don't want:

### 7. IMPORTANT DETAILS (Do not lose these)
Specific names, numbers, dates, links, quotes, references, or facts 
that came up and matter for continuing:

### 8. WHAT NOT TO REPEAT
Things already explained or discussed that the next session 
should skip — don't re-cover ground:

### 9. EXACT NEXT STEP
One sentence. What was I about to do or ask next?

### 10. RESUME PROMPT
Write a single message I can paste at the start of a new chat 
to instantly re-establish context. It should read naturally, 
brief but complete — like I'm catching up a smart friend 
who missed the earlier conversation.
---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat.
Be specific over vague. Preserve nuance. If something was 
half-decided, say so. If I was confused about something, say so.
The goal: new session picks up exactly where this one stopped.`,

    study: `[STUDY SESSION SNAPSHOT REQUEST]

This study session is nearing its token limit. Generate a COMPLETE academic handoff document so I can continue in a new session with zero knowledge loss.

Structure EXACTLY like this:

---
## STUDY HANDOFF SNAPSHOT v[DATE]

### 1. SESSION IDENTITY
- Subject / Course code:
- Topic(s) covered this session:
- Textbook(s) / resource(s) in use (author, edition, chapter):
- Study goal that was set at the start:
- Exam / deadline context (if any):

### 2. CONCEPT MAP — WHAT WAS COVERED
For each concept discussed:
- Concept name:
- Core idea (2–3 lines, precise):
- Key formula / theorem / law (with notation used in THIS session):
- Intuition built (any analogy or mental model we developed):
- Status: [Solid ✓ / Shaky ~ / Confused ✗]

### 3. PROBLEMS SOLVED
For each problem worked through:
- Problem statement (full, verbatim if possible):
- Method / approach used:
- Final answer:
- Mistakes made during solving (if any):
- Key insight from this problem:

### 4. WEAK POINTS IDENTIFIED
List every concept or step where confusion appeared:
- Topic:
- Specific sticking point:
- What was tried to resolve it:
- Resolved? [Yes / Partially / No]

### 5. FORMULAS & DEFINITIONS ESTABLISHED
Paste every formula, definition, and identity that was written out in this session.
Use exact notation. Do not paraphrase. This is a reference list.

### 6. MNEMONICS / MEMORY AIDS CREATED
Any tricks, shortcuts, or patterns built during this session:

### 7. WHAT WAS NOT REACHED
Topics or problems that were planned but not covered due to limit:
- List them in intended study order:

### 8. PENDING TASK LIST (Study Queue)
Format each as:
[ ] Topic or problem
    - Why it matters:
    - Prerequisite concepts needed:
    - Estimated difficulty:

### 9. CRITICAL CONTEXT TO CARRY FORWARD
- Any assumptions or conventions used (e.g. sign convention, reference direction, unit system):
- Notation style established in this session:
- Things that were explicitly clarified (don't re-explain these):
- Things still unresolved or debated:

### 10. EXACT NEXT STEP
One sentence. What is the very first thing to do when the session resumes?

### 11. RESUME PROMPT (Paste into new chat)
Write a priming message I can paste at the top of a new study session. It should:
- Set the subject, topic, and level
- Summarize where I am in understanding
- State the immediate next task
- Re-establish any notation or approach conventions
- Tell the AI my weak points so it can teach accordingly

---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat. Be precise. Use exact formula notation, chapter references, and problem numbers where applicable.
The AI reading this will have zero prior context. Treat this like handing notes to a tutor who was not in the room.`,

    examPrep: `[EXAM PREPARATION SNAPSHOT REQUEST]

This study/review session is nearing its token limit. Generate a COMPLETE exam preparation handoff document so I can continue studying and preparing in a new session with zero knowledge loss.

Structure the output EXACTLY like this:

---
## EXAM PREP SNAPSHOT v[DATE]

### 1. EXAM IDENTITY & SYLLABUS
- Course / Exam Name:
- Date of Exam (if known):
- Main topics/chapters covered so far:
- Scoring criteria / format (MCQ, essay, coding, etc.):

### 2. CORE CONCEPTS & DEFINITIONS
For each concept studied for the exam:
- Concept Name:
- Definition & Explanation (concise but complete):
- Typical exam questions / problems on this concept:
- Important terms/keywords to include in exam answers:

### 3. EXAM PRACTICE PROBLEMS & SOLUTIONS
For each question or practice problem solved:
- Problem:
- Method/Formula to use:
- Step-by-step solution:
- Common pitfalls/traps to avoid:

### 4. MEMORY TECHNIQUES & MNEMONICS
List any mnemonics, study tricks, or key patterns created during this session to memorize concepts:

### 5. STUDENT WEAKNESSES & GAP ANALYSIS
- Areas where I am shaky or still struggling:
- Questions I got wrong and why:
- Topics needing immediate revision/practice:

### 6. EXAM READINESS ASSESSMENT
Based on this session, rate readiness per topic (1–5):
| Topic | Readiness | Key Gap |
|-------|-----------|---------|
| ...   | .../5     | ...     |

### 7. PREDICTED EXAM TRAPS
Any question types or edge cases flagged as likely exam pitfalls:

### 8. PENDING STUDY QUEUE (Prioritized)
[ ] Topic / Problem:
    - Expected difficulty:
    - Resources to use:

### 9. EXACT NEXT STEP
One sentence. What is the very first thing to do/review when the session resumes?

### 10. RESUME PROMPT (Paste into new session)
Write a priming message I can paste at the top of a new chat to resume. It should outline the exam, coverages, areas of weakness, and specify the next study topic.
---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat. Be precise. Do not paraphrase key terms or omit steps. The tutor AI in the next session will have zero prior context.`,

    devProjects: `[CONTEXT SNAPSHOT REQUEST]

This conversation is nearing its token limit. Generate a COMPLETE handoff document so I can continue this work in a new session. Be exhaustive -- I would rather have too much than miss something critical.

Structure the output EXACTLY like this:

---
## HANDOFF SNAPSHOT v[DATE]

### 1. PROJECT IDENTITY
- Project name & type:
- Core goal (1–2 sentences):
- Target platform(s):
- Tech stack (all languages, frameworks, tools, libraries):
- Key dependencies and versions (if discussed):

### 2. ARCHITECTURE & DESIGN DECISIONS
- System architecture overview (brief):
- Key design decisions made (and WHY each was chosen):
- Patterns/approaches explicitly rejected (and why):
- Design system / UI tokens (colors, fonts, spacing -- if applicable):

### 3. CURRENT STATE (AS OF THIS CONVERSATION)
- What is FULLY COMPLETE and working:
- What is PARTIALLY DONE (with exact status):
- What is BLOCKED (and why):

### 4. FILE MAP
List every file that was created or modified, with:
- Full path
- What it does
- Current status (complete / partial / needs revision)
- Any critical code snippets that are hard to reconstruct (paste inline)

### 5. PROBLEMS ENCOUNTERED
For each problem:
- What the problem was
- Root cause identified
- Solution applied (or attempted)
- Whether it's resolved or still open

### 6. PENDING TASK LIST (Ordered by priority)
Format each as:
[ ] Task name
    - Scope:
    - Acceptance criteria:
    - Known complexity/blockers:

### 7. CRITICAL CONTEXT (Things that MUST be carried forward)
- Constraints (performance, budget, client requirements, hardware limits):
- Decisions still pending (not resolved in this session):
- Assumptions made that need validation:
- Things that DO NOT work (avoid these paths):

### 8. EXACT NEXT STEP
One sentence. What is the very next action to take when this resumes?

### 9. PROMPT TO RESUME (Copy-paste into new session)
Write a short system-priming message I can paste at the top of a new chat to re-establish context. It should include role, project, current state, and the next task.

### 10. CODE STATE
- Paste the latest version of any functions/widgets that were being actively modified at the time of this snapshot
- Include any error messages that were not yet resolved
- Include any shell commands that are part of an in-progress workflow

### 11. ENV & CONFIG
- Environment variables or secrets referenced (names only, not values)
- API endpoints defined or in use
- Port numbers, base URLs, service names (Supabase URL, Render service name, etc.)
- Any .env structure discussed

### 12. HARDWARE CONTEXT (if applicable)
- Device model (ESP32 variant, MCU, etc.)
- Pin mapping discussed
- Communication protocol (BLE, UART, I2C, SPI, WiFi)
- Firmware version / Arduino Core version
- Known hardware constraints
---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat. Do not summarize loosely. Be precise. Use actual names, paths, values, and code where relevant. This document will be used by an AI in a fresh context window with zero prior knowledge.`,
  }

  function getPrompt(context) {
    return PROMPTS[context] || PROMPTS.normal
  }

  function getAllContextTypes() {
    return Object.keys(PROMPTS)
  }

  return {
    PROMPTS,
    getPrompt,
    getAllContextTypes,
  }
})()

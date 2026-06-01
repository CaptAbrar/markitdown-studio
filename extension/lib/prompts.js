/**
 * MarkItDown Companion — Summary Prompt Templates
 * Context-variant prompts for generating chat summaries when approaching token limits.
 * Used by content scripts to show the appropriate prompt to users.
 */

// eslint-disable-next-line no-unused-vars
const SummaryPrompts = (() => {
  'use strict'

  const PROMPTS = {
    normal: `Please provide a comprehensive summary of our entire conversation. Include:

1. **Main Topics Discussed**: List every major topic/question we covered
2. **Key Decisions & Conclusions**: What was decided or agreed upon
3. **Important Details**: Specific facts, figures, URLs, or technical details mentioned
4. **Action Items**: Any tasks, next steps, or to-dos that were identified
5. **Open Questions**: Anything left unresolved or needing follow-up
6. **Context & Background**: Any relevant context that would help someone continue this conversation

Format this as a structured document that I can paste into a new AI chat to seamlessly continue where we left off. Be thorough — don't omit anything that might be relevant for continuation.`,

    study: `Please provide a detailed academic summary of our entire study/research conversation. Include:

1. **Subject & Scope**: What topic(s) we studied and the depth of coverage
2. **Key Concepts Explained**: List each concept with a brief explanation
3. **Definitions & Terminology**: Important terms that were defined
4. **Examples & Analogies**: Notable examples used to explain concepts
5. **Connections & Relationships**: How different concepts relate to each other
6. **Questions Answered**: Each question I asked and a summary of the answer
7. **Areas of Confusion Clarified**: Points that needed extra explanation
8. **Resources & References**: Any books, papers, links, or sources mentioned
9. **Study Progress**: What we've covered vs. what remains
10. **Recommended Next Steps**: What to study or review next

Format this as comprehensive study notes that I can use to continue learning in a new session. Preserve all technical accuracy.`,

    coding: `Please provide a detailed technical summary of our entire coding/development conversation. Include:

1. **Project Overview**: What we were building or debugging
2. **Tech Stack**: Languages, frameworks, libraries, and tools used
3. **Architecture Decisions**: Design patterns, architecture choices, and reasoning
4. **Code Changes Made**: Summary of all code modifications (files changed, functions added/modified)
5. **Key Code Snippets**: The most important code blocks that represent the current state
6. **Bugs Found & Fixed**: Issues encountered and how they were resolved
7. **Configuration Changes**: Any config, environment, or dependency changes
8. **Current State**: What's working, what's not, what's in progress
9. **Known Issues**: Bugs, limitations, or technical debt identified
10. **Next Steps**: Remaining tasks, features to implement, or improvements planned
11. **File Structure**: Relevant file/directory layout if discussed

Format this as a technical handoff document that I can paste into a new coding session. Include actual code where it's essential for understanding the current state.`,

    project: `Please provide a comprehensive project management summary of our entire conversation. Include:

1. **Project Scope**: What the project is about and its objectives
2. **Requirements Gathered**: Functional and non-functional requirements discussed
3. **Decisions Made**: All project decisions with rationale
4. **Timeline & Milestones**: Any deadlines, phases, or milestones mentioned
5. **Tasks Breakdown**: All tasks identified, their status (done/in-progress/todo), and assignments
6. **Dependencies & Blockers**: Items that depend on others or are blocking progress
7. **Risks Identified**: Any risks or concerns raised
8. **Stakeholder Input**: Feedback or requirements from stakeholders mentioned
9. **Resources & Budget**: Any resource allocations or budget discussions
10. **Meeting Notes**: Key discussion points and outcomes
11. **Next Actions**: Prioritized list of what needs to happen next

Format this as a project status document that I can use to continue planning in a new session.`,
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

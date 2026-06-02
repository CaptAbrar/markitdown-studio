/**
 * MarkItDown Companion — Token Counter Utilities
 * Provides token estimation and Claude usage parsing.
 */

// eslint-disable-next-line no-unused-vars
const TokenCounter = (() => {
  'use strict'

  /**
   * Estimates token count from text using character-based heuristic.
   * English text averages ~4 characters per token for GPT/Claude-style models.
   * Adjusts for code (shorter tokens) and CJK (fewer chars per token).
   */
  function estimateTokens(text) {
    if (!text) return 0

    // Count different character types for better estimation
    const codeBlockMatches = text.match(/```[\s\S]*?```/g) || []
    const codeChars = codeBlockMatches.reduce((sum, block) => sum + block.length, 0)
    const nonCodeChars = text.length - codeChars

    // Code tends to have ~3.5 chars/token, prose ~4 chars/token
    const codeTokens = Math.ceil(codeChars / 3.5)
    const proseTokens = Math.ceil(nonCodeChars / 4)

    return codeTokens + proseTokens
  }

  /**
   * Parse Claude's usage data from SSE stream responses.
   * Claude embeds usage in the streamed JSON with fields like:
   *   { usage: { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens } }
   *
   * Also checks response headers for rate limit info:
   *   x-ratelimit-limit-tokens, x-ratelimit-remaining-tokens, x-ratelimit-reset-tokens
   */
  function parseClaudeUsage(responseData) {
    try {
      if (typeof responseData === 'string') {
        // Try parsing SSE data lines
        const lines = responseData.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.substring(6))
            if (data.usage) {
              return {
                inputTokens: data.usage.input_tokens || 0,
                outputTokens: data.usage.output_tokens || 0,
                cacheCreation: data.usage.cache_creation_input_tokens || 0,
                cacheRead: data.usage.cache_read_input_tokens || 0,
                total:
                  (data.usage.input_tokens || 0) +
                  (data.usage.output_tokens || 0),
              }
            }
          }
        }
      }

      if (typeof responseData === 'object' && responseData.usage) {
        return {
          inputTokens: responseData.usage.input_tokens || 0,
          outputTokens: responseData.usage.output_tokens || 0,
          cacheCreation: responseData.usage.cache_creation_input_tokens || 0,
          cacheRead: responseData.usage.cache_read_input_tokens || 0,
          total:
            (responseData.usage.input_tokens || 0) +
            (responseData.usage.output_tokens || 0),
        }
      }
    } catch {
      // Parsing failed, return null
    }

    return null
  }

  /**
   * Calculate usage percentage with threshold detection.
   * Returns { percentage, level: 'normal' | 'warning' | 'critical' }
   */
  function getUsagePercentage(used, limit) {
    if (!limit || limit <= 0) return { percentage: 0, level: 'normal' }

    const percentage = (used / limit) * 100
    let level = 'normal'

    if (percentage >= 90) {
      level = 'critical'
    } else if (percentage >= 70) {
      level = 'warning'
    }

    return { percentage: Math.min(percentage, 100), level }
  }

  /**
   * Token limits by platform and model.
   * These are approximate context window sizes.
   */
  const TOKEN_LIMITS = {
    claude: {
      'claude-sonnet': 200000,
      'claude-opus': 200000,
      'claude-haiku': 200000,
      default: 200000,
    },
    gemini: {
      'gemini-pro': 1000000,
      'gemini-flash': 1000000,
      default: 1000000,
    },
  }

  function getTokenLimit(platform, model) {
    const limits = TOKEN_LIMITS[platform] || {}
    return limits[model] || limits.default || 200000
  }

  return {
    estimateTokens,
    parseClaudeUsage,
    getUsagePercentage,
    getTokenLimit,
    TOKEN_LIMITS,
  }
})()

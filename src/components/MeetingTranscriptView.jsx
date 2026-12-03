import { useState } from 'react'

function humanizeKey(key = '') {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(gsc|seo|ctr|ui|ux|ocr|pii|url|urls|cta|r2|p0|p1|p2|ai|llm|http|https|qa)\b/gi, (m) =>
      m.toUpperCase()
    )
    .replace(/^\w/, (c) => c.toUpperCase())
}

function isInternalPath(str) {
  return typeof str === 'string' && /^\/[a-z0-9/_-]+$/i.test(str.trim())
}

function isFullSiteUrl(str) {
  return typeof str === 'string' && /^https?:\/\/markitdown\.neosparkx\.com(\/[^\s]*)?$/i.test(str.trim())
}

function formatMetricValue(key, val) {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No'
  if (typeof val === 'number') {
    if (/ctr/i.test(key) && val > 0 && val <= 1) {
      return `${(val * 100).toFixed(2)}%`
    }
    if (/position/i.test(key)) {
      return val.toFixed(1)
    }
    return val.toLocaleString()
  }
  return String(val)
}

function statusBadgeStyle(status = '') {
  const s = String(status).toLowerCase()
  if (s.includes('selected') || s.includes('approved') || s.includes('pass') || s.includes('shipped')) {
    return 'bg-green-100 text-green-900 border-green-900'
  }
  if (s.includes('merge') || s.includes('fold') || s.includes('upgrad')) {
    return 'bg-[#E7F0FF] text-[#0A66FF] border-[#0A66FF]'
  }
  if (s.includes('defer') || s.includes('reject') || s.includes('skip')) {
    return 'bg-neutral-200 text-neutral-700 border-neutral-500'
  }
  return 'bg-[#FDF4EB] text-black border-black'
}

function funnelBadgeStyle(funnel = '') {
  const f = String(funnel).toLowerCase()
  if (f === 'windows') return 'bg-[#0A66FF] text-white border-black'
  if (f === 'extension') return 'bg-[#FF6B00] text-black border-black'
  return 'bg-black text-white border-black'
}

function LinkOrText({ value, className = '' }) {
  const str = String(value || '').trim()
  if (isInternalPath(str)) {
    return (
      <a
        href={str}
        target="_blank"
        rel="noopener noreferrer"
        className={`underline underline-offset-2 hover:text-[#FF6B00] break-all ${className}`}
      >
        {str}
      </a>
    )
  }
  if (isFullSiteUrl(str)) {
    const shortPath = str.replace(/^https?:\/\/markitdown\.neosparkx\.com/i, '') || '/'
    return (
      <a
        href={str}
        target="_blank"
        rel="noopener noreferrer"
        className={`underline underline-offset-2 hover:text-[#FF6B00] break-all ${className}`}
      >
        {shortPath}
      </a>
    )
  }
  return <span className={className}>{str}</span>
}

function GenericReadableValue({ value, depth = 0 }) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-neutral-500 italic">None</span>
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return <LinkOrText value={typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value} />
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-neutral-500 italic">None</span>
    const allPrimitives = value.every(
      (item) => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean'
    )
    if (allPrimitives) {
      return (
        <ul className="space-y-1.5 list-disc pl-4 text-sm text-neutral-800">
          {value.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              <LinkOrText value={item} />
            </li>
          ))}
        </ul>
      )
    }
    return (
      <div className="space-y-2">
        {value.map((item, idx) => (
          <div key={idx} className="border border-neutral-300 bg-[#F4F4F0] p-3">
            <GenericReadableValue value={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    )
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined && v !== null && v !== '')
    if (entries.length === 0) return <span className="text-neutral-500 italic">None</span>
    return (
      <dl className={`space-y-2 ${depth > 0 ? 'text-xs' : 'text-sm'}`}>
        {entries.map(([k, v]) => (
          <div key={k} className="border-b border-neutral-200 pb-1.5 last:border-b-0 last:pb-0">
            <dt className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-600 mb-0.5">
              {humanizeKey(k)}
            </dt>
            <dd className="text-neutral-900 leading-relaxed">
              {typeof v === 'object' ? (
                <GenericReadableValue value={v} depth={depth + 1} />
              ) : (
                <LinkOrText value={formatMetricValue(k, v)} />
              )}
            </dd>
          </div>
        ))}
      </dl>
    )
  }
  return <span>{String(value)}</span>
}

function PitchCard({ pitch }) {
  if (typeof pitch === 'string') {
    return (
      <div className="border border-black bg-[#F4F4F0] p-3 text-sm text-neutral-900">
        {pitch}
      </div>
    )
  }
  const {
    path,
    slug,
    category,
    targetKeyword,
    keyword,
    funnelTarget,
    funnel,
    status,
    rationale,
    painPoint,
    evidence,
    ...rest
  } = pitch || {}

  const displayPath = path || (category && slug ? `/${category}/${slug}` : slug || '')
  const displayKeyword = targetKeyword || keyword
  const displayFunnel = funnelTarget || funnel
  const displayReason = rationale || painPoint || evidence
  const extraEntries = Object.entries(rest).filter(([, v]) => v !== undefined && v !== null && v !== '')

  return (
    <div className="border border-black bg-[#F4F4F0] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {category && (
            <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 border border-black bg-white text-black">
              {category}
            </span>
          )}
          {displayFunnel && (
            <span
              className={`font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 border ${funnelBadgeStyle(displayFunnel)}`}
            >
              {displayFunnel}
            </span>
          )}
        </div>
        {status && (
          <span
            className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 border ${statusBadgeStyle(status)}`}
          >
            {String(status).replace(/_/g, ' ')}
          </span>
        )}
      </div>

      {displayPath && (
        <div className="font-mono text-xs font-bold text-black">
          {String(status).toLowerCase() === 'selected' ? (
            <LinkOrText value={displayPath} />
          ) : (
            <span className="break-all">{displayPath}</span>
          )}
        </div>
      )}

      {displayKeyword && (
        <div className="text-xs text-neutral-700">
          <span className="font-mono text-[10px] uppercase text-neutral-500 mr-1">Keyword:</span>
          <span className="font-medium text-black">{displayKeyword}</span>
        </div>
      )}

      {displayReason && (
        <p className="text-xs text-neutral-700 leading-relaxed">{String(displayReason)}</p>
      )}

      {extraEntries.length > 0 && (
        <div className="pt-1 border-t border-neutral-300">
          <GenericReadableValue value={Object.fromEntries(extraEntries)} depth={1} />
        </div>
      )}
    </div>
  )
}

function MetricGrid({ title, data, accent = 'text-black' }) {
  if (!data || typeof data !== 'object') return null
  const scalarEntries = []
  const complexEntries = []
  for (const [k, v] of Object.entries(data)) {
    if (v === null || v === undefined || v === '') continue
    if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 28)) {
      scalarEntries.push([k, v])
    } else {
      complexEntries.push([k, v])
    }
  }

  return (
    <div className="border border-black bg-white p-4 space-y-3">
      <div className={`font-mono text-[11px] font-bold uppercase tracking-wider ${accent}`}>{title}</div>
      {scalarEntries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {scalarEntries.map(([k, v]) => (
            <div key={k} className="border border-neutral-300 bg-[#F4F4F0] p-2.5">
              <div className="font-mono text-[9px] uppercase text-neutral-600 leading-tight">
                {humanizeKey(k)}
              </div>
              <div className="font-mono text-sm font-bold text-black mt-0.5 break-words">
                {formatMetricValue(k, v)}
              </div>
            </div>
          ))}
        </div>
      )}
      {complexEntries.length > 0 && (
        <div className="space-y-2 pt-1">
          {complexEntries.map(([k, v]) => (
            <div key={k} className="border-t border-neutral-200 pt-2">
              <div className="font-mono text-[10px] font-bold uppercase text-neutral-600 mb-1">
                {humanizeKey(k)}
              </div>
              <div className="text-xs text-neutral-800 leading-relaxed">
                <GenericReadableValue value={v} depth={1} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function MeetingTranscriptView({ meeting }) {
  const [showRawJson, setShowRawJson] = useState(false)

  if (!meeting) return null

  if (showRawJson) {
    return (
      <div className="border-t border-black pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold uppercase text-neutral-600">RAW TRANSCRIPT JSON</span>
          <button
            type="button"
            onClick={() => setShowRawJson(false)}
            className="border border-black bg-black text-white px-2.5 py-1 text-[11px] font-mono font-bold hover:bg-[#FF6B00] hover:text-black cursor-pointer"
          >
            SWITCH TO READABLE VIEW
          </button>
        </div>
        <pre className="bg-[#F4F4F0] border border-black p-3 text-xs font-mono whitespace-pre-wrap max-h-[600px] overflow-auto custom-scrollbar">
          {JSON.stringify(meeting, null, 2)}
        </pre>
      </div>
    )
  }

  const boss = meeting.bossDecision && typeof meeting.bossDecision === 'object' ? meeting.bossDecision : {}
  const bossSummary = typeof meeting.bossDecision === 'string' ? meeting.bossDecision : boss.summary
  const bossNewPages = Array.isArray(boss.newPages) ? boss.newPages : meeting.shippedUrls || []
  const bossUpgradedPages = Array.isArray(boss.upgradedPages) ? boss.upgradedPages : meeting.upgradedUrls || []
  const bossDeferred = Array.isArray(boss.deferred) ? boss.deferred : []
  const bossProposals = Array.isArray(boss.codeProposalsQueued) ? boss.codeProposalsQueued : []
  const bossHandledKeys = new Set(['summary', 'newPages', 'upgradedPages', 'deferred', 'codeProposalsQueued'])
  const bossExtraEntries = Object.entries(boss).filter(
    ([k, v]) => !bossHandledKeys.has(k) && v !== undefined && v !== null && v !== ''
  )

  const logReport =
    meeting.logAnalystReport && typeof meeting.logAnalystReport === 'object' ? meeting.logAnalystReport : null
  const logHandledKeys = new Set(['edge14d', 'gsc28d', 'userReviewsDigest', 'upgradeNominations'])
  const logExtraEntries = logReport
    ? Object.entries(logReport).filter(
        ([k, v]) => !logHandledKeys.has(k) && v !== undefined && v !== null && v !== ''
      )
    : []

  const qa = meeting.qaReport && typeof meeting.qaReport === 'object' ? meeting.qaReport : null
  const qaHandledKeys = new Set(['approvedBy', 'rounds', 'guardrailsPassed', 'initialRejectionsFixed'])
  const qaExtraEntries = qa
    ? Object.entries(qa).filter(
        ([k, v]) => !qaHandledKeys.has(k) && v !== undefined && v !== null && v !== ''
      )
    : []

  return (
    <div className="border-t-2 border-black pt-5 space-y-5 font-sans">
      {/* Controls + Goal */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[240px]">
          {meeting.bossGoal && (
            <div className="border border-black bg-[#FDF4EB] p-3.5">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF6B00] mb-1">
                MEETING OBJECTIVE
              </div>
              <p className="text-sm text-black leading-relaxed">{meeting.bossGoal}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowRawJson(true)}
          className="border border-black bg-[#F4F4F0] text-black px-2.5 py-1 text-[11px] font-mono font-bold hover:bg-black hover:text-white cursor-pointer shrink-0"
        >
          RAW JSON
        </button>
      </div>

      {/* Mentor Directives Used */}
      {Array.isArray(meeting.mentorDirectivesUsed) && meeting.mentorDirectivesUsed.length > 0 && (
        <div className="border border-black bg-amber-50 p-3.5 space-y-1.5">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-900">
            MENTOR DIRECTIVES ADDRESSED ({meeting.mentorDirectivesUsed.length})
          </div>
          <ul className="space-y-1 text-sm text-black list-disc pl-4">
            {meeting.mentorDirectivesUsed.map((d, i) => (
              <li key={i}>
                <GenericReadableValue value={d} depth={1} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. Boss Decision */}
      <div className="border-2 border-black bg-white p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-black pb-2">
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            THE ENTREPRENEUR · BOSS DECISION
          </h4>
        </div>

        {bossSummary && <p className="text-sm text-black leading-relaxed font-medium">{bossSummary}</p>}

        <div className="grid sm:grid-cols-2 gap-3">
          {bossNewPages.length > 0 && (
            <div className="border border-black bg-green-50 p-3 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-green-900">
                NEW PAGES SHIPPED ({bossNewPages.length})
              </div>
              <ul className="space-y-1 text-xs font-mono">
                {bossNewPages.map((p, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-green-800 font-bold">+</span>
                    <LinkOrText value={p} className="text-black font-bold" />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {bossUpgradedPages.length > 0 && (
            <div className="border border-black bg-[#E7F0FF] p-3 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#0A66FF]">
                PAGES UPGRADED ({bossUpgradedPages.length})
              </div>
              <ul className="space-y-1 text-xs font-mono">
                {bossUpgradedPages.map((p, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#0A66FF] font-bold">↑</span>
                    <LinkOrText value={p} className="text-black font-bold" />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {bossProposals.length > 0 && (
            <div className="border border-black bg-[#FDF4EB] p-3 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#FF6B00]">
                CODE PROPOSALS QUEUED ({bossProposals.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {bossProposals.map((id, i) => (
                  <span
                    key={i}
                    className="font-mono text-[11px] font-bold bg-white border border-black px-2 py-0.5 text-black"
                  >
                    {String(id)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {bossDeferred.length > 0 && (
            <div className="border border-neutral-400 bg-[#F4F4F0] p-3 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-neutral-600">
                DEFERRED FOR LATER ({bossDeferred.length})
              </div>
              <ul className="space-y-1 text-xs font-mono text-neutral-700">
                {bossDeferred.map((p, i) => (
                  <li key={i}>• {String(p)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {bossExtraEntries.length > 0 && (
          <div className="border border-amber-700 bg-amber-50 p-3 space-y-2">
            {bossExtraEntries.map(([k, v]) => (
              <div key={k}>
                <div className="font-mono text-[10px] font-bold uppercase text-amber-900 mb-0.5">
                  {humanizeKey(k)}
                </div>
                <div className="text-sm text-neutral-900 leading-relaxed">
                  <GenericReadableValue value={v} depth={1} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Log Analyst & Telemetry Report */}
      {logReport && (
        <div className="border-2 border-black bg-[#F4F4F0] p-4 space-y-3">
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-2">
            LOG ANALYST · TELEMETRY, GSC &amp; USER REVIEWS
          </h4>

          <div className="grid lg:grid-cols-2 gap-3">
            {logReport.edge14d && (
              <MetricGrid title="14D CLOUDFLARE EDGE SIGNALS" data={logReport.edge14d} accent="text-black" />
            )}
            {logReport.gsc28d && (
              <MetricGrid
                title="28D GOOGLE SEARCH CONSOLE"
                data={logReport.gsc28d}
                accent="text-[#0A66FF]"
              />
            )}
          </div>

          {logReport.userReviewsDigest && (
            <MetricGrid
              title="USER REVIEWS DIGEST (GMAIL AUDIT)"
              data={logReport.userReviewsDigest}
              accent="text-[#FF6B00]"
            />
          )}

          {Array.isArray(logReport.upgradeNominations) && logReport.upgradeNominations.length > 0 && (
            <div className="border border-black bg-white p-3.5 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-neutral-600">
                UPGRADE NOMINATIONS
              </div>
              <div className="flex flex-wrap gap-2">
                {logReport.upgradeNominations.map((item, i) => (
                  <span
                    key={i}
                    className="border border-black bg-[#F4F4F0] px-2.5 py-1 font-mono text-xs font-bold"
                  >
                    <LinkOrText value={item} />
                  </span>
                ))}
              </div>
            </div>
          )}

          {logExtraEntries.length > 0 && (
            <div className="border border-black bg-white p-3.5">
              <GenericReadableValue value={Object.fromEntries(logExtraEntries)} />
            </div>
          )}
        </div>
      )}

      {/* 3. Specialist Pitches */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="border-2 border-black bg-white p-4 space-y-3">
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-2">
            SEO STRATEGIST PITCHES ({(meeting.seoStrategistPitches || []).length})
          </h4>
          {(meeting.seoStrategistPitches || []).length === 0 ? (
            <p className="text-xs font-mono text-neutral-500">No pitches recorded.</p>
          ) : (
            <div className="space-y-2.5">
              {meeting.seoStrategistPitches.map((p, idx) => (
                <PitchCard key={idx} pitch={p} />
              ))}
            </div>
          )}
        </div>

        <div className="border-2 border-black bg-white p-4 space-y-3">
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-2">
            PAIN-POINT SCRAPER PITCHES ({(meeting.scraperPitches || []).length})
          </h4>
          {(meeting.scraperPitches || []).length === 0 ? (
            <p className="text-xs font-mono text-neutral-500">No pitches recorded.</p>
          ) : (
            <div className="space-y-2.5">
              {meeting.scraperPitches.map((p, idx) => (
                <PitchCard key={idx} pitch={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. QA Checker Report */}
      {qa && (
        <div className="border-2 border-black bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black pb-2">
            <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-green-800">
              QA CHECKER · FACT &amp; GUARDRAIL AUDIT
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              {qa.approvedBy && (
                <span className="border border-green-900 bg-green-100 text-green-900 font-bold px-2 py-0.5 uppercase">
                  APPROVED BY {qa.approvedBy}
                </span>
              )}
              {qa.rounds !== undefined && (
                <span className="border border-black bg-[#F4F4F0] text-black font-bold px-2 py-0.5 uppercase">
                  {qa.rounds} QA ROUND{Number(qa.rounds) === 1 ? '' : 'S'}
                </span>
              )}
            </div>
          </div>

          {Array.isArray(qa.guardrailsPassed) && qa.guardrailsPassed.length > 0 && (
            <ul className="space-y-1.5 text-sm text-neutral-800">
              {qa.guardrailsPassed.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono font-bold text-green-700 shrink-0">✓</span>
                  <span>{String(item)}</span>
                </li>
              ))}
            </ul>
          )}

          {Array.isArray(qa.initialRejectionsFixed) && qa.initialRejectionsFixed.length > 0 && (
            <div className="border border-amber-700 bg-amber-50 p-3 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-amber-900">
                QA CATCHES FIXED BEFORE SHIP ({qa.initialRejectionsFixed.length})
              </div>
              <ul className="space-y-1 text-xs text-neutral-900 list-disc pl-4 leading-relaxed">
                {qa.initialRejectionsFixed.map((item, idx) => (
                  <li key={idx}>{String(item)}</li>
                ))}
              </ul>
            </div>
          )}

          {qaExtraEntries.length > 0 && (
            <div className="pt-1 border-t border-neutral-200">
              <GenericReadableValue value={Object.fromEntries(qaExtraEntries)} />
            </div>
          )}
        </div>
      )}

      {/* 5. WhatsApp Executive Summary */}
      {meeting.whatsappSummary && (
        <div className="border border-black bg-[#F4F4F0] p-3.5 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-600">
            WHATSAPP RECAP SENT
          </div>
          <p className="text-xs font-mono text-neutral-900 whitespace-pre-wrap leading-relaxed">
            {meeting.whatsappSummary}
          </p>
        </div>
      )}
    </div>
  )
}

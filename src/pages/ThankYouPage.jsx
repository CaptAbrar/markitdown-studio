import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'

const FEEDBACK_OPTIONS = [
  { id: 'testing', label: 'Just testing' },
  { id: 'missing_features', label: 'Missing features' },
  { id: 'bug_issue', label: 'Found a bug / performance issue' },
  { id: 'not_needed', label: 'No longer need exporting' },
  { id: 'too_complex', label: 'Too complicated to use' },
  { id: 'other', label: 'Other' },
]

export default function ThankYouPage() {
  const [searchParams] = useSearchParams()
  const version = searchParams.get('v')
  const [selectedReasons, setSelectedReasons] = useState([])
  const [comments, setComments] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [showToast, setShowToast] = useState(false)

  useSEO({
    title: 'Thank You for Trying MarkItDown Companion',
    description: 'We are sorry to see you go. Help us improve MarkItDown with quick 1-click feedback.',
    keywords: 'markitdown uninstall, extension feedback, markitdown companion thank you',
    robots: 'noindex, nofollow',
  })

  const toggleReason = (id) => {
    setSelectedReasons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    // Save feedback to localStorage or log
    try {
      const feedbackEntry = {
        reasons: selectedReasons,
        comments,
        version: version || 'unknown',
        submittedAt: new Date().toISOString(),
      }
      const existing = JSON.parse(localStorage.getItem('markitdown_uninstall_feedback') || '[]')
      existing.push(feedbackEntry)
      localStorage.setItem('markitdown_uninstall_feedback', JSON.stringify(existing.slice(-20)))
    } catch {
      // LocalStorage fallback
    }

    setSubmitted(true)
    setShowToast(true)
    setTimeout(() => {
      setShowToast(false)
    }, 6000)
  }

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary py-xl px-md">
      <div className="max-w-[768px] mx-auto">
        {/* Navigation / Back link */}
        <div className="flex items-center justify-between mb-lg">
          <Link
            to="/"
            className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] mr-xs">arrow_back</span>
            BACK TO HOME
          </Link>
          <div className="flex items-center gap-xs text-label-caps text-secondary font-mono">
            <span>NEOSPARKX LABS</span>
            {version && (
              <>
                <span>•</span>
                <span className="text-[#10b981] font-bold">v{version}</span>
              </>
            )}
          </div>
        </div>

        {/* Hero Thank You Card */}
        <div className="border-2 border-black bg-white p-lg md:p-xl mb-xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-center gap-sm mb-md">
            <span className="inline-flex items-center gap-xs px-2.5 py-1 bg-black text-[#10b981] font-mono font-bold text-xs tracking-wider uppercase border border-black">
              <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
              EXTENSION UNINSTALLED
            </span>
            <span className="text-xs font-mono text-secondary">
              WE VALUE YOUR FEEDBACK
            </span>
          </div>

          <h1 className="text-2xl md:text-4xl font-mono font-bold tracking-tight text-primary uppercase mb-md">
            THANK YOU FOR TRYING MARKITDOWN COMPANION
          </h1>

          <p className="text-body-md text-secondary leading-relaxed mb-lg">
            We are genuinely grateful that you took the time to try the MarkItDown Companion extension.
            MarkItDown is open and actively evolving — your honest feedback helps us prioritize the features,
            bug fixes, and integrations that matter most to users like you.
          </p>

          {/* Toast Notification */}
          {showToast && (
            <div className="mb-lg p-md bg-black text-white border-2 border-[#10b981] shadow-[4px_4px_0px_0px_#10b981] flex items-center justify-between gap-md animate-fade-in">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-[#10b981] text-2xl">check_circle</span>
                <div>
                  <div className="font-mono font-bold text-xs uppercase tracking-wider text-[#10b981]">
                    FEEDBACK RECEIVED
                  </div>
                  <div className="text-sm text-neutral-200">
                    Thank you for your feedback! Your insights help make MarkItDown better for everyone.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowToast(false)}
                className="text-neutral-400 hover:text-white"
                aria-label="Dismiss toast"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          )}

          {/* Feedback Form */}
          {!submitted ? (
            <form onSubmit={handleSubmit} className="border-t-2 border-black pt-lg">
              <div className="mb-md">
                <div className="font-mono font-bold text-sm uppercase tracking-wider text-primary mb-xs">
                  Why did you remove the extension?
                </div>
                <div className="text-xs text-secondary font-sans mb-sm">
                  Select all that apply (quick 1-click):
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                  {FEEDBACK_OPTIONS.map((option) => {
                    const isSelected = selectedReasons.includes(option.id)
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleReason(option.id)}
                        className={`flex items-center justify-between px-md py-sm border text-left transition-all font-mono text-xs ${
                          isSelected
                            ? 'border-2 border-[#10b981] bg-[#10b981]/10 text-black font-bold shadow-[3px_3px_0px_0px_#10b981]'
                            : 'border-black bg-[#F4F4F0] text-primary hover:bg-neutral-200'
                        }`}
                      >
                        <span>{option.label}</span>
                        {isSelected ? (
                          <span className="material-symbols-outlined text-[#10b981] text-base">check</span>
                        ) : (
                          <span className="material-symbols-outlined text-neutral-400 text-base">add</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Optional Comments */}
              <div className="mb-lg">
                <label
                  htmlFor="feedback-comments"
                  className="block font-mono font-bold text-xs uppercase tracking-wider text-primary mb-xs"
                >
                  ADDITIONAL COMMENTS OR MISSING FEATURES (OPTIONAL)
                </label>
                <textarea
                  id="feedback-comments"
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Tell us what you were trying to do or what would bring you back..."
                  className="w-full border-2 border-black bg-[#F4F4F0] p-sm font-sans text-sm text-primary placeholder-neutral-500 focus:outline-none focus:border-[#10b981] focus:bg-white"
                />
              </div>

              {/* Submit Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-md">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-xs font-mono font-bold uppercase tracking-wider text-xs px-6 py-3 bg-black text-white border-2 border-black hover:bg-[#10b981] hover:text-black hover:border-black transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                >
                  <span>SUBMIT FEEDBACK</span>
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
                <span className="text-xs font-mono text-secondary">
                  No sign-in required • 100% anonymous
                </span>
              </div>
            </form>
          ) : (
            <div className="border-t-2 border-black pt-lg">
              <div className="p-md bg-[#10b981]/10 border-2 border-[#10b981] mb-lg">
                <div className="font-mono font-bold text-sm uppercase text-black mb-xs flex items-center gap-xs">
                  <span className="material-symbols-outlined text-[#10b981]">task_alt</span>
                  THANK YOU FOR HELPING US IMPROVE
                </div>
                <p className="text-xs text-secondary font-sans leading-relaxed">
                  Your feedback has been logged. We review every response to improve the desktop app, web converter,
                  and browser extension.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md mb-xl">
          <Link
            to="/"
            className="group block border-2 border-black bg-white p-md shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:border-[#10b981] hover:shadow-[4px_4px_0px_0px_#10b981] transition-all"
          >
            <div className="flex items-center justify-between mb-xs">
              <span className="font-mono font-bold text-xs uppercase tracking-wider text-primary group-hover:text-[#10b981] transition-colors">
                OPEN MARKITDOWN WEB CONVERTER
              </span>
              <span className="material-symbols-outlined text-primary group-hover:translate-x-1 group-hover:text-[#10b981] transition-all">
                arrow_forward
              </span>
            </div>
            <p className="text-xs text-secondary">
              Convert PDFs, Word docs, Excel sheets, and slides directly in your browser without any extension installed.
            </p>
          </Link>

          <Link
            to="/download/windows"
            className="group block border-2 border-black bg-white p-md shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:border-[#10b981] hover:shadow-[4px_4px_0px_0px_#10b981] transition-all"
          >
            <div className="flex items-center justify-between mb-xs">
              <span className="font-mono font-bold text-xs uppercase tracking-wider text-primary group-hover:text-[#10b981] transition-colors">
                RE-INSTALL EXTENSION
              </span>
              <span className="material-symbols-outlined text-primary group-hover:translate-x-1 group-hover:text-[#10b981] transition-all">
                download
              </span>
            </div>
            <p className="text-xs text-secondary">
              Change your mind? Re-download MarkItDown Companion or get the native offline desktop application.
            </p>
          </Link>
        </div>

        {/* Creator Attribution */}
        <div className="text-center border-t border-black/20 pt-lg">
          <p className="font-mono text-xs text-secondary tracking-wider uppercase">
            Created by{' '}
            <a
              href="https://neosparkx.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary hover:underline hover:text-[#10b981] transition-colors"
            >
              Abrar Nabil
            </a>{' '}
            •{' '}
            <a
              href="https://neosparkx.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary hover:underline hover:text-[#10b981] transition-colors"
            >
              NeoSparkX
            </a>
          </p>
        </div>
      </div>
    </main>
  )
}

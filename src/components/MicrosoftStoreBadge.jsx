import { trackSeoFunnelEvent } from '../lib/api'

export default function MicrosoftStoreBadge({ className = '' }) {
  return (
    <div
      onClick={() =>
        trackSeoFunnelEvent(
          'windows_cta_click',
          typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
        )
      }
      className={`inline-flex items-center min-h-[52px] ${className}`.trim()}
    >
      <ms-store-badge
        productid="9MZ9NJWT1H7F"
        productname="Markitdown desktop"
        window-mode="full"
        theme="auto"
        size="large"
        language="en-us"
        animation="on"
      />
    </div>
  )
}

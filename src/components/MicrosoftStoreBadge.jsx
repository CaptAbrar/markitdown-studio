export default function MicrosoftStoreBadge({ className = '' }) {
  return (
    <div className={`inline-flex items-center min-h-[52px] ${className}`.trim()}>
      <ms-store-badge
        productid="9MZ9NJWT1H7F"
        productname="Markitdown desktop"
        window-mode="direct"
        theme="auto"
        size="large"
        language="en-us"
        animation="on"
      />
    </div>
  )
}

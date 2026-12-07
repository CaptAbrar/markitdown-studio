import { formatFileSize } from '../lib/utils'

export default function FileMetaCard({ result }) {
  const meta = [
    { label: 'FILE', value: result.fileName?.toUpperCase() || 'N/A' },
    { label: 'SIZE', value: formatFileSize(result.fileSize || 0) },
    { label: 'PAGES', value: result.pageCount ?? '-' },
    { label: 'TIME', value: result.processingTimeMs ? `${(result.processingTimeMs / 1000).toFixed(1)}s` : '-' },
    {
      label: 'STATUS',
      value: (
        <span className="flex items-center gap-xs">
          <span className="material-symbols-outlined text-[16px]">check</span>
          SUCCESS
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-md">
      <h2 className="text-label-caps text-primary uppercase border-b border-primary pb-sm mb-sm">
        Source Meta
      </h2>
      <ul className="flex flex-col border-b border-primary divide-y divide-primary">
        {meta.map((item) => (
          <li key={item.label} className="py-sm flex justify-between items-start gap-sm">
            <span className="text-body-md text-secondary shrink-0 pt-[2px]">{item.label}</span>
            <span className="text-label-caps text-primary font-bold text-right break-all">
              {item.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

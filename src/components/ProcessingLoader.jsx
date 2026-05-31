export default function ProcessingLoader({ status }) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-xxl">
      {/* Geometric Loader */}
      <div className="relative w-32 h-32 flex items-center justify-center mb-xl">
        {/* Rotating Square */}
        <div className="w-16 h-16 border-2 border-primary anim-spin-slow" />
        {/* Inner Static Square */}
        <div className="absolute w-8 h-8 bg-primary" />
      </div>

      {/* Status Text */}
      <div className="text-center space-y-md">
        <h1 className="text-headline-lg text-primary uppercase tracking-tight">
          Processing Document
        </h1>
        <p className="text-body-md text-secondary max-w-md mx-auto">
          Analyzing structure and extracting contents. This usually takes a few seconds depending on the file complexity.
        </p>
        <div className="text-label-caps text-primary animate-pulse mt-lg">
          {status || 'EXTRACTING METADATA...'}
        </div>
      </div>

      {/* Indeterminate Progress Bar */}
      <div className="w-full max-w-sm border border-primary h-8 relative overflow-hidden mt-xl">
        <div className="absolute top-0 left-0 h-full bg-primary w-1/3 anim-slide" />
      </div>
    </div>
  )
}

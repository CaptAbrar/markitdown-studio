import { useEffect } from 'react';

export function useTitle(title) {
  useEffect(() => {
    document.title = title 
      ? `${title} | MarkItDown` 
      : 'MarkItDown | Document to Markdown Converter — PDF, DOCX, PPTX & More';
  }, [title]);
}

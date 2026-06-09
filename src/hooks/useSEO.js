import { useEffect } from 'react';

export function useSEO({ title, description, keywords, canonical } = {}) {
  useEffect(() => {
    // 1. Update title
    document.title = title
      ? `${title} | MarkItDown`
      : 'MarkItDown | Document to Markdown Converter — PDF, DOCX, PPTX & More';

    // Helper to set or create meta tag
    const setMetaTag = (name, content) => {
      if (content === undefined) return;
      let element = document.querySelector(`meta[name="${name}"]`) || document.querySelector(`meta[property="${name}"]`);
      if (element) {
        element.setAttribute('content', content);
      } else {
        element = document.createElement('meta');
        if (name.startsWith('og:')) {
          element.setAttribute('property', name);
        } else {
          element.setAttribute('name', name);
        }
        element.setAttribute('content', content);
        document.head.appendChild(element);
      }
    };

    // Helper to set or create link tag
    const setLinkTag = (rel, href) => {
      if (href === undefined) return;
      let element = document.querySelector(`link[rel="${rel}"]`);
      if (element) {
        element.setAttribute('href', href);
      } else {
        element = document.createElement('link');
        element.setAttribute('rel', rel);
        element.setAttribute('href', href);
        document.head.appendChild(element);
      }
    };

    // 2. Update description
    const descContent = description || "MarkItDown converts PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files to clean, structured Markdown instantly — 100% in your browser. No uploads, no servers, maximum privacy.";
    setMetaTag('description', descContent);
    setMetaTag('og:description', descContent);
    setMetaTag('twitter:description', descContent);

    // 3. Update keywords
    const keywordsContent = keywords || "markdown converter, PDF to markdown, DOCX to markdown, document converter, PPTX to markdown, LLM markdown, AI markdown, browser converter, MarkItDown";
    setMetaTag('keywords', keywordsContent);

    // 4. Update canonical
    const canonicalUrl = canonical || `https://markitdown.neosparkx.com${window.location.pathname}`;
    setLinkTag('canonical', canonicalUrl);
    setMetaTag('og:url', canonicalUrl);

    // 5. Update OG / Twitter titles
    const titleContent = title ? `${title} | MarkItDown` : 'MarkItDown | Document to Markdown Converter';
    setMetaTag('og:title', titleContent);
    setMetaTag('twitter:title', titleContent);

  }, [title, description, keywords, canonical]);
}

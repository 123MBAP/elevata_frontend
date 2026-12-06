import { useEffect } from 'react';

export const SITE_URL = 'https://elevata.voltaleltd.com';
export const SITE_NAME = 'Elevata';

interface PageMeta {
  /** Page title, without the brand (it is added). */
  title: string;
  description?: string;
  /** Path for the canonical URL, e.g. "/register". */
  path?: string;
  /** Keep the page out of search results (sign-in helpers, private screens). */
  noindex?: boolean;
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Keep a signed-in screen out of search results (the server also sends X-Robots-Tag). */
export function useNoIndex() {
  useEffect(() => {
    setMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
  }, []);
}

/**
 * Per-page <title>, description, canonical and robots for search engines and link previews.
 * Google renders the app, so these are what it indexes for each public page.
 */
export function usePageMeta({ title, description, path, noindex = false }: PageMeta) {
  useEffect(() => {
    const fullTitle = `${title} | ${SITE_NAME}`;
    document.title = fullTitle;
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    if (description) {
      setMeta('meta[name="description"]', 'name', 'description', description);
      setMeta('meta[property="og:description"]', 'property', 'og:description', description);
      setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    }
    setMeta('meta[name="robots"]', 'name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    if (path) {
      const url = `${SITE_URL}${path}`;
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = url;
      setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    }
  }, [title, description, path, noindex]);
}

import { useEffect } from 'react';
import { useSite } from '../context/SiteContext.jsx';
function upsertMeta(selector, attrs, content) {
    let el = document.head.querySelector(selector);
    if (!el) {
        el = document.createElement('meta');
        for (const [k, v] of Object.entries(attrs)) {
            el.setAttribute(k, v);
        }
        document.head.appendChild(el);
    }
    el.setAttribute('content', content);
}
export function SeoHead({ title, description, canonicalPath, ogImage, jsonLd, }) {
    const { settings } = useSite();
    useEffect(() => {
        const brand = settings?.businessName || 'Northfield Studio';
        const fullTitle = title.includes(brand) ? title : `${title} — ${brand}`;
        const desc = description ||
            settings?.seo.defaultMetaDescription ||
            'Web design and development agency building fast, modern websites and web applications.';
        const image = ogImage || settings?.seo.ogImageUrl || '';
        document.title = fullTitle;
        upsertMeta('meta[name="description"]', { name: 'description' }, desc);
        upsertMeta('meta[property="og:title"]', { property: 'og:title' }, fullTitle);
        upsertMeta('meta[property="og:description"]', { property: 'og:description' }, desc);
        upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, fullTitle);
        upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, desc);
        if (image) {
            upsertMeta('meta[property="og:image"]', { property: 'og:image' }, image);
        }
        const baseUrl = (settings?.seo.canonicalBaseUrl || window.location.origin).replace(/\/$/, '');
        const canonicalUrl = `${baseUrl}${canonicalPath || window.location.pathname}`;
        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = canonicalUrl;
        upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
        const scriptId = 'page-json-ld';
        let scriptEl = document.getElementById(scriptId);
        if (jsonLd) {
            if (!scriptEl) {
                scriptEl = document.createElement('script');
                scriptEl.id = scriptId;
                scriptEl.type = 'application/ld+json';
                document.head.appendChild(scriptEl);
            }
            scriptEl.textContent = JSON.stringify(jsonLd);
        }
        else if (scriptEl) {
            scriptEl.remove();
        }
    }, [title, description, canonicalPath, ogImage, jsonLd, settings]);
    return null;
}

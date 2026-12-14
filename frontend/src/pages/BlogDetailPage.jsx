import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { SeoHead } from '../components/SeoHead.jsx';
import { SafeImage } from '../components/SafeImage.jsx';
import { Button } from '../components/ui/primitives.jsx';
import { formatDate } from '../utils/validation.js';
export function BlogDetailPage() {
    const { slug } = useParams();
    const [post, setPost] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (!slug)
            return;
        setLoading(true);
        apiRequest(`/api/public/blog/${slug}`)
            .then((res) => {
            setPost(res.post);
            setRelated(res.related);
        })
            .catch(() => setPost(null))
            .finally(() => setLoading(false));
    }, [slug]);
    if (loading) {
        return (_jsxs("div", { className: "max-w-[820px] mx-auto px-5 md:px-8 py-20", children: [_jsx("div", { className: "h-8 w-3/4 bg-slate-200 rounded animate-pulse mb-4" }), _jsx("div", { className: "h-64 bg-slate-100 rounded-xl animate-pulse" })] }));
    }
    if (!post) {
        return (_jsxs("div", { className: "max-w-[820px] mx-auto px-5 md:px-8 py-24 text-center", children: [_jsx("h1", { className: "text-3xl font-bold text-slate-900", children: "Article not found" }), _jsx("div", { className: "mt-6", children: _jsx(Link, { to: "/blog", children: _jsx(Button, { variant: "outline", children: "Back to Blog" }) }) })] }));
    }
    return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: post.metaTitle || post.title, description: post.metaDescription || post.excerpt, canonicalPath: `/blog/${post.slug}`, ogImage: post.imageUrl, jsonLd: {
                    '@context': 'https://schema.org',
                    '@type': 'Article',
                    headline: post.title,
                    description: post.excerpt,
                    datePublished: post.createdAt,
                    dateModified: post.updatedAt,
                    author: { '@type': 'Organization', name: post.authorName },
                } }), _jsxs("article", { className: "max-w-[820px] mx-auto px-5 md:px-8 py-14 md:py-20", children: [_jsxs(Link, { to: "/blog", className: "inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-8", children: [_jsx(ArrowLeft, { className: "w-4 h-4" }), "Back to Blog"] }), _jsxs("div", { className: "flex items-center gap-2 text-xs text-slate-500 mb-3", children: [_jsx("span", { children: post.category }), _jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsxs("span", { children: [post.readTimeMinutes, " min read"] }), _jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsx("span", { className: "font-mono tabular-nums", children: formatDate(post.createdAt) })] }), _jsx("h1", { className: "text-3xl md:text-[2.75rem] font-bold tracking-tight text-slate-900 leading-[1.12]", children: post.title }), _jsx("p", { className: "mt-4 text-[18px] text-slate-600 leading-relaxed", children: post.excerpt }), _jsxs("p", { className: "mt-3 text-sm text-slate-500", children: ["By ", post.authorName] }), post.imageUrl && (_jsx("div", { className: "mt-8 aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-slate-50", children: _jsx(SafeImage, { src: post.imageUrl, alt: post.title, className: "w-full h-full object-cover", loading: "eager" }) })), _jsx("div", { className: "mt-10 space-y-6 text-[16px] text-slate-700 leading-[1.75]", children: post.content.map((block, i) => {
                            if (block.type === 'heading') {
                                return (_jsx("h2", { className: "text-2xl font-bold text-slate-900 pt-4", children: block.text }, i));
                            }
                            if (block.type === 'list') {
                                return (_jsx("ul", { className: "list-disc pl-6 space-y-2", children: (block.items || []).map((item, j) => (_jsx("li", { children: item }, j))) }, i));
                            }
                            if (block.type === 'quote') {
                                return (_jsxs("blockquote", { className: "bg-blue-50/70 border border-blue-200/70 rounded-xl p-6 text-slate-800 font-medium leading-relaxed", children: ["\u201C", block.text, "\u201D"] }, i));
                            }
                            return _jsx("p", { children: block.text }, i);
                        }) }), post.tags.length > 0 && (_jsxs("div", { className: "mt-10 pt-6 border-t border-slate-200 text-xs text-slate-500", children: ["Topics: ", post.tags.join(' · ')] })), related.length > 0 && (_jsxs("div", { className: "mt-14 pt-10 border-t border-slate-200", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900 mb-5", children: "Continue reading" }), _jsx("div", { className: "grid sm:grid-cols-2 gap-6", children: related.map((r) => (_jsxs(Link, { to: `/blog/${r.slug}`, className: "bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors", children: [_jsxs("p", { className: "text-xs text-slate-500", children: [r.category, " \u00B7 ", r.readTimeMinutes, " min read"] }), _jsx("h3", { className: "mt-1.5 font-semibold text-slate-900", children: r.title })] }, r.id))) })] }))] })] }));
}

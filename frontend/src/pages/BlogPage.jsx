import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';
import { SeoHead } from '../components/SeoHead.jsx';
import { SafeImage } from '../components/SafeImage.jsx';
import { EmptyState, Input } from '../components/ui/primitives.jsx';
import { formatDate } from '../utils/validation.js';
export function BlogPage() {
    const { blogPosts, loading } = useSite();
    const [category, setCategory] = useState('All');
    const [query, setQuery] = useState('');
    const categories = useMemo(() => ['All', ...Array.from(new Set(blogPosts.map((p) => p.category)))], [blogPosts]);
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return blogPosts.filter((p) => {
            const catOk = category === 'All' || p.category === category;
            const qOk = !q ||
                p.title.toLowerCase().includes(q) ||
                p.excerpt.toLowerCase().includes(q) ||
                p.tags.some((t) => t.toLowerCase().includes(q));
            return catOk && qOk;
        });
    }, [blogPosts, category, query]);
    return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: "Blog", description: "Practical guides on website performance, redesign checklists, technical SEO, and secure web application development.", canonicalPath: "/blog" }), _jsx("section", { className: "bg-white border-b border-slate-200/80 py-16", children: _jsxs("div", { className: "max-w-[1200px] mx-auto px-5 md:px-8", children: [_jsx("p", { className: "text-sm font-medium text-[#1D4ED8] mb-2", children: "Blog & Guides" }), _jsx("h1", { className: "text-4xl md:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]", children: "Notes on design, engineering, and web growth" }), _jsxs("div", { className: "mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4", children: [_jsx("div", { className: "flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit", children: categories.map((cat) => (_jsx("button", { type: "button", onClick: () => setCategory(cat), className: `px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${category === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`, children: cat }, cat))) }), _jsxs("div", { className: "relative w-full md:w-72", children: [_jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }), _jsx(Input, { type: "search", "aria-label": "Search blog articles", placeholder: "Search articles...", value: query, onChange: (e) => setQuery(e.target.value), className: "pl-10 h-10" })] })] })] }) }), _jsx("section", { className: "max-w-[1200px] mx-auto px-5 md:px-8 py-16", children: loading ? (_jsx("div", { className: "grid md:grid-cols-2 lg:grid-cols-3 gap-8", children: [0, 1, 2].map((i) => (_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: [_jsx("div", { className: "aspect-[4/3] bg-slate-200/70 animate-pulse" }), _jsxs("div", { className: "p-6 space-y-2.5", children: [_jsx("div", { className: "h-3 w-28 bg-slate-200/70 rounded animate-pulse" }), _jsx("div", { className: "h-5 w-full bg-slate-200/70 rounded animate-pulse" })] })] }, i))) })) : filtered.length === 0 ? (_jsx(EmptyState, { title: "No articles found", description: "Try a different search query or browse all categories." })) : (_jsx("div", { className: "grid md:grid-cols-2 lg:grid-cols-3 gap-8", children: filtered.map((post) => (_jsxs("article", { className: "group flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden", children: [_jsx(Link, { to: `/blog/${post.slug}`, className: "block aspect-[4/3] bg-slate-50 overflow-hidden", children: _jsx(SafeImage, { src: post.imageUrl, alt: post.title, fallbackTitle: post.title, className: "w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" }) }), _jsxs("div", { className: "p-6 flex flex-col flex-1", children: [_jsxs("div", { className: "flex items-center gap-2 text-xs text-slate-500", children: [_jsx("span", { children: post.category }), _jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsxs("span", { children: [post.readTimeMinutes, " min read"] }), _jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsx("span", { className: "font-mono tabular-nums", children: formatDate(post.createdAt) })] }), _jsx("h2", { className: "mt-2 text-lg font-semibold text-slate-900 leading-snug", children: _jsx(Link, { to: `/blog/${post.slug}`, className: "hover:text-[#1D4ED8] transition-colors", children: post.title }) }), _jsx("p", { className: "mt-2 text-sm text-slate-600 leading-relaxed flex-1", children: post.excerpt }), _jsx("p", { className: "mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500", children: post.authorName })] })] }, post.id))) })) })] }));
}

import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';
import { SeoHead } from '../components/SeoHead.jsx';
import { SafeImage } from '../components/SafeImage.jsx';
import { EditorialMockup } from '../components/EditorialMockup.jsx';
import { EmptyState, Input } from '../components/ui/primitives.jsx';
import { sanitizeUrl } from '../utils/validation.js';
export function PortfolioPage() {
    const { projects, loading } = useSite();
    const [category, setCategory] = useState('All');
    const [query, setQuery] = useState('');
    const categories = useMemo(() => ['All', ...Array.from(new Set(projects.map((p) => p.category)))], [projects]);
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return projects.filter((p) => {
            const catOk = category === 'All' || p.category === category;
            const qOk = !q ||
                p.title.toLowerCase().includes(q) ||
                p.summary.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q) ||
                p.technologies.some((t) => t.toLowerCase().includes(q));
            return catOk && qOk;
        });
    }, [projects, category, query]);
    return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: "Portfolio", description: "Browse completed and concept web design, e-commerce, corporate website, and custom web application projects.", canonicalPath: "/portfolio" }), _jsx("section", { className: "bg-white border-b border-slate-200/80 py-16", children: _jsxs("div", { className: "max-w-[1200px] mx-auto px-5 md:px-8", children: [_jsx("p", { className: "text-sm font-medium text-[#1D4ED8] mb-2", children: "Portfolio" }), _jsx("h1", { className: "text-4xl md:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]", children: "Selected work & showcases" }), _jsx("p", { className: "mt-4 text-[17px] text-slate-600 max-w-2xl leading-relaxed", children: "Filter by category or search by technology to explore responsive websites and custom web applications managed via our Admin Dashboard." }), _jsxs("div", { className: "mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4", children: [_jsx("div", { className: "flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit", role: "group", "aria-label": "Filter projects by category", children: categories.map((cat) => (_jsx("button", { type: "button", onClick: () => setCategory(cat), className: `px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${category === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`, children: cat }, cat))) }), _jsxs("div", { className: "relative w-full md:w-72", children: [_jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }), _jsx(Input, { type: "search", "aria-label": "Search projects", placeholder: "Search title or tech...", value: query, onChange: (e) => setQuery(e.target.value), className: "pl-10 h-10" })] })] })] }) }), _jsx("section", { className: "max-w-[1200px] mx-auto px-5 md:px-8 py-16", children: loading ? (_jsx("div", { className: "grid md:grid-cols-2 lg:grid-cols-3 gap-8", children: [0, 1, 2].map((i) => (_jsxs("div", { className: "space-y-3", children: [_jsx("div", { className: "aspect-[4/3] rounded-xl bg-slate-200/70 animate-pulse" }), _jsx("div", { className: "h-3 w-24 bg-slate-200/70 rounded animate-pulse" }), _jsx("div", { className: "h-5 w-48 bg-slate-200/70 rounded animate-pulse" })] }, i))) })) : filtered.length === 0 ? (_jsx(EmptyState, { title: "No matching projects", description: "Try clearing your search term or selecting a different project category.", action: _jsx("button", { type: "button", onClick: () => {
                            setCategory('All');
                            setQuery('');
                        }, className: "px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 cursor-pointer", children: "Reset filters" }) })) : (_jsx("div", { className: "grid md:grid-cols-2 lg:grid-cols-3 gap-8", children: filtered.map((project) => (_jsxs("article", { className: "group flex flex-col", children: [_jsx(Link, { to: `/portfolio/${project.slug}`, className: "block aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-50", children: project.imageUrl ? (_jsx(SafeImage, { src: project.imageUrl, alt: project.title, fallbackTitle: project.title, className: "w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" })) : (_jsx(EditorialMockup, { variant: project.mockupVariant, title: project.title })) }), _jsxs("div", { className: "pt-4 flex flex-col flex-1", children: [_jsxs("div", { className: "flex items-center gap-2 text-xs text-slate-500", children: [_jsx("span", { children: project.category }), _jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsx("span", { className: "font-mono tabular-nums", children: project.year })] }), _jsx("h2", { className: "mt-1 text-lg font-semibold text-slate-900", children: _jsx(Link, { to: `/portfolio/${project.slug}`, className: "hover:text-[#1D4ED8] transition-colors", children: project.title }) }), _jsx("p", { className: "mt-1.5 text-sm text-slate-600 leading-relaxed flex-1", children: project.summary }), _jsxs("div", { className: "mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between gap-3 text-xs text-slate-500", children: [_jsx("span", { className: "truncate", children: project.technologies.join(' · ') }), project.liveUrl && sanitizeUrl(project.liveUrl) && (_jsxs("a", { href: sanitizeUrl(project.liveUrl), target: "_blank", rel: "noopener noreferrer", className: "inline-flex items-center gap-0.5 font-medium text-slate-700 hover:text-[#1D4ED8] whitespace-nowrap shrink-0", children: ["Live", _jsx(ArrowUpRight, { className: "w-3.5 h-3.5" })] }))] })] })] }, project.id))) })) })] }));
}

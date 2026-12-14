import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { SeoHead } from '../components/SeoHead.jsx';
import { SafeImage } from '../components/SafeImage.jsx';
import { EditorialMockup } from '../components/EditorialMockup.jsx';
import { Button } from '../components/ui/primitives.jsx';
import { sanitizeUrl } from '../utils/validation.js';
export function ProjectDetailPage() {
    const { slug } = useParams();
    const [project, setProject] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (!slug)
            return;
        setLoading(true);
        apiRequest(`/api/public/projects/${slug}`)
            .then((res) => {
            setProject(res.project);
            setRelated(res.related);
        })
            .catch(() => setProject(null))
            .finally(() => setLoading(false));
    }, [slug]);
    if (loading) {
        return (_jsxs("div", { className: "max-w-[1200px] mx-auto px-5 md:px-8 py-20", children: [_jsx("div", { className: "h-8 w-72 bg-slate-200 rounded animate-pulse mb-4" }), _jsx("div", { className: "aspect-[16/9] max-h-[420px] bg-slate-100 rounded-xl animate-pulse" })] }));
    }
    if (!project) {
        return (_jsxs("div", { className: "max-w-[1200px] mx-auto px-5 md:px-8 py-24 text-center", children: [_jsx("h1", { className: "text-3xl font-bold text-slate-900", children: "Project not found" }), _jsx("div", { className: "mt-6", children: _jsx(Link, { to: "/portfolio", children: _jsx(Button, { variant: "outline", children: "Back to Portfolio" }) }) })] }));
    }
    const safeLiveUrl = sanitizeUrl(project.liveUrl);
    return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: project.title, description: project.summary, canonicalPath: `/portfolio/${project.slug}`, ogImage: project.imageUrl }), _jsx("section", { className: "bg-white border-b border-slate-200/80 py-14 md:py-20", children: _jsxs("div", { className: "max-w-[1200px] mx-auto px-5 md:px-8", children: [_jsxs(Link, { to: "/portfolio", className: "inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-8", children: [_jsx(ArrowLeft, { className: "w-4 h-4" }), "All Projects"] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2 text-sm text-slate-500 mb-3", children: [_jsx("span", { children: project.category }), _jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsx("span", { className: "font-mono tabular-nums", children: project.year }), project.clientName && (_jsxs(_Fragment, { children: [_jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsx("span", { children: project.clientName })] }))] }), _jsx("h1", { className: "text-4xl md:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl leading-[1.1]", children: project.title }), _jsx("p", { className: "mt-4 text-[17px] text-slate-600 max-w-2xl leading-relaxed", children: project.summary }), _jsxs("div", { className: "mt-7 flex flex-wrap gap-3", children: [_jsx(Link, { to: "/contact", children: _jsxs(Button, { children: ["Build something similar", _jsx(ArrowRight, { className: "w-4 h-4" })] }) }), safeLiveUrl && (_jsx("a", { href: safeLiveUrl, target: "_blank", rel: "noopener noreferrer", children: _jsxs(Button, { variant: "outline", children: ["Visit Live Website", _jsx(ArrowUpRight, { className: "w-4 h-4" })] }) }))] }), _jsx("div", { className: "mt-10 aspect-[16/10] max-h-[560px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50", children: project.imageUrl ? (_jsx(SafeImage, { src: project.imageUrl, alt: project.title, className: "w-full h-full object-cover", loading: "eager" })) : (_jsx(EditorialMockup, { variant: project.mockupVariant, title: project.title })) })] }) }), _jsxs("section", { className: "max-w-[1200px] mx-auto px-5 md:px-8 py-16 space-y-14", children: [_jsxs("div", { className: "grid lg:grid-cols-12 gap-10", children: [_jsxs("div", { className: "lg:col-span-8 space-y-8", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-2xl font-bold text-slate-900", children: "Project Overview" }), _jsx("p", { className: "mt-3 text-[16px] text-slate-600 leading-relaxed", children: project.description })] }), project.challenge && (_jsxs("div", { children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "The Challenge" }), _jsx("p", { className: "mt-2 text-slate-600 leading-relaxed", children: project.challenge })] })), project.solution && (_jsxs("div", { children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Our Solution" }), _jsx("p", { className: "mt-2 text-slate-600 leading-relaxed", children: project.solution })] }))] }), _jsxs("aside", { className: "lg:col-span-4 space-y-6 bg-white border border-slate-200 rounded-xl p-6 h-fit", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Category" }), _jsx("p", { className: "mt-1 text-sm font-semibold text-slate-900", children: project.category })] }), _jsxs("div", { className: "pt-4 border-t border-slate-100", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Year" }), _jsx("p", { className: "mt-1 text-sm font-mono text-slate-900 tabular-nums", children: project.year })] }), _jsxs("div", { className: "pt-4 border-t border-slate-100", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Technologies" }), _jsx("p", { className: "mt-1 text-sm text-slate-800", children: project.technologies.join(', ') })] })] })] }), related.length > 0 && (_jsxs("div", { className: "pt-12 border-t border-slate-200", children: [_jsx("h2", { className: "text-2xl font-bold text-slate-900 mb-6", children: "More Work" }), _jsx("div", { className: "grid sm:grid-cols-2 lg:grid-cols-3 gap-6", children: related.map((item) => (_jsxs(Link, { to: `/portfolio/${item.slug}`, className: "group block", children: [_jsx("div", { className: "aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-50", children: item.imageUrl ? (_jsx(SafeImage, { src: item.imageUrl, alt: item.title, className: "w-full h-full object-cover" })) : (_jsx(EditorialMockup, { variant: item.mockupVariant, title: item.title })) }), _jsxs("p", { className: "mt-3 text-xs text-slate-500", children: [item.category, " \u00B7 ", item.year] }), _jsx("h3", { className: "mt-1 font-semibold text-slate-900 group-hover:text-[#1D4ED8]", children: item.title })] }, item.id))) })] }))] })] }));
}

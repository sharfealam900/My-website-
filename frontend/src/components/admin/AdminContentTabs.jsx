import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { Button, Input, Label, Modal, Select, StatusText, Textarea } from '../ui/primitives.jsx';
async function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
    });
}
function ImageUploadButton({ onUploaded }) {
    const [uploading, setUploading] = useState(false);
    const [err, setErr] = useState(null);
    const handleChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setErr(null);
        setUploading(true);
        try {
            const dataUrl = await fileToDataUrl(file);
            const res = await apiRequest('/api/admin/upload', {
                method: 'POST',
                body: JSON.stringify({ filename: file.name, dataUrl }),
            });
            onUploaded(res.url);
        }
        catch (error) {
            setErr(error instanceof Error ? error.message : 'Upload failed.');
        }
        finally {
            setUploading(false);
        }
    };
    return (_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("label", { className: "inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer", children: [_jsx(Upload, { className: "w-3.5 h-3.5" }), uploading ? 'Uploading...' : 'Upload Image', _jsx("input", { type: "file", accept: "image/png,image/jpeg,image/webp", className: "hidden", onChange: handleChange })] }), err && _jsx("span", { className: "text-xs text-red-600", children: err })] }));
}
export function PortfolioManager({ projects, onRefresh, }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({
        title: '',
        category: 'Business Website',
        summary: '',
        description: '',
        technologies: 'React, TypeScript, Tailwind CSS',
        year: String(new Date().getFullYear()),
        liveUrl: '',
        imageUrl: '',
        featured: false,
        published: true,
    });
    const openNew = () => {
        setEditing(null);
        setForm({
            title: '',
            category: 'Business Website',
            summary: '',
            description: '',
            technologies: 'React, TypeScript, Tailwind CSS',
            year: String(new Date().getFullYear()),
            liveUrl: '',
            imageUrl: '',
            featured: false,
            published: true,
        });
        setModalOpen(true);
    };
    const openEdit = (p) => {
        setEditing(p);
        setForm({
            title: p.title,
            category: p.category,
            summary: p.summary,
            description: p.description,
            technologies: p.technologies.join(', '),
            year: String(p.year),
            liveUrl: p.liveUrl || '',
            imageUrl: p.imageUrl || '',
            featured: p.featured,
            published: p.published,
        });
        setModalOpen(true);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        const payload = {
            title: form.title,
            category: form.category,
            summary: form.summary,
            description: form.description || form.summary,
            technologies: form.technologies.split(',').map((s) => s.trim()).filter(Boolean),
            year: Number(form.year) || new Date().getFullYear(),
            liveUrl: form.liveUrl,
            imageUrl: form.imageUrl,
            featured: form.featured,
            published: form.published,
        };
        if (editing) {
            await apiRequest(`/api/admin/projects/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        }
        else {
            await apiRequest('/api/admin/projects', { method: 'POST', body: JSON.stringify(payload) });
        }
        setModalOpen(false);
        await onRefresh();
    };
    const togglePublish = async (p) => {
        await apiRequest(`/api/admin/projects/${p.id}`, {
            method: 'PUT',
            body: JSON.stringify({ published: !p.published }),
        });
        await onRefresh();
    };
    const remove = async (id) => {
        await apiRequest(`/api/admin/projects/${id}`, { method: 'DELETE' });
        await onRefresh();
    };
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Portfolio Projects" }), _jsxs(Button, { size: "sm", onClick: openNew, children: [_jsx(Plus, { className: "w-4 h-4" }), "Add Project"] })] }), _jsx("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50/70", children: [_jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Project" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Category" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Year" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Status" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700 text-right", children: "Actions" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: projects.map((p) => (_jsxs("tr", { className: "hover:bg-slate-50/50", children: [_jsx("td", { className: "py-3.5 px-5 font-medium text-slate-900", children: p.title }), _jsx("td", { className: "py-3.5 px-5 text-slate-600", children: p.category }), _jsx("td", { className: "py-3.5 px-5 font-mono text-xs text-slate-600 tabular-nums", children: p.year }), _jsx("td", { className: "py-3.5 px-5", children: _jsx(StatusText, { status: p.published ? 'Published' : 'Draft' }) }), _jsxs("td", { className: "py-3.5 px-5 text-right whitespace-nowrap space-x-2", children: [_jsx("button", { type: "button", onClick: () => togglePublish(p), className: "text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer", children: p.published ? 'Unpublish' : 'Publish' }), _jsx("button", { type: "button", onClick: () => openEdit(p), "aria-label": `Edit ${p.title}`, className: "p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer", children: _jsx(Pencil, { className: "w-4 h-4 inline" }) }), _jsx("button", { type: "button", onClick: () => remove(p.id), "aria-label": `Delete ${p.title}`, className: "p-1.5 text-red-600 hover:text-red-800 cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4 inline" }) })] })] }, p.id))) })] }) }) }), _jsx(Modal, { open: modalOpen, onClose: () => setModalOpen(false), title: editing ? 'Edit Project' : 'Add Portfolio Project', children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-title", children: "Project title" }), _jsx(Input, { id: "prj-title", required: true, value: form.title, onChange: (e) => setForm({ ...form, title: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-category", children: "Category" }), _jsx(Input, { id: "prj-category", required: true, value: form.category, onChange: (e) => setForm({ ...form, category: e.target.value }) })] })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-summary", children: "Short summary" }), _jsx(Input, { id: "prj-summary", required: true, value: form.summary, onChange: (e) => setForm({ ...form, summary: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-desc", children: "Full description" }), _jsx(Textarea, { id: "prj-desc", value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }) })] }), _jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-tech", children: "Technologies (comma-separated)" }), _jsx(Input, { id: "prj-tech", value: form.technologies, onChange: (e) => setForm({ ...form, technologies: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-year", children: "Year" }), _jsx(Input, { id: "prj-year", type: "number", value: form.year, onChange: (e) => setForm({ ...form, year: e.target.value }) })] })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prj-url", children: "Live website URL" }), _jsx(Input, { id: "prj-url", type: "url", placeholder: "https://", value: form.liveUrl, onChange: (e) => setForm({ ...form, liveUrl: e.target.value }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "prj-img", children: "Screenshot image URL" }), _jsx(Input, { id: "prj-img", value: form.imageUrl, onChange: (e) => setForm({ ...form, imageUrl: e.target.value }) }), _jsx(ImageUploadButton, { onUploaded: (url) => setForm((f) => ({ ...f, imageUrl: url })) })] }), _jsxs("div", { className: "flex items-center gap-6 text-sm", children: [_jsxs("label", { className: "inline-flex items-center gap-2 cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: form.featured, onChange: (e) => setForm({ ...form, featured: e.target.checked }) }), "Featured on homepage"] }), _jsxs("label", { className: "inline-flex items-center gap-2 cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: form.published, onChange: (e) => setForm({ ...form, published: e.target.checked }) }), "Published"] })] }), _jsxs("div", { className: "pt-3 flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setModalOpen(false), children: "Cancel" }), _jsx(Button, { type: "submit", children: "Save Project" })] })] }) })] }));
}
export function ServicesManager({ services, onRefresh, }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({
        title: '',
        shortDescription: '',
        startingPrice: '₹1,500',
        deliveryTime: '3–4 weeks',
        features: '',
        technologies: 'React, TypeScript, Tailwind CSS',
        active: true,
    });
    const openEdit = (s) => {
        setEditing(s);
        setForm({
            title: s.title,
            shortDescription: s.shortDescription,
            startingPrice: s.startingPrice || '',
            deliveryTime: s.deliveryTime || '',
            features: s.features.join('\n'),
            technologies: s.technologies.join(', '),
            active: s.active,
        });
        setModalOpen(true);
    };
    const openNew = () => {
        setEditing(null);
        setForm({
            title: '',
            shortDescription: '',
            startingPrice: '₹1,500',
            deliveryTime: '3–4 weeks',
            features: '',
            technologies: 'React, TypeScript',
            active: true,
        });
        setModalOpen(true);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        const payload = {
            title: form.title,
            shortDescription: form.shortDescription,
            startingPrice: form.startingPrice,
            deliveryTime: form.deliveryTime,
            features: form.features.split('\n').map((s) => s.trim()).filter(Boolean),
            technologies: form.technologies.split(',').map((s) => s.trim()).filter(Boolean),
            active: form.active,
        };
        if (editing) {
            await apiRequest(`/api/admin/services/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        }
        else {
            await apiRequest('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
        }
        setModalOpen(false);
        await onRefresh();
    };
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Services" }), _jsxs(Button, { size: "sm", onClick: openNew, children: [_jsx(Plus, { className: "w-4 h-4" }), "Add Service"] })] }), _jsx("div", { className: "bg-white border border-slate-200 rounded-xl divide-y divide-slate-100", children: services.map((s) => (_jsxs("div", { className: "px-5 py-4 flex items-center justify-between gap-4", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-semibold text-slate-900 truncate", children: s.title }), _jsxs("p", { className: "text-xs text-slate-500 truncate mt-0.5", children: [s.startingPrice, " \u00B7 ", s.deliveryTime, " \u00B7 ", s.active ? 'Active' : 'Inactive'] })] }), _jsx("div", { className: "flex items-center gap-2 shrink-0", children: _jsx(Button, { variant: "outline", size: "sm", onClick: () => openEdit(s), children: "Edit" }) })] }, s.id))) }), _jsx(Modal, { open: modalOpen, onClose: () => setModalOpen(false), title: editing ? 'Edit Service' : 'Add Service', children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Title" }), _jsx(Input, { required: true, value: form.title, onChange: (e) => setForm({ ...form, title: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Short description" }), _jsx(Textarea, { required: true, value: form.shortDescription, onChange: (e) => setForm({ ...form, shortDescription: e.target.value }) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Starting price" }), _jsx(Input, { value: form.startingPrice, onChange: (e) => setForm({ ...form, startingPrice: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Delivery timeline" }), _jsx(Input, { value: form.deliveryTime, onChange: (e) => setForm({ ...form, deliveryTime: e.target.value }) })] })] }), _jsxs("div", { children: [_jsx(Label, { children: "Features (one per line)" }), _jsx(Textarea, { value: form.features, onChange: (e) => setForm({ ...form, features: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Technologies (comma-separated)" }), _jsx(Input, { value: form.technologies, onChange: (e) => setForm({ ...form, technologies: e.target.value }) })] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-sm cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: form.active, onChange: (e) => setForm({ ...form, active: e.target.checked }) }), "Active on website"] }), _jsxs("div", { className: "pt-2 flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setModalOpen(false), children: "Cancel" }), _jsx(Button, { type: "submit", children: "Save Service" })] })] }) })] }));
}
export function PricingManager({ plans, onRefresh, }) {
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({
        name: '',
        priceDisplay: '',
        pagesIncluded: '',
        seoSetup: '',
        supportDuration: '',
        deliveryTimeline: '',
        features: '',
        active: true,
        highlighted: false,
    });
    const openEdit = (p) => {
        setEditing(p);
        setForm({
            name: p.name,
            priceDisplay: p.priceDisplay,
            pagesIncluded: p.pagesIncluded,
            seoSetup: p.seoSetup,
            supportDuration: p.supportDuration,
            deliveryTimeline: p.deliveryTimeline,
            features: p.features.join('\n'),
            active: p.active,
            highlighted: p.highlighted,
        });
    };
    const handleSave = async (e) => {
        e.preventDefault();
        if (!editing)
            return;
        await apiRequest(`/api/admin/pricing/${editing.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                name: form.name,
                priceDisplay: form.priceDisplay,
                pagesIncluded: form.pagesIncluded,
                seoSetup: form.seoSetup,
                supportDuration: form.supportDuration,
                deliveryTimeline: form.deliveryTimeline,
                features: form.features.split('\n').map((s) => s.trim()).filter(Boolean),
                active: form.active,
                highlighted: form.highlighted,
            }),
        });
        setEditing(null);
        await onRefresh();
    };
    return (_jsxs("div", { className: "space-y-5", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Pricing Packages" }), _jsx("div", { className: "grid sm:grid-cols-2 gap-5", children: plans.map((p) => (_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h3", { className: "text-lg font-semibold text-slate-900", children: p.name }), _jsx(StatusText, { status: p.active ? 'Active' : 'Inactive' })] }), _jsx("p", { className: "mt-2 font-mono text-2xl font-medium text-slate-900 tabular-nums", children: p.priceDisplay }), _jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [p.pagesIncluded, " \u00B7 ", p.deliveryTimeline] })] }), _jsx(Button, { variant: "outline", size: "sm", onClick: () => openEdit(p), children: "Edit Package" })] }, p.id))) }), _jsx(Modal, { open: Boolean(editing), onClose: () => setEditing(null), title: `Edit ${editing?.name || ''} Plan`, children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Plan name" }), _jsx(Input, { required: true, value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Display price" }), _jsx(Input, { required: true, value: form.priceDisplay, onChange: (e) => setForm({ ...form, priceDisplay: e.target.value }) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Pages included" }), _jsx(Input, { value: form.pagesIncluded, onChange: (e) => setForm({ ...form, pagesIncluded: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Delivery timeline" }), _jsx(Input, { value: form.deliveryTimeline, onChange: (e) => setForm({ ...form, deliveryTimeline: e.target.value }) })] })] }), _jsxs("div", { children: [_jsx(Label, { children: "Features (one per line)" }), _jsx(Textarea, { value: form.features, onChange: (e) => setForm({ ...form, features: e.target.value }) })] }), _jsxs("div", { className: "flex gap-6 text-sm", children: [_jsxs("label", { className: "inline-flex items-center gap-2 cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: form.active, onChange: (e) => setForm({ ...form, active: e.target.checked }) }), "Active"] }), _jsxs("label", { className: "inline-flex items-center gap-2 cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: form.highlighted, onChange: (e) => setForm({ ...form, highlighted: e.target.checked }) }), "Highlighted"] })] }), _jsxs("div", { className: "pt-2 flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setEditing(null), children: "Cancel" }), _jsx(Button, { type: "submit", children: "Save Plan" })] })] }) })] }));
}
export function BlogManager({ posts, onRefresh, }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({
        title: '',
        excerpt: '',
        category: 'Strategy',
        tags: 'Web Design, SEO',
        imageUrl: '',
        published: true,
        bodyText: '',
    });
    const blocksToText = (blocks) => blocks
        .map((b) => {
        if (b.type === 'heading')
            return `## ${b.text || ''}`;
        if (b.type === 'quote')
            return `> ${b.text || ''}`;
        if (b.type === 'list')
            return (b.items || []).map((i) => `- ${i}`).join('\n');
        return b.text || '';
    })
        .join('\n\n');
    const textToBlocks = (raw) => {
        const sections = raw.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
        return sections.map((sec) => {
            if (sec.startsWith('## '))
                return { type: 'heading', text: sec.slice(3).trim() };
            if (sec.startsWith('> '))
                return { type: 'quote', text: sec.slice(2).trim() };
            const lines = sec.split('\n');
            if (lines.every((l) => l.trim().startsWith('- '))) {
                return { type: 'list', items: lines.map((l) => l.trim().slice(2).trim()) };
            }
            return { type: 'paragraph', text: sec };
        });
    };
    const openNew = () => {
        setEditing(null);
        setForm({ title: '', excerpt: '', category: 'Strategy', tags: 'Web Design', imageUrl: '', published: true, bodyText: '' });
        setModalOpen(true);
    };
    const openEdit = (p) => {
        setEditing(p);
        setForm({
            title: p.title,
            excerpt: p.excerpt,
            category: p.category,
            tags: p.tags.join(', '),
            imageUrl: p.imageUrl || '',
            published: p.published,
            bodyText: blocksToText(p.content),
        });
        setModalOpen(true);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        const content = textToBlocks(form.bodyText);
        const payload = {
            title: form.title,
            excerpt: form.excerpt,
            category: form.category,
            tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
            imageUrl: form.imageUrl,
            published: form.published,
            content: content.length > 0 ? content : [{ type: 'paragraph', text: form.excerpt }],
        };
        if (editing) {
            await apiRequest(`/api/admin/blog/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        }
        else {
            await apiRequest('/api/admin/blog', { method: 'POST', body: JSON.stringify(payload) });
        }
        setModalOpen(false);
        await onRefresh();
    };
    const remove = async (id) => {
        await apiRequest(`/api/admin/blog/${id}`, { method: 'DELETE' });
        await onRefresh();
    };
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Blog Articles" }), _jsxs(Button, { size: "sm", onClick: openNew, children: [_jsx(Plus, { className: "w-4 h-4" }), "New Article"] })] }), _jsx("div", { className: "bg-white border border-slate-200 rounded-xl divide-y divide-slate-100", children: posts.map((p) => (_jsxs("div", { className: "px-5 py-4 flex items-center justify-between gap-4", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-semibold text-slate-900 truncate", children: p.title }), _jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [p.category, " \u00B7 ", p.readTimeMinutes, " min read \u00B7 ", _jsx(StatusText, { status: p.published ? 'Published' : 'Draft' })] })] }), _jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [_jsx(Button, { variant: "outline", size: "sm", onClick: () => openEdit(p), children: "Edit" }), _jsx("button", { type: "button", onClick: () => remove(p.id), "aria-label": `Delete ${p.title}`, className: "p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4" }) })] })] }, p.id))) }), _jsx(Modal, { open: modalOpen, onClose: () => setModalOpen(false), title: editing ? 'Edit Article' : 'New Blog Article', children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Title" }), _jsx(Input, { required: true, value: form.title, onChange: (e) => setForm({ ...form, title: e.target.value }) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Category" }), _jsx(Input, { required: true, value: form.category, onChange: (e) => setForm({ ...form, category: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Tags (comma-separated)" }), _jsx(Input, { value: form.tags, onChange: (e) => setForm({ ...form, tags: e.target.value }) })] })] }), _jsxs("div", { children: [_jsx(Label, { children: "Excerpt" }), _jsx(Input, { required: true, value: form.excerpt, onChange: (e) => setForm({ ...form, excerpt: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { children: "Article content (use ## for headings, - for bullets, > for quotes)" }), _jsx(Textarea, { rows: 8, value: form.bodyText, onChange: (e) => setForm({ ...form, bodyText: e.target.value }) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: "Featured image URL" }), _jsx(Input, { value: form.imageUrl, onChange: (e) => setForm({ ...form, imageUrl: e.target.value }) }), _jsx(ImageUploadButton, { onUploaded: (url) => setForm((f) => ({ ...f, imageUrl: url })) })] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-sm cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: form.published, onChange: (e) => setForm({ ...form, published: e.target.checked }) }), "Published"] }), _jsxs("div", { className: "pt-2 flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setModalOpen(false), children: "Cancel" }), _jsx(Button, { type: "submit", children: "Save Article" })] })] }) })] }));
}
export function TestimonialsAndFaqsManager({ testimonials, faqs, onRefresh, }) {
    const [tForm, setTForm] = useState({ authorName: '', role: '', company: '', quote: '' });
    const [fForm, setFForm] = useState({ question: '', answer: '', category: 'General' });
    const addTestimonial = async (e) => {
        e.preventDefault();
        await apiRequest('/api/admin/testimonials', { method: 'POST', body: JSON.stringify({ ...tForm, published: true }) });
        setTForm({ authorName: '', role: '', company: '', quote: '' });
        await onRefresh();
    };
    const addFaq = async (e) => {
        e.preventDefault();
        await apiRequest('/api/admin/faqs', { method: 'POST', body: JSON.stringify({ ...fForm, published: true }) });
        setFForm({ question: '', answer: '', category: 'General' });
        await onRefresh();
    };
    return (_jsxs("div", { className: "grid lg:grid-cols-2 gap-8", children: [_jsxs("div", { className: "space-y-4", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Verified Testimonials" }), _jsxs("form", { onSubmit: addTestimonial, className: "bg-white border border-slate-200 rounded-xl p-5 space-y-3", children: [_jsx(Input, { placeholder: "Client full name", required: true, value: tForm.authorName, onChange: (e) => setTForm({ ...tForm, authorName: e.target.value }) }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsx(Input, { placeholder: "Role", required: true, value: tForm.role, onChange: (e) => setTForm({ ...tForm, role: e.target.value }) }), _jsx(Input, { placeholder: "Company", required: true, value: tForm.company, onChange: (e) => setTForm({ ...tForm, company: e.target.value }) })] }), _jsx(Textarea, { placeholder: "Verified client quote...", required: true, value: tForm.quote, onChange: (e) => setTForm({ ...tForm, quote: e.target.value }) }), _jsx(Button, { type: "submit", size: "sm", children: "Publish Testimonial" })] }), _jsx("div", { className: "space-y-2", children: testimonials.map((t) => (_jsxs("div", { className: "bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-start justify-between gap-3", children: [_jsxs("div", { className: "text-sm", children: [_jsxs("p", { className: "font-semibold text-slate-900", children: [t.authorName, " \u00B7 ", t.company] }), _jsx("p", { className: "text-slate-600 mt-1", children: t.quote })] }), _jsx("button", { type: "button", "aria-label": `Delete testimonial from ${t.authorName}`, onClick: async () => {
                                        await apiRequest(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' });
                                        await onRefresh();
                                    }, className: "p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4" }) })] }, t.id))) })] }), _jsxs("div", { className: "space-y-4", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "FAQs" }), _jsxs("form", { onSubmit: addFaq, className: "bg-white border border-slate-200 rounded-xl p-5 space-y-3", children: [_jsx(Input, { placeholder: "Question", required: true, value: fForm.question, onChange: (e) => setFForm({ ...fForm, question: e.target.value }) }), _jsxs(Select, { value: fForm.category, onChange: (e) => setFForm({ ...fForm, category: e.target.value }), children: [_jsx("option", { value: "General", children: "General" }), _jsx("option", { value: "Process", children: "Process" }), _jsx("option", { value: "Pricing", children: "Pricing" }), _jsx("option", { value: "SEO", children: "SEO" }), _jsx("option", { value: "Support", children: "Support" })] }), _jsx(Textarea, { placeholder: "Answer...", required: true, value: fForm.answer, onChange: (e) => setFForm({ ...fForm, answer: e.target.value }) }), _jsx(Button, { type: "submit", size: "sm", children: "Add FAQ" })] }), _jsx("div", { className: "space-y-2", children: faqs.map((f) => (_jsxs("div", { className: "bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-start justify-between gap-3", children: [_jsxs("div", { className: "text-sm", children: [_jsx("p", { className: "font-semibold text-slate-900", children: f.question }), _jsx("p", { className: "text-slate-600 mt-1 text-xs", children: f.answer })] }), _jsx("button", { type: "button", "aria-label": `Delete FAQ ${f.question}`, onClick: async () => {
                                        await apiRequest(`/api/admin/faqs/${f.id}`, { method: 'DELETE' });
                                        await onRefresh();
                                    }, className: "p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4" }) })] }, f.id))) })] })] }));
}

import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Button, Input, Label, Select, Textarea } from './ui/primitives.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { apiRequest } from '../services/api.js';
import { enquirySchema } from '../utils/validation.js';
const BUDGET_OPTIONS = [
    'Under $1,500',
    '$1,500 – $3,000',
    '$3,000 – $6,000',
    '$6,000 – $12,000',
    '$12,000+',
];
const TIMELINE_OPTIONS = [
    'As soon as possible',
    'Within 1 month',
    '1–2 months',
    'Flexible / Exploring',
];
export function QuoteWizard({ defaultService = '' }) {
    const { services } = useSite();
    const [step, setStep] = useState(1);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [submittedRef, setSubmittedRef] = useState(null);
    const [form, setForm] = useState({
        service: defaultService || 'Business Website Development',
        budget: '$3,000 – $6,000',
        timeline: 'Within 1 month',
        pagesEstimate: '5–10 pages',
        description: '',
        fullName: '',
        email: '',
        phone: '',
        companyName: '',
        website: '', // honeypot
    });
    const serviceOptions = services.length > 0
        ? services.map((s) => s.title)
        : [
            'Business Website Development',
            'E-commerce Development',
            'Custom Website Development',
            'Landing Page Design',
            'WordPress Development',
            'Website Redesign',
            'SEO Optimization',
            'Website Maintenance',
            'Web Application Development',
        ];
    const handleNext = () => {
        setError(null);
        if (step === 1) {
            if (!form.service.trim() || !form.budget.trim()) {
                setError('Please select a service and estimated budget.');
                return;
            }
            setStep(2);
        }
        else if (step === 2) {
            if (form.description.trim().length < 15) {
                setError('Please share at least 15 characters describing your website goals.');
                return;
            }
            setStep(3);
        }
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        const parsed = enquirySchema.safeParse(form);
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || 'Please review the required fields.');
            return;
        }
        setSubmitting(true);
        try {
            const res = await apiRequest('/api/enquiries', {
                method: 'POST',
                body: JSON.stringify(parsed.data),
            });
            setSubmittedRef(res.reference);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to send your enquiry. Please try again.');
        }
        finally {
            setSubmitting(false);
        }
    };
    if (submittedRef) {
        return (_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-8 md:p-10 text-center", children: [_jsx("div", { className: "w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4", children: _jsx(CheckCircle2, { className: "w-6 h-6" }) }), _jsx("h3", { className: "text-2xl font-bold text-slate-900", children: "Quotation request received" }), _jsxs("p", { className: "mt-2 text-slate-600 max-w-md mx-auto", children: ["Thank you, ", form.fullName, ". We recorded your project brief and queued confirmation details for", ' ', _jsx("span", { className: "font-medium text-slate-900", children: form.email }), "."] }), _jsxs("p", { className: "mt-5 text-sm text-slate-500", children: ["Reference ID:", ' ', _jsx("span", { className: "font-mono font-medium text-slate-900 tabular-nums", children: submittedRef })] }), _jsx("div", { className: "mt-7 flex justify-center gap-3", children: _jsx(Button, { variant: "outline", onClick: () => {
                            setSubmittedRef(null);
                            setStep(1);
                            setForm((prev) => ({ ...prev, description: '', fullName: '', email: '', phone: '', companyName: '' }));
                        }, children: "Submit another enquiry" }) })] }));
    }
    return (_jsxs("form", { onSubmit: handleSubmit, className: "bg-white border border-slate-200 rounded-xl p-6 md:p-8", noValidate: true, children: [_jsx("div", { className: "flex items-center justify-between gap-2 pb-6 mb-6 border-b border-slate-100", children: [
                    { num: 1, label: 'Scope' },
                    { num: 2, label: 'Project brief' },
                    { num: 3, label: 'Contact' },
                ].map((item) => (_jsxs("div", { className: "flex items-center gap-2 text-sm", children: [_jsx("span", { className: `w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-semibold tabular-nums ${step === item.num
                                ? 'bg-[#1D4ED8] text-white'
                                : step > item.num
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-500'}`, children: item.num }), _jsx("span", { className: step >= item.num ? 'font-medium text-slate-900 hidden sm:inline' : 'text-slate-500 hidden sm:inline', children: item.label })] }, item.num))) }), error && (_jsx("div", { role: "alert", className: "mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700", children: error })), _jsx("input", { type: "text", name: "website", value: form.website, onChange: (e) => setForm({ ...form, website: e.target.value }), tabIndex: -1, autoComplete: "off", className: "hidden", "aria-hidden": "true" }), step === 1 && (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-service", children: "Required service" }), _jsx(Select, { id: "quote-service", value: form.service, onChange: (e) => setForm({ ...form, service: e.target.value }), children: serviceOptions.map((opt) => (_jsx("option", { value: opt, children: opt }, opt))) })] }), _jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-budget", children: "Estimated budget" }), _jsx(Select, { id: "quote-budget", value: form.budget, onChange: (e) => setForm({ ...form, budget: e.target.value }), children: BUDGET_OPTIONS.map((opt) => (_jsx("option", { value: opt, children: opt }, opt))) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-timeline", children: "Target timeline" }), _jsx(Select, { id: "quote-timeline", value: form.timeline, onChange: (e) => setForm({ ...form, timeline: e.target.value }), children: TIMELINE_OPTIONS.map((opt) => (_jsx("option", { value: opt, children: opt }, opt))) })] })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-pages", children: "Approximate page count or scope" }), _jsxs(Select, { id: "quote-pages", value: form.pagesEstimate, onChange: (e) => setForm({ ...form, pagesEstimate: e.target.value }), children: [_jsx("option", { value: "Single landing page", children: "Single landing page" }), _jsx("option", { value: "5\u201310 pages", children: "5\u201310 pages" }), _jsx("option", { value: "10\u201325 pages", children: "10\u201325 pages" }), _jsx("option", { value: "E-commerce catalog", children: "E-commerce catalog" }), _jsx("option", { value: "Custom web application", children: "Custom web application" })] })] })] })), step === 2 && (_jsx("div", { className: "space-y-4", children: _jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-description", children: "Tell us about your project" }), _jsx(Textarea, { id: "quote-description", rows: 6, placeholder: "Describe your business, goals for the new website, key features needed, and any reference websites you like.", value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }) }), _jsxs("p", { className: "mt-1.5 text-xs text-slate-500", children: ["Minimum 15 characters (", form.description.trim().length, " entered)."] })] }) })), step === 3 && (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-name", children: "Full name" }), _jsx(Input, { id: "quote-name", required: true, placeholder: "Maya Patel", value: form.fullName, onChange: (e) => setForm({ ...form, fullName: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-company", children: "Company name (optional)" }), _jsx(Input, { id: "quote-company", placeholder: "Patel Dental", value: form.companyName, onChange: (e) => setForm({ ...form, companyName: e.target.value }) })] })] }), _jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-email", children: "Email address" }), _jsx(Input, { id: "quote-email", type: "email", required: true, placeholder: "maya@company.com", value: form.email, onChange: (e) => setForm({ ...form, email: e.target.value }) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "quote-phone", children: "Phone / WhatsApp number" }), _jsx(Input, { id: "quote-phone", type: "tel", required: true, placeholder: "+1 (415) 555-0140", value: form.phone, onChange: (e) => setForm({ ...form, phone: e.target.value }) })] })] })] })), _jsxs("div", { className: "mt-7 pt-5 border-t border-slate-100 flex items-center justify-between gap-3", children: [step > 1 ? (_jsxs(Button, { variant: "outline", onClick: () => { setError(null); setStep(step - 1); }, children: [_jsx(ArrowLeft, { className: "w-4 h-4" }), "Back"] })) : (_jsxs("span", { className: "text-xs text-slate-500", children: ["Step ", step, " of 3"] })), step < 3 ? (_jsxs(Button, { onClick: handleNext, children: ["Continue", _jsx(ArrowRight, { className: "w-4 h-4" })] })) : (_jsx(Button, { type: "submit", disabled: submitting, children: submitting ? (_jsxs(_Fragment, { children: [_jsx(Loader2, { className: "w-4 h-4 animate-spin" }), "Sending..."] })) : ('Submit Quote Request') }))] })] }));
}

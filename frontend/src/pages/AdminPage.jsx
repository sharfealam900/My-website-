import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Briefcase, CreditCard, Download, FileText, Globe, HelpCircle, Inbox, LayoutDashboard, Loader2, LogOut, Search, Settings, Users, Wrench, } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { apiRequest } from '../services/api.js';
import { SeoHead } from '../components/SeoHead.jsx';
import { AdminAuthGate } from '../components/admin/AdminAuthGate.jsx';
import { BlogManager, PortfolioManager, PricingManager, ServicesManager, TestimonialsAndFaqsManager, } from '../components/admin/AdminContentTabs.jsx';
import { AnalyticsAndBackupPanel, SeoManager, SettingsManager } from '../components/admin/AdminSettingsTabs.jsx';
import { Button, Input, Label, Modal, Select, StatusText, Textarea } from '../components/ui/primitives.jsx';
import { formatDate } from '../utils/validation.js';
const ENQUIRY_STATUSES = [
    'New',
    'Contacted',
    'In Discussion',
    'Proposal Sent',
    'Converted',
    'Closed',
];
const NAV_ITEMS = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'enquiries', label: 'Enquiries', icon: Inbox },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'services', label: 'Services', icon: Wrench },
    { id: 'pricing', label: 'Pricing', icon: CreditCard },
    { id: 'blog', label: 'Blog', icon: FileText },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'testimonials', label: 'Reviews & FAQs', icon: HelpCircle },
    { id: 'seo', label: 'SEO', icon: Globe },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];
export function AdminPage() {
    const { user, loading: authLoading, logout } = useAuth();
    const { refreshSite } = useSite();
    const [tab, setTab] = useState('overview');
    const [loading, setLoading] = useState(false);
    const [overview, setOverview] = useState(null);
    const [enquiries, setEnquiries] = useState([]);
    const [projects, setProjects] = useState([]);
    const [services, setServices] = useState([]);
    const [plans, setPlans] = useState([]);
    const [posts, setPosts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [testimonials, setTestimonials] = useState([]);
    const [faqs, setFaqs] = useState([]);
    const [adminSettings, setAdminSettings] = useState(null);
    // Enquiries UI state
    const [enqSearch, setEnqSearch] = useState('');
    const [enqStatusFilter, setEnqStatusFilter] = useState('All');
    const [selectedEnquiry, setSelectedEnquiry] = useState(null);
    const [noteInput, setNoteInput] = useState('');
    // Project update modal for customer
    const [updateModalCustomer, setUpdateModalCustomer] = useState(null);
    const [updateForm, setUpdateForm] = useState({
        projectId: '',
        title: '',
        message: '',
        stage: 'Development',
        progressPercent: 50,
    });
    const loadAll = useCallback(async () => {
        if (!user || user.role !== 'admin')
            return;
        setLoading(true);
        try {
            const [ov, enq, prj, srv, prc, blg, cst, tst, fq, stg] = await Promise.all([
                apiRequest('/api/admin/overview'),
                apiRequest('/api/admin/enquiries'),
                apiRequest('/api/admin/projects'),
                apiRequest('/api/admin/services'),
                apiRequest('/api/admin/pricing'),
                apiRequest('/api/admin/blog'),
                apiRequest('/api/admin/customers'),
                apiRequest('/api/admin/testimonials'),
                apiRequest('/api/admin/faqs'),
                apiRequest('/api/admin/settings'),
            ]);
            setOverview(ov);
            setEnquiries(enq.enquiries);
            setProjects(prj.projects);
            setServices(srv.services);
            setPlans(prc.plans);
            setPosts(blg.posts);
            setCustomers(cst.customers);
            setTestimonials(tst.testimonials);
            setFaqs(fq.faqs);
            setAdminSettings(stg.settings);
        }
        finally {
            setLoading(false);
        }
    }, [user]);
    const refreshAllAndPublic = useCallback(async () => {
        await Promise.all([loadAll(), refreshSite()]);
    }, [loadAll, refreshSite]);
    useEffect(() => {
        if (user?.role === 'admin') {
            loadAll();
        }
    }, [user, loadAll]);
    const filteredEnquiries = useMemo(() => {
        const q = enqSearch.trim().toLowerCase();
        return enquiries.filter((e) => {
            const stOk = enqStatusFilter === 'All' || e.status === enqStatusFilter;
            const qOk = !q ||
                e.fullName.toLowerCase().includes(q) ||
                e.email.toLowerCase().includes(q) ||
                e.service.toLowerCase().includes(q) ||
                e.reference.toLowerCase().includes(q);
            return stOk && qOk;
        });
    }, [enquiries, enqSearch, enqStatusFilter]);
    const updateEnquiryStatus = async (id, status) => {
        const res = await apiRequest(`/api/admin/enquiries/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
        setEnquiries((prev) => prev.map((e) => (e.id === id ? res.enquiry : e)));
        if (selectedEnquiry?.id === id)
            setSelectedEnquiry(res.enquiry);
        loadAll();
    };
    const addInternalNote = async (e) => {
        e.preventDefault();
        if (!selectedEnquiry || !noteInput.trim())
            return;
        const res = await apiRequest(`/api/admin/enquiries/${selectedEnquiry.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ note: noteInput.trim() }),
        });
        setEnquiries((prev) => prev.map((enq) => (enq.id === selectedEnquiry.id ? res.enquiry : enq)));
        setSelectedEnquiry(res.enquiry);
        setNoteInput('');
    };
    const sendProjectUpdate = async (e) => {
        e.preventDefault();
        if (!updateModalCustomer || !updateForm.projectId)
            return;
        await apiRequest('/api/admin/project-updates', {
            method: 'POST',
            body: JSON.stringify({
                customerId: updateModalCustomer.id,
                projectId: updateForm.projectId,
                title: updateForm.title,
                message: updateForm.message,
                stage: updateForm.stage,
                progressPercent: Number(updateForm.progressPercent),
            }),
        });
        setUpdateModalCustomer(null);
        setUpdateForm({ projectId: '', title: '', message: '', stage: 'Development', progressPercent: 50 });
        await loadAll();
    };
    if (authLoading) {
        return (_jsxs("div", { className: "min-h-screen flex items-center justify-center bg-[#FAFAF8] text-slate-500", children: [_jsx(Loader2, { className: "w-6 h-6 animate-spin mr-2" }), "Loading dashboard..."] }));
    }
    if (!user || user.role !== 'admin') {
        return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: "Admin Dashboard", canonicalPath: "/admin" }), _jsx("div", { className: "min-h-screen bg-[#FAFAF8]", children: _jsx(AdminAuthGate, {}) })] }));
    }
    return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: "Admin Dashboard", canonicalPath: "/admin" }), _jsxs("div", { className: "min-h-screen bg-[#FAFAF8] flex flex-col lg:flex-row", children: [_jsxs("aside", { className: "lg:w-60 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col", children: [_jsx("div", { className: "h-16 px-5 border-b border-slate-200 flex items-center justify-between", children: _jsx(Link, { to: "/", className: "font-display font-bold text-slate-900 text-base truncate", children: adminSettings?.businessName || 'Northfield Studio' }) }), _jsx("nav", { className: "p-3 flex lg:flex-col gap-1 overflow-x-auto", "aria-label": "Admin navigation", children: NAV_ITEMS.map((item) => (_jsxs("button", { type: "button", onClick: () => setTab(item.id), className: `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${tab === item.id
                                        ? 'bg-blue-50 text-[#1D4ED8]'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`, children: [_jsx(item.icon, { className: "w-4 h-4 shrink-0" }), _jsx("span", { children: item.label })] }, item.id))) }), _jsxs("div", { className: "hidden lg:block mt-auto p-4 border-t border-slate-100 space-y-2", children: [_jsx("p", { className: "text-xs text-slate-500 truncate", children: user.email }), _jsxs("div", { className: "flex items-center gap-3 text-xs", children: [_jsx(Link, { to: "/", className: "text-[#1D4ED8] hover:underline font-medium", children: "View site" }), _jsxs("button", { type: "button", onClick: logout, className: "inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer", children: [_jsx(LogOut, { className: "w-3.5 h-3.5" }), "Sign out"] })] })] })] }), _jsxs("div", { className: "flex-1 min-w-0 flex flex-col", children: [_jsxs("header", { className: "h-16 bg-white border-b border-slate-200 px-5 md:px-8 flex items-center justify-between gap-4 shrink-0", children: [_jsxs("div", { className: "text-sm text-slate-500 truncate", children: ["Admin ", _jsx("span", { className: "mx-1.5 text-slate-300", children: "/" }), ' ', _jsx("span", { className: "font-semibold text-slate-900", children: NAV_ITEMS.find((i) => i.id === tab)?.label })] }), _jsxs("div", { className: "flex items-center gap-3 shrink-0", children: [_jsx(Link, { to: "/", className: "text-sm text-slate-600 hover:text-slate-900 hidden sm:inline", children: "Public Site" }), _jsx(Button, { variant: "outline", size: "sm", onClick: logout, className: "lg:hidden", children: "Sign out" })] })] }), _jsx("main", { className: "p-5 md:p-8 flex-1", children: loading && !overview ? (_jsx("div", { className: "h-40 bg-white border border-slate-200 rounded-xl animate-pulse" })) : tab === 'overview' && overview ? (_jsxs("div", { className: "space-y-8", children: [_jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-5", children: [_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Total Enquiries" }), _jsx("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: overview.stats.totalEnquiries }), _jsxs("p", { className: "mt-1 text-xs text-[#1D4ED8]", children: [overview.stats.newEnquiries, " new awaiting review"] })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Lead Conversion" }), _jsxs("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: [overview.stats.conversionRate, "%"] }), _jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [overview.stats.convertedEnquiries, " converted"] })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Customers" }), _jsx("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: overview.stats.totalCustomers }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Registered portal accounts" })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Published Projects" }), _jsxs("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: [overview.stats.publishedProjects, " / ", overview.stats.totalProjects] }), _jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [overview.stats.totalVisits, " recorded visits"] })] })] }), _jsxs("div", { className: "grid lg:grid-cols-12 gap-6", children: [_jsxs("div", { className: "lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6", children: [_jsx("h2", { className: "font-semibold text-slate-900 mb-4", children: "Enquiries by Status" }), _jsx("div", { className: "h-60", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(BarChart, { data: overview.enquiriesByStatus, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#E5E7EB" }), _jsx(XAxis, { dataKey: "status", tick: { fontSize: 11, fill: '#64748B' } }), _jsx(YAxis, { allowDecimals: false, tick: { fontSize: 11, fill: '#64748B' } }), _jsx(Tooltip, {}), _jsx(Bar, { dataKey: "count", fill: "#1D4ED8", radius: [4, 4, 0, 0] })] }) }) })] }), _jsxs("div", { className: "lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("h2", { className: "font-semibold text-slate-900", children: "Recent Enquiries" }), _jsx("button", { type: "button", onClick: () => setTab('enquiries'), className: "text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer", children: "View all" })] }), overview.recentEnquiries.length === 0 ? (_jsx("p", { className: "text-sm text-slate-500", children: "No enquiries submitted yet." })) : (_jsx("div", { className: "divide-y divide-slate-100", children: overview.recentEnquiries.slice(0, 5).map((e) => (_jsxs("div", { className: "py-3 flex items-center justify-between gap-2 text-sm", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-medium text-slate-900 truncate", children: e.fullName }), _jsx("p", { className: "text-xs text-slate-500 truncate", children: e.service })] }), _jsx(StatusText, { status: e.status })] }, e.id))) }))] })] })] })) : tab === 'enquiries' ? (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-4", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Enquiry Management" }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), _jsx(Input, { placeholder: "Search enquiries...", value: enqSearch, onChange: (e) => setEnqSearch(e.target.value), className: "pl-9 h-9 w-52 text-xs" })] }), _jsxs(Select, { value: enqStatusFilter, onChange: (e) => setEnqStatusFilter(e.target.value), className: "h-9 w-40 text-xs", "aria-label": "Filter enquiries by status", children: [_jsx("option", { value: "All", children: "All statuses" }), ENQUIRY_STATUSES.map((st) => (_jsx("option", { value: st, children: st }, st)))] }), _jsx("a", { href: "/api/admin/enquiries/export", download: "enquiries-export.csv", children: _jsxs(Button, { variant: "outline", size: "sm", children: [_jsx(Download, { className: "w-4 h-4" }), "Export CSV"] }) })] })] }), _jsx("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50/70", children: [_jsx("th", { className: "py-3 px-4 font-semibold text-slate-700", children: "Ref" }), _jsx("th", { className: "py-3 px-4 font-semibold text-slate-700", children: "Client" }), _jsx("th", { className: "py-3 px-4 font-semibold text-slate-700", children: "Service" }), _jsx("th", { className: "py-3 px-4 font-semibold text-slate-700", children: "Budget" }), _jsx("th", { className: "py-3 px-4 font-semibold text-slate-700", children: "Status" }), _jsx("th", { className: "py-3 px-4 font-semibold text-slate-700 text-right", children: "Details" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: filteredEnquiries.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 6, className: "py-10 text-center text-slate-500", children: "No enquiries match your current filters." }) })) : (filteredEnquiries.map((e) => (_jsxs("tr", { className: "hover:bg-slate-50/60", children: [_jsx("td", { className: "py-3 px-4 font-mono text-xs text-slate-700 tabular-nums", children: e.reference }), _jsxs("td", { className: "py-3 px-4", children: [_jsx("p", { className: "font-medium text-slate-900", children: e.fullName }), _jsx("p", { className: "text-xs text-slate-500", children: e.email })] }), _jsx("td", { className: "py-3 px-4 text-slate-700", children: e.service }), _jsx("td", { className: "py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap", children: e.budget }), _jsx("td", { className: "py-3 px-4", children: _jsx(Select, { value: e.status, "aria-label": `Status for ${e.fullName}`, onChange: (ev) => updateEnquiryStatus(e.id, ev.target.value), className: "h-8 text-xs w-36", children: ENQUIRY_STATUSES.map((st) => (_jsx("option", { value: st, children: st }, st))) }) }), _jsx("td", { className: "py-3 px-4 text-right", children: _jsx(Button, { variant: "outline", size: "sm", onClick: () => setSelectedEnquiry(e), children: "Open" }) })] }, e.id)))) })] }) }) })] })) : tab === 'portfolio' ? (_jsx(PortfolioManager, { projects: projects, onRefresh: refreshAllAndPublic })) : tab === 'services' ? (_jsx(ServicesManager, { services: services, onRefresh: refreshAllAndPublic })) : tab === 'pricing' ? (_jsx(PricingManager, { plans: plans, onRefresh: refreshAllAndPublic })) : tab === 'blog' ? (_jsx(BlogManager, { posts: posts, onRefresh: refreshAllAndPublic })) : tab === 'customers' ? (_jsxs("div", { className: "space-y-5", children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Customer Accounts" }), _jsx("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50/70", children: [_jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Customer" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Company" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Enquiries" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Status" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700 text-right", children: "Actions" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: customers.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 5, className: "py-10 text-center text-slate-500", children: "No customers registered yet." }) })) : (customers.map((c) => (_jsxs("tr", { children: [_jsxs("td", { className: "py-3.5 px-5", children: [_jsx("p", { className: "font-medium text-slate-900", children: c.name }), _jsxs("p", { className: "text-xs text-slate-500", children: [c.email, " \u00B7 ", c.emailVerified ? 'Verified' : 'Unverified'] })] }), _jsx("td", { className: "py-3.5 px-5 text-slate-600", children: c.company || '—' }), _jsx("td", { className: "py-3.5 px-5 font-mono tabular-nums text-slate-700", children: c.enquiryCount }), _jsx("td", { className: "py-3.5 px-5", children: _jsx(StatusText, { status: c.active ? 'Active' : 'Inactive' }) }), _jsxs("td", { className: "py-3.5 px-5 text-right space-x-2 whitespace-nowrap", children: [_jsx(Button, { variant: "outline", size: "sm", onClick: () => {
                                                                                    setUpdateModalCustomer(c);
                                                                                    setUpdateForm((prev) => ({ ...prev, projectId: projects[0]?.id || '' }));
                                                                                }, children: "Post Update" }), _jsx("button", { type: "button", onClick: async () => {
                                                                                    await apiRequest(`/api/admin/customers/${c.id}`, {
                                                                                        method: 'PATCH',
                                                                                        body: JSON.stringify({ active: !c.active }),
                                                                                    });
                                                                                    await loadAll();
                                                                                }, className: "text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer", children: c.active ? 'Deactivate' : 'Activate' })] })] }, c.id)))) })] }) }) })] })) : tab === 'testimonials' ? (_jsx(TestimonialsAndFaqsManager, { testimonials: testimonials, faqs: faqs, onRefresh: refreshAllAndPublic })) : tab === 'seo' ? (_jsx(SeoManager, { settings: adminSettings, onSaved: refreshAllAndPublic })) : tab === 'settings' ? (_jsx(SettingsManager, { settings: adminSettings, onSaved: refreshAllAndPublic })) : (_jsx(AnalyticsAndBackupPanel, { overview: overview })) })] })] }), _jsx(Modal, { open: Boolean(selectedEnquiry), onClose: () => setSelectedEnquiry(null), title: `Enquiry ${selectedEnquiry?.reference || ''}`, children: selectedEnquiry && (_jsxs("div", { className: "space-y-5 text-sm", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4 pb-4 border-b border-slate-100", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-slate-500", children: "Client" }), _jsx("p", { className: "font-semibold text-slate-900", children: selectedEnquiry.fullName }), _jsx("p", { className: "text-slate-600", children: selectedEnquiry.email }), _jsx("p", { className: "text-slate-600", children: selectedEnquiry.phone })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-slate-500", children: "Scope" }), _jsx("p", { className: "font-semibold text-slate-900", children: selectedEnquiry.service }), _jsx("p", { className: "text-slate-600", children: selectedEnquiry.budget }), _jsx("p", { className: "text-slate-500 text-xs mt-1", children: formatDate(selectedEnquiry.createdAt) })] })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-medium text-slate-500 mb-1", children: "Project description" }), _jsx("p", { className: "text-slate-700 leading-relaxed whitespace-pre-wrap", children: selectedEnquiry.description })] }), _jsxs("div", { className: "pt-4 border-t border-slate-100 space-y-3", children: [_jsx(Label, { htmlFor: "enq-status-modal", children: "Lead status" }), _jsx(Select, { id: "enq-status-modal", value: selectedEnquiry.status, onChange: (e) => updateEnquiryStatus(selectedEnquiry.id, e.target.value), children: ENQUIRY_STATUSES.map((st) => (_jsx("option", { value: st, children: st }, st))) })] }), _jsxs("div", { className: "pt-4 border-t border-slate-100 space-y-3", children: [_jsx("h4", { className: "font-semibold text-slate-900", children: "Internal notes" }), _jsxs("form", { onSubmit: addInternalNote, className: "space-y-2", children: [_jsx(Textarea, { placeholder: "Add call notes, follow-up reminders, or pricing details...", value: noteInput, onChange: (e) => setNoteInput(e.target.value), className: "min-h-[80px]" }), _jsx(Button, { type: "submit", size: "sm", disabled: !noteInput.trim(), children: "Save Note" })] }), selectedEnquiry.notes.length > 0 && (_jsx("ul", { className: "space-y-2 pt-2", children: selectedEnquiry.notes.map((n) => (_jsxs("li", { className: "bg-slate-50 border border-slate-200 rounded-lg p-3", children: [_jsx("p", { className: "text-slate-800", children: n.text }), _jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [n.authorName, " \u00B7 ", formatDate(n.createdAt)] })] }, n.id))) }))] })] })) }), _jsx(Modal, { open: Boolean(updateModalCustomer), onClose: () => setUpdateModalCustomer(null), title: `Send Update to ${updateModalCustomer?.name || ''}`, children: _jsxs("form", { onSubmit: sendProjectUpdate, className: "space-y-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Project" }), _jsx(Select, { required: true, value: updateForm.projectId, onChange: (e) => setUpdateForm({ ...updateForm, projectId: e.target.value }), children: projects.map((p) => (_jsx("option", { value: p.id, children: p.title }, p.id))) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(Label, { children: "Stage" }), _jsxs(Select, { value: updateForm.stage, onChange: (e) => setUpdateForm({ ...updateForm, stage: e.target.value }), children: [_jsx("option", { value: "Discovery", children: "Discovery" }), _jsx("option", { value: "Design", children: "Design" }), _jsx("option", { value: "Development", children: "Development" }), _jsx("option", { value: "Testing", children: "Testing" }), _jsx("option", { value: "Launched", children: "Launched" })] })] }), _jsxs("div", { children: [_jsx(Label, { children: "Progress %" }), _jsx(Input, { type: "number", min: 0, max: 100, value: updateForm.progressPercent, onChange: (e) => setUpdateForm({ ...updateForm, progressPercent: Number(e.target.value) }) })] })] }), _jsxs("div", { children: [_jsx(Label, { children: "Update headline" }), _jsx(Input, { required: true, value: updateForm.title, onChange: (e) => setUpdateForm({ ...updateForm, title: e.target.value }), placeholder: "Homepage wireframes ready for review" })] }), _jsxs("div", { children: [_jsx(Label, { children: "Message" }), _jsx(Textarea, { required: true, value: updateForm.message, onChange: (e) => setUpdateForm({ ...updateForm, message: e.target.value }) })] }), _jsxs("div", { className: "pt-2 flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setUpdateModalCustomer(null), children: "Cancel" }), _jsx(Button, { type: "submit", children: "Publish Update" })] })] }) })] }));
}

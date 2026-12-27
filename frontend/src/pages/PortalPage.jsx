import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCircle2, FileText, FolderKanban, Loader2, LogOut, MailCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import { SeoHead } from '../components/SeoHead.jsx';
import { Button, EmptyState, Input, Label, StatusText } from '../components/ui/primitives.jsx';
import { formatDate } from '../utils/validation.js';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';




export function PortalPage() {

    const navigate = useNavigate();
    const { user, loading: authLoading, login, register, loginWithGoogle, logout, setUser } = useAuth();

    const [authMode, setAuthMode] = useState('login');
    const [tab, setTab] = useState('overview');
    // Auth form state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [company, setCompany] = useState('');
    const [phone, setPhone] = useState('');
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [authError, setAuthError] = useState(null);
    const [authMessage, setAuthMessage] = useState(null);
    const [verifyPreview, setVerifyPreview] = useState(null);
    const [verifyCodeInput, setVerifyCodeInput] = useState('');
    const [busy, setBusy] = useState(false);
    // Portal data
    const [enquiries, setEnquiries] = useState([]);
    const [projects, setProjects] = useState([]);
    const [updates, setUpdates] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [portalLoading, setPortalLoading] = useState(false);
    // Profile form
    const [profileName, setProfileName] = useState('');
    const [profileCompany, setProfileCompany] = useState('');
    const [profilePhone, setProfilePhone] = useState('');
    const [profileSaved, setProfileSaved] = useState(false);
    const loadPortal = useCallback(async () => {
        if (!user)
            return;
        setPortalLoading(true);
        try {
            const data = await apiRequest('/api/portal/summary');
            setEnquiries(data.enquiries);
            setProjects(data.projects);
            setUpdates(data.updates);
            setNotifications(data.notifications);
            setProfileName(data.user.name);
            setProfileCompany(data.user.company || '');
            setProfilePhone(data.user.phone || '');
        }
        catch {
            // handled gracefully
        }
        finally {
            setPortalLoading(false);
        }
    }, [user]);
    useEffect(() => {
        if (user) {
            loadPortal();
        }
    }, [user, loadPortal]);
    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setAuthError(null);
        setAuthMessage(null);
        setBusy(true);
        try {
            if (authMode === 'login') {
                await login(email, password);
                navigate('/', { replace: true });
            }
            else if (authMode === 'register') {
                const res = await register({ name, email, password, company, phone });
                setPassword('');
                setAuthMode('login');
                if (res.verificationCodePreview) {
                    setVerifyPreview(res.verificationCodePreview);
                }
            }
            else if (authMode === 'forgot') {
                const res = await apiRequest('/api/auth/forgot-password', {
                    method: 'POST',
                    body: JSON.stringify({ email }),
                });
                setAuthMessage(res.resetCodePreview
                    ? `${res.message} Local preview code: ${res.resetCodePreview}`
                    : res.message);
                if (res.resetCodePreview)
                    setResetToken(res.resetCodePreview);
                setAuthMode('reset');
            }
            else if (authMode === 'reset') {
                const res = await apiRequest('/api/auth/reset-password', {
                    method: 'POST',
                    body: JSON.stringify({ email, token: resetToken, newPassword }),
                });
                setAuthMessage(res.message);
                setAuthMode('login');
            }
        }
        catch (err) {
            setAuthError(err instanceof Error ? err.message : 'Request failed.');
        }
        finally {
            setBusy(false);
        }
    };
    const handleGoogleSuccess = useCallback(async (credential) => {
        setAuthError(null);
        setAuthMessage(null);
        setBusy(true);
        try {
            await loginWithGoogle(credential);
            navigate('/', { replace: true });
        } catch (err) {
            setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
        } finally {
            setBusy(false);
        }
    }, [loginWithGoogle]);

    const handleRequestVerify = async () => {
        setBusy(true);
        setAuthError(null);
        try {
            const res = await apiRequest('/api/auth/request-verification', {
                method: 'POST',
            });
            if (res.verificationCodePreview)
                setVerifyPreview(res.verificationCodePreview);
            setAuthMessage('Verification code generated.');
        }
        catch (err) {
            setAuthError(err instanceof Error ? err.message : 'Could not send verification code.');
        }
        finally {
            setBusy(false);
        }
    };
    const handleVerifyEmail = async (e) => {
        e.preventDefault();
        setBusy(true);
        setAuthError(null);
        try {
            const res = await apiRequest('/api/auth/verify-email', {
                method: 'POST',
                body: JSON.stringify({ token: verifyCodeInput }),
            });
            setUser(res.user);
            setVerifyPreview(null);
            setVerifyCodeInput('');
            setAuthMessage('Email address verified.');
        }
        catch (err) {
            setAuthError(err instanceof Error ? err.message : 'Verification failed.');
        }
        finally {
            setBusy(false);
        }
    };
    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileSaved(false);
        setBusy(true);
        try {
            const res = await apiRequest('/api/portal/profile', {
                method: 'PUT',
                body: JSON.stringify({ name: profileName, company: profileCompany, phone: profilePhone }),
            });
            setUser(res.user);
            setProfileSaved(true);
        }
        finally {
            setBusy(false);
        }
    };
    const markRead = async (id) => {
        await apiRequest(`/api/portal/notifications/${id}/read`, { method: 'PATCH' });
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    };
    const markAllRead = async () => {
        await apiRequest('/api/portal/notifications/read-all', { method: 'POST' });
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    };
    const handleLogout = async () => {
        await logout();
        setAuthMode('login');
        setAuthError(null);
        setAuthMessage(null);
        setVerifyPreview(null);
        setVerifyCodeInput('');
        setPassword('');
        setNewPassword('');
        setResetToken('');
    };
    if (authLoading) {
        return (_jsxs("div", { className: "max-w-[1000px] mx-auto px-5 py-24 text-center text-slate-500", children: [_jsx(Loader2, { className: "w-6 h-6 animate-spin mx-auto mb-2" }), "Loading portal..."] }));
    }
    if (!user) {
        return (_jsxs(_Fragment, { children: [_jsx(SeoHead, { title: "Customer Portal", description: "Sign in or create an account to track your enquiries, project updates, and notifications.", canonicalPath: "/portal" }), _jsxs("div", { className: "max-w-[460px] mx-auto px-5 py-16 md:py-24", children: [_jsxs("div", { className: "text-center mb-8", children: [_jsx("p", { className: "text-sm font-medium text-[#1D4ED8] mb-2", children: "Customer Portal" }), _jsxs("h1", { className: "text-3xl font-bold tracking-tight text-slate-900", children: [authMode === 'login' && 'Sign in to your account', authMode === 'register' && 'Create a client account', authMode === 'forgot' && 'Reset your password', authMode === 'reset' && 'Set a new password'] }), _jsx("p", { className: "mt-2 text-sm text-slate-600", children: "Access your enquiry history, project milestones, and private notifications." })] }), _jsxs("form", { onSubmit: handleAuthSubmit, className: "bg-white border border-slate-200 rounded-xl p-6 md:p-7 space-y-4", children: [authError && (_jsx("div", { role: "alert", className: "px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700", children: authError })), authMessage && (_jsx("div", { className: "px-3.5 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900", children: authMessage })), authMode === 'register' && (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-name", children: "Full name" }), _jsx(Input, { id: "portal-name", required: true, value: name, onChange: (e) => setName(e.target.value), placeholder: "Alex Morgan" })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-company", children: "Company" }), _jsx(Input, { id: "portal-company", value: company, onChange: (e) => setCompany(e.target.value), placeholder: "Optional" })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-phone", children: "Phone" }), _jsx(Input, { id: "portal-phone", value: phone, onChange: (e) => setPhone(e.target.value), placeholder: "Optional" })] })] })] })), _jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-email", children: "Email address" }), _jsx(Input, { id: "portal-email", type: "email", required: true, value: email, onChange: (e) => setEmail(e.target.value), placeholder: "you@company.com" })] }), (authMode === 'login' || authMode === 'register') && (_jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-password", children: "Password" }), _jsx(Input, { id: "portal-password", type: "password", required: true, minLength: authMode === 'register' ? 8 : 1, value: password, onChange: (e) => setPassword(e.target.value), placeholder: authMode === 'register' ? 'Minimum 8 characters' : 'Enter password' })] })), authMode === 'reset' && (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-reset-token", children: "Recovery code" }), _jsx(Input, { id: "portal-reset-token", required: true, value: resetToken, onChange: (e) => setResetToken(e.target.value) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "portal-new-password", children: "New password" }), _jsx(Input, { id: "portal-new-password", type: "password", required: true, minLength: 8, value: newPassword, onChange: (e) => setNewPassword(e.target.value) })] })] })), _jsx(Button, { type: "submit", className: "w-full", disabled: busy, children: busy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : authMode === 'register' ? 'Create Account' : authMode === 'forgot' ? 'Send Recovery Code' : 'Update Password' }), authMode === 'login' && (_jsxs("div", { className: "space-y-3 pt-2", children: [_jsx("div", { className: "text-center text-xs text-slate-400", children: "OR CONTINUE WITH" }), _jsx(GoogleSignInButton, { onSuccess: handleGoogleSuccess, onError: setAuthError, disabled: busy })] })), _jsx("div", { className: "pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600", children: authMode === 'login' ? (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", onClick: () => { setAuthMode('register'); setAuthError(null); }, className: "hover:text-[#1D4ED8] font-medium cursor-pointer", children: "Create an account" }), _jsx("button", { type: "button", onClick: () => { setAuthMode('forgot'); setAuthError(null); }, className: "hover:text-[#1D4ED8] cursor-pointer", children: "Forgot password?" })] })) : (_jsx("button", { type: "button", onClick: () => { setAuthMode('login'); setAuthError(null); }, className: "hover:text-[#1D4ED8] font-medium cursor-pointer", children: "Back to sign in" })) })] })] })] }));
    }
    const unreadCount = notifications.filter((n) => !n.read).length;
    return (_jsxs(_Fragment, {
        children: [_jsx(SeoHead, { title: "Customer Portal", canonicalPath: "/portal" }), _jsxs("div", {
            className: "max-w-[1200px] mx-auto px-5 md:px-8 py-10 md:py-14", children: [_jsxs("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm font-medium text-[#1D4ED8]", children: "Customer Portal" }), _jsxs("h1", { className: "text-3xl font-bold tracking-tight text-slate-900", children: ["Welcome, ", user.name] }), _jsxs("p", { className: "text-sm text-slate-500 mt-0.5", children: [user.email, " \u00B7 ", user.emailVerified ? 'Email verified' : 'Email verification pending'] })] }), _jsxs("div", { className: "flex items-center gap-3", children: [user.role === 'admin' && (_jsx(Link, { to: "/admin", children: _jsx(Button, { variant: "outline", size: "sm", children: "Open Admin Dashboard" }) })), _jsx(Link, { to: "/contact", children: _jsx(Button, { size: "sm", children: "New Quote Request" }) }), _jsxs(Button, { variant: "outline", size: "sm", onClick: handleLogout, children: [_jsx(LogOut, { className: "w-4 h-4" }), "Sign Out"] })] })] }), !user.emailVerified && (_jsxs("div", { className: "mt-6 bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4", children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsx(MailCheck, { className: "w-5 h-5 text-amber-700 shrink-0 mt-0.5" }), _jsxs("div", { className: "text-sm", children: [_jsx("p", { className: "font-semibold text-amber-900", children: "Verify your email address" }), _jsxs("p", { className: "text-amber-800 mt-0.5", children: ["Confirm ownership of ", user.email, " to keep notifications synchronized.", verifyPreview && (_jsxs("span", { className: "block mt-1 font-mono text-xs text-amber-950", children: ["Preview verification code: ", verifyPreview] }))] })] })] }), _jsxs("form", { onSubmit: handleVerifyEmail, className: "flex flex-wrap items-center gap-2 shrink-0", children: [!verifyPreview && (_jsx(Button, { variant: "outline", size: "sm", onClick: handleRequestVerify, disabled: busy, children: "Get Code" })), _jsx(Input, { placeholder: "Enter code", value: verifyCodeInput, onChange: (e) => setVerifyCodeInput(e.target.value), className: "h-9 w-40 text-xs font-mono", "aria-label": "Email verification code" }), _jsx(Button, { type: "submit", size: "sm", disabled: busy || !verifyCodeInput.trim(), children: "Verify" })] })] })), authError && (_jsx("div", { role: "alert", className: "mt-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700", children: authError })), authMessage && (_jsx("div", { className: "mt-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800", children: authMessage })), _jsx("div", {
                className: "mt-6 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit", role: "tablist", children: [
                    { id: 'overview', label: 'Overview', icon: FolderKanban },
                    { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: FileText },
                    { id: 'projects', label: `Projects (${projects.length})`, icon: CheckCircle2 },
                    { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
                    { id: 'profile', label: 'Profile', icon: User },
                ].map((item) => (_jsxs("button", { type: "button", role: "tab", "aria-selected": tab === item.id, onClick: () => setTab(item.id), className: `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${tab === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`, children: [_jsx(item.icon, { className: "w-4 h-4" }), item.label] }, item.id)))
            }), _jsx("div", { className: "mt-8", children: portalLoading ? (_jsx("div", { className: "h-32 bg-white border border-slate-200 rounded-xl animate-pulse" })) : tab === 'overview' ? (_jsxs("div", { className: "space-y-8", children: [_jsxs("div", { className: "grid sm:grid-cols-3 gap-5", children: [_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6", children: [_jsx("p", { className: "text-sm text-slate-500", children: "Submitted Enquiries" }), _jsx("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: enquiries.length })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6", children: [_jsx("p", { className: "text-sm text-slate-500", children: "Assigned Projects" }), _jsx("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: projects.length })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6", children: [_jsx("p", { className: "text-sm text-slate-500", children: "Unread Notifications" }), _jsx("p", { className: "mt-1 font-mono text-3xl font-medium text-slate-900 tabular-nums", children: unreadCount })] })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6", children: [_jsx("h2", { className: "text-lg font-semibold text-slate-900 mb-4", children: "Recent project updates" }), updates.length === 0 ? (_jsx("p", { className: "text-sm text-slate-600", children: "Project updates will appear here once our team begins your project milestones." })) : (_jsx("div", { className: "space-y-4", children: updates.slice(0, 5).map((upd) => (_jsxs("div", { className: "pb-4 border-b border-slate-100 last:border-b-0 last:pb-0", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("p", { className: "font-medium text-slate-900", children: upd.title }), _jsxs("span", { className: "text-xs font-mono text-slate-500 tabular-nums", children: [upd.stage, " \u00B7 ", upd.progressPercent, "%"] })] }), _jsx("p", { className: "mt-1 text-sm text-slate-600", children: upd.message }), _jsxs("p", { className: "mt-1 text-xs text-slate-400", children: [formatDate(upd.createdAt), " \u00B7 ", upd.authorName] })] }, upd.id))) }))] })] })) : tab === 'enquiries' ? (enquiries.length === 0 ? (_jsx(EmptyState, { title: "No enquiries yet", description: "Submit a quotation request using the same email address to track its status here.", action: _jsx(Link, { to: "/contact", children: _jsx(Button, { children: "Get a Quote" }) }) })) : (_jsx("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50/70", children: [_jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Reference" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Service" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Budget" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Status" }), _jsx("th", { className: "py-3 px-5 font-semibold text-slate-700", children: "Date" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: enquiries.map((e) => (_jsxs("tr", { className: "hover:bg-slate-50/60", children: [_jsx("td", { className: "py-3.5 px-5 font-mono text-xs text-slate-900 tabular-nums", children: e.reference }), _jsx("td", { className: "py-3.5 px-5 font-medium text-slate-900", children: e.service }), _jsx("td", { className: "py-3.5 px-5 text-slate-600 tabular-nums", children: e.budget }), _jsx("td", { className: "py-3.5 px-5", children: _jsx(StatusText, { status: e.status }) }), _jsx("td", { className: "py-3.5 px-5 text-xs text-slate-500 font-mono tabular-nums", children: formatDate(e.createdAt) })] }, e.id))) })] }) }) }))) : tab === 'projects' ? (projects.length === 0 ? (_jsx(EmptyState, { title: "No active projects assigned", description: "Once a quotation is approved, your project tracker and live milestones will appear here." })) : (_jsx("div", { className: "grid md:grid-cols-2 gap-6", children: projects.map((p) => (_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("h3", { className: "text-lg font-semibold text-slate-900", children: p.title }), _jsx("span", { className: "text-xs font-medium text-[#1D4ED8]", children: p.projectStage || 'In Progress' })] }), _jsx("p", { className: "mt-2 text-sm text-slate-600", children: p.summary }), _jsxs("div", { className: "mt-5", children: [_jsxs("div", { className: "flex justify-between text-xs text-slate-500 mb-1.5", children: [_jsx("span", { children: "Progress" }), _jsxs("span", { className: "font-mono tabular-nums", children: [p.progressPercent ?? 0, "%"] })] }), _jsx("div", { className: "h-2 bg-slate-100 rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-[#1D4ED8] rounded-full", style: { width: `${p.progressPercent ?? 0}%` } }) })] })] }, p.id))) }))) : tab === 'notifications' ? (_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: [_jsxs("div", { className: "px-6 py-4 border-b border-slate-100 flex items-center justify-between", children: [_jsx("h2", { className: "font-semibold text-slate-900", children: "Notifications" }), unreadCount > 0 && (_jsx(Button, { variant: "ghost", size: "sm", onClick: markAllRead, children: "Mark all read" }))] }), notifications.length === 0 ? (_jsx("p", { className: "p-6 text-sm text-slate-600", children: "You have no notifications right now." })) : (_jsx("ul", { className: "divide-y divide-slate-100", children: notifications.map((n) => (_jsxs("li", { className: `px-6 py-4 flex items-start justify-between gap-4 ${n.read ? '' : 'bg-blue-50/40'}`, children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-900", children: n.title }), _jsx("p", { className: "mt-0.5 text-sm text-slate-600", children: n.message }), _jsx("p", { className: "mt-1 text-xs text-slate-400 font-mono tabular-nums", children: formatDate(n.createdAt) })] }), !n.read && (_jsx(Button, { variant: "outline", size: "sm", onClick: () => markRead(n.id), children: "Mark read" }))] }, n.id))) }))] })) : (_jsxs("form", { onSubmit: handleSaveProfile, className: "max-w-lg bg-white border border-slate-200 rounded-xl p-6 space-y-4", children: [_jsx("h2", { className: "text-lg font-semibold text-slate-900", children: "Profile settings" }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prof-name", children: "Full name" }), _jsx(Input, { id: "prof-name", required: true, value: profileName, onChange: (e) => setProfileName(e.target.value) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prof-email", children: "Email" }), _jsx(Input, { id: "prof-email", value: user.email, disabled: true })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prof-company", children: "Company" }), _jsx(Input, { id: "prof-company", value: profileCompany, onChange: (e) => setProfileCompany(e.target.value) })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "prof-phone", children: "Phone" }), _jsx(Input, { id: "prof-phone", value: profilePhone, onChange: (e) => setProfilePhone(e.target.value) })] }), _jsxs("div", { className: "flex items-center gap-3 pt-2", children: [_jsx(Button, { type: "submit", disabled: busy, children: "Save Changes" }), profileSaved && _jsx("span", { className: "text-sm text-emerald-700 font-medium", children: "Profile saved." })] })] })) })]
        })]
    }));
}

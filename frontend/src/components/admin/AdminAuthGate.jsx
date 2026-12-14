import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, Input, Label } from '../ui/primitives.jsx';
export function AdminAuthGate() {
    const { adminConfigured, setupAdmin, login, user, logout } = useAuth();
    const [name, setName] = useState('Studio Administrator');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const isSetup = !adminConfigured;
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            if (isSetup) {
                await setupAdmin({ name, email, password });
            }
            else {
                const signedIn = await login(email, password);
                if (signedIn.role !== 'admin') {
                    setError('This account does not have administrator privileges.');
                }
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to authenticate.');
        }
        finally {
            setBusy(false);
        }
    };
    return (_jsx("div", { className: "min-h-[75vh] flex items-center justify-center px-5 py-16", children: _jsxs("div", { className: "w-full max-w-[440px]", children: [_jsxs("div", { className: "text-center mb-8", children: [_jsx("div", { className: "w-11 h-11 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center mx-auto mb-4", children: _jsx(Shield, { className: "w-5 h-5" }) }), _jsx("h1", { className: "text-2xl font-bold text-slate-900", children: isSetup ? 'Initial Admin Setup' : 'Admin Dashboard Sign In' }), _jsx("p", { className: "mt-2 text-sm text-slate-600", children: isSetup
                                ? 'No administrator account exists yet. Create the first admin credential to manage your website, enquiries, and customers. This form locks automatically once saved.'
                                : 'Sign in with your administrator email and password.' })] }), user && user.role !== 'admin' && (_jsxs("div", { className: "mb-4 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center justify-between gap-2", children: [_jsxs("span", { children: ["Signed in as customer (", user.email, ")."] }), _jsx("button", { type: "button", onClick: logout, className: "font-medium underline cursor-pointer", children: "Sign out" })] })), _jsxs("form", { onSubmit: handleSubmit, className: "bg-white border border-slate-200 rounded-xl p-6 space-y-4", children: [error && (_jsx("div", { role: "alert", className: "px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700", children: error })), isSetup && (_jsxs("div", { children: [_jsx(Label, { htmlFor: "admin-name", children: "Administrator name" }), _jsx(Input, { id: "admin-name", required: true, value: name, onChange: (e) => setName(e.target.value) })] })), _jsxs("div", { children: [_jsx(Label, { htmlFor: "admin-email", children: "Email address" }), _jsx(Input, { id: "admin-email", type: "email", required: true, value: email, onChange: (e) => setEmail(e.target.value), placeholder: "admin@youragency.com" })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "admin-password", children: "Password" }), _jsx(Input, { id: "admin-password", type: "password", required: true, minLength: isSetup ? 8 : 1, value: password, onChange: (e) => setPassword(e.target.value), placeholder: isSetup ? 'Minimum 8 characters' : 'Enter password' })] }), _jsx(Button, { type: "submit", className: "w-full", disabled: busy, children: busy ? 'Please wait...' : isSetup ? 'Claim Admin Account' : 'Sign In to Dashboard' }), _jsx("p", { className: "text-xs text-center text-slate-500 pt-2", children: _jsx(Link, { to: "/", className: "hover:text-[#1D4ED8]", children: "Return to public website" }) })] })] }) }));
}

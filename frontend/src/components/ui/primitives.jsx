import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn.js';
export const Button = React.forwardRef(({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants = {
        primary: 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] active:bg-[#1E3A8A] shadow-xs',
        secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200',
        outline: 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 hover:border-slate-400',
        ghost: 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
        danger: 'bg-red-600 text-white hover:bg-red-700',
    };
    const sizes = {
        sm: 'h-9 px-3.5 text-sm',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-[15px]',
    };
    return (_jsx("button", { ref: ref, type: type, className: cn('inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer', variants[variant], sizes[size], className), ...props }));
});
Button.displayName = 'Button';
export const Input = React.forwardRef(({ className, ...props }, ref) => (_jsx("input", { ref: ref, className: cn('w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500', className), ...props })));
Input.displayName = 'Input';
export const Textarea = React.forwardRef(({ className, ...props }, ref) => (_jsx("textarea", { ref: ref, className: cn('w-full min-h-[110px] px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 focus:outline-none disabled:bg-slate-50', className), ...props })));
Textarea.displayName = 'Textarea';
export const Select = React.forwardRef(({ className, ...props }, ref) => (_jsx("select", { ref: ref, className: cn('w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 focus:outline-none disabled:bg-slate-50', className), ...props })));
Select.displayName = 'Select';
export function Label({ className, ...props }) {
    return _jsx("label", { className: cn('block text-sm font-medium text-slate-800 mb-1.5', className), ...props });
}
export function Card({ className, children, ...props }) {
    return (_jsx("div", { className: cn('bg-white border border-slate-200/90 rounded-xl', className), ...props, children: children }));
}
export function SectionHeader({ eyebrow, title, description, align = 'left', action, }) {
    return (_jsxs("div", { className: cn('flex flex-col gap-4 mb-12', align === 'center' ? 'items-center text-center max-w-2xl mx-auto' : 'md:flex-row md:items-end md:justify-between'), children: [_jsxs("div", { className: cn(align === 'center' ? '' : 'max-w-2xl'), children: [eyebrow && (_jsx("p", { className: "text-sm font-medium text-[#1D4ED8] mb-2", children: eyebrow })), _jsx("h2", { className: "text-3xl md:text-[2.25rem] font-bold tracking-tight text-slate-900 leading-[1.15]", children: title }), description && (_jsx("p", { className: "mt-3 text-[16px] text-slate-600 leading-relaxed", children: description }))] }), action && _jsx("div", { className: "shrink-0", children: action })] }));
}
export function StatusText({ status }) {
    const colorMap = {
        New: 'text-[#1D4ED8]',
        Contacted: 'text-slate-700',
        'In Discussion': 'text-amber-700',
        'Proposal Sent': 'text-indigo-700',
        Converted: 'text-emerald-700',
        Closed: 'text-slate-500',
        Published: 'text-emerald-700',
        Draft: 'text-amber-700',
        Active: 'text-emerald-700',
        Inactive: 'text-slate-500',
    };
    return (_jsx("span", { className: cn('text-xs font-semibold whitespace-nowrap', colorMap[status] || 'text-slate-700'), children: status }));
}
export function EmptyState({ title, description, action, }) {
    return (_jsxs("div", { className: "py-14 px-6 text-center bg-white border border-dashed border-slate-300 rounded-xl", children: [_jsx("h3", { className: "text-lg font-semibold text-slate-900", children: title }), _jsx("p", { className: "mt-2 text-sm text-slate-600 max-w-md mx-auto", children: description }), action && _jsx("div", { className: "mt-6 flex justify-center", children: action })] }));
}
export function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl', }) {
    if (!open)
        return null;
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[2px]", role: "dialog", "aria-modal": "true", "aria-label": title, children: _jsxs("div", { className: cn('w-full bg-white rounded-xl border border-slate-200 shadow-xl max-h-[90vh] flex flex-col overflow-hidden', maxWidth), children: [_jsxs("div", { className: "flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0", children: [_jsx("h3", { className: "text-lg font-semibold text-slate-900", children: title }), _jsx("button", { type: "button", onClick: onClose, "aria-label": "Close modal", className: "p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsx("div", { className: "p-6 overflow-y-auto", children: children })] }) }));
}

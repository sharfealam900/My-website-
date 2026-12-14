import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState } from 'react';
import { Monitor } from 'lucide-react';
import { cn } from '../utils/cn.js';
export function SafeImage({ src, alt, className, fallbackTitle, loading = 'lazy', }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) {
        return (_jsxs("div", { className: cn('flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 text-slate-500 p-6 text-center', className), role: "img", "aria-label": alt, children: [_jsx(Monitor, { className: "w-7 h-7 text-slate-400", strokeWidth: 1.5 }), _jsx("span", { className: "text-sm font-medium text-slate-600 line-clamp-2", children: fallbackTitle || alt })] }));
    }
    return (_jsx("img", { src: src, alt: alt, loading: loading, referrerPolicy: "no-referrer", onError: () => setFailed(true), className: cn('object-cover', className) }));
}

import { jsx as _jsx } from "react/jsx-runtime";
import { Building2, Code2, Globe, Layers, LayoutTemplate, RefreshCw, Search, ShieldCheck, ShoppingBag, } from 'lucide-react';
export function ServiceIcon({ iconKey, className = 'w-5 h-5' }) {
    const icons = {
        Building2,
        ShoppingBag,
        Code2,
        LayoutTemplate,
        Globe,
        RefreshCw,
        Search,
        ShieldCheck,
        Layers,
    };
    const Icon = icons[iconKey] || Code2;
    return _jsx(Icon, { className: className, strokeWidth: 1.75 });
}

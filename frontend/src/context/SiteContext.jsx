import { jsx as _jsx } from "react/jsx-runtime";
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiRequest } from '../services/api.js';
const DEFAULT_STATS = {
    publishedProjects: 0,
    activeClients: 0,
    yearsOfExperience: 1,
    activeServices: 0,
    publishedArticles: 0,
};
const SiteContext = createContext(null);
export function SiteProvider({ children }) {
    const location = useLocation();
    const [settings, setSettings] = useState(null);
    const [stats, setStats] = useState(DEFAULT_STATS);
    const [services, setServices] = useState([]);
    const [projects, setProjects] = useState([]);
    const [pricingPlans, setPricingPlans] = useState([]);
    const [blogPosts, setBlogPosts] = useState([]);
    const [testimonials, setTestimonials] = useState([]);
    const [faqs, setFaqs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const refreshSite = useCallback(async () => {
        try {
            setError(null);
            const data = await apiRequest('/api/public/bootstrap');
            setSettings(data.settings);
            setStats(data.stats);
            setServices(data.services);
            setProjects(data.projects);
            setPricingPlans(data.pricingPlans);
            setBlogPosts(data.blogPosts);
            setTestimonials(data.testimonials);
            setFaqs(data.faqs);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to load website content.');
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        refreshSite();
    }, [refreshSite]);
    // Record real pageviews on navigation (exclude admin dashboard noise)
    useEffect(() => {
        if (location.pathname.startsWith('/admin'))
            return;
        apiRequest('/api/analytics/pageview', {
            method: 'POST',
            body: JSON.stringify({
                path: location.pathname,
                referrer: typeof document !== 'undefined' ? document.referrer : '',
            }),
        }).catch(() => {
            // Analytics is non-blocking
        });
    }, [location.pathname]);
    return (_jsx(SiteContext.Provider, { value: {
            settings,
            stats,
            services,
            projects,
            pricingPlans,
            blogPosts,
            testimonials,
            faqs,
            loading,
            error,
            refreshSite,
        }, children: children }));
}
export function useSite() {
    const ctx = useContext(SiteContext);
    if (!ctx)
        throw new Error('useSite must be used inside SiteProvider');
    return ctx;
}

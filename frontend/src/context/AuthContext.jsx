import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react';

import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshAuth = useCallback(async () => {
        try {
            const data = await apiRequest('/api/auth/me');
            setUser(data.user || null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshAuth();
    }, [refreshAuth]);

    const login = useCallback(async (email, password) => {
        const data = await apiRequest('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        setUser(data.user);
        return data.user;
    }, []);

    const register = useCallback(async (payload) => {
        const data = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
        });

        setUser(data.user);
        return data;
    }, []);

    const loginWithGoogle = useCallback(async (credential) => {
        if (!credential || typeof credential !== 'string') {
            throw new Error('Google credential is missing.');
        }

        const data = await apiRequest('/api/auth/google', {
            method: 'POST',
            body: JSON.stringify({ credential }),
        });

        setUser(data.user);
        return data.user;
    }, []);

    const logout = useCallback(async () => {
        await apiRequest('/api/auth/logout', {
            method: 'POST',
        });

        setUser(null);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                refreshAuth,
                login,
                register,
                loginWithGoogle,
                logout,
                setUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);

    if (!ctx) {
        throw new Error('useAuth must be used inside AuthProvider');
    }

    return ctx;
}

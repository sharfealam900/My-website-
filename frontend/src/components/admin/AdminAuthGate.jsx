
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, Input, Label } from '../ui/primitives.jsx';

export function AdminAuthGate() {
    const { login, user, logout } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError(null);
        setBusy(true);

        try {
            const signedIn = await login(email.trim(), password);

            if (signedIn.role !== 'admin') {
                await logout();

                setError(
                    'This account does not have administrator privileges.'
                );
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to authenticate.'
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="min-h-[75vh] flex items-center justify-center px-5 py-16">
            <div className="w-full max-w-[440px]">

                <div className="text-center mb-8">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center mx-auto mb-4">
                        <Shield className="w-5 h-5" />
                    </div>

                    <h1 className="text-2xl font-bold text-slate-900">
                        Admin Dashboard Sign In
                    </h1>

                    <p className="mt-2 text-sm text-slate-600">
                        Sign in with your administrator email and passcode.
                    </p>
                </div>

                {user && user.role !== 'admin' && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center justify-between gap-2">
                        <span>
                            Signed in as customer ({user.email}).
                        </span>

                        <button
                            type="button"
                            onClick={logout}
                            className="font-medium underline cursor-pointer"
                        >
                            Sign out
                        </button>
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                    {error && (
                        <div
                            role="alert"
                            className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
                        >
                            {error}
                        </div>
                    )}

                    <div>
                        <Label htmlFor="admin-email">
                            Administrator Email
                        </Label>

                        <Input
                            id="admin-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@youragency.com"
                            autoComplete="username"
                        />
                    </div>

                    <div>
                        <Label htmlFor="admin-password">
                            Admin Passcode
                        </Label>

                        <Input
                            id="admin-password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your admin passcode"
                            autoComplete="current-password"
                        />
                    </div>

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={busy}
                    >
                        {busy ? 'Please wait...' : 'Sign In to Dashboard'}
                    </Button>

                    <p className="text-xs text-center text-slate-500 pt-2">
                        <Link
                            to="/"
                            className="hover:text-[#1D4ED8]"
                        >
                            Return to public website
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    );
}

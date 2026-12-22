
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
    const [setupKey, setSetupKey] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const isSetup = !adminConfigured;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setBusy(true);

        try {
            if (isSetup) {
                await setupAdmin({
                    name,
                    email,
                    password,
                    setupKey,
                });
            } else {
                const signedIn = await login(email, password);

                if (signedIn.role !== 'admin') {
                    await logout();
                    setError(
                        'This account does not have administrator privileges.'
                    );
                }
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
                        {isSetup
                            ? 'Initial Admin Setup'
                            : 'Admin Dashboard Sign In'}
                    </h1>

                    <p className="mt-2 text-sm text-slate-600">
                        {isSetup
                            ? 'Create the first administrator account to manage your website.'
                            : 'Sign in with your administrator email and password.'}
                    </p>
                </div>

                {user && user.role !== 'admin' && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center justify-between gap-2">
                        <span>Signed in as customer ({user.email}).</span>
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

                    {isSetup && (
                        <>
                            <div>
                                <Label htmlFor="admin-name">
                                    Administrator name
                                </Label>
                                <Input
                                    id="admin-name"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            <div>
                                <Label htmlFor="admin-setup-key">
                                    Admin Setup Key
                                </Label>
                                <Input
                                    id="admin-setup-key"
                                    type="password"
                                    required
                                    value={setupKey}
                                    onChange={(e) => setSetupKey(e.target.value)}
                                    placeholder="Enter your backend setup key"
                                    autoComplete="off"
                                />
                            </div>
                        </>
                    )}

                    <div>
                        <Label htmlFor="admin-email">Email address</Label>
                        <Input
                            id="admin-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@youragency.com"
                        />
                    </div>

                    <div>
                        <Label htmlFor="admin-password">Password</Label>
                        <Input
                            id="admin-password"
                            type="password"
                            required
                            minLength={isSetup ? 8 : 1}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={
                                isSetup
                                    ? 'Minimum 8 characters'
                                    : 'Enter password'
                            }
                        />
                    </div>

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={busy}
                    >
                        {busy
                            ? 'Please wait...'
                            : isSetup
                                ? 'Claim Admin Account'
                                : 'Sign In to Dashboard'}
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

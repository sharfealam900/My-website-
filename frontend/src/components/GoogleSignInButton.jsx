import { useEffect, useRef } from 'react';

export default function GoogleSignInButton({ onSuccess, onError, disabled = false }) {
    const buttonRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        const renderGoogleButton = () => {
            if (cancelled || !buttonRef.current) return;

            const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

            if (!clientId) {
                onError?.('Google sign-in is not configured. Please use email and password.');
                return;
            }

            if (!window.google?.accounts?.id) return;

            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: (response) => {
                    if (response.credential) {
                        onSuccess(response.credential);
                    } else {
                        onError?.('Google sign-in did not return a credential.');
                    }
                },
            });

            buttonRef.current.innerHTML = '';

            window.google.accounts.id.renderButton(buttonRef.current, {
                theme: 'outline',
                size: 'large',
                shape: 'rectangular',
                text: 'continue_with',
                width: 360,
            });
        };

        renderGoogleButton();

        const interval = window.setInterval(() => {
            if (window.google?.accounts?.id) {
                renderGoogleButton();
                window.clearInterval(interval);
            }
        }, 300);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
        };
    }, [onSuccess, onError]);

    return (
        <div
            ref={buttonRef}
            className={disabled ? 'pointer-events-none opacity-50' : 'flex justify-center'}
        />
    );
}

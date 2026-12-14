export class ApiError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}
export async function apiRequest(path, options = {}) {
    const headers = new Headers(options.headers);
    if (!headers.has('X-Requested-With')) {
        headers.set('X-Requested-With', 'fetch');
    }
    if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(path, {
        ...options,
        headers,
        credentials: 'include',
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
        const message = typeof data === 'object' && data && 'error' in data
            ? String(data.error)
            : `Request failed (${res.status})`;
        throw new ApiError(message, res.status);
    }
    return data;
}

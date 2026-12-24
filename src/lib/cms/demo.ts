import 'server-only';

// These credentials are intentionally public when demo mode is enabled.
// Never use an owner account here.
export function demoCredentials() {
    if (process.env.ATHER_DEMO_MODE !== 'true') return null;
    const email = process.env.ATHER_DEMO_EMAIL?.trim();
    const password = process.env.ATHER_DEMO_PASSWORD;
    return email && password ? { email, password } : null;
}

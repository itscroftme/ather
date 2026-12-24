import { demoCredentials } from '@/lib/cms/demo';
import type { Metadata } from 'next';
import { createCmsServerClient, getAdminAccess } from '@/lib/cms/server';
import { LoginForm, LogoutButton } from './AdminAccessForm';
import styles from './admin.module.css';
import EditorWorkspace from './EditorWorkspace';
import { editorSnapshot } from './editor-data';
import { readConfigRows, configFromRows } from '@/lib/cms/published-config';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Administration', robots: { index: false, follow: false }, icons:{icon:'/ather-cms.svg'} };

export default async function AdminPage() {
    const client = await createCmsServerClient();
    const access = client ? await getAdminAccess(client) : null;
    const ready = access?.status === 'authorized' && client
        ? await readConfigRows(client)
        : null;
    const databaseReady = !!ready;
    if (access?.status === 'authorized' && databaseReady) {
        const published = configFromRows(ready);
        const accountInitials = (access.user.email?.split('@')[0] || 'Admin').split(/[._+\-\s]+/).filter(Boolean).map(part => part[0]).join('').slice(0,2).toUpperCase() || 'A';
        return <EditorWorkspace data={editorSnapshot(published.settings,published.colors,published.pages,published.store,published.addonConfig)} accountInitials={accountInitials}/>;
    }
    return <main className={styles.shell}>
        <section className={styles.card}>
            {!client ? <>
                <h1>Connect Supabase</h1>
                <p>Connect your database to use Ather CMS.</p>
                <ol className={styles.steps}>
                    <li>Create a Supabase project and an administrator Auth user.</li>
                    <li>Set your admin email in <code>supabase/setup.sql</code> and run it in the SQL Editor.</li>
                    <li>Add your project URL and publishable key to <code>.env.local</code>, then restart.</li>
                </ol>
            </> : access?.status === 'authorized' ? <>
                <h1>Database setup incomplete</h1>
                <p>Run <code>supabase/setup.sql</code> in your Supabase SQL Editor.</p>
                <LogoutButton/>
            </> : access?.status === 'forbidden' || access?.status === 'database-error' ? <>
                <h1>{access.status === 'forbidden' ? 'Access not granted' : 'Database setup required'}</h1>
                <p>{access.status === 'forbidden' ? 'This account is not on the administrator allowlist.' : 'Run the Supabase SQL installer.'}</p>
                <LogoutButton/>
            </> : <>
                <h1>Sign in to Ather</h1>
                <p>Enter your administrator account to continue.</p>
                <LoginForm demo={demoCredentials() ?? undefined}/>
            </>}
        </section>
    </main>;
}

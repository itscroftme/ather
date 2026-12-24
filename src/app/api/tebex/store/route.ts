import {catalogUnavailable} from '@/lib/tebex/unavailable';
import { NextResponse } from 'next/server';
import { getPublishedConfig } from '@/lib/cms/published-config';
import { getGeyserDisplayUsername, inferStorePlayerEdition, normalizeMinecraftMode, } from '@/lib/minecraft/identity';
import { getTebexServerClient } from '@/lib/tebex/client';
export async function GET() {
    try {
        const { settings } = await getPublishedConfig();
        const minecraftMode = normalizeMinecraftMode(settings.minecraftMode);
        const client = getTebexServerClient();
        const webstore = await client.getWebstore();
        const sidebar = await client.getSidebar();
        const recentPaymentsModule = sidebar.find((module) => module.type === 'recent_payments');
        const recentPayments = recentPaymentsModule?.type === 'recent_payments' &&
            recentPaymentsModule.data
            ? recentPaymentsModule.data.payments.map((payment, index) => {
                const runtimePayment = payment as typeof payment & {
                    avatar_url?: string;
                };
                const usernameId = payment.username_id != null
                    ? String(payment.username_id)
                    : '';
                const edition = inferStorePlayerEdition(minecraftMode, payment.username, usernameId, settings.geyserPrefix);
                const avatarUsername = minecraftMode === 'geyser' && edition === 'bedrock'
                    ? getGeyserDisplayUsername(payment.username, settings.geyserPrefix)
                    : payment.username;
                return {
                    id: index,
                    username: payment.username,
                    username_id: usernameId,
                    edition,
                    avatar_username: avatarUsername,
                    avatar_url: runtimePayment.avatar_url,
                    package_name: typeof payment.package?.name === 'string' ? payment.package.name.trim().slice(0, 160) : null,
                };
            })
            : null;
        const topCustomerModule = sidebar.find((module) => module.type === 'top_customer');
        const topCustomer = topCustomerModule?.type === 'top_customer' &&
            topCustomerModule.data
            ? (() => {
                const runtimeCustomer = topCustomerModule.data as typeof topCustomerModule.data & {
                    avatar_url?: string;
                };
                const usernameId = topCustomerModule.data.username_id != null
                    ? String(topCustomerModule.data.username_id)
                    : '';
                const edition = inferStorePlayerEdition(minecraftMode, topCustomerModule.data.username, usernameId, settings.geyserPrefix);
                const avatarUsername = minecraftMode === 'geyser' && edition === 'bedrock'
                    ? getGeyserDisplayUsername(topCustomerModule.data.username, settings.geyserPrefix)
                    : topCustomerModule.data.username;
                return {
                    username: topCustomerModule.data.username,
                    username_id: usernameId,
                    edition,
                    avatar_username: avatarUsername,
                    avatar_url: runtimeCustomer.avatar_url,
                    total: topCustomerModule.data.total ?? 0,
                    currency: webstore.currency ?? null,
                };
            })()
            : null;
        const communityGoalModule = sidebar.find((module) => module.type === 'community_goal');
        const communityGoal = communityGoalModule?.type === 'community_goal' &&
            communityGoalModule.data
            ? (() => {
                const runtimeGoal = communityGoalModule.data as typeof communityGoalModule.data & {
                    target?: number;
                    total_payments?: number;
                };
                return {
                    header: communityGoalModule.data.header,
                    bar_style: communityGoalModule.data.bar_style,
                    bar_animated: communityGoalModule.data.bar_animated,
                    percentage: communityGoalModule.data.percentage,
                    target: runtimeGoal.target ?? 0,
                    total_payments: runtimeGoal.total_payments ?? 0,
                    currency: webstore.currency ?? null,
                };
            })()
            : null;
        return NextResponse.json({
            success: true,
            data: {
                webstore: {
                    id: webstore.id,
                    name: webstore.name,
                    description: webstore.description,
                    webstore_url: webstore.webstore_url,
                    currency: webstore.currency,
                    lang: webstore.lang,
                    logo: webstore.logo,
                    platform_type: webstore.platform_type,
                    disabled: webstore.disabled,
                    supports_usernames: webstore.supports_usernames,
                    supports_gifting: webstore.supports_gifting,
                },
                recentPayments,
                topCustomer,
                communityGoal,
            },
        });
    }
    catch {
        console.warn('[Ather] Tebex store information unavailable');
        return catalogUnavailable();
    }
}

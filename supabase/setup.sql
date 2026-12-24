-- Ather CMS installer. Run as the project owner in Supabase SQL Editor.
-- Create the administrator in Authentication > Users first.
-- Replace the email on the line below, then run this ENTIRE file.
begin;

create table if not exists public.ather_admins (
    user_id uuid primary key references auth.users(id) on delete cascade,
    created_at timestamptz not null default now()
);

do $owner$
declare
    owner_email text := 'REPLACE_WITH_YOUR_ADMIN_EMAIL';
    owner_id uuid;
begin
    select id into owner_id from auth.users where lower(email) = lower(trim(owner_email));
    if owner_id is null then
        raise exception 'Create the admin Auth user and replace owner_email in setup.sql before running.';
    end if;
    insert into public.ather_admins (user_id) values (owner_id)
    on conflict (user_id) do nothing;
end
$owner$;

-- Public configuration ONLY. Never store API keys or passwords here.
create table if not exists public.ather_settings (
    key text primary key,
    value jsonb not null check (jsonb_typeof(value) = 'object')
);

create table if not exists public.ather_news (
    slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title text not null,
    description text not null default '',
    content text not null default '',
    image text not null default '',
    published boolean not null default false,
    published_at date not null default current_date
);

alter table public.ather_admins enable row level security;
alter table public.ather_settings enable row level security;
alter table public.ather_news enable row level security;

revoke all on public.ather_admins, public.ather_settings, public.ather_news from public, anon, authenticated;
grant select on public.ather_admins to authenticated;
grant select on public.ather_settings, public.ather_news to anon, authenticated;
grant insert, update, delete on public.ather_settings, public.ather_news to authenticated;

drop policy if exists ather_read_own_admin on public.ather_admins;
create policy ather_read_own_admin on public.ather_admins
    for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists ather_read_public_settings on public.ather_settings;
create policy ather_read_public_settings on public.ather_settings
    for select to anon, authenticated using (true);

drop policy if exists ather_manage_settings on public.ather_settings;
create policy ather_manage_settings on public.ather_settings
    for all to authenticated
    using (exists (select 1 from public.ather_admins where user_id = (select auth.uid())))
    with check (exists (select 1 from public.ather_admins where user_id = (select auth.uid())));

drop policy if exists ather_read_published_news on public.ather_news;
create policy ather_read_published_news on public.ather_news
    for select to anon, authenticated using (published and published_at <= current_date);

drop policy if exists ather_manage_news on public.ather_news;
create policy ather_manage_news on public.ather_news
    for all to authenticated
    using (exists (select 1 from public.ather_admins where user_id = (select auth.uid())))
    with check (exists (select 1 from public.ather_admins where user_id = (select auth.uid())));

-- Direct image uploads: public images, administrators write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ather-media', 'ather-media', true, 10485760, array['image/png','image/jpeg','image/webp','image/gif','image/avif'])
on conflict (id) do nothing;

drop policy if exists ather_media_admin_read on storage.objects;
create policy ather_media_admin_read on storage.objects
    for select to authenticated
    using (bucket_id = 'ather-media' and exists (select 1 from public.ather_admins where user_id = (select auth.uid())));
drop policy if exists ather_media_admin_insert on storage.objects;
create policy ather_media_admin_insert on storage.objects
    for insert to authenticated
    with check (bucket_id = 'ather-media' and exists (select 1 from public.ather_admins where user_id = (select auth.uid())));
drop policy if exists ather_media_admin_update on storage.objects;
create policy ather_media_admin_update on storage.objects
    for update to authenticated
    using (bucket_id = 'ather-media' and exists (select 1 from public.ather_admins where user_id = (select auth.uid())))
    with check (bucket_id = 'ather-media' and exists (select 1 from public.ather_admins where user_id = (select auth.uid())));
drop policy if exists ather_media_admin_delete on storage.objects;
create policy ather_media_admin_delete on storage.objects
    for delete to authenticated
    using (bucket_id = 'ather-media' and exists (select 1 from public.ather_admins where user_id = (select auth.uid())));

-- Initial content. A rerun never overwrites content edited by the owner.
insert into public.ather_settings (key, value) values
    ('addons', '{"staff":true,"faq":true,"news":true,"ranksTable":false}'::jsonb),
    ('announcement', '{"enabled":false,"websiteEnabled":false,"title":"Welcome to the official store","description":"","endsAt":"","button":{"enabled":false,"text":"Explore packages","href":"/store"}}'::jsonb),
    ('faq', '{"title":"Frequently Asked Questions","description":"Find answers to common questions about our store and community.","groups":[{"title":"Store & purchases","questions":[{"question":"How do I purchase a package?","answer":"Choose a package in the store, enter your Minecraft username if requested, add the package to your cart and complete the Tebex checkout."},{"question":"When will my package be delivered?","answer":"Delivery depends on the package and the server configuration. Check the package description for details. If you experience a delivery issue, contact the server team with your transaction reference."},{"question":"Which payment methods are supported?","answer":"The available payment methods are shown at Tebex checkout and may vary depending on your location."},{"question":"Where can I get payment or refund support?","answer":"For payment or refund questions, contact Tebex customer support at tebex.io/support-customer with your transaction reference. For in-game delivery questions, contact the server team."}]},{"title":"Server & community","questions":[{"question":"How do I join the server?","answer":"Use the server IP displayed in the website hero and connect from a supported Minecraft edition."},{"question":"Can I buy a package for another player?","answer":"If gifting is enabled for a package, use the gift button and enter the recipient’s correct Minecraft username."},{"question":"Where can I read the server rules?","answer":"Visit the Rules page to learn the community guidelines before playing."},{"question":"How do I contact the server team?","answer":"Use the server’s official community links or contact details provided by the server owner."}]}]}'::jsonb),
    ('gifting', '{"enabled":true}'::jsonb),
    ('home', '{"title":"Welcome to Ather","description":"Welcome to our Minecraft community! Explore the website to find server rules, voting links and community news. Visit the store for available ranks, keys and other packages.\n\nConnect using the server address above and join our Discord to meet the community."}'::jsonb),
    ('navigation', '{"staff":true}'::jsonb),
    ('news', '{"title":"Server news","description":"Announcements and updates from our community."}'::jsonb),
    ('ranksTable', '{"categories":{}}'::jsonb),
    ('rules', '{"categories":[{"id":"server","title":"Server Rules","rules":[{"id":"1","title":"No Cheating","description":"Any use of unauthorised modifications, hacks, or exploits is strictly prohibited."},{"id":"2","title":"Respect Others","description":"Treat all players and staff with respect. Harassment, discrimination, or hate speech will not be tolerated."},{"id":"3","title":"No Griefing","description":"Do not destroy, steal, or alter another player''s builds or belongings without permission."},{"id":"4","title":"No Advertising","description":"Advertising other servers or services is not allowed."},{"id":"5","title":"Keep Chat Appropriate","description":"Avoid spamming, excessive swearing, or inappropriate content in chat."}]},{"id":"discord","title":"Discord Rules","rules":[{"id":"1","title":"Follow Discord TOS","description":"All members must adhere to Discord''s Terms of Service and Community Guidelines."},{"id":"2","title":"No Spamming","description":"Avoid sending repeated messages, emojis, or links."},{"id":"3","title":"Respect Privacy","description":"Do not share personal information of yourself or others."},{"id":"4","title":"No NSFW Content","description":"Sharing NSFW or inappropriate content is strictly forbidden."}]}],"title":"Rules"}'::jsonb),
    ('settings', '{"siteName":"Ather","siteDescription":"Minecraft community website and official store.","serverIp":"play.athermc.net","discordUrl":"https://discord.com/invite/pxFuksFQdX","logo":"/images/frost-smp-logo.webp","favicon":"/ather-icon.svg","storeHeroBackground":"","showVoteLink":true,"showRulesLink":true,"showTopCustomers":true,"showRecentPayments":true,"showCommunityGoal":true,"minecraftMode":"geyser","geyserPrefix":".","featuredPackageIds":[],"supportUrl":"","heroImagePosition":"center","heroImageOpacity":0.85,"categoryIcons":{},"showFeaturedPackages":true,"featuredTitle":"Featured packages","featuredLimit":4,"showStoreDescription":true,"recentPaymentsLimit":12,"showGiftCardInput":true,"showCreatorCodeInput":true,"showCouponInput":true}'::jsonb),
    ('staff', '{"title":"Staff Team","description":"Meet the team behind our Minecraft community. Demo staff shown for preview.","groups":[{"title":"Owners","role":"Owner","color":"#C62828","members":["DemoOwner"],"id":"staff-1"},{"title":"Admins","role":"Admin","color":"#8756C4","members":["DemoAdmin","DemoAdmin2"],"id":"staff-2"},{"title":"Moderators","role":"Moderator","color":"#007FAE","members":["DemoMod","DemoMod2"],"id":"staff-3"},{"title":"Helpers","role":"Helper","color":"#237A52","members":["DemoHelper","DemoHelper2"],"id":"staff-4"}]}'::jsonb),
    ('theme', '{"colors":{"primary":"#48BCEE","primaryDepth":"#218CBF","background":"#101215","surface":"#191C21","productCard":"#22262D","border":"#30353D","heading":"#F4F7FA","text":"#BEC6D1","muted":"#89929F"}}'::jsonb),
    ('vote', '{"voteLinks":[{"id":"minecraft-server-list","siteName":"Minecraft Server List","url":"https://minecraft-server-list.com/"},{"id":"minecraft-mp","siteName":"Minecraft Multiplayer","url":"https://minecraft-mp.com/"},{"id":"topg","siteName":"TopG","url":"https://topg.org/minecraft-servers"},{"id":"topminecraftservers","siteName":"Top Minecraft Servers","url":"https://topminecraftservers.org/"},{"id":"minecraftservers-org","siteName":"MinecraftServers.org","url":"https://minecraftservers.org/"},{"id":"planetminecraft","siteName":"Planet Minecraft","url":"https://www.planetminecraft.com/servers/"}],"rewardDescription":"Support our server by voting on the websites below.","title":"Vote for us","configured":true}'::jsonb)
on conflict (key) do nothing;

insert into public.ather_news (slug, title, description, content, image, published, published_at) values
    ('server-information', 'Finding server information', 'Where to find the rules, voting links and community information.', 'The home page is the central place for server information. Use the server address in the hero to connect, and check the rules page for the community guidelines.

The news page will be used for important updates. Check back whenever you want to see the latest published announcements.', '', true, '2026-12-17'::date),
    ('store-guide', 'Using the store', 'A quick introduction to browsing packages and managing your cart.', 'Open the store from the website navigation to see available categories and packages. Prices and availability are loaded from our Tebex store.

Sign in with your Minecraft account before purchasing. Make sure your username and edition are correct. If gifting is available for a package, you can select the gift button to choose a recipient.

Review your cart and complete your payment through Tebex.', '', true, '2026-12-16'::date),
    ('welcome', 'Welcome to our community', 'Find everything you need to get started on our website.', 'Welcome to our community! Our website brings together the information you need to play and stay connected.

Check the rules before joining the server, and visit the voting page to find the available voting links. If you want to browse packages, the dedicated store is accessible directly from the navigation.

You can return to the main website from the store at any time.', '', true, '2026-12-18'::date)
on conflict (slug) do nothing;

commit;

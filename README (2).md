# Online Market (EswaTrade)

A mobile marketplace for Eswatini: posts, swipe feed, shop with cart, chat and admin.

## Built with
Plain HTML, CSS and JavaScript in `public/`, served by Next.js on Vercel. Data, logins and photos are in Supabase (project `eswatrade`).

## Files
| File | What it does |
|---|---|
| next.config.ts | Shows public/index.html as the home page |
| public/index.html | Header, menu and script list |
| public/style.css | Colours and layout |
| public/config.js | Supabase address and public key |
| public/core.js | Shared helpers |
| public/home.js | Home page and safety tips |
| public/feed.js | Full-screen swipe feed |
| public/shop.js | Shop, cart, search and post details |
| public/chat.js | Chat list and messages |
| public/account.js | Login, dashboard, posting, saved items, profiles |
| public/admin.js | Admin panel |
| public/boot.js | Page switching and startup |
| public/logo.jpg | Logo |
| database.sql | Backup of the database setup |

Keep the existing Next.js files (package.json, package-lock.json, app/, tsconfig.json and the config files).

## Deploy
1. Upload the files to GitHub, keeping the same folders. Vercel redeploys by itself.
2. Supabase > Authentication > URL Configuration: set Site URL to your Vercel link.
3. For testing, turn off "Confirm email" in the email provider settings. Before launch, connect an email service and turn it back on.

The database is already set up. Run `database.sql` only on a new, empty Supabase project.

## Make yourself admin
Sign up in the app, then run this in the Supabase SQL Editor with your email:

```sql
update profiles set role='admin' where id=(select id from auth.users where email='you@example.com');
```

## Rules
- Each user can have 5 active posts. Posts expire after 30 days and can be renewed.
- Up to 5 photos per post.
- Admins can remove posts, and verify or ban users. Admins cannot be banned.
- Buyers pay sellers directly. The app takes no payments.

## Keys
The key in config.js is public by design; database rules protect the data. Never add a secret or service_role key.

## Not built yet
Video posts, online payments, notifications, groups and job applications.

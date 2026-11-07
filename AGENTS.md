<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Treat quotes and tongue twisters as one shared race-content pool so shuffle and replay randomize across both sources; this keeps content selection consistent.
- Keep the party-game presentation in global semantic tokens and game button variants; race and password logic remain independent of visual styling.
- Site gate accepts either the encrypted session cookie or a signed token in the x-site-gate header (stored in localStorage, sent by function middleware); "/" uses ssr:false so its gate check runs client-side — embedded iframe previews often block cookies.
- Multiplayer uses Supabase Realtime only (lobby presence + per-room broadcast, no DB tables); the longest-waiting lobby player hosts and broadcasts the match — avoids server state on stateless workers.
- Public matchmaking owns local simulated arrivals and bot progress in the same match shape as human races; cancel timers and invalidate pending work per search, prefer synchronized real presence before committing, and never add bots to invite rooms — keeps fallback consistent without server state.
- Terms and Privacy are public routes (no gate loader) sharing src/components/LegalPage.tsx; every page renders src/components/SiteFooter.tsx, including the password screen, so legal info stays reachable before the password.
- Blog listing and articles are public file routes sharing BlogLayout and static article content; this keeps footer-linked reading accessible without the race password or server state.

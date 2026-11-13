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
- Keep the party-game presentation in global semantic tokens and game button variants; race logic remains independent of visual styling.
- The site is public without shared-password checks; the legacy /unlock URL redirects to / and Deepgram only returns temporary tokens to keep the master key private.
- Multiplayer uses Supabase Realtime only (lobby presence + per-room broadcast, no DB tables); the longest-waiting lobby player hosts and broadcasts the match — avoids server state on stateless workers.
- Public matchmaking owns local simulated arrivals and bot progress in the same match shape as human races; cancel timers and invalidate pending work per search, prefer synchronized real presence before committing, and never add bots to invite rooms — keeps fallback consistent without server state.
- Terms and Privacy are public routes sharing src/components/LegalPage.tsx; every content page renders src/components/SiteFooter.tsx so legal info stays reachable.
- Blog listing and articles are public file routes sharing BlogLayout and static article content; this keeps footer-linked reading accessible without server state.
- After-race word and full-text pronunciation share a same-origin public audio proxy with bounded input and the server-held Deepgram key; browser audio cancels on selection changes, stop, or race exit to prevent overlap and keep credentials private.
- Account identity uses a single root auth subscriber and a protected profile route; racing remains public so guests can continue playing.
- Profiles are created by an auth signup trigger; private completed race results reference profiles with cascade deletion, owner-scoped RLS, and per-user race-key deduplication to keep history private and avoid duplicate saves.
- Account reads, profile updates, and race saving use authenticated server functions; only self-account deletion uses an admin client inside the verified handler, and statistics are personal client-reported results rather than verified leaderboard scores.

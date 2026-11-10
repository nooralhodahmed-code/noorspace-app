# Skool Clone â€” Full Spec (observed 2026-11-06, logged-in)

Source inspected live: `skool.com` in dark theme, account member of 3 groups.
Rule: **clone structure, layout, states, and behavior 1:1**. No invented features. Localize copy to Arabic + RTL mirror; do not copy Skool assets/branding.

---

## 1. Global route map (exact)

| Route | Page |
|---|---|
| `/discovery` | Global discovery (logged-out home is a marketing page) |
| `/-/feed` | Global feed (aggregated posts from all joined groups) |
| `/chat?ch=<id>&clr=<id>` | Chat panel (modal over current page) |
| `/@<handle>` | Public user profile |
| `/@<handle>?t=posts\|followers\|following` | Profile tabs |
| `/settings?t=account` | User settings (`Communities, Profile, Affiliates, Payouts, Account, Notifications, Chat, Payment methods, Payment history, Theme`) |
| `/signup` | "Create your community" landing + CTA |
| `/<group>` | Group â†’ Community (feed) |
| `/<group>/classroom` | Classroom grid |
| `/<group>/classroom/<courseId>?md=<moduleId>` | Lesson player |
| `/<group>/calendar` | Calendar |
| `/<group>/-/members` | Members (`?t=admin`, `?t=online`) |
| `/<group>/-/map?is=1` | Member map |
| `/<group>/-/leaderboards` | Leaderboards |
| `/<group>/-/search?q=` | Search (`Community / Classroom / Members` tabs) - **not built; header search is an inert placeholder until launch** |
| `/<group>/about` | About |
| `/<group>/plans` | Change plan |
| `/<group>/<post-slug>` | Post detail (modal over feed, URL changes) |

Not routes (overlays): notifications drawer, chats drawer, group **Settings** drawer (Invite / Notifications / Membership), user menu.

---

## 2. Global shell

### 2.1 Top bar â€” 56px, sticky
- Left: logo link. Logged-in group context: group avatar (44Ã—44, rounded square) + group name (20px/700) + `chevrons-up-down` switcher button.
- Switcher dropdown: `Global feed`, `Discover communities`, `Create a community`, then the user's groups (avatar + name), scrollable.
- Center: search field (max ~660px, 44px tall, radius 12px, magnifier icon), placeholder `Search` / `Search members` per page.
- Right: chat bubble icon (opens Chats drawer), bell + red badge count (Notifications drawer), avatar 32px (user menu).
- Discovery/home variant: `skool` wordmark + switcher; no group tabs.
- Group variant: second row = tabs, 56px: `Community Â· Classroom Â· Calendar Â· Members Â· Map Â· Leaderboards Â· About`; active tab = white text + 3px underline flush with the bar bottom; inactive = 60% white.
- Mobile: same header, tabs horizontally scrollable in their own row. **Note: Skool web keeps a min-width (~575px at 390px viewport) â†’ horizontal page scroll. It is not fully responsive on web.**

### 2.2 Right group sidebar (Community, Members, Search, About)
Width ~300px, 36â€“40px gap from main column.
1. Cover image card (16:9, radius 12, no padding).
2. Group name (24px/700), `skool.com/<slug>` (14px, muted), description (17px, 2â€“3 lines).
3. Link list â€” each row: link icon + label (uppercase-ish styling), 3 rows typical.
4. Stats row: `479.8k Members | 1.4k Online | 16 Admins` â€” 3 equal columns, vertical separators, value 22px/700, label 13px muted.
5. Admin avatar strip: 8 avatars (36px, overlapping -8px) â†’ click opens members?t=admin.
6. `SETTINGS` button â€” full width, 44px, 1px border, uppercase 13px letter-spaced; opens group Settings drawer.
Footer: `Powered by` + logo.

### 2.3 Drawers / modals
- **Notifications**: right drawer ~880px, header `Notifications` + `Mark all as read` + `All` filter; rows: avatar with tiny community badge, `Name â™¦ (following) new post â€¢ 1d`, 1-line preview with emoji, unread blue dot on the right.
- **Chats**: right drawer, header `Chats` + `All` dropdown; `Search users` input; rows: avatar 56, name + date, 1-line preview.
- **Chat conversation**: centered floating panel ~1080Ã—820, header (avatar, name, `@handle`, `active 16h ago (3:41am in Auckland)`, expand / `â€¦` / `X`), body: date divider, context card (`You and X know each other from [group]`), message card (author name + time top-right, body with blue links), scrollbar; composer: input, paperclip, emoji, `GIF`.
- **Post detail**: full-screen modal, circular close button top-left outside panel; author row + follow bell + `â€¦`; title 30px; body 18px; media; footer `ðŸ‘ Like | 181` and `84 comments`; `Jump to latest comment` floating pill; comments below.
- **Group settings**: right drawer, tabs `Invite / Notifications / Membership`.
  - Invite: labeled invite URL input + `Copy`.
  - Notifications: `Nate Herk FOLLOWING`, toggles `Weekly digest email`, `Daily notifications email`, `Admin broadcast email`, `Event reminder email`, `Chat â€” Members can message you ON`.
  - Membership: "You've been a group member since <date>.", `Change plan` â†’ `/<group>/plans`, `Leave group`.

---

## 3. Page specs

### 3.1 Community (feed)
- Content column ~660â€“720px + sidebar; page bg app-level dark, cards #2A2A2A radius 12, 1px subtle border.
- **Composer card**: avatar 48 + `Write something` placeholder (18px, muted), 64px tall.
- **Event banner**: centered `ðŸ“… ðŸ”’ <Event title> is happening in N days`.
- **Category pills**: `All` (active = white bg/black text), category names with emoji, `More...`, filter icon circle.
- **Post card**:
  - Pinned: gold-tinted border + `ðŸ“Œ Pinned` top-right.
  - Author avatar 48 with level badge (dark circle, bottom-right, number).
  - Name (19px/700) + level gem emoji; meta `1d â€¢ Category ðŸ“š`.
  - Title (22â€“24px/700, 1 line clamp on feed), body (18px, 3 lines clamp).
  - Right media thumbnail 190Ã—190 (radius 12) with play overlay if video.
  - Footer: thumbs-up icon + count, comment icon + count, up to 5 commenter avatars, `New comment 3m ago` link.
- **Pagination**: `Previous 1 2 3 4 5 â€¦ 895 Next` + `1-30 of 26,842`.
- **Posting gate**: at Level 1, clicking composer shows: `Posting unlocks at Level 2 â€” You need 5 points to post in this communityâ€¦ 5 points unlocks posts.` + button `Check level on leaderboards`.
- Empty/loading states: skeleton cards; no-data copy.

### 3.2 Global feed `/-/feed`
- Top bar = `skool` logo + switcher (no group tabs). Content: two community avatars at top, then single-column post cards (same card as feed) with the group name chip in the meta row. No composer, no sidebar, no category pills. Infinite/paginated list.

### 3.3 Discovery `/discovery`
- Hero: `Discover communities` (44px/700), subline `or create your own` (link).
- Search: full-width 64px field, radius 12.
- Category chips row (Trending active = filled), `More...`, `Filter` button.
- 3-column grid of cards: cover 16:9, avatar + name at bottom, description 2 lines, stats line: ðŸ‘¥ members, â­ `4.9 (137)`, price (`$9/month`, `$599`, or free).
- Auth state: logged-out shows `Log In`; logged-in hides marketing chrome.

### 3.4 Classroom grid
- 3-column grid, gap ~32px. Card: 16:9 thumbnail, title 26px/700, description 2â€“3 lines, bottom progress bar (green when 100%, else grey) with `%` label inside.
- Locked course: `Unlock at Level 3` label instead of progress; `Private Course` badge.
- Pagination `Previous 1 Next` + `1-17 of 17`.

### 3.5 Lesson player `/classroom/<courseId>?md=<moduleId>`
- Two columns: left rail 320px, right content card.
- Left: course title (26px), progress bar + `%`, module list rows (title + emoji + green check if complete); active row = yellow pill (`#F5D97B`, black text) with chevron.
- Right: lesson title 36px/700 + circular completed toggle (green check); media player (Vimeo/Loom/Bunny iframe) with custom overlay (play, speed 1.2x, time); optional embedded post card below (author, meta, title, body, counts).
- `Mark as incomplete` button when done.

### 3.6 Calendar
- Full-width card. Header: `Today` pill (left), `â€¹ November 2026 â€º` centered + timezone link under it (`4:38pm Cairo time` â†’ `/settings?t=account`), right view switch (list | month) as a segmented control.
- 7-column grid Monâ†’Sun, bordered cells ~250px tall, day number top-left, today = red filled circle.
- Event chip: blue text `5pm - ðŸ”’ Q&A w/ Nate`.
- Event click â†’ event modal (title, time, RSVP, join link, description).

### 3.7 Members
- Header pills: `Members 479787`, `Admins 16`, `Online 1465` (active pill filled), right `INVITE` (yellow).
- List (single column, rows in one card, dividers): avatar 80 with level badge, name + crown emoji for admins, `@handle`, right `CHAT` outlined button; bio; `â— Online now` (green); `ðŸ“… Joined Nov 19, 2024`; `ðŸ“ Sacramento, CA`.
- Search field in top bar is contextual (`Search members`).

### 3.8 Map
- Full-bleed Google Map directly below tabs (no page padding), light map style.
- Clusters = dark circles with counts, individual = white pin.
- Controls: zoom +/âˆ’, locate, top-right; privacy toast bottom-left `Pins are off by 10+ miles for privacy` + close.
- Click cluster â†’ zoom; click pin â†’ member card.

### 3.9 Leaderboards
- One large card: left third = avatar 300px with level badge, name 30px, `Level 1 - AI Explorer ðŸ› ï¸` (blue), `5 points to level up` + `?`.
- Right two-thirds = 2-column Ã— 5 rows level list: numbered first level (gold circle) then lock icons; `Level N - <custom name> <emoji>`, `Unlock <benefit>` in blue, `X% of members`.
- `Last updated: Nov 6th 2026 4:34pm`.
- Below: 3 cards side by side, horizontally scrollable: `Leaderboard (7-day)`, `(30-day)`, `(all-time)`; rows rank + avatar + name (+ ðŸ”¥) + `+622` / total.

### 3.10 Search
- Tabs with counts: `Community 1000 Â· Classroom 90 Â· Members 27305` (active underline).
- Community results: post cards with query highlighted yellow (`<mark>`), nested comment result card inset/darker, poll badge `POLL Â· 33 members have voted`, emoji reaction in avatar strip; same footer counts.
- Members tab: member rows; Classroom tab: lesson/course rows.
- Search input keeps the query + clear (X) button.

### 3.11 About
- Main card: group name (34px), cover image large, description rich text (links, headings, emoji), gallery grid 4 columns, `Privacy and terms` footer.
- Meta shown near header: `Public Â· 479.8k members Â· Free Â· By <owner> ðŸ’Ž`.
- Same right sidebar.

### 3.12 Plans
- Full-screen page with minimal header (group avatar + name, X close).
- Centered `Change your plan` (40px); plan cards: `$0/month` big, plan name, feature list, `CURRENT PLAN` disabled or `CHOOSE` button; footer `You're currently paying $0/month.`
- Paid group variant: card per tier, monthly/annual toggle, Stripe/PayPal checkout.

### 3.13 User profile `/@handle`
- Left: `Activity` heatmap card (months row, Mon/Wed/Fri/Sun labels, 7Ã—~52 grid, green scale `Less â†’ More`, `What is this?`), `Memberships` list (2-per-row community cards: logo, name, ðŸ‘¥ count, price), `Contributions` (group dropdown + view toggle).
- Right: avatar 300px circle, name 30px, `@handle`, role (`Learner`), separator, `â— Online now`, `ðŸ“… Joined Oct 12, 2025`, 3 stats (`0 Contributions | 0 Followers | 2 Following`), `EDIT PROFILE` button, `Powered by`.

### 3.14 User settings
- Fixed left nav (large 24px/700 items, active = yellow pill black text, full width 380px box): Communities, Profile, Affiliates, Payouts, Account, Notifications, Chat, Payment methods, Payment history, Theme.
- Content card (radius 16) with rows: title + description left, outlined uppercase button right.
  - Account: Email (+Change email), Password (+Change password), Language dropdown, Timezone dropdown, Log out of all devices.
  - Profile: photo, First/Last name (change once, real name), URL (locked until 90 contributions/30 followers/90 days), Bio (150 chars), Location (map opt-in), Myers-Briggs, Social links, Membership visibility, Advanced.
  - Notifications: sound + blinking tab, email notifications, who can message, blocked users.
  - Theme: Dark theme toggle + `SAVE`.
- Communities: drag-and-drop reorder, pin to sidebar, hide; rows show name, members â€¢ price, `SETTINGS`.

### 3.15 Create community `/signup`
- Centered hero: `Build a community around your passion`, `Get discovered by 30 million users`, `Join 200k communities earning $1 billion per year`, example earnings card, `CREATE YOUR COMMUNITY`.
- Multi-step onboarding after CTA (name, URL, price, cover, etc.).

---

## 4. Design tokens (dark theme observed)

| Token | Value |
|---|---|
| App background | `#1C1C1C` |
| Surface / card | `#2A2A2A` |
| Surface elevated | `#303030` |
| Surface inset (comments) | `#242424` |
| Border | `rgba(255,255,255,0.08)` |
| Text primary | `#F2F2F2` |
| Text secondary | `#A3A3A3` |
| Text muted | `#7A7A7A` |
| Accent (CTA, active nav) | `#F5D97B` (yellow) |
| Link / info | `#7FA9E8` |
| Success / online / progress | `#22C55E` |
| Danger badge | `#EF4444` |
| Pinned border | `rgba(245,217,123,0.55)` |
| Radius | cards 12px, buttons 8px, pills 999px, modals 16px |
| Shadow | minimal; borders carry separation |
| Top bar | 56px; tabs 56px; content max-width 1200px |
| Feed column | ~660â€“720px; sidebar 300px; gap 36â€“40px |
| Type scale | 44 hero / 36 lesson / 30 profile / 24â€“26 section / 22 post title / 18 body / 15 meta / 13 labels |
| Font | neutral grotesk (Inter-like), weights 400/600/700 |

Also required: **light theme** (Skool default) â€” white bg, `#F7F7F7` surfaces, `#1A1A1A` text, same accent yellow. Theme switch in Settings â†’ Theme.

---

## 5. Behavior rules to clone

1. Levels: 1â†’0, 2â†’5, 3â†’20, 4â†’65, 5â†’155, 6â†’515, 7â†’2015, 8â†’8015, 9â†’33015 points. 1 like = 1 point to author. Levels are per group.
2. Per-group level unlocks: posting, chat, courses/events (`Unlock at Level N`).
3. Feed pagination = 30 posts/page; page numbers with ellipsis.
4. Pinned posts first; categories filter; `More...` overflow.
5. Search: 3 scopes with counts, highlighted matches.
6. Notifications: unread dots, mark-all-read, filter.
7. Chat: two-pane drawer â†’ floating conversation; enter to send; emoji/GIF.
8. Members: INVITE copies invite URL `?ref=<code>`; CHAT starts DM; crowns for admins.
9. Calendar: month view default, local timezone from settings.
10. Group settings drawer: invite/notifications/membership; plan change; leave.
11. Profile: one name change, URL lock rules, bio 150 chars, map location opt-in/hidden.
12. Post detail opens as modal, URL deep-linkable; `Jump to latest comment`.
13. Empty states and skeletons for every list.

---

## 6. Map to our Supabase schema

| Skool concept | Our table | Status |
|---|---|---|
| Group | `communities` | âœ… exists (`creator_id, name, slug, description, cover_url, avatar_url, category, member_count, pricing_type, price_amount, currency, is_published`) |
| Membership | `memberships` | âœ… (`member_id, community_id, status, joined_at`) |
| Member role/admin | `memberships.role` | âŒ missing |
| Points/level | `profiles.xp_total`, `xp_events` | âœ…/partial (no level config) |
| Post | `posts` | âœ… (`content, image_urls, type, is_pinned, likes_count, comments_count`) |
| Post category | âŒ missing | add `post_categories` + `posts.category_id` |
| Comment | `comments` | âœ… (`parent_comment_id, likes_count`) |
| Like | `reactions` | âœ… (`target_type, target_id, emoji`) |
| Course | `courses` | âœ… (`thumbnail_url, status, required_tier_id`) |
| Module/Lesson | `modules`, `lessons` | âœ… |
| Progress | `lesson_progress` | âœ… |
| Event / RSVP | `events`, `event_rsvps` | âœ… (`type, join_url, rsvp_count`) |
| Chat | `conversations`, `conversation_participants`, `messages` | âœ… |
| Notifications | `notifications` | âœ… |
| Payments / plans | `payments`, `subscription_tiers` | âœ…/partial (no payouts UI data: `payout_methods`, `payout_requests`) |
| Group links | âŒ missing | add `community_links` |
| Group rules | âŒ missing | add `community_rules` |
| Custom level names | âŒ missing | add `community_levels` |
| Notification prefs | âŒ missing | add `notification_preferences` |
| Blocks | âŒ missing | add `blocked_users` |
| Invites/affiliates | âŒ missing | add `invites`, `affiliate_earnings` |
| Profile extras | partly | add `location, country, timezone, mbti, socials, membership_visibility` |
| Follower graph | âŒ missing | add `follows` |

Also missing: **API grants + RLS policies for nearly every table** (only `communities`, `memberships`, `profiles` currently grant access).

---

## 7. Build order (clone-safe)

**Phase A â€” shell + read-only pages**
1. Global top bar + switcher + tabs (done, needs 1:1 sizing).
2. Community feed layout + sidebar + pagination.
3. Discovery page 1:1 (card structure, stats).
4. About page.
5. Members list.

**Phase B â€” write paths**
6. Posting (gate by level), composer modal, likes, comments, reactions.
7. Search (3 scopes).
8. Notifications + chat.
9. Group settings drawer.

**Phase C â€” learning + events**
10. Classroom grid, lesson player, progress.
11. Calendar + event modal + RSVP.

**Phase D â€” gamification + money**
12. Leaderboards + level config.
13. Plans + checkout + payouts.
14. Profile page + settings.
15. Map.

**Phase E â€” polish**
16. Theme toggle (dark/light), states, empty/skeletons, mobile behavior (note Skool's min-width quirk â€” decide whether to replicate).

---

## 8. Open decisions (need your call)

1. **Theme**: clone Skool dark as default, or use noOrSpace light palette and keep dark as option?
2. **Language/RTL**: Arabic RTL mirrored (recommended) or English LTR exact?
3. **Mobile**: replicate Skool's horizontal-scroll min-width, or make it properly responsive? (recommended: responsive)
4. **Payments**: Skool uses Stripe/PayPal; our target is Paymob/Stripe for MENA. Keep the same plans UI, different provider.

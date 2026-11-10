<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:noor-space-rules -->
# noOrSpace — product rules (non-negotiable)

## RULE 1 — Skool is the source of truth, in every detailnoOrSpace is a Skool clone. Mirror skool.com exactly: UI, layout, spacing, sizes, wording,
flows, step order, naming, plans, prices, empty states, error texts, menu contents.

- **Never invent** features, plans, prices, fields, buttons, copy, or steps.
- If Skool's screen is unknown, **measure skool.com first** (open the live page, read the DOM
  metrics: width, height, font-size, colors, order of items) and then build to those numbers.
- When Skool does something in an odd way, keep the odd way. Do not "improve" it.
- Anything we cannot support yet (e.g. plans/payments) must be **omitted**, never faked.

## RULE 1a — Colours and style are part of the clone
Layout alone is not a clone. Every screen must use Skool's exact colours, typography and shape:
hex values (`#f8f7f5` page, `#ffffff` cards, `#202124` copy, `#909090` secondary, `#e4e4e4` hairlines,
`#2e6ef5` links, `#fae3ac` selected nav, `#f8d481` accent button, `#df1a1a` cover fallback), font
sizes/weights, radii, border widths/styles, padding and gaps. Read them from the live DOM before
writing markup, and never substitute an approximate token or a "close enough" grey.
Anything the platform cannot do for real is omitted, not greyed out.

## RULE 2 — No mock data, no dead UI
Every control must do something real. No placeholder lists, no disabled "coming soon" rows.

## RULE 3 — Signed-in users never see signup
If a session exists, skip account fields entirely. Creating a community as a signed-in user
asks only what Skool asks (group name), never name/email/password again.

## RULE 4 — Keep `AGENTS.md` honest
When Skool's behaviour is verified/measured, note the numbers here so later work matches.

## RULE 5 — Joining is idempotent
`memberships` has a unique index on `(community_id, member_id)`; `member_count` is
`count(*)` of active rows, so a duplicate would inflate the member count and fire a second
"joined" notification. Always join through the `join_community(uuid)` RPC (or
`redeem_invite`), never a raw insert. The owner's membership is created by the
`trg_add_creator_membership` trigger — do not insert it again after creating a community.
A signed-in visitor on `/signup/create?next=…` must never see account fields (RULE 3); the
server resolves the join and sends an existing member straight to the feed.


## Measured: guest community About page (skool.com/<community>/about)
Card `770px`, bg `#333`, radius 10, padding `24px 32px 20px` (content width 704).
- Title `23px/700`, line-height 34.5 → 35px tall.
- Rating line directly under it (21px tall, 3px gap): five 16px stars `#ffbd25`, 2px apart,
  then `"4.9 · 138 reviews"` at `14px/700` `#909090`. Only rendered when the group has reviews.
- Cover `16:9` (704×396), radius 10, 23px under the title block.
- Media strip: 8px under the cover, `flex`, 8px gap, `overflow:scroll`; tiles `90×90` radius 10,
  background-image. Owner-managed (`communities.media_urls`).
- Meta row 40px under the cover block: icons `24px`, label `16px/500` `#e4e4e4`, 40px column gap,
  8px icon gap. Order: `Private` (lock) · `<n> members` (users) · price (tag) · `By <creator>`.
  Price uses a **tag** icon (was wrongly a shield) and a free group reads `Free`.
- Description 40px under the meta row: `16px`, line-height 24.
- Reviews block is part of the same card, `margin-top: 32px`: header = 22px star +
  `"4.9 · 138 reviews"` at `23px/700` with a 40×40 sort button (menu options: **Top**, **Recent**).
  Each review = 40px avatar + `#222` card (radius 15, padding 12/13) with name + 16px stars +
  `16px/24` body. Five shown, then a `16px/700` `#909090` **See more** link.

## Measured: owner's community view (skool.com/first-try-5070, light)
"Set up your group" card sits at the top of the feed column (770 wide): white, radius 10, 1px `#e4e4e4`
border. Header 56px, padding `0 4px 0 16px` — 24px progress ring, 12px gap, `16px/500` title, `40×40`
chevron button on the right. Body `padding 16`, column `gap 12`; each row is 24px tall, `16px/400`,
link blue `#2e6ef5`, radius 4, with **no bullet/check icon**. Skool's rows are Watch 2 min intro video ·
Set cover image · Complete your about page · Invite 3 people · Write your first post · Download app; we
render only the four that can do something real (no intro video, no app), and drop the card once all pass.

Sidebar group card (owner): 271 wide, `padding 16` → 239 content, white, radius 10.- Name `18px/500` (27px line), URL `13px/700` `#909090`, description `16px/400` (24px line).
- Stats row `padding 8px 0`: three left-aligned blocks 48px apart, number `18px/500` over label
  `13px/400` `#909090` — `Member`, `Online`, `Admin`. No dividers, no borders.
- `Settings` button `239×48`, radius 4, 1px `#e4e4e4` border, `16px/700` `#909090` — **not** uppercase.

Our light theme maps `text-[#909090]` to `#64645f` for contrast, so those labels read one step darker
than Skool; sizes and spacing match exactly.

Skool's light palette (all matched in `app/theme-light.css`): page `#f8f7f5`, primary copy `#202124`,
secondary copy `#909090`, hairline `#e4e4e4`, link `#2e6ef5`, cards `#ffffff`.
No cover photo → the 144px cover slot is solid red `#df1a1a` with white `16px/400` "Upload cover photo";
it is never a gradient.

Leaderboard rank badge (skool.com/skoolers/-/leaderboards): 27px circle, `16px/700` white number —
#1 `#f8d481`, #2 `#909090`, #3 `#a77b53`, 4th and below transparent with `#909090` text. The sidebar
card lists five rows and only shows "See all leaderboards" when there are more than five.

Group tabs (skool.com/<group>): 40px tall, 16px side padding, label `16px/500`. Active tab is `#202124`
text with a **4px** `#202124` bottom border; inactive is `#909090` with a transparent 4px border, and
hovering turns the label `#202124`. Header icon buttons are 48x48 with `#909090` icons (chats 23px,
bell 25px); the profile picture is 32x32, and a lettered fallback is a 32px `#df1a1a` circle with white
`16px/500`. The group mark is 40x40, radius 10, `#df1a1a`, white `18px/500`.

"Powered by" appears twice on Skool: a centred 14px link under the sidebar card, and — on the About
page — a 120x37 gold `#f8d481` sash rotated 45° at `top 10px / right -30px`, 11px copy over a wordmark,
with three stacked drop shadows.

Posting and commenting are open to every active member; the only lock is the creator's own
`communities.post_min_level` (default 0 = everyone). Nothing gates posting at level 2 platform-wide.

## Measured: owner About tab (skool.com/<group>/about, light)
Card 770 wide, white, radius 10, 0.8px `#e4e4e4` border, padding `24px 32px 20px`. Title row 35px:
name `23px/700` plus a `View as member` link (`14px`, `#909090`).

**Landing dropzone**: `704×397`, page-grey `#f8f7f5`, **2.8px dotted `#e4e4e4`**, radius 10, centred
`20px/700` `#909090` title + `16px/400` `#909090` subtitle + a `258×48` gold `#f8d481` button
(radius 4, `16px/700` `#202124`, uppercase). The panel is `cursor: pointer` and has **no** hover change
of its own; only the gold button darkens to `#f1d07c` on hover. Clicking opens the **Add media** dialog:
white card 454 wide, radius 10, padding 32, 0.8px `#e4e4e4` — "Add media", "Upload an image
(1400 x 790 recommended)", `Upload Image`, then Cancel / Add.

**Description prompt**: order on Skool is title → dropzone → meta row → description. The row is
`704×58`, `#f8f7f5`, 0.8px `#e4e4e4`, radius 10, padding `16/32/16/16`, copy `16px/400` `#202124`,
`EDIT` `16px/700` `#909090` with `padding-left: 16`; the whole row is a pointer. With no description yet
the copy reads `Tell people what's inside and why they should join...` (three dots).

Clicking swaps it for the inline editor — `732` wide (14px wider than the row on each side):
wrapper 0.8px `#e4e4e4`, radius 10, padding 13, transparent; editable `705×24` at `16px/400` `#202124`,
no placeholder text; then a `732×28` right-aligned row (`padding: 8px 0`) with `0 / 1000` at
`13px/400` `#909090` (an error goes left of it at `13px` `#e74c3c`, `padding: 0 12px`); then a `228×48`
row of `CANCEL` `125×48` (`16px/700` `#909090`, transparent) and `SAVE` `103×48` (`16px/700` `#202124`
on `#f8d481`) — both radius 4, `padding: 0 32px`, `text-transform: uppercase`. `CANCEL` on an empty
description returns to the prompt row above.

**Description media (our addition, requested by the product owner)**: the editor box carries a 36px
icon row — emoji (`emoji-picker-react` 288×370, theme follows `data-theme`), image
(`accept="image/*"` → `post-images`), video, GIF (`GifPicker`). File attachments are **not** accepted.
Media are stored as bare URLs on their own lines after the prose inside `communities.description`;
`lib/description-media.ts` splits them out and `DescriptionBody` renders them as blocks (image/GIF
capped at 260 tall, radius 10; video 16:9 capped at 560 wide) so a long URL never breaks the paragraph.
Cards, sidebar, settings inputs, search and page metadata read `descriptionText()` — the prose only.

The pickers are one 288-wide panel anchored to the toolbar: fixed position, **flipped above the
toolbar when there isn't room below it**, clamped inside the viewport, and dismissed on scroll/resize.
The video panel is 288×241 with two equal, obvious choices — `Paste a video link` + `ADD LINK`, then an
`or` rule, then `UPLOAD A VIDEO` (`accept="video/*"`) — never a modal with one ambiguous field.

## Measured: group tab bar + member About (skool.com/<group>/about)

**Tabs** — each tab is an `a` with an inner element at `16px/500`, `padding: 0 16px`, height 40, and a
`4px` bottom border that is transparent when inactive and `#202124` when active. Idle copy is `#909090`;
**hover turns the copy `#202124` and nothing else changes** (no underline, no transition, no background).
`cursor: pointer`. Tab widths for a 7-tab group: 98 / 109 / 96 / 100 / 64 / 131 / 75.

**Member / non-member About card** — 770 wide, `padding: 24px 32px 20px`, radius 10, white,
**0.8px `#e4e4e4` border** → 704 content. Title `23px/700`, line-height 34.5 (35 tall). The meta row is
**40px** below the title (or below the cover block) — never 23.
- No cover, no landing video, no gallery media → **no media block at all** (Skool renders nothing; an
  empty group's card is just title + meta, 770×168). Never a gradient placeholder.
- No description → **nothing**. Skool has no "hasn't added a description yet" copy.
- Reviews block only when the group has reviews: 22px star + `"4.9 · 138 reviews"` at `23px/700` with a
  40×40 sort button (Top / Recent); each review = 40px avatar + `#222` card (radius 15, padding 12/13);
  five shown, then `16px/700` `#909090` **See more**. With zero reviews there is no "No reviews yet"
  header — a member just gets a `16px/700` `#909090` **Write a review** control that opens the form.
- `View as member` / `View as owner` is `16px/700` `#909090`, `cursor: pointer`, and hovers to `#202124`
  (no underline).

**Preview bar (creator checking the member view)** — when the owner opens `?view=member` the card link is
replaced by Skool's floating pill, fixed **16px above the bottom edge, centred**: 64 tall, radius 333,
background `#202124`, padding `16px 29px`, 24px gaps, white `16px/500` copy — a 20px **eye**, the current
page name as a button with a small chevron, the label `as member`, and a 14px **X** that closes the view
(back to the owner About). The page button opens a panel **upward**: 186 wide, radius 10, `padding: 16px 0`,
Material shadow (`0 1px 2px rgba(60,64,67,.32), 0 2px 6px rgba(60,64,67,.15), 0 1px 8px rgba(0,0,0,.1)`);
rows are 52 tall with `14px 15px` padding at `16px/700`, and the current page is tinted `#fae3ac`.
The list is Community · Classroom · Calendar · Members · About (Skool also lists **Plans**, which we omit
because payments are not supported). Nothing in the bar changes on hover except the cursor.
The bar is rendered **once from `app/[slug]/layout.tsx`** (`PreviewBar` reads `?view=member` itself), so it
stays on every group page like Skool's; the page name comes from the pathname and the X returns to the
current page without the param.

**Reviews are for members only; the creator never reviews their own community.** The page passes
`canReview = isMember && !isCreator`, so a creator gets no Write-a-review control even in preview, and
migration `31_block_creator_review.sql` enforces it in the database with a `before insert or update`
trigger on `community_reviews` (`ERROR 42501: A community creator cannot review their own community`)
plus a cleanup delete of any historical self-review.

**Media viewer** — Skool plays gallery media in a full-screen overlay, so the member About cover and every
90×90 strip tile are buttons that open one: backdrop `rgba(0,0,0,.9)` at `z-[120]`, 40px round close X
top-right, images `object-contain` capped at `85vh`, uploaded videos with real controls, linked videos as
their embed; Esc, the backdrop and the X close it and body scroll is locked while open.

## Working notes (dev + verification)

- `npm run dev:fresh` deletes `.next` before starting. Use it after heavy edits / a `next build` ran
  against a live dev server, otherwise the dev server can serve stale modules.
- **Chromium skips layout in a hidden tab**: `document.visibilityState === "hidden"` makes
  `getBoundingClientRect()` return `0×0` for every element, `document.body.innerText` return `""`, and
  Playwright clicks fail with "element is not visible". It is *not* a broken page — force a layout pass
  first (take a screenshot or `void document.body.offsetHeight` in `page.evaluate`) and read
  `textContent` instead of `innerText`.

## Measured: group rail (left column on every group page)

Fixed 56-wide column hugging the left edge, starting **40px below the header** (top 145 on our 105px
header) and hidden below `xl` so it never collides with the centred content:
- **Discovery** tile 40×40, radius **8**, background `#e4e4e4` (light) with a 20px compass in `#909090`.
- **Group marks** 40×40, radius **10**, `0.8px #e4e4e4` border, 18px/500 white lettering (or the group
  image) on the group colour; 16px gap between marks, 16px from the left edge.
- Order: **creation order, oldest first** — it never re-orders when you switch groups (a newly created
  community lands under the older ones). Skool keeps the list in its own draggable order and only moves
  the marker.
- **Active marker**: a `6px × 40px` (full tile height) bar of the ink colour (`#202124` light / `#e4e4e4`
  dark) flush with the rail's left edge, square corners — Skool draws it as the item wrapper's `::after`.
  The tile keeps the same hairline as the others; only the bar (and `aria-current="page"`) says which one
  is open.

## Measured: sidebar join CTA (241×48, radius 4, `16px/700`, ink on `#f5d97b`)
The label always carries the real terms — never a generic word:
- free group → `JOIN GROUP` on Skool's own free "Skoolers" community (we render `JOIN FOR FREE`
  per product-owner instruction).
- monthly → `JOIN $9/month`; one-time → `JOIN $97`. The `/month` suffix stays lowercase, so the
  button must not use a CSS `uppercase` transform.

## Measured: what a non-member may see (Skool, verified)
As a guest / non-member the group shows **no tab bar** — only the group name and the join CTA.
`/classroom`, `/calendar` and `/-/members` all bounce back to the About page. Ours does the same:
`getJoinedCommunity(slug)` in `lib/communities.ts` redirects to `/{slug}` unless the viewer has an
**active** membership, and it guards classroom (incl. the course player), calendar, members, map,
leaderboards, search and post pages. Never read member-only data before that check.

## Two join modes (creator's choice, `communities.join_mode`)
- `auto` (default) → `join_community()` inserts an `active` membership immediately.
- `approval` → the row is inserted as `pending`; the creator approves or declines it with
  `respond_join_request(membership_id, approve)`. Declining deletes the row so they can ask again.
`member_count` counts **active rows only**, so a pending request is not a member. While pending the
CTA reads `REQUEST PENDING` and the person still only sees the About page. Pending requests show up
as a queue on `/-/members` for the owner (notification links to `/-/members?tab=requests`).

## Display names
`displayName(profile, fallback = "Member")` — the neutral fallback is `Member`. Pass
`"Community admin"` only where the creator is being introduced (About page, sidebar card).
`handle_new_user()` copies the `full_name` the person typed at signup into `profiles.full_name`;
without that every account was nameless and showed up as "Community admin".

## Chat permissions
- `profiles.allow_dms` (default on) — a member can switch off "Members can message me" in
  Settings → Chat.
- `communities.allow_member_chat` (default on) — the creator's switch in Settings → Membership.
- The community creator and admins are **never blocked**; they can always message a member.
- Enforced by `can_send_in_conversation(conversation_id)` in the `messages` INSERT policy, so it
  holds even if the UI is bypassed. The members list greys the Chat button with the reason, and
  the popup explains a refused message.

## Browser tabs (hard rule)
Never open a second tab for a site that is already open (Supabase dashboard, the local app,
Vercel, Skool, GIPHY…). Check the already-shared pages first and reuse them; only open a new
page when nothing for that site exists. Duplicates fragment the session and the user has to
close them. Never sign in/out or touch auth cookies in the user's tabs — test auth-dependent
flows in an isolated browser context instead.

## Themes
Dark is the default. Light is toggled from the user menu (stored as `noorspace.theme` in
localStorage and applied as `data-theme="light"` before paint by `app/layout.tsx`).
New UI must use the palette tokens (`bg-surface`, `text-fg`, `border-line`, …). The light theme
re-maps the hard-coded dark colours older components use (`bg-[#333]`, `text-[#909090]`,
`border-white/[0.07]`, …) in `app/theme-light.css` — add a mapping there when introducing a new
hard-coded colour, or better, switch it to a token.

## i18n
- Dictionaries and `dirFor()` live in `lib/i18n.ts`; the locale is the `noorspace.locale` cookie.
- Server components read it with `getLocale()` (`lib/locale-server.ts`); client components use
  `useLocale()` from `LocaleProvider` → `{ locale, setLocale, t }`.
- Translated today: app chrome (header, nav tabs, user menu, auth buttons). Page bodies are still
  English — add keys to both dictionaries as each page gets translated.

<!-- END:noor-space-rules -->

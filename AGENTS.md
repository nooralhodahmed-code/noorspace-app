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
**One orange, everywhere.** Every orange in the product — badges/pills (`Coming soon`, `Custom`), star
fills and rating icons, accent chips — uses `bg-orange` / `text-orange` / `fill-orange`, i.e. the single
token `--color-orange: #f8d481` (`app/globals.css`) with `#f1d07c` as its hover. Never hand-write another
orange (`#fcb900`, `#f0b429`, `#ffbd25`, … were exactly that mistake). Skool's gold *button* fill
(`#f5d97b`) and selected nav (`#fae3ac`) are separate measured roles, not oranges.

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

## Measured: the page frame every group tab shares (skool.com, 1280 viewport)

Everything lives in **one 1085-wide column**: `/first-try-5070/about` has the group link at `x 98`,
the search field at `x 323`, the first tab at `x 98`, the tab box `98..1183` (`width 1085`) and the About
card at `x 98 / 770`. So `(1280 - 1085) / 2 = 97.5` — the header row, the tab bar and the page body all
start on the same left edge; nothing is inset.
- Group header row: `h 64` (group link 48 tall at `y 8`), the header block carries `padding-top: 8px`.
- Group-switcher button **48×48** (first in the row) with Skool's own mark inside: an **SVG with
  `viewBox="0 0 12 20"` rendered at 12×20** — two filled chevrons (y `1.99–7.29` and `12.9–18.6`), so
  **5.6px of air between them**. Copy those two path strings verbatim; a generic 19px lucide
  `ChevronsUpDown` looks squat because its arrows almost touch.
- Header icon buttons (switcher, chat, bell, avatar) are all **48×48, radius 50%, glyph `#909090`**,
  **8px apart**, right-aligned (chat at `x 1016.5`, bell `1072.5`, avatar `1128.5` at 1268). Hover =
  `color #202124` + **`background #e4e4e4`** (avatar transitions the background in 100ms, the others
  only `opacity 300ms`). Glyphs are Skool's own **filled** SVGs: chat `viewBox 0 0 40 34` at 22.5px,
  bell `viewBox 0 0 30 40` at 25px — lucide's outlined set is visibly lighter.
- Avatar button holds a **32×32** circular image (8px inset), not a 32px button.
- Unread badge (bell, and chat): **24×24**, radius 33, `#e74c3c`, white `13px/19.5` weight 400,
  absolutely at **`top: -2px; left: 30px`** of the 48 button (so it hangs 6px past the right edge),
  `pointer-events: none`, `z-index: 1`. It is the **number**, not a bare dot.
  Use `text-[#ffffff]` — this project's light theme remaps `text-white` to ink.
- Tabs: `y 71`, height **40** → the tab bar (7px gap under the 64 row) ends at **111**, plus the 1px
  border = **112 chrome**.
- Page body: **y 144** on every tab (About card, calendar, leaderboards …) → **32px** under the chrome.
- The fixed rail sits at `y 145`, i.e. flush with the first line of content.
- Search: the field is the **flexible** element — Skool wraps it in a `flex: 1 1 0` box with **8px
  padding** each side, so the 48-tall, radius-10 field runs from **8px right of the switcher to 8px
  left of the chat icon** and grows/shrinks with the room the group name leaves (measured 909 wide
  with the "Skoolers" header). Never give it a fixed `max-width` or `mx-auto`; the name link caps at
  260 and truncates instead.
- The two clusters are **fixed**: the group link + switcher never move (`shrink-0`), and the chat/bell/
  avatar cluster is `ml-auto shrink-0` so it stays welded to the right edge **even on pages with no
  search field** (e.g. Settings, where Skool also has no search). Only the search box absorbs slack.
Ours must therefore be, on every tab: `header > div` and the tab row both `max-w-[1109px] px-3`
(= 1085 content), the tab wrapper `pt-[7px]` with `h-10` tabs, and the page `<main>` at
`max-w-[1109px] px-3 pb-24 pt-8` (= 32px). Verified on /gonat, /gonat/classroom, /gonat/calendar,
/gonat/-/members, /gonat/-/leaderboards and /gonat/about: `main` top **112** and the first content
child at **y 144** on all six. The map is the one full-bleed tab (`h-[calc(100vh-112px)]`).

## Measured: group rail (left column on every group page)

Fixed 56-wide column hugging the left edge (`position: fixed; left: 0; z-index: 1000`), starting at
**top 145** — 1px under the 144 content line — and it must stay on **every** tab (Community, Classroom,
Calendar, Members, Map, Leaderboards, About). Ours only shows from `min-[1230px]` so the 56px rail never
collides with the centred 1085 column:
- **Discovery** tile 40×40, radius **8**, background `#e4e4e4` (light) with a 20px compass in `#909090`.
- **Group marks** 40×40, radius **10**, `0.8px #e4e4e4` border, 18px/500 white lettering (or the group
  image) on the group colour; 16px gap between marks, 16px from the left edge.
- Order: **creation order, oldest first** — it never re-orders when you switch groups (a newly created
  community lands under the older ones). Skool keeps the list in its own draggable order and only moves
  the marker.
- **Active marker**: a `6px × 40px` bar of the ink colour (`#202124` light / `#e4e4e4` dark) flush with the
  rail's left edge, **square on the left and `10px` rounded on the right** (Skool draws it as the item
  wrapper's `::after` with `border-radius: 0 10px 10px 0`). The tile keeps the same hairline as the others;
  only the bar (and `aria-current="page"`) says which one is open.
- Each tile wrapper must be the full **56px** wide (`w-14`) with the 40px mark at `margin-left: 16px` —
  a 40px wrapper squeezes the mark, because the 16px margin eats into the flex line.

## Measured: Classroom (skool.com/<group>/classroom, light)

Empty state and grid start at the same place: `margin-top` puts the first tile **144px** from the top of
the group page (our `pt-[39px]` under the 105px header lands the same). No page heading — the tab bar is
the only title.
- **Courses grid**: `flex` wrap of **350-wide** cards with `32px` row / `16px` column gaps, so **exactly 3 per
  row** — the grid content is **1082** wide (350×3 + 16×2) inside Skool's 1085 wrapper. Ours must therefore
  use `max-w-[1106px] px-3` (1082 content); at 1085 the 24px of padding squeezed it to 2 per row.
- **Course card** 350×355, `#ffffff`, radius 10, `0.8px #e4e4e4`, overflow hidden, `cursor:pointer`,
  `transition:all`; **hover adds Material elevation** and nothing else (no scale, no border change):
  `0 1px 2px rgba(60,64,67,.32), 0 2px 6px rgba(60,64,67,.15), 0 1px 8px rgba(0,0,0,.1)`.
  Cover `348×187` (fills the card width, `object-fit:cover`). Body `padding 16px 13px 24px`:
  title `20px/700` lh 30 (single line, truncated), **8px** gap, description `16px/24` **ink `#202124`**
  (not grey), 2 lines. Progress pill `322×24`, radius **33**, track `#e4e4e4`, label `13px/700` at
  **16px** from the left edge.
- **New course tile** (owner only): Skool makes it a full grid cell **350×355**, radius 10, **`2px dashed
  #e4e4e4`**, a centred **row** = 14-wide × 40-tall box holding a **14px plus** (Skool's filled plus SVG; not a
  chevron) then `New course` `16px/500` `#909090` — no gap between them; **hover fills `#e4e4e4` and the text
  goes ink `#202124`** (border unchanged). **Product owner wants it smaller and YouTube-thumbnail shaped, so
  ours is 350×197 (16:9)** with the same dashed border, plus and hover; it stays top-aligned with the cards
  (`items-start`), so it never stretches a row.
- **Owner card menu** (the `…` on a course card): trigger **40×40 white circle** (`border-radius:50%`, icon
  `#909090`) inset **8px** from the card's top-right corner. Dropdown **186 wide**, radius 10, white, Material
  shadow (same elevation as the card hover), **`padding 16px 0`**, rows **52** tall `padding 14px 15px`
  `16px/700` ink, **hover `#e4e4e4`**; `Delete course` is `#e74c3c`. Items: `Edit course`, `Move ←`,
  `Move →`, `Duplicate course`, `View as member`, `Share course key`, `Delete course` (6 rows = 344 tall).
  We **omit `Share course key`** — no course-key or import flow exists (the panel already omits
  `Import with key`), so it would be dead UI. `Move` swaps `courses.sort_index`
  (`supabase/migrations/20261112_33_course_sort.sql`), first/last disable the unusable direction;
  `Duplicate course` copies the course plus its modules and lessons as `<title> copy` at the end of the
  order; `View as member` opens the player with `?view=member`; `Delete course` confirms then soft-deletes
  (`is_deleted = true`). New courses append (`max(sort_index) + 1`), so the grid reads
  `sort_index nulls last, created_at`.
- **Pagination bar** under the grid (only when the group has courses): block **1082 wide, `padding 32px 0`**
  (112 tall), row **48** tall flex `space-between`. Left group is a `flex` with a **4px** gap:
  `Previous` (99.3×48, radius 33, `padding 0 14px`, gap 8 between a **12×12 chevron and the label**,
  `13px/700`, idle `#909090` / enabled ink), then one **48×48 circle per page** (`border-radius:50%`,
  `13px/700`; current page `#fae3ac` with **ink `#202124`** — not the page background token, which is
  near-white in the light theme), then `Next` (75.2×48, same style). The arrows are a **tall narrow chevron
  in a `0 0 25 40` viewBox rendered at 12×12** (lucide's 12px chevron is visibly thinner/squatter).
  Right side: `1-1 of 1` at `13px/400 #909090`. The page number is **always shown**, even for a single page.
- **Add course panel** (opens on the tile): full-viewport fixed scroll layer, white card **800 wide**,
  radius 10, `0.8px #e4e4e4`, `padding 32` → 734 content, top 12.
  Header `Add course` `23px/700` lh 34.5 (the right-hand `Import with key` link is omitted — no import).
  Fields are MUI outlined inputs: box **734×52** (textarea **734×104**), `0.8px #e4e4e4` border, radius 4,
  padding `0 14px`, `16px/400`; the floating label drops into the border notch at `13px`. Counter row under
  each field: `pt 8`, `13px/400 #909090`, right-aligned (`0 / 50`, `0 / 500`).
  Cover row 734×188: preview **365×188** radius 10 fill `#e4e4e4` with `Upload` in `16px/400 #2e6ef5`;
  the info column is **129.5 wide and sits 16px right of the preview** (a plain `gap`, not space-between),
  top-aligned: `Cover` `16px/700`, `1460 x 752 px` `13px/400 #909090`, then a `Change`
  button **129.5×48** white, `0.8px #e4e4e4`, radius 4, `16px/700 #909090`.
  Picking a picture never uploads it raw — Skool opens **`Crop new cover photo`** (it is `react-easy-crop`,
  same library here): backdrop `rgba(0,0,0,.65)`, card **454** wide, radius 10, `0.8px`, `padding 32`;
  title `23px/700` centred; viewport **388.4×220** black radius 10 holding the crop window as the **largest
  1460:752 rectangle — 388.4×200, filling the viewport width** (Skool's own box is a smaller 200×103; the
  product owner wants the real size, so we don't copy that), the picture is `objectFit="cover"` so a square,
  wide or tall upload always fills the window and can be dragged/zoomed; `SAVE` **388.4×48**, radius 4, gold
  `#f8d481` (hover `#f1d07c`), `16px/700` uppercase ink; then `Or,` in ink followed by
  **`upload a different photo` in blue `#2e6ef5`** (16px/400, no underline) 16px below, which reopens the picker.
  Saving rasterises the crop to **1460×752** JPEG before upload (whatever the source size, the stored cover is
  always the recommended size). The dialog closes on the **× in its top-right corner** (36×36, 12px inset),
  on `Esc`, or on a backdrop click — the Add-course panel stays open behind it. Once a cover exists, hovering
  it reveals an
  **× in the top-right corner** that removes it (same hover-× on the About description's image/video tiles).
  Footer 734×48, 32 above the card edge: `Published` toggle left (`16px/700`, green **`#009e5d`**, 26-tall
  switch = 44×20 pill + 26px knob), `Cancel` (`124×48`, transparent, `16px/700 #909090`) + `Add`
  (`96×48`, radius 4, disabled `bg #e4e4e4` / `#909090`) right.
  **Access row** (109.6 tall, `0.8px #e4e4e4`, radius 4): five `146.7×108` cells, `padding 16px 10px`;
  the picked cell is `#ffffff` radius 4, the rest `#f8f7f5` radius 0. Radio `24×24` with a `2px` ring
  (`#2e6ef5` picked / `#909090` idle) + a `12×12` dot, label `16px/400` **ink**, description `13px/400`
  ink 13px below the title. Titles/descriptions are Skool's exact strings.
  **Hover an idle cell and the ring + dot turn grey `#c6c6c6`** (Skool's rule is
  `:hover .radio { border-color: #c6c6c6 } :hover .radio > div { background: #c6c6c6 }`); a picked cell
  stays blue on hover.
  Choosing a mode reveals one outlined field (`734×52`, 24px below the row): `Level unlock` →
  `Access starts at level`, `Buy now` → `One-time purchase price`, `Time unlock` → `Access starts at day`.
  The level picker is **Skool's custom listbox**, never a native `<select>`: the field's value is the bare
  number + a 12px chevron, and the panel is **367×234**, radius 10, Material shadow, `padding 16px 0`,
  scrollable, rows **26** tall `16px/700` with `padding 0 15px`, the picked row tinted `#fae3ac`; the
  options are `1…9` (numbers, not "Level n").
  The buy/time fields are Skool's **number inputs** (`type="number"`, `inputmode` spinbutton, `padding 0 14px`,
  `16px/400`), **empty by default** (never pre-filled), auto-focused the moment the mode is picked, and the
  focused box switches from `0.8px #e4e4e4` to **`2px` ink**. The price shows an `EGP` prefix; `Add` stays
  disabled until the number is filled in.
  `Private` is **disabled** (greyed, `cursor-not-allowed`) with the copy `Allow only members with tiers to
  access.` and a store-style **`COMING SOON` badge** (87×16, radius 4, gold `#f8d481` + ink text, `10px/700`
  uppercase) pinned **inside the cell's 16px top padding** (`top 0, right 6`) so it sits above the content and
  never shifts the radio/title — all five cells stay **108** tall with the dot at `16,10` and the title at `16,42`. `Buy now`'s description reads `Members pay a one time price to unlock.`
  (product-owner wording; Skool writes "1-time").
  `Free trial members: Can access` and `Or members on/above <tier>` are Skool's tier/trial lines and
  are **not rendered yet**: no trial state exists in `memberships` and no tiers are configured, so they
  would be dead controls (RULE 2). `required_tier_id` is already honoured by the gate below, so the
  tier line drops in with the Plans work.
- **Access is enforced**, not decorative: `course_access_state(course_id, member_id)` in
  `supabase/migrations/20261112_32_course_access.sql` returns `granted | level | buy | time | private`
  and the panel, the grid and the course page all read that one answer (`lib/courses.ts`).
  `courses.access_mode` + `unlock_level` (level 1-9 XP thresholds), `unlock_days` (days since
  `memberships.joined_at`), `price_egp`, and per-member grants in `course_access`; purchases land in
  `course_purchases` (`status = 'success'` unlocks). The community creator is always `granted`.
  A locked course still lists in the grid but its page shows the title + why it is locked
  (`courseLockMessage`), never the lessons. Private courses are granted from the course page
  ("Members with access"); Skool does it from Members → Membership → Courses, which we add with that tab.
  **Buy now stores the price and gates the course; the Paymob checkout is the one missing link** — wire
  it when payments go live.
- **Course player** (`/classroom/<id>?md=<lesson>`) — measured on skool.com/first-try-5070/classroom/0c4f4c7e:
  the page is a **flex row of exactly 1085** (sidebar 360 + panel 725), starting at the same 144px the
  classroom grid uses. Our content box is `max-w-[1109px] px-3` because the 24px of padding has to sit
  outside the 1085 — with `1085`/`px-3` the panel came out 701 instead of 725.
  - **Sidebar** `360` wide with `padding 0 32px 0 0` → **328** content, no border/background, and a
    **`margin-top: -6px`** pull-up (Skool's `.sidebar{margin-top:-6px; max-width:360px; min-width:274px}`,
    so the sidebar starts at 138 while the panel starts at 144 — without it the course title sits 6px low).
    Header block **64** tall: a **40**-tall title row (`padding-left 10`) holding the course title
    `18px/500` lh 27 truncated, and the `…` trigger **40×40 radius 50%** at the row's right edge — Skool
    only shows it on hover of the title row (`.titleRow:hover .menu{display:flex}`), so ours is
    `hidden group-hover:flex`. Under it, wrapped in `padding 0 10px`, the progress pill **308×24**,
    radius **33**, track `#e4e4e4`, label `13px/700` lh 19.5 ink with `padding-left 16` — the pill sits
    directly against the title row (no margin) and the **first row starts 24px** under the block.
    Rows: **328×48**, radius 10, `padding 12px 0 12px 10px`, title `16px/400` lh 24 truncated with
    `padding-right 8`; **active row `#fae3ac` + ink**; hovering a row swaps its trailing indicator for a
    `…` button (that page menu is the next step).
  - **Right panel** `725` wide: a card `bg #fff`, radius 10, `0.8px #e4e4e4`, `padding 32` → 659.4 of
    content. First line is a **40**-tall row, `space-between` + `align-items:center`: the page title
    `23px/700` lh 34.5 (truncated, flex 1) and an **80×40** button group (gap 8) — `Mark as done` as a
    **40×40 circle** (`border-radius:50%`, `16px/700`, `#909090`) with a **24px circle-check** icon, plus a
    pencil **40×40** with a **20px** icon (page editing = next step). The content area follows the row
    immediately: 16:9 video (radius 10) then body `16px/24` ink.
  - The `…` menu is Skool's standard dropdown (**186 wide**, `padding 16px 0`, rows **52**, 16px/700,
    hover `#e4e4e4`) opened **4px under the trigger**, right-aligned to the sidebar. Skool lists
    `Add page`, `Add folder`, `View as member` — all three are live: `Add page` creates a page and opens
    the editor, `Add folder` inserts a `modules` row, `View as member` flips the preview.
  - **Folders** (`modules`): the page list groups each page under its `module_id`, folders first (chevron
    collapses, `Rename folder` / `Delete folder` in a per-folder `…`), then the pages with no folder.
    Deleting a folder unfiles its pages instead of deleting them.
  - **Drag to reorder** (owner only): every page row is draggable (`GripVertical` appears on hover), a
    2px accent line marks the drop slot, dropping on another page inserts before it and dropping on a
    folder header moves the page into that folder. A drop rewrites `lessons.module_id` +
    `order_index` for the changed rows and refreshes the server list, so the list order is the source.
- A course with **no pages** must still render (Skool opens the freshly created course); only a missing
  course 404s. **Do not invent a "Manage course" panel** — that was ours, not Skool's: adding pages happens
  through the sidebar `…` menu, which is the next step.

## Measured: course page editor (the pencil inside a course)
Skool opens a Tiptap editor in the right column (`skool-editor2`), measured on the same course page:
- Card **725** wide, white, radius 10, `0.8px #e4e4e4`.
- **Toolbar** 723.4 wide, `padding 8`, bg **`#f8f7f5`**, radius `10px 10px 0 0`, **`position: sticky`, `top: 64px`, `z-index: 2`**, `1px` top border
  → 56.8 tall, holding a **40**-tall row of **40×40 radius-50% buttons** (`#909090`, hover ink) with
  **20px** glyphs for H1-H4/Image/Link/Add video and **24px** for Bold/Italic/Strikethrough/Inline code/
  Bullet/Numbered/Blockquote/Code block/Horizontal rule. **1×40 `#e4e4e4` dividers with `margin 0 7px`**
  sit after H4, after inline code and after code block.
- **Body** `padding 24` → 675.4: title `23px/700` lh 34.5 (placeholder `Title`), then the Tiptap surface at
  `16px/1.5` with `padding 16px 0 32px` (72 tall when empty). Media is centred: images `max-width:100%`/`max-height:480px` `margin:16px auto`, video `max-width:640px` (`16:9`) centred, `pre` `margin:16px auto`, `hr` centred.
- **Footer** 48 tall, `space-between`: `ADD` **101.2×48**, radius 4, white, `0.8px #e4e4e4`, `16px/700 #909090`,
  `0 14px`, 12px chevron; then `Published` (`16px/700 #009e5d`, gap 16, 52×26 box = 44×20 track + 26 knob),
  `CANCEL` (`0 32px`, `16px/700 #909090`) and `SAVE` (radius 4, `#e4e4e4` until dirty, then gold ink).
- **Content typography** is Skool's `.skool-editor2` sheet, mirrored as `.sk-page-content` in `globals.css`:
  p `16/1.5` `margin-block 1em`, h1 `23/700`, h2 `20/700`, h3 `20/500`, h4 `18/500`, links `#2e6ef5`,
  img `max-width:100%` radius 4, blockquote `#f8f7f5` with a 3px left rule, `pre` `#f8f7f5` padding 16
  radius 5, inline `code` `85%`, lists `padding-inline-start 2em`, `hr` margin 8.
- **Data**: `lessons.content` (HTML) + `lessons.status` (`published|draft`,
  `supabase/migrations/20261112_34_lesson_content.sql`). A `draft` page is hidden from members.
- The glyphs are Skool's **filled** icons (20px for H1-H4/Image/Link/Add video, 24px for the text tools) in `components/skool/EditorIcon.tsx` — lucide's stroked icons look wrong next to them.
- **No `window.prompt`/`confirm`**: the integrated browser blocks `prompt()` ("prompt() is not supported"), so Link and Add video open an inline URL row under the toolbar instead.
- Ours: the pencil and the row menu's `Edit page` open `?md=<page>&edit=<page>`; `Add page` in the sidebar
  `…` creates the page and drops straight into the editor; **Save** writes title + HTML + status and returns
  to the read view, which renders the HTML through `.sk-page-content`. Video is inserted as a 16:9
  `div[data-video]` iframe node (YouTube/Vimeo/Loom), images upload to the `post-images` bucket.

## Measured: course panel `Published` toggle (Add/Edit course footer)
`Published` `16px/700` in green **`#009e5d`** when on, grey `#909090` when off; the switch is a 44×20 pill
plus a 26px knob in a 52×26 box, and the **state really writes `courses.status`** (`published` / `draft`).
Knob travel 26px with `transition-[left,background-color] 200ms ease-out`, track `background-color` 200ms,
label colour 200ms — no jump. `draft` courses stay visible to the owner in the grid (`includeDrafts`) and
404 for members.

## Measured: sidebar join CTA (241×48, radius 4, `16px/700`, ink on `#f5d97b`)
The label always carries the real terms — never a generic word:
- free group → `JOIN GROUP` on Skool's own free "Skoolers" community (we render `JOIN FOR FREE`
  per product-owner instruction).
- monthly → `JOIN $9/month`; one-time → `JOIN $97`. The `/month` suffix stays lowercase, so the
  button must not use a CSS `uppercase` transform.

## Measured: Calendar / Members / Map (skool.com/<group>)

**Calendar** — no card, just the grid inside the 1085 column.
- Toolbar 48 tall: `Today` pill at the left (67×40, radius 25, white, `0.8px #e4e4e4`, `14px #909090`,
  `0 14px`), then a centred stack — the month `16px/700` (line-height 24) above `13px #909090`
  `11:41pm Cairo time`, which is a **link to the account settings**. Skool has **no arrows and no
  "Create event" button**: the month is the picker and the day numbers are the create buttons.
- 40px under the toolbar the weekday strip: **37** tall, seven cells, `13px/700` uppercase, hairline
  `0.8px #e4e4e4` borders. Then six **122**-tall week rows, every cell hairline-bordered.
- Day numbers are **24×24** buttons (`border-radius 33px`, `13px`), **centred** at the top of the cell;
  today is white on `#e74c3c`. On skool.com each day number is a `<button>`, so clicking a day is how you
  create an event on that date.
- **First-event card** (owner, zero events): centred modal, **454** wide, `padding 32`, radius 10, white,
  `0.8px #e4e4e4`, Material shadow → 388 content. h1 `23px/700` lh 34.5, then 16px after it the body
  `16px/24`, then 16px later `Try one of these fun formats:` at `16px/700`; the formats are **inline blue
  links** (`16px/400`, `#2e6ef5`, 24 tall, no gap): `☕ Coffee hour`, `💬 Q&A`, `💻 Co-working session`,
  `🍺 Happy hour`, then `Or, create my own event`. Picking one opens the event form with that title.

**Members** — a plain list on the 1085 column, no cards and no filter pills.
Rows are **63** tall with 8px vertical padding and a hairline separator, a **48×48** round avatar, the name
at `16px/700`, and a `13px #909090` secondary line. (Skool also prints `Member · Online · Admin` columns;
we have no presence tracking, so ours shows handle · level · joined date and the chat button.)

**Map** — the map is full-bleed under the chrome (`calc(100vh - 112px)`), with a zoom cluster pinned to the
top-right and Skool's privacy pill pinned **centred 16px above the bottom edge**
(`Pins are off by 10+ miles for privacy` + an info glyph). Skool fuzzes each member's pin; we only ever
store a member's country, so our pill tells that truth instead of pretending to have pins.

## Measured: search (skool.com/<group>/-/search?q=..., verified from live HTML)

There is **one** search field on the page and it is the global header one: on Skool's header the
input carries the query (`value="news"`), and the results page has no second input of its own.
- Directly under the chrome, a row of three scope **buttons** (`<button>`, not links, not underlined
  tabs): `Community <n>`, `Classroom <n>`, `Members <n>`. The counts are the **totals** of each scope,
  not the match counts, and the active scope is inert (`pointer-events: none`).
- Then one results line: `0 results for "news" in Community` (that count *is* the match count).
- Ours follows that geometry. **Search is live**: the header field is a real `<input name="q">` inside a
  GET form that submits to `/{group}/-/search?q=…`, and the results page has **no second row of
  tabs** — the three scopes replace the group tabs **inside the same header tab bar**
  (`HeaderTabs` swaps the 7 group tabs for `Community <n>` · `Classroom <n>` · `Members <n>` on that
  route, same 40-tall tabs, same 3px accent marker under the active label). The `<n>`s are the scope
  **totals** (posts · courses · active memberships, fetched client-side), the line under the chrome is
  the match count.
  Scopes: `?t=community` (posts, title+content), `?t=classroom` (course title+description),
  `?t=members` (member name/display name/handle).

## Measured: Settings (skool.com/settings, 1268 viewport)

The page keeps the **same three blocks as every other signed-in page**: the fixed app header
(**64** tall, white/dark, `0.8px` bottom hairline, z 1100), the **fixed left group rail** (56 wide at
`x 0 / y 145`, z 1000), and **one 1085-wide column at `x 92`** starting at `y 96` (64 header + 32),
i.e. the standard `(1268 - 1085) / 2` centring with **no side gutter**. (An earlier note here claimed
the page was full-bleed — that was measured in a 903-wide tab where 1085 could not fit.)
- Inside the column: the tab column (**273**) and, 32 to its right, the panel (**780** wide at 1268,
  `padding 32`, radius 10, `0.8px #e4e4e4`, → 716 content). At 903 the panel is 598.
- Tab rows: **48** tall stacked with no gap, `16px/700` lh 24, radius 10, `padding 0 16px`; active row
  `#fae3ac` with ink `#202124`. Tab order, product-owner arrangement (not Skool's):
  `Communities`, `Profile`, `Account`, `Chat`, `Notifications`, `Affiliates`, `Payouts`,
  `Payment methods`, `Payment history`. **No `Theme` tab** — the light/dark switch lives in the user
  menu only.
- Communities rows: **41** tall, 40 avatar (radius 10, red `#df1a1a` fallback), `14px/700` name,
  `13px #909090` "N members • price", a 132×40 `Settings` button and two 40×40 eye/pin buttons.
  **No drag reorder** (removed: it was unreliable) — order is pin order then join order, the avatar is a
  pointer link to that community's feed, the eye shows/hides the group in the header switcher and the pin
  adds/removes it from the left rail. `noOrSpacors` always stays first.
- Panel title `20px/700` lh 30; Communities subtitle `16px/400 #909090` ("Pin a community to your
  sidebar, or hide it from the group switcher."). Blocks are **32** apart: `<h3>` `16px/700` lh 24 + `<p>` `14px/400`
- The settings top bar sits on the **surface** colour with a `0.8px` hairline under it (Skool: `#fff`,
  `0.8px #e4e4e4`, 64 tall) — `TopBar` gets `surface`; the hairline is an inset shadow so the bar stays
  64 and not 64.8. Blocks are **32** apart: `<h3>` `16px/700` lh 24 + `<p>` `14px/400`
  lh 21, action button right-aligned **40 tall, radius 4, `0.8px` hairline, `padding 0 32px`,
  `14px/700`**. Selects/inputs **52** tall, radius 4, `padding 0 14`, `16px/400 #909090`; toggles
  **52×26**.
- Account rows: `Email` (with `Change email`, which swaps the address line for an editable input in the
  same spot; `UPDATE ACCOUNT` calls `supabase.auth.updateUser({ email })` and the message tells the user
  to confirm from their inbox), `Password` (heading + `Change password`, which opens the new + confirm
  fields — no mask line), `Language`, `Log out of all devices` (+ `Log out everywhere`, which signs out
  **every** session — `signOut({ scope: "global" })`), and `Delete account` (pale red
  `#fdecec` / `#c0392b`, confirming dialog). One gold `UPDATE ACCOUNT` button at the end commits the
  email, the WhatsApp number and any typed password together; the per-field save is gone.
- Language is a popover (flag + name, ✓ on the active one) over the same outlined field, never a raw
  `<select>`: the raw list showed mojibake for the flag/`العربية` pairs.
- `POST /api/account/delete` removes the member's data (memberships, likes, follows; posts/comments
  soft-deleted; profile anonymised) and the client signs out everywhere. The auth record itself needs
  the service-role key, so it is left behind — do not claim a full auth deletion.
- Communities rows (measured 1268): row **41 tall** (`gap 12` columns), avatar **40** radius 10, info flex 1
  with name `14px/700` lh 21 and `N members • <price|Pending>` at `13px #909090` lh 19.5, then a
  right cluster `gap 8`: `Settings` **132×40**, radius 4, `0.8px` hairline, `padding 0 32px`,
  `14px/700` **#909090**, `margin-right 8`, followed by two **40×40 round** icon buttons (20px glyphs,
  #909090, 40% when disabled). List starts `margin-top 32` with `gap 24`; the panel is
  `height: fit-content` (it does **not** stretch to the viewport).
- The two icons are two independent switches, not one "hide":
  - **eye = the header group switcher.** Open + bold (`Eye`, `stroke-width 2.5`, ink) means the group is
    listed in the switcher; closed + grey (`EyeOff`, `#6f6f6f`) means it is not.
  - **pin = the left rail.** Filled (`fill: currentColor`, ink) means the group keeps a tile; outline +
    grey means it has none.
  - **Rail order:** `noOrSpacors` (the founding community) always holds the **top** slot and is never
    reordered; every other pinned tile follows **pin order, newest pin first** (`pinnedAt` in the pref).
    A newly pinned community therefore sits above the older ones, right under the founding tile.
  - Defaults: every community you **joined** is in the switcher and not pinned; every community you
    **created** — and `noOrSpacors` — is pinned and left out of the switcher. State lives per browser in
    `noorspace.community-prefs` (`lib/community-prefs.ts`, `resolveGroupPref`,
    `MOTHER_COMMUNITY_SLUG`), the header switcher and the rail both read it, and a pending join can't be
    pinned until it is approved.
- The list is built from the viewer's memberships (`active` **and** `pending`, pending prints
  `• Pending` instead of the price) merged with every community they created, so a new join or a new
  community shows up on the next render. `getViewerCommunities` stays active-only for the rest of the
  app; `getSettingsCommunities` is the settings-only variant.
- Empty states use Skool's own words: Payouts "Payouts for community and affiliate earnings.",
  Payment history "You have no payments.", Payment methods shows just its title.

## Measured: Settings Profile tab (skool.com/settings?t=profile)

Inside the same 780-wide panel (padding 32 → 714 content):
- Title `20px/700`, then **48px** below it a **48×48 round** photo with `Change profile photo` at `14px`
  (24 gap).
- `First Name` + `Last Name` side by side (`gap 16`), then `URL` (shows `skool.com/@handle`), then `Bio`,
  then `Location`, each an **outlined field 52 tall** (radius 4, hairline) whose **13px label sits on the
  top border** (5px horizontal padding, surface behind it); text `16px/400`, `padding 0 14`.
- Bio is a 2-row box (`66` tall, `padding 6px 14px 12px`) with `n / 150` at `13px #909090` bottom-right.
- Under Location: a pin glyph + `Change my map location` (`14px`, ink) on the left and
  `Remove my map location` (`13px #909090`) on the right.
- Collapsible rows (`Social links`, `Membership visibility`, `Myers Briggs`, `Advanced`) are `16px/700`
  lh 24, 56 apart; `UPDATE PROFILE` is **190×48**, radius 4, `16px/700` uppercase (`padding 0 32`).
- Ours keeps photo, names, URL (`noorspace.com/@` prefix), bio + 150 counter, **Location as two fields —
  Country + City** — and `UPDATE PROFILE`. The country picker is the **canonical alphabetical list**:
  `lib/country-list.ts` takes the ISO 3166-1 alpha-2 codes from `libphonenumber-js` (`getCountries()`,
  245 entries) and the names from `Intl.DisplayNames`, sorted A→Z — no hand-written array, with a search
  box, flags, and `Remove my map location` clearing both fields. **Myers Briggs and Advanced are
  deliberately not cloned** (product owner), and `Social links`/`Membership visibility` wait for backing
  columns — no fake collapses.
- `UPDATE PROFILE` is **grey (`#e4e4e4` / `#909090`) and disabled until something actually changed**, then
  the gold `#f5d97b` with ink text (Skool's button gold, not the light-theme accent). Leaving the form
  while dirty — another settings tab, any link, or closing the tab (`beforeunload`) — raises a small
  dialog offering **Save changes** (writes, then continues) or **Discard** (resets to the loaded values,
  then continues).

## Measured: settings switches (skool.com/settings?t=notifications)

Skool's own toggle is **52×26**: a `44×20` pill (radius 34) inset `3px`, plus a **26×26** round knob
that rides from `left: 0` (off) to `left: 26` (on). On = pale track `#c1e8d8` with a `#009e5d` knob.
Ours keeps the gold accent for on and draws off with translucent white — invisible on a white panel, so
`app/theme-light.css` remaps `.bg-white/15` → `#c9c9c9` (off track) and `.bg-white/70` → `#ffffff`
(off knob). A `Coming soon` badge is **`bg-orange` (`#f8d481`) with ink text** and sits in the switch column
(right-aligned with the toggles), never beside the label.

## Measured: Settings → Chat (skool.com/settings?t=chat)

Same 780 panel. Blocks: title `20px/700` lh 30, description `16px/400` lh 24 **12** below it, **40** between
blocks (32 between the last block and the community list).
- Blocks in order: `Notifications` + switch ("Notify me with sound and blinking tab header when somebody
  messages me."), `Email notifications` + switch ("If you're offline and somebody messages you, we'll let you
  know via email. We won't email you if you're online."), `Who can message me?` ("Only members in the group
  you're in can message you. You choose what group users can message you from by turning your chat on/off
  below.").
- One **64**-tall row per community: 48×48 avatar (radius 10, red fallback), name `16px/700`, and a
  **142×48** outlined button (radius 4, `0.8px` line, `padding 0 16`) holding a **22px** chat glyph, `ON` /
  `OFF` at `16px/700` grey, then a **10px** chevron. The button opens a 186-wide menu (radius 10, 52-tall
  items) with `Chat on` / `Chat off`.
- The choice is stored as `notification_prefs.prefs.chat` for that `(user, community)` and enforced in
  `can_send_in_conversation` (`supabase/migrations/20261113_01_chat_per_community.sql`), so "Chat off"
  really stops members messaging from that group — the sender sees "… is not accepting messages right now."
  Owners and admins keep their override. `profiles.allow_dms` stays the account-wide server gate
  (default on) but is no longer a switch on this page, and the `Notifications` / `Email notifications` rows
  here read and write the same `notification_prefs` keys as the Notifications tab.
- `Blocked users` is **not** cloned: there is no blocking feature, and an empty placeholder list is
  forbidden. Add the block when blocking ships.
- Every `notification_prefs` write merges into the stored object (`usePrefsStore`), so the chat key and the
  notification topics never overwrite each other.

## Measured: Settings → Notifications (skool.com/settings?t=notifications)

Inside the 780-wide panel (padding 32): heading `Notifications` `20px/700` (30 tall), **24** below it the
global block, **32** below that the community list.
- Global rows: `16px/400` label left, `52×26` switch right, row **26** tall, **24** between rows, no
  dividers and no descriptions. Skool's topics are New follower · Likes · Ka-ching · Affiliate referral;
  we keep the product owner's six (Email notifications … Mentions and replies) plus the WhatsApp
  `Coming soon` badge.
- One section per community the viewer is **in** — membership rows plus communities they created — so a new
  join or a new community appears here by itself, with the founding `noOrSpacors` always first.
- Section header **40** tall: 40×40 avatar (radius 10, red `#df1a1a` + initial when there is no photo),
  name `16px/700` lh 24 at a 16 gap; on the right an optional `Custom` (`16px/400 #909090`) and a 40×40
  button holding Skool's **filled** 12px chevron (`viewBox 0 0 40 25`, `fill="currentColor"`, not a stroke
  icon), 16px gaps.
- `Custom` appears **only when a community is partially switched off** (some on, some off); all-on and
  all-off stay unlabelled.
- Expanded body: `padding-left 56`, **12** below the header, rows 26 tall with a **22** gap. A collapsed
  section is exactly 40 tall. The chevron rotates 180° and the body animates on a 300ms
  `grid-template-rows: 0fr → 1fr` transition (collapsed bodies stay mounted but `inert`).
- A community you joined has **4** topics (Weekly digest email · Daily notifications email · Admin
  broadcast email · Event reminder email); a community you **own** adds **4** admin topics above them
  (Membership request · New post · New customer email · Reported content) → 8 rows, section 414 tall.
- Storage: `notification_prefs`, one row per `(user_id, community_id)` with `community_id = null` for the
  global block; writes are serialised per scope so a fast double toggle cannot land out of order.

## Avatars and covers: never flash the red seal
Skool paints the red `#df1a1a` box only for an account or group that has **no picture**. Placing it
unconditionally on the wrapper made every avatar flash red for the first paint before the image
arrived. Rule: the wrapper carries `bg-[#df1a1a] avatar-shell`, and `app/globals.css` holds
`.avatar-shell:has(img) { background-color: transparent }` (unlayered, so it beats the utility) — the
red therefore only survives on genuine initial-letter fallbacks. Verified on /gonat, /settings,
/noorspacors/about, /discovery and a profile page: **0** wrappers with a picture stay red.
Above-the-fold pictures (header avatar, rail marks, sidebar cover) also carry
`loading="eager" fetchPriority="high" decoding="async"`, and `app/layout.tsx` preconnects to the
Supabase storage origin.

## Measured: member profile page (skool.com/@user?g=group, light)
One 1085 column starting **96** under the top of the page (64 header + 32), split **770 + 42 + 273**:
the activity/communities column on the left, the profile card on the right.
- **Activity**: heading `16px/500` lh 24; card `770 × 186`, radius 10, `0.8px #e4e4e4`, padding
  `16px 24px 16px 58px`. Heat map = **52 week columns × 7 rows of 11×11 cells, 2px gap, radius 2**,
  `grid-auto-flow: column`; empty `#e4e4e4`, activity `#008f53` at 30/50/70/100%. Month labels above
  the grid `13px #909090`; weekday labels Mon/Wed/Fri/Sun `13px #909090` in a 34px gutter; below it
  "What is this?" plus a `Less ▢▢▢▢▢ More` legend, both `13px #909090`.
- **Owned by <first name>**: `h3` `16px/500`, 32 under the card, then **16** to the card. Each row is
  `padding-bottom 24` with a **60×60** radius-10 mark, `16px/500` name, `14px` "N members · Free"
  (11×13 member glyph, 12px gap) and a **gold** `View` button **48 tall, radius 4, `0 32px`, `16px/700`
  ink**, pinned right.
- **Memberships**: heading `16px/500`, card radius 10 with **24** padding; rows **40 tall** (40 avatar
  radius 10, `13px/700` name, `14px` member count + price) laid out **215px wide, 24 column gap, 8 row gap**.
- **N contributions**: row **40** tall `16px/500`, 32 under the card, posts (or
  "<name> hasn't contributed yet.") 32 below it.
- **Profile card** (273 wide, radius 10, `0.8px #e4e4e4`, padding 16): **224×224** round avatar with a
  progress ring (2.2px track `#e4e4e4`, 2.4px level colour) and a **48×48** level badge; then
  `Level N` `16px/500` centred, "N points to level up" `14px #909090` + info glyph, name
  **`23px/700`**, `@handle` `14px/700 #909090`, role `16px/400`, a 1px divider, "Online now" (2px dot)
  and "Joined Oct 12, 2025" rows `16px/400` with 16px icon gaps, a **1px top+bottom** stats strip
  (`18px/500` number over `13px #909090` label, 1px dividers 48 tall, `padding 8 0` for
  Contributions · Followers · Following) and a full-width **48-tall radius-4 hairline** button
  (`Edit Profile` when it is your own card, `Follow` otherwise). `powered by …` sits 16 under the card.
- Nothing is invented: `Follow`/`Edit Profile`, member counts, prices, join date, online dot and the
  contribution list all read real rows; when a picture is missing the red seal carries the initials.

## Encoding: UTF-8 only
Every source file is UTF-8, and any non-ASCII character in copy (`·`, `—`, `’`, `…`, `✓`, `🔒`, Arabic
names) must be written as that character. A `Â`, `â€` or `Ã` sequence in a file is **mojibake** — text
that was decoded as cp1252 and re-saved as UTF-8 — and it leaks straight into the browser tab
(`Settings Â· noOrSpace`, which reads like a stray "A") and into the page. Repair it, never keep it.

## Avatars: one picture everywhere

A person is drawn from **`profiles.avatar_url`** and a community from **`communities.avatar_url`** — the
same value on every surface (feed, comments, notifications, chat, members, leaderboards, reviews,
settings, header, rail, discovery cards). The fallback is always the founding **red tile `#df1a1a`**
with **white** initials (people) or the name's first letter (communities) — never a different grey,
gradient or accent per page, and never dark lettering: `app/theme-light.css` keeps
`.bg-[#df1a1a].text-white` white even though light mode turns generic `.text-white` ink.
A discovery card without a cover shows the community's logo (`avatar_url`) and otherwise the same red
block, never a gradient.

## Omitted on purpose (payments and beyond)

Payments are not built yet, so nothing pretends to work: the ten Skool tabs are all present (Skool's
own empty copy), and the actions we cannot honour are **left out** rather than shown broken —
`Change email`, payout methods and card entry. Everything else on the page is live: profile save,
password change, language, theme (dark/light + SAVE), WhatsApp contact, notification and chat
preferences, and the affiliate programme link.

## Course page row menu (owner, hover a page row)

Skool lists seven rows here. Ours keeps five and drops the two we cannot honour:
`Drip status` (no drip schedule in our model) and `Revert to draft` (a published page cannot go back).
What is left, and what each one really does:
- `Edit page` — opens the page editor (`?md=<id>&edit=<id>`).
- `Change folder` — flyout of the course's folders (`modules`) plus `No folder`, writes `lessons.module_id`;
  **disabled** while the course has no folders.
- `Duplicate` — copies title/body/status/video into a new page right after the last one, named
  `<title> copy`, then opens it.
- `Trials: Can access` / `Trials: Can't access` — `lessons.is_free_preview`, the page a member who has not
  unlocked the course *yet* may still read. It only applies while the gate is progress or time
  (`level` / `time`); a paid (`buy`) or invite-only (`private`) course keeps its full paywall.
  Default is off, so nothing leaks until the creator opts a page in.
- `Delete` — soft-deletes the page (`lessons.is_deleted`) and returns to the course; no `window.confirm`
  because the integrated browser blocks dialogs.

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
localStorage and applied as `data-theme="light"` before paint by `app/layout.tsx`). The user-menu row
reads **`Light mode`** with its switch reflecting the theme that is actually active (`pressed` = light),
so it can never show "on" while the app is light-on-dark or vice-versa; the Language row shows just
`Language` + a chevron and only reveals the options after it is opened.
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


## Measured: editor "Add a video" modal (the toolbar video icon)
Skool opens a modal instead of inserting on click: card **454** wide, `padding 32`, radius 10, `0.8px #e4e4e4`,
white, Material shadow; title `Add a video` at **23/700** lh 34.5; a **388×52** outlined field (radius 4,
`0.8px`) with a 17px link glyph and `padding 0 14 0 8` for the input
(`YouTube, Loom, Vimeo, or Wistia link`); **32px** under it a **388×163** drop zone — `2px dashed #909090`,
radius 10, a 40×27 upload glyph, `Drag and drop video here` then `or select file`; **32px** under that the
footer: `Cancel` **125×48** (`0 32px`, `16px/700 #909090`) and `Add` **96×48** (radius 4, `#e4e4e4` until
the field has a URL, then gold ink). Ours uploads a selected file to storage and inserts a `<video>` node;
a pasted link becomes the 16:9 iframe node.

## Code block = VS Code Dark+
Skool paints code blocks `#f8f7f5`; the product owner wants them to read like VS Code, so ours are
`#1e1e1e` with `#d4d4d4` text, 13.5px monospace, radius 8, `margin 16px auto`, highlighted with
`@tiptap/extension-code-block-lowlight` (+`lowlight`, `defaultLanguage: javascript`) and the token palette
`#569cd6` keyword · `#ce9178` string · `#dcdcaa` function · `#4ec9b0` type · `#9cdcfe` variable/attr ·
`#6a9955` comment. Tiptap keeps highlighting as a decoration, so **the page is re-highlighted in `save()`**
(`withHighlightedCode`) before the HTML is stored, otherwise the read view loses every colour.

## Editor footer `ADD` menu (measured)
186 wide, `padding 16px 0`, radius 10, rows **52** at `14px 15px` `16px/700`, 240 tall for four items,
Material shadow, and it opens **4px below the button, left-flush** — not above it. Skool places it with
Popper (`bottom`, flip on no room): on a 637 viewport the button's bottom was 420 with 217px left, so the
panel stayed at y 424 and was **clamped to 205 and scrolled** rather than flipping. The panel is 201 wide
there only because the visible scrollbar eats 15px; the items stay 186.
Ours does the same: the course page now keeps **192px** under the card (Skool measured 192 below its card),
so the footer has room below and the menu opens downward, clamped to the room it has (verified 205 tall,
4px gap, 186-wide rows at a 900 viewport) and flipping above only when a side is tight.
Skool's items and what ours does: `Add resource link` (URL row →
appends a link line), `Add resource file` (upload → link line with the file name), `Add transcript`
(`.vtt/.srt/.txt` upload → link line `Transcript — name`), `Pin community post` (post link → `Pinned post — url`).

## Header tab marker
Skool underlines the **label**, not the tab: the 4px bar spans the text only. Ours puts a 3px `bg-accent`
(the same token the buttons use) under the label inside the 40-tall tab, so the bar is as wide as the text
and takes the button gold in both themes.

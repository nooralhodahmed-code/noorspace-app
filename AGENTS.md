<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:noor-space-rules -->
# noOrSpace — product rules (non-negotiable)

## RULE 1 — Skool is the source of truth, in every detail
noOrSpace is a Skool clone. Mirror skool.com exactly: UI, layout, spacing, sizes, wording,
flows, step order, naming, plans, prices, empty states, error texts, menu contents.

- **Never invent** features, plans, prices, fields, buttons, copy, or steps.
- If Skool's screen is unknown, **measure skool.com first** (open the live page, read the DOM
  metrics: width, height, font-size, colors, order of items) and then build to those numbers.
- When Skool does something in an odd way, keep the odd way. Do not "improve" it.
- Anything we cannot support yet (e.g. plans/payments) must be **omitted**, never faked.

## RULE 2 — No mock data, no dead UI
Every control must do something real. No placeholder lists, no disabled "coming soon" rows.

## RULE 3 — Signed-in users never see signup
If a session exists, skip account fields entirely. Creating a community as a signed-in user
asks only what Skool asks (group name), never name/email/password again.

## RULE 4 — Keep `AGENTS.md` honest
When Skool's behaviour is verified/measured, note the numbers here so later work matches.
<!-- END:noor-space-rules -->

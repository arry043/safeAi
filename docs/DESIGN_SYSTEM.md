# Pulse design system

Pulse uses a light operations workspace, an indigo pulse mark and compact typography. Keep historical scope explicit. The dashboard uses section links in a sidebar from 1280px and a top bar below that. Only show operational status when supported by readings.

## Palette

[Global CSS](../src/app/globals.css) defines the following role pairs.

| Variables | Values |
| --- | --- |
| --background, --surface, --subtle | #f8fafc, #fff, #f1f5f9 |
| --primary, --hover, --tint | #4f46e5, #4338ca, #eef2ff |
| --heading, --body | #0f172a, #334155 |
| --secondary, --muted, --border | #475569, #58687f, #e2e8f0 |
| --success, --warning, --critical, --info | #15803d, #b45309, #b91c1c, #1d4ed8 |

Measured contrast is 5.67:1 for muted text on white, 7.07:1 for badge text on tint and at least 5.02:1 for status text on white. Keep light borders decorative. Use muted borders on fields.

## Type and layout

Use bundled Geist Sans. At a 16px root, the page heading scales from 24 to 30px. Section headings use 18px, metric headings and body 15px, tables 13px, supporting copy 14px and KPI values 26–32px. Use tabular numerals for values, scope and tables. Body line height is 1.5, heading and value line height 1.25 for the page title and KPIs.

Use a 4px scale (4, 8, 12, 16, 20, 24, 32, 40, 48). Center the 1440px maximum container with fluid 16–48px gutters. Cards use 12px corners, a 1px border, a 1px downwards shadow with 2px blur at 4% opacity and 20px padding. At 48rem and up, use three KPI columns with 16px gaps. Below that, stack cards with 12px gaps and reduce card padding to 16px. Table cells use 12px vertical and 16px horizontal padding. Keep horizontal scrolling inside .table-wrap. At 1024px and below, pin the service column and reduce horizontal cell padding to 10px. Partial spend labels use warning text on #fffbeb. The native summary toggles notes with click, touch, Enter or Space.

## Interaction and accessibility

- Use .button for secondary actions, .button.primary for the main action, .button.icon with an accessible name and .field for labeled inputs and selects. Minimum control height is 44px.
- Keep the skip link first, one H1 and visible 3px focus outlines. Hide decorative icons from assistive technology. Pair .badge status colors with text. Announce loading once and expose unavailable values in words.
- Transition only control backgrounds and borders over 120ms. Remove transitions under reduced motion.
- Future charts should use primary for the main series, secondary for comparison and critical for confirmed warnings. Add labels, differing line styles and a table alternative. Leave missing observations as gaps.

## Filters, evidence and trends

- Group service, search, dates, Apply and Reset above the cards. Let presets wrap and keep the displayed dates visible during editing. Inline errors use critical text and an invalid field border. Selected buttons use indigo tint and aria-pressed.
- Place performance before quality in Needs attention. Give the leading finding an indigo edge and show the signed change alongside the two rates. Use explicit coverage and unavailability text. Group repeated issues behind native disclosures.
- Use a right-aligned native dialog up to 560px wide. At phone widths it fills the viewport. Keep Close in a sticky header, lock page scrolling and restore focus after dismissal.
- Use one 272px linear chart with horizontal guides. Larger amber points show partial values. Leave missing points disconnected. Offer keyboard inspection and a chronological daily table. Keep numerical cells right aligned. Use buttons, directional arrows and aria-sort for the breakdown.
- Below 1024px keep navigation compact. The attention and chart sections remain in the page flow. Table scroll regions keep the service or date visible while moving horizontally.

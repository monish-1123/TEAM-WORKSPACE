# WORKSPACE-DESIGN.md: app interface style reference (Notion workspace)

> **Look:** `design-reference.webp` is now the final look. It replaces every colour, glass and type rule below. Layout and feature rules still apply where they do not conflict. Colours come from the Dusk palette in `src/app/globals.css`, not from that image: neutral white or charcoal surfaces, deep indigo `#3B2F7A` for the main action, and amber, sky blue, terracotta and green that each mean something (due dates, status, who, which space).

Source: a signed-in Notion workspace viewed at 1440 x 900 on 2026-12-22, in light and dark mode.
Screens studied: table view, card gallery, board view, and an open document.

Use this as a style guide for an original app. Do not copy Notion's name, logo, mascot, icons or font files.

**Accuracy:** sizes and colours were read from screenshots, not from the site's code. Expect sizes to be within about 2px and colours to be close, not exact. Items marked [suggested] are recommendations, not observations.

## 1. The style in brief

- Two areas: a slightly tinted sidebar and a plain content area.
- Quiet interface: grey text, thin lines, almost no shadows.
- One blue button per screen for the main action.
- Colour is used for meaning: tags, statuses and page icons.
- Compact rows, but generous space around the page title and document text.
- The same page frame holds every view: table, board, gallery or document.

## 2. Tokens

```css
:root {
  --bg: #ffffff;
  --sidebar: #f8f8f6;
  --selected: #e3e2e0;
  --pill: #ebebe9;
  --view-tab: #f3f3f3;
  --card: #ffffff;
  --line: rgba(0, 0, 0, 0.08);      /* suggested */
  --text: #2c2c2b;                  /* suggested */
  --text-2: #5f5e5b;                /* suggested */
  --text-3: #91918e;                /* suggested */
  --action: #5683d1;
  --action-text: #ffffff;

  --font: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; /* suggested */

  --sidebar-width: 270px;
  --topbar-height: 44px;
  --row-nav: 30px;
  --row-table: 37px;
  --doc-width: 708px;

  --radius-tag: 4px;
  --radius-control: 6px;
  --radius-card: 10px;
  --radius-pill: 9999px;
}

/* Dark mode: smoky glass. Slate glow behind the app; blur only on sidebar, top bar and pop-ups;
   solid cards and tables; 16px card corners; blue for main buttons and highlights, red for alerts and overdue. */
[data-theme="dark"] {
  --bg: #14171a;
  --sidebar: #1c2029;
  --panel: #252d35;
  --card: #22262f;
  --raised: #2d313e;
  --input: #101213;
  --selected: #5c5f62;
  --glow: #45515e;
  --action: #3144dc;
  --action-pressed: #2837cf;
  --accent-red: #e1545e;
  --text: #ffffff;
  --text-2: #b4bac4;
  --line: rgba(255, 255, 255, 0.10);
  --link: #9aa5ff;
}
```

### Tag and status colours

| Colour | Light background | Dark background |
|---|---|---|
| Grey | `#e6e5e3` | `#605f5d` |
| Blue | `#d8e2f6` | `#4c5d83` |
| Brown | `#e8e0da` | `#655549` |
| Yellow | `#ede4c8` | `#786436` |
| Red | `#f5e0db` | `#7d4e44` |
| Purple | `#e3daed` | `#5d4e6f` |

Tag text is a dark shade of the same colour in light mode and near-white in dark mode.

### Board column colours (light mode)

| Status | Column | Status pill | Dot |
|---|---|---|---|
| Not started (grey) | `#f9f8f6` | `#e0dfdd` | grey |
| In progress (blue) | `#f6f9fe` | `#d5deef` | `#5c85c3` |
| Review (orange) | `#fbf7f4` | `#e9d8cc` | `#b38957` |
| Done (green) | `#f7f9f6` | `#d5e1d8` | `#71967d` |

## 3. Typography

Sizes are estimates from the screenshots.

| Role | Size / line height | Weight |
|---|---|---|
| Document title | 40 / 48px | 700 |
| Table, board or gallery page title | 32 / 38px | 700 |
| Heading 1 in a document | 30 / 36px | 600 |
| Heading 2 in a document | 24 / 30px | 600 |
| Document text | 16 / 24px | 400 |
| Table text, sidebar, controls | 14 / 20px | 400 |
| Item names in tables and cards | 14 / 20px | 500 to 600 |
| Sidebar section labels | 12 / 16px | 500 |

## 4. App frame

```
+--------------+--------------------------------------------+
| Sidebar      | Top bar: breadcrumb        actions         |
| 270px        +--------------------------------------------+
|              | Optional cover image, full width           |
| scrolls on   | Icon + page title                          |
| its own      | View tabs            view tools  [+ New]   |
|              | Content: table, board, gallery, document   |
| account row  |                                            |
+--------------+--------------------------------------------+
```

- The sidebar and content scroll separately. A thin line divides them.
- Table and board pages start about 104px from the sidebar. Wide tables and boards scroll sideways.
- Documents use a centred column about 708px wide.
- The optional cover image is about 178px high and spans the content area.

## 5. Components

**Sidebar, top to bottom**
1. Icon buttons: collapse on the left, inbox and new page on the right
2. Search field, about 31px high, with a shortcut hint on the right
3. Mode switcher: the active mode is a pill with icon and label; the others are icons only
4. Quick links such as New page and Library
5. Sections with small grey labels, and nested pages beneath
6. Optional checklist card with a thin progress bar
7. Account row fixed at the bottom

**Sidebar item:** about 30px high, icon then label, rounded corners. Nested items are indented about 8px. The selected item has a grey background and darker text, with no coloured marker.

**Top bar:** about 44px high, no visible bottom border. Breadcrumb with icons on the left. Last-edited time, Share, copy link, favourite and more-menu on the right.

**View tabs:** pills about 32px high with icon and label. Only the active tab has a background.

**View tools:** a row of small grey icons (filter, sort, automation, AI, search, settings), followed by the blue button.

**Main button:** blue, white text, about 27px high, 6px radius. It is split: the label creates an item and the arrow opens options.

**Table**
- Header about 35px high: grey icon showing the field type, then the field name
- Rows about 37px high with thin horizontal lines and fainter vertical lines
- No outer border, striping or header background
- Name column about 280px wide, others about 200px
- The last row is a grey "+ New" action

**Tag:** 4px radius, about 20px high, 6px side padding, no border. Used for categories.

**Status:** pill shape with a small coloured dot before the label. Used for progress, so it looks different from a tag.

**Board**
- Columns about 275px wide with a 12px gap, a very pale tint and rounded corners
- Column header: status pill, then the item count in the same colour
- Cards: about 260px wide, white, thin border, very faint shadow, 8px gap
- Card content: icon, name (may wrap), then small details such as a date
- "+ New" sits in each column in that column's colour

**Gallery:** three cards per row, about 312px wide with a 14px gap. Card has an icon, name and tags. The "new" card is an outline only.

**Document page**
- Large icon (about 64px) above the title, then grey page actions
- Properties listed in rows about 38px high: icon and label on the left (about 168px), value on the right
- Comments, a thin divider, then the text
- A small outline of short lines at the far right shows position in the page

## 6. Rules for Claude Code

Do:
- Build the frame first (sidebar, top bar, content), then add views inside it.
- Use the variables above for every colour, and support both themes.
- Use one blue button per screen; keep all other controls grey.
- Use tags for categories and dotted pills for status.
- Put a quiet "+ New" action at the end of every list, column and gallery.
- Use one icon set with a consistent line weight. [suggested]
- Give every icon-only button an accessible label and a visible focus outline. [suggested]
- Below about 768px wide, hide the sidebar behind a menu button. [suggested]

Do not:
- Add heavy shadows, gradients, thick borders or coloured sidebars.
- Put tables inside bordered cards.
- Use blue to show the selected sidebar item.
- Copy Notion's logo, mascot or icons.

## 7. Not confirmed

- Hover, focus, open-menu, pop-up and drag states
- Mobile layout
- Dark-mode board colours
- Calendar, timeline and settings screens
- Exact font family and exact text and border colours

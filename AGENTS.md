# Koel Labs website: notes for agents

This is the koellabs.com Next.js app (App Router, Tailwind v4). Read this before adding pages, blog
posts or figures. Build from the approved components below instead of writing new styles. Most of
these rules exist because a new post got them wrong.

## Brand

- Koel Labs is the research lab. Keep koellabs.com research-focused. Slay Speech is a separate
  product with its own branding: link to it, but don't copy its fonts or colors.
- Fonts: Inter for UI and headings. Post body text uses Source Serif (`sourceSerif` from
  `@/app/fonts`). Never Open Runde; that's Slay Speech's font.
- Colors:
  - Neutrals carry the design: `black`, `neutral-600` for secondary text, `neutral-200` borders,
    `neutral-50`/`neutral-100` fills.
  - Brand blues: `#3779B5` (primary data color, status dots) and `#154063` (dark navy, second data
    series). Use `neutral-300` for a third, de-emphasized series.
  - Links and category labels use `sky-600`.
  - Don't introduce tints like `sky-50` panels, `amber`, `slate`, or gradients for content boxes.
- Shape: frames are `rounded-3xl`, cards inside them `rounded-2xl`, controls `rounded-xl` or
  `rounded-[14px]`. Borders are 1px `border-neutral-200`. No drop shadows on content.
- Type: headings are `font-semibold` with tight tracking (`tracking-tighter` for page titles,
  `tracking-[-0.01em]` to `-0.03em` for card titles). Small captions get slightly open tracking
  (`tracking-[0.01em]`).
- Press feedback: buttons shrink slightly on press: `transition-transform active:scale-[0.98]` for
  large surfaces, `active:scale-[97%]` for regular buttons. Never more than that.

## Page shell

Every page uses the sticky `Header` (`@/components/ui/header`), `Footer`
(`@/components/sections/footer`) and the striped band between sections:

```tsx
<div className="flex h-[50px] w-full items-start justify-center overflow-hidden border-y bg-neutral-50">
  <StripePattern />
</div>
```

`app/not-found.tsx` is a small, current example of a full page.

Buttons come from `@/components/ui/base/button`: the default (black) variant for the main action,
`variant="outline"` for the secondary one. Wrap links with `asChild`.

Images go through `SiteImage` (`@/components/site-image`), never a bare `<img>`.

## Blog posts

Posts live in `app/blog/posts/<name>.tsx`. Each exports `metadata` (type `Metadata` from
`app/blog/posts.ts`) and a default component. Copy the structure of a recent post such as
`tts-pronunciation-control-leaderboard.tsx` or `reading-speech-spectrograms.tsx`.

### Approved components (`app/blog/blog-components/`)

| Component                                       | Use it for                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `BlogBody`                                      | Outer wrapper of every post.                                           |
| `BlogHeading`                                   | Category pill, title, authors and date.                                |
| `BlogHeroImage`                                 | The cover at the top (1600×900).                                       |
| `BlogDecorations`                               | Side decorations; place inside the body column.                        |
| `BlogSubheading`                                | Section headings inside the body.                                      |
| `BlogImage`, `BlogFigure`                       | Static images and figures with a caption.                              |
| `BlogCode`                                      | Code blocks.                                                           |
| `BlogPanel`, `BlogPanelCard` (`panel.tsx`)      | Any interactive or data figure: listening examples, charts, explorers. |
| `AudioPlayer`, `AudioClip` (`audio-player.tsx`) | Every audio clip. `AudioClip` adds the small caption above the player. |

Body column:

```tsx
<div className="relative mx-auto mt-12 max-w-3xl">
  <BlogDecorations />
  <div className={`relative flex flex-col text-lg tracking-[-0.010em] ${sourceSerif.className}`}>
    <p className="mb-4">…</p>
  </div>
</div>
```

### Figures

Wrap every figure in `BlogPanel`. The title and description sit straight in the frame. Put content
in `BlogPanelCard`s; don't wrap the title in a card.

```tsx
<BlogPanel
  title="Hear one sound change while the spelling stays the same"
  description={
    <>
      <p className="mb-3 font-medium text-black">&ldquo;Please say Bakruk again.&rdquo;</p>
      <p>Listen to the start of the invented word.</p>
      <p>Both clips use the same voice.</p>
    </>
  }
>
  <BlogPanelCard title="Fish Audio S3 Pro">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <AudioClip caption="Start with /b/" label="Fish Audio, /b/" src="/blog/<slug>/audio/a.mp3" />
      <AudioClip caption="Start with /p/" label="Fish Audio, /p/" src="/blog/<slug>/audio/b.mp3" />
    </div>
  </BlogPanelCard>
</BlogPanel>
```

- Description: short sentences, one per line. A quoted prompt goes first with `mb-3` below it.
- Bar charts: `h-2.5` rounded bars with `gap-0.5` between segments, colored with the brand blues
  above, a dot legend underneath, and numbers in `tabular-nums`.
- Tables: `rounded-2xl border border-neutral-200 bg-white font-sans text-sm/6`, header row
  `border-b bg-neutral-50`, wrapped in `overflow-x-auto` so they scroll on phones.
- Bigger interactive pieces, like the spectrogram puzzle in `app/blog/spectrogram/game.tsx`, use the
  same frame: `rounded-3xl border p-2` with `rounded-2xl` cards inside.

### Audio

- Use `AudioPlayer`/`AudioClip`, never `<audio controls>`. The player draws the clip's real
  waveform, makes the whole pill the play button, and pauses other clips on the page.
- Put clips in `public/blog/<slug>/audio/` as short mp3s.
- Don't change the player's bar size, spacing or icon by eye. They're matched to the Slay Speech
  app; bar widths snap to whole device pixels so every bar renders the same.

### Links

- Inline links: `className="text-sky-600 hover:underline"`. No permanent underlines.
- Internal links use `next/link` and the full path: `/blog/<slug>`, not `/<slug>`.
- Only link to pages that exist. Check the slug in `app/blog/posts/` before linking another post.

### Covers and share images

Each post needs `public/blog/<slug>/cover.webp` (1600×900) and `og.jpg` (1200×630). Fit the source
image with white padding (sharp, `fit: 'contain'`, white background), then run
`npm run images:generate` to update `lib/generated/images.json`. Set `image` and `socialImage` in
the metadata.

### Summary

The `summary` shows on the blog index. Write it in the site voice: plain, first person plural
("Our…", "We…"), specific about what the post covers. Aim for about four lines on the index card at
desktop width.

## Before you finish

- Run `npx prettier --write` on changed files from the repo root, so it picks up the repo config.
- Type-check with `npx tsc --noEmit -p .`.
- Check the page at desktop and phone width (390px) for horizontal overflow, and play any audio.
- Don't commit `.claude/` or `tsconfig.tsbuildinfo`.

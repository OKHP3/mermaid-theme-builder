# Hard-Launch Materials — v1.0.0

Facts, drafts and a day-by-day plan for the v1.0.0 public launch on Hacker News, Reddit, and Product Hunt.
**Do not post until every item in the Launch Checklist below is ticked.**

---

## Launch Checklist

Complete every item before triggering any post.

**The product is ready**

- [ ] Every v1.0.0 box in the [roadmap](docs/roadmap.md#v100--public-release) is checked, and the tag and GitHub release are published. That list is kept only there.
- [ ] `package.json` and the `index.html` description both say 1.0.0, and `node scripts/check-doc-truth.mjs` exits 0
- [ ] All browser tests pass in CI on the tagged commit
- [ ] The live site and the overkillhill.com project page both show v1.0.0

**The launch material matches it**

- [ ] The owner has confirmed the product name
- [ ] README screenshot and the six gallery screenshots are retaken after the version changes (see Gallery Plan below)
- [ ] Every count and version in the copy below matches the live app
- [ ] Hacker News lets the posting account submit a Show HN
- [ ] Optional: demo video retaken so that it shows the new version

**Not required:** directory listings. Someone else decides when they appear, so
they can't hold up a launch. The awesome-diagramming pull request was closed
without a merge, and the agentskills.my form sends nothing.
[DISTRIBUTION.md](DISTRIBUTION.md) tracks each one.

---

## Hacker News: Show HN

**Status:** Fact sheet only. Jamie writes the post.

Hacker News asks people not to post generated text, and Show HN posts are where that shows first. So this section holds facts and questions, not copy to paste. See the [guidelines](https://news.ycombinator.com/newsguidelines.html) and the [Show HN rules](https://news.ycombinator.com/showhn.html).

**Before writing:** open [news.ycombinator.com/showlim](https://news.ycombinator.com/showlim). When we checked on December 31, 2026, Show HN was restricted for newer accounts. If your account can't post there, take part in other threads for a few weeks first. Don't ask someone else to post it.

**Title:** start with `Show HN: Mermaid Theme Builder`, then say in plain words what it does. Hacker News titles stop at 80 characters. Leave out "governance", "workbench" and "enforcement".

**Link:** the live app. People can try it without an account, which Show HN requires.

**Answer these in your own words, in about 150 to 250 words:**

1. Which diagram first made you want this? What did it look like, and where did it look wrong?
2. What did you believe about Mermaid theming that turned out to be false? One candidate: that setting a theme variable always does something.
3. What does it do today that you use yourself?
4. What does it do badly? Name one thing before someone else does.
5. What do you want to know from the people reading?

**Facts to draw on. Check each one on launch day:**

| Fact | Where to check it |
|---|---|
| It themes 34 diagram types and recognizes 35 | Compare samples in Compose, and `node scripts/check-doc-truth.mjs` |
| 1,135 of 8,436 labels in its own themes were below WCAG AA in 0.12.1. Version 0.13.0 had 10 | [`docs/legibility.md`](docs/legibility.md) |
| A test on 6,432 diagrams found two problems that were our own color choices | [`docs/mermaid-review/corpus-theme-check.md`](docs/mermaid-review/corpus-theme-check.md) |
| Diagram text stays in the browser unless you open it in Mermaid Live. The site records an anonymous pageview with Plausible and loads Google Fonts | [`README.md`](README.md) |
| Other tools edit Mermaid themes visually, including Mermaid Studio and mermaid.design | [`docs/product-positioning.md`](docs/product-positioning.md#competitive-differentiation) |
| MIT license, no account, no backend | [`LICENSE`](LICENSE) |

**Questions to expect:**

| Question | Facts for your answer |
|---|---|
| Why not write the front matter by hand? | For one diagram, do that. The app helps when there are many diagrams, several destinations, or a person who has to approve the colors |
| How is this different from mermaid.design? | Both are free, visual and need no account. This one is open source, exports for a named destination, measures label contrast in the preview, and checks a repository for drift |
| Is it official? | No. It is an independent project, not affiliated with Mermaid or Mermaid Chart |
| Did AI write it? | Answer truthfully, in your own words. The commit history shows it |
| Does it work in Notion, Confluence and others? | Send people to the [compatibility page](docs/renderer-compatibility.md). It says which destinations have been checked and which have not |

---

## Reddit Post

**Status:** Draft for r/SideProject. Edit it until it sounds like you, and read the sidebar rules the same day.

**Title:**

```
I built a free tool that restyles Mermaid diagrams without changing what they say
```

**Body:**

```
I kept seeing the same thing: someone asks for more consistent colors, and the diagram that comes back says something slightly different. An arrow is gone. A "no" branch turned into a straight line.

I wanted style to be a separate job, the way CSS is separate from HTML.

So I built Mermaid Theme Builder. You paste a diagram, pick colors, say where it's going, and copy code that targets that place. It tells you when a color does nothing for the diagram on screen.

The part that surprised me: I measured my own themes, and 1,135 of 8,436 labels were too low in contrast to meet the usual accessibility standard. That's fixed now, except for 10 labels in one example that sets its own colors.

It's free, MIT licensed, and there's no account. Your diagram text stays in your browser unless you open it in Mermaid Live. The site counts anonymous pageviews.

App: https://okhp3.github.io/mermaid-theme-builder/
Source: https://github.com/OKHP3/mermaid-theme-builder

It's an independent project, not affiliated with Mermaid or Mermaid Chart.

If a theme looks wrong where you publish, tell me the site and the diagram type. That's the report I can use most.
```

---

## Product Hunt Listing

**Status:** Draft. Change it into your own words where it doesn't sound like you.

**Name (40 characters or less):** `Mermaid Theme Builder`

**Tagline (60 characters or less):**

```
Restyle Mermaid diagrams without touching what they say
```

**Description (500 characters or less):**

```
Pick colors for a Mermaid diagram, see it change, and copy code made for the place you publish, such as GitHub, GitLab or Notion. It themes 34 diagram types, measures label contrast in the preview, and can theme the diagrams you choose in a Markdown file. An agent skill checks a repository for diagrams that lost the team theme. Free, MIT licensed, no account. Independent, and not affiliated with Mermaid or Mermaid Chart.
```

**First comment:**

```
Hi, I'm Jamie.

I started this after noticing how often a request for more consistent colors changed a diagram that already explained the process correctly. I wanted to approve the content once and keep it through every visual revision.

So the diagram stays as text, the style lives on its own, and the app puts them together for the place you publish.

Three things to try:

1. Paste a diagram you already have and switch the destination between Mermaid Live and GitHub. Watch the code change.
2. Paste someone else's themed diagram into Extract. You get their colors back.
3. Paste a whole Markdown file into "Theme a document" and choose which diagrams get the theme. The text around them stays as it was.

What it won't do: guarantee the same result on every site. Several destinations still need a real check, and the compatibility page says which.

Where do you publish your Mermaid diagrams, and what goes wrong there?
```

### Gallery Plan

Product Hunt asks for gallery images of 1270×760 and a thumbnail of 240×240. The current images are 1280×800 and show version 0.15.0. Take them again at the launch version with `node scripts/capture-gallery.mjs`, after changing the size in that script. The captions below replace the ones in `docs/gallery/captions.md` when the images are retaken.

| # | Screen | Caption |
|---|--------|---------|
| 1 | Apply, themed flowchart with GitHub chosen | "Pick where the diagram is going. Copy code made for it." |
| 2 | Apply, export preview open | "See the exact code before you copy it." |
| 3 | Compose, live diagram | "Change a color and watch the diagram follow." |
| 4 | Extract, colors read from pasted code | "Get the colors back out of a diagram you didn't write." |
| 5 | Reference, what each color controls | "See which colors each diagram type reads." |
| 6 | Compose, compare samples | "One theme, 34 diagram types." |

**Video:** `docs/demo-apply-tab-loop.mp4` (about 29 seconds). Record it again at the launch version with `scripts/record-demo.mjs`, so that the version on screen is right.

---

## Platform-Specific Notes

### Hacker News
- Every submission starts in the new queue. There is no way to send one straight to the front page.
- Don't ask anyone to vote or comment, in public or in private.
- Post when you have about three free hours afterward. That matters more than the hour on the clock.
- Write replies yourself. The rule on generated text covers comments too.

### Reddit
- Start with r/SideProject. Post in one community, read the replies, and only then consider another.
- r/ClaudeAI fits the skill, not the app. Community trackers report that it wants projects built with Claude and some account history. Check its sidebar.
- Skip r/opensource unless its rules have changed. It reportedly excludes projects with a single maintainer or an AI purpose.
- r/programming takes technical write-ups, not product posts. The contrast measurement could be one.
- We couldn't confirm that r/mermaidjs or r/devtools is active. Look before planning around them.

### Product Hunt
- Ask people to look and to say what they think. Never ask for an upvote. Product Hunt [says so directly](https://help.producthunt.com/en/articles/17734384-5-how-to-promote-your-launch-and-what-to-avoid).
- Post it from your own account. You don't need a separate hunter.
- A launch day starts at 12:01 AM Pacific, which is 2:01 AM Central. Schedule it.

---

## Launch Week Runbook

One site at a time, over about eight working days. Move to the next only when the last one is quiet.

| When | Do this | Stop if |
|---|---|---|
| 7 days before | Close the checklist above. Check the competitor table again. Take new screenshots | A gate is still open |
| 1 day before | Open the live app in a private window, on a phone and a computer. Theme a diagram, export it and paste it into a GitHub comment preview. Install the skill from the README on a clean account | Any step fails |
| Day 1, Tuesday | Publish the project page update and the LinkedIn post | The project page shows an old version |
| Day 2, Wednesday | Show HN, if your account can post. Stay for three hours | The app is down |
| Day 4, Friday | Reddit, one community | You still owe Hacker News replies |
| Day 8, the next Tuesday | Product Hunt | A bug from the first week is still open and hits new users |
| Day 10 | Write down what people asked, what broke and who came back. Open issues for the repeats | |

**If something breaks:** say so in the thread first, then fix it. If the fix takes more than an hour, roll back to the previous release and say that too.

**What to count:** people who came back, problems reported with a real diagram, and working installs. Stars and votes are a side effect.

# Open Reflections · Project handover

28 December 2026 · Public development · [Start here](README.md)

## Current state

Start with [the guide](site/index.html) or [the year-end reset](site/reset/index.html). Readers choose Year or Quarter, then Just me or Together. The annual list has four questions. Its map shows eight guides under Start here and six under More guides. There’s no quarterly guide for two yet, so that view asks for suggestions. Keep 10Q in the README until closer to the next round. The website collects no writing. The GitHub template is optional. See [what a listing means](EDITORIAL.md#what-a-listing-means) for how I choose guides.

| Read | Use it for |
| --- | --- |
| [Product plan](PRODUCT.md) | Reader journey, edition model, agent support, privacy and the proposed catalogue |
| [Editorial standards](EDITORIAL.md) | Reader fit, source attribution and writing style |
| [Pilot](PILOT.md) | Three worked examples and a fictional comparison exercise |
| [Design](DESIGN.md) and [README study](README-concept.html) | Visual direction, original masthead and accessibility |
| [Agent instructions](AGENTS.md) | Session boundaries, resuming a review and contributing safely |

## Decisions to preserve

- Help anyone choose a method before offering agent assistance. Keep a complete free way to finish and retain answers.
- Publish only methods with a clear advantage for a particular reader. Explain when another method fits better.
- Keep independent attempts separate. Compare selected reviews only when asked. Never collect personal answers in this public project.
- Attribute the first-quarter commitment to Steve Schlafman’s annual exercise. Treat a later quarterly reflection as a separate, optional follow-up.
- Keep physical product recommendations and purchase links on hold. Any future commercial link needs a reviewed product, an approved affiliate destination and a clear disclosure. Preserve free access to the method.

## Editorial decisions

Choose a guide for the reader’s situation and explain the trade-off. Human testing and scores aren’t prerequisites for recommending or publishing a method. Ask Marcus to confirm any proposed test or check before building it.

Keep List first. Under “What mattered most?”, Ali Abdaal helps you pick out one lesson and Anne-Laure Le Cunff covers nine areas of life. Name YearCompass in the closed More summary and keep it in the couples list. The [reset](site/reset/index.html#one-question) credits Sam Harris separately from my Wednesday question.

“What do I want next year to be?” holds the two guides that look ahead. Russ Hall shared his approach in [a comment on LinkedIn](https://lnkd.in/p/d4QSqtv8) and agreed to be credited. CGP Grey’s theme is the lighter choice beside it.

Keep the time you suggest distinct from the author’s estimate. I’d allow 60–90 minutes for Tim Ferriss so there’s room to agree dates with other people. [Ferriss gives 30–60 minutes](https://tim.blog/2025/12/26/past-year-review/). The ten-minute suggestion for James Clear is a place to pause if you’re short of time.

## Reading the site figures

In Umami, choose the existing Marcus Bearden website and filter **Hostname** to `reflections.marcusbearden.com`. The guide and reset each count one view on load. Use **Journey** to see the routes readers take. In **Events**, look for these actions.

- **Guide selected** counts a reader opening a guide by selecting its title in the list or picking a point on the map. Default selections and details opened by a link don’t count.
- **Guide link clicked** counts clicks through to the original. Compare `guide`, `author`, `collection`, `group`, `view` and `from` to see which route readers chose. A click can’t tell us whether someone finished a review. Readers choose to open the map, so a higher click count for the default list alone can’t tell us which layout they prefer.
- **Link clicked** covers named links such as the newsletter, social profiles, reset and supporting examples. The shortcut to James Clear counts once here as `Ten-minute start`. Use `link` and `from` to tell them apart. Newsletter registrations are counted separately.
- **Collection changed**, **View changed**, **Map group changed** and **More guides opened** show how people explore the choices. Collection changed reports where the reader lands after choosing When or With. The values are `annual`, `couples`, `quarterly` and `quarterly-couples`. The last one tells you how often couples go looking for a quarterly guide.

Respect Do Not Track and Global Privacy Control. Keep labels in the published HTML. Leave answers, personal identifiers, recordings, link destinations, fragments and arbitrary query strings out of the analytics. Only recognised public referrers and the campaign tags below go with the page address. Unknown referrers are left blank.

## Sharing with friends

Share [the friends link](https://reflections.marcusbearden.com/?utm_campaign=friends). In Umami, filter **UTM Campaign** to `friends` to see visits and clicks from that link. The tag follows the guide, reset and newsletter invitation. It identifies the link, so visits from forwarded copies count too. There’s no separate count of friends who sign up.

## Sharing on X

Use [the X link](https://reflections.marcusbearden.com/?utm_source=x&utm_medium=social&utm_campaign=open-reflections-x-2026). In Umami, filter **UTM Campaign** to `open-reflections-x-2026` for visits and clicks, including forwarded copies. Newsletter registrations still count towards the guide or reset total. There’s no separate registration count for X.

## LinkedIn launch link

The 2026 launch uses `utm_source=linkedin&utm_medium=social&utm_campaign=open-reflections-2026`. On tagged visits, the guide and reset carry those three values to one another and to the newsletter invitation. Umami records the tagged page views. Filter by campaign and hostname to separate the guide from the newsletter. The site stores no campaign cookie. The figures include guide choices and clicks, never answers. Anyone can forward the link, so the figures describe use of the link.

Run `node --test tests/campaign.test.mjs` for the offline examples.

## Updating the site

Before a release, run `node --test tests/journey.test.mjs`. It serves `site/` on your own machine and clicks through it in a headless copy of Chrome, Chromium or Brave. It tries both switches, every name on the map, links to each guide, the keyboard, a phone-width window, what the analytics script would send and the page without JavaScript. It takes under a minute and nothing leaves your machine. Set `CHROME_PATH` if your browser lives somewhere else. The test is skipped when it can’t find one. A phone-width window isn’t a phone, so try a real one after a layout change.

Only publish the contents of `site/`. Keep source links, dates, estimates and warnings together in the HTML. Each row has a permanent ID and its map position in the `data-point` attribute. Each section says what it covers in `data-when` and `data-with`. Keep the comparison available without JavaScript. Never publish the whole checkout.

For a new contributor, start with the pilot and send a pull request focused on one editorial claim or one usability improvement. Please use fictional material throughout.

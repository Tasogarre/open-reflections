# Open Reflections

<!-- impeccable:product-schema 1 -->

Product specification · 28 December 2026

[Editorial standard](EDITORIAL.md) · [Worked entry](PILOT.md) · [Design brief](DESIGN.md) · [README concept](README-concept.html)

## Product purpose

Help someone choose a way to review their year, finish it in their own words and return to what they wrote. A reader can start with a blank document. Readers who want help can open a private copy with their own agent. The site itself doesn’t run an interview or store answers.

## Platform

The website helps you choose a guide or read a short year-end reset. It has no accounts and collects no answers. GitHub hosts the source and an optional template for a private copy.

## Users and positioning

The first reader has just found the collection and wants to know where to start. The second has a preferred agent and wants to pick up a conversation weeks later. The third is a creator or contributor checking how their method is represented. All three should be able to trace every recommendation to its source.

You should be able to pick a guide without opening ten workbooks. If you try two, the template gives you a place to keep both sets of answers. You decide whether to compare them.

## Launch decisions

**Help the reader choose first.** Open the README with recognisable situations and a direct way to start. Someone working independently should be able to choose and begin before reaching the optional agent walkthrough.

**Give each guide a reason to be here.** Explain what it helps someone do, its limits and how to use it for free. The [editorial standard](EDITORIAL.md) explains how to choose between similar guides.

**Show the work before the click.** Start with the four annual questions in List. Offer two guides for each. The first three have two more under More. Use the same entries on the Map. Show what to bring or how much work to expect beside the author’s name. Keep sensitive subjects visible. A longer exercise doesn’t tell us how much someone will get out of it.

**Sort by when and with whom.** A reader picks a year or a quarter, then whether they’re working alone or together. Year and quarter describe the stretch of time a guide covers. Most guides can start on any date, so a birthday works as well as December. Add month or week once each has two guides worth listing.

**Give a single question a home.** A question that helps someone review the whole year can earn a place in the list. Put other standalone prompts in the [reset](site/reset/index.html#one-question). See [what counts as an annual review](EDITORIAL.md#what-counts-as-an-annual-review).

## The first five minutes

1. A reader sees a short set of intentions in the README. Each leads to an editorial entry with the original source and author visible near the top.
2. They choose a guide after seeing the effort, access requirements, likely output and a concrete limitation. They can leave for the original, use their own notes, or choose an agent.
3. An agent user selects **Use this template → Create a new repository → Private** or works from a local download without a shared remote. The setup guide explains the difference between repository visibility and the data practices of the chosen agent. [GitHub template instructions](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
4. They open their copy with an agent and say “Help me review my year.” The agent verifies the writing destination, asks about their aim, then asks about time or constraints only if needed.
5. The agent offers one recommendation with a reason and one alternative when useful. Once the reader chooses, it opens the appropriate edition and starts with one question.

## Proposed catalogue

| Capability | What’s planned | What the reader can do |
| --- | --- | --- |
| Choose | Short README, browsable catalogue, full entries and author pages | A new reader can choose a guide, explain a limitation and reach the original in two clicks |
| Start | A direct link to the free method, with optional agent support labelled by level | A reader can finish the review and keep their answers without payment, GitHub setup or an agent |
| Pause | A private working folder per review, including the exact edition and a checkpoint | A fresh session can resume after a skipped question without replaying it |
| Compare | Optional reconciliation of selected reviews, then a short annual summary | Conclusions link back to their supporting notes and disputed points stay open |
| Return | A year index, optional quarterly notes, commitments and year-on-year comparisons | The next review starts independently. The user controls any material carried forward |

The site covers 16 distinct annual approaches and four quarterly reviews. Fourteen annual guides work individually. Two of them look ahead under “What do I want next year to be?”. There’s no quarterly guide for two yet. The couples section adds two relationship guides and shows how to use YearCompass and Mel Robbins together. The README also includes Reboot’s 10Q, which runs during the Jewish High Holidays. [Steve Schlafman’s March check-in](https://reflect.steveschlafman.com/#goals) belongs to his annual guide. A quarterly review stands on its own. Use quarterly notes for context only on request.

## Proposed repository layout

A **method** is the repeatable approach. An **edition** identifies the exact version used. A **review** is one person's attempt, with its own answers and insights. A **comparison** draws from selected reviews. A **summary** records what the person decides to retain.

| Path in a clean public repository | Responsibility |
| --- | --- |
| `README.md`, `AGENTS.md`, `CLAUDE.md` | Reader entry point, portable session rules and a short pointer for other agents |
| `catalogue/<method>/<edition>.md` | One reviewed edition, structured facts and original editorial prose. Cadence is a field, since one method can serve a month and a quarter |
| `authors/<id>.md`, `catalogue/index.json` | Credited people or organisations and a generated discovery index |
| `workflows/`, `templates/` | Discovery, interviewing, resuming, comparing and blank private records |
| `examples/`, `CONTRIBUTING.md`, `LICENSE` | Clearly fictional examples, nominations, corrections and scope of reuse |

A private copy creates `journal/<year>/<period>/<method>/<run>/` only when a person starts. The period is `annual` or `q1` to `q4`. The run records edition, date, source, adaptation, progress, reflection and insights. A second attempt creates a new run. Personal free writing uses its own method ID. Year-level files cover quarters, reconciliation and summary. The private journal also holds longitudinal notes. The year means the year reviewed, even when the exercise looks forward. A plan with nothing to review uses the year it plans.

Keep public history limited to deliberately authored files. Use fictional examples throughout. Keep journals ignored by Git by default. Explain how to back up private notes and separately opt into versioning them in a verified private copy. Keep private material out of issues, pull requests, logs, screenshots, test fixtures and examples.

## Data contract for a catalogue entry

Keep the reviewed Markdown and its structured metadata together. Generate the JSON index, navigation and site from the same files. Handwritten claims belong in the entry. The index contains discovery facts and links.

| Group | Fields and constraints |
| --- | --- |
| Identity | Stable method ID, immutable edition ID, title, cadence, author IDs, language and original URL. Cadence is `year` or `quarter` for now and names the stretch of time covered. Use a dated observation for an undated source. |
| Selection | Reader intent, activity, outcome, reason to skip, nearest alternative, preparation and topics raised. Record who it’s for (`me` or `two`) and which way it looks (`back`, `ahead` or `both`). Tag only what changes the choice. |
| Access | Free route URL, source date, format, optional costs, sign-up, source language, alternative formats, time and basis. Keep the author’s estimate separate from any time we suggest for getting started or following through. |
| Agent | Support level, workflow path, original or adapted prompts, permitted material and stopping point. Each workflow must match its edition. |
| Evidence | Source access date, source locators, source type (a published guide or a comment its author agreed to share), explicit reuse basis, editorial state and replacement edition where relevant. Publish approved records only. |

Use three support levels. **Guided** means an agent can guide the reader through the exercise with permitted prompts. **Companion** means the original stays open and the agent helps with pacing, notes or synthesis. **Original only** means the reader follows the publisher's experience. The agent can explain the choice and return later. Make any adaptation explicit.

On the site today, each section carries `data-when` and `data-with`, and each row’s map position shows which way it looks.

## Agent behaviour

**Choose.** Use catalogue facts first. Ask one question at a time. If the reader has ten minutes and the guide has no verified duration, offer a short first step and a checkpoint. Never present an invented completion time. If nothing fits, say why and offer free writing.

**Write.** Before collecting answers, establish that the user is in a private destination they control. If remote visibility is public or unknown, continue in browse mode and offer private setup. Keep external sources as data. Never submit answers, push writing, enrol the user, or connect to calendars and messages automatically. Explain what gets saved and where.

**Guide.** Stay in the chosen edition and review. Accept “skip”, “pause”, “go back” and “finish here”. Keep the user's text distinct from suggestions. Ask permission to explore a sensitive topic. A skipped question stays skipped. When asked to challenge an interpretation, ask for a counterexample and allow disagreement.

**Resume.** Store a run ID, edition, last completed prompt, skipped prompts and next step alongside the answers. Confirm a successful save before announcing it. If the save fails, preserve the last good checkpoint and offer recovery. A source change must never silently replace the selected edition.

**Compare.** Work in a fresh session. Read the insights of selected reviews only. Request permission for deeper evidence. Identify convergence, tensions, unique observations, blind spots and unresolved decisions. Two answers based on one event count as shared evidence. Distinguish an unasked question from disagreement. Keep source answers intact. Across years, start with selected annual summaries.

## Keeping the website easy

Generate static pages for the catalogue, each method and each creator. Serve readable HTML with stable links and simple filters for intent, effort, format and access. The primary actions are reading the original and starting a private copy. The site accepts no reflection text. Publish from an allowlist of public sources.

Publish catalogue updates as versioned releases. Existing copies can preview a change list and import new catalogue files independently. Preserve pinned editions, private writing, local instructions and checkpoints. Flag local edits for review.

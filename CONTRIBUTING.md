# Contributing to IGNOU Archive

Thank you for helping learners find the right links, books, papers and contacts.
This site is maintained by volunteers. Every change is reviewed before it goes live,
so the content stays accurate.

## Two ways to suggest a change

**1. No GitHub account needed (recommended for most people)**

- Open the site and click **Feedback** in the header.
- Choose **Suggestion** (or **Bug / error** for something broken).
- Say what should change, the page or tab it is on, and a link to the official
  source (for example an IGNOU page or notice).
- A maintainer reads every suggestion and applies valid ones.

**2. With a GitHub account (for people comfortable with GitHub)**

1. Fork the repository and create a branch.
2. Edit the data file for the section you are changing (see the list below).
3. Open a pull request and fill in the checklist in the pull request template.

## What can be changed, and where

| Section | Where the content lives | Notes |
| --- | --- | --- |
| Quick links | `index.html`, `#links` section | Links must point to official IGNOU or Samarth pages, or to the named free resources already listed. |
| Regional Centre contacts | `index.html`, `#contacts` section | Use the number and email exactly as published by the Regional Centre. |
| Course books | `data/courses.json`, `data/program-courses.json` | One record per course code. |
| Previous year question papers | `data/pyq.json` | One record per paper, with the official PDF link. |
| Assignments | `data/assignments-data.json` | Programme and course codes must match the IGNOU list. |
| eGyanKosh index | `data/egk-index.json` | Generated from eGyanKosh. Please report errors rather than editing by hand. |

After editing any data file (`data/courses.json`, `data/pyq.json`, `data/*.json`), regenerate the HTML and check it:

```
node scripts/build-content.js          # writes index.html, and partials/ for quick links and Regional Centre contacts
node scripts/build-content.js --check  # fails if index.html is out of date
```

Quick links, Regional Centre contacts, the helpdesk list and the course books list
are generated this way. Do not edit the HTML between the `<!-- …:start -->` and
`<!-- …:end -->` markers by hand.

## Standards for every change

- **Official sources only.** Link to ignou.ac.in, samarth.edu.in, egyankosh.ac.in or
  another official IGNOU source. Do not add paid or unofficial copies of study material.
- **One topic per change.** Keep pull requests small so they are easy to review.
- **Check the link.** Open it and confirm it works before you submit.
- **Keep all languages working.** If you change visible text, check that the
  translation keys in the page still exist.
- **No personal data.** Do not add names, phone numbers or emails of individuals,
  except official Regional Centre contacts.

## What happens next

1. A maintainer checks the change against the official source.
2. The maintainer asks for changes if anything is unclear, or merges it.
3. Merged changes appear on the site after GitHub Pages rebuilds (usually within a few minutes).

Suggestions without a GitHub account are applied by a maintainer, who credits the
suggestion in the commit message when it is useful to do so.

## Maintainers

Maintainers review suggestions and pull requests in turn. If a suggestion is not
acted on within two weeks, a maintainer should reply with the reason.

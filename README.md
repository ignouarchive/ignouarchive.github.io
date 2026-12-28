# IGNOU Archive

A free, unofficial student guide for learners of IGNOU (Indira Gandhi National Open University).
It collects programme assignments, previous year question papers, course books, Regional Centre
contacts and notices in one place, in 12 languages.

Live site: **https://archive.letsprepare.in**

> This site is not run by or affiliated with IGNOU. Confirm dates, fees and rules on
> [ignou.ac.in](https://www.ignou.ac.in).

## Features

- **Assignments and programmes:** search by programme and course code, with a generated page for each programme.
- **Previous year question papers** and **course books**, with search and filters.
- **Regional Centre contacts:** find a study centre by state or city, and study centres by the PIN code in their address.
- **Notices, helpdesk numbers and quick links** to official IGNOU and Samarth pages.
- **Languages:** English plus Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia,
  Punjabi, Tamil, Telugu and Urdu.
- **Opens without a connection:** a service worker keeps a cached copy of the core pages, and uses it when the network is unavailable.
- **Themes:** light and dark themes, plus a set of colour palettes.
- **Phone first:** layouts are tested at 360px and 390px in every language.

## How it is built

The site is static HTML, CSS and vanilla JavaScript, hosted on GitHub Pages. There is no framework and no bundler.

- `index.html`, `assignments.html`, `styles.css` and `js/` make up the site.
- `data/*.json` and `data/assignments-data.json`, `data/pyq.json`, `data/courses.json` hold the content.
- `scripts/build-content.js` writes the generated parts of `index.html` and `partials/` from the JSON files.
- `scripts/build-programme-pages.js` writes one HTML page per programme into `programmes/`, and `sitemap.xml`.
- `js/i18n/` holds the translation files. The English strings are in `js/ui-controls.js`.
- `sw.js` is the service worker.
- `auth-worker/` and `db-worker/` are Cloudflare Workers for the optional sign-in and saved-items features.

## Run it locally

You need Node.js and Python 3 (for the local server).

```bash
git clone https://github.com/ignouarchive/ignouarchive.github.io.git
cd ignouarchive.github.io
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Update the generated files

After you edit a data file, regenerate the HTML and check that it matches:

```bash
node scripts/build-content.js            # writes index.html and partials/
node scripts/build-content.js --check    # exits with an error if index.html is out of date
node scripts/build-programme-pages.js    # writes programmes/*.html and sitemap.xml
```

Do not edit the generated sections of `index.html` by hand. They sit between the
`<!-- ...:start -->` and `<!-- ...:end -->` markers.

## Check the data

Open `tools/check-data.html` through the local server and press **Run checks**. The checker reports:

- **Errors** (for example a bad date, a non-HTTPS link or a malformed file). These must be fixed before publishing.
- **Warnings** (for example rows with no course code). These are counted and shown with examples.

Nothing runs when the page loads. The checks run only when you press the button.

## Tests

The smoke tests use Playwright and need the local server running on port 8000:

```bash
npm install playwright
node tests/smoke.js
```

The script runs 19 checks and exits with status 1 if any fail.

## Contributing

Suggestions are welcome, including corrections with a link to an official source. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the two ways to send a change and the standards every change must meet.

Please do not add personal contact details, paid copies of study material or unofficial sources.

## Deployment

Pushes to `main` publish the site through GitHub Pages. Changes usually appear within a few minutes.

## Licence

Copyright (C) 2026 IGNOU Archive

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; see the [LICENSE](LICENSE) file for details.

This licence applies to all of the code and content in this repository, including work committed before this licence was adopted. Copies of earlier versions that were distributed under the MIT licence remain available under the MIT terms to those who received them. Git history has not been rewritten.

## Name and logo

The AGPL licence covers the code. It does not give rights to the name "IGNOU Archive", the logo, or the
archive.letsprepare.in branding. If you publish a fork or a modified copy, please give it a different name
and logo, and say that it is not the official site. This project is not affiliated with IGNOU, and "IGNOU"
is the name of Indira Gandhi National Open University.

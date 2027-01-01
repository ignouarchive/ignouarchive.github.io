# Changelog

All notable changes to IGNOU Archive are listed here, newest first. Versions follow the form
`1.0.<number of commits on main>`, starting with 1.0.181. This follows the spirit of
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added
- Programme pages on phones show one collapsible card per course, with shared values once and matching mediums merged.
- Study centres can be found by the PIN code in their address, and inactive or closed (KIA) centres are labelled.

### Changed
- Assignment tables on programme pages stack into cards on phones instead of scrolling sideways.
- The service worker now removes only its own old caches (`ignou-archive-*`) when it updates.

## 1.0.181 (2026-12-18)

### Added
- Contacts tab: a "Contact us" card (Telegram and email), and the Telegram and WhatsApp community links.
- Translations for the remaining English labels, including the search and centre headings, footers and theme names.
- A data checker (`tools/check-data.html`) that reports errors and warnings in the data files.

### Changed
- Quick links no longer include the community links.
- Programme lists are sorted alphabetically.
- Gold tones in the Tako and Gruvbox themes are softer and easier to read.

### Fixed
- Programme pages now load their language files, so translations appear on them.
- The Regional Centre pincode field uses the site's field style.
- Phone layouts no longer overflow in any language.

## Earlier changes (before 1.0.181)
### 2026-12-17

#### Added
- AdSense verification tags on the home and programme pages.

#### Changed
- The assignments page is open to search engine crawlers.

### 2026-12-12

#### Added
- Notices tab, with filters for Regional Centre, study centre and programme.
- Study centre finder by town or pincode, with 66 study centres from the 13 November 2026 list.
- Question papers (8,045 papers), grouped by programme, with code search.
- Course books, with search that ranks matches by relevance.
- Search across assignments, question papers, notices, quick links and contacts.
- Offline support through a service worker.
- Punjabi, plus translations for the remaining labels in every language.
- 2026-27 assignment rows, with due dates by term.

#### Changed
- Site-wide visual refresh: pill navigation, softer fields and calmer result cards.
- Search results use one shared ordering: exact matches first.

### 2026-12-04 to 2026-12-10

#### Added
- Google sign-in, with saved courses, assignment tracking, student details and a profile panel.
- "Delete my data" option, and a privacy page.
- Feedback form and suggested edits.
- Themes: light and dark palettes, with a theme sheet to choose between them.
- Web app manifest, sitemap, structured data and a Content Security Policy.
- Assignments merged into the home page as a tab.
- Course search across all courses in the assignments data.
- Search results can be downloaded as CSV.

# autumn8builds.com

The Autumn8 Builds company website, served by GitHub Pages.

- `index.html` is the home page. Every page shares the same main menu (Tools, Free tools, Digest, Guides, Glossary, About, Contact); keep them in step when one changes, and the glossary's menu lives in `tools/build_glossary.py`.
- `glossary/` is the government contracting glossary.
  - `glossary/terms.json` is the one place to edit a term: its short definition (used by the (?) help buttons), longer explanation, example and source links.
  - After editing it, run `python3 tools/build_glossary.py` to rebuild `glossary/index.html` and `glossary/help-terms.js`.
  - `glossary/help.js` and `help.css` make the (?) buttons work: a tap or key press opens the short definition with a link to the full entry, and Esc or the × closes it.
- `privacy/` is the plain-English privacy note linked in every page's footer. Update it if the site ever adds a form, analytics or cookies.
- `fonts/` holds Inter and Inter Tight, self-hosted under the SIL Open Font License (see `fonts/OFL.txt`).

# BuiltBench

A static website that lists all the tools in one place. There is no build step: open `index.html`, or host the folder anywhere that serves static files.

## Add a tool

1. Open `tools.js` and copy a block in `TOOLS`.
2. Change its name, category, status, link and text.
3. Optionally save a 3:2 screenshot in `img/` and point `image` at it.

Category links appear once two categories are in use. Search and filters appear at four tools.

The site name and contact email are at the top of `tools.js`. Until an email is set, the contact button opens a new GitHub issue in this repository. The page also has its name in the `<title>` and description in `index.html`, for search engines. The hero and the questions are in `index.html`.

## Ewell

`ewell/` is a separate static app, the BTC and ETH paper trading game. It is hosted as its own site at https://builtbench-ewell.onrender.com. Test its trading rules with `node --test ewell/core.test.js`.

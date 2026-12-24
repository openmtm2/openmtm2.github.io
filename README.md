# openmtm2.github.io

The OpenMTM2 Project's site. GitHub Pages builds it with Jekyll on every push to `main`; nothing has to be built by hand.

## Add or change news

Edit `_data/news.json`. The home page shows the first five items and the News page shows them all, in the file's order,
so a new item goes at the top.

| Field | What it is |
|---|---|
| `id` | Short and unique: lower case letters, digits and hyphens. The item's address is `/news/#id`, so don't change it later. |
| `date` | `YYYY-MM-DD` |
| `title` | Plain text |
| `summary` | One or two sentences of plain text, for the home page |
| `text` | Optional. The whole item, for the News page, in Markdown; `\n\n` starts a new paragraph. Without it the summary is used. |
| `image` | Optional. A picture in `/img/` |

The file must be valid JSON (`python3 -m json.tool _data/news.json`). If it is not, the build fails and the site stays as it was.

## Other things to edit

- `_data/menu.yml`: the side menu.
- `_data/games.yml`, `_data/tools.yml`: the versions on the home page, and the Tools page.
- `_layouts/default.html`, `style.css`: every page's frame and look.

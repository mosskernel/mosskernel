# twankuipers.nl

My website: a terminal, built as one static page. This repository also makes my [GitHub profile](https://github.com/mosskernel), from the same content and theme.

| Folder | What it holds |
| :--- | :--- |
| [`content/`](../content) | Projects, blog posts, about pages and fortunes |
| [`theme/`](../theme) | Colours, fonts, logo, wallpapers and configs |
| `site/` | The website's code |
| [`profile/`](../profile) | The code for the profile README and its images |

You need Node.js 22 or later.

```sh
npm ci
npm run dev      # build the site into dist/, and again on every change
npm run profile  # rebuild README.md and its images
npm test
```

To add a project, put a Markdown file in `content/projects/`. Give it a `card` text to show it on the GitHub profile too, and run `npm run profile`. A push to `master` deploys the site, unless the tests fail or the profile is out of date.

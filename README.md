# suryasreenivasan.github.io

My personal portfolio site: a single page with my projects, a short about section and links.
Plain HTML, CSS and a little vanilla JavaScript. No framework, no build step, no trackers,
no external fonts.

![Screenshot of the site](docs/screenshot.png)

## Features

- Project cards built from one data list, so adding a project is one edit
- Featured card with stats for the main project ([Mario AI](https://github.com/suryasreenivasan/mario-dqn))
- "Coming soon" cards with greyed-out links for projects still being built
- [The workshop](https://suryasreenivasan.github.io/diorama/): a small interactive 3D room where every object is a project
- Light and dark themes: follows your system setting, with a toggle that remembers your choice
- Responsive from phone to wide screen
- Accessible: skip link, visible keyboard focus, alt text, labelled sections, reduced-motion support

## Edit the content

Almost everything lives in [`js/data.js`](js/data.js):

| What | Where |
|---|---|
| Name, one-line intro, bio | `SITE` |
| Footer links (GitHub, LinkedIn, ...) | `LINKS` |
| Project cards | `PROJECTS`: one object per card, in display order |

A project with `diorama: "tank"` (or another object's name) also appears in the 3D workshop, with the
same title, one-liner and links. `WORKSHOP` holds the text for the robot, which has no project of its own.

`featured: true` puts a project in the big cards at the top; everything else becomes a small
card under "More projects". The long `body` text sits behind "Read more".

To turn a "coming soon" card into a real one: change `status: "soon"` to `"live"`, fill in
`open.href` and `source.href`, and optionally add an `image` (put the file in `assets/`).

`index.html` also contains the same name, intro and bio as fallback text for visitors
without JavaScript, plus the page `<title>` and description. Update those too if you change them.

## Run it locally

Open `index.html` in a browser. The 3D workshop uses JavaScript modules, so it needs a local server:

```powershell
python -m http.server 8000
```

then visit http://localhost:8000.

## Deploy to GitHub Pages

The site is served at `https://suryasreenivasan.github.io` when it lives in a repository
named exactly `suryasreenivasan.github.io`.

1. Create an empty public repository named `suryasreenivasan.github.io` on GitHub
   (no README, no license; this folder already has them). With the GitHub CLI:

   ```powershell
   gh repo create suryasreenivasan.github.io --public --source . --remote origin --push
   ```

   Or create it on github.com, then:

   ```powershell
   git remote add origin https://github.com/suryasreenivasan/suryasreenivasan.github.io.git
   git push -u origin main
   ```

2. On GitHub, open the repository's **Settings → Pages**, set **Source** to
   *Deploy from a branch*, branch `main`, folder `/ (root)`, and save.
3. After a minute or two the site is live at https://suryasreenivasan.github.io.
   Every push to `main` redeploys it.

The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

## Project structure

```
index.html        page layout and fallback text
404.html          shown for addresses that do not exist
css/style.css     all styles, light and dark themes
js/data.js        site text, links and project list (edit this)
js/main.js        builds the cards and links, theme toggle
diorama/          the 3D workshop, loaded only on its own page
  js/kit.js       modelling helpers: rounded shapes, wood grain, glow
  js/room.js      the room, the window and the lights
  js/objects.js   one function per object, with its animation
  js/stage.js     camera, depth of field, automatic quality
  js/main.js      mouse, touch, keyboard, cards, driving
  vendor/three/   three.js 0.188.0, unmodified, MIT
assets/           images and favicon
docs/             README screenshot
```

## The workshop

![The workshop: a small model room at night, with a robot, an arcade cabinet, plants, a fish tank and a lighthouse](assets/workshop.jpg)

Every model is built in code from boxes, cylinders and spheres; nothing is downloaded. Some objects really do
what their project does, in miniature: the maze runs Q-learning, the arcade runner finds its jumps by failing,
and the wheels of the robot turn the way real mecanum wheels would. Drag to look around, scroll or pinch to zoom,
or use `Tab` and `Enter`. Without WebGL you get a picture and a plain list of links.

## License

[MIT](LICENSE). The Mario AI preview GIF and chart come from my
[mario-dqn](https://github.com/suryasreenivasan/mario-dqn) project. Super Mario Bros. is a
trademark of Nintendo; this site is not affiliated with Nintendo.

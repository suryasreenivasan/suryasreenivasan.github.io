# suryasreenivasan.github.io

My personal portfolio site: a single page with my projects, a short about section and links.
Plain HTML, CSS and a little vanilla JavaScript. No framework, no build step, no trackers,
no fonts from other sites.

![Screenshot of the site](docs/screenshot.png)

## Features

- A black, picture-first layout: a wall of big pictures at the top, then a list of every other project
- Everything is built from one data list, so adding a project is one edit
- An opening clip that plays by itself only for people who haven't asked for less motion, with a play/pause button
- A 3D scene behind the lower half: all 31,700 attempts my Mario AI made on my laptop, one block each. Scroll to fly through it, drag to turn, point at a stack to read it
- Trailers open in a player on the page, and each has its own link (`#trailer-take-apart`)
- [The workshop](https://suryasreenivasan.github.io/diorama/): a small interactive 3D room where every object is a project
- Responsive from phone to wide screen
- Accessible: skip link, visible keyboard focus, alt text, labelled sections, reduced-motion support

## Edit the content

Almost everything lives in [`js/data.js`](js/data.js):

| What | Where |
|---|---|
| Name, one-line intro, bio | `SITE` |
| Footer links (GitHub, LinkedIn, ...) | `LINKS` |
| Projects | `PROJECTS`: one object per project, in display order |

A project with `diorama: "tank"` (or another object's name) also appears in the 3D workshop, with the
same title, one-liner and links. `WORKSHOP` holds the text for the robot, which has no project of its own.

A `tile` puts a project in the picture wall. Its `size` is `"full"` (whole width), `"wide"` (two thirds),
`"tall"` (the third beside a wide one) or left out (a square, three to a line). Use a picture that still looks
right with its edges cropped. Projects without a tile go in the list under "More projects", with their `image`
shown whole. The long `body` text sits behind "Details".

For a project that isn't ready, set `status: "soon"` and leave out `open.href`.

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
css/style.css     all styles
js/data.js        site text, links and project list (edit this)
js/attempts.js    the 3D scene behind the lower half, plain WebGL
js/main.js        builds the projects and links, trailers, opening clip
scripts/          makes assets/attempts.bin from the training logs
diorama/          the 3D workshop, loaded only on its own page
  js/kit.js       modelling helpers: rounded shapes, wood grain, glow
  js/room.js      the room, the window and the lights
  js/objects.js   one function per object, with its animation
  js/stage.js     camera, final picture, automatic quality
  js/main.js      mouse, touch, keyboard, cards, driving
  vendor/three/   three.js 0.188.0, unmodified, MIT
assets/           images, opening clip and favicon
  tiles/          pictures for the picture wall
docs/             README screenshot
```

## The workshop

![The workshop: a small model room at night, with a robot, an arcade cabinet, plants, a fish tank and a lighthouse](assets/workshop.jpg)

Every model is built in code from boxes, cylinders and spheres; nothing is downloaded. Some objects really do
what their project does, in miniature: the maze runs Q-learning, the arcade runner finds its jumps by failing,
and the robot fetches the balls on its mecanum wheels, scores them and races its own best time. You can drive it too.
Drag to look around, scroll or pinch to zoom,
or use `Tab` and `Enter`. Without WebGL you get a picture and a plain list of links.

## The 3D scene

`assets/attempts.bin` (29 KB) comes from the Mario AI's training logs. Left to right is how far Mario got, front to
back is time, and a row is 200 attempts. Attempts made on Google Colab and by the second trainer are not in it.
It is drawn only while something changes, a slow computer gets a smaller picture, and without WebGL there is a still
one. For people who ask for less motion nothing moves by itself.

```powershell
python scripts/attempts.py path\to\mario-dqn\logs
```

## License

[MIT](LICENSE). The Geist and JetBrains Mono fonts are under the [SIL Open Font License](assets/fonts/OFL.txt). The Mario AI picture comes from my
[mario-dqn](https://github.com/suryasreenivasan/mario-dqn) project. Super Mario Bros. is a
trademark of Nintendo; this site is not affiliated with Nintendo.

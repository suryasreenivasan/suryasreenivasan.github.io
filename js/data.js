/*
 * Everything you are likely to edit lives in this file.
 *
 * SITE     - your name, one-line intro and bio (fills the page header and About)
 * LINKS    - the links in the footer
 * PROJECTS - one object per project card, in the order they appear
 *
 * Project fields:
 *   title    card heading
 *   hook     one-line summary under the title
 *   body     a short paragraph (plain text), shown behind "Read more"
 *   status   "live" or "soon" (soon = greyed links + a "coming soon" badge)
 *   featured true for a big card at the top (the first one is widest); the rest are small cards
 *   image    { src, alt } or omit for a drawn placeholder; add video: "x.mp4" to loop a
 *            silent clip over it (it stays a picture for people who prefer less motion)
 *   stats    optional list of { value, label } shown as small chips
 *   tags     optional list of short words
 *   open     { href, label } the main "try it" link   (label defaults to "Open")
 *   source   { href }        the code link            (label is "Source")
 *   extra    optional { href, label } one more button
 *   trailer  optional { src, poster, seconds } adds a "Watch trailer" button;
 *            link straight to it with #trailer-<title-in-lowercase-with-dashes>
 *   diorama  optional name of this project's object in the 3D workshop (diorama/)
 *
 * WORKSHOP - text for things in the 3D workshop that are not a project of their own
 */

window.SITE = {
  name: "Surya Sreenivasan",
  handle: "suryasreenivasan",
  tagline:
    "I build programs that get better by failing a lot, and write down what I learn along the way.",
  bio: "I teach computers to play games, then spend way too long figuring out why they keep jumping into pits. Right now I'm building AI, tools and games in Java, Python and JavaScript, one failed attempt at a time.",
};

window.LINKS = [
  { label: "GitHub", href: "https://github.com/suryasreenivasan" },
];

window.PROJECTS = [
  {
    title: "Mario AI",
    diorama: "arcade",
    hook: "A neural network that taught itself to beat Super Mario Bros. 1-1 from raw pixels.",
    body:
      "It sees only the screen, and is rewarded only for moving right and reaching the flag. My Java version (Double DQN) trained for about 10 days and got within 430 pixels of the flag. A second trainer in PyTorch (PPO), playing several games at once, then cleared the level with no randomness after about 9 hours on a laptop.",
    status: "live",
    featured: true,
    image: {
      src: "assets/mario-preview.jpg",
      video: "assets/mario-preview.mp4",
      alt: "The AI playing level 1-1: Mario runs and jumps over pipes and Goombas while a side panel shows the network's 84 by 84 grayscale view and how it rates each of its 7 moves.",
    },
    stats: [
      { value: "612,022", label: "step of its first flag" },
      { value: "Cleared", label: "1-1 with no randomness (PPO)" },
      { value: "1.09M vs 4.3M", label: "steps: PPO clear vs DQN" },
    ],
    tags: ["Java", "DeepLearning4J", "Double DQN", "PPO", "PyTorch", "Colab GPU"],
    open: {
      href: "https://github.com/suryasreenivasan/mario-dqn/blob/main/videos/1-1-ppo-clear.mp4",
      label: "Watch the clear",
    },
    trailer: { src: "trailers/mario-ai.mp4", poster: "trailers/mario-ai.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/mario-dqn" },
    extra: { href: "https://colab.research.google.com/github/suryasreenivasan/mario-dqn/blob/main/colab/mario_dqn_colab.ipynb", label: "Open in Colab" },
  },
  {
    title: "Take Apart",
    hook: "Ten machines in 3D. Pull them to pieces, click any part, and hear what it does.",
    body:
      "From an automatic watch to a drone, each machine comes apart with a slider. Pick a part and it moves the way it does in real life while a narrator explains it, with the words highlighted as they are spoken. The watch runs as one simulation, from the winding rotor to the hands.",
    status: "live",
    featured: true,
    image: {
      src: "assets/take-apart.jpg",
      alt: "The Take Apart gallery of 3D machines on a dark studio background.",
      width: 800,
      height: 450,
    },
    tags: ["three.js", "WebGL", "Simulation"],
    open: { href: "https://suryasreenivasan.github.io/take-apart/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/take-apart/docs/trailer.mp4", poster: "trailers/take-apart.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/take-apart" },
  },
  {
    title: "Holdfast",
    hook: "Send a hurricane, an earthquake or a tsunami at a house, the Golden Gate Bridge or the Burj Khalifa.",
    body:
      "Turn it up and things break: the house collapses piece by piece, the bridge loses its road and the tower sheds its glass. Restore puts it all back. The earthquake is a real recording from 1940, and there are five short films rendered in Blender. It also explains 29 design features in plain words, with sources. The damage is an example, not a prediction.",
    status: "live",
    featured: true,
    image: {
      src: "assets/holdfast.jpg",
      alt: "A blue house collapsing in an earthquake, walls and roof falling into a cloud of dust.",
      width: 800,
      height: 450,
    },
    tags: ["three.js", "Engineering", "Education"],
    open: { href: "https://suryasreenivasan.github.io/holdfast/", label: "Open" },
    source: { href: "https://github.com/suryasreenivasan/holdfast" },
  },
  {
    title: "Pangram Derby",
    hook: "26 letters taught themselves to walk. Now they race.",
    body:
      "Every letter from A to Z is a physical creature with hinges and muscles, in a physics engine written from scratch. Each one practiced crossing a room by trial and error, and 23 of the 26 learned to do it. Watch 24 tries of a letter flop and improve, see all 26 learn side by side, then race them.",
    status: "live",
    featured: true,
    image: {
      src: "assets/pangram-derby.jpg",
      alt: "Chunky 3D letters with eyes tumbling across a patterned carpet, with the K in the lead.",
      width: 800,
      height: 450,
    },
    tags: ["Physics simulation", "Machine learning", "three.js"],
    open: { href: "https://suryasreenivasan.github.io/pangram-derby/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/pangram-derby/docs/trailer.mp4", poster: "trailers/pangram-derby.jpg", seconds: 23 },
    source: { href: "https://github.com/suryasreenivasan/pangram-derby" },
  },
  {
    title: "Backstitch",
    hook: "A programming language you can run backward.",
    body:
      "A small language with its own lexer, parser, bytecode compiler and stack-based virtual machine, written from scratch. The in-browser debugger steps forward and backward through every instruction, un-drawing pictures as it goes. Checked against Python on 4,000 random expressions.",
    status: "live",
    featured: true,
    image: {
      src: "assets/backstitch.jpg",
      alt: "Backstitch debugger paused halfway through drawing a fractal tree, showing bytecode, stack and call frames.",
      width: 800,
      height: 450,
    },
    tags: ["JavaScript", "Compilers", "Virtual machine"],
    open: { href: "https://suryasreenivasan.github.io/backstitch/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/backstitch/docs/trailer.mp4", poster: "trailers/backstitch.jpg", seconds: 24 },
    source: { href: "https://github.com/suryasreenivasan/backstitch" },
  },
  {
    title: "Strafe Lab",
    hook: "Plan a robot's autonomous routine, simulate it, and export the Java.",
    body:
      "Draw a routine for an FTC robot on the BIOBUZZ field, for either alliance, watch a simulated mecanum drivetrain try to follow it within 30 seconds, then export code for Pedro Pathing 3. The export compiles against the real library, and its paths match to within 0.05 degrees. Not yet tested on a real robot.",
    status: "live",
    featured: true,
    image: {
      src: "assets/strafe-lab.jpg",
      alt: "Strafe Lab: a planned path and the simulated robot's track on the BIOBUZZ field, with a step list.",
      width: 800,
      height: 450,
    },
    tags: ["Robotics", "Simulation", "JavaScript"],
    open: { href: "https://suryasreenivasan.github.io/strafe-lab/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/strafe-lab/docs/trailer.mp4", poster: "trailers/strafe-lab.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/strafe-lab" },
  },
  {
    title: "Carry the One",
    hook: "Build a working calculator out of switches, one wire at a time.",
    body:
      "Start with two switches and a lamp, and eight steps later you have a machine that adds any two numbers up to 15, made only from parts you wired yourself. Each step asks for a guess, then shows why. To finish, find the broken carry in a closed calculator using nothing but sums.",
    status: "live",
    featured: true,
    image: {
      src: "assets/carry-the-one.jpg",
      alt: "Four adder boxes joined by glowing orange wires, with lamps lit to show that 7 plus 6 is 13.",
      width: 800,
      height: 450,
    },
    tags: ["Education", "Logic circuits", "JavaScript"],
    open: { href: "https://suryasreenivasan.github.io/carry-the-one/", label: "Start building" },
    source: { href: "https://github.com/suryasreenivasan/carry-the-one" },
  },
  {
    title: "Second Arrival",
    hook: "Learn to find an earthquake by reading its waves.",
    body:
      "Every earthquake sends out a fast wave and a slow one, and the wait between them tells you how far away it was. Read the lines from three towns and only one place fits. Then a new earthquake strikes, and you find it without help. The map is invented, but the method is the real one.",
    status: "live",
    featured: true,
    image: {
      src: "assets/second-arrival.jpg",
      alt: "A map where three circles cross at one place, above seismograph lines marked P and S.",
      width: 800,
      height: 450,
    },
    tags: ["Education", "Earth science", "JavaScript"],
    open: { href: "https://suryasreenivasan.github.io/second-arrival/", label: "Find the earthquake" },
    source: { href: "https://github.com/suryasreenivasan/second-arrival" },
  },
  {
    title: "Emberwell",
    hook: "A spinning black hole you can fly around.",
    body:
      "Every ray of light follows Einstein's equations, and so do up to 5.2 million glowing particles. The shadow, the ring of light and the bent stars all come out of the maths. A ten-stop tour explains the science, and you can change the spin, switch effects off, or launch your own light.",
    status: "live",
    featured: true,
    image: {
      src: "assets/emberwell.jpg",
      alt: "A spinning black hole: a bright disk of gas, with its far side bent up over a dark shadow.",
      width: 800,
      height: 450,
    },
    tags: ["WebGL", "Physics simulation", "Relativity"],
    open: { href: "https://suryasreenivasan.github.io/emberwell/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/emberwell/docs/trailer.mp4", poster: "trailers/emberwell.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/emberwell" },
  },
  {
    title: "Rainwright",
    hook: "Raise a mountain and watch rain carve rivers into it.",
    body:
      "Land pushes up out of the sea, water finds its way down, and a smooth hump grows ridges, valleys and branching rivers. Point anywhere to see where the rain that falls there will go, and all the land that shares its river. You can also raise land, sink it or paint hard rock.",
    status: "live",
    image: {
      src: "assets/rainwright.jpg",
      alt: "A block of sea with a green island on it, its grey peaks cut by branching river valleys.",
      width: 800,
      height: 450,
    },
    tags: ["WebGL", "Simulation", "Geography"],
    open: { href: "https://suryasreenivasan.github.io/rainwright/", label: "Open" },
    source: { href: "https://github.com/suryasreenivasan/rainwright" },
  },
  {
    title: "Sixfold",
    hook: "Grow a snowflake by steering the weather it falls through.",
    body:
      "Dry, cold air gives plain hexagons, and damp air near -15 °C gives feathery ferns. Nothing about the shape is drawn or stored: it grows one cell of ice at a time, from rules about water vapour freezing and melting.",
    status: "live",
    image: {
      src: "assets/sixfold.jpg",
      alt: "A six-armed snow crystal glowing blue against a violet sky.",
      width: 800,
      height: 450,
    },
    tags: ["WebGL", "Simulation", "Physics"],
    open: { href: "https://suryasreenivasan.github.io/sixfold/", label: "Open" },
    source: { href: "https://github.com/suryasreenivasan/sixfold" },
  },
  {
    title: "Hushlines",
    hook: "Draw a metal plate, make it sing, and see the shape of the sound.",
    body:
      "Sand jumps off the parts of the plate that shake and settles on the thin lines that stay still. Every shape has its own notes and patterns, worked out from the physics while you wait. People first saw this in the 1780s, with a violin bow and a brass plate.",
    status: "live",
    image: {
      src: "assets/hushlines.jpg",
      alt: "A dark metal plate shaped like a fiddle, with pale sand gathered into curving lines.",
      width: 800,
      height: 450,
    },
    tags: ["Physics simulation", "WebGL", "Web Audio"],
    open: { href: "https://suryasreenivasan.github.io/hushlines/", label: "Open" },
    source: { href: "https://github.com/suryasreenivasan/hushlines" },
  },
  {
    title: "Keepsake",
    hook: "A penalty shoot-out against a goalkeeper who learns your habits.",
    body:
      "Before every kick, a small wooden keeper writes down where he thinks you will shoot, and the more you play, the better he knows you. After 20 kicks he shows you his notebook of your habits. The way to win is to be unpredictable, which is harder than it sounds.",
    status: "live",
    image: {
      src: "assets/keepsake.jpg",
      alt: "A wooden artist's figure dives across a small goal on a desk to stop the ball.",
      width: 800,
      height: 450,
    },
    tags: ["Game", "Machine learning", "WebGL"],
    open: { href: "https://suryasreenivasan.github.io/keepsake/", label: "Play" },
    source: { href: "https://github.com/suryasreenivasan/keepsake" },
  },
  {
    title: "Redwood to Atom",
    hook: "One continuous zoom from a redwood forest to a single atom.",
    body:
      "Scroll from a misty forest into one tree, one needle, one cell and one chlorophyll molecule, down to the magnesium atom at its center, with no cuts. The scale bar always shows how far in you are. Everything is drawn in code and was compared with real photos and published sizes.",
    status: "live",
    image: {
      src: "assets/redwood-to-atom.jpg",
      alt: "Four stops on the zoom: a misty redwood forest, needles with water drops, a leaf cell full of chloroplasts, and one chloroplast up close.",
      width: 800,
      height: 450,
    },
    tags: ["WebGL", "three.js", "Biology"],
    open: { href: "https://suryasreenivasan.github.io/redwood-to-atom/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/redwood-to-atom/docs/trailer.mp4", poster: "trailers/redwood-to-atom.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/redwood-to-atom" },
  },
  {
    title: "Lanternslide",
    hook: "A drifting game where your flame only burns while you slide.",
    body:
      "Drift down a mountain road at night and light the lanterns as you slide past. Hit a wall hard or spin, and the flame blows out, along with everything you haven't kept. It has five roads, medals and a ghost of your best run, with car physics, graphics and sound all made in code.",
    status: "live",
    image: {
      src: "assets/lanternslide.jpg",
      alt: "A car with a tall flame on its roof slides around a mountain bend at night, past glowing round lanterns.",
      width: 800,
      height: 450,
    },
    tags: ["3D game", "Car physics", "three.js"],
    open: { href: "https://suryasreenivasan.github.io/lanternslide/", label: "Play" },
    trailer: { src: "https://suryasreenivasan.github.io/lanternslide/docs/trailer.mp4", poster: "trailers/lanternslide.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/lanternslide" },
  },
  {
    title: "Tetherlight",
    diorama: "tether",
    hook: "A one-button swing game, and an AI that learns to play it while you watch.",
    body:
      "Hold to latch a rope onto the nearest lantern, let go to fling yourself through an endless, randomly built sky. In the AI lab, 100 tiny neural networks learn the game by evolution. The finished brain passes the 2 km mark on 83% of courses it has never seen; my hand-written autopilot manages 5%. You can race its ghost.",
    status: "live",
    image: {
      src: "assets/tetherlight.jpg",
      alt: "Tetherlight title screen: a glowing ball swings on a rope from a lantern above a purple night sky and a lava floor.",
      width: 800,
      height: 420,
    },
    tags: ["Game", "Neuroevolution", "Canvas", "Web Audio"],
    open: { href: "https://suryasreenivasan.github.io/tetherlight/", label: "Play" },
    trailer: { src: "https://suryasreenivasan.github.io/tetherlight/assets/explainer.mp4", poster: "trailers/tetherlight.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/tetherlight" },
    extra: { href: "https://suryasreenivasan.github.io/tetherlight/ai.html", label: "AI lab" },
  },
  {
    title: "RL Playground",
    diorama: "maze",
    hook: "Help Pip, who has never seen a flag or lava, learn six islands by trial and error.",
    body:
      "A game about how machines learn. As Pip practises, good tiles grow into green hills and bad ones sink, so you can see what it has worked out. Earn 18 stars, find 10 hidden field notes, and build your own island. The small, see-through companion to the Mario AI.",
    status: "live",
    image: {
      src: "assets/rl-playground.jpg",
      alt: "Pip, a small purple blob, learning its way through a maze on an island; the path to the flag has grown into green hills.",
      width: 800,
      height: 480,
    },
    tags: ["JavaScript", "Q-learning", "Canvas"],
    open: { href: "https://suryasreenivasan.github.io/rl-playground/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/rl-playground/docs/rl-playground-video.mp4", poster: "trailers/rl-playground.jpg", seconds: 23 },
    source: { href: "https://github.com/suryasreenivasan/rl-playground" },
  },
  {
    title: "Inkling",
    hook: "Draw a doodle and a tiny neural network guesses it, then shows you why.",
    body:
      "A small convolutional network written from scratch in numpy and plain JavaScript. It guesses as you draw, highlights the lines that convinced it, and says when it isn't sure. It got 91.8% of 13,600 drawings it had never seen right, and you can teach it new things.",
    status: "live",
    image: {
      src: "assets/inkling.jpg",
      alt: "Inkling guessing a doodle, with confidence bars beside the drawing pad.",
      width: 800,
      height: 450,
    },
    tags: ["Neural networks", "JavaScript", "numpy"],
    open: { href: "https://suryasreenivasan.github.io/inkling/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/inkling/docs/trailer.mp4", poster: "trailers/inkling.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/inkling" },
  },
  {
    title: "Evolvarium",
    diorama: "tank",
    hook: "Watch natural selection happen, live in your browser.",
    body:
      "Hundreds of creatures with genes for speed, size and sensing compete for food; the ones that leave more babies pass their genes on, with small random mutations. Four guided experiments (speed vs energy, mutation, predators, genetic drift) each show a real trend on live charts in about two minutes, and every run is repeatable from a seed.",
    status: "live",
    image: {
      src: "assets/evolvarium.jpg",
      alt: "Evolvarium running the Hunters experiment: reddish creatures and dark spiky hunters on a petri dish, next to the experiment's explanation.",
      width: 800,
      height: 420,
    },
    tags: ["Simulation", "Biology", "Canvas", "Data viz"],
    open: { href: "https://suryasreenivasan.github.io/evolvarium/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/evolvarium/docs/video.mp4", poster: "trailers/evolvarium.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/evolvarium" },
  },
  {
    title: "Tin Canon",
    diorama: "birds",
    hook: "A puzzle game about cooperating with your own past.",
    body:
      "You are a wind-up tin bird with one short tune to play. When it ends, it starts again, and your last run plays along beside you as an echo that can hold a door open. Twenty-four levels in vanilla JavaScript and canvas, with an exhaustive solver that proves each one can be solved and needs its echoes.",
    status: "live",
    image: {
      src: "trailers/tin-canon.jpg",
      alt: "Tin Canon, a puzzle game where small tin birds hold doors open for each other.",
      width: 960,
      height: 540,
    },
    tags: ["Puzzle", "Canvas", "JavaScript", "Web Audio"],
    open: { href: "https://suryasreenivasan.github.io/tin-canon/", label: "Play" },
    trailer: { src: "https://suryasreenivasan.github.io/tin-canon/docs/trailer.mp4", poster: "trailers/tin-canon.jpg", seconds: 22 },
    source: { href: "https://github.com/suryasreenivasan/tin-canon" },
  },
  {
    title: "Focus Garden",
    diorama: "garden",
    hook: "A Chrome extension that turns staying focused into a cozy garden game.",
    body:
      "Block distracting sites while you study, and every finished focus session grows a plant in your garden (give up early and it wilts). Focus time also grows crops and animals, and on your break you can cook cute food in a mini-game for boosts. Everything stays on your computer: no accounts, no tracking.",
    status: "live",
    image: {
      src: "assets/focus-garden.jpg",
      alt: "Potted plants from the Focus Garden game up close: a flytrap, a smiling star tree and a glowing bluebell, each with a name tag and a little shovel.",
      width: 800,
      height: 450,
    },
    tags: ["Chrome extension", "Manifest V3", "JavaScript"],
    open: { href: "https://github.com/suryasreenivasan/focus-garden#install-unpacked", label: "Install" },
    trailer: { src: "trailers/focus-garden.mp4", poster: "trailers/focus-garden.jpg", seconds: 71 },
    source: { href: "https://github.com/suryasreenivasan/focus-garden" },
  },
  {
    title: "Fogwhistle CTF",
    diorama: "lighthouse",
    hook: "A beginner capture-the-flag set in a foggy harbor town.",
    body:
      "12 original web, crypto, forensics and reversing puzzles that run entirely in the browser. Answers are checked by SHA-256, hints cost points, and every solve explains how real systems defend against that trick. Comes with a solver script and a headless-browser test suite.",
    status: "live",
    image: {
      src: "assets/fogwhistle.jpg",
      alt: "The Fogwhistle CTF home page: a lighthouse shining into the fog beside the heading 'Something is hiding in the fog', with a progress panel showing 5 of 12 flags.",
      width: 800,
      height: 420,
    },
    tags: ["Security", "CTF", "JavaScript", "Python"],
    open: { href: "https://suryasreenivasan.github.io/fogwhistle-ctf/", label: "Play" },
    trailer: { src: "https://suryasreenivasan.github.io/fogwhistle-ctf/docs/explainer.mp4", poster: "trailers/fogwhistle-ctf.jpg", seconds: 23 },
    source: { href: "https://github.com/suryasreenivasan/fogwhistle-ctf" },
  },
  {
    title: "Centsible",
    diorama: "tuner",
    hook: "A pitch tuner and ear trainer that runs in your browser, accurate to a couple of cents.",
    body:
      "Tune guitar, bass, ukulele, violin, cello or your voice with a pitch detector written from scratch (YIN), then train your ear by singing notes and intervals back for a score. Tested on 1,500 synthetic tones; works offline on your phone, and audio never leaves your device.",
    status: "live",
    image: {
      src: "assets/centsible.jpg",
      alt: "Centsible on two phones: a guitar string being tuned in light mode and a violin in tune in dark mode.",
      width: 800,
      height: 420,
    },
    tags: ["Web Audio", "Signal processing", "PWA", "JavaScript"],
    open: { href: "https://suryasreenivasan.github.io/centsible/", label: "Open" },
    trailer: { src: "https://suryasreenivasan.github.io/centsible/docs/centsible-explainer.mp4", poster: "trailers/centsible.jpg", seconds: 23 },
    source: { href: "https://github.com/suryasreenivasan/centsible" },
  },
];

window.WORKSHOP = {
  robot: {
    title: "Practice robot",
    hook: "I do FTC robotics. This one has mecanum wheels, so it can slide sideways. Take it for a drive.",
  },
};

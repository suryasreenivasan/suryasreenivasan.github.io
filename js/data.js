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
 *   body     a short paragraph (plain text)
 *   status   "live" or "soon" (soon = greyed links + a "coming soon" badge)
 *   featured true for a wide card across the whole row
 *   image    { src, alt } or omit for a drawn placeholder
 *   stats    optional list of { value, label } shown as small chips
 *   tags     optional list of short words
 *   open     { href, label } the main "try it" link   (label defaults to "Open")
 *   source   { href }        the code link            (label is "Source")
 *   extra    optional { href, label } one more small link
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
      "A Deep Q-Network written in Java with DeepLearning4J. It sees only the screen and is rewarded only for moving right and reaching the flag; nobody tells it what a pipe or a Goomba is. Replaying the deterministic emulator to start practice runs near where it last died got it to the flag for the first time. The Java version trained for about 10 days on a laptop CPU and Google Colab's free GPU and got within 430 pixels of the flag. A second trainer in PyTorch, using PPO with several games in parallel, then cleared the level with no randomness after about 9 hours.",
    status: "live",
    featured: true,
    image: {
      src: "assets/mario-preview.gif",
      alt: "The AI playing level 1-1: Mario runs and jumps over pipes and Goombas while a side panel shows the network's 84 by 84 grayscale view and how it rates each of its 7 moves.",
    },
    stats: [
      { value: "612,022", label: "step of its first flag" },
      { value: "Cleared", label: "1-1 with no randomness (PPO)" },
      { value: "1.09M vs 4.3M", label: "steps: PPO clear vs DQN" },
    ],
    tags: ["Java", "DeepLearning4J", "Double DQN", "PPO", "PyTorch", "Colab GPU"],
    open: {
      href: "https://colab.research.google.com/github/suryasreenivasan/mario-dqn/blob/main/colab/mario_dqn_colab.ipynb",
      label: "Open in Colab",
    },
    source: { href: "https://github.com/suryasreenivasan/mario-dqn" },
    extra: {
      href: "https://github.com/suryasreenivasan/mario-dqn/blob/main/videos/1-1-ppo-clear.mp4",
      label: "Watch the clear",
    },
  },
  {
    title: "RL Playground",
    diorama: "maze",
    hook: "Watch reinforcement learning happen in your browser, no install needed.",
    body:
      "An interactive grid world where a Q-learning agent learns by trial and error. Draw walls, lava and coins, then watch the values it learns spread across the grid and change its settings to see what breaks. The small, see-through companion to the Mario AI.",
    status: "live",
    image: {
      src: "assets/rl-playground.gif",
      alt: "A grid world where an agent learns to reach a goal; colored cells show how valuable it thinks each square is.",
      width: 640,
      height: 256,
    },
    tags: ["JavaScript", "Q-learning", "Canvas"],
    open: { href: "https://suryasreenivasan.github.io/rl-playground/", label: "Open" },
    source: { href: "https://github.com/suryasreenivasan/rl-playground" },
  },
  {
    title: "Focus Garden",
    diorama: "garden",
    hook: "A Chrome extension that grows a little garden while you stay focused.",
    body:
      "Block distracting sites while you study, and every finished focus session grows a plant in your garden. Give up early and it wilts. Everything stays on your computer: no accounts, no tracking.",
    status: "live",
    image: {
      src: "assets/focus-garden.jpg",
      alt: "The Focus Garden page: a day streak of 10, 15 and a half hours of focus time, and rows of potted plants grown on each day.",
      width: 800,
      height: 420,
    },
    tags: ["Chrome extension", "Manifest V3", "JavaScript"],
    open: { href: "https://github.com/suryasreenivasan/focus-garden#install-unpacked", label: "Install" },
    source: { href: "https://github.com/suryasreenivasan/focus-garden" },
  },
  {
    title: "Tin Canon",
    diorama: "birds",
    hook: "A puzzle game about cooperating with your own past.",
    body:
      "You are a wind-up tin bird with one short tune to play. When it ends, it starts again, and your last run plays along beside you as an echo that can hold a door open. Twelve levels in vanilla JavaScript and canvas, with an exhaustive solver that proves each one can be solved and needs its echoes.",
    status: "live",
    image: {
      src: "assets/tin-canon.gif",
      alt: "The last level of Tin Canon being solved: three tin birds, each holding a door for the next.",
      width: 640,
      height: 376,
    },
    tags: ["Puzzle", "Canvas", "JavaScript", "Web Audio"],
    open: { href: "https://suryasreenivasan.github.io/tin-canon/", label: "Play" },
    source: { href: "https://github.com/suryasreenivasan/tin-canon" },
  },
  {
    title: "Tetherlight",
    diorama: "tether",
    hook: "An original one-button swing game you can play right here in the browser.",
    body:
      "Hold to latch a rope onto the nearest lantern, let go to fling yourself through an endless, randomly built sky. Design, code and sound all from scratch in vanilla JavaScript, canvas and Web Audio.",
    status: "live",
    image: {
      src: "assets/tetherlight.jpg",
      alt: "Tetherlight title screen: a glowing ball swings on a rope from a lantern above a purple night sky and a lava floor.",
      width: 800,
      height: 420,
    },
    tags: ["Canvas", "JavaScript", "Web Audio"],
    open: { href: "https://suryasreenivasan.github.io/tetherlight/", label: "Play" },
    source: { href: "https://github.com/suryasreenivasan/tetherlight" },
  },
  {
    title: "Tetherlight AI lab",
    diorama: "tether",
    hook: "I built a one-button game, then trained an AI to beat it, live in your browser.",
    body:
      "100 tiny neural networks learn Tetherlight by evolution: the best ones become the parents of the next generation, and you watch it happen in real time. The finished brain passes the 2 km mark on 83% of courses it has never seen; my hand-written autopilot manages 5%. You can race its ghost.",
    status: "live",
    image: {
      src: "assets/tetherlight-ai.jpg",
      alt: "The Tetherlight AI lab: generation 17 of 100 small neural networks swinging through the game, beside a chart of distance per generation climbing toward 2,000 metres.",
      width: 800,
      height: 420,
    },
    tags: ["Neuroevolution", "Neural networks", "Web Workers", "JavaScript"],
    open: { href: "https://suryasreenivasan.github.io/tetherlight/ai.html", label: "Watch it learn" },
    source: { href: "https://github.com/suryasreenivasan/tetherlight" },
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
    source: { href: "https://github.com/suryasreenivasan/evolvarium" },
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
      alt: "The Fogwhistle CTF home page: a lighthouse shining into the fog beside the heading 'Something is hiding in the fog' and a progress panel showing 5 of 12 flags.",
      width: 800,
      height: 420,
    },
    tags: ["Security", "CTF", "JavaScript", "Python"],
    open: { href: "https://suryasreenivasan.github.io/fogwhistle-ctf/", label: "Play" },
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
    source: { href: "https://github.com/suryasreenivasan/centsible" },
  },
];

window.WORKSHOP = {
  robot: {
    title: "Practice robot",
    hook: "I do FTC robotics. This one has mecanum wheels, so it can slide sideways. Take it for a drive.",
  },
};

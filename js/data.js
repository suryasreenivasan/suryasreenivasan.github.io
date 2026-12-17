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
    hook: "Watch reinforcement learning happen in your browser, no install needed.",
    body:
      "A small in-browser lab where an agent learns a simple task while you watch, and you can change its settings to see what breaks. Being built now.",
    status: "soon",
    tags: ["JavaScript", "Reinforcement learning"],
    open: { href: "", label: "Open" },
    source: { href: "" },
  },
  {
    title: "Focus Garden",
    hook: "A Chrome extension that grows a little garden while you stay focused.",
    body:
      "Pick a focus session, keep distracting sites closed, and your garden grows. Skip too many days and it starts to wilt. Being built now.",
    status: "soon",
    tags: ["Chrome extension", "JavaScript"],
    open: { href: "", label: "Install" },
    source: { href: "" },
  },
  {
    title: "Browser game",
    hook: "An original game you can play right here in the browser.",
    body: "Design, art and code all from scratch. Details once it is playable.",
    status: "soon",
    tags: ["Canvas", "JavaScript"],
    open: { href: "", label: "Play" },
    source: { href: "" },
  },
];

"""Turns the Mario AI's training logs into assets/attempts.bin, the data behind the 3D scene.

    python scripts/attempts.py path/to/mario-dqn/logs

Each attempt is one line in the logs. Attempts are kept in the order they were made, 200 to a row, and
sorted along the level into cells of 24 pixels by the furthest point Mario reached. The file has four
bytes per stack: cell, row, how many attempts, and kind (0 from the start of the level, 1 a practice
attempt from partway, 2 reached the flag).
"""
import collections, glob, os, re, sys

LINE = re.compile(r"\[1-1\] Ep \d+ \| Steps (\d+) \| Reward \S+ \| MaxX (\d+)( \| FLAG!)?( \| ckpt \d+)?")
ROW, CELL = 200, 24

tries = []
for path in sorted(glob.glob(os.path.join(sys.argv[1], "train-*.log"))):
    for line in open(path, encoding="utf8", errors="replace"):
        m = LINE.match(line)
        if m:
            tries.append((int(m[2]), bool(m[3]), bool(m[4])))

stacks = collections.Counter()
for i, (x, flag, practice) in enumerate(tries):
    stacks[i // ROW, x // CELL, 2 if flag else 1 if practice else 0] += 1
out = bytearray()
for (row, cell, kind), count in sorted(stacks.items()):
    out += bytes((cell, row, count, kind))
open(os.path.join(os.path.dirname(__file__), "..", "assets", "attempts.bin"), "wb").write(out)

first_practice = next(i for i, t in enumerate(tries) if t[2]) + 1
first_flag = next(i for i, t in enumerate(tries) if t[1]) + 1
print(len(tries), "attempts,", len(out), "bytes,", (len(tries) - 1) // ROW + 1, "rows")
print("reached the flag:", sum(t[1] for t in tries), "of those from the start:", sum(t[1] and not t[2] for t in tries))
print("first practice attempt:", first_practice, "first flag:", first_flag)
print("furthest point between 648 and 743:", sum(648 <= t[0] < 744 for t in tries))

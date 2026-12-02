# Start here

## 1. Install these on your laptop (once)

| Software | Why | Get it |
|---|---|---|
| **Node.js (LTS version)** | Runs the game server and the build tools | nodejs.org → "LTS" download |
| **Git** | Saves every step so nothing is lost and mistakes can be undone | git-scm.com |
| **Claude Code** | Writes and runs the code with you | You already plan to use it |
| **cloudflared** | Lets phones on any network reach the game running on your laptop | Search "Cloudflare Tunnel cloudflared download" and pick your OS |
| **VS Code** (optional) | To look at and edit the code yourself | code.visualstudio.com |

You don't need Godot for this project. No accounts are needed for `cloudflared` quick tunnels during development.

Check the installs by opening a terminal and running:

```
node -v
git --version
cloudflared --version
```

## 2. Make the project folder

1. Create a folder called `unwritten-realms` wherever you keep projects.
2. Put `CLAUDE.md` in it, and the `docs/` folder (with `GDD.md` and `BUILD_PLAN.md`) inside it.
3. Open a terminal in that folder and run `claude` to start Claude Code.

## 3. First message to send Claude Code

> Read CLAUDE.md, docs/GDD.md and docs/BUILD_PLAN.md. We're starting the build. Do Step 0 (check my tools are installed) and Step 1 (the project skeleton) only. Explain each thing you set up in plain language, tell me exactly how to run and test it, then stop and wait for me before Step 2.

After that, move through the build plan one step at a time: "Step 2 please", and so on.

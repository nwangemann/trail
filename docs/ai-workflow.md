# How trail is built with an AI agent

trail is written by an AI coding agent (Claude Code), steered by a person.

- [`CLAUDE.md`](../CLAUDE.md) and [`AGENTS.md`](../AGENTS.md) hold the house rules: where content, positions and links live, what must stay pure, and that `npm run check` passes before work is called done.
- [The `trail-dev` skill](../.claude/skills/trail-dev/SKILL.md) says how to run, check and preview the app.
- [The world document](world.md) is the design: the map, each object, the controls and the look. Scene work follows it, and it changes in the same commit as the scene.
- [Architecture decision records](adr/) keep decisions, so a later session reads them instead of re-deciding.
- The roadmap is a list of session-sized steps kept as working notes outside the repository. Each step names its files and what "done" means.
- The pre-commit hook runs `npm run check`, so a commit that fails the checks does not land.

The work was split by difficulty. A more capable model made the decisions first: the design, the content model, and the pure modules for links, layout and camera stations, each with tests. Smaller models then build the scene step by step against those fixed points, which keeps each step short and checkable.

The agent checks its own work with unit tests, browser tests of the production build (navigation, panels, accessibility, a phone-sized screen, no WebGL, no JavaScript, print), measured performance, and screenshots of every view at desktop, portrait and landscape phone sizes, which it looks at before calling a scene change done. What only a person can judge, such as how the camera feels on a phone, is listed separately and done last.

Part of the work ran unattended. For those stretches the agent was told to choose the default nearest the design whenever a question came up, to write each such choice down with its reason, its alternatives and how to reverse it, and to leave anything that leaves the machine, such as publishing, to the person. The person reviews that list afterwards.

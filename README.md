<div align="center">

# FlowForge

### Code and flowchart, always in sync.

A **bi-directional** engine that turns JavaScript into a live, auto-laid-out flowchart — and turns your edits on the canvas back into code. Two views, one source of truth.

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)](https://vitejs.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-6366f1.svg)](./LICENSE)

</div>

---

## What it does

Most "code to diagram" tools are one-way. FlowForge keeps **both directions live**:

- ✍️ **Code → Flowchart** — type JavaScript in the Monaco editor and watch an [Acorn](https://github.com/acornjs/acorn)-powered AST become a flowchart, laid out automatically with [Dagre](https://github.com/dagrejs/dagre)/[ELK](https://github.com/kieler/elkjs).
- 🎛️ **Flowchart → Code** — drag blocks from the palette or edit the canvas, and the source on the left regenerates via [Astring](https://github.com/davidbonnet/astring).
- 🔁 **Loop-safe sync** — a direction guard prevents the two panels from fighting each other.

## Features

| | |
|---|---|
| 🧠 **Real AST parsing** | Functions, `if/else`, `for` / `while` / `do-while`, `switch`, `try/catch`, `return`, and more. |
| 🎨 **Typed nodes** | Distinct shapes for terminals, processes, decisions (diamonds), loops and functions, with a live minimap. |
| 🧩 **Block palette** | Drag-and-drop control-flow, loop, data and function blocks. |
| 🖼️ **PNG export** | One-click high-resolution export of the whole diagram. |
| 🔗 **Shareable links** | Your program is encoded into the URL and persisted locally. |
| 📚 **Sample gallery** | Fibonacci, FizzBuzz, binary search, retry-with-backoff, switch classifier. |
| 🖥️ **Monaco editor** | Full VS Code editing experience with a custom theme. |

## Tech stack

**React 19 · TypeScript · Vite 7 · Monaco Editor · @xyflow/react · Acorn · Dagre · ELK · Astring · html-to-image**

## Getting started

```bash
git clone https://github.com/shahriar-ahmed-seam/flowforge.git
cd flowforge
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
```

## Project structure

```
src/
├─ components/   Hero · CodeEditorPanel · FlowchartPanel · FlowNodes · BlockPalette
├─ engine/       astParser · reverseParser · layoutEngine · index
├─ lib/          brand · share · samples
├─ types.ts      Shared graph + palette types
└─ styles.css    Design-system stylesheet
```

## How the engine works

```
 JavaScript ──Acorn──▶ AST ──convert──▶ Graph ──Dagre/ELK──▶ Positioned flowchart
     ▲                                    │
     └──────────── Astring ◀────generate──┘
```

## Deployment

Static SPA — optimised for **Vercel** (`vercel.json` included):

```bash
vercel --prod
```

## Credits

Hero photography by [Conny Schneider](https://unsplash.com/@choys_) on [Unsplash](https://unsplash.com). Built by [shahriar-ahmed-seam](https://github.com/shahriar-ahmed-seam).

## License

[MIT](./LICENSE) © 2026 Shahriar Ahmed

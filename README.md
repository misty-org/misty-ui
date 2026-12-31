<p align="center">
  <img src=".github/logo.png" alt="" width="128" />
</p>

<h1 align="center">misty-ui</h1>

<p align="center">
  <a href="https://mistysys.com">Website</a> ·
  <a href="https://mistysys.com/docs">Docs</a> ·
  <a href="https://discord.gg/B5WgSw6uX">Discord</a>
</p>

The component libraries and design system behind [Misty](https://github.com/misty-org/misty) and
its website. It's React 19 and Tailwind CSS 4, with a dark and a light theme, and every
component is documented from its source.

| Folder | Package | What it is |
| --- | --- | --- |
| `desktop/` | `@misty-ui/desktop` | The components for the desktop app and the website, with their styles and editors |
| `mobile/` | `@misty-ui/mobile` | The phone app's components, in React Native |
| `shared/` | `@misty-ui/shared` | What both use and neither draws: wording, dates, colors, diffs and types |

New code goes in `shared/` only when both use it. It never imports a component or touches the page.

## Install

```bash
npm install @misty-ui/desktop lucide-react
```

```css
@import "tailwindcss";
@import "@misty-ui/desktop/styles.css";
```

```tsx
import { Button } from "@misty-ui/desktop";

<Button variant="primary">New chat</Button>;
```

## Docs

- [DESIGN.md](DESIGN.md): the tokens, the rules, and which component does which job.
- [docs/components.md](docs/components.md): every export, generated from the code.
- [The design docs](https://mistysys.com/docs): each component with a live example, its code and its props.
  Run them locally with `npm run dev` (http://127.0.0.1:5191).

## License

[AGPL-3.0-or-later](LICENSE). Third-party marks and artwork are credited in [NOTICE](NOTICE).

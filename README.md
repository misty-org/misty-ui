<p align="center">
  <img src=".github/logo.png" alt="" width="128" />
</p>

<h1 align="center">misty-ui</h1>

<p align="center">
  <a href="https://mistysys.com">Website</a> ·
  <a href="https://misty-org.github.io/misty-ui/">Components</a> ·
  <a href="https://mistysys.com/docs">Docs</a> ·
  <a href="https://discord.gg/B5WgSw6uX">Discord</a>
</p>

`@misty/ui` is the component library and design system behind [Misty](https://github.com/misty-org/misty), its
website and the apps built for it. It's React 19 and Tailwind CSS 4, with a dark and a light theme, and every
component is documented from its source.

## Install

```bash
npm install @misty/ui lucide-react
```

```css
@import "tailwindcss";
@import "@misty/ui/styles.css";
```

```tsx
import { Button } from "@misty/ui";

<Button variant="primary">New chat</Button>;
```

## Docs

- [DESIGN.md](DESIGN.md): the tokens, the rules, and which component does which job.
- [docs/components.md](docs/components.md): every export, generated from the code.
- [The component site](https://misty-org.github.io/misty-ui/): each component with a live example, its code and
  its props. Run it locally with `npm run dev` (http://127.0.0.1:5191).

## License

[AGPL-3.0-or-later](LICENSE). Third-party marks and artwork are credited in [NOTICE](NOTICE).

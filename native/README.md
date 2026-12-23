# Misty's phone components

`@misty/ui-native` draws Misty's components with React Native, for the app in `misty/mobile`. They
keep the names and looks of `@misty/ui`, so [DESIGN.md](../DESIGN.md) holds here too.

- `theme.css` and `src/mark_art.ts` are generated from the desktop's theme and marks. After changing
  either, run `npm run native` in `misty-ui`. Never write a color in a component.
- The bots, the walkers' steps and anything else that doesn't draw are imported from `../src`, so both
  apps share one copy. Code the phone shares must not touch the page or import a desktop component.
- Styling is Tailwind classes, read by Uniwind. A value a class can't reach comes from `useThemeColor`.
- Nothing is glass, and nothing uses the system's button, sheet, menu or tab bar.
- A control answers a finger over at least 45pt, grows with the text size set on the phone, has a
  label for VoiceOver and TalkBack, and holds still with Reduce Motion on.
- At the phone's largest text sizes (`useLargeText`), things side by side go under each other:
  `ButtonPair` stacks its buttons, and a `GroupRow` and an `OptionRow` put their value under their name.
- `hidden()` keeps decoration from both screen readers. `accessibilityElementsHidden` alone is iOS only.
- iOS drops a page raised while a sheet is still leaving. Sheets wait for each other by themselves; for
  anything else a sheet's button raises, such as the photo picker, use `afterSheet`.
- `EmptyState` takes a `line` for what to do about it, as the desktop's does.
- A list of files and folders uses `ChatRow` with a `FileKindMark`, or `FileCard`. Both draw a folder
  and show a small picture of the file. `ActionBar` holds what can be done with the picked ones.
- `ProgressRow` shows a copy, an upload or a download with its stop button, then how it ended.
- `usePullToRefresh` reads a list again when it is pulled down. Use it instead of iOS's own spinner,
  and offer the same in a menu, because VoiceOver can't pull.
- Emoji are the phone's own, where the desktop draws Twemoji.

Not here yet: syntax colors in code and diffs, and the task board, calendar and timeline. Labels too long for a line end in an ellipsis here, where the
desktop fades them. Window chrome, the browser, tooltips, resizers and other desktop-only pieces have
no place on a phone.

// SPDX-License-Identifier: Apache-2.0

import { defineLocal, defineSlice } from "./scope";

export const linkChipSlice = defineSlice("linkChip", () => ({
  shown: false,
  kind: null as string | null,
  target: "",
  resolved: false,
  internal: false,
  action: null as string | null,
  editShown: false,
  removeShown: false,
  left: 0,
  top: 0,
}));

export const linkChipHooks = defineLocal("linkChipHooks", () => ({
  open: null as (() => void) | null,
  action: null as (() => void) | null,
  edit: null as (() => void) | null,
  remove: null as (() => void) | null,
}));

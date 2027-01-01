// SPDX-License-Identifier: Apache-2.0

import {
  combineEditResults,
  positionAvailability,
  positionPayload,
  readGroupability,
  rotationPlan,
} from "./objectArrange";
import type { CombinedEditResult, ObjectPositionRead, ObjectTransform, PositionPreset } from "./objectArrange";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface ArrangeObjectRef {
  root: string;
  subject?: string;
}

export interface ArrangeSelection {
  mode: string;
  kind: string;
  node: string;
  ref: ArrangeObjectRef;
}

export interface ArrangeState {
  root: string;
  node: string;
  read: ObjectPositionRead;
  transform: ObjectTransform | null;
}

export interface ObjectOrderEntry {
  node: string;
  [key: string]: unknown;
}

export interface ObjectArrangeCommandsIo {
  doc(): WasmDocument | null;
  selection(): ArrangeSelection | null;
  state(): ArrangeState | null;
  runEdit(fn: () => EditResult | CombinedEditResult, options?: { gate?: boolean }): Promise<boolean>;
  setStatus(text: string, kind?: string): void;
  t(key: string, params?: Record<string, unknown>): string;
  select(entry: ObjectOrderEntry): void;
  modifier: string;
}

export function createObjectArrangeCommands(io: ObjectArrangeCommandsIo) {
  const OBJECT_MULTI_SELECT_MODIFIER = io.modifier;

  let objectMultiSelect: { root: string; node: string }[] = [];

  function groupCandidateNodes(): string[] {
    if (!io.selection() || io.selection()!.mode !== "selected") return [];
    return [io.selection()!.ref.root, ...objectMultiSelect.map((held) => held.root)];
  }

  function groupability(): { can: boolean; reason: string } {
    const nodes = groupCandidateNodes();
    if (!io.doc() || nodes.length === 0) return { can: false, reason: io.t("object.wrap.notAnObject") };
    if (nodes.length < 2) {
      return {
        can: false,
        reason: io.t("object.group.selectMore", { modifier: OBJECT_MULTI_SELECT_MODIFIER }),
      };
    }
    const verdict = readGroupability(io.doc()!.canGroupObjects?.(JSON.stringify(nodes)) ?? "");
    return {
      can: verdict.can,
      reason:
        verdict.reason ??
        io.t("object.group.selectMore", { modifier: OBJECT_MULTI_SELECT_MODIFIER }),
    };
  }

  function placedIds(): Set<string> {
    try {
      return new Set((JSON.parse(io.doc()!.objectOrder()) as ObjectOrderEntry[]).map((entry) => entry.node));
    } catch {
      return new Set();
    }
  }

  function selectAppeared(before: Set<string>) {
    let entry: ObjectOrderEntry | null = null;
    try {
      entry = (JSON.parse(io.doc()!.objectOrder()) as ObjectOrderEntry[]).find((row) => !before.has(row.node)) ?? null;
    } catch {
      entry = null;
    }
    if (entry) io.select(entry);
  }

  function zOrderAvailability(state: ArrangeState | null): { enabled: boolean; reason: string | null } {
    if (!state) return { enabled: false, reason: io.t("object.wrap.notAnObject") };
    if (!state.read.floating && !state.read.groupChild) {
      return { enabled: false, reason: io.t("object.z.notStackable") };
    }
    return { enabled: true, reason: null };
  }

  function applyObjectPosition(preset: PositionPreset) {
    const state = io.state();
    if (!state) return;
    const availability = positionAvailability(state.read);
    if (!availability.available) {
      io.setStatus(io.t(availability.reasonKey as string), "error");
      return;
    }
    void io.runEdit(() => {
      const payload = JSON.stringify(positionPayload(preset));
      if (!availability.floatFirst) return io.doc()!.setObjectPosition(state.root, payload);
      const floated = io.doc()!.setObjectAnchorKind(state.root, "floating");
      return combineEditResults(floated, io.doc()!.setObjectPosition(state.root, payload));
    }, { gate: true });
  }

  function setObjectZOrderCommand(order: string) {
    const state = io.state();
    const availability = zOrderAvailability(state);
    if (!availability.enabled) {
      io.setStatus(availability.reason as string, "error");
      return;
    }
    let siblings = 0;
    if (state!.node !== state!.root) {
      try {
        siblings = (JSON.parse(io.doc()!.objectDescendants(state!.root)) as unknown[]).length;
      } catch {
        siblings = 0;
      }
    }
    const target = siblings > 1 ? state!.node : state!.root;
    void io.runEdit(() => io.doc()!.setObjectZOrder(target, order), { gate: true });
  }

  async function groupSelectedObjects() {
    const verdict = groupability();
    if (!verdict.can) {
      io.setStatus(verdict.reason, "error");
      return;
    }
    const nodes = groupCandidateNodes();
    const before = placedIds();
    const applied = await io.runEdit(() => io.doc()!.groupObjects(JSON.stringify(nodes)), { gate: true });
    if (!applied) return;
    objectMultiSelect = [];
    selectAppeared(before);
    io.setStatus(io.t("object.grouped"));
  }

  async function ungroupSelectedObject() {
    if (!io.doc() || io.selection()?.kind !== "group") {
      io.setStatus(io.t("object.ungroup.notAGroup"), "error");
      return;
    }
    const before = placedIds();
    const applied = await io.runEdit(() => io.doc()!.ungroupObject(io.selection()!.ref.root), { gate: true });
    if (!applied) return;
    selectAppeared(before);
    io.setStatus(io.t("object.ungrouped"));
  }

  function rotateSelectedObject(value: string) {
    const state = io.state();
    if (!state?.transform) {
      io.setStatus(io.t("object.rotate.unsupported"), "error");
      return;
    }
    const plan = rotationPlan(value, state.transform);
    if (!plan) return;
    void io.runEdit(
      () =>
        plan.op === "rotation"
          ? io.doc()!.setObjectRotation(state.node, plan.degrees)
          : io.doc()!.setObjectFlip(state.node, plan.flipH, plan.flipV),
      { gate: true },
    );
  }

  async function addTextToSelectedShape(): Promise<boolean> {
    if (!io.doc() || io.selection()?.kind !== "shape") {
      io.setStatus(io.t("object.addText.notAShape"), "error");
      return false;
    }
    return io.runEdit(() => io.doc()!.addTextToShape(io.selection()!.node), { gate: true });
  }

  return {
    multiSelect: () => objectMultiSelect,
    toggleMember(ref: ArrangeObjectRef) {
      const at = objectMultiSelect.findIndex((held) => held.root === ref.root);
      if (at >= 0) objectMultiSelect.splice(at, 1);
      else objectMultiSelect.push({ root: ref.root, node: ref.subject ?? ref.root });
    },
    clearMembers() {
      objectMultiSelect = [];
    },
    candidates: groupCandidateNodes,
    groupability,
    zOrderAvailability,
    applyPosition: applyObjectPosition,
    setZOrder: setObjectZOrderCommand,
    group: groupSelectedObjects,
    ungroup: ungroupSelectedObject,
    rotate: rotateSelectedObject,
    addText: addTextToSelectedShape,
  };
}

export interface ArrangeSurfaceButtons {
  bringForward(): HTMLElement | null;
  sendBackward(): HTMLElement | null;
  group(): HTMLElement | null;
  ungroup(): HTMLElement | null;
  rotate(): HTMLElement | null;
  inLine(): unknown;
}

export function arrangeSurfaceRows(commands: ReturnType<typeof createObjectArrangeCommands>, buttons: ArrangeSurfaceButtons) {
  const one = (button: HTMLElement | null): HTMLElement[] => (button ? [button].filter(Boolean) : []);
  return [
    { command: "layout.arrange.bringForward", label: "Bring object forward", kw: "bring forward z order layer front arrange stack", buttons: () => one(buttons.bringForward()), requires: "object", run: () => commands.setZOrder("forward") },
    { command: "layout.arrange.sendBackward", label: "Send object backward", kw: "send backward z order layer back arrange stack behind", buttons: () => one(buttons.sendBackward()), requires: "object", run: () => commands.setZOrder("backward") },
    { command: "layout.arrange.bringToFront", label: "Bring object to front", kw: "bring front z order layer top arrange stack", buttons: () => [], requires: "object", run: () => commands.setZOrder("front") },
    { command: "layout.arrange.sendToBack", label: "Send object to back", kw: "send back z order layer bottom arrange stack", buttons: () => [], requires: "object", run: () => commands.setZOrder("back") },
    { command: "layout.arrange.group", label: "Group objects", kw: "group combine objects shapes together arrange", buttons: () => one(buttons.group()), requires: "object", run: () => void commands.group() },
    { command: "layout.arrange.ungroup", label: "Ungroup objects", kw: "ungroup split apart objects shapes arrange", buttons: () => one(buttons.ungroup()), requires: "object", run: () => void commands.ungroup() },
    { command: "layout.arrange.rotateRight", label: "Rotate object right 90 degrees", kw: "rotate right clockwise 90 turn object shape arrange", buttons: () => one(buttons.rotate()), requires: "object", run: () => commands.rotate("right90") },
    { command: "layout.arrange.rotateLeft", label: "Rotate object left 90 degrees", kw: "rotate left anticlockwise counterclockwise 90 turn object shape arrange", buttons: () => [], requires: "object", run: () => commands.rotate("left90") },
    { command: "layout.arrange.flipHorizontal", label: "Flip object horizontally", kw: "flip horizontal mirror reverse object shape arrange", buttons: () => [], requires: "object", run: () => commands.rotate("flipH") },
    { command: "layout.arrange.flipVertical", label: "Flip object vertically", kw: "flip vertical mirror reverse object shape arrange", buttons: () => [], requires: "object", run: () => commands.rotate("flipV") },
    { command: "layout.arrange.inLine", label: "Put object in line with text", kw: "in line inline with text wrap flow anchor object image shape", buttons: () => [], requires: "object", run: () => buttons.inLine() },
    { command: "layout.arrange.addText", label: "Add text to shape", kw: "add edit text shape label caption inside words", buttons: () => [], requires: "object", run: () => void commands.addText() },
  ];
}

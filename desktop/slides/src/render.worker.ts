// SPDX-License-Identifier: Apache-2.0

import init, {
  open, slide_count, slide_size, render_slide_png, slide_report, save_deck, export_pdf, version,
  slide_shapes, group_shapes, group_selection, ungroup_shape, shape_alt_text, set_shape_alt_text, change_slide_layout, set_shape_transform, delete_shape, undo, redo, undo_state,
  text_hit, text_offset_near, text_caret, text_selection, text_navigate, text_length,
  text_insert, text_delete, text_toggle, text_format_state, edit_break_typing,
  show_plan, show_advance, slide_transition, transition_direction, slide_notes,
  design_themes, design_apply_theme, design_slide_size, design_background,
  open_blank, open_template, slide_layouts, slide_layout, new_slide, duplicate_slide, delete_slide, move_slide,
  hidden_slides, set_slide_hidden, insert_shape, insert_picture,
  preset_names, preset_icon, insert_preset, shape_handles, drag_shape_handle,
  set_shape_fill, set_shape_outline, set_shape_style, slide_palette,
  transition_choice, set_slide_transition, set_transition_advance, transition_to_all, slide_animations, shape_name,
  add_animation, replace_animation, remove_animation, move_animation, set_animation_start,
  set_animation, paint_animation,
  render_slide_png_hiding,
  insert_table, table_shape, table_cell_text, set_table_cell_text, edit_table, table_styles,
  table_style, set_table_style, insert_chart, chart_data, set_chart_data,
  text_run_state, text_set_run, text_grow, text_set_paragraphs, text_slice, text_paste_rich, text_change_case, text_set_font,
  slide_outline, text_replace_all,
  font_families, font_css_stack, font_face_bytes,
  copy_shapes, clipboard_shapes, paste_shapes, duplicate_shapes, set_shape_transforms, delete_shapes,
  copy_slides, clipboard_slides, paste_slides,
  picture_crop, set_picture_crop, reset_picture, set_picture_style,
  insert_wordart, wordart_styles, set_shape_link, shape_link,
  slide_sections, section_add, section_rename, section_remove, header_footer,
  arrange_order, arrange_flip, find_text, replace_text_all, replace_text_one, reset_slide,
  slide_comments, comment_counts, add_comment, reply_comment, resolve_comment, delete_comment,
  notes_body, text_body_runs, selection_list, rename_shape, set_shape_hidden, move_shape_z,
  document_info, set_document_property, set_custom_property, remove_custom_property,
  save_deck_as, edits_applied,
  slide_font_needs, register_font_slice, set_cjk_default_region,
} from "../pkg/misty_slides_wasm";

export type WorkerRequest =
  | { id: number; op: "open"; bytes: ArrayBufferLike | Uint8Array }
  | { id: number; op: "blank"; template?: number }
  | { id: number; op: "png"; index: number; width: number }
  | { id: number; op: "png-hiding"; index: number; width: number; nodes?: number[] }
  | { id: number; op: "animate"; fn: string; args?: unknown[] }
  | { id: number; op: "save" }
  | { id: number; op: "pdf" }
  | { id: number; op: "shapes"; index: number }
  | { id: number; op: "transform"; index: number; node: number; x: number; y: number; cx: number; cy: number; rot: number }
  | { id: number; op: "delete"; index: number; node: number }
  | { id: number; op: "review"; fn: string; args?: unknown[] }
  | { id: number; op: "undo" | "redo" }
  | { id: number; op: "design"; fn: string; args?: unknown[] }
  | { id: number; op: "fonts" }
  | { id: number; op: "themes" }
  | { id: number; op: "text"; fn: string; args?: unknown[] }
  | { id: number; op: "plan" }
  | { id: number; op: "notes"; index: number }
  | { id: number; op: "icons"; size?: number }
  | { id: number; op: "build"; fn: string; args?: unknown[] }
  | { id: number; op: "file"; fn: string; args?: unknown[] }
  | { id: number; op: "save-as"; ext?: string; dropMacros?: boolean }
  | { id: number; op: "report"; index: number };

export interface WorkerSuccessResponse {
  id: number;
  ok: true;
  editsNow?: number;
  [key: string]: unknown;
}

export interface WorkerErrorResponse {
  id: number;
  ok: false;
  error: string;
}

export type WorkerResponse = WorkerSuccessResponse | WorkerErrorResponse;

interface FontFamilyEntry {
  n: string;
  f: string;
  k: string;
}

interface CjkVariantInfo {
  region: string;
  sha256_16?: string[];
}

interface CjkManifest {
  regions?: Record<string, string[]>;
  variants?: Record<string, CjkVariantInfo>;
}

interface CjkFontNeed {
  chain: string[];
  chars: string;
}

interface WorkerScope {
  navigator?: { language?: string };
  postMessage(message: unknown, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void | Promise<void>) | null;
}

const workerSelf = self as unknown as WorkerScope;

const FILE: Record<string, Function> = { document_info, set_document_property, set_custom_property, remove_custom_property };

const REVIEW: Record<string, Function> = {
  slide_comments, comment_counts, add_comment, reply_comment, resolve_comment, delete_comment,
  notes_body, text_body_runs, selection_list, rename_shape, set_shape_hidden, move_shape_z,
};

const DESIGN: Record<string, Function> = { design_apply_theme, design_slide_size, design_background };

const TEXT: Record<string, Function> = {
  text_hit, text_offset_near, text_caret, text_selection, text_navigate, text_length,
  text_insert, text_delete, text_toggle, text_format_state, edit_break_typing,
  text_run_state, text_set_run, text_grow, text_set_paragraphs, text_slice, text_paste_rich, text_change_case, text_set_font,
  slide_outline, text_replace_all, find_text, replace_text_all, replace_text_one,
};

const BUILD: Record<string, Function> = {
  slide_layouts, slide_layout, new_slide, duplicate_slide, delete_slide, move_slide,
  hidden_slides, set_slide_hidden, insert_shape, insert_picture,
  insert_preset, shape_handles, drag_shape_handle, set_shape_fill, set_shape_outline,
  set_shape_style, slide_palette, edit_break_typing,
  copy_shapes, clipboard_shapes, paste_shapes, duplicate_shapes, set_shape_transforms, delete_shapes,
  copy_slides, clipboard_slides, paste_slides,
  picture_crop, set_picture_crop, reset_picture, set_picture_style,
  arrange_order, arrange_flip, reset_slide, insert_wordart, wordart_styles,
  // Insert > Link on a shape: stored, never fetched.
  set_shape_link, shape_link,
  slide_sections, section_add, section_rename, section_remove, header_footer,
  group_shapes, group_selection, ungroup_shape,
  shape_alt_text, set_shape_alt_text,
  change_slide_layout,
  insert_table, table_shape, table_cell_text, set_table_cell_text, edit_table, table_styles,
  table_style, set_table_style, insert_chart, chart_data, set_chart_data,
};

const NODE_LISTS = new Set(["copy_shapes", "duplicate_shapes", "delete_shapes", "group_selection"]);

const ANIMATE: Record<string, Function> = {
  transition_choice, set_slide_transition, set_transition_advance, transition_to_all, slide_animations, shape_name,
  add_animation, replace_animation, remove_animation, move_animation, set_animation_start,
  set_animation, paint_animation,
};

function invoke(table: Record<string, Function>, name: string, args: unknown[]): unknown {
  if (!Object.hasOwn(table, name)) throw new Error("unknown request");
  return Reflect.apply(table[name], undefined, args);
}

function viewToArray(value: unknown): unknown {
  if (
    value instanceof Int8Array ||
    value instanceof Uint8Array ||
    value instanceof Uint8ClampedArray ||
    value instanceof Int16Array ||
    value instanceof Uint16Array ||
    value instanceof Int32Array ||
    value instanceof Uint32Array ||
    value instanceof Float32Array ||
    value instanceof Float64Array
  ) {
    return Array.from(value);
  }
  if (value instanceof BigInt64Array || value instanceof BigUint64Array) {
    return Array.from(value);
  }
  return value;
}

const ready = init({ module_or_path: new URL("../pkg/misty_slides_wasm_bg.wasm", import.meta.url) })
  .then((r) => { try { set_cjk_default_region(workerSelf.navigator?.language || ""); } catch {} return r; });

const CJK_BASE = new URL(/* @vite-ignore */ "../../office-fonts/cjk/", import.meta.url);
let cjkManifest: Promise<CjkManifest | null> | null = null;
const cjkRegistered = new Set<string>();
const cjkTried = new Set<string>();
const cjkRanges = new Map<string, [number, number, number][]>();

function loadCjkManifest(): Promise<CjkManifest | null> {
  cjkManifest ??= fetch(new URL("manifest.json", CJK_BASE))
    .then((r) => (r.ok ? (r.json() as Promise<CjkManifest>) : null))
    .catch(() => null);
  return cjkManifest;
}

function sliceFor(manifest: CjkManifest, region: string, cp: number): number {
  let spans = cjkRanges.get(region);
  if (!spans) {
    spans = [];
    (manifest.regions?.[region] || []).forEach((line, i) => {
      for (const part of String(line || "").split(",")) {
        const [a, b] = part.split("-");
        const lo = parseInt(a, 16);
        const hi = b === undefined ? lo : parseInt(b, 16);
        if (Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi) spans!.push([lo, hi, i]);
      }
    });
    spans.sort((x, y) => x[0] - y[0]);
    cjkRanges.set(region, spans);
  }
  let lo = 0, hi = spans.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid][0] <= cp) lo = mid + 1; else hi = mid;
  }
  const s = spans[lo - 1];
  return s && cp <= s[1] ? s[2] : -1;
}

async function loadCjkFor(needs: CjkFontNeed[]): Promise<boolean> {
  const m = await loadCjkManifest();
  if (!m || !m.variants) return false;
  const files = new Map<string, [string, number]>();
  for (const { chain, chars } of needs) {
    if (!Array.isArray(chain) || typeof chars !== "string") continue;
    for (const ch of chars) {
      const asked = chain[0] + "\u0000" + ch;
      if (cjkTried.has(asked)) continue;
      cjkTried.add(asked);
      const cp = ch.codePointAt(0);
      if (cp === undefined) continue;
      for (const key of chain) {
        const variantKey = m.variants[key] ? key : "sc-sans-400";
        const v = m.variants[variantKey];
        if (!v) continue;
        const i = sliceFor(m, v.region, cp);
        if (i < 0) continue;
        const file = `${variantKey}/${String(i).padStart(3, "0")}`;
        if (!cjkRegistered.has(`${key}:${file}`)) files.set(`${key}:${file}`, [key, i]);
        break;
      }
    }
  }
  let added = false;
  await Promise.all([...files].map(async ([entry, [key, i]]) => {
    try {
      const variantKey = m.variants?.[key] ? key : "sc-sans-400";
      const file = `${variantKey}/${String(i).padStart(3, "0")}`;
      const sha = m.variants?.[variantKey]?.sha256_16?.[i] ?? "";
      const r = await fetch(new URL(`${file}.woff2${sha ? `?h=${sha}` : ""}`, CJK_BASE));
      if (!r.ok) return;
      register_font_slice(key, new Uint8Array(await r.arrayBuffer()));
      cjkRegistered.add(entry);
      added = true;
    } catch { }
  }));
  return added;
}

async function drawWithFonts(draw: () => Uint8Array): Promise<Uint8Array> {
  const png = draw();
  let needs: CjkFontNeed[] = [];
  try { needs = JSON.parse(slide_font_needs()) as CjkFontNeed[]; } catch { needs = []; }
  if (needs.length && (await loadCjkFor(needs))) return draw();
  return png;
}

function failure(e: unknown): string {
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") {
    return (e as { message: string }).message;
  }
  return "the engine stopped unexpectedly";
}

function reply(m: WorkerResponse, transfer?: Transferable[]): void {
  if (m.ok) {
    try { m.editsNow = edits_applied(); } catch { }
  }
  workerSelf.postMessage(m, transfer);
}

workerSelf.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data || ({} as WorkerRequest);
  const { id } = msg;
  try {
    await ready;
    if (msg.op === "open" || msg.op === "blank") {
      if (msg.op === "blank" && Number.isInteger(msg.template)) open_template(msg.template as number);
      else if (msg.op === "blank") open_blank();
      else open(msg.bytes instanceof Uint8Array ? msg.bytes : new Uint8Array(msg.bytes));
      const size = slide_size();
      reply({ id, ok: true, count: slide_count(), width: size[0], height: size[1], version: version() });
    } else if (msg.op === "png") {
      const png = await drawWithFonts(() => render_slide_png(msg.index, msg.width));
      reply({ id, ok: true, png: png.buffer }, [png.buffer]);
    } else if (msg.op === "png-hiding") {
      const nodes = new Uint32Array(msg.nodes || []);
      const png = await drawWithFonts(() => render_slide_png_hiding(msg.index, msg.width, nodes));
      reply({ id, ok: true, png: png.buffer }, [png.buffer]);
    } else if (msg.op === "animate") {
      const value = viewToArray(invoke(ANIMATE, msg.fn, Array.isArray(msg.args) ? msg.args : []));
      reply({ id, ok: true, value, undo: Array.from(undo_state()) });
    } else if (msg.op === "save") {
      const bytes = save_deck();
      reply({ id, ok: true, bytes: bytes.buffer }, [bytes.buffer]);
    } else if (msg.op === "pdf") {
      const bytes = export_pdf();
      reply({ id, ok: true, bytes: bytes.buffer }, [bytes.buffer]);
    } else if (msg.op === "shapes") {
      reply({ id, ok: true, shapes: Array.from(slide_shapes(msg.index)) });
    } else if (msg.op === "transform") {
      set_shape_transform(msg.index, msg.node, msg.x, msg.y, msg.cx, msg.cy, msg.rot);
      reply({ id, ok: true, undo: Array.from(undo_state()) });
    } else if (msg.op === "delete") {
      delete_shape(msg.index, msg.node);
      reply({ id, ok: true, undo: Array.from(undo_state()) });
    } else if (msg.op === "review") {
      const value = viewToArray(invoke(REVIEW, msg.fn, Array.isArray(msg.args) ? msg.args : []));
      reply({ id, ok: true, value, undo: Array.from(undo_state()) });
    } else if (msg.op === "undo" || msg.op === "redo") {
      const slide = msg.op === "undo" ? undo() : redo();
      reply({ id, ok: true, slide, count: slide_count(), undo: Array.from(undo_state()), size: Array.from(slide_size()) });
    } else if (msg.op === "design") {
      const value = invoke(DESIGN, msg.fn, Array.isArray(msg.args) ? msg.args : []);
      reply({ id, ok: true, value, undo: Array.from(undo_state()), size: Array.from(slide_size()) });
    } else if (msg.op === "fonts") {
      const list = JSON.parse(font_families()) as FontFamilyEntry[];
      const faces: Record<string, ArrayBuffer> = {};
      for (const f of list) {
        if (!faces[f.f]) {
          const bytes = font_face_bytes(f.f);
          faces[f.f] = bytes.buffer instanceof ArrayBuffer ? bytes.buffer : new Uint8Array(bytes).buffer;
        }
      }
      const stacks = list.map((f) => font_css_stack(f.n));
      reply({ id, ok: true, list, stacks, faces }, Object.values(faces));
    } else if (msg.op === "themes") {
      reply({ id, ok: true, themes: design_themes() });
    } else if (msg.op === "text") {
      const args = Array.isArray(msg.args) ? msg.args.slice() : [];
      if (msg.fn === "text_paste_rich") {
        args[5] = new Int32Array((args[5] as Iterable<number>) || []);
        args[6] = new Uint8Array((args[6] as Iterable<number>) || []);
      }
      const value = viewToArray(invoke(TEXT, msg.fn, args));
      reply({ id, ok: true, value, undo: Array.from(undo_state()) });
    } else if (msg.op === "plan") {
      const plan = Array.from(show_plan());
      const effects: Record<number, string> = {};
      const directions: Record<number, string> = {};
      for (let i = 0; i * 2 < plan.length; i++) {
        if (plan[i * 2] & 2) { effects[i] = slide_transition(i); directions[i] = transition_direction(i); }
      }
      reply({ id, ok: true, plan, effects, directions, advance: Array.from(show_advance()) });
    } else if (msg.op === "notes") {
      reply({ id, ok: true, notes: slide_notes(msg.index) });
    } else if (msg.op === "icons") {
      const size = Number(msg.size) || 32;
      const names = Array.from(preset_names());
      reply({ id, ok: true, names, icons: names.map((n) => preset_icon(n, size, size)) });
    } else if (msg.op === "build") {
      const args = Array.isArray(msg.args) ? msg.args.slice() : [];
      if (msg.fn === "insert_picture") args[1] = new Uint8Array(args[1] as ArrayBufferLike);
      if (NODE_LISTS.has(msg.fn)) args[1] = new Uint32Array((args[1] as Iterable<number>) || []);
      if (msg.fn === "set_shape_transforms") args[1] = new Float64Array((args[1] as Iterable<number>) || []);
      if (msg.fn === "copy_slides") args[0] = new Uint32Array((args[0] as Iterable<number>) || []);
      let value = viewToArray(invoke(BUILD, msg.fn, args));
      if (typeof value === "bigint") value = Number(value);
      reply({ id, ok: true, value, count: slide_count(), undo: Array.from(undo_state()) });
    } else if (msg.op === "file") {
      const value = invoke(FILE, msg.fn, Array.isArray(msg.args) ? msg.args : []);
      reply({ id, ok: true, value, undo: Array.from(undo_state()), edits: edits_applied() });
    } else if (msg.op === "save-as") {
      const bytes = save_deck_as(String(msg.ext || ""), Boolean(msg.dropMacros));
      reply({ id, ok: true, bytes: bytes.buffer }, [bytes.buffer]);
    } else if (msg.op === "report") {
      reply({ id, ok: true, lines: slide_report(msg.index) });
    } else {
      reply({ id, ok: false, error: "unknown request" });
    }
  } catch (e) {
    reply({ id, ok: false, error: failure(e) });
  }
};

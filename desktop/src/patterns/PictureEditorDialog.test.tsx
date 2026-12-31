import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { forwardRef, useImperativeHandle } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PictureEditorDialog, pictureOutlinePresets, type PictureEditorDialogProps } from "./PictureEditorDialog";

type StageProps = {
  image: string | File;
  scale: number;
  rotate: number;
  borderRadius: number;
  onPositionChange(position: { x: number; y: number }): void;
  onRequestScaleChange(scale: number): void;
  onLoadFailure(): void;
};

let stage: StageProps | null = null;

vi.mock("react-avatar-editor", () => ({
  default: forwardRef<unknown, StageProps>(function FakeEditor(props, ref) {
    stage = props;
    useImperativeHandle(ref, () => ({ getImage: () => document.createElement("canvas") }));
    return <div data-testid="stage" />;
  }),
}));

let context: { drawImage: ReturnType<typeof vi.fn>; imageSmoothingQuality?: string } | null;
let blob: Blob | null;

beforeEach(() => {
  stage = null;
  context = { drawImage: vi.fn() };
  blob = new Blob(["png"], { type: "image/png" });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => context as unknown as CanvasRenderingContext2D,
  );
  Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
    configurable: true,
    value(callback: BlobCallback) {
      callback(blob);
    },
  });
});

afterEach(cleanup);

function editor(props: Partial<PictureEditorDialogProps> = {}) {
  const onSave = vi.fn<PictureEditorDialogProps["onSave"]>(props.onSave ?? (async () => undefined));
  const onClose = props.onClose ?? vi.fn();
  render(<PictureEditorDialog src={null} outline={null} {...props} onSave={onSave} onClose={onClose} />);
  return { onSave, onClose };
}

const loadedStage = async () => {
  await screen.findByTestId("stage");
  return stage!;
};

describe("PictureEditorDialog", () => {
  it("previews a portrait and saves it as a cropped picture", async () => {
    const { onSave } = editor({ portraits: [{ src: "/face.svg", label: "Portrait 1" }] });
    const choice = screen.getByRole("button", { name: "Portrait 1" });
    fireEvent.click(choice);
    expect((await loadedStage()).image).toBe("/face.svg");
    expect(choice.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ picture: blob, outline: null }));
  });

  it("offers to choose a picture when there is none, through the host's picker", async () => {
    const file = new File(["x"], "face.png", { type: "image/png" });
    const onChoose = vi.fn(async () => file);
    editor({ onChoose, title: "Edit Space picture" });
    expect(screen.getByRole("dialog", { name: "Edit Space picture" })).toBeTruthy();
    expect(screen.queryByLabelText("Picture")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Choose a picture" }));
    expect(onChoose).toHaveBeenCalledOnce();
    const shown = await loadedStage();
    expect(shown.image).toBe(file);
    expect(screen.getByRole("button", { name: "Choose another" })).toBeTruthy();
  });

  it("stays as it was when the host's picker is cancelled, and says when it fails", async () => {
    const onChoose = vi.fn().mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("No access"));
    editor({ onChoose });
    fireEvent.click(screen.getByRole("button", { name: "Choose picture" }));
    await waitFor(() => expect(onChoose).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "Choose a picture" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose picture" }));
    expect(await screen.findByText("No access")).toBeTruthy();
  });

  it("falls back to a picker failure's own words", async () => {
    editor({ onChoose: vi.fn().mockRejectedValue({}) });
    fireEvent.click(screen.getByRole("button", { name: "Choose picture" }));
    expect(await screen.findByText("That picture couldn't be opened.")).toBeTruthy();
  });

  it("opens the system's file dialog without a host picker and takes the file picked", async () => {
    editor();
    const input = screen.getByLabelText("Picture") as HTMLInputElement;
    const click = vi.spyOn(input, "click");
    fireEvent.click(screen.getByRole("button", { name: "Choose a picture" }));
    expect(click).toHaveBeenCalledOnce();
    fireEvent.change(input, { target: { files: [] } });
    expect(screen.queryByTestId("stage")).toBeNull();
    const file = new File(["x"], "me.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect((await loadedStage()).image).toBe(file);
  });

  it("closes without saving when nothing changed", async () => {
    const { onSave, onClose } = editor({ src: "/me.png", outline: "#eab7ab" });
    await loadedStage();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("saves only the outline when the picture wasn't touched", async () => {
    const { onSave, onClose } = editor({ src: "/me.png", outline: null });
    await loadedStage();
    const swatch = screen.getByRole("radio", { name: pictureOutlinePresets[1] });
    fireEvent.click(swatch);
    expect(swatch.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "No outline" }).getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onSave).toHaveBeenCalledWith({ picture: null, outline: pictureOutlinePresets[1] });
  });

  it("takes any other outline color, and none", async () => {
    const { onSave } = editor({ src: null, outline: "#eab7ab" });
    fireEvent.change(screen.getByLabelText("Any color"), { target: { value: "#AABBCC" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ picture: null, outline: "#aabbcc" }));
    cleanup();
    const second = editor({ src: null, outline: "#eab7ab" });
    fireEvent.click(screen.getByRole("radio", { name: "No outline" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(second.onSave).toHaveBeenCalledWith({ picture: null, outline: null }));
  });

  it("turns, zooms and places the picture, then saves it as a square PNG", async () => {
    const { onSave, onClose } = editor({ src: "/me.png", outline: null, shape: "tile" });
    const first = await loadedStage();
    expect(first.borderRadius).toBeLessThan(135);
    fireEvent.click(screen.getByRole("button", { name: "Rotate right" }));
    expect(stage!.rotate).toBe(90);
    fireEvent.click(screen.getByRole("button", { name: "Rotate left" }));
    fireEvent.click(screen.getByRole("button", { name: "Rotate left" }));
    expect(stage!.rotate).toBe(270);
    fireEvent.keyDown(screen.getByRole("slider", { name: "Zoom" }), { key: "End" });
    expect(stage!.scale).toBe(3);
    act(() => stage!.onRequestScaleChange(9));
    expect(stage!.scale).toBe(3);
    act(() => stage!.onRequestScaleChange(0.2));
    expect(stage!.scale).toBe(1);
    act(() => stage!.onPositionChange({ x: 0.2, y: 0.7 }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    const saved = onSave.mock.calls[0]![0];
    expect(saved.picture).toBe(blob);
    expect(saved.outline).toBeNull();
    expect(context!.drawImage).toHaveBeenCalledWith(expect.any(HTMLCanvasElement), 0, 0, 512, 512);
  });

  it("says when a picture can't be opened", async () => {
    editor({ src: "/broken.png", outline: null });
    const shown = await loadedStage();
    act(() => shown.onLoadFailure());
    expect(screen.getByText("That picture couldn't be opened.")).toBeTruthy();
  });

  it("keeps the dialog open with the error when saving fails, and lets it be tried again", async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error("Too big")).mockRejectedValueOnce("  ").mockResolvedValue(undefined);
    const { onClose } = editor({ src: null, outline: null, onSave });
    fireEvent.click(screen.getByRole("radio", { name: pictureOutlinePresets[0] }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Too big")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The picture wasn't saved. Try again.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it("holds its buttons while saving and can't be closed then", async () => {
    let finish: () => void = () => undefined;
    const onSave = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { onClose } = editor({ src: null, outline: null, onSave });
    fireEvent.click(screen.getByRole("radio", { name: pictureOutlinePresets[0] }));
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.click(save);
    await waitFor(() => expect((save as HTMLButtonElement).disabled).toBe(true));
    expect((screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => finish());
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes on Cancel and on Escape", async () => {
    const { onClose } = editor();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("says when the picture can't be drawn", async () => {
    context = null;
    const { onSave } = editor({ src: "/me.png", outline: null });
    await loadedStage();
    fireEvent.click(screen.getByRole("button", { name: "Rotate right" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The picture couldn't be drawn.")).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    context = { drawImage: vi.fn() };
    blob = null;
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText("The picture couldn't be drawn.")).toBeTruthy());
    expect(onSave).not.toHaveBeenCalled();
  });
});

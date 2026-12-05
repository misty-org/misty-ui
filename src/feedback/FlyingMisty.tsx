import sprite from "../assets/misty-cloud-expression-cycle.webp";
import "./flying_misty.css";

/**
 * Misty hovering in the middle of its box while something loads (the welcome screen, the startup
 * splash, an empty pane): a quick sweep across and one up and down at twice its pace trace a small
 * figure eight, so it reads as waiting rather than wandering. Fills the nearest positioned parent.
 */
export function FlyingMisty() {
  return (
    <div
      aria-hidden="true"
      className="misty-fly-area pointer-events-none absolute inset-0 z-0 grid place-items-center overflow-hidden"
    >
      <div className="misty-fly-x">
        <div className="misty-fly-y">
          <img
            src={sprite}
            width={40}
            height={40}
            alt=""
            draggable={false}
            className="size-10 object-contain"
          />
        </div>
      </div>
    </div>
  );
}

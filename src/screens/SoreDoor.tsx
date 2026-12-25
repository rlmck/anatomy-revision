import type { App } from "../app";
import { Next } from "../icons";
import { OPEN } from "../pain";
import { Plate } from "../Plate";

/** The way into Diagnose. Small, because it's for the day something hurts. */
export const SoreDoor = ({ app }: { app: App }) => OPEN && (
  <a
    href="#/diagnose"
    class="sore-door"
    data-deck="msk"
    onClick={(e) => {
      e.preventDefault();
      app.go("diagnose");
    }}
  >
    <Plate id="joint-skin" alt="" />
    <span>
      <b>Sore hand or wrist?</b>
      <span>Tap where it hurts to see what it might be</span>
    </span>
    <Next />
  </a>
);

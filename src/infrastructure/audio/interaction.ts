import { SFX, type SfxName } from "./sounds";

const CLICKABLE = 'button, summary, [role="switch"], input[type="radio"], input[type="checkbox"]';
const NOT_TYPED = new Set(["radio", "checkbox", "range", "file", "button", "submit", "color"]);

/**
 * The effect for a click, read before the control reacts to it. `data-sfx` names
 * a specific effect, or "none" for controls that play their own once the action
 * succeeds. Links are silent here: the page change has its own sound.
 */
export function clickSfx(target: Element): SfxName | null {
  const control = target.closest(CLICKABLE);
  if (!control) return null;

  const named = control.closest("[data-sfx]")?.getAttribute("data-sfx");
  if (named) return named in SFX ? (named as SfxName) : null;

  if (control.getAttribute("role") === "switch") {
    return control.getAttribute("aria-checked") === "true" ? "toggleOff" : "toggleOn";
  }
  const pressed = control.getAttribute("aria-pressed");
  if (pressed !== null) return pressed === "true" ? "deselect" : "select";
  return "tap";
}

/** The effect for an edit to a field, or `null` for controls that are not typed in. */
export function inputSfx(target: EventTarget, inputType: string | undefined): SfxName | null {
  if (target instanceof HTMLInputElement && target.type === "range") return "tick";
  const isText =
    target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && !NOT_TYPED.has(target.type));
  if (!isText) return null;
  return inputType?.startsWith("delete") ? "erase" : "type";
}

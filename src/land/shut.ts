// The button that takes the card with the score off the picture.

/** The button in the corner of the card. */
export function shutter(label: string, shut: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "shut";
  button.textContent = "×";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", shut);
  return button;
}

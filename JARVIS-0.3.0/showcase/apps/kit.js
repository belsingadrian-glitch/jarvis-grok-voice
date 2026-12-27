/** Small DOM helpers for a page module. Styles stay on the page root. */

export function scope(root, css) {
  const style = document.createElement("style");
  style.textContent = css;
  root.append(style);
}

export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function field(label, value, onInput) {
  const wrap = el("label", label, "jarvis-field");
  const input = document.createElement("input");
  input.value = value ?? "";
  input.addEventListener("input", () => onInput(input.value));
  wrap.append(input);
  return wrap;
}

export function button(label, onClick) {
  const node = el("button", label, "jarvis-button");
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

export function keys(root, map) {
  const onKey = (event) => {
    const run = map[event.key];
    if (!run) return;
    event.preventDefault();
    run(event);
  };
  root.addEventListener("keydown", onKey);
  return () => root.removeEventListener("keydown", onKey);
}

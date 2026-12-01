import assert from 'assert';

const ATTR = 'data-dd-action-name';
const CLICKABLE = 'a, button, input, select, textarea, [role="button"], [role="option"]';

/**
 * The name Datadog RUM gives a click on `el` from a custom attribute: the nearest
 * `data-dd-action-name` on the element or an ancestor. `null` means RUM falls back to
 * visible text, which is where customer data leaks into action names.
 */
export function actionNameFor(el: Element): string | null {
  return el.closest(`[${ATTR}]`)?.getAttribute(ATTR) ?? null;
}

export function clickablesIn(root: ParentNode = document.body): Element[] {
  return Array.from(root.querySelectorAll(CLICKABLE));
}

/** Every `data-dd-action-name` value rendered under `root`. */
export function actionNamesIn(root: ParentNode = document.body): string[] {
  return Array.from(root.querySelectorAll(`[${ATTR}]`)).map((el) => el.getAttribute(ATTR)!);
}

/** Fails if any action name rendered under `root` contains one of `texts`. */
export function expectNoNameContains(texts: string[], root: ParentNode = document.body) {
  actionNamesIn(root).forEach((name) => {
    texts.forEach((text) => assert(!name.includes(text), `"${name}" contains "${text}"`));
  });
}

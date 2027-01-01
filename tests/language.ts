/** Any letter that Vietnamese has and English does not, composed or not. */
export const VIETNAMESE = /[\u00c0-\u024f\u0300-\u036f\u1ea0-\u1ef9]/

/** Words that grade or give orders. To point at something is fine; points are not. */
export const GRADING =
  /\b(scores?|points|grades?|streaks?|correct(ly)?|wrong|perfect(ly)?|must|mistakes?|fail(ed)?|should)\b|%/i

/** Every text on the page that is seen or read aloud, without what is marked as Vietnamese. */
export function englishTexts(root: Element = document.body): string[] {
  const found: string[] = []
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) found.push(node.textContent ?? '')
    if (!(node instanceof Element) || node.getAttribute('lang') === 'vi') return
    // Not the placeholder, which shows that Vietnamese can be typed too.
    for (const name of ['aria-label', 'title', 'alt']) found.push(node.getAttribute(name) ?? '')
    node.childNodes.forEach(visit)
  }
  visit(root)
  return found.map((t) => t.trim()).filter(Boolean)
}

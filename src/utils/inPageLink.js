import { moveFocusTo } from "@/utils/focus";

/**
 * Follow a link to a place on the same page (a footnote, its way back, a
 * "#section" link written in the CMS). index.html has <base href="/">, so the
 * browser takes "#fn4" for "/#fn4" and opens the home page. This scrolls to
 * the target and moves keyboard focus there instead (WCAG 2.4.3).
 *
 * For a click listener around the page's content. Links that already handle
 * their own click (Hub footnotes, contents lists) are left alone.
 *
 * @param {MouseEvent} event
 * @param {(target: Element) => void} scrollTo
 */
export function followInPageLink(event, scrollTo) {
  if (event.defaultPrevented || !event.target.closest) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  let id = link.getAttribute("href").slice(1);
  if (!id) return;
  try {
    id = decodeURIComponent(id);
  } catch {
    // Not percent-encoded: use it as written.
  }
  event.preventDefault();
  const target = document.getElementById(id);
  if (!target) return;
  scrollTo(target);
  moveFocusTo(target);
}

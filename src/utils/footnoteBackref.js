// markdown-it-footnote ends each footnote with a back-link whose only text is
// "↩︎", which NVDA reads as "right arrow curving left", the same for every
// footnote: a list of them says nothing about where each goes (WCAG 2.4.4).
// Each back-link now names its footnote: "Back to text, footnote 3"; a
// footnote cited more than once gets one per citation: "…, footnote 3,
// citation 2". The words are hidden text in the link, not an aria-label: the
// label did not contain the arrow, the link's only visible text, and Alfa
// failed that as a mismatch (WCAG 2.5.3).
const nameFootnoteBackrefs = function (md) {
  const render = md.renderer.rules.footnote_anchor;
  md.renderer.rules.footnote_anchor = (tokens, idx, options, env, slf) => {
    const { id, subId } = tokens[idx].meta;
    const label =
      `Back to text, footnote ${id + 1}` +
      (subId > 0 ? `, citation ${subId + 1}` : "");
    return render(tokens, idx, options, env, slf).replace(
      /(class="footnote-backref">)([^<]*)(<\/a>)/,
      `$1<span aria-hidden="true">$2</span><span class="sr-only">${label}</span>$3`
    );
  };
  return md;
};

module.exports = { nameFootnoteBackrefs };

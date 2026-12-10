// markdown-it 13 and later find web addresses in the text around inline HTML
// too, and their link finder (linkify-it 5) ends an address only at a space
// or the end of the text: before a tag, the punctuation that closes a
// sentence went into the link. "Apply at https://grants.illinois.gov/portal/.</u>"
// linked to "…/portal/.", which does not exist (two funding notices, three
// links, December 2026). Punctuation directly before a tag stays outside the
// link, as it did with markdown-it 12.
const TRAILING = /[.,;:!?]+$/;

const linkifyFullStop = function (md) {
  const linkify = md.linkify;
  const matchAtStart = linkify.matchAtStart.bind(linkify);
  linkify.matchAtStart = (text) => {
    const found = matchAtStart(text);
    if (!found || text.charAt(found.lastIndex) !== "<") return found;
    const cut = (found.raw.match(TRAILING) || [""])[0].length;
    if (!cut) return found;
    found.raw = found.raw.slice(0, -cut);
    found.text = found.text.slice(0, -cut);
    found.url = found.url.slice(0, -cut);
    found.lastIndex -= cut;
    return found;
  };
  return md;
};

module.exports = { linkifyFullStop };

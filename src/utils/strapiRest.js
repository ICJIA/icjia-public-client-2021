// Strapi 5's REST lists, in the shape the pages were written for.
//
// Strapi 5 answers { data: [...], meta } with createdAt, updatedAt and
// publishedAt; the pages and the search index read a plain list with
// created_at, updated_at and published_at. CommonJS, so that the build's
// generators can use it too.
const listUrl = (base, type, start, limit) =>
  `${base}/api/${type}?pagination[start]=${start}&pagination[limit]=${limit}&sort=id:asc&populate=*`;

const fromStrapi5 = (row) => {
  const {
    documentId,
    createdAt,
    updatedAt,
    publishedAt,
    // eslint-disable-next-line no-unused-vars
    legacyId,
    ...rest
  } = row;
  return {
    ...rest,
    id: documentId,
    published_at: publishedAt,
    created_at: createdAt,
    updated_at: updatedAt,
  };
};

// Every published row of a type. `get` is axios.get, or one that tries again.
async function fetchAll(get, base, type, limit = 500) {
  const rows = [];
  for (;;) {
    const { data } = await get(listUrl(base, type, rows.length, limit));
    rows.push(...data.data.map(fromStrapi5));
    if (!data.data.length || rows.length >= data.meta.pagination.total)
      return rows;
  }
}

module.exports = { fetchAll, fromStrapi5, listUrl };

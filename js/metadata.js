'use strict';
let token = '';
async function tm(path, params = {}) {
  let u =
    'https://api.themoviedb.org/3/' + path + '?' + new URLSearchParams({ language: tmdbLocale(), ...params });
  let r = await fetch(u, {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(18000),
    redirect: 'error',
  });
  if (!r.ok)
    throw Error(
      r.status === 401
        ? uiText('Sprawdź token TMDB w ustawieniach.')
        : `${uiText('TMDB · błąd')} ` + r.status,
    );
  return r.json();
}
const picture = (p, w = 'w342') => (/^\/[\w.-]+$/.test(p) ? 'https://image.tmdb.org/t/p/' + w + p : '');
async function cachePic(path, w) {
  if (!picture(path, w)) return '';
  let r = await fetch(picture(path, w), { signal: AbortSignal.timeout(18000) });
  if (!r.ok) throw Error(uiText('Nie udało się pobrać obrazu.'));
  return api('image', await r.blob());
}
async function metadataDetails(kind, id) {
  let r = await tm(kind + '/' + id, {
    append_to_response: 'credits,images',
    include_image_language: tmdbLocale() === 'en-US' ? 'en,null,pl' : 'pl,null,en',
  });
  if (!box.open) return;
  let posters = [
    ...new Set(
      [r.poster_path, ...(r.images?.posters?.map((x) => x.file_path) || [])].filter((p) => picture(p)),
    ),
  ].slice(0, 12);
  let regions = new Intl.DisplayNames(tmdbLocale(), { type: 'region' });
  let data = {
    tmdb: kind + '/' + id,
    title: r.name || r.title,
    year: (r.release_date || r.first_air_date || '').slice(0, 4),
    genre: r.genres?.[0]?.name,
    g2: r.genres?.[1]?.name,
    desc: r.overview,
    country: r.production_countries
      ?.map((x) => (x.iso_3166_1 === 'US' ? 'USA' : regions.of(x.iso_3166_1)))
      .join(', '),
    cast: r.credits?.cast?.map((x) => x.name).join(', '),
    director: r.credits?.crew
      ?.filter((x) => x.job === 'Director')
      .map((x) => x.name)
      .join(', '),
    score: r.vote_average ? r.vote_average.toFixed(1).replace('.', ',') : '',
  };
  data.originalTitle = r.original_title || r.original_name;
  data.genres = (r.genres || []).map((g) => g.name);
  data.people = [
    ...(r.credits?.cast || []),
    ...(r.credits?.crew || []).filter((p) => p.job === 'Director'),
    ...(r.created_by || []),
  ]
    .filter((p) => Number.isSafeInteger(p.id) && p.name)
    .map(({ id, name }) => ({ id, name }));
  const languages = new Intl.DisplayNames(tmdbLocale(), { type: 'language' });
  if (r.original_language) {
    const lang = languages.of(r.original_language);
    if (lang) data.language = lang[0].toUpperCase() + lang.slice(1);
  }
  data.studio = r.production_companies
    ?.slice(0, 3)
    .map((c) => c.name)
    .join(', ');
  data.writer = unique(
    r.credits?.crew?.filter((c) => ['Screenplay', 'Writer'].includes(c.job)).map((c) => c.name) || [],
  ).join(', ');
  if (kind === 'tv' && !data.director) data.director = r.created_by?.map((c) => c.name).join(', ');
  data.votes = r.vote_count;
  return { data, posters, background: r.backdrop_path };
}

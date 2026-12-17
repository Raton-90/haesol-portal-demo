(() => {
  const field = document.getElementById('portal-query');
  const status = document.getElementById('portal-search-status');
  const list = document.getElementById('portal-results');
  const query = new URLSearchParams(location.search).get('q')?.trim() || '';
  if (!query) return;

  const normalized = (text) => text.normalize('NFC').toLocaleLowerCase('ko');
  const words = normalized(query).split(/\s+/u);
  field.value = query;
  const results = PORTAL_SEARCH_INDEX.filter(({title, description}) =>
    words.every((word) => normalized(`${title} ${description}`).includes(word)));
  status.textContent = results.length ? `검색 결과 ${results.length}건` : '검색 결과 0건. 다른 검색어를 입력하거나 검색을 초기화해 주세요.';

  for (const {url, title, description} of results) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    const summary = document.createElement('span');
    link.href = url;
    link.textContent = title;
    summary.textContent = description;
    row.append(link, summary);
    list.append(row);
  }
})();

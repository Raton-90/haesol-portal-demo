(() => {
  const page = document.querySelector('main').dataset.page;
  const form = document.querySelector('form[data-form]');
  const fromCivil = new URLSearchParams(location.search).get('from') === 'civil';
  const draftKey = 'haesol-demo-draft';
  const fields = ['category', 'subject', 'message'];
  const field = id => document.getElementById(id);

  const mobileMenu = document.querySelector('.mobile-nav');
  mobileMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });

  if (page === 'login-error.html') field('login-id').focus();
  if (page === 'civil-error.html') field('category').focus();

  if (location.protocol === 'file:' || !form && page !== 'civil-done.html') return;
  const readDraft = () => JSON.parse(sessionStorage.getItem(draftKey) || '{}');
  if (page === 'civil-done.html') {
    sessionStorage.removeItem(draftKey);
    return;
  }

  const type = form.dataset.form;
  if (type === 'notice') {
    const requested = new URLSearchParams(location.search).get('q');
    if (requested !== null) field('search').value = requested;
    const applySearch = () => {
      const search = field('search').value.trim();
      const term = search.toLocaleLowerCase('ko');
      const rows = [...field('notice-list').children];
      const shown = rows.filter(row => {
        row.hidden = !row.querySelector('a').textContent.toLocaleLowerCase('ko').includes(term);
        return !row.hidden;
      });
      if (!shown.length) {
        location.href = `notices-empty.html?${new URLSearchParams({q:search})}`;
        return;
      }
      field('results-status').textContent = `검색 결과 ${shown.length}건`;
    };
    if (field('notice-list')) {
      if (requested !== null) applySearch();
      form.addEventListener('submit', event => {
        event.preventDefault();
        applySearch();
      });
    }
  }
  if (type === 'login') {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const passed = field('login-id').value === 'haesol' && field('login-password').value === 'portal1234';
      location.href = passed ? (fromCivil ? 'civil-form.html' : 'services.html') :
        `login-error.html${fromCivil ? '?from=civil' : ''}`;
    });
  }
  if (type === 'civil') {
    const draft = readDraft();
    fields.forEach(id => { if (draft[id]) field(id).value = draft[id]; });
    const labels = {category: '민원 분류를 선택해 주세요.', subject: '제목을 입력해 주세요.', message: '내용을 입력해 주세요.'};
    form.addEventListener('input', event => {
      if (!fields.includes(event.target.id) || !event.target.value.trim()) return;
      const input = event.target;
      const error = field(input.getAttribute('aria-describedby'));
      if (error?.classList.contains('error')) error.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const draft = Object.fromEntries(fields.map(id => [id, field(id).value.trim()]));
      let firstInvalid = null;
      for (const id of fields) {
        if (draft[id]) continue;
        const input = field(id);
        let error = field(input.getAttribute('aria-describedby'));
        if (!error) {
          error = document.createElement('p');
          error.id = `${id}-error`;
          error.className = 'error';
          error.textContent = labels[id];
          input.after(error);
        }
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', error.id);
        firstInvalid ??= input;
      }
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
      location.href = 'civil-review.html';
    });
  }
  if (type === 'submit') {
    const draft = readDraft();
    document.querySelectorAll('[data-review]').forEach(item => {
      if (draft[item.dataset.review]) item.textContent = draft[item.dataset.review];
    });
  }
})();

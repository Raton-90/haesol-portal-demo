(() => {
  const api = window.haesolMock;
  const mode = document.querySelector('[data-mode]').dataset.mode;
  const query = new URLSearchParams(location.search);
  const id = name => document.getElementById(name);
  const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const makeUrl = (file, values) => `${file}?${new URLSearchParams(values)}`;
  const callForm = (name, fn) => id(name).addEventListener('submit', event => {
    event.preventDefault();
    fn(event.currentTarget);
  });
  const node = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const injectValues = data => all('[data-value]').forEach(item => {
    item.textContent = data[item.dataset.value] ?? '—';
  });
  const feedback = (message, href, label) => {
    const item = id('feedback');
    item.textContent = message;
    if (href) {
      const link = node('a', label);
      link.href = href;
      item.append(' ', link);
    }
    item.hidden = false;
    item.focus();
  };

  const mobileMenu = document.querySelector('.mobile-nav');
  mobileMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });

  function noticeList() {
    const form = document.querySelector('[data-filter="notice"]');
    const rows = all('.ds-notice-list > li');
    const controls = all('select,input', form);
    const perPage = 4;
    const focusReturn = query.get('focus');
    controls.forEach(control => control.value = query.get(control.name) || '');
    const search = () => {
      const term = id('keyword').value.trim().toLocaleLowerCase('ko');
      const category = id('category').value;
      const start = id('start').value;
      const end = id('end').value;
      return rows.filter(row => (!category || category === row.dataset.category)
        && (!start || row.dataset.date >= start) && (!end || row.dataset.date <= end)
        && (!term || row.dataset.title.toLocaleLowerCase('ko').includes(term)));
    };
    const render = () => {
      const results = search();
      const pages = Math.ceil(results.length / perPage);
      const page = Math.min(Math.max(parseInt(query.get('page'), 10) || 1, 1), pages || 1);
      const showing = new Set(results.slice((page - 1) * perPage, page * perPage));
      rows.forEach(row => {
        row.hidden = !showing.has(row);
        const link = row.querySelector('a');
        const saved = new URLSearchParams(query);
        saved.delete('focus');
        saved.set('list', link.getAttribute('href').split('?')[0]);
        link.href = makeUrl(link.getAttribute('href').split('?')[0], saved);
      });
      id('results').textContent = `검색 결과 ${results.length}건${pages ? ` · ${page}/${pages} 페이지` : ''}`;
      id('empty').hidden = results.length > 0;
      id('featured-notices').hidden = ['category','q','start','end','page'].some(key => query.has(key));
      document.querySelector('.ds-notice-heading').hidden = results.length === 0;
      id('pagination').replaceChildren();
      for (let number = 1; number <= pages && pages > 1; number++) {
        const link = node('a', String(number));
        const next = new URLSearchParams(query);
        next.delete('focus');
        next.set('page', number);
        link.href = makeUrl('notices.html', next);
        link.className = 'button';
        link.setAttribute('aria-label', `${number} 페이지`);
        if (number === page) link.setAttribute('aria-current', 'page');
        id('pagination').append(link);
      }
    };
    id('end').addEventListener('input', () => id('end').setCustomValidity(''));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const invalidRange = id('start').value && id('end').value && id('end').value < id('start').value;
      id('end').setCustomValidity(invalidRange ? '종료일은 시작일과 같거나 이후여야 합니다.' : '');
      if (!form.reportValidity()) return;
      const next = new URLSearchParams();
      new FormData(form).forEach((value, name) => { if (value) next.set(name, value); });
      location.href = makeUrl('notices.html', next);
    });
    render();
    if (focusReturn) all('[data-notice-link]').find(link =>
      !link.closest('li').hidden && link.getAttribute('href').split('?')[0] === focusReturn)?.focus();
  }

  function noticeDetail() {
    const backQuery = new URLSearchParams();
    for (const key of ['category','q','start','end','page']) {
      if (query.has(key)) backQuery.set(key, query.get(key));
    }
    const focus = query.get('list');
    if (/^notice-\d+\.html$/.test(focus || '')) backQuery.set('focus', focus);
    id('notice-back').href = makeUrl('notices.html', backQuery);
    all('[data-notice-link]').forEach(link => {
      const next = new URLSearchParams(query);
      link.href = makeUrl(link.getAttribute('href'), next);
    });
  }

  function facilityList() {
    const form = document.querySelector('[data-filter="facility"]');
    all('select', form).forEach(field => field.value = query.get(field.name) || '');
    const cards = all('.ds-facility-card');
    const count = cards.filter(card => {
      card.hidden = all('select', form).some(field => field.value && card.dataset[field.name] !== field.value);
      return !card.hidden;
    }).length;
    id('results').textContent = `검색 결과 ${count}곳`;
    id('empty').hidden = count > 0;
  }

  function slots() {
    const previous = api.read('draft:booking');
    const requested = query.get('facility') || previous?.venue;
    const venue = Object.hasOwn(api.venues, requested) ? requested : 'culture';
    id('booking-venue').textContent = api.venues[venue];
    const date = id('booking-day');
    const course = api.courseSlots[venue];
    if (course) {
      setTitle('강좌 회차 선택');
      date.replaceChildren(Object.assign(node('option',course.date), {value:course.date}));
      document.querySelector('a[href="facilities.html"].button').href = 'learning.html';
      document.querySelector('a[href="learning.html"].button').textContent = '강좌 목록';
    }
    if (previous?.venue === venue) date.value = previous.date;
    let choices = [];
    const render = () => {
      choices = api.availability(venue, date.value);
      const radios = choices.map(slot => {
        const label = node('label', '');
        label.className = 'ds-choice ds-slot';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'slot';
        radio.value = slot.slotId;
        radio.disabled = !slot.remaining;
        radio.checked = slot.remaining > 0 && slot.slotId === previous?.slotId;
        label.append(radio, node('strong', slot.time), node('span', slot.remaining ? `잔여 ${slot.remaining}석` : '마감'));
        return label;
      });
      id('slot-options').replaceChildren(...radios);
      id('availability').textContent = `선택 가능한 시간 ${choices.filter(slot => slot.remaining).length}개`;
      id('slot-error').hidden = true;
    };
    render();
    date.addEventListener('change', render);
    id('slot-options').addEventListener('change', () => { id('slot-error').hidden = true; });
    callForm('slots-form', form => {
      const selected = choices.find(slot => slot.slotId === new FormData(form).get('slot'));
      if (!selected) {
        id('slot-error').hidden = false;
        const first = form.querySelector('input:not(:disabled)');
        first.setAttribute('aria-describedby','slot-error');
        first.focus();
        return;
      }
      const requestId = previous?.slotId === selected.slotId ? previous.requestId : crypto.randomUUID();
      api.save('draft:booking', { venue, date:date.value, ...selected, requestId });
      location.href = api.read('identity:booking') ? 'reservation-review.html' : 'booking-identity.html';
    });
  }

  function identity(task) {
    const booking = task === 'booking';
    id('cancel-auth').addEventListener('click', () => feedback('인증을 취소했습니다. 인증 방법을 선택한 뒤 다시 시도할 수 있습니다.'));
    callForm('identity-form', form => {
      api.authenticate(task, new FormData(form).get('method'));
      location.href = booking
        ? (api.read('draft:booking') ? 'reservation-review.html' : 'reservation-slots.html')
        : (query.get('resume') === 'review' && api.read('draft:civil') ? 'civil-check.html' : 'civil-write.html');
    });
  }

  function setTitle(title) {
    id('screen-title').textContent = title;
    document.title = `${title} | 해솔구청`;
    document.querySelector('.ds-crumb [aria-current="page"]').textContent = title;
  }

  function writeCivil() {
    if (!api.read('identity:civil')) { location.replace('civil-identity.html'); return; }
    const form = id('civil-write');
    const previous = api.read('draft:civil');
    const inputs = all('[required]', form);
    if (previous) {
      inputs.forEach(input => input.value = previous[input.name]);
      form.elements.attachment.checked = Boolean(previous.attachment);
    }
    const clearError = input => {
      id(`${input.id}-error`)?.remove();
      input.removeAttribute('aria-invalid');
      const current = (input.getAttribute('aria-describedby') || '').split(' ')
        .filter(value => value && value !== `${input.id}-error`);
      if (current.length) input.setAttribute('aria-describedby',current.join(' '));
      else input.removeAttribute('aria-describedby');
    };
    inputs.forEach(input => input.addEventListener('input', () => {
      if (input.value.trim()) clearError(input);
    }));
    callForm('civil-write', current => {
      let first;
      for (const input of inputs) {
        clearError(input);
        if (input.value.trim()) continue;
        const name = input.labels[0].firstChild.textContent.trim();
        const error = node('p', `${name} 항목을 입력하거나 선택해 주세요.`);
        error.className = 'ds-error';
        error.id = `${input.id}-error`;
        input.after(error);
        input.setAttribute('aria-invalid','true');
        input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'),error.id].filter(Boolean).join(' '));
        first ||= input;
      }
      if (first) { first.focus(); return; }
      const draft = Object.fromEntries(inputs.map(input => [input.name,input.value.trim()]));
      draft.attachment = current.elements.attachment.checked ? '현장 사진 예시.jpg' : '';
      const unchanged = previous && Object.keys(draft).every(key => draft[key] === previous[key]);
      draft.requestId = unchanged ? previous.requestId : crypto.randomUUID();
      api.save('draft:civil',draft);
      location.href = 'civil-check.html';
    });
  }

  function review(task) {
    const booking = task === 'booking';
    const draft = api.read(`draft:${task}`);
    if (!draft) {
      location.replace(api.read(`receipt:${task}`)
        ? (booking ? 'reservation-done.html' : 'civil-receipt.html')
        : (booking ? 'facilities.html' : 'civil.html'));
      return;
    }
    if (!api.read(`identity:${task}`)) {
      location.replace(booking ? 'booking-identity.html' : 'civil-identity.html?resume=review');
      return;
    }
    injectValues(booking
      ? { venue: api.venues[draft.venue], when: `${draft.date} ${draft.time}` }
      : { ...draft, attachment:draft.attachment || '없음' });
    if (booking && Object.hasOwn(api.courseSlots,draft.venue)) {
      setTitle('강좌 신청 내용 확인');
      id('booking-agree').parentElement.childNodes[1].textContent = '강좌 안내와 신청 내용을 확인했습니다. ';
      id('booking-submit').querySelector('[type=submit]').textContent = '강좌 신청 확정';
    }
    callForm(booking ? 'booking-submit' : 'civil-submit', async form => {
      if (booking && !form.elements.agree.checked) {
        form.reportValidity();
        return;
      }
      const button = form.querySelector('[type=submit]');
      if (button.disabled) return;
      button.disabled = true;
      try {
        const scenario = id(booking ? 'booking-case' : 'civil-case').value;
        const result = booking ? await api.reserve(draft, scenario) : await api.submitCivil(draft, scenario);
        if (result.state === 'accepted') {
          location.href = booking ? 'reservation-done.html' : 'civil-receipt.html';
        } else if (result.state === 'conflict') {
          feedback('선택한 시간의 예약이 마감되었습니다.', 'reservation-slots.html', '다른 회차 선택');
        } else if (result.state === 'session') {
          feedback('인증 시간이 끝났습니다. 작성한 내용은 이 시연 탭에 남아 있습니다.',
            booking ? 'booking-identity.html' : 'civil-identity.html?resume=review', '다시 본인 확인');
        } else {
          id(booking ? 'booking-case' : 'civil-case').value = '';
          feedback('일시적인 오류로 완료하지 못했습니다. 입력 내용을 유지했으니 다시 시도해 주세요.');
        }
      } finally { button.disabled = false; }
    });
  }

  function done(task) {
    const result = api.read(`receipt:${task}`);
    if (!result) {
      location.replace(task === 'booking' ? 'facilities.html' : 'civil.html');
      return;
    }
    injectValues(result);
    if (task === 'booking' && result.isCourse) {
      setTitle('강좌 신청이 완료되었습니다');
      document.querySelector('.ds-success h2').textContent = '강좌 접수 확인서';
      const more = document.querySelector('a[href="facilities.html"].button');
      more.href = 'learning.html';
      more.textContent = '다른 강좌 보기';
    }
  }

  const entry = {
    'notice-list': noticeList,
    'notice-detail': noticeDetail,
    'facility-list': facilityList,
    slots,
    'booking-identity': () => identity('booking'),
    'civil-identity': () => identity('civil'),
    'booking-review': () => review('booking'),
    'civil-review': () => review('civil'),
    'civil-write': writeCivil,
    'booking-done': () => done('booking'),
    'civil-done': () => done('civil'),
  }[mode];
  if (entry) entry();
})();

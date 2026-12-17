(() => {
  const labels = {news:'구정소식 분류',media:'알림과 참여 구분',life:'맞춤서비스 분류',visit:'해솔구 탐방 분류'};
  for (const list of document.querySelectorAll('[data-tabs]')) {
    const buttons = [...list.querySelectorAll('[data-tab]')];
    const panels = buttons.map(button => document.getElementById(`panel-${button.dataset.tab}`));
    list.setAttribute('role','tablist');
    list.setAttribute('aria-label',labels[list.dataset.tabs]);
    if (list.dataset.tabs === 'news') list.setAttribute('aria-orientation','vertical');

    function select(index, focus = false) {
      buttons.forEach((button,i) => {
        button.tabIndex = i === index ? 0 : -1;
        button.setAttribute('aria-selected', String(i === index));
        panels[i].hidden = i !== index;
      });
      if (focus) buttons[index].focus();
    }

    buttons.forEach((button,index) => {
      button.setAttribute('role','tab');
      button.setAttribute('aria-controls',panels[index].id);
      panels[index].setAttribute('role','tabpanel');
      panels[index].setAttribute('aria-labelledby',button.id);
      button.addEventListener('click',() => select(index));
      button.addEventListener('keydown', event => {
        const offsets = {ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1};
        const offset = offsets[event.key];
        if (!offset && event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length-1 : (index+offset+buttons.length)%buttons.length;
        select(target,true);
      });
    });
    select(0);
  }

  for (const form of document.querySelectorAll('form[data-service]')) {
    form.addEventListener('submit',event => {
      const selected = form.querySelector('input:checked');
      if (!selected) return;
      event.preventDefault();
      location.href=selected.value;
    });
  }
})();

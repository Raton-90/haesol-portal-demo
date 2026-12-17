(() => {
  const carousel = document.querySelector('[data-carousel]');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('[data-slide]')];
  const controls = carousel.querySelector('.banner-controls');
  const viewport = carousel.querySelector('.banner-viewport');
  const position = carousel.querySelector('.banner-count');
  const status = carousel.querySelector('[data-banner-status]');
  const play = carousel.querySelector('[data-play]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let rotation;
  let origin;

  function show(index, direction = 0, announce = false) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    position.textContent = `${current + 1} / ${slides.length}`;
    if (announce) status.textContent = `${slides[current].dataset.title}, 배너 ${current + 1}/${slides.length}`;
    if (direction && !reducedMotion.matches) {
      slides[current].animate([{transform:`translateX(${direction * 32}px)`,opacity:.65},{transform:'none',opacity:1}],{duration:220});
    }
  }

  function stop() {
    clearInterval(rotation);
    rotation = undefined;
    play.setAttribute('aria-pressed','false');
    play.firstElementChild.textContent = '▷';
  }

  function move(direction) {
    stop();
    show(current + direction,direction,true);
  }

  controls.hidden = false;
  show(0);
  carousel.addEventListener('focusin', stop);
  viewport.addEventListener('pointerenter', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  controls.querySelector('[data-prev]').addEventListener('click', () => move(-1));
  controls.querySelector('[data-next]').addEventListener('click', () => move(1));
  play.addEventListener('click', () => {
    if (rotation !== undefined) {
      stop();
      status.textContent = '배너 자동 넘김을 정지했습니다.';
    } else {
      rotation = setInterval(() => show(current + 1, 1), 5000);
      play.setAttribute('aria-pressed','true');
      play.firstElementChild.textContent = 'Ⅱ';
      status.textContent = '배너 자동 넘김을 시작했습니다.';
    }
  });
  controls.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  viewport.addEventListener('touchstart', event => {
    const {clientX,clientY}=event.touches[0];
    origin = {clientX,clientY};
  },{passive:true});
  viewport.addEventListener('touchend', event => {
    if (!origin) return;
    const {clientX,clientY}=event.changedTouches[0];
    const x=clientX-origin.clientX;
    const y=clientY-origin.clientY;
    origin=undefined;
    if (Math.abs(x)>48 && Math.abs(x)>1.5*Math.abs(y)) move(x<0 ? 1 : -1);
  },{passive:true});
})();

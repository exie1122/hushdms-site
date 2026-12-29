// Plays the Hush+ demos: the one nearest the middle of the screen, once half of it shows. A tap
// pauses or plays. With Reduce Motion, or where the browser refuses to autoplay, the still stays
// with a play button on it.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const demos = [...document.querySelectorAll('.demo button')];
  const film = (demo) => demo.querySelector('video');
  const paused = new Set(); // stopped by a tap, so scrolling doesn't start them again

  const play = (demo) => {
    demos.forEach((other) => { if (other !== demo) film(other).pause(); });
    film(demo).play().catch((error) => { if (error.name === 'NotAllowedError') demo.classList.add('ask'); });
  };

  const update = () => {
    let best, nearest = Infinity;
    for (const demo of demos) {
      const box = demo.getBoundingClientRect();
      const shown = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
      if (shown <= 0) film(demo).pause();
      const distance = Math.abs((box.top + box.bottom - innerHeight) / 2);
      if (shown >= box.height / 2 && distance < nearest) [best, nearest] = [demo, distance];
    }
    if (!best || still.matches) return;
    if (paused.has(best)) demos.forEach((demo) => film(demo).pause());
    else if (film(best).paused) play(best);
  };

  for (const demo of demos) {
    film(demo).addEventListener('play', () => { demo.classList.remove('ask'); demo.classList.add('playing'); });
    film(demo).addEventListener('pause', () => demo.classList.remove('playing'));
    demo.addEventListener('click', () => {
      if (film(demo).paused) { paused.delete(demo); play(demo); }
      else { paused.add(demo); film(demo).pause(); demo.classList.add('ask'); }
    });
  }

  const askAll = () => { if (still.matches) demos.forEach((demo) => { film(demo).pause(); demo.classList.add('ask'); }); };
  still.addEventListener('change', () => { demos.forEach((demo) => demo.classList.toggle('ask', paused.has(demo))); askAll(); update(); });
  askAll();

  // Load each one a screen before it's needed.
  const loader = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    film(entry.target).preload = 'auto';
    loader.unobserve(entry.target);
  }), { rootMargin: '100% 0px' });
  demos.forEach((demo) => loader.observe(demo));

  let waiting = false;
  const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; update(); });
  };
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon);
  addEventListener('pageshow', soon);
  soon();
})();

(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- header: light over light sections, burger ---------- */
  const header = document.querySelector('.header');
  const hero = document.querySelector('.hero');
  const darkBlocks = [...document.querySelectorAll('.hero, .night, .join')];
  const updateHeader = () => {
    const y = 40;
    const overDark = darkBlocks.some(el => {
      const r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    });
    header.classList.toggle('is-light', !overDark);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);

  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');
  const setMenu = open => {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', e => { if (!header.contains(e.target)) setMenu(false); });

  // Ease between anchors while leaving wheel, touch and keyboard scrolling native.
  let scrollFrame = 0;
  const cancelScroll = () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
  };
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate']) {
    window.addEventListener(event, cancelScroll, { passive: true });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    cancelScroll();
    const current = window.scrollY;
    const offset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const top = target.id === 'top' ? 0 : current + target.getBoundingClientRect().top - offset;
    const end = Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
    const distance = end - current;
    const duration = Math.min(1750, 580 + Math.sqrt(Math.abs(distance)) * 14);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    const started = performance.now();
    const move = now => {
      const t = Math.abs(distance) < 1 ? 1 : Math.min(1, (now - started) / duration);
      // Quintic easing starts and ends with zero velocity and acceleration.
      const progress = t * t * t * (10 + t * (-15 + 6 * t));
      window.scrollTo({ top: current + distance * progress, behavior: 'instant' });
      if (t < 1) {
        scrollFrame = requestAnimationFrame(move);
      } else {
        scrollFrame = 0;
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    };
    move(started);
  });

  /* ---------- section titles: split into words ---------- */
  document.querySelectorAll('main h2').forEach(h => {
    let i = 0;
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = part;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') wrap(n);
      });
    };
    wrap(h);
    h.classList.add('split', 'reveal-split');
  });

  /* ---------- stats: count up ---------- */
  const countUp = el => {
    const m = el.textContent.match(/^(\d+)(.*)$/);
    if (!m) return;
    const to = +m[1], rest = m[2], dur = reduce.matches ? 500 : 1100, t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e) + rest;
      if (k < 1) requestAnimationFrame(tick);
    };
    el.textContent = '0' + rest;
    requestAnimationFrame(tick);
  };
  setTimeout(() => document.querySelectorAll('.stats b').forEach(countUp), 400);

  /* ---------- timeline progress line ---------- */
  const timeline = document.querySelector('.timeline');
  if (timeline) {
    const upd = () => {
      const r = timeline.getBoundingClientRect();
      const p = (innerHeight * 0.6 - r.top) / r.height;
      timeline.style.setProperty('--progress', Math.max(0, Math.min(1, p)).toFixed(3));
    };
    upd();
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
  }

  /* ---------- reveal on scroll ---------- */
  const items = document.querySelectorAll('.reveal, .reveal-split');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const siblings = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
        const idx = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(idx, 6) * (reduce.matches ? 40 : 70)}ms`;
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(el => io.observe(el));
  } else {
    items.forEach(el => el.classList.add('is-in'));
  }
  // first screen shows at once
  hero && hero.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${i * (reduce.matches ? 60 : 110)}ms`;
    requestAnimationFrame(() => el.classList.add('is-in'));
  });

  /* ---------- timeline accordion ---------- */
  document.querySelectorAll('.step__head').forEach(btn => {
    btn.addEventListener('click', () => {
      const step = btn.closest('.step');
      const open = !step.classList.contains('is-open');
      step.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  const firstStep = document.querySelector('.step');
  if (firstStep) { firstStep.classList.add('is-open'); firstStep.querySelector('.step__head').setAttribute('aria-expanded', 'true'); }

  /* ---------- interests ---------- */
  const interests = [
    [
      "Мне нравится разбираться, как устроена инфраструктура. Особенно люблю момент, когда замечаешь закономерность в ручной работе, описываешь её один раз и дальше всё работает само.",
      "Когда собирал «Моё зерно», особенно оценил эту штуку. Хочется спокойно менять приложение и знать, что при следующем запуске всё соберётся так же. Мне вообще любопытно, кто первым посмотрел на привычную последовательность действий и догадался поручить её машине."
    ],
    [
      "Мне интересно, как устроена жизнь зернохранилища. На выставках люблю расспрашивать людей, как они следят за зерном и что помогает им вовремя заметить проблему.",
      "От этих разговоров зависит, каким получится «Моё зерно». Нарисовать график температуры довольно просто. Гораздо интереснее понять, в какой момент человек посмотрит на него, отложит другие дела и пойдёт проверять зерно."
    ],
    [
      "Мне любопытно, как люди решаются делать своё и на что живёт проект до первых продаж. Сейчас разбираюсь в этом на собственном опыте.",
      "С «Моим зерном» у меня сейчас вполне земной вопрос. Что нужно успеть за 45 дней пилота, чтобы в конце человек мог решить, хочет ли он пользоваться платформой дальше? Про это мне особенно интересно говорить с другими основателями."
    ],
    [
      "Люблю показывать людям раннюю версию продукта. Иногда достаточно посмотреть, где человек замешкался, чтобы понять, что стоит переделать.",
      "Поэтому мне нравится идея открытого демо. Можно дать человеку ссылку, предложить найти нужное хранилище и посмотреть, куда он нажмёт первым. Так я могу проверить, насколько понятен кабинет тому, кто видит его впервые."
    ],
    [
      "Учусь спрашивать и слушать. Мне интересно, как человек сам описывает свою задачу и почему в итоге решает попробовать продукт.",
      "На ЮГАГРО я сам подходил к стендам и показывал «Моё зерно». В таких разговорах мне особенно интересно услышать, как на предприятии решают задачу сегодня. Тогда становится понятнее, о чём спрашивать дальше и что вообще стоит показывать."
    ],
    [
      "Веду блог и привыкаю говорить о своей работе открыто. Особенно ценю разговоры, которые начинаются в ответ на пост.",
      "Пока пишу о том, что происходит со мной впервые. Например, как подойти к человеку на выставке или выйти со своим проектом к инвесторам. Мне самому было бы интересно почитать, что другой основатель чувствовал перед своим первым питчем."
    ],
    [
      "Мне интересно, как компьютер учится замечать детали на изображении. Во втором стартапе разбираюсь, какие изменения в кадре действительно важны человеку.",
      "Меня занимает момент, когда мы пытаемся объяснить машине то, что сами узнаём с одного взгляда. Что именно изменилось в кадре? Заметил бы я это при другом освещении? С таких вопросов для меня и начинается работа над мониторингом."
    ]
  ];

  const tabs = [...document.querySelectorAll('.interests__list [role="tab"]')];
  const panel = document.querySelector('.interest');
  const $ = id => document.getElementById(id);
  const render = i => {
    $('i-num').textContent = i + 1;
    $('i-title').textContent = tabs[i].lastChild.textContent;
    $('i-text').replaceChildren(...interests[i].map(text => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    }));
  };
  const select = i => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panel.classList.add('is-swapping');
    setTimeout(() => { render(i); panel.classList.remove('is-swapping'); }, 180);
  };
  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', e => {
      const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const n = (i + dir + tabs.length) % tabs.length;
      tabs[n].focus(); select(n);
    });
  });
  render(0);
})();

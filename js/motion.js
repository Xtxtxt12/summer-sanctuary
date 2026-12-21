/* Summer Sanctuary — motion layer (anime.js)
   Observer-driven entrance/count-up animations.
   No functional logic, no data access: purely presentational.
   Safe no-op when anime.js failed to load or reduced motion is preferred. */
(function () {
  'use strict';
  if (typeof window.anime !== 'function') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var anime = window.anime;

  function visible(el) {
    return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  }

  /* ---------- List stagger: essay / memo / wordbook / search / saved ---------- */
  var LIST_SELECTORS = [
    '.essay-list', '.memo-list', '.wordbook-list',
    '.word-search-results', '.inspire-saved-list', '.stats-milestones'
  ];
  var listTimers = new WeakMap();

  function animateList(container) {
    if (!visible(container)) return;
    var items = Array.prototype.filter.call(container.children, function (el) {
      return el.nodeType === 1 && !el.dataset.motionDone;
    });
    if (!items.length) return;
    items.forEach(function (el) { el.dataset.motionDone = '1'; });
    anime.remove(items);
    anime({
      targets: items,
      opacity: [0, 1],
      translateY: [14, 0],
      duration: 420,
      delay: anime.stagger(45, { start: 30 }),
      easing: 'easeOutCubic',
      complete: function () {
        items.forEach(function (el) { el.style.transform = ''; el.style.opacity = ''; });
      }
    });
  }

  function watchLists(root) {
    LIST_SELECTORS.forEach(function (sel) {
      root.querySelectorAll(sel).forEach(function (container) {
        if (container.dataset.motionWatched) return;
        container.dataset.motionWatched = '1';
        animateList(container);
        new MutationObserver(function () {
          clearTimeout(listTimers.get(container));
          listTimers.set(container, setTimeout(function () { animateList(container); }, 30));
        }).observe(container, { childList: true });
      });
    });
  }

  /* ---------- Word card transition ---------- */
  var lastDirection = 1;
  document.addEventListener('click', function (e) {
    if (e.target.closest('.word-next-btn')) lastDirection = 1;
    else if (e.target.closest('.word-prev-btn')) lastDirection = -1;
  }, true);

  function watchWordCard() {
    var wordText = document.getElementById('wordText');
    var card = document.querySelector('.word-study-body');
    if (!wordText || !card || wordText.dataset.motionWatched) return;
    wordText.dataset.motionWatched = '1';
    var lastWord = wordText.textContent;
    new MutationObserver(function () {
      var now = wordText.textContent;
      if (now === lastWord || !visible(card)) { lastWord = now; return; }
      lastWord = now;
      var parts = card.querySelectorAll(
        '.word-text, .word-phonetic-row, .word-meaning, .word-example-card'
      );
      anime.remove(parts);
      anime({
        targets: parts,
        opacity: [0, 1],
        translateX: [26 * lastDirection, 0],
        duration: 380,
        delay: anime.stagger(55),
        easing: 'easeOutCubic',
        complete: function () {
          parts.forEach(function (el) { el.style.transform = ''; el.style.opacity = ''; });
        }
      });
    }).observe(wordText, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Stats count-up + progress bars ---------- */
  function countUp(el) {
    var target = parseFloat(String(el.textContent).replace(/[^\d.]/g, ''));
    if (!isFinite(target) || target <= 0 || el.dataset.motionCounted === String(target)) return;
    el.dataset.motionCounted = String(target);
    var obj = { v: 0 };
    anime({
      targets: obj,
      v: target,
      duration: 900,
      easing: 'easeOutCubic',
      update: function () { el.textContent = Math.round(obj.v).toLocaleString('en-US'); },
      complete: function () { el.textContent = Math.round(target).toLocaleString('en-US'); }
    });
  }

  function growBars(scope) {
    scope.querySelectorAll('.stats-milestone-bar > span').forEach(function (bar) {
      var target = bar.style.width;
      if (!target || bar.dataset.motionGrown === target) return;
      bar.dataset.motionGrown = target;
      anime({
        targets: bar,
        width: ['0%', target],
        duration: 850,
        easing: 'easeOutCubic'
      });
    });
  }

  function animateStats() {
    var view = document.getElementById('statsView');
    if (!view || !visible(view)) return;
    ['statsLearned', 'statsTotal', 'statsStreak'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) countUp(el);
    });
    view.querySelectorAll('.stats-summary-item b').forEach(countUp);
    growBars(view);
  }

  function watchStats() {
    var view = document.getElementById('statsView');
    if (!view || view.dataset.motionWatched) return;
    view.dataset.motionWatched = '1';
    var timer = null;
    new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(animateStats, 60);
    }).observe(view, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true });
    animateStats();
  }

  /* ---------- Page enter: gentle rise for the active page content ---------- */
  function watchPages() {
    document.querySelectorAll('.page').forEach(function (page) {
      if (page.dataset.motionWatched) return;
      page.dataset.motionWatched = '1';
      new MutationObserver(function () {
        if (!page.classList.contains('active')) return;
        var content = page.querySelector('.st-content');
        if (!content || !visible(content)) return;
        anime.remove(content);
        anime({
          targets: content,
          opacity: [0, 1],
          translateY: [10, 0],
          duration: 360,
          easing: 'easeOutCubic',
          complete: function () { content.style.transform = ''; content.style.opacity = ''; }
        });
        watchLists(document);
        animateStats();
      }).observe(page, { attributes: true, attributeFilter: ['class'] });
    });
  }

  function init() {
    watchLists(document);
    watchWordCard();
    watchStats();
    watchPages();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

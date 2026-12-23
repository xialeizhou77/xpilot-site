'use strict';
(() => {
  const stage = document.getElementById('hero-deck');
  if (!stage) return;
  const tabs = [...stage.querySelectorAll('[role="tab"]')];
  const views = [...stage.querySelectorAll('[role="tabpanel"]')];
  const topics = [...stage.querySelectorAll('[data-topic]')];
  const drafts = [...stage.querySelectorAll('.n-draft')];
  const ranking = stage.querySelector('.n-ranks');

  function showTopic(index) {
    ranking.hidden = index !== null;
    drafts.forEach((draft, i) => { draft.hidden = i !== index; });
    if (index !== null) drafts[index].querySelector('button').focus({ preventScroll: true });
  }

  function select(index) {
    showTopic(null);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      views[i].hidden = i !== index;
    });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      select(next);
      tabs[next].focus({ preventScroll: true });
    });
  });
  topics.forEach((button, i) => {
    button.addEventListener('click', () => showTopic(i));
    drafts[i].querySelector('button').addEventListener('click', () => {
      showTopic(null);
      button.focus({ preventScroll: true });
    });
  });
})();

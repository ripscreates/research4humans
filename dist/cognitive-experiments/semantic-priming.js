(() => {
  'use strict';

  const mount = document.getElementById('experiment');
  if (!mount) return;
  document.body.dataset.experiment = 'semantic-priming';

  const relatedWords = [
    ['cat', 'dog'], ['doctor', 'nurse'], ['bread', 'butter'], ['king', 'queen'],
    ['salt', 'pepper'], ['sun', 'moon'], ['hammer', 'nail'], ['needle', 'thread']
  ];
  const unrelatedWords = [
    ['garden', 'clock'], ['pillow', 'river'], ['window', 'horse'], ['apple', 'ladder'],
    ['music', 'coin'], ['ocean', 'chair'], ['cloud', 'boot'], ['candle', 'train']
  ];
  // Each nonword has the same prime context as a base word, balancing word status
  // across related/unrelated prime contexts. Relatedness analysis uses real words only.
  const relatedNonwords = [
    ['cat', 'dof'], ['doctor', 'dactor'], ['bread', 'budder'], ['king', 'queem'],
    ['salt', 'pebber'], ['sun', 'moop'], ['hammer', 'naip'], ['needle', 'threl']
  ];
  const unrelatedNonwords = [
    ['garden', 'clope'], ['pillow', 'rivel'], ['window', 'horsk'], ['apple', 'laddel'],
    ['music', 'coid'], ['ocean', 'chail'], ['cloud', 'boof'], ['candle', 'traip']
  ];

  const state = { trials: [], index: 0, records: [], active: false, done: false, timer: null, targetAt: 0 };
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const shuffle = (items) => {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
  const notify = (method) => {
    if (window.CogLab && typeof window.CogLab[method] === 'function') window.CogLab[method]();
  };

  function shell() {
    const section = el('section', 'sp-shell');
    section.setAttribute('aria-labelledby', 'sp-title');
    const header = el('header', 'sp-header');
    const title = el('h2', 'sp-title', 'Semantic priming');
    title.id = 'sp-title';
    header.append(title);
    const eyebrow = el('p', 'sp-eyebrow', 'A brief word-recognition task');
    header.append(eyebrow);
    section.append(header);
    return section;
  }

  function showIntro(message) {
    state.active = false;
    state.done = false;
    const section = shell();
    const panel = el('div', 'sp-panel');
    const lead = el('p', 'sp-lead', 'You will see a prime word followed by a target. Decide whether the target is a real English word.');
    const details = el('p', 'sp-copy', 'Use the “Word” or “Nonword” button, or press W or N. Please respond as soon as you can while remaining accurate. Trials are mixed and shuffled.');
    const note = el('p', 'sp-note', 'This is a small educational demonstration, not a diagnostic test. Browser timing is approximate and can vary with device, display, focus, and input delay. Responses stay in this page and are not saved.');
    panel.append(lead, details, note);
    if (message) panel.append(el('p', 'sp-status', message));
    const actions = el('div', 'sp-actions');
    const begin = el('button', 'sp-button sp-button-primary', 'Begin');
    begin.type = 'button';
    begin.addEventListener('click', start);
    actions.append(begin);
    panel.append(actions);
    section.append(panel);
    mount.replaceChildren(section);
  }

  function makeTrials() {
    const trials = [];
    relatedWords.forEach(([prime, target]) => trials.push({ prime, target, lexical: 'word', condition: 'related' }));
    unrelatedWords.forEach(([prime, target]) => trials.push({ prime, target, lexical: 'word', condition: 'unrelated' }));
    relatedNonwords.forEach(([prime, target]) => trials.push({ prime, target, lexical: 'nonword', condition: 'related-context' }));
    unrelatedNonwords.forEach(([prime, target]) => trials.push({ prime, target, lexical: 'nonword', condition: 'unrelated-context' }));
    return shuffle(trials);
  }

  function start() {
    if (state.timer) window.clearTimeout(state.timer);
    state.trials = makeTrials();
    state.index = 0;
    state.records = [];
    state.active = true;
    state.done = false;
    state.targetAt = 0;
    notify('start');
    showTrial();
  }

  function showTrial() {
    if (!state.active) return;
    const trial = state.trials[state.index];
    const section = shell();
    const card = el('div', 'sp-task');
    const progress = el('p', 'sp-progress', `Trial ${state.index + 1} of ${state.trials.length}`);
    progress.setAttribute('aria-label', `Trial ${state.index + 1} of ${state.trials.length}`);
    const stimulus = el('div', 'sp-stimulus');
    stimulus.setAttribute('aria-label', 'Word stimuli');
    const prime = el('p', 'sp-prime', trial.prime);
    prime.setAttribute('aria-label', 'Prime word');
    const target = el('p', 'sp-target', '');
    target.setAttribute('aria-live', 'polite');
    target.setAttribute('aria-label', 'Target');
    stimulus.append(prime, target);
    const instruction = el('p', 'sp-instruction', 'Is the target a real English word?');
    const controls = el('div', 'sp-controls');
    const word = el('button', 'sp-button', 'Word (W)');
    const nonword = el('button', 'sp-button', 'Nonword (N)');
    word.type = nonword.type = 'button';
    word.setAttribute('aria-label', 'Target is a real word. Press W.');
    nonword.setAttribute('aria-label', 'Target is not a real word. Press N.');
    word.disabled = nonword.disabled = true;
    word.addEventListener('click', () => respond('word'));
    nonword.addEventListener('click', () => respond('nonword'));
    controls.append(word, nonword);
    const hint = el('p', 'sp-hint', 'The prime appears briefly before the target. Keyboard shortcuts are available after the target appears.');
    const exit = el('button', 'sp-text-button', 'Exit experiment');
    exit.type = 'button';
    exit.addEventListener('click', exitRun);
    card.append(progress, stimulus, instruction, controls, hint, exit);
    section.append(card);
    mount.replaceChildren(section);

    state.timer = window.setTimeout(() => {
      if (!state.active) return;
      prime.textContent = '';
      target.textContent = trial.target;
      state.targetAt = performance.now();
      word.disabled = nonword.disabled = false;
    }, 500);
  }

  function respond(answer) {
    if (!state.active || !state.targetAt) return;
    const trial = state.trials[state.index];
    const correct = answer === trial.lexical;
    const rt = performance.now() - state.targetAt;
    state.records.push({ lexical: trial.lexical, condition: trial.condition, correct, rt });
    state.targetAt = 0;
    if (state.index + 1 < state.trials.length) {
      state.index += 1;
      showTrial();
    } else {
      finish();
    }
  }

  function meanFor(condition) {
    const group = state.records.filter((r) => r.lexical === 'word' && r.condition === condition);
    const correct = group.filter((r) => r.correct);
    if (!correct.length) return { text: 'No correct responses in this group', n: 0 };
    const mean = correct.reduce((sum, r) => sum + r.rt, 0) / correct.length;
    return { text: `${Math.round(mean)} ms`, n: correct.length };
  }

  function resultRow(label, result) {
    const row = document.createElement('tr');
    const name = el('th', '', label);
    name.scope = 'row';
    const value = el('td', '', result.text);
    row.append(name, value);
    return row;
  }

  function finish() {
    if (state.done) return;
    state.done = true;
    state.active = false;
    state.targetAt = 0;
    if (state.timer) window.clearTimeout(state.timer);
    state.timer = null;
    notify('complete');

    const total = state.records.length;
    const correct = state.records.filter((r) => r.correct).length;
    const accuracy = total ? Math.round((correct / total) * 100) : 0;
    const relatedAll = state.records.filter((r) => r.lexical === 'word' && r.condition === 'related');
    const unrelatedAll = state.records.filter((r) => r.lexical === 'word' && r.condition === 'unrelated');
    const relatedCorrect = relatedAll.filter((r) => r.correct).length;
    const unrelatedCorrect = unrelatedAll.filter((r) => r.correct).length;

    const section = shell();
    const panel = el('div', 'sp-panel sp-results');
    const heading = el('h3', 'sp-result-title', 'Your results');
    const summary = el('p', 'sp-copy', `You identified ${correct} of ${total} targets correctly (${accuracy}% overall).`);
    const table = document.createElement('table');
    table.className = 'sp-table';
    const caption = document.createElement('caption');
    caption.textContent = 'Correct-response results for real-word targets';
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    const conditionHead = el('th', '', 'Prime–target condition');
    conditionHead.scope = 'col';
    const rtHead = el('th', '', 'Mean response time');
    rtHead.scope = 'col';
    headerRow.append(conditionHead, rtHead);
    thead.append(headerRow);
    const tbody = document.createElement('tbody');
    tbody.append(resultRow('Related real-word targets', meanFor('related')), resultRow('Unrelated real-word targets', meanFor('unrelated')));
    table.append(caption, thead, tbody);
    const accuracyText = el('p', 'sp-copy', `Real-word accuracy: related ${relatedCorrect}/${relatedAll.length}; unrelated ${unrelatedCorrect}/${unrelatedAll.length}. Nonword accuracy: ${state.records.filter((r) => r.lexical === 'nonword' && r.correct).length}/${state.records.filter((r) => r.lexical === 'nonword').length}.`);
    const caveat = el('p', 'sp-note', 'Means include only correctly identified real-word targets; an empty correct-response group is shown without a mean. The nonword trials balance word status across prime contexts; semantic relatedness is not interpreted for nonwords. Any difference here is descriptive, not evidence that you personally have a particular phenomenon. Timing is approximate in a browser and affected by hardware, display refresh, background load, and input method.');
    const actions = el('div', 'sp-actions');
    const again = el('button', 'sp-button sp-button-primary', 'Try again');
    again.type = 'button';
    again.addEventListener('click', start);
    actions.append(again);
    panel.append(heading, summary, table, accuracyText, caveat, actions);
    section.append(panel);
    mount.replaceChildren(section);
  }

  function exitRun() {
    if (!state.active) return;
    state.active = false;
    state.targetAt = 0;
    if (state.timer) window.clearTimeout(state.timer);
    state.timer = null;
    notify('exit');
    showIntro('This run ended early. Your responses were not saved.');
  }

  window.addEventListener('keydown', (event) => {
    if (!state.active || !state.targetAt || event.altKey || event.ctrlKey || event.metaKey) return;
    const targetTag = event.target && event.target.tagName;
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;
    if (event.key.toLowerCase() === 'w') {
      event.preventDefault();
      respond('word');
    } else if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      respond('nonword');
    }
  });

  showIntro();
})();

(() => {
  'use strict';

  const mount = document.getElementById('experiment');
  if (!mount) return;
  document.body.dataset.experiment = 'schema-recall';

  const presentedItems = [
    'apron', 'mug', 'plate', 'spoon', 'saucepan',
    'dish towel', 'kettle', 'cutting board', 'salt shaker', 'bowl'
  ];
  const choices = [
    { item: 'apron', shown: true }, { item: 'mug', shown: true }, { item: 'plate', shown: true },
    { item: 'spoon', shown: true }, { item: 'saucepan', shown: true }, { item: 'dish towel', shown: true },
    { item: 'kettle', shown: true }, { item: 'cutting board', shown: true }, { item: 'salt shaker', shown: true },
    { item: 'bowl', shown: true },
    { item: 'refrigerator', shown: false, kind: 'schema-consistent' },
    { item: 'toaster', shown: false, kind: 'schema-consistent' },
    { item: 'oven', shown: false, kind: 'schema-consistent' },
    { item: 'violin', shown: false, kind: 'unrelated' },
    { item: 'suitcase', shown: false, kind: 'unrelated' },
    { item: 'telescope', shown: false, kind: 'unrelated' }
  ];

  const state = { active: false, done: false, timer: null, deadline: 0, duration: 15, selection: new Set() };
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
  const notify = (method, options) => {
    if (window.CogLab && typeof window.CogLab[method] === 'function') window.CogLab[method](options);
  };

  function shell() {
    const section = el('section', 'sr-shell');
    section.setAttribute('aria-labelledby', 'sr-title');
    const header = el('header', 'sr-header');
    const title = el('h2', 'sr-title', 'Schema-guided recognition');
    title.id = 'sr-title';
    const eyebrow = el('p', 'sr-eyebrow', 'A brief kitchen-memory activity');
    header.append(title, eyebrow);
    section.append(header);
    return section;
  }

  function showIntro(message, moveFocus = false) {
    state.active = false;
    state.done = false;
    const section = shell();
    const panel = el('div', 'sr-panel');
    panel.append(
      el('p', 'sr-lead', 'Study a short list of objects. After the list disappears, select every item you remember seeing.'),
      el('p', 'sr-copy', 'The standard list is shown for 15 seconds, then hidden before the choices appear. There is no time limit for making your choices.')
    );
    const durationChoice = document.createElement('fieldset');
    durationChoice.className = 'sr-fieldset sr-duration-choice';
    const durationLegend = el('legend', '', 'Study-list viewing time');
    const standardLabel = el('label', 'sr-duration-option');
    const standardInput = document.createElement('input');
    standardInput.type = 'radio';
    standardInput.name = 'sr-duration';
    standardInput.value = '15';
    standardInput.checked = true;
    standardLabel.append(standardInput, el('span', '', 'Standard · 15 seconds'));
    const extendedLabel = el('label', 'sr-duration-option');
    const extendedInput = document.createElement('input');
    extendedInput.type = 'radio';
    extendedInput.name = 'sr-duration';
    extendedInput.value = '30';
    extendedLabel.append(extendedInput, el('span', '', 'Extended · 30 seconds (modified mode)'));
    durationChoice.append(durationLegend, standardLabel, extendedLabel);
    panel.append(
      durationChoice,
      el('p', 'sr-note', 'The 30-second extension changes the task. Its results are labeled and should be analyzed separately, not pooled or directly compared with the standard 15-second mode. This is an educational activity, not a diagnostic test; responses stay in this page and are not saved.')
    );
    if (message) panel.append(el('p', 'sr-status', message));
    const actions = el('div', 'sr-actions');
    const begin = el('button', 'sr-button sr-button-primary', 'Begin');
    begin.type = 'button';
    begin.addEventListener('click', start);
    actions.append(begin);
    panel.append(actions);
    section.append(panel);
    mount.replaceChildren(section);
    if (moveFocus) begin.focus();
  }

  function start() {
    if (state.timer) window.clearInterval(state.timer);
    state.active = true;
    state.done = false;
    const selectedDuration = mount.querySelector('input[name="sr-duration"]:checked');
    if (selectedDuration) state.duration = Number(selectedDuration.value);
    state.selection = new Set();
    notify('start', { mode: state.duration === 30 ? 'extended' : 'standard' });
    showList();
  }

  function showList() {
    const section = shell();
    const panel = el('div', 'sr-task');
    panel.append(el('p', 'sr-instruction', `Please study these kitchen objects. This ${state.duration === 30 ? 'extended 30-second' : 'standard 15-second'} viewing period ends automatically.`));
    const list = document.createElement('ul');
    list.className = 'sr-list';
    list.setAttribute('aria-label', 'Kitchen objects to study');
    presentedItems.forEach((item) => list.append(el('li', '', item)));
    const time = el('p', 'sr-timer', `Time remaining: ${state.duration} seconds`);
    time.setAttribute('aria-label', `Time remaining: ${state.duration} seconds`);
    time.setAttribute('role', 'timer');
    time.setAttribute('aria-live', 'off');
    const hiddenStatus = el('p', 'sr-status sr-hidden-status', '');
    hiddenStatus.setAttribute('aria-live', 'polite');
    hiddenStatus.setAttribute('role', 'status');
    const continueButton = el('button', 'sr-button sr-button-primary', 'Continue to choices');
    continueButton.type = 'button';
    continueButton.disabled = true;
    continueButton.addEventListener('click', showChoices);
    const exit = el('button', 'sr-text-button', 'Exit experiment');
    exit.type = 'button';
    exit.addEventListener('click', exitRun);
    const actions = el('div', 'sr-actions');
    actions.append(continueButton);
    panel.append(list, time, hiddenStatus, actions, exit);
    section.append(panel);
    mount.replaceChildren(section);

    list.tabIndex = -1;
    list.focus();
    state.deadline = performance.now() + state.duration * 1000;
    state.timer = window.setInterval(() => {
      if (!state.active) return;
      const secondsLeft = Math.max(0, Math.ceil((state.deadline - performance.now()) / 1000));
      if (secondsLeft > 0) {
        time.textContent = `Time remaining: ${secondsLeft} ${secondsLeft === 1 ? 'second' : 'seconds'}`;
        time.setAttribute('aria-label', time.textContent);
        return;
      }
      window.clearInterval(state.timer);
      state.timer = null;
      list.remove();
      time.textContent = 'The study list is now hidden.';
      time.setAttribute('aria-label', time.textContent);
      hiddenStatus.textContent = `The ${state.duration}-second study period is over. The list is hidden; continue when you are ready to make your choices.`;
      continueButton.disabled = false;
      continueButton.focus();
    }, 200);
  }

  function showChoices() {
    if (!state.active || state.timer) return;
    const section = shell();
    const panel = el('div', 'sr-task');
    panel.append(
      el('p', 'sr-instruction', 'Select every item you remember seeing in the earlier list. Choose independently for each item; there is no penalty for leaving an item unselected.'),
      el('p', 'sr-copy sr-choice-help', 'The study list is no longer available. Your selections are recorded only for these results.')
    );
    const form = document.createElement('form');
    form.className = 'sr-form';
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'sr-fieldset';
    const legend = el('legend', '', 'Which objects were on the list?');
    const grid = el('div', 'sr-choice-grid');
    shuffle(choices).forEach((choice, index) => {
      const label = el('label', 'sr-choice');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'remembered-item';
      checkbox.value = String(index);
      checkbox.dataset.item = choice.item;
      checkbox.dataset.shown = choice.shown ? 'true' : 'false';
      checkbox.id = `sr-choice-${index}`;
      const text = el('span', '', choice.item);
      label.htmlFor = checkbox.id;
      label.append(checkbox, text);
      grid.append(label);
    });
    fieldset.append(legend, grid);
    form.append(fieldset);
    const actions = el('div', 'sr-actions');
    const submit = el('button', 'sr-button sr-button-primary', 'See results');
    submit.type = 'submit';
    actions.append(submit);
    form.append(actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!state.active || state.done) return;
      state.selection = new Set(Array.from(form.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.dataset.item));
      finish();
    });
    const exit = el('button', 'sr-text-button', 'Exit experiment');
    exit.type = 'button';
    exit.addEventListener('click', exitRun);
    panel.append(form, exit);
    section.append(panel);
    mount.replaceChildren(section);
    legend.tabIndex = -1;
    legend.focus();
  }

  function appendItemList(parent, items, emptyText) {
    if (!items.length) {
      parent.append(el('p', 'sr-empty', emptyText));
      return;
    }
    const list = document.createElement('ul');
    list.className = 'sr-result-list';
    items.forEach((item) => list.append(el('li', '', item)));
    parent.append(list);
  }

  function outcomeGroup(parent, title, description, entries) {
    const group = el('section', 'sr-outcome');
    const heading = el('h4', '', title);
    const copy = el('p', 'sr-copy', description);
    group.append(heading, copy);
    appendItemList(group, entries, 'None');
    parent.append(group);
  }

  function finish() {
    if (state.done) return;
    state.done = true;
    state.active = false;
    if (state.timer) window.clearInterval(state.timer);
    state.timer = null;
    notify('complete');

    const remembered = (item) => state.selection.has(item);
    const shownSelected = presentedItems.filter(remembered);
    const shownNotSelected = presentedItems.filter((item) => !remembered(item));
    const schemaItems = choices.filter((choice) => choice.kind === 'schema-consistent').map((choice) => choice.item);
    const unrelatedItems = choices.filter((choice) => choice.kind === 'unrelated').map((choice) => choice.item);
    const section = shell();
    const panel = el('div', 'sr-panel sr-results');
    panel.append(el('h3', 'sr-result-title', 'Your recognition choices'));
    panel.append(el('p', 'sr-lead', `You selected ${state.selection.size} item${state.selection.size === 1 ? '' : 's'}. The lists below compare your choices with what was presented; they are not a score.`));
    panel.append(el('p', 'sr-mode-tag', state.duration === 30 ? 'EXTENDED MODE · 30-SECOND VIEWING · ANALYZED SEPARATELY' : 'STANDARD MODE · 15-SECOND VIEWING'));
    panel.append(el('p', 'sr-copy sr-mode-analysis', state.duration === 30
      ? 'This extended exposure is a modified version of the task. More study time can change encoding and recognition, so interpret this run separately from the standard mode; this page does not pool results across runs.'
      : 'This run used the standard 15-second exposure. Recognition choices can still reflect memory, familiarity, guessing, and response threshold.'));

    const outcomes = el('div', 'sr-outcomes');
    outcomeGroup(outcomes, 'Presented items you selected', 'These objects appeared in the study list and were selected by you.', shownSelected);
    outcomeGroup(outcomes, 'Presented items you did not select', 'These objects appeared in the study list but were not selected.', shownNotSelected);
    outcomeGroup(outcomes, 'Unshown kitchen items you selected', 'These kitchen-related objects were not on the study list.', schemaItems.filter(remembered));
    outcomeGroup(outcomes, 'Unshown kitchen items you did not select', 'These kitchen-related objects were not on the study list.', schemaItems.filter((item) => !remembered(item)));
    outcomeGroup(outcomes, 'Unrelated items you selected', 'These objects were not on the study list and are unrelated to the kitchen setting.', unrelatedItems.filter(remembered));
    outcomeGroup(outcomes, 'Unrelated items you did not select', 'These objects were not on the study list.', unrelatedItems.filter((item) => !remembered(item)));

    const revealed = el('section', 'sr-reveal');
    revealed.append(el('h4', '', 'The list that was actually shown'));
    appendItemList(revealed, presentedItems, '');
    const caveat = el('p', 'sr-note', 'Recognition choices can reflect memory, familiarity, guessing, and a person’s response threshold. No confidence ratings were collected, and selecting an unshown item does not by itself establish a false memory. This activity is not diagnostic; repeating it may feel familiar and change later choices.');
    const actions = el('div', 'sr-actions');
    const again = el('button', 'sr-button sr-button-primary', 'Try again');
    again.type = 'button';
    again.addEventListener('click', start);
    actions.append(again);
    panel.append(outcomes, revealed, caveat, actions);
    section.append(panel);
    mount.replaceChildren(section);
    const title = section.querySelector('.sr-result-title');
    title.tabIndex = -1;
    title.focus();
  }

  function exitRun() {
    if (!state.active) return;
    state.active = false;
    if (state.timer) window.clearInterval(state.timer);
    state.timer = null;
    notify('exit');
    showIntro('This activity ended early. Your selections were not saved.', true);
  }

  showIntro();
})();

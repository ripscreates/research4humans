(() => {
  'use strict';

  const root = document.getElementById('experiment');
  if (!root) return;
  document.body.dataset.experiment = 'navon';

  const matrices = {
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    S: ['11111', '10000', '10000', '11111', '00001', '00001', '11111']
  };
  const rows = [];
  let started = false;
  let finished = false;
  let trialIndex = 0;
  let onset = 0;
  let advanceTimer = null;
  const performanceByLevel = { global: [], local: [] };
  const accuracyByLevel = { global: { correct: 0, total: 0 }, local: { correct: 0, total: 0 } };

  const lifecycle = (name) => {
    if (window.CogLab && typeof window.CogLab[name] === 'function') window.CogLab[name]();
  };
  const shuffle = (items) => {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };

  // Four cells of the 2 × 2 design, three trials per cell. Counts are balanced
  // across instructed target letters and across the complete session.
  const conditionSpecs = [
    { level: 'global', congruent: true, globals: ['H', 'S', 'S'] },
    { level: 'global', congruent: false, globals: ['H', 'H', 'S'] },
    { level: 'local', congruent: true, globals: ['H', 'H', 'S'] },
    { level: 'local', congruent: false, globals: ['H', 'S', 'S'] }
  ];
  conditionSpecs.forEach((condition) => {
    condition.globals.forEach((global) => {
      rows.push({
        level: condition.level,
        congruent: condition.congruent,
        global,
        local: condition.congruent ? global : (global === 'H' ? 'S' : 'H')
      });
    });
  });
  shuffle(rows);

  root.innerHTML = `
    <div class="navon-shell" aria-labelledby="navon-title">
      <header class="navon-heading">
        <p class="navon-kicker">A short attention experiment</p>
        <h1 id="navon-title">Whole letters, little letters</h1>
        <p class="navon-intro">A letter made from other letters can be seen at more than one scale. On each turn, follow the level named above the figure.</p>
      </header>
      <section class="navon-card">
        <div class="navon-ready" id="navon-ready">
          <p>Choose which letter you see at the requested level. There are 12 brief turns.</p>
          <button class="navon-button navon-primary" id="navon-begin" type="button">Start the experiment</button>
          <button class="navon-button" id="navon-learning-open" type="button">Read non-scored text alternative</button>
        </div>
        <section class="navon-learning" id="navon-learning" aria-labelledby="navon-learning-title" hidden>
          <h2 id="navon-learning-title" tabindex="-1">Non-scored text alternative</h2>
          <p>This activity normally shows a large letter built from smaller letters. The <strong>global</strong> level is the overall outline; the <strong>local</strong> level is the repeated small letters inside it.</p>
          <p class="navon-learning-example"><strong>Text example:</strong> imagine a large H shape made from many small S letters. The whole shape is H; the parts are S. This explanation is not a trial, collects no response or reaction time, and produces no score.</p>
          <button class="navon-button navon-primary" id="navon-learning-return" type="button">Back to task choices</button>
        </section>
        <div class="navon-task" id="navon-task" hidden>
          <div class="navon-status" role="status" aria-live="polite" aria-atomic="true">
            <p class="navon-instruction" id="navon-instruction"></p>
            <p class="navon-progress" id="navon-progress"></p>
          </div>
          <div class="navon-stimulus-wrap" aria-label="Letter stimulus">
            <div class="navon-stimulus" id="navon-stimulus" role="img" aria-label="A large letter composed of smaller letters"></div>
          </div>
          <p class="navon-prompt" id="navon-prompt">Which letter is shown at this level?</p>
          <div class="navon-choices" role="group" aria-label="Choose the target letter" aria-describedby="navon-key-hint">
            <button class="navon-choice" type="button" data-answer="H" aria-label="H, shortcut key H">H <kbd>H</kbd></button>
            <button class="navon-choice" type="button" data-answer="S" aria-label="S, shortcut key S">S <kbd>S</kbd></button>
          </div>
          <p class="navon-key-hint" id="navon-key-hint">Use the H or S button, or press the matching key.</p>
        </div>
        <div class="navon-results" id="navon-results" hidden>
          <h2 tabindex="-1">Your summary</h2>
          <p class="navon-results-intro">A description of this short demonstration—not a diagnosis or a measure of your ability.</p>
          <div class="navon-result-grid">
            <section class="navon-result" aria-labelledby="navon-global-label">
              <h3 id="navon-global-label">Whole-letter focus</h3>
              <p id="navon-global-result"></p>
            </section>
            <section class="navon-result" aria-labelledby="navon-local-label">
              <h3 id="navon-local-label">Small-letter focus</h3>
              <p id="navon-local-result"></p>
            </section>
          </div>
          <p class="navon-qualification">Reaction times are averaged only for correct responses and are shown in milliseconds. This small, unvalidated exercise is sensitive to device, display, and moment-to-moment attention; it should not be used to compare people or draw clinical conclusions.</p>
        </div>
      </section>
      <p class="navon-footnote">Responses and timing stay in this page session and are not saved.</p>
    </div>`;

  const begin = root.querySelector('#navon-begin');
  const ready = root.querySelector('#navon-ready');
  const learning = root.querySelector('#navon-learning');
  const learningOpen = root.querySelector('#navon-learning-open');
  const learningReturn = root.querySelector('#navon-learning-return');
  const task = root.querySelector('#navon-task');
  const stimulus = root.querySelector('#navon-stimulus');
  const instruction = root.querySelector('#navon-instruction');
  const progress = root.querySelector('#navon-progress');
  const prompt = root.querySelector('#navon-prompt');
  const results = root.querySelector('#navon-results');
  const choices = Array.from(root.querySelectorAll('.navon-choice'));

  function draw(trial) {
    const matrix = matrices[trial.global];
    stimulus.replaceChildren();
    stimulus.dataset.level = trial.level;
    matrix.forEach((line) => {
      Array.from(line).forEach((isFilled) => {
        const cell = document.createElement('span');
        cell.className = 'navon-cell';
        if (isFilled === '1') {
          const glyph = document.createElement('span');
          glyph.className = 'navon-glyph';
          glyph.textContent = trial.local;
          cell.appendChild(glyph);
        }
        stimulus.appendChild(cell);
      });
    });
    stimulus.setAttribute('aria-label', 'A large letter-like shape built from smaller letter shapes in a five-column by seven-row arrangement.');
    instruction.textContent = 'Focus on the ' + (trial.level === 'global' ? 'WHOLE, LARGE LETTER' : 'SMALL LETTERS') + ' — which letter is it?';
    prompt.textContent = trial.level === 'global' ? 'Which letter is the overall shape?' : 'Which letter do the small parts form?';
    progress.textContent = 'Turn ' + (trialIndex + 1) + ' of ' + rows.length;
    onset = performance.now();
  }

  function showTrial() {
    advanceTimer = null;
    if (trialIndex >= rows.length) {
      finish();
      return;
    }
    draw(rows[trialIndex]);
    choices.forEach((button) => { button.removeAttribute('aria-disabled'); });
  }

  function respond(answer) {
    if (!started || finished || trialIndex >= rows.length || advanceTimer !== null) return;
    const trial = rows[trialIndex];
    const responseTime = Math.max(0, performance.now() - onset);
    const target = trial.level === 'global' ? trial.global : trial.local;
    const correct = answer === target;
    accuracyByLevel[trial.level].total += 1;
    if (correct) {
      accuracyByLevel[trial.level].correct += 1;
      performanceByLevel[trial.level].push(responseTime);
    }
    choices.forEach((button) => { button.setAttribute('aria-disabled', 'true'); });
    trialIndex += 1;
    advanceTimer = window.setTimeout(showTrial, 240);
  }

  function reportFor(level) {
    const accuracy = accuracyByLevel[level];
    const correctPct = Math.round((accuracy.correct / accuracy.total) * 100);
    const times = performanceByLevel[level];
    const mean = times.length ? Math.round(times.reduce((sum, value) => sum + value, 0) / times.length) : null;
    return accuracy.correct + ' of ' + accuracy.total + ' correct (' + correctPct + '%). Average correct-response time: ' + (mean === null ? 'not available (no correct responses)' : mean + ' ms') + '.';
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (advanceTimer !== null) {
      window.clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    lifecycle('complete');
    task.hidden = true;
    results.hidden = false;
    root.querySelector('#navon-global-result').textContent = reportFor('global');
    root.querySelector('#navon-local-result').textContent = reportFor('local');
    root.querySelector('#navon-results h2').focus();
  }

  begin.addEventListener('click', () => {
    if (started) return;
    started = true;
    lifecycle('start');
    ready.hidden = true;
    learning.hidden = true;
    task.hidden = false;
    showTrial();
    choices[0].focus();
  });
  learningOpen.addEventListener('click', () => {
    ready.hidden = true;
    learning.hidden = false;
    learning.querySelector('h2').focus();
  });
  learningReturn.addEventListener('click', () => {
    learning.hidden = true;
    ready.hidden = false;
    begin.focus();
  });
  choices.forEach((button) => button.addEventListener('click', () => respond(button.dataset.answer)));
  document.addEventListener('keydown', (event) => {
    if (!started || finished || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'h' || key === 's') {
      event.preventDefault();
      respond(key.toUpperCase());
    }
  });
})();

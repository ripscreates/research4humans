(() => {
  'use strict';

  const root = document.getElementById('experiment');
  if (!root) return;

  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const FLASH_MS = 150;
  const MARKUP = `
    <div class="sp-app" aria-labelledby="sp-title">
      <header class="sp-heading">
        <p class="sp-kicker">MEMORY · A SHORT DEMONSTRATION</p>
        <h1 id="sp-title">A glance, then what?</h1>
        <p class="sp-lede">Compare remembering every letter with remembering one row cued just after the array disappears. Each task uses its own fresh letter grid.</p>
      </header>
      <div class="sp-card">
        <section class="sp-stage" data-stage="ready" aria-labelledby="sp-ready-title">
          <h2 id="sp-ready-title">How it works</h2>
          <ol class="sp-steps">
            <li><strong>Whole report.</strong> Enter all the letters you remember from the first grid.</li>
            <li><strong>Partial report.</strong> After the next grid disappears, a cue tells you which single row to report.</li>
          </ol>
          <p class="sp-caution"><strong>Timing note:</strong> the visual grid is requested for about 150 ms, but actual display timing varies across browsers, devices and refresh rates. This is not a precision timing instrument.</p>
          <fieldset class="sp-mode">
          <legend>Choose a task mode</legend>
            <label class="sp-radio"><input type="radio" name="sp-mode" value="flash" checked><span><strong>Scored visual flash</strong><small>For the original style of task. Arrays disappear automatically after about 150 ms.</small></span></label>
            <label class="sp-radio"><input type="radio" name="sp-mode" value="text"><span><strong>Non-scored text alternative</strong><small>Read each grid and continue when ready. This changes the task; no accuracy or reaction-time results are recorded.</small></span></label>
          </fieldset>
          <p class="sp-alternative-note">The text version exposes each letter as readable text and lets you control when it disappears. It is a learning alternative, not a scored or directly comparable version of the brief-flash task.</p>
          <button class="sp-button sp-primary" id="sp-start" type="button" data-action="start">Start the scored visual task <span aria-hidden="true">→</span></button>
        </section>

        <section class="sp-stage sp-array-stage" data-stage="array" aria-labelledby="sp-array-title" hidden>
          <p class="sp-kicker" data-trial-label>WHOLE REPORT · FRESH ARRAY</p>
          <h2 id="sp-array-title" data-array-prompt tabindex="-1">Remember as many letters as you can.</h2>
          <div class="sp-grid-wrap" data-grid-wrap>
            <div class="sp-grid" data-grid aria-label="Three rows of four letters" aria-hidden="true"></div>
          </div>
          <p class="sp-array-help" data-array-help>Look at the grid. It disappears quickly.</p>
          <button class="sp-button sp-primary" type="button" data-action="dismiss-array" hidden>Array viewed — continue <span aria-hidden="true">→</span></button>
        </section>

        <section class="sp-stage" data-stage="answer" aria-labelledby="sp-answer-title" hidden>
          <p class="sp-kicker" data-answer-label>WHOLE REPORT · TRIAL 1 OF 2</p>
          <div class="sp-cue" data-cue hidden role="status" aria-live="polite" aria-atomic="true"></div>
          <h2 id="sp-answer-title" data-answer-heading>Which letters do you remember?</h2>
          <p class="sp-copy" data-answer-instructions>Type any letters you recall from the grid. Spaces between letters are fine; order does not matter for this approximate score.</p>
          <form class="sp-form" data-form="answer">
            <label class="sp-label" for="sp-answer-input" data-answer-label-for>Letters recalled</label>
            <input class="sp-input" id="sp-answer-input" name="answer" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" aria-describedby="sp-answer-help">
            <p class="sp-field-help" id="sp-answer-help">You may leave this blank if you don’t remember any.</p>
            <button class="sp-button sp-primary" type="submit" data-submit-label>Score this report <span aria-hidden="true">→</span></button>
          </form>
        </section>

        <section class="sp-stage sp-result" data-stage="result" aria-labelledby="sp-result-title" hidden>
          <p class="sp-kicker">YOUR TWO REPORTS</p>
          <h2 id="sp-result-title" tabindex="-1">A whole grid versus a cued row</h2>
          <div class="sp-scores" data-scores></div>
          <p class="sp-copy">In Sperling’s classic partial-report approach, people often recalled more from the briefly available display when asked for just one row immediately afterward than they could report from the entire array. This is consistent with a short-lived, relatively information-rich visual trace—often called iconic memory.</p>
          <p class="sp-copy">Your two arrays were different and your sample is just one pair, so the scores are not a controlled comparison or a measure of memory ability. Browser timing, display conditions, reading strategy and chance all matter. With the text alternative, the display was user-controlled rather than flashed.</p>
          <p class="sp-caveat">This is an educational approximation, not a validated test. The historical task and its procedures are more controlled than this small browser activity.</p>
          <button class="sp-button sp-primary" type="button" data-action="again">Try two fresh arrays <span aria-hidden="true">↻</span></button>
        </section>
      </div>
      <p class="sp-privacy">In the scored visual mode, typed answers are compared in memory for this run only. Text-alternative answers are not scored. Nothing is sent or saved.</p>
    </div>`;

  root.innerHTML = MARKUP;

  const stage = (name) => root.querySelector(`[data-stage="${name}"]`);
  const ready = stage('ready');
  const arrayStage = stage('array');
  const answerStage = stage('answer');
  const resultStage = stage('result');
  const grid = root.querySelector('[data-grid]');
  const gridWrap = root.querySelector('[data-grid-wrap]');
  const arrayPrompt = root.querySelector('[data-array-prompt]');
  const arrayHelp = root.querySelector('[data-array-help]');
  const trialLabel = root.querySelector('[data-trial-label]');
  const dismissButton = root.querySelector('[data-action="dismiss-array"]');
  const cue = root.querySelector('[data-cue]');
  const answerLabel = root.querySelector('[data-answer-label]');
  const answerHeading = root.querySelector('[data-answer-heading]');
  const answerInstructions = root.querySelector('[data-answer-instructions]');
  const answerLabelFor = root.querySelector('[data-answer-label-for]');
  const answerInput = root.querySelector('#sp-answer-input');
  const answerForm = root.querySelector('[data-form="answer"]');
  const startButton = root.querySelector('#sp-start');
  const submitLabel = root.querySelector('[data-submit-label]');
  const scoresOutput = root.querySelector('[data-scores]');
  const allStages = [ready, arrayStage, answerStage, resultStage];

  let timerId = 0;
  let mode = 'flash';
  let activeTrial = '';
  let rowCue = 0;
  let currentLetters = [];
  let wholeScore = null;
  let partialScore = null;
  let started = false;
  let completed = false;

  const cog = (method) => {
    if (window.CogLab && typeof window.CogLab[method] === 'function') window.CogLab[method]();
  };
  const show = (target) => {
    allStages.forEach((item) => { item.hidden = item !== target; });
  };
  const clearTimer = () => {
    if (timerId) window.clearTimeout(timerId);
    timerId = 0;
  };
  const clearGrid = () => {
    grid.replaceChildren();
    grid.setAttribute('aria-hidden', 'true');
    gridWrap.classList.remove('is-visible');
    cue.hidden = true;
    cue.textContent = '';
  };
  const randomArray = () => Array.from({ length: 12 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]);
  const createGrid = () => {
    grid.replaceChildren();
    currentLetters.forEach((letter, index) => {
      const cell = document.createElement('span');
      cell.className = 'sp-letter';
      cell.textContent = letter;
      if (mode === 'text') {
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 4) + 1}, column ${(index % 4) + 1}: ${letter}`);
        cell.setAttribute('role', 'listitem');
      }
      grid.appendChild(cell);
    });
    if (mode === 'text') {
      grid.tabIndex = -1;
      grid.setAttribute('role', 'list');
      grid.setAttribute('aria-label', `Three rows of four letters: ${currentLetters.slice(0, 4).join(' ')}, ${currentLetters.slice(4, 8).join(' ')}, ${currentLetters.slice(8, 12).join(' ')}`);
      grid.removeAttribute('aria-hidden');
    } else {
      grid.removeAttribute('tabindex');
      grid.removeAttribute('role');
      grid.setAttribute('aria-hidden', 'true');
    }
  };
  const nextTrial = (kind) => {
    clearTimer();
    clearGrid();
    activeTrial = kind;
    currentLetters = randomArray();
    rowCue = Math.floor(Math.random() * 3);
    trialLabel.textContent = kind === 'whole' ? 'WHOLE REPORT · FRESH ARRAY' : 'PARTIAL REPORT · FRESH ARRAY';
    arrayPrompt.textContent = kind === 'whole' ? 'Remember as many letters as you can.' : 'Remember the grid; a row will be cued just after it disappears.';
    createGrid();
    show(arrayStage);
    if (mode === 'text') {
      arrayHelp.textContent = 'Read the letters at your own pace. The text version is intentionally not timed.';
      dismissButton.hidden = false;
      grid.focus();
    } else {
      arrayHelp.textContent = 'Look at the grid. It disappears quickly.';
      dismissButton.hidden = true;
      arrayPrompt.focus();
      gridWrap.classList.add('is-visible');
      timerId = window.setTimeout(displayEnded, FLASH_MS);
    }
  };
  function displayEnded() {
    timerId = 0;
    gridWrap.classList.remove('is-visible');
    grid.setAttribute('aria-hidden', 'true');
    grid.replaceChildren();
    dismissButton.hidden = true;
    show(answerStage);
    answerInput.value = '';
    cue.hidden = activeTrial !== 'partial';
    if (activeTrial === 'partial') {
      cue.textContent = `ROW ${rowCue + 1}`;
      answerLabel.textContent = `Letters from row ${rowCue + 1}`;
      answerHeading.textContent = `Which letters were in row ${rowCue + 1}?`;
      answerInstructions.textContent = mode === 'text'
        ? 'For this unscored text walkthrough, enter any letters you recall to continue. Your entry is not scored or saved.'
        : 'Type any letters you recall from the cued row. Spaces between letters are fine; order does not matter for this approximate score.';
      answerLabelFor.textContent = `Letters recalled from row ${rowCue + 1}`;
      submitLabel.innerHTML = mode === 'text' ? 'Continue to reflection <span aria-hidden="true">→</span>' : 'Score this row <span aria-hidden="true">→</span>';
    } else {
      answerLabel.textContent = 'Letters recalled';
      answerHeading.textContent = 'Which letters do you remember?';
      answerInstructions.textContent = mode === 'text'
        ? 'For this unscored text walkthrough, enter any letters you recall to continue. Your entry is not scored or saved.'
        : 'Type any letters you recall from the grid. Spaces between letters are fine; order does not matter for this approximate score.';
      answerLabelFor.textContent = 'Letters recalled';
      submitLabel.innerHTML = mode === 'text' ? 'Continue to row cue <span aria-hidden="true">→</span>' : 'Score this report <span aria-hidden="true">→</span>';
    }
    answerInput.focus();
  }
  const scoreMatches = (expected, entered) => {
    const available = new Map();
    expected.forEach((letter) => available.set(letter, (available.get(letter) || 0) + 1));
    let matched = 0;
    for (const letter of entered.toUpperCase().replace(/[^A-Z]/g, '')) {
      const count = available.get(letter) || 0;
      if (count > 0) {
        matched += 1;
        available.set(letter, count - 1);
      }
    }
    return matched;
  };
  const finish = () => {
    clearTimer();
    clearGrid();
    show(resultStage);
    const resultCopy = resultStage.querySelectorAll('.sp-copy');
    const resultTitle = resultStage.querySelector('#sp-result-title');
    if (mode === 'text') {
      resultStage.querySelector('.sp-kicker').textContent = 'NON-SCORED TEXT ALTERNATIVE';
      resultTitle.textContent = 'A text grid, then a cued row';
      resultCopy[0].textContent = 'You saw two fresh arrays as readable text and chose when to continue. The first task asked about the whole grid; the second used a row cue after the grid disappeared.';
      resultCopy[1].textContent = 'No answers, accuracy scores, or reaction times were recorded. Because viewing time was user-controlled, this learning mode is not comparable to the scored brief-flash task.';
      resultStage.querySelector('.sp-caveat').textContent = 'This text walkthrough explains the partial-report idea. It is not a validated test or a measure of memory ability.';
      scoresOutput.replaceChildren();
    } else {
      resultStage.querySelector('.sp-kicker').textContent = 'YOUR TWO REPORTS';
      resultTitle.textContent = 'A whole grid versus a cued row';
      resultCopy[0].textContent = 'In Sperling’s classic partial-report approach, people often recalled more from the briefly available display when asked for just one row immediately afterward than they could report from the entire array. This is consistent with a short-lived, relatively information-rich visual trace—often called iconic memory.';
      resultCopy[1].textContent = 'Your two arrays were different and your sample is just one pair, so the scores are not a controlled comparison or a measure of memory ability. Browser timing, display conditions, reading strategy and chance all matter. With the text alternative, the display was user-controlled rather than flashed.';
      resultStage.querySelector('.sp-caveat').textContent = 'This is an educational approximation, not a validated test. The historical task and its procedures are more controlled than this small browser activity.';
    }
    const whole = document.createElement('div');
    whole.className = 'sp-score-card';
    const wholeStrong = document.createElement('strong');
    wholeStrong.textContent = `${wholeScore} / 12`;
    const wholeText = document.createElement('span');
    wholeText.textContent = 'letters recalled from the whole array';
    whole.append(wholeStrong, wholeText);
    const partial = document.createElement('div');
    partial.className = 'sp-score-card';
    const partialStrong = document.createElement('strong');
    partialStrong.textContent = `${partialScore} / 4`;
    const partialText = document.createElement('span');
    partialText.textContent = 'letters recalled from the cued row';
    partial.append(partialStrong, partialText);
    if (mode === 'flash') scoresOutput.replaceChildren(whole, partial);
    if (started && !completed) {
      if (mode === 'flash') cog('complete');
      completed = true;
    }
    resultTitle.focus();
  };

  ready.querySelector('[data-action="start"]').addEventListener('click', () => {
    const selected = root.querySelector('input[name="sp-mode"]:checked');
    mode = selected ? selected.value : 'flash';
    if (mode === 'flash') cog('start');
    started = true;
    completed = false;
    wholeScore = null;
    partialScore = null;
    nextTrial('whole');
  });
  root.querySelectorAll('input[name="sp-mode"]').forEach((input) => input.addEventListener('change', () => {
    mode = input.value;
    startButton.innerHTML = mode === 'text'
      ? 'Start the non-scored text alternative <span aria-hidden="true">→</span>'
      : 'Start the scored visual task <span aria-hidden="true">→</span>';
  }));
  dismissButton.addEventListener('click', displayEnded);
  answerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const entered = answerInput.value;
    answerInput.value = '';
    if (activeTrial === 'whole') {
      if (mode === 'flash') wholeScore = scoreMatches(currentLetters, entered);
      nextTrial('partial');
    } else if (activeTrial === 'partial') {
      if (mode === 'flash') {
        const expectedRow = currentLetters.slice(rowCue * 4, rowCue * 4 + 4);
        partialScore = scoreMatches(expectedRow, entered);
      }
      finish();
    }
  });
  resultStage.querySelector('[data-action="again"]').addEventListener('click', () => {
    clearTimer();
    clearGrid();
    answerForm.reset();
    scoresOutput.replaceChildren();
    wholeScore = null;
    partialScore = null;
    activeTrial = '';
    started = false;
    completed = false;
    show(ready);
    ready.querySelector('[data-action="start"]').focus();
  });

  const resetWhenHidden = () => {
    clearTimer();
    clearGrid();
    answerInput.value = '';
    if (started && !completed) {
      if (mode === 'flash') cog('exit');
      started = false;
      wholeScore = null;
      partialScore = null;
      activeTrial = '';
      answerForm.reset();
      show(ready);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') resetWhenHidden();
  });
  window.addEventListener('pagehide', resetWhenHidden);
})();

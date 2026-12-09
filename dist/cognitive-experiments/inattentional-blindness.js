(() => {
  'use strict';

  const root = document.getElementById('experiment');
  if (!root) return;

  const TOTAL_PASSES = 8;
  const PASS_INTERVAL = 690;
  const PLAY_DURATION = TOTAL_PASSES * PASS_INTERVAL;
  const INTRO = `
    <div class="ib-app" aria-labelledby="ib-title">
      <header class="ib-heading">
        <p class="ib-kicker">ATTENTION · A SHORT DEMONSTRATION</p>
        <h1 id="ib-title">Count the passes.</h1>
        <p class="ib-lede">Keep track of the ball’s passes. When the brief scene ends, estimate how many you counted.</p>
      </header>
      <div class="ib-card">
        <section class="ib-stage" data-stage="ready" aria-labelledby="ib-ready-title">
          <h2 id="ib-ready-title">Before you begin</h2>
          <p class="ib-copy">A few figures will exchange a ball on a simple court. Count each completed pass. You can skip the moving scene and still continue.</p>
          <p class="ib-motion-note"><strong>Motion advisory:</strong> Continuous movement is essential to this brief task. There is no flashing. You can skip the visual scene now or skip it while it plays.</p>
          <div class="ib-actions">
            <button class="ib-button ib-primary" type="button" data-action="start">Start the scene <span aria-hidden="true">→</span></button>
            <button class="ib-button ib-secondary" type="button" data-action="skip-scene">Skip the visual scene</button>
            <button class="ib-button ib-secondary" type="button" data-action="learning">Read non-scored text alternative</button>
          </div>
        </section>

        <section class="ib-stage" data-stage="learning" aria-labelledby="ib-learning-title" hidden>
          <p class="ib-kicker">LEARNING ALTERNATIVE · NOT SCORED</p>
          <h2 id="ib-learning-title" tabindex="-1">Selective attention in words</h2>
          <p class="ib-copy">A visual version asks you to count ball passes while an unexpected kite crosses the court. Focusing on the pass-counting task can make the extra event easier to miss. This text explanation does not show a scene, collect an answer, or measure response time.</p>
          <button class="ib-button ib-primary" type="button" data-action="learning-return">Back to task choices</button>
        </section>

        <section class="ib-stage" data-stage="play" aria-labelledby="ib-play-title" hidden>
          <h2 id="ib-play-title" class="ib-visually-hidden" tabindex="-1">Count the completed ball passes</h2>
          <p class="ib-taskline">Count each completed pass between players.</p>
          <div class="ib-court" data-court role="img" aria-label="Three figures on a court exchange one ball. Follow the ball and count each completed pass.">
            <span class="ib-court-line" aria-hidden="true"></span>
            <span class="ib-player ib-player-one" aria-hidden="true"><i></i></span>
            <span class="ib-player ib-player-two" aria-hidden="true"><i></i></span>
            <span class="ib-player ib-player-three" aria-hidden="true"><i></i></span>
            <span class="ib-ball" data-ball aria-hidden="true"></span>
            <span class="ib-visitor" data-visitor aria-hidden="true"><i></i></span>
          </div>
          <div class="ib-actions ib-play-actions">
            <button class="ib-button ib-secondary" type="button" data-action="skip-play">Skip to the count question</button>
          </div>
          <p class="ib-small-note">The scene runs once. There are no flashing frames.</p>
        </section>

        <section class="ib-stage" data-stage="count" aria-labelledby="ib-count-title" hidden>
          <p class="ib-kicker">FIRST QUESTION</p>
          <h2 id="ib-count-title">How many passes did you count?</h2>
          <p class="ib-copy">Enter your best estimate. It’s fine to say you’re not sure, especially if you skipped the scene.</p>
          <form data-form="count" class="ib-form">
            <label class="ib-label" for="ib-count-input">Number of completed passes</label>
            <input class="ib-input ib-count-input" id="ib-count-input" name="count" type="number" inputmode="numeric" min="0" max="20" step="1" required aria-describedby="ib-count-help">
            <p class="ib-field-help" id="ib-count-help">A whole number is enough.</p>
            <label class="ib-check"><input type="checkbox" data-unsure> <span>I’m not sure / skip this answer</span></label>
            <button class="ib-button ib-primary" type="submit">Continue <span aria-hidden="true">→</span></button>
          </form>
        </section>

        <section class="ib-stage" data-stage="notice" aria-labelledby="ib-notice-title" hidden>
          <p class="ib-kicker">SECOND QUESTION</p>
          <h2 id="ib-notice-title">What, if anything, caught your attention?</h2>
          <p class="ib-copy">Describe what you remember in a few words. You can write “nothing” or “not sure.” There’s no right answer to this reflection.</p>
          <form data-form="notice" class="ib-form">
            <label class="ib-label" for="ib-notice-input">Your reflection</label>
            <textarea class="ib-input ib-textarea" id="ib-notice-input" name="reflection" rows="3" maxlength="500" required placeholder="Write a few words, “nothing,” or “not sure.”"></textarea>
            <button class="ib-button ib-primary" type="submit">See what was in the scene <span aria-hidden="true">→</span></button>
          </form>
        </section>

        <section class="ib-stage ib-result" data-stage="result" aria-labelledby="ib-result-title" aria-live="polite" hidden>
          <p class="ib-kicker">THE REVEAL</p>
          <h2 id="ib-result-title">A little more was happening.</h2>
          <div class="ib-result-count" data-result-count></div>
          <p class="ib-event"><strong>The unexpected event:</strong> A dark-gray, diamond-shaped kite crossed the court from left to right, behind the players.</p>
          <p class="ib-copy">When attention is focused on a task, a visible event can go unnoticed. That’s one example of inattentional blindness—not proof that anyone has poor attention. The pass count in this small demo was <strong>8</strong>.</p>
          <p class="ib-curiosity">Curiosity prompt: what else might you notice if you watched the scene with a different goal?</p>
          <p class="ib-caveat">This is an original, simplified learning activity—not a literal reproduction of the famous gorilla study and not a diagnostic test. It has a small, fixed scene; display size, viewing conditions and individual experience vary. Repeating it changes the experience because you now know an unexpected event may occur.</p>
          <button class="ib-button ib-primary" type="button" data-action="again">Try again <span aria-hidden="true">↻</span></button>
        </section>
      </div>
      <p class="ib-privacy">Your answers are used only to show this on-screen reflection. They are not sent or saved.</p>
    </div>`;

  root.innerHTML = INTRO;

  const stage = (name) => root.querySelector(`[data-stage="${name}"]`);
  const ready = stage('ready');
  const play = stage('play');
  const countStage = stage('count');
  const noticeStage = stage('notice');
  const resultStage = stage('result');
  const learningStage = stage('learning');
  const court = root.querySelector('[data-court]');
  const ball = root.querySelector('[data-ball]');
  const visitor = root.querySelector('[data-visitor]');
  const countForm = root.querySelector('[data-form="count"]');
  const countInput = root.querySelector('#ib-count-input');
  const unsureInput = root.querySelector('[data-unsure]');
  const noticeForm = root.querySelector('[data-form="notice"]');
  const noticeInput = root.querySelector('#ib-notice-input');
  const resultCount = root.querySelector('[data-result-count]');
  const stages = [ready, learningStage, play, countStage, noticeStage, resultStage];

  let rafId = 0;
  let playStart = 0;
  let runStarted = false;
  let completed = false;
  let wasSkipped = false;
  let reportedCount = null;

  const cog = (method) => {
    if (window.CogLab && typeof window.CogLab[method] === 'function') window.CogLab[method]();
  };
  const show = (target) => {
    stages.forEach((item) => { item.hidden = item !== target; });
  };
  const resetScene = () => {
    cancelAnimationFrame(rafId);
    rafId = 0;
    playStart = 0;
    court.classList.remove('is-running', 'is-visitor-visible');
    ball.style.left = `${18 - (ball.offsetWidth / Math.max(1, court.clientWidth)) * 50}%`;
    ball.style.transform = 'translate(0, -50%)';
    visitor.style.left = '-8%';
    visitor.style.transform = 'translate(-50%, -50%)';
    visitor.style.opacity = '0';
  };
  const enterCount = () => {
    resetScene();
    show(countStage);
    countInput.value = '';
    unsureInput.checked = false;
    countInput.disabled = false;
    countInput.required = true;
    countInput.focus();
  };
  const beginRun = () => {
    if (!runStarted || completed) {
      cog('start');
      runStarted = true;
      completed = false;
    }
    reportedCount = null;
  };

  const playerX = [0, 1, 2, 1, 0, 1, 2, 1, 0];
  const animate = (now) => {
    if (!playStart) playStart = now;
    const elapsed = now - playStart;
    const passIndex = Math.min(TOTAL_PASSES, Math.floor(elapsed / PASS_INTERVAL));
    const withinPass = (elapsed % PASS_INTERVAL) / PASS_INTERVAL;
    const from = playerX[passIndex];
    const to = playerX[Math.min(passIndex + 1, TOTAL_PASSES)];
    const eased = withinPass * withinPass * (3 - 2 * withinPass);
    const x = from + (to - from) * eased;
    const center = 18 + x * 32;
    ball.style.left = `${center - (ball.offsetWidth / Math.max(1, court.clientWidth)) * 50}%`;

    const visitorStart = 1850;
    const visitorDuration = 2200;
    if (elapsed >= visitorStart && elapsed <= visitorStart + visitorDuration) {
      const progress = (elapsed - visitorStart) / visitorDuration;
      court.classList.add('is-visitor-visible');
      visitor.style.opacity = '1';
      visitor.style.left = `${-8 + progress * 116}%`;
    } else if (elapsed > visitorStart + visitorDuration) {
      visitor.style.opacity = '0';
      court.classList.remove('is-visitor-visible');
    }
    if (elapsed >= PLAY_DURATION) {
      resetScene();
      enterCount();
      return;
    }
    rafId = requestAnimationFrame(animate);
  };

  root.querySelector('[data-action="start"]').addEventListener('click', () => {
    beginRun();
    wasSkipped = false;
    show(play);
    resetScene();
    playStart = 0;
    court.classList.add('is-running');
    root.querySelector('#ib-play-title').focus();
    rafId = requestAnimationFrame(animate);
  });
  root.querySelector('[data-action="learning"]').addEventListener('click', () => {
    show(learningStage);
    root.querySelector('#ib-learning-title').focus();
  });
  root.querySelector('[data-action="learning-return"]').addEventListener('click', () => {
    show(ready);
    ready.querySelector('[data-action="start"]').focus();
  });
  root.querySelector('[data-action="skip-scene"]').addEventListener('click', () => {
    beginRun();
    wasSkipped = true;
    enterCount();
  });
  root.querySelector('[data-action="skip-play"]').addEventListener('click', () => {
    wasSkipped = true;
    enterCount();
  });
  unsureInput.addEventListener('change', () => {
    countInput.disabled = unsureInput.checked;
    countInput.required = !unsureInput.checked;
    if (unsureInput.checked) countInput.value = '';
    else countInput.focus();
  });
  countForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!unsureInput.checked) {
      const value = Number(countInput.value);
      if (!Number.isInteger(value) || value < 0 || value > 20) {
        countInput.setCustomValidity('Enter a whole number from 0 to 20, or choose “I’m not sure.”');
        countInput.reportValidity();
        return;
      }
      countInput.setCustomValidity('');
      reportedCount = value;
    } else {
      reportedCount = null;
    }
    show(noticeStage);
    noticeInput.value = '';
    noticeInput.focus();
  });
  noticeInput.addEventListener('input', () => noticeInput.setCustomValidity(''));
  noticeForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const reflection = noticeInput.value.trim();
    if (!reflection) {
      noticeInput.setCustomValidity('Write a few words, “nothing,” or “not sure” before continuing.');
      noticeInput.reportValidity();
      return;
    }
    noticeInput.setCustomValidity('');
    resultCount.textContent = reportedCount === null
      ? (wasSkipped ? 'You skipped the scene or count; the scene contained 8 completed passes.' : 'You chose not to estimate the count; the scene contained 8 completed passes.')
      : `Your estimate: ${reportedCount}. The scene contained 8 completed passes.`;
    // Do not interpolate user text into markup, echo it, or store it after the response.
    noticeInput.value = '';
    show(resultStage);
    if (runStarted && !completed) {
      cog('complete');
      completed = true;
    }
    resultStage.querySelector('[data-action="again"]').focus();
  });
  resultStage.querySelector('[data-action="again"]').addEventListener('click', () => {
    resetScene();
    countForm.reset();
    noticeForm.reset();
    wasSkipped = false;
    reportedCount = null;
    runStarted = false;
    completed = false;
    show(ready);
    ready.querySelector('[data-action="start"]').focus();
  });

  const resetOnHide = () => {
    resetScene();
    if (runStarted && !completed) cog('exit');
    if (runStarted && !completed) {
      runStarted = false;
      wasSkipped = false;
      reportedCount = null;
      countForm.reset();
      noticeForm.reset();
      show(ready);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') resetOnHide();
  });
  window.addEventListener('pagehide', resetOnHide);
})();

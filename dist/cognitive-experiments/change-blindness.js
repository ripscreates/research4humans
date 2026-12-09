(() => {
  'use strict';
  // Change blindness: a storefront alternates across a brief blank interruption.
  const changeReady = document.getElementById('change-ready');
  const changePlay = document.getElementById('change-play');
  const changeResults = document.getElementById('change-results');
  const changeLearning = document.getElementById('change-learning');
  const changeStart = document.getElementById('change-start');
  const changeStartAnyway = document.getElementById('change-start-anyway');
  const changeLearningOpen = document.getElementById('change-learning-open');
  const changeLearningReturn = document.getElementById('change-learning-return');
  const changeMotionWarning = document.getElementById('change-motion-warning');
  const changeExit = document.getElementById('change-exit');
  const scene = document.getElementById('street-scene');
  const sceneFrame = document.getElementById('scene-frame');
  const choices = [...document.querySelectorAll('#change-choices button')];
  const feedback = document.getElementById('change-feedback');
  const nextScene = document.getElementById('change-next');
  const roundLabel = document.getElementById('change-round-label');
  const changeScore = document.getElementById('change-score-label');
  const changeProgress = document.getElementById('change-progress-bar');
  const slowToggle = document.getElementById('slow-flicker');
  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let prefersReducedMotion = Boolean(motionQuery && motionQuery.matches);
  const changeRounds = [
    { target: 'planter', answer: 'Planter', note: 'The little flower planter disappears. A detail at the edge of the scene can be easy to overlook when attention is elsewhere.' },
    { target: 'awning', answer: 'Awning', note: 'The awning changes color. The whole scene feels stable, even when a noticeable feature changes.' },
    { target: 'door', answer: 'Door sign', note: 'The door sign changes. We tend to retain the scene’s meaning, not every pixel or object detail.' }
  ];
  let changeIndex = 0;
  let changeHits = 0;
  let changeActive = false;
  let changeRunStarted = 0;
  let roundStarted = 0;
  let flickerTimer = null;
  let flickerTimeout = null;
  let changeRecords = [];
  let usedSlowRhythm = false;
  const updateMotionPreference = () => {
    prefersReducedMotion = Boolean(motionQuery && motionQuery.matches);
    changeMotionWarning.hidden = !prefersReducedMotion;
    changeStart.hidden = prefersReducedMotion;
    changeStartAnyway.hidden = !prefersReducedMotion;
    if (prefersReducedMotion) slowToggle.checked = true;
    if (prefersReducedMotion && changeActive) exitChange();
  };

  const stopFlicker = () => {
    if (flickerTimer) window.clearInterval(flickerTimer);
    if (flickerTimeout) window.clearTimeout(flickerTimeout);
    flickerTimer = null;
    flickerTimeout = null;
    sceneFrame.classList.remove('is-blank');
  };
  const runFlicker = () => {
    stopFlicker();
    scene.dataset.phase = 'a';
    const interval = slowToggle.checked ? 1450 : 850;
    if (slowToggle.checked) usedSlowRhythm = true;
    flickerTimer = window.setInterval(() => {
      sceneFrame.classList.add('is-blank');
      flickerTimeout = window.setTimeout(() => {
        scene.dataset.phase = scene.dataset.phase === 'a' ? 'b' : 'a';
        sceneFrame.classList.remove('is-blank');
      }, 160);
    }, interval);
  };
  const setRound = () => {
    const round = changeRounds[changeIndex];
    scene.dataset.change = round.target;
    scene.dataset.phase = 'a';
    roundLabel.textContent = `SCENE ${changeIndex + 1} OF ${changeRounds.length}`;
    sceneFrame.setAttribute('aria-label', `Scene ${changeIndex + 1} of ${changeRounds.length}. A storefront alternates with brief blank interruptions. Watch for one changing detail.`);
    changeScore.textContent = `${changeHits} found`;
    changeProgress.style.width = `${(changeIndex / changeRounds.length) * 100}%`;
    feedback.hidden = true;
    nextScene.hidden = true;
    nextScene.textContent = changeIndex === changeRounds.length - 1 ? 'See my result →' : 'Next scene →';
    choices.forEach((button) => {
      button.disabled = false;
      button.classList.remove('selected-choice');
      button.setAttribute('aria-pressed', 'false');
    });
    changeActive = true;
    roundStarted = performance.now();
    runFlicker();
    sceneFrame.focus();
  };
  const startChange = (motionOverride = false) => {
    if (prefersReducedMotion && !motionOverride) return;
    changeIndex = 0;
    changeHits = 0;
    changeRecords = [];
    usedSlowRhythm = false;
    changeRunStarted = performance.now();
    changeReady.hidden = true;
    changeLearning.hidden = true;
    changeResults.hidden = true;
    changePlay.hidden = false;
    setRound();
    window.CogLab.start();
  };
  const exitChange = () => {
    stopFlicker();
    changeActive = false;
    changePlay.hidden = true;
    changeResults.hidden = true;
    changeReady.hidden = false;
    changeLearning.hidden = true;
    if (changeRunStarted) window.CogLab.exit();
    changeRunStarted = 0;
    (prefersReducedMotion ? changeLearningOpen : changeStart).focus();
  };
  const chooseChange = (button) => {
    if (!changeActive) return;
    changeActive = false;
    stopFlicker();
    const round = changeRounds[changeIndex];
    const chosen = button.dataset.choice;
    const correct = chosen === round.target;
    const rt = Math.round(performance.now() - roundStarted);
    if (correct) changeHits += 1;
    changeRecords.push({ correct, rt });
    choices.forEach((item) => {
      item.disabled = true;
      if (item === button) item.classList.add('selected-choice');
      item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
    });
    feedback.hidden = false;
    feedback.classList.toggle('is-wrong', !correct);
    feedback.innerHTML = `<strong>${correct ? 'You found it.' : `It was the ${round.answer.toLowerCase()}.`}</strong> ${round.note}`;
    changeScore.textContent = `${changeHits} found`;
    nextScene.hidden = false;
    feedback.focus();
  };
  const finishChange = () => {
    stopFlicker();
    changeActive = false;
    changePlay.hidden = true;
    changeResults.hidden = false;
    changeProgress.style.width = '100%';
    const avg = changeRecords.length ? Math.round(changeRecords.reduce((sum, row) => sum + row.rt, 0) / changeRecords.length) : 0;
    const message = changeHits === changeRounds.length ? 'You caught every change. Try noticing how the flicker interrupts the scene.' : changeHits === 0 ? 'That was a tricky set. Most of us miss details when the interruption masks the change.' : 'Some changes stood out; others blended into the scene. That gap is the interesting part.';
    const rhythmNote = usedSlowRhythm ? ' The slower flicker setting was used in this run, changing task timing; interpret this modified run separately from the standard rhythm.' : '';
    changeResults.innerHTML = `<span class="result-kicker">A SCENE ISN’T A SCREENSHOT</span><h4 tabindex="-1">${changeHits} of ${changeRounds.length} changes found.</h4><p class="result-copy">${message} Your average answer time was ${avg} ms in this run. This is a brief demonstration, not a test of visual ability.${rhythmNote}</p><button type="button" class="button button-purple" id="change-again">Try the scenes again <span aria-hidden="true">↻</span></button>`;
    document.getElementById('change-again').addEventListener('click', () => {
      changeReady.hidden = false;
      changeResults.hidden = true;
      changeLearning.hidden = true;
      changeRunStarted = 0;
      (prefersReducedMotion ? changeLearningOpen : changeStart).focus();
    });
    window.CogLab.complete();
    changeRunStarted = 0;
    changeResults.querySelector('h4').focus();
  };
  changeStart.addEventListener('click', () => startChange(false));
  changeStartAnyway.addEventListener('click', () => startChange(true));
  changeLearningOpen.addEventListener('click', () => {
    stopFlicker();
    changeReady.hidden = true;
    changePlay.hidden = true;
    changeResults.hidden = true;
    changeLearning.hidden = false;
    changeLearning.querySelector('h3').focus();
  });
  changeLearningReturn.addEventListener('click', () => {
    changeLearning.hidden = true;
    changeReady.hidden = false;
    (prefersReducedMotion ? changeStartAnyway : changeStart).focus();
  });
  changeExit.addEventListener('click', exitChange);
  choices.forEach((button) => button.addEventListener('click', () => chooseChange(button)));
  slowToggle.addEventListener('change', () => {
    if (changeActive) runFlicker();
  });
  nextScene.addEventListener('click', () => {
    if (changeIndex + 1 >= changeRounds.length) finishChange();
    else {
      changeIndex += 1;
      setRound();
    }
  });

  updateMotionPreference();
  if (motionQuery && typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', updateMotionPreference);
  else if (motionQuery && typeof motionQuery.addListener === 'function') motionQuery.addListener(updateMotionPreference);

})();

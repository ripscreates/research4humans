(() => {
  'use strict';
  // Stroop: equal numbers of congruent and incongruent trials, shuffled for each run.
  const colorData = {
    red: { word: 'RED', ink: '#b4203d', key: 'r' },
    blue: { word: 'BLUE', ink: '#2e559a', key: 'b' },
    green: { word: 'GREEN', ink: '#286b4f', key: 'g' },
    yellow: { word: 'YELLOW', ink: '#856000', key: 'y' }
  };
  const colorNames = Object.keys(colorData);
  const shuffle = (items) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const stroopReady = document.getElementById('stroop-ready');
  const stroopPlay = document.getElementById('stroop-play');
  const stroopResults = document.getElementById('stroop-results');
  const stroopLearning = document.getElementById('stroop-learning');
  const stroopWord = document.getElementById('stroop-word');
  const stroopStart = document.getElementById('stroop-start');
  const stroopLearningOpen = document.getElementById('stroop-learning-open');
  const stroopLearningTitle = document.getElementById('stroop-learning-title');
  const stroopLearningExample = document.getElementById('stroop-learning-example');
  const stroopLearningNext = document.getElementById('stroop-learning-next');
  const stroopLearningReturn = document.getElementById('stroop-learning-return');
  const stroopProgress = document.getElementById('stroop-progress-label');
  const stroopScore = document.getElementById('stroop-score-label');
  const stroopProgressBar = document.getElementById('stroop-progress-bar');
  const colorButtons = [...document.querySelectorAll('.color-choice')];
  let stroopTrials = [];
  let stroopIndex = 0;
  let stroopHits = 0;
  let stroopTrialStarted = 0;
  let stroopRecords = [];
  let stroopActive = false;
  let learningIndex = 0;
  const learningExamples = [
    'Example 1 of 4: The word BLUE is printed in red ink. The ink color is red; no response is collected.',
    'Example 2 of 4: The word RED is printed in blue ink. The ink color is blue; no response is collected.',
    'Example 3 of 4: The word GREEN is printed in green ink. The word and ink agree.',
    'Example 4 of 4: The word YELLOW is printed in yellow ink. The word and ink agree.'
  ];

  const buildStroopTrials = () => {
    const trials = [];
    for (let i = 0; i < 6; i += 1) {
      const match = colorNames[Math.floor(Math.random() * colorNames.length)];
      trials.push({ word: match, ink: match, congruent: true });
      const word = colorNames[Math.floor(Math.random() * colorNames.length)];
      let ink = colorNames[Math.floor(Math.random() * colorNames.length)];
      while (ink === word) ink = colorNames[Math.floor(Math.random() * colorNames.length)];
      trials.push({ word, ink, congruent: false });
    }
    return shuffle(trials);
  };
  const showStroopTrial = () => {
    const trial = stroopTrials[stroopIndex];
    stroopWord.textContent = colorData[trial.word].word;
    stroopWord.style.color = colorData[trial.ink].ink;
    stroopProgress.textContent = `TRIAL ${stroopIndex + 1} OF ${stroopTrials.length}`;
    stroopScore.textContent = `${stroopHits} correct`;
    stroopProgressBar.style.width = `${(stroopIndex / stroopTrials.length) * 100}%`;
    stroopTrialStarted = performance.now();
  };
  const resetStroop = () => {
    stroopActive = false;
    stroopReady.hidden = true;
    stroopPlay.hidden = true;
    stroopResults.hidden = true;
    stroopLearning.hidden = true;
    stroopReady.hidden = false;
    stroopStart.textContent = 'Start again →';
    stroopStart.focus();
  };
  const showLearningExample = () => {
    stroopLearningExample.textContent = learningExamples[learningIndex];
    stroopLearningNext.textContent = learningIndex === learningExamples.length - 1 ? 'Back to task choices' : 'Next example';
  };
  const finishStroop = () => {
    stroopActive = false;
    stroopPlay.hidden = true;
    stroopResults.hidden = false;
    stroopProgressBar.style.width = '100%';
    const rows = (kind) => stroopRecords.filter((row) => row.congruent === kind && row.correct);
    const average = (items) => items.length ? Math.round(items.reduce((sum, row) => sum + row.rt, 0) / items.length) : null;
    const matchAvg = average(rows(true));
    const conflictAvg = average(rows(false));
    const difference = matchAvg !== null && conflictAvg !== null ? conflictAvg - matchAvg : null;
    const stats = [
      `<span class="stat-chip"><strong>${stroopHits} / ${stroopTrials.length}</strong>correct responses</span>`,
      `<span class="stat-chip"><strong>${matchAvg === null ? '—' : `${matchAvg} ms`}</strong>congruent average</span>`,
      `<span class="stat-chip"><strong>${conflictAvg === null ? '—' : `${conflictAvg} ms`}</strong>incongruent average</span>`
    ].join('');
    const resultLine = difference === null ? 'Try another round to compare the two kinds of trials.' : difference > 0 ? `Your correct incongruent answers averaged ${difference} ms slower in this short run.` : difference < 0 ? `In this short run, your correct incongruent answers were ${Math.abs(difference)} ms faster on average.` : 'Your two averages were the same in this short run.';
    stroopResults.innerHTML = `<span class="result-kicker">THAT’S THE STROOP EFFECT</span><h4>Words have a head start.</h4><p class="result-copy">${resultLine} A dozen trials is just a playful demonstration—not a stable measure of you.</p><div class="result-stats">${stats}</div><button type="button" class="button button-purple" id="stroop-again">Try again <span aria-hidden="true">↻</span></button>`;
    document.getElementById('stroop-again').addEventListener('click', resetStroop);
    window.CogLab.complete();
    document.getElementById('stroop-again').focus();
  };
  const answerStroop = (chosen) => {
    if (!stroopActive) return;
    const trial = stroopTrials[stroopIndex];
    const rt = Math.round(performance.now() - stroopTrialStarted);
    const correct = chosen === trial.ink;
    if (correct) stroopHits += 1;
    stroopRecords.push({ congruent: trial.congruent, correct, rt });
    stroopIndex += 1;
    if (stroopIndex >= stroopTrials.length) finishStroop();
    else showStroopTrial();
  };
  const startStroop = () => {
    stroopTrials = buildStroopTrials();
    stroopIndex = 0;
    stroopHits = 0;
    stroopRecords = [];
    stroopActive = true;
    stroopReady.hidden = true;
    stroopResults.hidden = true;
    stroopLearning.hidden = true;
    stroopPlay.hidden = false;
    showStroopTrial();
    colorButtons[0].focus();
    window.CogLab.start();
  };
  stroopStart.addEventListener('click', startStroop);
  stroopLearningOpen.addEventListener('click', () => {
    learningIndex = 0;
    stroopReady.hidden = true;
    stroopPlay.hidden = true;
    stroopResults.hidden = true;
    stroopLearning.hidden = false;
    showLearningExample();
    stroopLearningTitle.focus();
  });
  stroopLearningNext.addEventListener('click', () => {
    if (learningIndex >= learningExamples.length - 1) {
      stroopLearning.hidden = true;
      stroopReady.hidden = false;
      stroopStart.focus();
      return;
    }
    learningIndex += 1;
    showLearningExample();
  });
  stroopLearningReturn.addEventListener('click', () => {
    stroopLearning.hidden = true;
    stroopReady.hidden = false;
    stroopStart.focus();
  });
  colorButtons.forEach((button) => button.addEventListener('click', () => answerStroop(button.dataset.color)));
  document.addEventListener('keydown', (event) => {
    if (!stroopActive || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const color = Object.keys(colorData).find((name) => colorData[name].key === event.key.toLowerCase());
    if (color) answerStroop(color);
  });

})();

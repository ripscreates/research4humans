(() => {
  'use strict';

  const root = document.getElementById('experiment');
  if (!root) return;
  document.body.dataset.experiment = 'kanizsa';

  let started = false;
  let completed = false;
  let visitedAligned = false;
  let visitedMisaligned = false;
  let currentView = 'aligned';

  const lifecycle = (name) => {
    if (window.CogLab && typeof window.CogLab[name] === 'function') window.CogLab[name]();
  };

  root.innerHTML = `
    <div class="kanizsa-shell" aria-labelledby="kanizsa-title">
      <header class="kanizsa-heading">
        <p class="kanizsa-kicker">A short perception experiment</p>
        <h1 id="kanizsa-title">Three simple shapes</h1>
        <p class="kanizsa-intro">Look at a small arrangement of simple forms, then compare two views. There is no right or wrong answer.</p>
      </header>
      <section class="kanizsa-card">
        <div class="kanizsa-ready" id="kanizsa-ready">
          <p class="kanizsa-ready-copy">Take a moment to look carefully at each view before moving on.</p>
          <button class="kanizsa-button kanizsa-button-primary" id="kanizsa-begin" type="button">Begin observation</button>
          <button class="kanizsa-button" id="kanizsa-learning-open" type="button">Read non-scored text alternative</button>
        </div>
        <section class="kanizsa-learning" id="kanizsa-learning" aria-labelledby="kanizsa-learning-title" hidden>
          <h2 id="kanizsa-learning-title" tabindex="-1">Non-scored text alternative</h2>
          <p>Three black circles have wedge-shaped openings. When the openings face toward the middle, many people perceive a bright triangle even though no triangle is drawn. Turning the openings outward weakens that grouping cue.</p>
          <p>This explanation is a learning alternative, not an observation trial. It collects no response, score, or reaction time.</p>
          <button class="kanizsa-button kanizsa-button-primary" id="kanizsa-learning-return" type="button">Back to task choices</button>
        </section>
        <div class="kanizsa-observation" id="kanizsa-observation" hidden>
          <p class="kanizsa-view-label" id="kanizsa-view-label" role="status" aria-live="polite" aria-atomic="true">Aligned view</p>
          <figure class="kanizsa-figure">
            <svg class="kanizsa-stimulus" viewBox="0 0 300 270" role="img" aria-labelledby="kanizsa-svg-title kanizsa-svg-desc" focusable="false">
              <title id="kanizsa-svg-title">Three black circles with wedge-shaped openings</title>
              <desc id="kanizsa-svg-desc">The openings point toward the central blank area.</desc>
              <circle cx="77" cy="76" r="38" fill="#171717" />
              <circle cx="223" cy="76" r="38" fill="#171717" />
              <circle cx="150" cy="202" r="38" fill="#171717" />
              <g id="kanizsa-wedges" fill="#fffdf8" aria-hidden="true">
                <path id="kanizsa-wedge-left" d="M77 76 L123 76 A46 46 0 0 1 100 115.84 Z" />
                <path id="kanizsa-wedge-right" d="M223 76 L200 115.84 A46 46 0 0 1 177 76 Z" />
                <path id="kanizsa-wedge-bottom" d="M150 202 L127 162.17 A46 46 0 0 1 173 162.17 Z" />
              </g>
            </svg>
            <figcaption class="kanizsa-caption" id="kanizsa-caption">Look at the spaces between the shapes.</figcaption>
          </figure>
          <div class="kanizsa-controls" role="group" aria-label="Choose an arrangement">
            <button class="kanizsa-button kanizsa-view-button" id="kanizsa-aligned" type="button" aria-pressed="true">Aligned</button>
            <button class="kanizsa-button kanizsa-view-button" id="kanizsa-misaligned" type="button" aria-pressed="false">Misaligned</button>
          </div>
          <p class="kanizsa-explanation" id="kanizsa-explanation" hidden><strong>What you may have seen:</strong> In the aligned view, many people perceive a bright triangle even though no triangle has been drawn. The inward-facing gaps encourage the visual system to group the separate circles and complete an illusory contour. In the misaligned view, that grouping cue is weaker. Perception varies from person to person.</p>
          <button class="kanizsa-button kanizsa-button-primary kanizsa-finish" id="kanizsa-finish" type="button" disabled>Finish observation</button>
        </div>
        <div class="kanizsa-finished" id="kanizsa-finished" hidden>
          <h2>Observation complete</h2>
          <p>This is a classic example of perceptual grouping called the Kanizsa triangle. It is an educational demonstration, not a diagnostic test.</p>
        </div>
      </section>
      <p class="kanizsa-footnote">A brief visual demonstration—not a test of ability or a diagnosis.</p>
    </div>`;

  const beginButton = root.querySelector('#kanizsa-begin');
  const ready = root.querySelector('#kanizsa-ready');
  const learning = root.querySelector('#kanizsa-learning');
  const learningOpen = root.querySelector('#kanizsa-learning-open');
  const learningReturn = root.querySelector('#kanizsa-learning-return');
  const observation = root.querySelector('#kanizsa-observation');
  const wedges = root.querySelector('#kanizsa-wedges');
  const viewLabel = root.querySelector('#kanizsa-view-label');
  const explanation = root.querySelector('#kanizsa-explanation');
  const finishButton = root.querySelector('#kanizsa-finish');

  function setView(view) {
    currentView = view;
    const aligned = view === 'aligned';
    root.querySelector('#kanizsa-aligned').setAttribute('aria-pressed', String(aligned));
    root.querySelector('#kanizsa-misaligned').setAttribute('aria-pressed', String(!aligned));
    viewLabel.textContent = aligned ? 'Aligned view' : 'Misaligned view';
    // Rotate each mouth outward in the control view; no triangle is drawn.
    root.querySelector('#kanizsa-wedge-left').setAttribute('transform', aligned ? '' : 'rotate(180 77 76)');
    root.querySelector('#kanizsa-wedge-right').setAttribute('transform', aligned ? '' : 'rotate(180 223 76)');
    root.querySelector('#kanizsa-wedge-bottom').setAttribute('transform', aligned ? '' : 'rotate(180 150 202)');
    root.querySelector('#kanizsa-svg-desc').textContent = aligned
      ? 'The three openings point toward the central blank area.'
      : 'The three openings point away from the central blank area.';
    root.querySelector('#kanizsa-caption').textContent = aligned
      ? 'Look at the spaces between the shapes.'
      : 'Compare how the changed openings affect the spaces between the shapes.';

    if (started) {
      if (aligned) visitedAligned = true;
      else visitedMisaligned = true;
      if (visitedAligned && visitedMisaligned) {
        explanation.hidden = false;
        finishButton.disabled = false;
      }
    }
  }

  beginButton.addEventListener('click', () => {
    if (started) return;
    started = true;
    lifecycle('start');
    ready.hidden = true;
    learning.hidden = true;
    observation.hidden = false;
    visitedAligned = currentView === 'aligned';
    root.querySelector('#kanizsa-aligned').focus();
  });
  learningOpen.addEventListener('click', () => {
    ready.hidden = true;
    learning.hidden = false;
    learning.querySelector('h2').focus();
  });
  learningReturn.addEventListener('click', () => {
    learning.hidden = true;
    ready.hidden = false;
    beginButton.focus();
  });
  root.querySelector('#kanizsa-aligned').addEventListener('click', () => setView('aligned'));
  root.querySelector('#kanizsa-misaligned').addEventListener('click', () => setView('misaligned'));
  finishButton.addEventListener('click', () => {
    if (!started || completed || !visitedAligned || !visitedMisaligned) return;
    completed = true;
    lifecycle('complete');
    observation.hidden = true;
    root.querySelector('#kanizsa-finished').hidden = false;
    root.querySelector('#kanizsa-finished h2').setAttribute('tabindex', '-1');
    root.querySelector('#kanizsa-finished h2').focus();
  });
})();

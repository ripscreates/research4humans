// Preserve bookmarks to the original single-page methods notes.
function openLegacyNote() {
  const entry = document.getElementById(location.hash.slice(1));
  if (entry?.matches('.entries a[id]')) location.replace(entry.href);
}
openLegacyNote();
window.addEventListener('hashchange', openLegacyNote);

document.querySelectorAll('[data-episode-player]').forEach((button) => {
  const player = document.getElementById(button.getAttribute('aria-controls'));
  if (!player) return;
  button.hidden = false;
  button.addEventListener('click', () => {
    if (player.firstChild) {
      player.replaceChildren();
      button.textContent = '▶ Load episode on this page';
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = button.dataset.title;
    frame.src = 'https://www.youtube-nocookie.com/embed/' + button.dataset.videoId;
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.append(frame);
    button.textContent = 'Close player';
    frame.focus();
  });
});

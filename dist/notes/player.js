// Preserve bookmarks to the original single-page methods notes.
function openLegacyNote() {
  const entry = document.getElementById(location.hash.slice(1));
  if (entry?.matches('.entries a[id]')) location.replace(entry.href);
}
openLegacyNote();
window.addEventListener('hashchange', openLegacyNote);

const button = document.getElementById('load-episode');
const player = document.getElementById('player');
button.hidden = false;
button.addEventListener('click', () => {
  if (player.firstChild) {
    player.replaceChildren();
    button.textContent = '▶ Load episode on this page';
    return;
  }
  const frame = document.createElement('iframe');
  frame.title = 'Field notes, episode 01. Can a voice change your mind?';
  frame.src = 'https://www.youtube-nocookie.com/embed/tRrOl_o9aj0';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  player.append(frame);
  button.textContent = 'Close player';
  frame.focus();
});

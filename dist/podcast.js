// Homepage podcast section: show the most recent field notes episode from
// /notes/feed.xml, with a shuffle to another available episode. The static
// HTML already shows the latest episode, so no-JS and fetch failures are fine.
// Future episodes reach the homepage by adding a Podcast item to feed.xml.
(function () {
  var label = document.getElementById("podcast-label");
  var title = document.getElementById("podcast-title");
  var desc = document.getElementById("podcast-desc");
  var play = document.getElementById("podcast-play");
  var spotify = document.getElementById("podcast-spotify");
  var youtube = document.getElementById("podcast-youtube");
  var shuffle = document.getElementById("podcast-shuffle");
  if (!label || !title || !desc || !play) return;

  var SPOTIFY_SHOW = "https://open.spotify.com/show/1a8Mhk8oZnlDzYkpqryNF0";
  var YOUTUBE_CHANNEL = "https://www.youtube.com/@research4humans";
  var episodes = [];
  var current = -1;

  function text(item, tag) {
    var el = item.getElementsByTagName(tag)[0];
    return el ? el.textContent.trim() : "";
  }

  function altLink(item, name) {
    var links = item.getElementsByTagNameNS("http://www.w3.org/2005/Atom", "link");
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute("title") === name) return links[i].getAttribute("href");
    }
    return "";
  }

  function render(index, isLatest) {
    var ep = episodes[index];
    if (!ep) return;
    current = index;
    label.textContent = "Podcast · Episode " + ep.number;
    var words = ep.title.split(" ");
    var last = words.pop();
    title.textContent = words.length ? words.join(" ") + " " : "";
    var em = document.createElement("em");
    em.textContent = last;
    title.appendChild(em);
    desc.textContent = "";
    desc.appendChild(document.createTextNode(
      (isLatest ? "Latest episode" : "From the archive, episode " + ep.number) +
      " of "));
    var show = document.createElement("em");
    show.textContent = "Field notes from Research4Humans";
    desc.appendChild(show);
    desc.appendChild(document.createTextNode(
      ". " + ep.description +
      " Wave and Echo, two AI voices directed by Ripley Jene Young, host the show."));
    play.href = ep.link;
    play.textContent = "Play episode " + ep.number;
    if (spotify) spotify.href = ep.spotify || SPOTIFY_SHOW;
    if (youtube) youtube.href = ep.youtube || YOUTUBE_CHANNEL;
  }

  fetch("/notes/feed.xml")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "text/xml");
      var items = doc.getElementsByTagName("item");
      for (var i = 0; i < items.length; i++) {
        var category = text(items[i], "category");
        if (category.indexOf("Podcast") !== 0) continue;
        var link = text(items[i], "link");
        try {
          var url = new URL(link);
          link = url.pathname + url.hash;
        } catch (e) { /* keep feed link as written */ }
        episodes.push({
          title: text(items[i], "title"),
          number: (category.split("·")[1] || "").trim(),
          link: link,
          description: text(items[i], "description"),
          spotify: altLink(items[i], "Spotify"),
          youtube: altLink(items[i], "YouTube"),
          date: Date.parse(text(items[i], "pubDate")) || 0
        });
      }
      episodes.sort(function (a, b) { return b.date - a.date; });
      if (!episodes.length) return;
      render(0, true);
      if (shuffle && episodes.length > 1) {
        shuffle.hidden = false;
        shuffle.addEventListener("click", function () {
          var next = current;
          while (next === current) {
            next = Math.floor(Math.random() * episodes.length);
          }
          render(next, next === 0);
        });
      }
    })
    .catch(function () { /* static latest episode stays */ });
})();

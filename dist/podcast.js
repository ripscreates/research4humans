// Homepage podcast section: show the most recent field notes episode from
// /notes/feed.xml, with a shuffle to another available episode. The static
// HTML already shows the latest episode, so no-JS visitors are fine. The
// shuffle is wired immediately from the built-in list below, so the button
// works even if the feed fetch is slow or fails; when the feed arrives it
// replaces the list, which is how future episodes reach the homepage.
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

  // Built-in fallback, newest first. Keep in step with /notes/feed.xml when
  // a new episode ships; the feed still wins whenever it loads.
  var episodes = [
    {
      title: "Confident and wrong",
      number: "03",
      link: "/notes/#episode-03",
      description: "Does certainty mean you read the expression right? Confidence is a feeling about a reading, not proof of the reading.",
      spotify: "https://open.spotify.com/episode/5Po9XrElBEilftf39zkeeI",
      youtube: "https://youtu.be/IInocFVWEzw"
    },
    {
      title: "Built to outlast me",
      number: "02",
      link: "/notes/#episode-02",
      description: "What would let a research program outlive its founder? A legacy is not a monument. It is a usable trail.",
      spotify: "https://open.spotify.com/episode/0KJAnzANkb3XhigxVQ4BCb",
      youtube: "https://youtu.be/RwLiyR5BRiM"
    },
    {
      title: "Can a voice change your mind?",
      number: "01",
      link: "/notes/#episode-01",
      description: "Make a guess, hear a second opinion and decide how much the delivery matters.",
      spotify: "https://open.spotify.com/episode/7ngXB6jM8IHIN2iXeLNsKG",
      youtube: "https://youtu.be/tRrOl_o9aj0"
    }
  ];
  var current = 0; // static HTML already shows episodes[0]
  var userShuffled = false;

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

  function render(index) {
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
      (index === 0 ? "Latest episode" : "From the archive, episode " + ep.number) +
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

  // Wire the shuffle first, from the built-in list, so it can never sit
  // visible but dead while the feed is in flight or unreachable.
  if (shuffle && episodes.length > 1) {
    shuffle.addEventListener("click", function () {
      var next = current;
      while (next === current) {
        next = Math.floor(Math.random() * episodes.length);
      }
      userShuffled = true;
      render(next);
    });
    shuffle.hidden = false;
  }

  fetch("/notes/feed.xml")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "text/xml");
      var items = doc.getElementsByTagName("item");
      var fromFeed = [];
      for (var i = 0; i < items.length; i++) {
        var category = text(items[i], "category");
        if (category.indexOf("Podcast") !== 0) continue;
        var link = text(items[i], "link");
        try {
          var url = new URL(link);
          link = url.pathname + url.hash;
        } catch (e) { /* keep feed link as written */ }
        fromFeed.push({
          title: text(items[i], "title"),
          number: (category.split("·")[1] || "").trim(),
          link: link,
          description: text(items[i], "description"),
          spotify: altLink(items[i], "Spotify"),
          youtube: altLink(items[i], "YouTube"),
          date: Date.parse(text(items[i], "pubDate")) || 0
        });
      }
      if (!fromFeed.length) return;
      fromFeed.sort(function (a, b) { return b.date - a.date; });
      var showing = episodes[current] && episodes[current].number;
      episodes = fromFeed;
      if (userShuffled && showing) {
        // Keep the episode the visitor picked, now backed by feed data.
        for (var j = 0; j < episodes.length; j++) {
          if (episodes[j].number === showing) { render(j); return; }
        }
      }
      render(0);
    })
    .catch(function () { /* built-in list and shuffle keep working */ });
})();

// Card screen, parents screen, progress wiring, service worker registration.
(async function () {
  const $ = (id) => document.getElementById(id);
  const store = window.localStorage;
  const { isDue, answerKnown, answerAgain } = Scheduler;

  const loaded = await Deck.loadStarterWords(fetch.bind(window), "data/words.json");
  const starter = loaded.words;

  let custom = Deck.loadCustomWords(store);
  let words = Deck.mergeWords(starter, custom);
  let progress = Storage.loadProgress(store); // restore progress on load
  let current = null;
  let flipped = false;
  let timer = null;

  const card = $("card");

  function render() {
    clearTimeout(timer);
    $("load-error").hidden = !loaded.error;
    if (loaded.error && words.length === 0) {
      card.hidden = true;
      $("answers").hidden = true;
      $("done").hidden = true;
      return;
    }
    if (!current) {
      card.hidden = true;
      $("answers").hidden = true;
      $("done").hidden = false;
      const t = Deck.nextDueTime(words, progress, Date.now());
      if (t !== null) timer = setTimeout(showNext, Math.min(Math.max(t - Date.now(), 1000), 2147483647));
      return;
    }
    $("done").hidden = true;
    card.hidden = false;
    card.textContent = "";
    if (!flipped) {
      card.textContent = current.word;
      card.setAttribute("aria-label", "Karte umdrehen");
    } else {
      const a = document.createElement("div");
      a.textContent = current.article + " " + current.word;
      const s = document.createElement("div");
      s.className = "sentence";
      s.textContent = current.sentence;
      card.append(a, s);
      card.setAttribute("aria-label", "Karte zurückdrehen");
    }
    $("answers").hidden = !flipped;
  }

  function showNext() {
    current = Deck.pickNext(words, progress, Date.now(), isDue, current && Deck.entryKey(current));
    flipped = false;
    render();
  }

  function answer(fn) {
    if (!current) return;
    const k = Deck.entryKey(current);
    progress[k] = fn(progress[k], Date.now());
    Storage.saveProgress(store, progress); // save after every answer
    showNext();
  }

  card.addEventListener("click", () => { flipped = !flipped; render(); });
  $("know").addEventListener("click", () => answer(answerKnown));
  $("again").addEventListener("click", () => answer(answerAgain));

  // Parents screen
  function showParents(on) {
    $("parents").hidden = !on;
    $("learn").hidden = on;
    if (on) {
      clearTimeout(timer); // no due timer while Parents is open
      timer = null;
    } else {
      showNext();
    }
  }
  $("parents-link").addEventListener("click", (e) => { e.preventDefault(); showParents(true); });
  $("parents-back").addEventListener("click", () => showParents(false));
  $("add-words").addEventListener("click", () => {
    const r = Parser.parseWords($("parents-text").value, words);
    const list = $("parents-errors");
    list.textContent = "";
    for (const err of r.errors) {
      const li = document.createElement("li");
      li.textContent = "Zeile " + err.line + ": " + err.reason + " (" + err.text + ")";
      list.append(li);
    }
    if (r.words.length) {
      const added = Deck.addCustomWords(store, starter, custom, r.words);
      custom = added.custom;
      words = added.words;
      const saved = added.saved;
      $("parents-result").classList.toggle("error", !saved);
      $("parents-result").textContent = r.words.length + " Wörter hinzugefügt" +
        (r.duplicates.length ? ", " + r.duplicates.length + " schon vorhanden" : "") +
        (saved ? "." : ". FEHLER: Speichern auf dem Gerät hat nicht geklappt. Die Wörter sind nach dem Neuladen weg.");
    } else {
      $("parents-result").classList.remove("error");
      $("parents-result").textContent = r.duplicates.length ? r.duplicates.length + " schon vorhanden, nichts Neues." : "Keine Wörter hinzugefügt.";
    }
    $("parents-text").value = r.errors.map((e) => e.text).join("\n"); // keep only the lines to fix
  });

  $("retry").addEventListener("click", () => location.reload());

  showNext();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();

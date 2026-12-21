// Shows one card at a time; the front shows only the word.
(async function () {
  const res = await fetch("data/words.json");
  const words = await res.json();
  const card = document.getElementById("card");
  const entry = words[Math.floor(Math.random() * words.length)];
  card.textContent = entry.word;
})();

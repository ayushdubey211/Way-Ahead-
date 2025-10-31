chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  chrome.scripting.executeScript(
    {
      target: { tabId: tabs[0].id },
      func: analyzePage
    },
    (results) => {
      const data = results[0].result;
      const sentimentEl = document.getElementById("sentiment");
      const emojiEl = document.getElementById("emoji");
      const tagsEl = document.getElementById("tags");

      // 🎭 Emoji and color mapping
      const emojiMap = {
        Positive: "😄",
        Negative: "😞",
        Neutral: "😐"
      };

      const colorMap = {
        Positive: "#22c55e",
        Negative: "#ef4444",
        Neutral: "#facc15"
      };

      sentimentEl.textContent = data.sentiment;
      emojiEl.textContent = emojiMap[data.sentiment] || "🤔";
      document.querySelector(".sentiment-box").style.background = colorMap[data.sentiment];

      tagsEl.innerHTML = "";
      if (data.tags.length > 0) {
        data.tags.forEach(tag => {
          const tagEl = document.createElement("span");
          tagEl.className = "tag";
          tagEl.textContent = tag;
          tagsEl.appendChild(tagEl);
        });
      } else {
        tagsEl.innerHTML = "<p>No tags found.</p>";
      }
    }
  );
});

function analyzePage() {
  const text = document.body.innerText;
  const positiveWords = ["good", "great", "excellent", "happy", "love", "positive"];
  const negativeWords = ["bad", "sad", "angry", "terrible", "hate", "negative"];
  let score = 0;

  text.split(/\s+/).forEach(word => {
    if (positiveWords.includes(word.toLowerCase())) score++;
    if (negativeWords.includes(word.toLowerCase())) score--;
  });

  let sentiment = "Neutral";
  if (score > 0) sentiment = "Positive";
  else if (score < 0) sentiment = "Negative";

  const tags = [];
  if (text.match(/politic/i)) tags.push("Political");
  if (text.match(/tech|AI|software/i)) tags.push("Tech");
  if (text.match(/finance|money|bank/i)) tags.push("Finance");

  return { sentiment, tags };
}

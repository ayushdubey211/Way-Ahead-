// content_script.js
// Extracts text and runs simple sentiment + topic analysis on the page.

const SENTIMENT_LEXICON = {
  "good": 2, "great": 3, "excellent": 3, "happy": 2, "love": 3,
  "nice": 2, "positive": 2, "fortunate": 2, "awesome": 3,
  "bad": -2, "terrible": -3, "awful": -3, "hate": -3, "sad": -2,
  "disaster": -3, "poor": -2, "problem": -1, "worry": -1
};

const TOPIC_KEYWORDS = {
  "political": ["government","election","vote","senate","president","policy","political","campaign","minister"],
  "tech": ["tech","technology","startup","ai","machine learning","software","platform","app","cloud","device"],
  "finance": ["market","stock","economy","finance","bank","investment","crypto","trade","inflation","fund"],
  "sports": ["match","score","goal","player","team","league","tournament"],
  "entertainment": ["movie","film","music","album","celebrity","actor","show","series" ]
};

function extractPageText() {
  const selectors = [
    'article','[role="article"]','main','section','.article-body','.content','.post','.tweet','[data-testid="tweetText"]'
  ];
  let text = '';
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.innerText && el.innerText.length > text.length) {
      text = el.innerText;
    }
  }
  if (!text || text.trim().length < 50) {
    text = Array.from(document.body.querySelectorAll('p,span,div'))
      .filter(e => e.innerText && e.innerText.trim().length > 20)
      .slice(0, 30)
      .map(e => e.innerText.trim())
      .join('\n\n');
  }
  const sel = window.getSelection().toString().trim();
  if (sel && sel.length > 10) return sel;
  return text;
}

function scoreSentiment(text) {
  const tokens = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
  let score = 0; let matches = 0;
  for (const t of tokens) {
    if (SENTIMENT_LEXICON[t]) { score += SENTIMENT_LEXICON[t]; matches++; }
  }
  const avg = matches ? score / matches : 0;
  let label = 'Neutral';
  if (avg >= 1) label = 'Positive';
  else if (avg <= -1) label = 'Negative';
  return {score: avg, label, matches};
}

function detectTopics(text) {
  const lowered = text.toLowerCase();
  const found = [];
  for (const [topic, kws] of Object.entries(TOPIC_KEYWORDS)) {
    for (const kw of kws) {
      if (lowered.includes(kw)) { found.push(topic); break; }
    }
  }
  if (found.length === 0) found.push('other');
  return found;
}

function analyzePage() {
  const text = extractPageText();
  const sentiment = scoreSentiment(text);
  const topics = detectTopics(text);
  return { sentiment, topics, excerpt: text.slice(0, 1000) };
}

function ensureBadge() {
  if (document.getElementById('way-ahead-badge')) return;
  const badge = document.createElement('div');
  badge.id = 'way-ahead-badge';
  badge.style.position = 'fixed';
  badge.style.right = '12px';
  badge.style.bottom = '12px';
  badge.style.zIndex = 2147483647;
  badge.style.fontFamily = 'Arial, sans-serif';
  badge.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
  badge.style.padding = '8px 12px';
  badge.style.borderRadius = '10px';
  badge.style.background = 'white';
  badge.style.color = '#111';
  badge.style.cursor = 'pointer';
  badge.style.opacity = 0.95;
  badge.innerText = 'Way Ahead: analyzing...';
  badge.addEventListener('click', () => {
    navigator.clipboard.writeText('Way Ahead — click the extension icon to view more details.').catch(()=>{});
  });
  document.body.appendChild(badge);
}

function updateBadge(result) {
  ensureBadge();
  const b = document.getElementById('way-ahead-badge');
  const emo = result.sentiment.label;
  const topics = result.topics.join(', ');
  b.innerText = `Way Ahead — ${emo} • ${topics}`;
}

const currentResult = analyzePage();
updateBadge(currentResult);
try {
  chrome.storage.local.set({ 'wayAhead_last': currentResult });
} catch(e) { window.__wayAhead_last = currentResult; }

chrome.runtime.onMessage.addListener((req, sender, sendResp) => {
  if (req && req.cmd === 'get_analysis') {
    sendResp({ analysis: currentResult });
  }
});
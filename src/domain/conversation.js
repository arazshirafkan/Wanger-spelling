export function buildGeminiContents(messages, maxMessages = 10) {
  const history = [];
  for (const message of (Array.isArray(messages) ? messages : []).slice(-maxMessages)) {
    if (!message || !['user', 'assistant'].includes(message.role)) continue;
    const text = String(message.text ?? '').trim().slice(0, 4000);
    if (!text) continue;
    const role = message.role === 'assistant' ? 'model' : 'user';
    const previous = history[history.length - 1];
    if (previous?.role === role) previous.parts[0].text += '\n' + text;
    else history.push({ role, parts: [{ text }] });
  }
  while (history[0]?.role === 'model') history.shift();
  return history;
}

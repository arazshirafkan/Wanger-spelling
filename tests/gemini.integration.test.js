const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.log('SKIP: GEMINI_API_KEY is not configured; live Gemini contract test was not run.');
  process.exit(0);
}
async function main() {
  const modelsResponse = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
    headers: { 'x-goog-api-key': key },
  });
  if (!modelsResponse.ok) throw new Error('Gemini model discovery failed: HTTP ' + modelsResponse.status);
  const models = (await modelsResponse.json()).models || [];
  const model = models.find(x =>
    (x.supportedGenerationMethods || []).includes('generateContent') &&
    /gemini-.*flash/i.test(x.name) &&
    !/image|tts|live|audio|thinking|lite|embed/i.test(x.name)
  );
  if (!model) throw new Error('No supported Gemini Flash generateContent model was returned');
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/' + model.name + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Reply with exactly the word WANGER_TEST_OK and nothing else.' }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 20 },
    }),
  });
  if (!response.ok) throw new Error('Gemini generateContent failed: HTTP ' + response.status);
  const payload = await response.json();
  const output = (payload.candidates || []).flatMap(c => c.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!output.includes('WANGER_TEST_OK')) throw new Error('Gemini returned an unexpected response');
  console.log('Live Gemini API passed using ' + model.name);
}
main().catch(error => { console.error(error); process.exitCode = 1; });

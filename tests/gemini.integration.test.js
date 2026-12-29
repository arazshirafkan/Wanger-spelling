const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.log('SKIP: GEMINI_API_KEY is not configured; live Gemini contract test was not run.');
  process.exit(0);
}

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 4;

async function fetchWithTransientRetry(url, options = {}) {
  let response;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    response = await fetch(url, options);
    if (response.ok || !RETRYABLE_STATUSES.has(response.status) || attempt === MAX_ATTEMPTS) {
      return response;
    }
    const delayMs = 1000 * (2 ** (attempt - 1));
    console.warn('Gemini temporarily unavailable (HTTP ' + response.status + '); retrying attempt ' + (attempt + 1) + '/' + MAX_ATTEMPTS + ' after ' + delayMs + 'ms.');
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  return response;
}

async function main() {
  const modelsResponse = await fetchWithTransientRetry('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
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

  const response = await fetchWithTransientRetry('https://generativelanguage.googleapis.com/v1beta/' + model.name + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Return the exact token WANGER_TEST_OK.' }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 64 },
    }),
  });
  if (!response.ok) throw new Error('Gemini generateContent failed after transient retries: HTTP ' + response.status);
  const payload = await response.json();
  const output = (payload.candidates || []).flatMap(c => c.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!/\bWANGER_TEST_OK\b/i.test(output)) {
    const candidate = payload.candidates?.[0];
    const diagnostics = {
      candidateCount: payload.candidates?.length || 0,
      finishReason: candidate?.finishReason || null,
      blockReason: payload.promptFeedback?.blockReason || null,
      outputLength: output.length,
      partsCount: candidate?.content?.parts?.length || 0,
    };
    throw new Error('Gemini response did not contain the expected test token: ' + JSON.stringify(diagnostics));
  }
  console.log('Live Gemini API passed using ' + model.name);
}

main().catch(error => {
  // Never print request headers or credentials. Errors above contain status/diagnostic data only.
  console.error(error);
  process.exitCode = 1;
});

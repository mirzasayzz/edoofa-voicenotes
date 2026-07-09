// Turns a transcript into { summary, actionItems } using an LLM.
// Tries providers top-to-bottom and rotates to the next on any failure or rate
// limit, so one provider being down never blocks the pipeline. If every provider
// fails, it falls back to a rule-based summary so a note is still logged.

const PROMPT = `You are logging a WhatsApp voice note from an Edoofa student group.
Reply with ONLY a JSON object, no prose, no markdown:
{"summary": "1-2 plain sentences on what was said", "action_items": ["concrete follow-up", ...]}
action_items = deadlines, documents, payments, callbacks only. Use [] if none.
Transcript:
`;

// Groq, Cerebras and OpenRouter all speak the OpenAI /chat/completions format,
// so they share one caller. Gemini has its own shape. Order = fastest/most
// reliable first.
function providers() {
  const list = [];
  if (process.env.GROQ_API_KEY)
    list.push({ name: 'groq', type: 'openai', url: 'https://api.groq.com/openai/v1/chat/completions', key: process.env.GROQ_API_KEY, model: 'llama-3.3-70b-versatile' });
  if (process.env.CEREBRAS_API_KEY)
    list.push({ name: 'cerebras', type: 'openai', url: 'https://api.cerebras.ai/v1/chat/completions', key: process.env.CEREBRAS_API_KEY, model: 'gpt-oss-120b' });
  if (process.env.OPENROUTER_API_KEY_1)
    list.push({ name: 'openrouter-1', type: 'openai', url: 'https://openrouter.ai/api/v1/chat/completions', key: process.env.OPENROUTER_API_KEY_1, model: 'meta-llama/llama-3.3-70b-instruct:free' });
  if (process.env.OPENROUTER_API_KEY_2)
    list.push({ name: 'openrouter-2', type: 'openai', url: 'https://openrouter.ai/api/v1/chat/completions', key: process.env.OPENROUTER_API_KEY_2, model: 'meta-llama/llama-3.3-70b-instruct:free' });
  if (process.env.GEMINI_API_KEY)
    list.push({ name: 'gemini', type: 'gemini', key: process.env.GEMINI_API_KEY, model: 'gemini-2.0-flash' });
  return list;
}

export async function summarize(transcript) {
  if (!transcript || transcript.length < 3) return { summary: '(no speech detected)', actionItems: [] };

  for (const p of providers()) {
    try {
      const text = p.type === 'openai' ? await callOpenAI(p, transcript) : await callGemini(p, transcript);
      const parsed = extractJson(text);
      if (parsed) {
        console.log(`  summary via ${p.name}`);
        return { summary: parsed.summary || '', actionItems: parsed.action_items || [] };
      }
    } catch (e) {
      console.warn(`  ${p.name} failed (${e.message}) -> next provider`);
    }
  }
  console.warn('  all providers failed -> rule-based summary');
  return localSummary(transcript);
}

async function callOpenAI(p, transcript) {
  const res = await fetch(p.url, {
    method: 'POST',
    headers: { authorization: `Bearer ${p.key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: p.model,
      temperature: 0.2,
      messages: [{ role: 'user', content: PROMPT + transcript }]
    })
  });
  if (!res.ok) throw new Error(`${res.status}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

async function callGemini(p, transcript) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${p.model}:generateContent?key=${p.key}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: PROMPT + transcript }] }] })
  });
  if (!res.ok) throw new Error(`${res.status}`);
  const data = await res.json();
  return data.candidates[0].content.parts[0].text;
}

// Models sometimes wrap JSON in ```json fences or add a stray sentence. Pull the
// first {...} block out so parsing is robust.
function extractJson(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

// Last-resort summary if every provider is down, so the note is still logged.
function localSummary(transcript) {
  const sentences = transcript.split(/(?<=[.!?])\s+/).filter(Boolean);
  const cue = /(send|share|submit|pay|deadline|before|by |follow up|call|remind|pending|need)/i;
  return { summary: sentences.slice(0, 2).join(' '), actionItems: sentences.filter(s => cue.test(s)).map(s => s.trim()) };
}

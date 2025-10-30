// ollamaclient.js
const axios = require('axios');

const OLLAMA_HOST = 'http://127.0.0.1:11434';

async function queryOllama(model, prompt, max_tokens = 5000) {
  try {
    const res = await axios.post(`${OLLAMA_HOST}/v1/completions`, {
      model,
      prompt,
      max_tokens
    });

    // Print the entire raw response
    console.log('📦 Full Ollama response:', JSON.stringify(res.data, null, 2));

    // Try all possible locations of text in the response
    if (res.data.completion) return res.data.completion;
    if (res.data.completions && res.data.completions.length > 0) {
      return res.data.completions[0].content || '<empty>';
    }
    if (res.data.choices && res.data.choices.length > 0) {
      return res.data.choices[0].text || res.data.choices[0]?.message?.content || '<empty>';
    }

    return 'AI response unavailable';
  } catch (err) {
    console.error('❌ Ollama query failed:', err.message);
    if (err.response) console.log('📦 Response data:', JSON.stringify(err.response.data, null, 2));
    return 'AI response unavailable';
  }
}

// Test script
if (require.main === module) {
  (async () => {
    const response = await queryOllama('qwen3:8b', 'Hello AI, respond with anything.');
    console.log('AI says:', response);
  })();
}

module.exports = { queryOllama };

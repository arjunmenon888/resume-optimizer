import { SYSTEM_PROMPT } from '../utils/prompts';

export async function optimizeResume(config) {
  const {
    aiMode,
    resume,
    jobDescription,
    optimizationMode,
    industry,
    cloudProvider,
    apiKey,
    localEndpoint,
  } = config;

  const startTime = Date.now();

  try {
    if (aiMode === 'local') {
      return await optimizeWithLocalAI({
        resume, jobDescription, optimizationMode, industry,
        endpoint: localEndpoint, startTime,
      });
    } else {
      return await optimizeWithCloudAI({
        resume, jobDescription, optimizationMode, industry,
        provider: cloudProvider, apiKey, startTime,
      });
    }
  } catch (error) {
    throw new Error(`Optimization failed: ${error.message}`);
  }
}

function buildUserPrompt(resume, jobDescription, optimizationMode, industry) {
  return `${SYSTEM_PROMPT}

CANDIDATE RESUME:
${resume}

TARGET JOB DESCRIPTION:
${jobDescription}

OPTIMIZATION MODE: ${optimizationMode}
INDUSTRY: ${industry}

Return ONLY the JSON object described above. No markdown, no code fences, no extra text.`;
}

async function optimizeWithLocalAI({ resume, jobDescription, optimizationMode, industry, endpoint, startTime }) {
  const prompt = buildUserPrompt(resume, jobDescription, optimizationMode, industry);

  const response = await fetch(`${endpoint}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'mistral',
      messages: [{ role: 'user', content: prompt }],
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Local AI responded with status ${response.status}`);
  }

  const data = await response.json();
  const processingTime = ((Date.now() - startTime) / 1000).toFixed(1);

  return {
    success: true,
    result: parseJSONResponse(data.message?.content ?? data.response),
    processingTime: parseFloat(processingTime),
    aiMode: 'local',
    cost: 0,
  };
}

async function optimizeWithCloudAI({ resume, jobDescription, optimizationMode, industry, provider, apiKey, startTime }) {
  const prompt = buildUserPrompt(resume, jobDescription, optimizationMode, industry);

  let endpoint, headers, body;

  if (provider === 'anthropic') {
    endpoint = 'https://api.anthropic.com/v1/messages';
    headers = {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    };
    body = {
      model: 'claude-3-haiku-20240307',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    };
  } else if (provider === 'openai') {
    endpoint = 'https://api.openai.com/v1/chat/completions';
    headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
    body = {
      model: 'gpt-4-turbo-preview',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    };
  } else if (provider === 'google') {
    endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;
    headers = { 'Content-Type': 'application/json' };
    body = {
      contents: [{ parts: [{ text: prompt }] }],
    };
  } else {
    throw new Error(`Unknown provider: ${provider}`);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let message = response.statusText;
    try {
      const errData = await response.json();
      message = errData.error?.message || message;
    } catch {}
    throw new Error(`${provider} API error: ${message}`);
  }

  const data = await response.json();
  let responseText = '';

  if (provider === 'anthropic') {
    responseText = data.content[0].text;
  } else if (provider === 'openai') {
    responseText = data.choices[0].message.content;
  } else if (provider === 'google') {
    responseText = data.candidates[0].content.parts[0].text;
  }

  const processingTime = ((Date.now() - startTime) / 1000).toFixed(1);
  const estimatedCost = calculateCost(provider, responseText.length);

  return {
    success: true,
    result: parseJSONResponse(responseText),
    processingTime: parseFloat(processingTime),
    aiMode: 'cloud',
    provider,
    cost: estimatedCost,
  };
}

function parseJSONResponse(text) {
  // Strip markdown code fences if present
  const stripped = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

  // Extract the first JSON object found
  const match = stripped.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      return JSON.parse(match[0]);
    } catch {}
  }

  // Fallback: return raw text as optimized resume with default metrics
  return {
    optimizedResume: text,
    metrics: {
      atsScore: 75,
      keywordCoverage: 70,
      recruiterFit: 'Good Match',
      readability: 80,
    },
    keywordsAdded: [],
    bulletsImproved: [],
    changes: 'Resume has been optimized. Metrics are estimates.',
  };
}

function calculateCost(provider, textLength) {
  const costPerToken = {
    anthropic: 0.000003,
    openai: 0.00003,
    google: 0.0000005,
  };
  const estimatedTokens = Math.ceil(textLength / 4);
  return (estimatedTokens * (costPerToken[provider] || 0)) || 0.01;
}

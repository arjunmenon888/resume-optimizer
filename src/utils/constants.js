export const AI_MODES = {
  LOCAL: 'local',
  CLOUD: 'cloud',
};

export const CLOUD_PROVIDERS = {
  ANTHROPIC: 'anthropic',
  OPENAI: 'openai',
  GOOGLE: 'google',
};

export const OPTIMIZATION_MODES = {
  CONSERVATIVE: 'conservative',
  BALANCED: 'balanced',
  AGGRESSIVE: 'aggressive',
};

export const LOCAL_ENDPOINTS = {
  OLLAMA: 'http://localhost:11434',
  LM_STUDIO: 'http://localhost:1234',
  GPT4ALL: 'http://localhost:4891',
};

export const PROVIDER_CONFIG = {
  anthropic: {
    name: 'Anthropic Claude 3',
    endpoint: 'https://api.anthropic.com/v1/messages',
    costPerToken: 0.000003,
    models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
  },
  openai: {
    name: 'OpenAI GPT-4',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    costPerToken: 0.00003,
    models: ['gpt-4-turbo-preview', 'gpt-4', 'gpt-3.5-turbo'],
  },
  google: {
    name: 'Google Gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    costPerToken: 0.0000005,
    models: ['gemini-pro'],
  },
};

export const INDUSTRY_OPTIONS = [
  'software',
  'sales',
  'finance',
  'operations',
  'marketing',
  'healthcare',
  'health-and-safety',
  'hr',
  'startup',
];

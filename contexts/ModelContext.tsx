'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
}

interface ModelContextType {
  model: string;
  setModel: (model: string) => void;
  models: ModelOption[];
  loadingModels: boolean;
  currentModel: ModelOption | undefined;
}

const ModelContext = createContext<ModelContextType | undefined>(undefined);

/**
 * FIXED MODEL LIST
 * 
 * This list is maintained manually to ensure all models are always available.
 * The previous approach of fetching from API caused issues when:
 * - Tensoria (Llama) was slow to respond
 * - Cache invalidation happened at the wrong time
 * - Network issues caused partial responses
 * 
 * To add/remove models, update this list directly.
 * Models are displayed in the order they appear here.
 */
const AVAILABLE_MODELS: ModelOption[] = [
  // OpenAI models
  { id: 'openai/gpt-4o', name: 'Gpt 4o', provider: 'OpenAI' },
  { id: 'openai/gpt-4o-mini', name: 'Gpt 4o Mini', provider: 'OpenAI' },
  { id: 'openai/gpt-5.1', name: 'Gpt 5.1', provider: 'OpenAI' },
  { id: 'openai/gpt-5.2', name: 'Gpt 5.2', provider: 'OpenAI' },
  
  // Google Gemini models
  { id: 'gemini/gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google' },
  { id: 'gemini/gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'Google' },
  { id: 'gemini/gemini-3-pro-preview', name: 'Gemini 3 Pro (Preview)', provider: 'Google' },
  
  // Meta Llama models (via Tensoria)
  { id: 'tensoria/llama3.2:latest', name: 'Llama3.2:latest', provider: 'Meta' },
];

export function ModelProvider({ children }: { children: React.ReactNode }) {
  // Load model from localStorage on mount, fallback to first available model
  const [model, setModelState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selectedModel');
      // Validate saved model exists in available models
      if (saved && AVAILABLE_MODELS.find(m => m.id === saved)) {
        return saved;
      }
    }
    // Default to first model
    return AVAILABLE_MODELS[0]?.id || '';
  });
  
  // Use fixed model list - no loading needed
  const [models] = useState<ModelOption[]>(AVAILABLE_MODELS);
  const [loadingModels] = useState<boolean>(false);

  // Wrapper for setModel that also persists to localStorage
  const setModel = useCallback((newModel: string) => {
    setModelState(newModel);
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedModel', newModel);
    }
  }, []);

  // Sync token on mount (for API calls, not for model loading)
  useEffect(() => {
    const syncToken = async () => {
      try {
        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) {
            // Import apiClient dynamically to avoid circular dependencies
            const { apiClient } = await import('@/lib/apiClient');
            apiClient.setToken(token);
          } else {
            // No token in cookie - clear localStorage to be safe
            if (typeof window !== 'undefined') {
              const { apiClient } = await import('@/lib/apiClient');
              apiClient.removeToken();
              localStorage.removeItem('orkestrai_sessions_cache');
              localStorage.removeItem('orkestrai_sessions_cache_timestamp');
            }
          }
        } else if (tokenResponse.status === 401) {
          // No valid cookie token - clear localStorage
          if (typeof window !== 'undefined') {
            const { apiClient } = await import('@/lib/apiClient');
            apiClient.removeToken();
            localStorage.removeItem('orkestrai_sessions_cache');
            localStorage.removeItem('orkestrai_sessions_cache_timestamp');
          }
        }
      } catch (tokenError) {
        // Silently handle token sync errors
        console.warn('⚠️ Could not sync auth token:', tokenError);
      }
    };

    syncToken();
  }, []);

  const currentModel = models.find(m => m.id === model) || models[0];

  return (
    <ModelContext.Provider value={{ model, setModel, models, loadingModels, currentModel }}>
      {children}
    </ModelContext.Provider>
  );
}

export function useModel() {
  const context = useContext(ModelContext);

  // Return safe defaults if context is not available
  // This can happen during initial render or if component is outside ModelProvider
  if (context === undefined) {
    return {
      model: '',
      setModel: () => { },
      models: [],
      loadingModels: true,
      currentModel: undefined
    };
  }

  return context;
}


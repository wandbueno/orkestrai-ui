'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';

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

export function ModelProvider({ children }: { children: React.ReactNode }) {
  // Load model from localStorage on mount, fallback to empty string
  const [model, setModelState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selectedModel');
      return saved || '';
    }
    return '';
  });
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState<boolean>(false);

  // Wrapper for setModel that also persists to localStorage
  const setModel = useCallback((newModel: string) => {
    setModelState(newModel);
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedModel', newModel);
      console.log('💾 Model saved to localStorage:', newModel);
    }
  }, []);

  // Helper function to format model name
  const formatModelName = (modelId: string): string => {
    const modelName = modelId.includes('/') ? modelId.split('/')[1] : modelId;

    if (modelName === 'gemini-3-pro-preview') {
      return 'Gemini 3 Pro (Preview)';
    }

    if (modelName === 'gemini-2.0-flash-thinking-exp') {
      return 'Gemini 2.0 Flash Thinking';
    }

    if (modelName === 'deepseek-reasoner') {
      return 'DeepSeek R1';
    }

    if (modelName === 'deepseek-chat') {
      return 'DeepSeek V3';
    }

    if (modelName === 'o1-preview') {
      return 'o1 Preview';
    }

    if (modelName === 'o1-mini') {
      return 'o1 Mini';
    }

    return modelName
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Helper function to get provider name
  const getProviderName = (modelId: string): string => {
    if (modelId.includes('gemini')) return 'Google';
    if (modelId.includes('gpt') || modelId.includes('openai') || modelId.includes('o1')) return 'OpenAI';
    if (modelId.includes('claude')) return 'Anthropic';
    if (modelId.includes('llama')) return 'Meta';
    if (modelId.includes('mistral')) return 'Mistral';
    if (modelId.includes('deepseek')) return 'DeepSeek';
    return 'AI';
  };

  // Load models from API
  const loadModels = useCallback(async () => {
    try {
      setLoadingModels(true);
      // Endpoint doesn't require authentication, so we pass requireAuth: false
      const response = await apiClient.get<{ providers: Record<string, string[]> }>('/api/models', false);

      if (response && response.providers) {
        const modelList: ModelOption[] = [];

        Object.entries(response.providers).forEach(([providerKey, modelIds]) => {
          (modelIds as string[]).forEach((modelId: string) => {
            modelList.push({
              id: modelId,
              name: formatModelName(modelId),
              provider: getProviderName(modelId),
            });
          });
        });

        // Sort by provider order: OpenAI first, then Google, then others
        // This ensures the order matches what the backend returns
        const providerOrder: Record<string, number> = {
          'OpenAI': 0,
          'Google': 1,
          'DeepSeek': 2,
          'Anthropic': 3,
          'Meta': 4,
          'Mistral': 5,
          'AI': 6,
        };

        modelList.sort((a, b) => {
          const orderA = providerOrder[a.provider] ?? 99;
          const orderB = providerOrder[b.provider] ?? 99;
          if (orderA !== orderB) {
            return orderA - orderB;
          }
          return a.name.localeCompare(b.name);
        });

        setModels(modelList);

        // Only set default model if no model is currently selected
        // This preserves user's selection from localStorage
        setModelState(currentModel => {
          if (!currentModel && modelList.length > 0) {
            const savedModel = typeof window !== 'undefined' ? localStorage.getItem('selectedModel') : null;
            if (savedModel && modelList.find(m => m.id === savedModel)) {
              // Use saved model if it's still available
              console.log('🔄 Restored saved model from localStorage:', savedModel);
              if (typeof window !== 'undefined') {
                localStorage.setItem('selectedModel', savedModel);
              }
              return savedModel;
            } else {
              // Use first available model as default
              console.log('🔄 Set default model:', modelList[0].id);
              if (typeof window !== 'undefined') {
                localStorage.setItem('selectedModel', modelList[0].id);
              }
              return modelList[0].id;
            }
          }
          return currentModel;
        });
      }
    } catch (error: any) {
      // Silently handle errors - don't break the app if models can't be loaded
      // Only log if it's not a timeout or network error (those are expected when backend is down)
      const errorMessage = error?.message || String(error);
      const isNetworkError = errorMessage.includes('timeout') ||
        errorMessage.includes('Network error') ||
        errorMessage.includes('Failed to fetch') ||
        errorMessage.includes('ECONNABORTED');

      if (!isNetworkError) {
        // Only log unexpected errors
        console.warn('⚠️ Could not load models from API:', errorMessage);
      }

      // Set empty models array so UI doesn't break
      setModels([]);
    } finally {
      setLoadingModels(false);
    }
  }, []);

  // Load models on mount
  useEffect(() => {
    const syncAndLoad = async () => {
      try {
        // Try to sync token first (non-blocking)
        try {
          const tokenResponse = await fetch('/api/auth/token');
          if (tokenResponse.ok) {
            const { token } = await tokenResponse.json();
            if (token) {
              apiClient.setToken(token);
            }
          }
        } catch (tokenError) {
          // Silently handle token sync errors - not critical for model loading
          console.warn('⚠️ Could not sync auth token:', tokenError);
        }

        // Load models (this endpoint doesn't require auth, so it can run independently)
        await loadModels();
      } catch (error) {
        // Error already handled in loadModels
        console.warn('⚠️ Error in syncAndLoad:', error);
      }
    };

    syncAndLoad();
  }, [loadModels]);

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


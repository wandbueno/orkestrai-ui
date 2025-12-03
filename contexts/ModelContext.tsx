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
  const [model, setModel] = useState<string>('');
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState<boolean>(false);

  // Helper function to format model name
  const formatModelName = (modelId: string): string => {
    const modelName = modelId.includes('/') ? modelId.split('/')[1] : modelId;
    
    if (modelName === 'gemini-3-pro-preview') {
      return 'Gemini 3 Pro (Preview)';
    }
    
    return modelName
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Helper function to get provider name
  const getProviderName = (modelId: string): string => {
    if (modelId.includes('gemini')) return 'Google';
    if (modelId.includes('gpt') || modelId.includes('openai')) return 'OpenAI';
    if (modelId.includes('claude')) return 'Anthropic';
    if (modelId.includes('llama')) return 'Meta';
    if (modelId.includes('mistral')) return 'Mistral';
    return 'AI';
  };

  // Load models from API
  const loadModels = useCallback(async () => {
    if (!getToken()) return;
    
    try {
      setLoadingModels(true);
      const response = await apiClient.get<{ providers: Record<string, string[]> }>('/api/models');
      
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
        
        modelList.sort((a, b) => {
          if (a.provider !== b.provider) {
            return a.provider.localeCompare(b.provider);
          }
          return a.name.localeCompare(b.name);
        });
        
        setModels(modelList);
        
        if (!model && modelList.length > 0) {
          setModel(modelList[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading models:', error);
    } finally {
      setLoadingModels(false);
    }
  }, [model]);

  // Load models on mount
  useEffect(() => {
    const syncAndLoad = async () => {
      try {
        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) {
            apiClient.setToken(token);
          }
        }
        await loadModels();
      } catch (error) {
        console.error('Error syncing token:', error);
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
      setModel: () => {},
      models: [],
      loadingModels: true,
      currentModel: undefined
    };
  }
  
  return context;
}


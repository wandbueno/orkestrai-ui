/**
 * API Client for communicating with the backend using Axios
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';

/**
 * Get the API base URL, handling localhost vs remote access
 * When accessing from a mobile device via IP, use the same host for the API
 */
function getApiBaseUrl(): string {
  // Client-side: detect if we're accessing via IP and use same host for API
  // This takes priority over env variable to handle mobile/remote access
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    const port = window.location.port;
    
    // Log detection for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log('[API Client] Detecting API base URL:', {
        hostname,
        protocol,
        port,
        href: window.location.href,
        envUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
      });
    }
    
    // If accessing via IP (not localhost), use same IP for API
    // This is critical for mobile/remote access - ignore env variable in this case
    if (hostname !== 'localhost' && hostname !== '127.0.0.1' && /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      // Always use http:// for IP addresses (not https://)
      const apiUrl = `http://${hostname}:8001`;
      if (process.env.NODE_ENV === 'development') {
        console.log('[API Client] Detected IP access, using:', apiUrl, '(ignoring env variable)');
      }
      return apiUrl;
    }
    
    // If accessing via localhost, check if env variable is set
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      // If env variable is set and points to localhost, use it
      if (process.env.NEXT_PUBLIC_API_BASE_URL && process.env.NEXT_PUBLIC_API_BASE_URL.includes('localhost')) {
        if (process.env.NODE_ENV === 'development') {
          console.log('[API Client] Using env variable for localhost:', process.env.NEXT_PUBLIC_API_BASE_URL);
        }
        return process.env.NEXT_PUBLIC_API_BASE_URL;
      }
      const apiUrl = 'http://localhost:8001';
      if (process.env.NODE_ENV === 'development') {
        console.log('[API Client] Detected localhost, using:', apiUrl);
      }
      return apiUrl;
    }
    
    // For other hostnames (e.g., domain names), try to use same host with API port
    // This handles cases where the app is accessed via a domain name
    // Use http:// for development, or same protocol as current page
    const apiProtocol = protocol === 'https:' ? 'https:' : 'http:';
    const apiUrl = `${apiProtocol}//${hostname}:8001`;
    if (process.env.NODE_ENV === 'development') {
      console.log('[API Client] Detected domain name, using:', apiUrl);
    }
    return apiUrl;
  }

  // Server-side: use env variable if set, otherwise localhost
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }

  // Fallback: use localhost
  return 'http://localhost:8001';
}

export interface ApiError {
  detail?: string | Array<{ loc: string[]; msg: string; type: string }>;
  message?: string;
}

class ApiClient {
  private axiosInstance: AxiosInstance;

  constructor() {
    const baseURL = getApiBaseUrl();
    
    // Log API base URL in development for debugging
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
      console.log('[API Client] Initialized with baseURL:', baseURL);
      console.log('[API Client] Current location:', {
        hostname: window.location.hostname,
        protocol: window.location.protocol,
        port: window.location.port,
        href: window.location.href,
      });
    }
    
    this.axiosInstance = axios.create({
      baseURL,
      timeout: 60000, // 60 seconds timeout (increased for mobile/Safari)
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: false, // Don't send cookies (we use Authorization header)
      // Add retry configuration for network errors (handled manually in interceptors)
      validateStatus: (status) => status < 500, // Don't throw on 4xx errors, only 5xx
    });

    // Request interceptor - add auth token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor - handle errors
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
        if (error.response) {
          // Server responded with error status
          const errorData = error.response.data;
          
          // Handle validation errors (array of errors)
          if (errorData?.detail && Array.isArray(errorData.detail)) {
            const messages = errorData.detail.map((err) => err.msg).join(', ');
            throw new Error(messages);
          }
          
          // Handle string detail
          if (typeof errorData?.detail === 'string') {
            throw new Error(errorData.detail);
          }
          
          // Handle message field
          if (errorData?.message) {
            throw new Error(errorData.message);
          }
          
          // Fallback error message
          throw new Error(`Request failed with status ${error.response.status}`);
        } else if (error.request) {
          // Request was made but no response received (network error)
          const baseURL = getApiBaseUrl();
          
          // Log detailed error info for debugging (capture all available properties)
          if (process.env.NODE_ENV === 'development') {
            const errorDetails: any = {
              message: error.message,
              code: error.code,
              name: error.name,
              baseURL,
            };
            
            // Safely extract config properties
            if (error.config) {
              errorDetails.url = error.config.url;
              errorDetails.method = error.config.method;
              errorDetails.timeout = error.config.timeout;
              errorDetails.baseURL = error.config.baseURL;
              errorDetails.headers = error.config.headers;
            }
            
            // Extract request properties if available
            if (error.request) {
              errorDetails.request = {
                readyState: (error.request as any).readyState,
                status: (error.request as any).status,
                statusText: (error.request as any).statusText,
              };
            }
            
            // Log all error properties for debugging
            console.error('[API Client] Network error details:', errorDetails);
            console.error('[API Client] Full error object:', {
              ...error,
              stack: error.stack,
            });
            
            // Log current location info
            if (typeof window !== 'undefined') {
              console.error('[API Client] Current location:', {
                hostname: window.location.hostname,
                protocol: window.location.protocol,
                port: window.location.port,
                href: window.location.href,
              });
            }
          }
          
          // Provide more helpful error message based on error code
          let errorMessage = 'Network error: Unable to reach the server. Please check your connection.';
          
          const errorCode = error.code || '';
          const errorMsg = error.message || '';
          
          if (errorCode === 'ECONNABORTED' || errorMsg.includes('timeout') || errorMsg.includes('Timeout')) {
            errorMessage = 'Request timeout: The server took too long to respond. Please try again.';
          } else if (errorCode === 'ERR_NETWORK' || errorMsg.includes('Network Error') || errorMsg.includes('Failed to fetch') || errorMsg.includes('NetworkError')) {
            errorMessage = `Network error: Cannot connect to ${baseURL}. Please check if the server is running and accessible.`;
          } else if (errorCode === 'ERR_INTERNET_DISCONNECTED') {
            errorMessage = 'No internet connection. Please check your network settings.';
          } else if (errorMsg.includes('CORS') || errorMsg.includes('CORS policy')) {
            errorMessage = `CORS error: The server at ${baseURL} is not allowing requests from this origin. Please check CORS configuration.`;
          } else if (errorMsg) {
            errorMessage = `Network error: ${errorMsg}`;
          }
          
          throw new Error(errorMessage);
        } else {
          // Something else happened
          throw new Error(error.message || 'An unexpected error occurred');
        }
      }
    );
  }

  /**
   * Get authentication token from storage
   */
  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  /**
   * Set authentication token in storage
   */
  setToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('auth_token', token);
  }

  /**
   * Remove authentication token from storage
   */
  removeToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('auth_token');
  }

  /**
   * Make a GET request
   */
  async get<T>(endpoint: string, requireAuth: boolean = true, token?: string): Promise<T> {
    const config: AxiosRequestConfig = {};
    
    if (!requireAuth) {
      config.headers = { ...config.headers };
      delete config.headers['Authorization'];
    }
    
    if (token) {
      config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
    }

    const response = await this.axiosInstance.get<T>(endpoint, config);
    return response.data;
  }

  /**
   * Make a POST request
   */
  async post<T>(endpoint: string, data?: any, requireAuth: boolean = true, token?: string): Promise<T> {
    const config: AxiosRequestConfig = {};
    
    if (!requireAuth) {
      config.headers = { ...config.headers };
      delete config.headers['Authorization'];
    }
    
    if (token) {
      config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
    }

    const response = await this.axiosInstance.post<T>(endpoint, data, config);
    return response.data;
  }

  /**
   * Make a PUT request
   */
  async put<T>(endpoint: string, data?: any, requireAuth: boolean = true): Promise<T> {
    const response = await this.axiosInstance.put<T>(endpoint, data);
    return response.data;
  }

  /**
   * Make a DELETE request
   */
  async delete<T>(endpoint: string, requireAuth: boolean = true): Promise<T> {
    const response = await this.axiosInstance.delete<T>(endpoint);
    return response.data;
  }

  /**
   * Make a streaming POST request (for chat)
   * Supports both JSON and multipart/form-data (for file uploads)
   * Note: Axios doesn't handle streams as well as fetch, so we'll use fetch for this
   */
  async postStream(
    endpoint: string,
    data: any,
    onChunk: (chunk: string) => void,
    requireAuth: boolean = true,
    files?: File[]
  ): Promise<void> {
    const baseURL = getApiBaseUrl();
    const token = this.getToken();
    
    let headers: HeadersInit = {};
    let body: BodyInit;
    let finalEndpoint = endpoint;
    
    if (files && files.length > 0) {
      // Use multipart/form-data endpoint for file uploads
      finalEndpoint = endpoint.replace('/chat/stream', '/chat/stream/multipart');
      console.log('[API Client] Using multipart endpoint:', finalEndpoint);
      console.log('[API Client] Files to upload:', files.length);
      
      const formData = new FormData();
      formData.append('message', data.message || '');
      if (data.agent_id) formData.append('agent_id', data.agent_id.toString());
      if (data.session_id) formData.append('session_id', data.session_id);
      if (data.model) formData.append('model', data.model);
      
      // Add files (limit to 5)
      const filesToUpload = files.slice(0, 5);
      filesToUpload.forEach((file, idx) => {
        console.log(`[API Client] Adding file ${idx + 1}: ${file.name} (${file.type}, ${file.size} bytes)`);
        formData.append('files', file);
      });
      
      // Log FormData contents (for debugging)
      console.log('[API Client] FormData entries:');
      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          console.log(`  ${key}: File(${value.name}, ${value.size} bytes, ${value.type})`);
        } else {
          console.log(`  ${key}: ${value}`);
        }
      }
      
      body = formData;
      // Don't set Content-Type header - browser will set it with boundary
    } else {
      // Use JSON for regular requests
      finalEndpoint = endpoint;
      headers = {
        'Content-Type': 'application/json',
      };
      body = JSON.stringify(data);
    }
    
    if (requireAuth && token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Create AbortController for timeout handling (Safari compatible)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 seconds timeout
    
    let response: Response;
    try {
      response = await fetch(`${baseURL}${finalEndpoint}`, {
        method: 'POST',
        headers,
        body,
        credentials: 'omit',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      // Handle network errors (common on Safari/iPad)
      if (fetchError.name === 'AbortError' || fetchError.name === 'TimeoutError') {
        throw new Error('Request timeout: The server took too long to respond. Please try again.');
      }
      if (fetchError.name === 'TypeError' && (fetchError.message.includes('Failed to fetch') || fetchError.message.includes('NetworkError'))) {
        throw new Error(`Network error: Cannot connect to ${baseURL}. Please check if the server is running and accessible.`);
      }
      throw new Error(`Network error: ${fetchError.message || 'Unable to reach the server. Please check your connection.'}`);
    }

    if (!response.ok) {
      const errorText = await response.text();
      let errorData: ApiError;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText || response.statusText };
      }
      
      if (errorData.detail && Array.isArray(errorData.detail)) {
        const messages = errorData.detail.map((err) => err.msg).join(', ');
        throw new Error(messages);
      }
      
      throw new Error(
        (typeof errorData.detail === 'string' ? errorData.detail : errorData.message) || 
        'Stream request failed'
      );
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let done = false;

    while (!done) {
      const { value, done: doneReading } = await reader.read();
      done = doneReading;
      if (value) {
        const chunk = decoder.decode(value);
        onChunk(chunk);
      }
    }
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

// Export types for API responses
export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  avatar_url?: string | null;
  preferences?: Record<string, any>;
}

export interface ChatRequest {
  message: string;
  agent_id?: number;
  session_id?: string;
  model?: string;
}

export interface ChatResponse {
  response: string;
  agent_id: number;
  agent_name: string;
  session_id?: string;
  model_used?: string;
}

export interface SessionInfo {
  session_id: string;
  message_count: number;
  last_activity?: string | null;
  ttl?: number | null;
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
  id?: string;
  createdAt?: number;
  updatedAt?: number;
  metadata?: Record<string, any>;
  model?: string;
  provider?: string;
  parentId?: string;
}

export interface ConversationHistory {
  session_id: string;
  messages: ConversationMessage[];
}

export interface SessionsResponse {
  sessions: string[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

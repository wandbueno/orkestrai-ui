'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Zap, TrendingUp, Calendar } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';

interface TokenUsageStats {
  user_id: number;
  plan: {
    id: number;
    name: string;
    description: string;
    price_month: number;
    price_year: number;
  };
  tokens: {
    limit: number;
    used: number;
    remaining: number;
    usage_percentage: number;
  };
  overage: {
    max_allowed: number;
    used: number;
    remaining: number;
  };
  period: {
    month: number;
    year: number;
    reset_date: string;
  };
  cost: {
    total_usd: number;
    requests_count: number;
  };
}

export function TokenUsageCard() {
  const [stats, setStats] = useState<TokenUsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  // Detect client-side mounting
  useEffect(() => {
    setIsClient(true);
  }, []);

  const fetchStats = async () => {
    try {
      console.log('[TokenUsageCard] Starting fetch...');
      console.log('[TokenUsageCard] apiClient:', apiClient);
      console.log('[TokenUsageCard] apiClient.get:', typeof apiClient.get);
      
      setLoading(true);
      console.log('[TokenUsageCard] Calling apiClient.get("/api/tokens/usage")...');
      
      const data = await apiClient.get<TokenUsageStats>('/api/tokens/usage');
      
      console.log('[TokenUsageCard] Response received:', data);
      console.log('[TokenUsageCard] Response type:', typeof data);
      
      setStats(data);
      setError(null);
      console.log('[TokenUsageCard] ✓ Stats set successfully');
    } catch (err: any) {
      console.error('[TokenUsageCard] ❌ Error fetching token usage:', err);
      console.error('[TokenUsageCard] Error type:', typeof err);
      console.error('[TokenUsageCard] Error message:', err?.message);
      console.error('[TokenUsageCard] Error stack:', err?.stack);
      // Don't show error, just hide the component silently
      setError(null);
      setStats(null);
    } finally {
      setLoading(false);
      console.log('[TokenUsageCard] Fetch completed. Loading:', false);
    }
  };

  useEffect(() => {
    // Only fetch on client-side (not during SSR)
    if (typeof window === 'undefined') {
      console.log('[TokenUsageCard] Skipping fetch (SSR)');
      return;
    }
    
    console.log('[TokenUsageCard] Component mounted (client-side)');
    fetchStats();
    // Refresh stats every minute
    const interval = setInterval(fetchStats, 60000);
    return () => {
      console.log('[TokenUsageCard] Component unmounting');
      clearInterval(interval);
    };
  }, []);

  // Don't render anything during SSR
  if (!isClient) {
    return null;
  }

  // Don't render anything if still loading or if there's no data
  if (loading && !stats) {
    console.log('[TokenUsageCard] Rendering: Loading state (no stats yet)');
    return null;
  }

  // Don't render anything if there's an error or no stats
  if (error || !stats) {
    console.log('[TokenUsageCard] Rendering: Hidden (error or no stats)', { error, hasStats: !!stats });
    return null;
  }

  console.log('[TokenUsageCard] Rendering: Full component with stats:', stats);

  const { plan, tokens, overage, period, cost } = stats;
  const isOverLimit = tokens.used > tokens.limit;
  const totalAvailable = tokens.limit + overage.max_allowed;
  const totalUsagePercentage = (tokens.used / totalAvailable) * 100;

  // Format numbers with locale
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('pt-BR').format(num);
  };

  // Get plan badge color
  const getPlanColor = () => {
    switch (plan.name.toLowerCase()) {
      case 'free':
        return 'text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800';
      case 'pro':
        return 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30';
      case 'plus':
        return 'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30';
      default:
        return 'text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800';
    }
  };

  // Get progress bar color
  const getProgressColor = () => {
    if (totalUsagePercentage >= 100) return 'bg-red-500';
    if (totalUsagePercentage >= 90) return 'bg-orange-500';
    if (totalUsagePercentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <Card className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Zap className="h-4 w-4 text-yellow-500" />
            Uso de Tokens
          </CardTitle>
          <span
            className={`text-xs font-medium px-2 py-1 rounded-full ${getPlanColor()}`}
          >
            {plan.name.toUpperCase()}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">
              {formatNumber(tokens.used)} / {formatNumber(tokens.limit)}
            </span>
            <span className={`font-medium ${isOverLimit ? 'text-orange-600 dark:text-orange-400' : 'text-zinc-600 dark:text-zinc-400'}`}>
              {tokens.usage_percentage.toFixed(1)}%
            </span>
          </div>
          <div className="relative h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={`absolute top-0 left-0 h-full ${getProgressColor()} transition-all duration-500 ease-out`}
              style={{ width: `${Math.min(totalUsagePercentage, 100)}%` }}
            />
          </div>
          {isOverLimit && overage.used > 0 && (
            <p className="text-xs text-orange-600 dark:text-orange-400 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Usando {formatNumber(overage.used)} tokens extras ({formatNumber(overage.remaining)} disponíveis)
            </p>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Restantes</p>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {formatNumber(tokens.remaining)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Requisições</p>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {formatNumber(cost.requests_count)}
            </p>
          </div>
        </div>

        {/* Period Info */}
        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Período: {new Date(0, period.month - 1).toLocaleString('pt-BR', { month: 'long' })} {period.year}
          </p>
        </div>

        {/* Cost Info (if available) */}
        {cost.total_usd > 0 && (
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Custo estimado</p>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              ${cost.total_usd.toFixed(6)} USD
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}


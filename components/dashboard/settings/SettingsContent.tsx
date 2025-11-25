'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  HiOutlineUser, 
  HiOutlinePaintBrush, 
  HiOutlineCreditCard, 
  HiOutlineShieldCheck,
  HiOutlineSun,
  HiOutlineMoon,
  HiBars3,
  HiOutlineChartBar
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

interface SettingsContentProps {
  userDetails: any;
}

type TabType = 'account' | 'appearance' | 'payment' | 'tokens' | 'data';

const menuItems = [
  {
    id: 'account' as TabType,
    label: 'Conta',
    icon: HiOutlineUser,
  },
  {
    id: 'appearance' as TabType,
    label: 'Aparência',
    icon: HiOutlinePaintBrush,
  },
  {
    id: 'payment' as TabType,
    label: 'Pagamento',
    icon: HiOutlineCreditCard,
  },
  {
    id: 'tokens' as TabType,
    label: 'Uso de Tokens',
    icon: HiOutlineChartBar,
  },
  {
    id: 'data' as TabType,
    label: 'Controle de dados',
    icon: HiOutlineShieldCheck,
  },
];

export default function SettingsContent({ userDetails: initialUserDetails }: SettingsContentProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('account');
  const [userDetails, setUserDetails] = useState(initialUserDetails);
  
  // Form states
  const [fullName, setFullName] = useState(initialUserDetails?.name || '');
  const [occupation, setOccupation] = useState(initialUserDetails?.occupation || '');
  const [bio, setBio] = useState(initialUserDetails?.bio || '');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Token usage states
  const [tokenStats, setTokenStats] = useState<any>(null);
  const [tokenHistory, setTokenHistory] = useState<any[]>([]);
  const [loadingTokens, setLoadingTokens] = useState(false);

  useEffect(() => {
    const tab = searchParams?.get('tab');
    if (tab && ['account', 'appearance', 'payment', 'tokens', 'data'].includes(tab)) {
      setActiveTab(tab as TabType);
    }
  }, [searchParams]);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    router.push(`/settings?tab=${tab}`, { scroll: false });
  };

  const handleSaveAccount = async () => {
    try {
      setSaving(true);
      const tokenResponse = await fetch('/api/auth/token');
      if (tokenResponse.ok) {
        const { token } = await tokenResponse.json();
        if (token) {
          apiClient.setToken(token);
        }
      }

      await apiClient.put('/api/user/profile', {
        name: fullName,
        occupation,
        bio,
      });

      // Update local state
      setUserDetails({
        ...userDetails,
        name: fullName,
        occupation,
        bio,
      });

      toast.success('Dados salvos com sucesso!');
    } catch (error) {
      toast.error('Erro ao salvar dados. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Tipo de arquivo não permitido. Use JPG, PNG, GIF ou WEBP.');
      return;
    }

    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error('Arquivo muito grande. Tamanho máximo: 5MB.');
      return;
    }

    try {
      setUploadingAvatar(true);
      const tokenResponse = await fetch('/api/auth/token');
      if (tokenResponse.ok) {
        const { token } = await tokenResponse.json();
        if (token) {
          apiClient.setToken(token);
        }
      }

      const formData = new FormData();
      formData.append('file', file);

      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      const response = await fetch(`${apiBaseUrl}/api/user/avatar`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Erro ao fazer upload' }));
        throw new Error(errorData.detail || 'Erro ao fazer upload');
      }

      const data = await response.json();
      
      // Update local state with new avatar URL
      const updatedUserDetails = {
        ...userDetails,
        avatar_url: data.avatar_url,
      };
      setUserDetails(updatedUserDetails);

      toast.success('Foto de perfil atualizada com sucesso!');
    } catch (error: any) {
      toast.error(error.message || 'Erro ao fazer upload da foto. Tente novamente.');
    } finally {
      setUploadingAvatar(false);
      // Reset file input
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  const handleThemeChange = async (newTheme: string) => {
    setTheme(newTheme);
    
    // Save theme preference to backend
    try {
      const tokenResponse = await fetch('/api/auth/token');
      if (tokenResponse.ok) {
        const { token } = await tokenResponse.json();
        if (token) {
          apiClient.setToken(token);
        }
      }

      await apiClient.put('/api/user/preferences', {
        theme: newTheme,
      });
    } catch (error) {
      // Don't show error to user, theme change still works locally
    }
  };

  const getAvatarUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    // If it's a relative path, construct full URL using API base URL
    const apiBaseUrl = typeof window !== 'undefined' 
      ? (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001')
      : 'http://localhost:8001';
    // Ensure the URL starts with / if it doesn't already
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${apiBaseUrl}${cleanUrl}`;
  };

  // Recalculate avatar URL when userDetails changes
  const avatarUrl = getAvatarUrl(userDetails?.avatar_url);
  
  useEffect(() => {
    // This ensures avatarUrl is recalculated when userDetails changes
  }, [userDetails?.avatar_url]);

  // Fetch token usage data when tokens tab is active
  useEffect(() => {
    if (activeTab === 'tokens' && typeof window !== 'undefined') {
      fetchTokenUsage();
    }
  }, [activeTab]);

  const fetchTokenUsage = async () => {
    try {
      setLoadingTokens(true);
      const tokenResponse = await fetch('/api/auth/token');
      if (tokenResponse.ok) {
        const { token } = await tokenResponse.json();
        if (token) {
          apiClient.setToken(token);
        }
      }

      const [stats, history] = await Promise.all([
        apiClient.get<any>('/api/tokens/usage'),
        apiClient.get<any[]>('/api/tokens/history?limit=10'),
      ]);

      setTokenStats(stats);
      setTokenHistory(history);
    } catch (error) {
      console.error('Error fetching token usage:', error);
    } finally {
      setLoadingTokens(false);
    }
  };

  const getUsagePercentage = () => {
    if (!tokenStats?.tokens?.used || !tokenStats?.tokens?.limit) return 0;
    return (tokenStats.tokens.used / tokenStats.tokens.limit) * 100;
  };

  const getProgressColor = () => {
    const percentage = getUsagePercentage();
    if (percentage < 50) return 'bg-green-500';
    if (percentage < 75) return 'bg-yellow-500';
    if (percentage < 90) return 'bg-orange-500';
    return 'bg-red-500';
  };

  // Helper to safely get token values
  const getTokenValue = (value: any): number => {
    return typeof value === 'number' ? value : 0;
  };

  return (
    <DashboardLayout
      user={userDetails}
      userDetails={userDetails}
      title="Configurações"
      description="Gerencie suas preferências e dados"
    >
      <div className="flex h-full w-full flex-col lg:flex-row">
        {/* Mobile Menu Button */}
        <div className="lg:hidden border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
              Configurações
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="h-9 w-9"
            >
              <HiBars3 className="h-5 w-5" />
            </Button>
          </div>
          
          {/* Mobile Tabs - Horizontal Scroll */}
          <div 
            className="mt-4 overflow-x-auto"
            style={{ 
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            <div className="flex gap-2 min-w-max pb-2" style={{ WebkitOverflowScrolling: 'touch' }}>
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      handleTabChange(item.id);
                      setSidebarOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                      activeTab === item.id
                        ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white"
                        : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-900"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar Menu - Desktop */}
        <div className={cn(
          "hidden lg:flex w-64 flex-shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6",
          "lg:block"
        )}>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white mb-6">
            Configurações
          </h2>
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    activeTab === item.id
                      ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white"
                      : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-900"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <>
            <div 
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="fixed left-0 top-0 h-full w-64 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 z-50 lg:hidden p-6 overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                  Configurações
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(false)}
                  className="h-9 w-9"
                >
                  <HiBars3 className="h-5 w-5" />
                </Button>
              </div>
              <nav className="space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        handleTabChange(item.id);
                        setSidebarOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                        activeTab === item.id
                          ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white"
                          : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-900"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8">
            {activeTab === 'account' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Conta
                  </h1>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Gerencie suas informações pessoais e de perfil
                  </p>
                </div>

                {/* Avatar Section */}
                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                  <Label className="text-sm font-medium text-zinc-950 dark:text-white mb-3 block">
                    Foto de perfil
                  </Label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <Avatar className="h-20 w-20 flex-shrink-0">
                      <AvatarImage src={avatarUrl || undefined} />
                      <AvatarFallback className="bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:text-white text-2xl font-bold">
                        {fullName?.[0]?.toUpperCase() || userDetails?.email?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingAvatar}
                        className="w-full sm:w-auto"
                      >
                        {uploadingAvatar ? 'Carregando...' : 'Carregar foto'}
                      </Button>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500">
                        JPG, PNG, GIF ou WEBP. Tamanho máximo 5MB.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Personal Info */}
                <div className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-6">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-sm font-medium text-zinc-950 dark:text-white">
                      Nome completo
                    </Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Seu nome completo"
                      className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium text-zinc-950 dark:text-white">
                      Email
                    </Label>
                    <Input
                      id="email"
                      value={userDetails?.email || ''}
                      disabled
                      className="bg-zinc-50 dark:bg-zinc-900/50 border-zinc-300 dark:border-zinc-700 text-zinc-500"
                    />
                    <p className="text-xs text-zinc-500 dark:text-zinc-500">
                      O email não pode ser alterado
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="occupation" className="text-sm font-medium text-zinc-950 dark:text-white">
                      Ocupação
                    </Label>
                    <Input
                      id="occupation"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="Desenvolvedor de Software"
                      className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio" className="text-sm font-medium text-zinc-950 dark:text-white">
                      Mais sobre você
                    </Label>
                    <textarea
                      id="bio"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Interesses, valores ou preferências a serem lembrados"
                      rows={4}
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-6">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setFullName(initialUserDetails?.name || '');
                      setOccupation(initialUserDetails?.occupation || '');
                      setBio(initialUserDetails?.bio || '');
                    }}
                    className="w-full sm:w-auto"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleSaveAccount}
                    disabled={saving}
                    className="bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 w-full sm:w-auto"
                  >
                    {saving ? 'Salvando...' : 'Salvar alterações'}
                  </Button>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Aparência
                  </h1>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Personalize a aparência do aplicativo
                  </p>
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-4">
                  <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                    Tema
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={() => handleThemeChange('light')}
                      className={cn(
                        "flex items-center gap-3 p-4 rounded-lg border-2 transition-all w-full",
                        theme === 'light'
                          ? "border-zinc-950 bg-zinc-50 dark:border-white dark:bg-zinc-900"
                          : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                      )}
                    >
                      <HiOutlineSun className="h-5 w-5 text-zinc-950 dark:text-white" />
                      <span className="text-sm font-medium text-zinc-950 dark:text-white">
                        Claro
                      </span>
                    </button>
                    <button
                      onClick={() => handleThemeChange('dark')}
                      className={cn(
                        "flex items-center gap-3 p-4 rounded-lg border-2 transition-all w-full",
                        theme === 'dark'
                          ? "border-zinc-950 bg-zinc-50 dark:border-white dark:bg-zinc-900"
                          : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                      )}
                    >
                      <HiOutlineMoon className="h-5 w-5 text-zinc-950 dark:text-white" />
                      <span className="text-sm font-medium text-zinc-950 dark:text-white">
                        Escuro
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'payment' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Pagamento
                  </h1>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Gerencie seus métodos de pagamento e assinatura
                  </p>
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-4 sm:p-6 text-center">
                    <HiOutlineCreditCard className="h-12 w-12 mx-auto mb-4 text-zinc-400" />
                    <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-2">
                      Nenhum método de pagamento
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                      Adicione um método de pagamento para acessar recursos premium
                    </p>
                    <Button className="bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 w-full sm:w-auto">
                      Adicionar método de pagamento
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'tokens' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Uso de Tokens
                  </h1>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Acompanhe seu consumo mensal de tokens e histórico de uso
                  </p>
                </div>

                {loadingTokens ? (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <div className="flex items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-950 dark:border-white"></div>
                    </div>
                  </div>
                ) : tokenStats ? (
                  <>
                    {/* Current Usage Card */}
                    <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-zinc-950 dark:text-white">
                              Plano Atual
                            </h3>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                              {tokenStats?.plan?.name || 'Free'}
                            </p>
                          </div>
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => handleTabChange('payment')}
                          >
                            Upgrade
                          </Button>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-600 dark:text-zinc-400">
                              Usado este mês
                            </span>
                            <span className="font-medium text-zinc-950 dark:text-white">
                              {getTokenValue(tokenStats?.tokens?.used).toLocaleString()} / {getTokenValue(tokenStats?.tokens?.limit).toLocaleString()} tokens
                            </span>
                          </div>
                          
                          {/* Progress Bar */}
                          <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-2.5 overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-300 ${getProgressColor()}`}
                              style={{ width: `${Math.min(getUsagePercentage(), 100)}%` }}
                            />
                          </div>

                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-600 dark:text-zinc-400">
                              Tokens restantes
                            </span>
                            <span className="font-medium text-zinc-950 dark:text-white">
                              {getTokenValue(tokenStats?.tokens?.remaining).toLocaleString()} tokens
                            </span>
                          </div>

                          {getUsagePercentage() > 90 && (
                            <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                              <p className="text-sm text-red-800 dark:text-red-200">
                                ⚠️ Você está próximo do limite mensal. Considere fazer upgrade do seu plano.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Usage History */}
                    <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                      <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-4">
                        Histórico de Uso
                      </h3>
                      
                      {tokenHistory && tokenHistory.length > 0 ? (
                        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
                                <tr>
                                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                                    Data
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                                    Modelo
                                  </th>
                                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                                    Tokens
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="bg-white dark:bg-zinc-950 divide-y divide-zinc-200 dark:divide-zinc-800">
                                {tokenHistory.map((item: any, index: number) => (
                                  <tr key={index} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                                    <td className="px-4 py-3 text-sm text-zinc-950 dark:text-white whitespace-nowrap">
                                      {item?.created_at ? new Date(item.created_at).toLocaleString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      }) : '-'}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                                      {item?.model_name || item?.model || '-'}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-zinc-950 dark:text-white text-right font-medium">
                                      {getTokenValue(item?.total_tokens).toLocaleString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-6 text-center">
                          <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            Nenhum histórico de uso ainda
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-6 text-center">
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Erro ao carregar informações de uso
                      </p>
                      <Button 
                        variant="outline"
                        size="sm"
                        onClick={fetchTokenUsage}
                        className="mt-4"
                      >
                        Tentar novamente
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'data' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Controle de dados
                  </h1>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Gerencie como seus dados são usados e armazenados
                  </p>
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-6">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-zinc-950 dark:text-white mb-1">
                        Referenciar memórias salvas
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Permitir que o ChatGPT salve e use memórias ao responder
                      </p>
                    </div>
                    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-zinc-950 dark:bg-white transition-colors flex-shrink-0">
                      <span className="inline-block h-4 w-4 translate-x-6 transform rounded-full bg-white dark:bg-zinc-950 transition-transform" />
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-zinc-950 dark:text-white mb-1">
                        Referenciar histórico de chats
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Permitir que o ChatGPT referencie todas as conversas anteriores ao responder
                      </p>
                    </div>
                    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-zinc-950 dark:bg-white transition-colors flex-shrink-0">
                      <span className="inline-block h-4 w-4 translate-x-6 transform rounded-full bg-white dark:bg-zinc-950 transition-transform" />
                    </button>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                      As configurações de controle de dados serão implementadas em breve.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}


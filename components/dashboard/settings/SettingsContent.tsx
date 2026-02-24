'use client';

import { useState, useEffect, useRef, Fragment, useContext, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout';
import { dashboardRoutes } from '@/components/routes';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OpenContext } from '@/contexts/layout';
import {
  UserIcon,
  PaintBrushIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  SunIcon,
  MoonIcon,
  Bars3Icon,
  ChartBarIcon,
  RocketLaunchIcon,
  LockClosedIcon,
  LinkIcon,
  SpeakerWaveIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';
import { passwordSchema } from '@/lib/auth-schemas';
import PricingPlans from './PricingPlans';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ConnectorsTab from './ConnectorsTab';
import { PasswordRulesIndicator } from '@/components/auth-ui/PasswordRulesIndicator';
import { PrivacyDashboard } from '@/components/lgpd/PrivacyDashboard';
import SummaryPreferencesTab from './SummaryPreferencesTab';

interface SettingsContentProps {
  userDetails: any;
}

type TabType = 'account' | 'appearance' | 'payment' | 'tokens' | 'connectors' | 'privacy' | 'audio';

const menuItems = [
  {
    id: 'account' as TabType,
    label: 'Conta',
    icon: UserIcon,
  },
  {
    id: 'appearance' as TabType,
    label: 'Aparência',
    icon: PaintBrushIcon,
  },
  {
    id: 'payment' as TabType,
    label: 'Pagamentos',
    icon: CreditCardIcon,
  },
  {
    id: 'tokens' as TabType,
    label: 'Uso de Tokens',
    icon: ChartBarIcon,
  },
  {
    id: 'connectors' as TabType,
    label: 'Conectores',
    icon: LinkIcon,
  },
  {
    id: 'audio' as TabType,
    label: 'Resumo em Áudio',
    icon: SpeakerWaveIcon,
  },
  {
    id: 'privacy' as TabType,
    label: 'Privacidade e Dados',
    icon: ShieldCheckIcon,
  },
];

export default function SettingsContent({ userDetails: initialUserDetails }: SettingsContentProps) {
  const { setOpen: setMainSidebarOpen } = useContext(OpenContext) || { setOpen: () => { } };
  const searchParams = useSearchParams();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('account');
  const [userDetails, setUserDetails] = useState(initialUserDetails);

  // Form states
  const [fullName, setFullName] = useState(initialUserDetails?.name || '');
  const [occupation, setOccupation] = useState(initialUserDetails?.occupation || '');
  const [bio, setBio] = useState(initialUserDetails?.bio || '');
  const [timezone, setTimezone] = useState(
    initialUserDetails?.timezone ||
    userDetails?.timezone ||
    'America/Sao_Paulo'
  );
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [newPasswordFocused, setNewPasswordFocused] = useState(false);

  const isPasswordFormValid =
    currentPassword.trim().length > 0 &&
    passwordSchema.safeParse(newPassword).success &&
    newPassword === confirmPassword &&
    currentPassword !== newPassword;

  // Token usage states
  const [tokenStats, setTokenStats] = useState<any>(null);
  const [tokenHistory, setTokenHistory] = useState<any[]>([]);
  const [loadingTokens, setLoadingTokens] = useState(false);
  const [tokenPage, setTokenPage] = useState(1);
  const [tokenTotalPages, setTokenTotalPages] = useState(1);
  const [tokenTotal, setTokenTotal] = useState(0);
  const [filterMonth, setFilterMonth] = useState<string>('');
  const [filterYear, setFilterYear] = useState<string>('');

  // Subscription states
  const [subscription, setSubscription] = useState<any>(null);
  const [loadingSubscription, setLoadingSubscription] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [cancelSubscriptionModalOpen, setCancelSubscriptionModalOpen] = useState(false);
  const [cancelingSubscription, setCancelingSubscription] = useState(false);

  useEffect(() => {
    const tab = searchParams?.get('tab');
    if (tab && ['account', 'appearance', 'payment', 'tokens', 'connectors', 'privacy', 'audio'].includes(tab)) {
      setActiveTab(tab as TabType);
    }
    // Allow deep-link opening the upgrade modal via ?upgrade=1
    const shouldOpenUpgrade = searchParams?.get('upgrade') === '1';
    if (shouldOpenUpgrade) {
      setActiveTab('payment');
      setUpgradeModalOpen(true);
    }
  }, [searchParams]);

  // Close main sidebar when upgrade modal opens
  useEffect(() => {
    if (upgradeModalOpen && typeof window !== 'undefined') {
      // Check if we're on mobile/tablet (screen width < 1280px which is xl breakpoint)
      const isMobile = window.innerWidth < 1280;
      if (isMobile) {
        setMainSidebarOpen(false);
      }
    }
  }, [upgradeModalOpen, setMainSidebarOpen]);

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
        timezone: timezone || 'America/Sao_Paulo',
      });

      // Update local state
      setUserDetails({
        ...userDetails,
        name: fullName,
        occupation,
        bio,
        timezone,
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

  // Fetch subscription data when payment tab is active
  useEffect(() => {
    if (activeTab === 'payment') {
      const loadSubscription = async () => {
        try {
          setLoadingSubscription(true);
          const tokenResponse = await fetch('/api/auth/token');
          if (tokenResponse.ok) {
            const { token } = await tokenResponse.json();
            if (token) {
              apiClient.setToken(token);
            }
          }
          const subData = await apiClient.getSubscription();
          setSubscription(subData);
        } catch (error: any) {
          console.error('Error loading subscription:', error);
          // Don't show error, just set to null
          setSubscription(null);
        } finally {
          setLoadingSubscription(false);
        }
      };
      loadSubscription();
    }
  }, [activeTab]);

  // Ref to track if we're changing filters (to reset page)
  const isFilterChange = useRef(false);

  // Fetch token usage data when tokens tab is active
  useEffect(() => {
    if (activeTab === 'tokens' && typeof window !== 'undefined') {
      fetchTokenUsage();
    }
  }, [activeTab, tokenPage, filterMonth, filterYear]);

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

      // Build query params for history
      const params = new URLSearchParams();
      params.set('page', tokenPage.toString());
      params.set('page_size', '40');
      if (filterMonth) params.set('month', filterMonth);
      if (filterYear) params.set('year', filterYear);

      const [stats, historyResponse] = await Promise.all([
        apiClient.get<any>('/api/tokens/usage'),
        apiClient.get<any>(`/api/tokens/history?${params.toString()}`),
      ]);

      if (process.env.NODE_ENV === 'development') console.log('Token history response:', historyResponse);

      setTokenStats(stats);
      // Handle both array response and paginated response
      if (Array.isArray(historyResponse)) {
        setTokenHistory(historyResponse);
        setTokenTotalPages(1);
        setTokenTotal(historyResponse.length);
      } else {
        setTokenHistory(historyResponse?.items || []);
        setTokenTotalPages(historyResponse?.total_pages || 1);
        setTokenTotal(historyResponse?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching token usage:', error);
    } finally {
      setLoadingTokens(false);
    }
  };

  // Handler for filter changes - reset to page 1
  const handleFilterMonthChange = (value: string) => {
    if (tokenPage !== 1) {
      setTokenPage(1);
    }
    setFilterMonth(value);
  };

  const handleFilterYearChange = (value: string) => {
    if (tokenPage !== 1) {
      setTokenPage(1);
    }
    setFilterYear(value);
  };

  const handleClearFilters = () => {
    if (tokenPage !== 1) {
      setTokenPage(1);
    }
    setFilterMonth('');
    setFilterYear('');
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
      customRoutes={shouldShowDashboardSidebar(userDetails?.role) ? dashboardRoutes : undefined}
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
              <Bars3Icon className="h-5 w-5" />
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
                  <Fragment key={item.id}>
                    {item.id === 'payment' && (
                      <button
                        onClick={() => {
                          handleTabChange('payment');
                          setUpgradeModalOpen(true);
                          setSidebarOpen(false);
                        }}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                          "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-900"
                        )}
                      >
                        <RocketLaunchIcon className="h-4 w-4" />
                        Upgrade
                      </button>
                    )}
                    <button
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
                  </Fragment>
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
                <Fragment key={item.id}>
                  {item.id === 'payment' && (
                    <button
                      onClick={() => {
                        handleTabChange('payment');
                        setUpgradeModalOpen(true);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                        "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-900"
                      )}
                    >
                      <RocketLaunchIcon className="h-5 w-5" />
                      Upgrade do Plano
                    </button>
                  )}
                  <button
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
                </Fragment>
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
            <div className="fixed left-0 top-0 h-full w-64 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 z-50 lg:hidden p-6 overflow-y-auto custom-scrollbar">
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
                  <Bars3Icon className="h-5 w-5" />
                </Button>
              </div>
              <nav className="space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Fragment key={item.id}>
                      {item.id === 'payment' && (
                        <button
                          onClick={() => {
                            handleTabChange('payment');
                            setUpgradeModalOpen(true);
                            setSidebarOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                            "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-900"
                          )}
                        >
                          <RocketLaunchIcon className="h-5 w-5" />
                          Upgrade do Plano
                        </button>
                      )}
                      <button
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
                    </Fragment>
                  );
                })}
              </nav>
            </div>
          </>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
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

                  <div className="space-y-2">
                    <Label htmlFor="timezone" className="text-sm font-medium text-zinc-950 dark:text-white">
                      Fuso horário
                    </Label>
                    <select
                      id="timezone"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600 timezone-select custom-scrollbar"
                    >
                      <option value="America/Sao_Paulo">America/Sao_Paulo (Brasil)</option>
                      <option value="America/New_York">America/New_York (EUA - Leste)</option>
                      <option value="America/Chicago">America/Chicago (EUA - Central)</option>
                      <option value="America/Denver">America/Denver (EUA - Montanha)</option>
                      <option value="America/Los_Angeles">America/Los_Angeles (EUA - Pacífico)</option>
                      <option value="Europe/London">Europe/London (Reino Unido)</option>
                      <option value="Europe/Paris">Europe/Paris (França)</option>
                      <option value="Europe/Berlin">Europe/Berlin (Alemanha)</option>
                      <option value="Europe/Madrid">Europe/Madrid (Espanha)</option>
                      <option value="Europe/Rome">Europe/Rome (Itália)</option>
                      <option value="Europe/Amsterdam">Europe/Amsterdam (Holanda)</option>
                      <option value="Europe/Lisbon">Europe/Lisbon (Portugal)</option>
                      <option value="Europe/Vienna">Europe/Vienna (Áustria)</option>
                      <option value="Europe/Brussels">Europe/Brussels (Bélgica)</option>
                      <option value="Europe/Zurich">Europe/Zurich (Suíça)</option>
                      <option value="Europe/Stockholm">Europe/Stockholm (Suécia)</option>
                      <option value="Europe/Oslo">Europe/Oslo (Noruega)</option>
                      <option value="Europe/Copenhagen">Europe/Copenhagen (Dinamarca)</option>
                      <option value="Europe/Helsinki">Europe/Helsinki (Finlândia)</option>
                      <option value="Europe/Warsaw">Europe/Warsaw (Polônia)</option>
                      <option value="Europe/Prague">Europe/Prague (República Tcheca)</option>
                      <option value="Europe/Budapest">Europe/Budapest (Hungria)</option>
                      <option value="Europe/Athens">Europe/Athens (Grécia)</option>
                      <option value="Asia/Tokyo">Asia/Tokyo (Japão)</option>
                      <option value="Asia/Shanghai">Asia/Shanghai (China)</option>
                      <option value="Asia/Dubai">Asia/Dubai (Emirados Árabes)</option>
                      <option value="Australia/Sydney">Australia/Sydney (Austrália)</option>
                      <option value="UTC">UTC (Tempo Universal Coordenado)</option>
                    </select>
                    <p className="text-xs text-zinc-500 dark:text-zinc-500">
                      O fuso horário será usado para operações de data/hora nas conversas
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-6">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setFullName(initialUserDetails?.name || '');
                      setOccupation(initialUserDetails?.occupation || '');
                      setBio(initialUserDetails?.bio || '');
                      setTimezone(initialUserDetails?.timezone || 'America/Sao_Paulo');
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

                {/* Password Change Section */}
                <div className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                        Senha
                      </Label>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">
                        Altere sua senha para manter sua conta segura
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowPasswordModal(true)}
                      className="flex items-center gap-2"
                    >
                      <LockClosedIcon className="h-4 w-4" />
                      Alterar senha
                    </Button>
                  </div>
                </div>

                {/* Password Change Modal */}
                <Dialog
                  open={showPasswordModal}
                  onOpenChange={(open) => {
                    setShowPasswordModal(open);
                    if (!open) {
                      setNewPasswordFocused(false);
                    }
                  }}
                >
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle className="text-xl font-semibold text-zinc-950 dark:text-white">
                        Alterar senha
                      </DialogTitle>
                      <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400">
                        Digite sua senha atual e a nova senha para alterar
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="modal-currentPassword" className="text-sm font-medium text-zinc-950 dark:text-white">
                          Senha atual
                        </Label>
                        <div className="relative">
                          <Input
                            id="modal-currentPassword"
                            type={showCurrentPassword ? 'text' : 'password'}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Digite sua senha atual"
                            className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 pr-12"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            aria-label={showCurrentPassword ? 'Ocultar senha' : 'Mostrar senha'}
                          >
                            {showCurrentPassword ? (
                              <EyeSlashIcon className="h-5 w-5" />
                            ) : (
                              <EyeIcon className="h-5 w-5" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="modal-newPassword" className="text-sm font-medium text-zinc-950 dark:text-white">
                          Nova senha
                        </Label>
                        <PasswordRulesIndicator password={newPassword} isFocused={newPasswordFocused}>
                          <div className="relative">
                            <Input
                              id="modal-newPassword"
                              type={showNewPassword ? 'text' : 'password'}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              onFocus={() => setNewPasswordFocused(true)}
                              onBlur={() => setNewPasswordFocused(false)}
                              placeholder="Nova senha"
                              className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 pr-12"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              aria-label={showNewPassword ? 'Ocultar senha' : 'Mostrar senha'}
                            >
                              {showNewPassword ? (
                                <EyeSlashIcon className="h-5 w-5" />
                              ) : (
                                <EyeIcon className="h-5 w-5" />
                              )}
                            </Button>
                          </div>
                        </PasswordRulesIndicator>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="modal-confirmPassword" className="text-sm font-medium text-zinc-950 dark:text-white">
                          Confirmar nova senha
                        </Label>
                        <div className="relative">
                          <Input
                            id="modal-confirmPassword"
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Digite a nova senha novamente"
                            className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 pr-12"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                          >
                            {showConfirmPassword ? (
                              <EyeSlashIcon className="h-5 w-5" />
                            ) : (
                              <EyeIcon className="h-5 w-5" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setShowPasswordModal(false);
                            setCurrentPassword('');
                            setNewPassword('');
                            setConfirmPassword('');
                            setNewPasswordFocused(false);
                          }}
                          className="w-full sm:w-auto"
                          disabled={changingPassword}
                        >
                          Cancelar
                        </Button>
                        <Button
                          onClick={async () => {
                            if (!currentPassword) {
                              toast.error('Digite sua senha atual');
                              return;
                            }
                            const pwdResult = passwordSchema.safeParse(newPassword);
                            if (!pwdResult.success) {
                              const msg =
                                pwdResult.error.errors[0]?.message ??
                                pwdResult.error.message ??
                                'Verifique os requisitos da senha.';
                              toast.error(msg);
                              return;
                            }
                            if (newPassword !== confirmPassword) {
                              toast.error('As senhas não coincidem');
                              return;
                            }
                            if (currentPassword === newPassword) {
                              toast.error('A nova senha deve ser diferente da senha atual');
                              return;
                            }

                            try {
                              setChangingPassword(true);
                              const tokenResponse = await fetch('/api/auth/token');
                              if (tokenResponse.ok) {
                                const { token } = await tokenResponse.json();
                                if (token) {
                                  apiClient.setToken(token);
                                }
                              }

                              await apiClient.changePassword(currentPassword, newPassword, confirmPassword);

                              toast.success('Senha alterada com sucesso!');
                              setShowPasswordModal(false);
                              setCurrentPassword('');
                              setNewPassword('');
                              setConfirmPassword('');
                              setNewPasswordFocused(false);
                            } catch (error: any) {
                              toast.error(error.message || 'Erro ao alterar senha. Verifique se a senha atual está correta.');
                            } finally {
                              setChangingPassword(false);
                            }
                          }}
                          disabled={changingPassword || !isPasswordFormValid}
                          className="bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {changingPassword ? 'Alterando...' : 'Alterar senha'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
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
                      <SunIcon className="h-5 w-5 text-zinc-950 dark:text-white" />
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
                      <MoonIcon className="h-5 w-5 text-zinc-950 dark:text-white" />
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
                    Pagamentos
                  </h1>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Gerencie seus pagamentos, recorrência e métodos de pagamento
                  </p>
                </div>

                {/* Current Subscription Status */}
                {loadingSubscription ? (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <div className="flex items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-950 dark:border-white"></div>
                    </div>
                  </div>
                ) : subscription ? (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-zinc-950 dark:text-white">
                            Plano Atual: {subscription.plan?.name?.toUpperCase() || 'Free'}
                          </h3>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                            {subscription.subscription_status === 'active'
                              ? 'Assinatura ativa'
                              : subscription.subscription_status === 'canceled'
                                ? 'Assinatura cancelada (acesso até o fim do período)'
                                : subscription.subscription_status || 'Status desconhecido'}
                          </p>
                        </div>
                      </div>

                      {subscription.subscription_current_period_end && (
                        <div className="mb-4">
                          <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            Próxima renovação: {new Date(subscription.subscription_current_period_end).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      )}

                      {/* Botão Gerenciar Pagamento (Portal Stripe) */}
                      <div className="mb-3">
                        <Button
                          onClick={async () => {
                            try {
                              const tokenResponse = await fetch('/api/auth/token');
                              if (tokenResponse.ok) {
                                const { token } = await tokenResponse.json();
                                if (token) {
                                  apiClient.setToken(token);
                                }
                              }
                              const response = await apiClient.getBillingPortalUrl();
                              if (response.url) {
                                window.location.href = response.url;
                              }
                            } catch (error: any) {
                              toast.error(error.message || 'Erro ao abrir portal de pagamento');
                            }
                          }}
                          className="w-full bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                        >
                          Gerenciar Pagamento
                        </Button>
                      </div>

                      {/* Botão Cancelar Assinatura - apenas se ativa */}
                      {subscription.subscription_status === 'active' && (
                        <Button
                          variant="outline"
                          onClick={() => setCancelSubscriptionModalOpen(true)}
                          className="w-full border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                        >
                          Cancelar Assinatura
                        </Button>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* CTA para usuários free: ver planos na própria aba */}
                {!loadingSubscription && (!subscription || subscription?.plan?.name === 'free') && (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 text-center">
                      <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-2">
                        Escolha seu plano
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                        Assine o Creator ou o Business e desbloqueie mais recursos e tokens.
                      </p>
                      <Button
                        onClick={() => setUpgradeModalOpen(true)}
                        className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                      >
                        <RocketLaunchIcon className="h-4 w-4 mr-2" />
                        Ver planos
                      </Button>
                    </div>
                  </div>
                )}

                {/* Modal de confirmação: cancelar assinatura */}
                <Dialog open={cancelSubscriptionModalOpen} onOpenChange={setCancelSubscriptionModalOpen}>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="text-xl font-semibold text-zinc-950 dark:text-white">
                        Cancelar assinatura
                      </DialogTitle>
                      <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400">
                        Tem certeza que deseja cancelar sua assinatura? Você manterá o acesso até o fim do período já pago.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setCancelSubscriptionModalOpen(false)}
                        disabled={cancelingSubscription}
                        className="w-full sm:w-auto"
                      >
                        Voltar
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={async () => {
                          try {
                            setCancelingSubscription(true);
                            const tokenResponse = await fetch('/api/auth/token');
                            if (tokenResponse.ok) {
                              const { token } = await tokenResponse.json();
                              if (token) apiClient.setToken(token);
                            }
                            await apiClient.cancelSubscription();
                            toast.success('Assinatura cancelada. Você manterá o acesso até o fim do período.');
                            setCancelSubscriptionModalOpen(false);
                            const subData = await apiClient.getSubscription();
                            setSubscription(subData);
                          } catch (error: any) {
                            toast.error(error?.message || 'Erro ao cancelar assinatura');
                          } finally {
                            setCancelingSubscription(false);
                          }
                        }}
                        disabled={cancelingSubscription}
                        className="w-full sm:w-auto"
                      >
                        {cancelingSubscription ? 'Cancelando...' : 'Sim, cancelar assinatura'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Modal de Upgrade (usado pelos botões do menu lateral e avatar) */}
                <Dialog
                  open={upgradeModalOpen}
                  onOpenChange={(open) => {
                    setUpgradeModalOpen(open);
                    // If opened via ?upgrade=1, remove param on close to avoid reopening
                    if (!open && activeTab === 'payment') {
                      router.replace('/settings?tab=payment', { scroll: false });
                    }
                  }}
                >
                  <DialogContent className="w-[95vw] sm:w-full max-w-5xl max-h-[85vh] overflow-hidden flex flex-col p-4 sm:p-6">
                    <DialogHeader className="mb-4 flex-shrink-0">
                      <DialogTitle className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-white">
                        Escolha seu plano
                      </DialogTitle>
                      <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                        Selecione o plano ideal para suas necessidades. O pagamento é processado de forma segura pelo Stripe.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto pr-2 -mr-2">
                      <PricingPlans currentPlan={subscription?.plan?.name || 'free'} />
                    </div>
                  </DialogContent>
                </Dialog>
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
                              Tokens Usados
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

                          {(getUsagePercentage() >= 100 || getTokenValue(tokenStats?.tokens?.remaining) <= 0) ? (
                            <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                              <p className="text-sm text-red-800 dark:text-red-200">
                                Limite de uso atingido. Procure o administrador da sua unidade ou organização.
                              </p>
                            </div>
                          ) : getUsagePercentage() > 90 ? (
                            <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                              <p className="text-sm text-red-800 dark:text-red-200">
                                ⚠️ Você está próximo do limite mensal. Considere fazer upgrade do seu plano.
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Usage History */}
                    <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                        <h3 className="text-lg font-semibold text-zinc-950 dark:text-white">
                          Histórico de Uso
                        </h3>

                        {/* Filters */}
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={filterMonth}
                            onChange={(e) => handleFilterMonthChange(e.target.value)}
                            className="px-3 py-1.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400"
                          >
                            <option value="">Todos os meses</option>
                            <option value="1">Janeiro</option>
                            <option value="2">Fevereiro</option>
                            <option value="3">Março</option>
                            <option value="4">Abril</option>
                            <option value="5">Maio</option>
                            <option value="6">Junho</option>
                            <option value="7">Julho</option>
                            <option value="8">Agosto</option>
                            <option value="9">Setembro</option>
                            <option value="10">Outubro</option>
                            <option value="11">Novembro</option>
                            <option value="12">Dezembro</option>
                          </select>
                          <select
                            value={filterYear}
                            onChange={(e) => handleFilterYearChange(e.target.value)}
                            className="px-3 py-1.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400"
                          >
                            <option value="">Todos os anos</option>
                            {Array.from({ length: new Date().getFullYear() - 2024 }, (_, i) => 2025 + i).map((year) => (
                              <option key={year} value={year.toString()}>{year}</option>
                            ))}
                          </select>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleClearFilters}
                            className="h-10 px-4 rounded-xl border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-bold text-xs uppercase tracking-wider"
                          >
                            Limpar
                          </Button>
                        </div>
                      </div>

                      {tokenHistory && tokenHistory.length > 0 ? (
                        <>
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
                                    <tr key={item?.id || index} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                                      <td className="px-4 py-3 text-sm text-zinc-950 dark:text-white whitespace-nowrap">
                                        {item?.created_at ? new Date(item.created_at).toLocaleString('pt-BR', {
                                          day: '2-digit',
                                          month: 'short',
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        }).replace('.', '') : '-'}
                                      </td>
                                      <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                                        {item?.model_name || item?.model || '-'}
                                      </td>
                                      <td className="px-4 py-3 text-sm text-zinc-950 dark:text-white text-right font-medium whitespace-nowrap">
                                        {getTokenValue(item?.total_tokens).toLocaleString()}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {/* Pagination */}
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                              Mostrando {((tokenPage - 1) * 40) + 1} - {Math.min(tokenPage * 40, tokenTotal)} de {tokenTotal} registros
                            </p>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setTokenPage(p => Math.max(1, p - 1))}
                                disabled={tokenPage <= 1}
                              >
                                Anterior
                              </Button>
                              <span className="text-sm text-zinc-600 dark:text-zinc-400 px-2">
                                Página {tokenPage} de {tokenTotalPages}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setTokenPage(p => Math.min(tokenTotalPages, p + 1))}
                                disabled={tokenPage >= tokenTotalPages}
                              >
                                Próxima
                              </Button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-6 text-center">
                          <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            {filterMonth || filterYear ? 'Nenhum registro encontrado para os filtros selecionados' : 'Nenhum histórico de uso ainda'}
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

            {activeTab === 'connectors' && (
              <ConnectorsTab />
            )}


            {activeTab === 'privacy' && (
              <PrivacyDashboard />
            )}

            {activeTab === 'audio' && (
              <SummaryPreferencesTab />
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}


'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import {
  BuildingOfficeIcon,
  BuildingStorefrontIcon,
  ArrowRightIcon,
  PlusIcon,
  CheckBadgeIcon,
  SparklesIcon,
  ArrowPathIcon as Loader2,
  IdentificationIcon,
  CalendarDaysIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { apiClient, OrganizationWithBranchesResponse } from '@/lib/apiClient';
import { toast } from 'sonner';

export default function DashboardOverview() {
  const [loading, setLoading] = useState(true);
  const [orgData, setOrgData] = useState<OrganizationWithBranchesResponse | null>(null);
  const [saudeStats, setSaudeStats] = useState<{ patients_total: number; appointments_today: number } | null>(null);
  const [agentsCount, setAgentsCount] = useState<number | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Sync token from httpOnly cookie so apiClient has it (avoids race with TokenSync on first load after login)
        const tokenRes = await fetch('/api/auth/token');
        if (tokenRes.ok) {
          const { token } = await tokenRes.json();
          if (token) apiClient.setToken(token);
        }
        const data = await apiClient.getMyOrganization();
        setOrgData(data);

        // Fetch saude stats if it's a saude org
        if (data?.vertical === 'saude') {
          try {
            const stats = await apiClient.getSaudeStats();
            setSaudeStats(stats);
          } catch {
            setSaudeStats({ patients_total: 0, appointments_today: 0 });
          }
        }

        // Fetch agents count for the organization (real data)
        if (data) {
          try {
            const agentsRes = await apiClient.get<{ items: unknown[]; total: number }>('/api/agents/organization?limit=1&offset=0');
            setAgentsCount(agentsRes?.total ?? 0);
          } catch {
            setAgentsCount(0);
          }
        }
      } catch (error: any) {
        // Only log to console if it's not the "expected" empty state error
        if (error?.message && !error.message.includes('Nenhuma organização')) {
          toast.error('Erro ao carregar dados do dashboard');
        }
        setOrgData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  // STATE 1: No Organization Created
  if (!orgData) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] max-w-2xl w-full min-w-0 mx-auto text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 px-4">
        <div className="p-6 bg-zinc-50 dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800">
          <BuildingOfficeIcon className="h-16 w-16 text-zinc-900 dark:text-white" />
        </div>
        <div className="space-y-3">
          <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Bem-vindo ao OrkestrAI</h1>
          <p className="text-lg text-zinc-500 dark:text-zinc-400">
            Para começar a gerenciar sua rede, é necessário primeiro cadastrar sua organização principal (Matriz).
          </p>
        </div>
        <Link href="/dashboard/organization">
          <Button size="lg" className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 rounded-lg shadow-sm group">
            Cadastrar Organização
            <ArrowRightIcon className="ml-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Button>
        </Link>
      </div>
    );
  }

  const hasBranches = orgData.branches && orgData.branches.length > 0;

  // STATE 2: Has Organization but No Branches
  if (!hasBranches) {
    return (
      <div className="space-y-8 w-full animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Dashboard do Gestor</h1>
            <p className="text-zinc-500 dark:text-zinc-400 mt-1">Olá! Sua organização já está configurada. Agora crie sua primeira unidade.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="col-span-1 md:col-span-2 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden rounded-2xl">
            <CardHeader className="bg-zinc-50/50 dark:bg-zinc-950/40 border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <CheckBadgeIcon className="h-5 w-5 text-zinc-900 dark:text-white" />
                <CardTitle className="text-base text-zinc-900 dark:text-white">Organização Matriz</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Nome Fantasia</p>
                  <p className="text-base font-semibold text-zinc-800 dark:text-zinc-100">{orgData.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">CNPJ</p>
                  <p className="text-base font-semibold text-zinc-800 dark:text-zinc-100">{orgData.cnpj}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Localização Principal</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                    <BuildingOfficeIcon className="h-3 w-3" />
                    {orgData.city} - {orgData.state}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed border-2 border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 flex flex-col items-center justify-center p-8 text-center space-y-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
            <div className="p-3 bg-white dark:bg-zinc-800 rounded-full border border-zinc-100 dark:border-zinc-700 shadow-sm text-zinc-400">
              <BuildingStorefrontIcon className="h-8 w-8" />
            </div>
            <div>
              <p className="font-semibold text-zinc-900 dark:text-white text-lg">Próximo Passo</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">Cadastre sua primeira clínica ou filial para iniciar as operações.</p>
            </div>
            <Link href="/dashboard/organization" className="w-full">
              <Button size="lg" className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 rounded-lg">
                <PlusIcon className="h-4 w-4 mr-2" />
                Cadastrar Unidade
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  // STATE 3: Full Dashboard (Org + Branches)
  return (
    <div className="space-y-10 animate-in fade-in duration-500 w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Dashboard Executivo</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1">Central de comando da sua rede hospitalar.</p>
        </div>
        <div className="flex flex-col items-start md:items-end">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 ml-1">Organização Ativa</p>
          <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
              <BuildingOfficeIcon className="h-4 w-4 text-zinc-900 dark:text-white" />
            </div>
            <span className="text-sm font-bold text-zinc-900 dark:text-white">{orgData.name}</span>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${orgData?.vertical === 'saude' ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-6`}>
        <Card className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm rounded-2xl group hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Unidades</p>
                <p className="text-4xl font-black mt-1 text-zinc-950 dark:text-white">{orgData.branches.length}</p>
              </div>
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-xl text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                <BuildingStorefrontIcon className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Rede Operacional</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm rounded-2xl group hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Agentes de IA</p>
                <p className="text-4xl font-black mt-1 text-zinc-950 dark:text-white">{agentsCount ?? 0}</p>
              </div>
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-xl text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                <SparklesIcon className="h-7 w-7" />
              </div>
            </div>
            <Link href="/dashboard/clinical-agents" className="mt-5 flex items-center gap-1 group/link">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider group-hover/link:text-zinc-900 dark:group-hover/link:text-white transition-colors">Gerenciar agentes</span>
              <ArrowRightIcon className="h-3 w-3 text-zinc-400 group-hover/link:translate-x-1 transition-transform" />
            </Link>
          </CardContent>
        </Card>

        {orgData?.vertical === 'saude' && (
          <Card className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm rounded-2xl group hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Total de Pacientes</p>
                  <p className="text-4xl font-black mt-1 text-zinc-950 dark:text-white">{saudeStats?.patients_total ?? 0}</p>
                </div>
                <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-xl text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                  <IdentificationIcon className="h-7 w-7" />
                </div>
              </div>
              <Link href="/dashboard/patients" className="mt-5 flex items-center gap-1 group/link">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider group-hover/link:text-zinc-900 dark:group-hover/link:text-white transition-colors">Gerenciar Pacientes</span>
                <ArrowRightIcon className="h-3 w-3 text-zinc-400 group-hover/link:translate-x-1 transition-transform" />
              </Link>
            </CardContent>
          </Card>
        )}

        {orgData?.vertical === 'saude' && (
          <Card className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm rounded-2xl group hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Atendimentos Hoje</p>
                  <p className="text-4xl font-black mt-1 text-zinc-950 dark:text-white">{saudeStats?.appointments_today ?? 0}</p>
                </div>
                <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-xl text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                  <CalendarDaysIcon className="h-7 w-7" />
                </div>
              </div>
              <Link href="/dashboard/schedule" className="mt-5 flex items-center gap-1 group/link">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider group-hover/link:text-zinc-900 dark:group-hover/link:text-white transition-colors">Ver Agenda</span>
                <ArrowRightIcon className="h-3 w-3 text-zinc-400 group-hover/link:translate-x-1 transition-transform" />
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Bottom Section: Units and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans flex items-center gap-2">
              <BuildingStorefrontIcon className="h-5 w-5 text-zinc-400" />
              Unidades Recentes
            </h2>
            <Link href="/dashboard/organization">
              <Button variant="ghost" className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-[10px] font-bold uppercase tracking-widest">
                Ver Tudo <ArrowRightIcon className="ml-1.5 h-3 w-3" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orgData.branches.slice(0, 4).map((branch) => (
              <Link key={branch.id} href={`/dashboard/organization/${branch.id}`}>
                <Card className="border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-950/30 transition-all cursor-pointer group rounded-xl">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1">
                      <h4 className="font-bold text-zinc-900 dark:text-zinc-100">{branch.name}</h4>
                      <p className="text-[10px] font-medium text-zinc-500 mt-0.5">{branch.city}, {branch.state}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/50">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500"></div>
                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-tighter">Ativo</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Ações</h2>
          </div>
          <Card className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl overflow-hidden shadow-xl">
            <CardContent className="p-6 space-y-4">
              <p className="text-sm font-medium leading-relaxed opacity-90">
                Expanda sua rede agora mesmo adicionando uma nova unidade operacional.
              </p>
              <Link href="/dashboard/organization">
                <Button size="lg" variant="outline" className="w-full rounded-lg border-zinc-200 dark:border-zinc-700">
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Nova Unidade
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { apiClient, UserResponse, CargoResponse } from '@/lib/apiClient';
import { toast } from 'sonner';
import { passwordSchema } from '@/lib/auth-schemas';
import {
    ArrowLeftIcon,
    UserIcon,
    EnvelopeIcon,
    ShieldCheckIcon,
    LockClosedIcon,
    BriefcaseIcon,
    ArrowPathIcon as Loader2,
    EyeIcon,
    EyeSlashIcon,
} from '@heroicons/react/24/outline';
import { PasswordRulesIndicator } from '@/components/auth-ui/PasswordRulesIndicator';

const ROLES = [
    { id: 'ADMIN', name: 'Administrador' },
    { id: 'PROFISSIONAL_SAUDE', name: 'Profissional de Saúde' },
    { id: 'ATENDENTE', name: 'Atendente' },
    { id: 'PACIENTE', name: 'Paciente' },
];

export default function EditUserPage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.userId as string;

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [user, setUser] = useState<UserResponse | null>(null);
    const [name, setName] = useState('');
    const [role, setRole] = useState<string>('PACIENTE');
    const [isActive, setIsActive] = useState(true);
    const [cargoId, setCargoId] = useState<string>('');
    const [newPassword, setNewPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [passwordFocused, setPasswordFocused] = useState(false);
    const [cargos, setCargos] = useState<CargoResponse[]>([]);
    const [loadingCargos, setLoadingCargos] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                setLoading(true);
                const data = await apiClient.getUserDetails(userId);
                setUser(data);
                setName(data.name);
                setRole(data.role ?? 'PACIENTE');
                setIsActive(data.is_active ?? true);
                setCargoId(data.cargo_id ?? '__none__');
            } catch (error: any) {
                toast.error(error.message || 'Usuário não encontrado');
                router.push('/dashboard/users');
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, [userId, router]);

    useEffect(() => {
        if (!user?.organization_id) return;
        const fetchCargos = async () => {
            try {
                setLoadingCargos(true);
                const list = await apiClient.getCargos(user.organization_id!);
                setCargos(list);
            } catch (error) {
                toast.error('Erro ao carregar cargos');
            } finally {
                setLoadingCargos(false);
            }
        };
        fetchCargos();
    }, [user?.organization_id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        if (newPassword && newPassword.trim()) {
            const pwdResult = passwordSchema.safeParse(newPassword.trim());
            if (!pwdResult.success) {
                const msg =
                    pwdResult.error.errors[0]?.message ??
                    pwdResult.error.message ??
                    'Verifique os requisitos da senha.';
                toast.error(msg);
                return;
            }
        }
        setSaving(true);
        try {
            const payload: Parameters<typeof apiClient.updateUserAdmin>[1] = {
                name,
                role,
                is_active: isActive,
                ...(cargoId && cargoId !== '__none__'
                    ? { cargo_id: cargoId }
                    : user.organization_id ? { clear_cargo: true } : {}),
            };
            if (newPassword.trim()) {
                payload.password = newPassword.trim();
            }
            await apiClient.updateUserAdmin(userId, payload);
            // Blur and close popover before redirect
            if (typeof document !== 'undefined') {
                (document.activeElement as HTMLElement)?.blur();
            }
            setPasswordFocused(false);
            setNewPassword('');
            router.push('/dashboard/users?updated=1');
        } catch (error: any) {
            toast.error(error.message || 'Erro ao atualizar usuário');
        } finally {
            setSaving(false);
        }
    };

    if (loading || !user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="h-10 w-10 animate-spin text-zinc-400 mb-4" />
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">Carregando...</p>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto pb-20 space-y-8 animate-in fade-in duration-300">
            <div className="flex items-center gap-6">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => router.push('/dashboard/users')}
                    className="h-12 w-12 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Editar Usuário</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">Alterando dados de {user.name}</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
                    <CardHeader className="bg-zinc-50/50 dark:bg-zinc-950/40 p-10 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
                                <UserIcon className="h-7 w-7" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">Editar Usuário</CardTitle>
                                <CardDescription className="text-zinc-500 dark:text-zinc-400">Altere nome, papel e status de acesso.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-10 space-y-8">
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-zinc-950 dark:bg-zinc-100 text-[10px] font-black text-white dark:text-zinc-950">01</span>
                                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest">Identificação</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                                        <UserIcon className="h-3 w-3" />
                                        Nome Completo
                                    </Label>
                                    <Input
                                        id="name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        maxLength={100}
                                        className="h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                                        <EnvelopeIcon className="h-3 w-3" />
                                        E-mail (somente leitura)
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={user.email}
                                        readOnly
                                        disabled
                                        className="h-12 bg-zinc-100 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold text-zinc-500 dark:text-zinc-400 cursor-not-allowed"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 pt-6 border-t border-zinc-100 dark:border-zinc-800">
                            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-zinc-950 dark:bg-zinc-100 text-[10px] font-black text-white dark:text-zinc-950">02</span>
                                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest">Papel e Status</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                                        <ShieldCheckIcon className="h-3 w-3" />
                                        Papel (Nível de Acesso)
                                    </Label>
                                    <Select value={role} onValueChange={setRole}>
                                        <SelectTrigger className="h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-zinc-100 dark:border-zinc-800">
                                            {ROLES.map((r) => (
                                                <SelectItem key={r.id} value={r.id} className="font-bold py-3">
                                                    {r.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center justify-between p-6 bg-zinc-50/50 dark:bg-zinc-950/50 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                                    <div className="space-y-1">
                                        <Label className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-tight">Status do Acesso</Label>
                                        <p className="text-[10px] text-zinc-500 font-medium">Define se o usuário pode ou não realizar login no sistema.</p>
                                    </div>
                                    <Switch
                                        checked={isActive}
                                        onCheckedChange={setIsActive}
                                        className="data-[state=checked]:bg-zinc-950"
                                    />
                                </div>
                                {user.organization_id && (
                                    <div className="space-y-2 md:col-span-2">
                                        <Label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                                            <BriefcaseIcon className="h-3 w-3" />
                                            Cargo
                                        </Label>
                                        <Select value={cargoId || '__none__'} onValueChange={setCargoId}>
                                            <SelectTrigger className="h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold">
                                                <SelectValue placeholder={loadingCargos ? 'Carregando...' : 'Selecione o cargo'} />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl border-zinc-100 dark:border-zinc-800">
                                                <SelectItem value="__none__" className="font-bold py-3">Nenhum</SelectItem>
                                                {cargos.map((c) => (
                                                    <SelectItem key={c.id} value={c.id} className="font-bold py-3">
                                                        {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-6 pt-6 border-t border-zinc-100 dark:border-zinc-800">
                            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-zinc-950 dark:bg-zinc-100 text-[10px] font-black text-white dark:text-zinc-950">03</span>
                                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest">Alterar Senha (apenas admin)</h3>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="newPassword" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                                    <LockClosedIcon className="h-3 w-3" />
                                    Nova senha
                                </Label>
                                <PasswordRulesIndicator password={newPassword} isFocused={passwordFocused}>
                                    <div className="relative">
                                        <Input
                                            id="newPassword"
                                            type={showPassword ? 'text' : 'password'}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            onFocus={() => setPasswordFocused(true)}
                                            onBlur={() => setPasswordFocused(false)}
                                            placeholder="Deixe em branco para não alterar"
                                            autoComplete="new-password"
                                            className="h-12 pr-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                        >
                                            {showPassword ? (
                                                <EyeSlashIcon className="h-5 w-5" />
                                            ) : (
                                                <EyeIcon className="h-5 w-5" />
                                            )}
                                        </Button>
                                    </div>
                                </PasswordRulesIndicator>
                                <p className="text-[10px] text-zinc-500 font-medium">Apenas administradores podem alterar a senha de outros usuários.</p>
                            </div>
                        </div>
                    </CardContent>

                    <CardFooter className="p-10 bg-zinc-50/30 dark:bg-zinc-950/20 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-4">
                        <Link href="/dashboard/users">
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-12 px-8 rounded-xl font-black text-xs uppercase tracking-widest text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                                Cancelar
                            </Button>
                        </Link>
                        <Button
                            type="submit"
                            disabled={saving}
                            className="h-12 px-10 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl shadow-lg font-black text-xs uppercase tracking-wider"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Salvando...
                                </>
                            ) : (
                                'Salvar Alterações'
                            )}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}

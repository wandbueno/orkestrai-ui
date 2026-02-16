'use client';

import { Button } from '@/components/ui/button';
import React from 'react';
import Link from 'next/link';
import { signUp } from '@/utils/auth-helpers/server';
import { handleRequest } from '@/utils/auth-helpers/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { signUpSchema } from '@/lib/auth-schemas';
import { Input } from '../ui/input';
import { PasswordRulesIndicator } from './PasswordRulesIndicator';

// Define prop type with allowEmail boolean
interface SignUpProps {
  allowEmail: boolean;
  redirectMethod: string;
}

export default function SignUp({ allowEmail, redirectMethod }: SignUpProps) {
  const routerHook = useRouter();
  const router = redirectMethod === 'client' ? routerHook : null;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [formValues, setFormValues] = useState({
    name: '',
    email: '',
    password: '',
    passwordConfirm: ''
  });

  const isFormValid =
    formValues.name.trim().length >= 2 &&
    formValues.email.trim().length > 0 &&
    formValues.password.length >= 8 &&
    formValues.passwordConfirm.length > 0 &&
    formValues.password === formValues.passwordConfirm &&
    consentGiven;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const result = signUpSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      passwordConfirm: formData.get('passwordConfirm'),
      consent: formData.get('consent')
    });

    if (!result.success) {
      const msg =
        result.error.errors[0]?.message ??
        result.error.message ??
        'Verifique os dados e tente novamente.';
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    await handleRequest(e, signUp, router);
    setIsSubmitting(false);
  };

  return (
    <div className="mb-8">
      <form
        noValidate
        className="mb-4"
        onSubmit={(e) => handleSubmit(e)}
        onInput={(e) => {
          const form = e.currentTarget;
          const fd = new FormData(form);
          setFormValues({
            name: String(fd.get('name') ?? '').trim(),
            email: String(fd.get('email') ?? '').trim(),
            password: String(fd.get('password') ?? ''),
            passwordConfirm: String(fd.get('passwordConfirm') ?? '')
          });
        }}
      >
        <div className="grid gap-2">
          <div className="grid gap-1">
            <label className="text-zinc-950 dark:text-white" htmlFor="name">
              Nome
            </label>
            <Input
              className="mr-2.5 mb-2 h-full min-h-[44px] w-full px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
              id="name"
              placeholder="Seu nome"
              type="text"
              name="name"
              autoComplete="name"
            />
            <label className="text-zinc-950 dark:text-white" htmlFor="email">
              Email
            </label>
            <Input
              className="mr-2.5 mb-2 h-full min-h-[44px] w-full px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
              id="email"
              placeholder="seu@email.com"
              type="email"
              name="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect="off"
            />
            <label
              className="text-zinc-950 mt-2 dark:text-white"
              htmlFor="password"
            >
              Senha
            </label>
            <PasswordRulesIndicator password={formValues.password} isFocused={passwordFocused}>
              <div className="relative">
                <Input
                  id="password"
                  placeholder="Sua senha"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  className="mr-2.5 mb-2 h-full min-h-[44px] w-full pr-12 px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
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
            <label
              className="text-zinc-950 mt-2 dark:text-white"
              htmlFor="passwordConfirm"
            >
              Confirmar Senha
            </label>
            <div className="relative">
              <Input
                id="passwordConfirm"
                placeholder="Confirme sua senha"
                type={showPasswordConfirm ? 'text' : 'password'}
                name="passwordConfirm"
                autoComplete="new-password"
                className="mr-2.5 mb-2 h-full min-h-[44px] w-full pr-12 px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                aria-label={
                  showPasswordConfirm ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'
                }
              >
                {showPasswordConfirm ? (
                  <EyeSlashIcon className="h-5 w-5" />
                ) : (
                  <EyeIcon className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
          <div className="flex items-start space-x-2 mt-4">
            <input
              type="checkbox"
              id="consent"
              name="consent"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-zinc-600"
            />
            <label
              htmlFor="consent"
              className="text-xs text-muted-foreground leading-tight cursor-pointer"
            >
              Li e concordo com os{' '}
              <Link href="/terms" className="underline hover:text-primary" target="_blank" rel="noopener noreferrer">
                Termos de Serviço
              </Link>
              ,{' '}
              <Link href="/privacy" className="underline hover:text-primary" target="_blank" rel="noopener noreferrer">
                Política de Privacidade
              </Link>
              {' '}e com o processamento dos meus dados pessoais para fins de fornecimento do serviço.
            </label>
          </div>
          <Button
            type="submit"
            disabled={isSubmitting || !isFormValid}
            className="mt-2 flex h-[unset] w-full items-center justify-center rounded-lg px-4 py-4 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <svg
                aria-hidden="true"
                role="status"
                className="mr-2 inline h-4 w-4 animate-spin text-zinc-200 duration-500 dark:text-zinc-950"
                viewBox="0 0 100 101"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                  fill="currentColor"
                ></path>
                <path
                  d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                  fill="white"
                ></path>
              </svg>
            ) : (
              'Criar Conta'
            )}
          </Button>
        </div>
      </form>
      <div className="flex flex-col sm:flex-row gap-2 mt-4">
        <Button variant="outline" asChild className="flex-1 rounded-lg">
          <Link
            href="/signin/forgot_password"
            className="font-medium text-zinc-950 dark:text-white text-sm"
          >
            Esqueceu sua senha?
          </Link>
        </Button>
        <Button variant="outline" asChild className="flex-1 rounded-lg">
          <Link
            href="/signin"
            className="font-medium text-zinc-950 dark:text-white text-sm"
          >
            Já tem uma conta? Entrar
          </Link>
        </Button>
      </div>
    </div>
  );
}

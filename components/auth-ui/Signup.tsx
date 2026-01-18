'use client';

import { Button } from '@/components/ui/button';
import React from 'react';
import Link from 'next/link';
import { signUp } from '@/utils/auth-helpers/server';
import { handleRequest } from '@/utils/auth-helpers/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Input } from '../ui/input';

// Define prop type with allowEmail boolean
interface SignUpProps {
  allowEmail: boolean;
  redirectMethod: string;
  invitationCode: string;  // Invitation code (optional if requireInvitationCode is false)
  requireInvitationCode?: boolean;  // Whether invitation code is required
}

export default function SignUp({ allowEmail, redirectMethod, invitationCode, requireInvitationCode = true }: SignUpProps) {
  const routerHook = useRouter();
  const router = redirectMethod === 'client' ? routerHook : null;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    setIsSubmitting(true); // Disable the button while the request is being handled
    await handleRequest(e, signUp, router);
    setIsSubmitting(false);
  };

  return (
    <div className="mb-8">
      <form
        noValidate={true}
        className="mb-4"
        onSubmit={(e) => handleSubmit(e)}
      >
        {/* Hidden invitation code field (only if provided) */}
        {invitationCode && (
          <input
            type="hidden"
            name="invitationCode"
            value={invitationCode}
          />
        )}
        {/* Optional invitation code input field (if required but not provided via URL) */}
        {requireInvitationCode && !invitationCode && (
          <div className="grid gap-1">
            <label className="text-zinc-950 dark:text-white" htmlFor="invitationCode">
              Código de Convite
            </label>
            <Input
              className="mr-2.5 mb-2 h-full min-h-[44px] w-full px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
              id="invitationCode"
              placeholder="Digite seu código de convite"
              type="text"
              name="invitationCode"
              autoComplete="off"
              required
            />
          </div>
        )}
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
              required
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
              required
            />
            <label
              className="text-zinc-950 mt-2 dark:text-white"
              htmlFor="password"
            >
              Senha
            </label>
            <Input
              id="password"
              placeholder="Sua senha"
              type="password"
              name="password"
              autoComplete="new-password"
              className="mr-2.5 mb-2 h-full min-h-[44px] w-full px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
              required
            />
            <label
              className="text-zinc-950 mt-2 dark:text-white"
              htmlFor="passwordConfirm"
            >
              Confirmar Senha
            </label>
            <Input
              id="passwordConfirm"
              placeholder="Confirme sua senha"
              type="password"
              name="passwordConfirm"
              autoComplete="new-password"
              className="mr-2.5 mb-2 h-full min-h-[44px] w-full px-4 py-3 focus:outline-0 dark:placeholder:text-zinc-400"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={isSubmitting || !consentGiven}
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
          <p className="text-xs text-center text-muted-foreground mt-4">
            Ao criar uma conta, você concorda com nossos{' '}
            <Link href="/terms" className="underline hover:text-primary">
              Termos de Serviço
            </Link>{' '}
            e{' '}
            <Link href="/privacy" className="underline hover:text-primary">
              Política de Privacidade
            </Link>
            .
          </p>
          <div className="flex items-start space-x-2 mt-4">
            <input
              type="checkbox"
              id="consent"
              name="consent"
              required
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <label
              htmlFor="consent"
              className="text-xs text-muted-foreground leading-tight cursor-pointer"
            >
              Concordo com o processamento dos meus dados pessoais conforme descrito na Política de Privacidade, para fins de fornecimento do serviço.
            </label>
          </div>
        </div>
      </form>
      <p>
        <Link
          href="/signin/forgot_password"
          className="font-medium text-zinc-950 dark:text-white text-sm"
        >
          Esqueceu sua senha?
        </Link>
      </p>
      <p className="font-medium text-sm dark:text-white">
        <Link
          href="/signin"
          className="font-medium text-sm dark:text-white"
        >
          Já tem uma conta?
        </Link>
      </p>
    </div>
  );
}

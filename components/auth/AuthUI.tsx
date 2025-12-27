'use client';

import PasswordSignIn from '@/components/auth-ui/PasswordSignIn';
import EmailSignIn from '@/components/auth-ui/EmailSignIn';
import Separator from '@/components/auth-ui/Separator';
import OauthSignIn from '@/components/auth-ui/OauthSignIn';
import ForgotPassword from '@/components/auth-ui/ForgotPassword';
import UpdatePassword from '@/components/auth-ui/UpdatePassword';
import SignUp from '@/components/auth-ui/Signup';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function AuthUI(props: any) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get error/status messages from URL params
  const error = props.error || searchParams?.get('error');
  const errorDescription = props.errorDescription || searchParams?.get('error_description');
  const status = props.status || searchParams?.get('status');
  const statusDescription = props.statusDescription || searchParams?.get('status_description');

  // Clear URL params after displaying message
  useEffect(() => {
    if (error || status) {
      const timer = setTimeout(() => {
        const newParams = new URLSearchParams(searchParams?.toString());
        newParams.delete('error');
        newParams.delete('error_description');
        newParams.delete('status');
        newParams.delete('status_description');
        const newUrl = `${window.location.pathname}${newParams.toString() ? '?' + newParams.toString() : ''}`;
        router.replace(newUrl);
      }, 5000); // Clear after 5 seconds
      return () => clearTimeout(timer);
    }
  }, [error, status, searchParams, router]);

  return (
    <div className="my-auto mb-auto mt-8 flex flex-col md:mt-[70px] md:max-w-full lg:mt-[130px] lg:max-w-[420px]">
      {/* Error Message */}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>
            <strong>{error}</strong>
            {errorDescription && <p className="mt-1 text-sm">{errorDescription}</p>}
          </AlertDescription>
        </Alert>
      )}

      {/* Status Message */}
      {status && (
        <Alert className="mb-4 bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-200">
          <AlertDescription>
            <strong>{status}</strong>
            {statusDescription && <p className="mt-1 text-sm">{statusDescription}</p>}
          </AlertDescription>
        </Alert>
      )}

      <p className="text-[32px] font-bold text-zinc-950 dark:text-white">
        {props.viewProp === 'signup'
          ? 'Sign Up'
          : props.viewProp === 'forgot_password'
            ? 'Forgot Password'
            : props.viewProp === 'update_password'
              ? 'Update Password'
              : props.viewProp === 'email_signin'
                ? 'Email Sign In'
                : 'Sign In'}
      </p>
      <p className="mb-2.5 mt-2.5 font-normal text-zinc-950 dark:text-zinc-400">
        {props.viewProp === 'signup'
          ? 'Enter your email and password to sign up!'
          : props.viewProp === 'forgot_password'
            ? 'Enter your email to get a passoword reset link!'
            : props.viewProp === 'update_password'
              ? 'Choose a new password for your account!'
              : props.viewProp === 'email_signin'
                ? 'Enter your email to get a magic link!'
                : 'Enter your email and password to sign in!'}
      </p>
      {props.viewProp !== 'update_password' &&
        props.viewProp !== 'signup' &&
        props.allowOauth && (
          <>
            {/* <OauthSignIn />
            <Separator /> */}
          </>
        )}
      {props.viewProp === 'password_signin' && (
        <PasswordSignIn
          allowEmail={props.allowEmail}
          redirectMethod={props.redirectMethod}
        />
      )}
      {props.viewProp === 'email_signin' && (
        <EmailSignIn
          allowPassword={props.allowPassword}
          redirectMethod={props.redirectMethod}
          disableButton={props.disableButton}
        />
      )}
      {props.viewProp === 'forgot_password' && (
        <ForgotPassword
          allowEmail={props.allowEmail}
          redirectMethod={props.redirectMethod}
          disableButton={props.disableButton}
        />
      )}
      {props.viewProp === 'update_password' && (
        <UpdatePassword redirectMethod={props.redirectMethod} />
      )}
      {props.viewProp === 'signup' && (
        <SignUp
          allowEmail={props.allowEmail}
          redirectMethod={props.redirectMethod}
          invitationCode={props.invitationCode}
        />
      )}
    </div>
  );
}

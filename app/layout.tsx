import { PropsWithChildren } from 'react';
import '@/styles/globals.css';
import { ThemeProvider } from './theme-provider';

import { ModelProvider } from '@/contexts/ModelContext';
import { CookieBanner } from '@/components/lgpd/CookieBanner';
import TokenSync from '@/components/auth/TokenSync';
import { Toaster } from '@/components/ui/sonner';

export const dynamic = 'force-dynamic';

export default function RootLayout({
  // Layouts must accept a children prop.
  // This will be populated with nested layouts or pages
  children
}: PropsWithChildren) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>OrkestrAI</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* <!--  Social tags   --> */}
        <meta
          name="keywords"
          content="Inteligência Artificial, Agentes de IA, Sinfonia de Agentes, OrkestrAI, Produtos Digitais, Infoprodutos, Lançamentos, Consultorias, Treinamentos, Cursos, Webinars, Masterclasses, Coaching, Assinaturas, Produtos Digitais, Infoprodutos, Lançamentos, Consultorias, Treinamentos, Cursos, Webinars, Masterclasses, Coaching, Assinaturas"
        />
        <meta name="description" content="OrkestrAI é uma plataforma de inteligência artificial que permite criar agentes de IA personalizados para atender às suas necessidades." />
        {/* <!-- Schema.org markup for Google+ --> */}
        <meta itemProp="name" content="OrkestrAI - Sua Sinfonia de Agentes de IA" />
        <meta
          itemProp="description"
          content="OrkestrAI é uma plataforma de inteligência artificial que permite criar agentes de IA personalizados para atender às suas necessidades."
        />
        <meta
          itemProp="image"
          content=""
        />
        {/* <!-- Twitter Card data --> */}
        <meta name="twitter:card" content="product" />
        <meta
          name="twitter:title"
          content="OrkestrAI - Sua Sinfonia de Agentes de IA"
        />
        <meta
          name="twitter:description"
          content="OrkestrAI é uma plataforma de inteligência artificial que permite criar agentes de IA personalizados para atender às suas necessidades."
        />
        <meta
          name="twitter:image"
          content=""
        />
        {/* <!-- Open Graph data --> */}
        <meta
          property="og:title"
          content="OrkestrAI - Sua Sinfonia de Agentes de IA"
        />
        <meta property="og:type" content="product" />
        <meta property="og:url" content="" />
        <meta
          property="og:image"
          content=""
        />
        <meta
          property="og:description"
          content="OrkestrAI é uma plataforma de inteligência artificial que permite criar agentes de IA personalizados para atender às suas necessidades."
        />
        <meta
          property="og:site_name"
          content="OrkestrAI - Sua Sinfonia de Agentes de IA"
        />
        {process.env.NEXT_PUBLIC_SITE_URL && (
          <link rel="canonical" href={process.env.NEXT_PUBLIC_SITE_URL} />
        )}
        <link rel="icon" href="/img/favicon.ico" />
      </head>
      <body id={'root'} className="loading">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ModelProvider>
            <TokenSync />
            <main id="skip">{children}</main>
            <CookieBanner />
            <Toaster />
          </ModelProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

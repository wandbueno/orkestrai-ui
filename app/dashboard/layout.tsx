import { getUser } from '@/utils/auth/queries';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import DashboardLayout from '@/components/layout';
import { dashboardRoutes } from '@/components/routes';
import { shouldShowDashboardSidebar } from '@/lib/roles';

export default async function DashboardRootLayout({
    children
}: {
    children: React.ReactNode;
}) {
    // Check if token exists first
    const cookieStore = await cookies();
    const authToken = cookieStore.get('auth_token')?.value;

    if (!authToken) {
        redirect('/signin');
    }

    // Get user
    const user = await getUser();

    // Only professionals (ADMIN, PROFISSIONAL_SAUDE, ATENDENTE) can access dashboard
    if (!user || !shouldShowDashboardSidebar(user.role)) {
        redirect('/ai-chat');
    }

    const userDetails = {
        id: user.id,
        name: user.name,
        email: user.email,
        is_active: user.is_active,
        role: user.role,
        avatar_url: user.avatar_url || null,
        preferences: user.preferences || {},
    };

    return (
        <DashboardLayout
            user={user}
            userDetails={userDetails}
            title="Dashboard Administrativo"
            description="Painel de controle e gerenciamento da plataforma."
            customRoutes={dashboardRoutes}
        >
            {children}
        </DashboardLayout>
    );
}

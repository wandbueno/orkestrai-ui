import OrgRequiredGuard from '@/components/dashboard/OrgRequiredGuard';
import UserManagement from '@/components/admin/UserManagement';

export default function DashboardUsersPage() {
    return (
        <OrgRequiredGuard featureLabel="gerenciar usuários">
            <UserManagement />
        </OrgRequiredGuard>
    );
}

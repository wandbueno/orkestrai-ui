import OrgRequiredGuard from '@/components/dashboard/OrgRequiredGuard';
import ScheduleManagement from '@/components/healthcare/ScheduleManagement';

export default function DashboardSchedulePage() {
    return (
        <OrgRequiredGuard featureLabel="gerenciar a agenda">
            <ScheduleManagement />
        </OrgRequiredGuard>
    );
}

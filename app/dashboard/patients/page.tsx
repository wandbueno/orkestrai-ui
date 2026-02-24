import OrgRequiredGuard from '@/components/dashboard/OrgRequiredGuard';
import PatientManagement from '@/components/healthcare/PatientManagement';

export default function DashboardPatientsPage() {
    return (
        <OrgRequiredGuard featureLabel="gerenciar pacientes">
            <PatientManagement />
        </OrgRequiredGuard>
    );
}

'use client';

import { Suspense, useContext, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserDetailsContext } from '@/contexts/layout';
import { canCreateAppointments } from '@/lib/roles';
import AppointmentSchedulePage from '@/components/healthcare/AppointmentSchedulePage';

export default function NewAppointmentPage() {
    const router = useRouter();
    const userDetails = useContext(UserDetailsContext);
    const canCreate = canCreateAppointments(userDetails?.role);

    useEffect(() => {
        if (userDetails && !canCreate) {
            router.replace('/dashboard/schedule');
        }
    }, [userDetails, canCreate, router]);

    if (userDetails && !canCreate) {
        return (
            <div className="flex justify-center py-20">
                <div className="h-10 w-10 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
            </div>
        );
    }

    return (
        <Suspense fallback={
            <div className="flex justify-center py-20">
                <div className="h-10 w-10 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
            </div>
        }>
            <AppointmentSchedulePage />
        </Suspense>
    );
}

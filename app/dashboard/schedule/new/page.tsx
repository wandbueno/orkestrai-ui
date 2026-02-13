'use client';

import { Suspense } from 'react';
import AppointmentSchedulePage from '@/components/healthcare/AppointmentSchedulePage';

export default function NewAppointmentPage() {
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

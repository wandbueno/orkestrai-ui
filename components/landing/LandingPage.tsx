import LandingNavbar from './LandingNavbar';
import LandingHero from './LandingHero';
import LandingFeatures from './LandingFeatures';
import LandingPricing from './LandingPricing';
import LandingFooter from './LandingFooter';
import { getUser } from '@/utils/auth/queries';

export default async function LandingPage() {
    const user = await getUser();

    return (
        <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white font-sans selection:bg-purple-500/30 overflow-x-hidden">
            <LandingNavbar user={user} />
            <main>
                <LandingHero />
                <LandingFeatures />
                <LandingPricing />
            </main>
            <LandingFooter />
        </div>
    );
}

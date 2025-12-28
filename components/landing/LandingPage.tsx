import LandingNavbar from './LandingNavbar';
import LandingHero from './LandingHero';
import LandingFeatures from './LandingFeatures';
import LandingPricing from './LandingPricing';
import LandingFooter from './LandingFooter';
import { getUser } from '@/utils/auth/queries';

export default async function LandingPage() {
    const user = await getUser();

    return (
        <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/30">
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

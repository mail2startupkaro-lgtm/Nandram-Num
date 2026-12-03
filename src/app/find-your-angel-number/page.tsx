import { AngelCalculator } from '@/components/angel/angel-calculator';
import { Bi } from '@/components/i18n/bi';
import { ServiceLanding, serviceMetadata } from '@/components/services/service-landing';

export const metadata = serviceMetadata('find-your-angel-number');
export const revalidate = 300;

export default function FindYourAngelNumberPage() {
  return (
    <ServiceLanding slug="find-your-angel-number">
      <section id="free-angel-finder" aria-labelledby="faf-h" className="scroll-mt-24 space-y-4">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            <Bi en="Free · instant · no sign-up" hi="मुफ़्त · तुरंत · बिना साइन-अप" />
          </p>
          <h2 id="faf-h" className="font-cinzel text-2xl font-bold sm:text-3xl">
            <Bi en="Find Your Personal Angel Numbers Free" hi="अपना व्यक्तिगत एंजेल नंबर मुफ़्त जानें" />
          </h2>
          <p className="mx-auto mt-1 max-w-2xl text-muted-foreground">
            <Bi
              en="Enter your date of birth to discover your Life Path, Mulank, Birthday & Personal Year angel numbers — or check any repeating number you keep seeing."
              hi="अपनी जन्म तिथि डालकर अपने जीवन-पथ, मूलांक, जन्मदिन और व्यक्तिगत वर्ष के एंजेल नंबर देखें — या बार-बार दिखने वाले अंक की संगति जाँचें।"
            />
          </p>
        </div>
        <AngelCalculator />
      </section>
    </ServiceLanding>
  );
}

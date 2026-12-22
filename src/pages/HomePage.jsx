import HeroSection from '../sections/home/HeroSection.jsx';
import DesignSection from '../sections/home/DesignSection.jsx';
import SpecificationSection from '../sections/home/SpecificationSection.jsx';
import AtelierSection from '../sections/home/AtelierSection.jsx';
import ViewingSection from '../sections/home/ViewingSection.jsx';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <DesignSection />
      <SpecificationSection />
      <AtelierSection />
      <ViewingSection />
    </>
  );
}

import HeroVideo from "../components/home/HeroVideo";
import CategoryGrid from "../components/home/CategoryGrid";
import FeaturedSection from "../components/home/FeaturedSection";
import StepsSection from "../components/home/StepsSection";
import BranchesSection from "../components/home/BranchesSection";
import FaqSection from "../components/home/FaqSection";

function HomePage() {
  return (
    <>
      <HeroVideo />
      <CategoryGrid />
      <FeaturedSection />
      <StepsSection />
      <BranchesSection />
      <FaqSection />
    </>
  );
}

export default HomePage;

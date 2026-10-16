import BranchesSection from "../components/home/BranchesSection";
import CategoryGrid from "../components/home/CategoryGrid";
import CombosShowcase from "../components/combo/CombosShowcase";
import FaqSection from "../components/home/FaqSection";
import FeaturedSection from "../components/home/FeaturedSection";
import HeroVideo from "../components/home/HeroVideo";
import PromotionsShowcase from "../components/home/PromotionsShowcase";
import StepsSection from "../components/home/StepsSection";

function HomePage() {
  return (
    <>
      <HeroVideo />
      <PromotionsShowcase />
      <CombosShowcase />
      <CategoryGrid />
      <FeaturedSection />
      <StepsSection />
      <BranchesSection />
      <FaqSection />
    </>
  );
}

export default HomePage;

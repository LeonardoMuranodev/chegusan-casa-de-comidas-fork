import AboutCta from "../components/about/AboutCta";
import AboutHero from "../components/about/AboutHero";
import AboutIdeas from "../components/about/AboutIdeas";
import AboutTeam from "../components/about/AboutTeam";
import AboutValues from "../components/about/AboutValues";

function AboutPage() {
  return (
    <>
      <AboutHero />
      <AboutTeam />
      <AboutValues />
      <AboutIdeas />
      <AboutCta />
    </>
  );
}

export default AboutPage;

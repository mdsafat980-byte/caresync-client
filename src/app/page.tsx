import { AiCta } from "@/components/home/ai-cta";
import { DepartmentsSection } from "@/components/home/departments-section";
import { FeaturedSpecialists } from "@/components/home/featured-specialists";
import { Hero } from "@/components/home/hero";
import { TrustSection } from "@/components/home/trust-section";
import { WorkflowSection } from "@/components/home/workflow-section";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedSpecialists />
      <DepartmentsSection />
      <WorkflowSection />
      <TrustSection />
      <AiCta />
    </>
  );
}

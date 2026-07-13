import { Navbar } from "@/components/marketing/navbar";
import { Hero } from "@/components/marketing/hero";
import { Pipeline } from "@/components/marketing/pipeline";
import { Features } from "@/components/marketing/features";
import { Cta } from "@/components/marketing/cta";
import { Footer } from "@/components/marketing/footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Pipeline />
        <Features />
        <Cta />
      </main>
      <Footer />
    </>
  );
}

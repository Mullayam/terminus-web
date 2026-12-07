import { About } from "@/features/landing/About";
// import { Cta } from "@/features/landing/Cta";
import { DemoGallery } from "@/features/landing/DemoGallery";
import { FAQ } from "@/features/landing/FAQ";
import { Features } from "@/features/landing/Features";
import { Footer } from "@/features/landing/Footer";
import { Hero } from "@/features/landing/Hero";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { Navbar } from "@/features/landing/Navbar";
import { Newsletter } from "@/features/landing/Newsletter";
// import { Pricing } from "@/features/landing/Pricing";
import { ProductShowcase } from "@/features/landing/ProductShowcase";
import { ScrollToTop } from "@/features/landing/ScrollToTop";
// import { Services } from "@/features/landing/Services";
// import { Sponsors } from "@/features/landing/Sponsors";
// import { Team } from "@/features/landing/Team";
// import { Testimonials } from "@/features/landing/Testimonials";
import "./App.css";

function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <Features />
      <ProductShowcase />
      <DemoGallery />
      <HowItWorks />
      {/* <Sponsors /> */}
      <About />
      {/* <Services /> */}
      {/* <Cta /> */}
      {/* <Testimonials /> */}
      {/* <Team /> */}
      {/* <Pricing /> */}
      <Newsletter />
      <FAQ />
      <Footer />
      <ScrollToTop />
    </>
  );
}

export default App;

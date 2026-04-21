import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export default function Contact() {
  return (
    <section className="py-32 md:py-48 bg-primary relative overflow-hidden">
      {/* Dark noise overlay */}
      <div className="absolute inset-0 bg-black/10 mix-blend-overlay pointer-events-none" />
      
      <div className="container mx-auto px-6 md:px-12 relative z-10 text-center">
        <h2 className="text-5xl md:text-7xl lg:text-8xl font-display font-bold text-primary-foreground mb-8 tracking-tight max-w-5xl mx-auto leading-none">
          Ready to build something unforgettable?
        </h2>
        
        <p className="text-xl md:text-2xl text-primary-foreground/80 mb-12 max-w-2xl mx-auto font-medium">
          We're currently accepting new projects for Q3. Let's discuss your vision.
        </p>
        
        <Button size="lg" className="bg-background text-foreground hover:bg-background/90 rounded-none text-lg font-bold uppercase tracking-widest px-12 py-8 group border border-transparent hover:border-foreground/20">
          Start the conversation
          <ArrowRight className="ml-3 w-5 h-5 group-hover:translate-x-2 transition-transform" />
        </Button>
      </div>
    </section>
  );
}

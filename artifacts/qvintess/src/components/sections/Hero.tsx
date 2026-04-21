import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Hero() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Background Image/Abstract */}
      <div className="absolute inset-0 z-0 opacity-40">
        <img 
          src="/images/hero-abstract.png" 
          alt="Abstract glass rendering" 
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-background/50" />
      </div>

      <div className="container mx-auto px-6 md:px-12 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="col-span-1 lg:col-span-8 flex flex-col items-start gap-8">
          <div className="inline-block border border-primary/30 bg-primary/5 px-4 py-2 text-xs font-mono text-primary tracking-widest uppercase">
            Creative Consultancy
          </div>
          
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-display font-bold leading-[1.05] tracking-tight">
            Design that <br />
            <span className="text-primary italic font-light pr-4">demands</span> <br />
            attention.
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-xl font-light leading-relaxed">
            We build premium digital experiences, brand identities, and product interfaces for visionaries who refuse to blend in.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-4 w-full sm:w-auto">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-none text-sm font-bold uppercase tracking-widest px-8 py-7 group">
              View Our Work
              <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button size="lg" variant="outline" className="border-border hover:bg-secondary/50 rounded-none text-sm font-bold uppercase tracking-widest px-8 py-7">
              Our Capabilities
            </Button>
          </div>
        </div>
        
        <div className="col-span-1 lg:col-span-4 hidden lg:flex justify-end">
          <div className="w-full max-w-[300px] flex flex-col gap-8 text-right">
            <div className="border-t border-border/50 pt-4">
              <p className="text-sm text-muted-foreground font-mono mb-1">Based in</p>
              <p className="text-foreground font-medium">San Francisco & London</p>
            </div>
            <div className="border-t border-border/50 pt-4">
              <p className="text-sm text-muted-foreground font-mono mb-1">Est.</p>
              <p className="text-foreground font-medium">2018</p>
            </div>
            <div className="border-t border-border/50 pt-4">
              <p className="text-sm text-muted-foreground font-mono mb-1">Awards</p>
              <p className="text-foreground font-medium">Awwwards, FWA, Webby</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

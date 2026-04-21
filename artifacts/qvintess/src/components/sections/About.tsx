export default function About() {
  return (
    <section id="about" className="py-24 md:py-32 bg-background relative border-t border-border">
      <div className="container mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          
          <div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-8 leading-tight">
              We reject the <br/>
              <span className="text-outline">ordinary.</span>
            </h2>
            
            <div className="space-y-6 text-lg text-muted-foreground font-light leading-relaxed">
              <p>
                Qvintess is a boutique design consultancy operating at the intersection of aesthetics and engineering. We believe that in a crowded digital landscape, safe is synonymous with forgettable.
              </p>
              <p>
                We partner with ambitious founders, established luxury brands, and forward-thinking tech companies to craft identities and interfaces that leave a lasting imprint.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-8 mt-12 pt-12 border-t border-border/50">
              <div>
                <p className="text-4xl font-display font-bold text-primary mb-2">40+</p>
                <p className="text-sm text-muted-foreground uppercase tracking-widest font-medium">Global Clients</p>
              </div>
              <div>
                <p className="text-4xl font-display font-bold text-primary mb-2">$2B+</p>
                <p className="text-sm text-muted-foreground uppercase tracking-widest font-medium">Client Value Created</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-[4/5] overflow-hidden bg-secondary">
              <img 
                src="/images/work-2.png" 
                alt="Avant-garde editorial" 
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
              />
            </div>
            <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-primary/10 backdrop-blur-xl border border-primary/20 p-6 flex flex-col justify-center items-center text-center">
              <p className="font-display text-lg font-bold text-primary mb-1">Aesthetic</p>
              <p className="text-xs uppercase tracking-widest text-foreground">Obsession</p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

export default function Testimonials() {
  return (
    <section className="py-24 md:py-32 bg-secondary/30 border-y border-border">
      <div className="container mx-auto px-6 md:px-12">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-primary text-6xl font-display mb-8">"</div>
          <h2 className="text-3xl md:text-5xl font-display font-medium leading-tight mb-12">
            Qvintess didn't just redesign our product; they redefined our entire category. Their balance of brutalist aesthetics and meticulous UX engineering is unmatched in the industry.
          </h2>
          
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-muted rounded-full overflow-hidden">
              <img 
                src="/images/avatar-1.png" 
                alt="Client avatar" 
                className="w-full h-full object-cover grayscale"
              />
            </div>
            <div>
              <p className="text-lg font-bold">Marcus Vane</p>
              <p className="text-sm font-mono text-muted-foreground uppercase tracking-widest">CEO, Nova Engine</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

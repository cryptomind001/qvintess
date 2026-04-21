export default function Process() {
  const steps = [
    {
      number: "01",
      title: "Discovery & Strategy",
      description: "We dive deep into your domain, understanding market positioning, user psychology, and technical constraints to formulate a robust architectural plan."
    },
    {
      number: "02",
      title: "Conceptual Direction",
      description: "Exploring multiple distinct visual territories. We present bold, provocative directions that challenge industry norms and establish a unique voice."
    },
    {
      number: "03",
      title: "System Design",
      description: "Translating concepts into a rigorous, scalable design system. Typography, color mathematics, motion curves, and component hierarchies."
    },
    {
      number: "04",
      title: "Development & Polish",
      description: "Pixel-perfect implementation. We obsess over micro-interactions, performance optimization, and WebGL integration to ensure the final product feels alive."
    }
  ];

  return (
    <section id="process" className="py-24 md:py-32 bg-background border-t border-border overflow-hidden">
      <div className="container mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24">
          
          <div className="relative">
            <h2 className="text-sm font-mono text-primary tracking-widest uppercase mb-4 sticky top-32">The Methodology</h2>
            <h3 className="text-4xl md:text-6xl font-display font-bold leading-tight sticky top-40 mb-12 lg:mb-0">
              Rigorous logic <br/>meets radical <br/>creativity.
            </h3>
          </div>

          <div className="space-y-12 md:space-y-24">
            {steps.map((step, index) => (
              <div key={index} className="relative pl-12 md:pl-20">
                <div className="absolute left-0 top-0 text-5xl md:text-7xl font-display font-bold text-outline opacity-30 select-none -translate-y-2 md:-translate-y-4 -translate-x-4 md:-translate-x-8">
                  {step.number}
                </div>
                <div className="relative z-10">
                  <h4 className="text-2xl md:text-3xl font-display font-bold mb-4">{step.title}</h4>
                  <p className="text-lg text-muted-foreground font-light leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}

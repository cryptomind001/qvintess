import { ArrowUpRight } from "lucide-react";

export default function Work() {
  const projects = [
    {
      title: "Aura Residence",
      category: "Architecture & Real Estate",
      image: "/images/work-1.png",
      span: "md:col-span-8"
    },
    {
      title: "Obliq Tech",
      category: "Industrial Design",
      image: "/images/work-3.png",
      span: "md:col-span-4"
    },
    {
      title: "Vanguard Edit",
      category: "Fashion & Commerce",
      image: "/images/work-2.png",
      span: "md:col-span-5"
    },
    {
      title: "Nova Engine",
      category: "Fintech Dashboard",
      image: "/images/hero-abstract.png",
      span: "md:col-span-7"
    }
  ];

  return (
    <section id="work" className="py-24 md:py-32 bg-background border-t border-border">
      <div className="container mx-auto px-6 md:px-12">
        <div className="flex justify-between items-end mb-16">
          <h2 className="text-5xl md:text-7xl font-display font-bold">Selected Work</h2>
          <a href="#" className="hidden md:flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary hover:text-primary/80 transition-colors">
            View Archive <ArrowUpRight className="w-5 h-5" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
          {projects.map((project, index) => (
            <div 
              key={index} 
              className={`${project.span} group cursor-pointer`}
            >
              <div className="relative aspect-[4/3] md:aspect-auto md:h-[600px] overflow-hidden bg-secondary mb-6">
                <img 
                  src={project.image} 
                  alt={project.title} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-500" />
                
                <div className="absolute top-6 right-6 w-12 h-12 bg-background rounded-full flex items-center justify-center opacity-0 -translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                  <ArrowUpRight className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div className="flex justify-between items-center border-b border-border/50 pb-4 group-hover:border-primary/50 transition-colors">
                <h3 className="text-2xl font-display font-bold">{project.title}</h3>
                <span className="text-sm font-mono text-muted-foreground uppercase tracking-wider">{project.category}</span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-12 md:hidden">
          <a href="#" className="flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-widest text-primary border border-primary/30 py-4 w-full">
            View Archive <ArrowUpRight className="w-5 h-5" />
          </a>
        </div>
      </div>
    </section>
  );
}

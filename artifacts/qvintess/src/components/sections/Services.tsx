import { Monitor, PenTool, Layout, Box } from "lucide-react";

export default function Services() {
  const services = [
    {
      title: "Digital Products",
      description: "End-to-end product design, from complex SaaS dashboards to immersive consumer apps.",
      icon: <Monitor className="w-8 h-8 text-primary" />
    },
    {
      title: "Brand Identity",
      description: "Visual systems, typography, and motion guidelines that define industry leaders.",
      icon: <PenTool className="w-8 h-8 text-primary" />
    },
    {
      title: "Web Experiences",
      description: "High-performance marketing sites featuring WebGL, advanced animations, and bespoke 3D.",
      icon: <Layout className="w-8 h-8 text-primary" />
    },
    {
      title: "Design Systems",
      description: "Scalable component libraries that bridge the gap between design and engineering.",
      icon: <Box className="w-8 h-8 text-primary" />
    }
  ];

  return (
    <section id="services" className="py-24 md:py-32 bg-secondary/30 relative">
      <div className="container mx-auto px-6 md:px-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-20 gap-8">
          <div className="max-w-2xl">
            <h2 className="text-sm font-mono text-primary tracking-widest uppercase mb-4">Our Expertise</h2>
            <h3 className="text-4xl md:text-5xl font-display font-bold leading-tight">
              Comprehensive capabilities for the digital frontier.
            </h3>
          </div>
          <p className="text-muted-foreground text-lg max-w-sm">
            We don't just design screens; we architect comprehensive ecosystems that drive business growth.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border/50">
          {services.map((service, index) => (
            <div 
              key={index} 
              className="bg-background p-10 md:p-16 group hover:bg-secondary/50 transition-colors duration-500"
            >
              <div className="mb-8 p-4 bg-secondary inline-block rounded-none border border-border/50 group-hover:border-primary/30 transition-colors">
                {service.icon}
              </div>
              <h4 className="text-2xl font-display font-bold mb-4 group-hover:text-primary transition-colors">
                {service.title}
              </h4>
              <p className="text-muted-foreground font-light leading-relaxed">
                {service.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

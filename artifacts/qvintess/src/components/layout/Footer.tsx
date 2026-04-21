export default function Footer() {
  return (
    <footer className="bg-background pt-32 pb-12 border-t border-border">
      <div className="container mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-24">
          <div className="col-span-1 lg:col-span-2">
            <h2 className="text-3xl font-display font-bold mb-6 flex items-center gap-2">
              QVINTESS<span className="w-2 h-2 rounded-full bg-primary block"></span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-md">
              A boutique digital product and brand design studio shaping the future of forward-thinking companies.
            </p>
          </div>
          
          <div>
            <h3 className="font-display font-bold text-lg mb-6 uppercase tracking-widest text-foreground">Studios</h3>
            <ul className="space-y-4">
              <li className="text-muted-foreground">San Francisco</li>
              <li className="text-muted-foreground">London</li>
              <li className="text-muted-foreground">Berlin</li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-lg mb-6 uppercase tracking-widest text-foreground">Social</h3>
            <ul className="space-y-4">
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Instagram</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Twitter</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">LinkedIn</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Dribbble</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-border/50 text-sm text-muted-foreground gap-4">
          <p>&copy; {new Date().getFullYear()} Qvintess Studio. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

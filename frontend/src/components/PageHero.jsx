export default function PageHero({ title, children }) {
  return (
    <section className="page-hero on-dark">
      <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <h1 className="font-display font-extrabold text-4xl md:text-5xl">{title}</h1>
        <p className="mt-3 text-lg text-white/80 max-w-2xl">{children}</p>
      </div>
    </section>
  );
}

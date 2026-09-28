const ideas = [
  {
    title: "Las modas pasan, el sabor queda",
    body: "Decidimos no perseguir lo último en tendencias culinarias y enfocarnos en hacer las cosas bien: hamburguesas atemporales, sánguches clásicos argentinos, y la mejor onda.",
  },
  {
    title: "Despachamos tu pedido al toque",
    body: "Sabemos que cuando pedís delivery y no llega a tiempo, por más rica que sea la comida, te deja con mal sabor de boca. Por eso nos aseguramos que todos nuestros pedidos lleguen lo antes posible a tu mesa.",
  },
  {
    title: "El valor está en cada plato",
    body: "Tu experiencia tanto adentro y afuera del local nos importa. Nuestros cocineros siempre están buscando la mejor forma de preparar tu hamburguesa preferida.",
  },
];

export default function AboutIdeas() {
  return (
    <section id="ideas" className="border-y-1.5 border-cream/13 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        <h2 className="font-display font-extrabold text-28 sm:text-36 tracking-tight text-center">
          Nuestros ideales
        </h2>
        <div className="max-w-760 mx-auto mt-8 grid gap-8">
          {ideas.map((idea) => (
            <div key={idea.title}>
              <h3 className="font-display font-bold text-xl">{idea.title}</h3>
              <p className="text-sm text-white/70 mt-2 leading-6">
                {idea.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

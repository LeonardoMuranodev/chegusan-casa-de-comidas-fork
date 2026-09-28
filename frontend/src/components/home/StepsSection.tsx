import Card from "../ui/Card";

export default function StepsSection() {
  const steps = [
    {
      n: "01",
      title: "Elegí",
      desc: "Explorá el menú y armá tu pedido como te gusta.",
    },
    {
      n: "02",
      title: "Confirmá",
      desc: "Revisá tu carrito y confirmá en segundos, sin vueltas.",
    },
    {
      n: "03",
      title: "Seguí tu pedido",
      desc: "Seguí el estado en tiempo real hasta que llegue a tu puerta.",
    },
  ];
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
      <h2 className="font-display font-extrabold text-26 tracking-tight text-center">
        Pedí en 3 pasos
      </h2>
      <ol className="grid md:grid-cols-3 gap-6 mt-8 list-none">
        {steps.map((step) => (
          <li key={step.n}>
            <Card className="p-6 text-center h-full">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-2xl bg-white text-ink border-1.5 border-ink/10 grid place-items-center font-body font-extrabold mx-auto select-none cursor-default"
              >
                {step.n}
              </div>
              <div className="font-display font-bold mt-3">{step.title}</div>
              <p className="text-sm text-white/70">{step.desc}</p>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}


import Card from "../ui/Card";

const values = [
  {
    title: "Sin vueltas, sin letra chica.",
    desc: "Lo que ves en el menú es lo mismo que llega a tu casa, garantizado.",
  },
  {
    title: "Hecho a fuego, no apurado.",
    desc: "Carne hecha a la parrilla, con ese gustito ahumado que tanto te gusta.",
  },
  {
    title: "Precio justo, porción real.",
    desc: "No vas a encontrar hamburguesas como las nuestras en ningún otro lado, y menos al mismo precio.",
  },
];

export default function AboutValues() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <h2 className="font-display font-extrabold text-26 tracking-tight text-center">
        Nuestros valores
      </h2>
      <div className="grid md:grid-cols-3 gap-6 mt-6">
        {values.map((value) => (
          <Card key={value.title} className="p-6 text-center">
            <h3 className="font-display font-bold text-xl">{value.title}</h3>
            <p className="text-sm text-white/70 mt-2 leading-6">{value.desc}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}

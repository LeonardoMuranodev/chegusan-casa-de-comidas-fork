const faqs = [
  {
    q: "¿Cuánto tarda el envío?",
    a: 'En promedio 25-35 minutos según la zona y el horario. Podés seguir tu pedido en tiempo real desde "Seguimiento".',
  },
  {
    q: "¿Qué medios de pago aceptan?",
    a: "Efectivo y MercadoPago. Podés elegir el medio de pago al confirmar tu pedido en el carrito.",
  },
  {
    q: "¿Hacen envíos a todo Palermo?",
    a: "Cubrimos Palermo y barrios linderos con delivery propio. Si no estás seguro de tu zona, escribinos antes de confirmar.",
  },
  {
    q: "¿Puedo retirar por el local?",
    a: 'Sí, podés elegir "Retiro en local" al confirmar tu pedido. Te avisamos cuando esté listo para buscar.',
  },
];

import { ChevronDown } from "lucide-react";

export default function FaqSection() {
  return (
    <section className="bg-transparent border-y-1.5 border-cream/13">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <h2 className="font-display font-extrabold text-26 tracking-tight text-center">
          Preguntas frecuentes
        </h2>
        <div className="max-w-760 mx-auto mt-8 grid gap-3">
          {faqs.map((faq) => (
            <details
              key={faq.q}
              className="group bg-cream/10 backdrop-blur-xl rounded-3xl border-1.5 border-cream/15 px-5 py-4 hover:bg-cream/15 hover:border-cream/20 transition-colors open:bg-cream/15"
            >
              <summary className="flex items-center justify-between cursor-pointer font-display font-bold list-none select-none hover:text-white transition-colors">
                {faq.q}
                <span className="ml-3 w-8 h-8 rounded-full bg-white/10 group-hover:bg-white/20 border border-white/10 grid place-items-center shrink-0 transition">
                  <ChevronDown
                    className="w-4 h-4 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <p className="text-sm text-white/70 mt-3">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

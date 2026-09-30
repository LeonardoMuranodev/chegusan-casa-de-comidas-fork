import { useParams } from "react-router-dom";
import Breadcrumb from "../../components/ui/Breadcrumb";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import SectionHeader from "../../components/ui/SectionHeader";
import TicketSheet from "../../components/ticket/TicketSheet";
import { useOrder } from "../../services/orders";
import { Printer } from "lucide-react";

export default function AdminTicketPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useOrder(id ?? "");

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Cargando…"
        className="animate-pulse motion-reduce:animate-none space-y-4"
      >
        <div className="h-8 bg-cream/5 rounded-xl w-48" />
        <div className="h-100 bg-cream/5 rounded-20" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <>
        <Breadcrumb items={[{ label: "Pedidos", to: "/admin/pedidos" }]} />
        <Card className="rounded-20 p-8 text-center">
          <p className="text-cream/60">
            {error?.message ?? "Pedido no encontrado."}
          </p>
        </Card>
      </>
    );
  }

  const shortId = order.id.slice(0, 8).toUpperCase();

  return (
    <>
      <div className="print:hidden">
        <Breadcrumb
          items={[
            { label: "Pedidos", to: "/admin/pedidos" },
            { label: `Pedido #${shortId}`, to: `/admin/pedidos/${order.id}` },
            { label: "Comprobante" },
          ]}
        />
        <SectionHeader
          level="h1"
          title="Comprobante de compra"
          subtitle={`Imprimilo y adjuntalo junto al pedido #${shortId}.`}
          action={
            <Button to={`/admin/pedidos/${order.id}`} variant="secondary">
              Volver al pedido
            </Button>
          }
        />
      </div>

      <div className="flex justify-end print:hidden">
        <Button onClick={() => window.print()} variant="primary">
          <Printer className="w-4 h-4" aria-hidden="true" />
          Imprimir ticket
        </Button>
      </div>

      <TicketSheet order={order} pedidoId={order.id} />
    </>
  );
}
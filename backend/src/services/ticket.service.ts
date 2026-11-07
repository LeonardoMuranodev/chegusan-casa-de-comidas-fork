import PDFDocument from 'pdfkit';

export const BRAND_NAME = 'CHE GUSAN';

// Datos fiscales ficticios del local. Se usan tanto en el PDF como en la vista
// del ticket (frontend las replica como constante).
export const TICKET_FISCAL_DATA = {
  businessName: 'Che Gusan S.A.',
  cuit: '30-71234567-8',
  vatCondition: 'Responsable Inscripto',
  saleCondition: 'Consumidor Final',
} as const;

interface TicketProduct {
  name: string;
}

export interface TicketCustomization {
  type: string;
  name: string;
}

interface TicketOrderDetail {
  quantity: number;
  unitPrice: number;
  observations?: string | null;
  product?: TicketProduct | null;
  customizations?: TicketCustomization[] | null;
}

// Orden de presentación de las personalizaciones en el ticket: primero la
// elección (tamaño/sabor), después lo que se agrega y al final lo que se quita.
const CUSTOMIZATION_TYPE_PRIORITY: Record<string, number> = {
  size: 1,
  flavor: 2,
  extra: 3,
  remove: 4,
};

export const customizationLabel = (customization: TicketCustomization): string => {
  switch (customization.type) {
    case 'size':
      return `Tamaño: ${customization.name}`;
    case 'flavor':
      return `Sabor: ${customization.name}`;
    case 'remove':
      return `Sin ${customization.name}`;
    default:
      return `+ ${customization.name}`;
  }
};

export const sortCustomizations = <T extends { type: string }>(customizations: T[]): T[] =>
  [...customizations].sort(
    (a, b) =>
      (CUSTOMIZATION_TYPE_PRIORITY[a.type] ?? 5) - (CUSTOMIZATION_TYPE_PRIORITY[b.type] ?? 5),
  );

export interface TicketAppliedPromotion {
  promotionName: string;
  promotionType: string;
  discountPercent?: number | null;
  discountAmount: number | string;
  units: number;
  source?: string | null;
}

const PROMOTION_TYPE_LABELS: Record<string, string> = {
  off_15: '15% off',
  two_for_one: '2x1',
  happy_hour: 'Happy Hour',
  combo: 'Combo',
};

export const promotionTypeLabel = (type: string): string =>
  PROMOTION_TYPE_LABELS[type] ?? type;

export const appliedPromotionLabel = (promotion: TicketAppliedPromotion): string => {
  const units = Number(promotion.units);
  const unitsLabel = Number.isFinite(units) && units > 0 ? `${units} u.` : '';
  return [promotion.promotionName, promotionTypeLabel(promotion.promotionType), unitsLabel]
    .filter(Boolean)
    .join(' · ');
};

export interface TicketBranch {
  name?: string | null;
  street?: string | null;
  number?: string | null;
  city?: string | null;
  postalCode?: string | null;
  phone?: string | null;
}

export interface TicketOrderUser {
  first_name?: string | null;
  last_name?: string | null;
}

export interface TicketOrderData {
  id: string;
  total: number;
  discount: number;
  paymentMethod?: string | null;
  creationDate: Date | string;
  branch?: TicketBranch | null;
  user?: TicketOrderUser | null;
  deliveryAddress?: string | null;
  kitchenNote?: string | null;
  orderDetails?: TicketOrderDetail[];
  appliedPromotions?: TicketAppliedPromotion[] | null;
}

const RECEIPT_WIDTH = 226.77; // 80mm
const PAGE_HEIGHT = 792;
const MARGIN = 10;

const fmtMoney = (value: number): string =>
  `AR$ ${value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDateTime = (value: Date | string): string => {
  const date = new Date(value);
  const day = date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return `${day} ${time}`;
};

const shortId = (id: string): string => id.slice(0, 8).toUpperCase();

export const generateOrderPdf = (order: TicketOrderData): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [RECEIPT_WIDTH, PAGE_HEIGHT],
      margins: { top: 14, bottom: 14, left: MARGIN, right: MARGIN },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = RECEIPT_WIDTH;
    const x2 = pageWidth - doc.page.margins.right;
    const contentWidth = x2 - doc.page.margins.left;

    const ensureSpace = (lines = 1) => {
      if (doc.y > doc.page.height - doc.page.margins.bottom - lines * 10) {
        doc.addPage();
      }
    };

    const center = (text: string, size: number, options: { bold?: boolean; spacingAfter?: number } = {}) => {
      ensureSpace();
      doc
        .font(options.bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(size)
        .text(text, { align: 'center', width: contentWidth });
      if (options.spacingAfter) doc.moveDown(options.spacingAfter);
    };

    const labelValue = (label: string, value: string) => {
      ensureSpace();
      doc
        .font('Helvetica-Bold')
        .fontSize(6.5)
        .text(label.toUpperCase(), { width: contentWidth, characterSpacing: 0.3 });
      doc.font('Helvetica').fontSize(7.5).text(value, { width: contentWidth, lineBreak: true });
      doc.moveDown(0.15);
    };

    const separator = (dashed = false) => {
      ensureSpace();
      if (dashed) doc.dash(2, { space: 2 });
      doc
        .moveTo(doc.page.margins.left, doc.y + 3)
        .lineTo(x2, doc.y + 3)
        .strokeColor('#000000')
        .lineWidth(0.6)
        .stroke();
      if (dashed) doc.undash();
      doc.moveDown(0.5);
    };

    const itemLine = (left: string, right: string) => {
      const y = doc.y + 1;
      doc.font('Helvetica').fontSize(7.5);
      doc.text(left, doc.page.margins.left, y, { width: contentWidth - 70, lineBreak: false });
      doc.text(right, doc.page.margins.left, y, { align: 'right', width: contentWidth });
      doc.y = Math.max(doc.y, y + 9);
    };

    const promotionLine = (left: string, right: string) => {
      ensureSpace(2);
      const y = doc.y + 1;
      const amountWidth = 70;
      doc.font('Helvetica').fontSize(6.8);
      const leftHeight = doc.heightOfString(left, { width: contentWidth - amountWidth - 6 });
      doc.text(left, doc.page.margins.left + 6, y, {
        width: contentWidth - amountWidth - 6,
        lineBreak: true,
      });
      doc.text(right, doc.page.margins.left, y, {
        align: 'right',
        width: contentWidth,
        lineBreak: false,
      });
      doc.y = Math.max(doc.y, y + Math.max(leftHeight, 9));
    };

    // Cabecera
    center(BRAND_NAME, 11, { bold: true, spacingAfter: 0.1 });
    center('COMPROBANTE DE PAGO', 8, { bold: true, spacingAfter: 0.3 });
    center(`Nº ${shortId(order.id)}`, 7.5, { spacingAfter: 0.1 });
    center(`Fecha: ${fmtDateTime(order.creationDate)}`, 7, { spacingAfter: 0.3 });
    separator();

    // Datos del local
    const branch = order.branch;
    labelValue('Local', branch?.name || '—');
    if (branch) {
      const address = [branch.street, branch.number, branch.city].filter(Boolean).join(' ');
      const postal = branch.postalCode ? ` CP ${branch.postalCode}` : '';
      labelValue('Dirección', `${address}${postal}`.trim());
      labelValue('Teléfono', branch.phone || '—');
    } else {
      labelValue('Dirección', '—');
      labelValue('Teléfono', '—');
    }
    separator();

    // Datos fiscales (ficticios)
    labelValue('Razón social', TICKET_FISCAL_DATA.businessName);
    labelValue('CUIT', TICKET_FISCAL_DATA.cuit);
    labelValue('Condición IVA', TICKET_FISCAL_DATA.vatCondition);
    labelValue('Condición de venta', TICKET_FISCAL_DATA.saleCondition);
    separator();

    // Detalle
    center('DETALLE', 7.5, { bold: true, spacingAfter: 0.15 });

    const subtotal = (order.orderDetails ?? []).reduce(
      (sum, detail) => sum + Number(detail.unitPrice) * detail.quantity,
      0,
    );

    for (const detail of order.orderDetails ?? []) {
      const customizations = sortCustomizations(detail.customizations ?? []);
      ensureSpace(3 + customizations.length);
      const name = detail.product?.name || 'Producto';
      const obs = detail.observations?.trim();
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text(name, { width: contentWidth, lineBreak: true });
      for (const customization of customizations) {
        doc
          .font('Helvetica')
          .fontSize(6.5)
          .text(`   ${customizationLabel(customization)}`, {
            width: contentWidth,
            lineBreak: true,
          });
      }
      if (obs) {
        doc
          .font('Helvetica-Oblique')
          .fontSize(6.5)
          .text(`   (${obs})`, { width: contentWidth, lineBreak: true });
      }
      const subtotalLine = fmtMoney(Number(detail.unitPrice) * detail.quantity);
      const qtyInfo = `${detail.quantity} × ${fmtMoney(Number(detail.unitPrice))}`;
      itemLine(qtyInfo, subtotalLine);
      doc.moveDown(0.15);
    }
    separator();

    // Totales
    ensureSpace(4);
    itemLine('Subtotal', fmtMoney(subtotal));
    const discount = Number(order.discount);
    const appliedPromotions = order.appliedPromotions ?? [];
    if (discount > 0) {
      if (appliedPromotions.length > 0) {
        ensureSpace(1 + appliedPromotions.length);
        doc.font('Helvetica-Bold').fontSize(7).text('Descuentos aplicados', { width: contentWidth });
        doc.moveDown(0.1);
        for (const promotion of appliedPromotions) {
          promotionLine(
            appliedPromotionLabel(promotion),
            `-${fmtMoney(Number(promotion.discountAmount))}`,
          );
        }
        ensureSpace();
        itemLine('Total descuentos', `-${fmtMoney(discount)}`);
      } else {
        ensureSpace();
        itemLine('Descuentos (promos)', `-${fmtMoney(discount)}`);
      }
    }

    separator(true);

    ensureSpace(2);
    const yTotal = doc.y + 1;
    doc.font('Helvetica-Bold').fontSize(10);
    doc.text('TOTAL', doc.page.margins.left, yTotal, { width: contentWidth - 70, lineBreak: false });
    doc.text(fmtMoney(Number(order.total)), doc.page.margins.left, yTotal, { align: 'right', width: contentWidth });
    doc.y = Math.max(doc.y, yTotal + 14);
    separator();

    // Pago y entrega
    labelValue('Método de pago', order.paymentMethod || '—');
    if (order.deliveryAddress?.trim()) {
      labelValue('Dirección de entrega', order.deliveryAddress.trim());
    }
    if (order.user?.first_name) {
      const fullName = [order.user.first_name, order.user.last_name].filter(Boolean).join(' ');
      labelValue('Cliente', fullName);
    }
    separator();

    center('¡Gracias por tu compra!', 7, { bold: true, spacingAfter: 0.2 });
    center(`Razón social ${TICKET_FISCAL_DATA.businessName}`, 5.5);
    center(`CUIT ${TICKET_FISCAL_DATA.cuit} · Condición de venta ${TICKET_FISCAL_DATA.saleCondition}`, 5.5);

    doc.end();
  });
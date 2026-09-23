#!/usr/bin/env python3
# Genera "RF y HU de Sprint 2.pdf" con Python puro (sin dependencias externas).
# Uso: python3 generar_rf_hu_sprint1.py [ruta_de_salida.pdf]

import sys

PAGE_W, PAGE_H = 612.0, 792.0
MARGIN_L, MARGIN_R = 54.0, 54.0
MAXW = PAGE_W - MARGIN_L - MARGIN_R  # 504
TOP_INIT = 716.0
BOTTOM_MARGIN = 56.0

NAVY = "#1F3864"
NAVY_RGB = "0.122 0.220 0.392"
HEADER_FILL = "0.851 0.890 0.953"
BLACK = "0 0 0"
GRAY = "0.55 0.55 0.55"

HELV, HELV_B = "Helvetica", "Helvetica-Bold"

# Anchos de Helvetica (1/1000 em) para codigos 32..126
_W = ("278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 "
      "556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 "
      "1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 "
      "667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 "
      "333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 "
      "556 556 556 333 500 278 556 500 722 500 500 334 260 334 584")
WIDTHS = {32 + i: int(v) for i, v in enumerate(_W.split())}


def tw(text, size):
    return sum(WIDTHS.get(ord(c), 556) for c in text) * size / 1000.0


def wrap(text, size, maxw):
    lines, cur = [], []
    for w in text.split(" "):
        if tw(" ".join(cur + [w]) if cur else w, size) <= maxw:
            cur.append(w)
        else:
            if cur:
                lines.append(" ".join(cur))
            cur = [w]
            while w and tw(w, size) > maxw:  # palabra unica demasiado larga
                i = 1
                while i < len(w) and tw(w[: i + 1], size) <= maxw:
                    i += 1
                lines.append(w[:i])
                w = w[i:]
            cur = [w] if w else []
    if cur:
        lines.append(" ".join(cur))
    return lines or [""]


# Mapeo a WinAnsiEncoding para caracteres fuera de latin-1
_WIN_MAP = {
    0x2013: "\x96", 0x2014: "\x97", 0x2018: "\x91", 0x2019: "\x92",
    0x201C: "\x93", 0x201D: "\x94", 0x2022: "\x95", 0x2026: "\x85",
    0x20AC: "\x80", 0x2122: "\x99",
}


def win_encode(s):
    return "".join(_WIN_MAP.get(ord(c), c) for c in s).encode("latin-1")


def esc(s):
    return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class Page:
    def __init__(self, num):
        self.num = num
        self.ops = []


class Doc:
    def __init__(self):
        self.pages = []

    def new_page(self):
        p = Page(len(self.pages) + 1)
        self.pages.append(p)
        return p


class Cursor:
    def __init__(self):
        self.doc = Doc()
        self.cur = self.doc.new_page()
        self.top = TOP_INIT

    def ensure(self, h):
        if self.top - h < BOTTOM_MARGIN:
            self.footer()
            self.cur = self.doc.new_page()
            self.top = TOP_INIT

    def footer(self):
        txt = f"Página {self.cur.num}"
        x = PAGE_W / 2 - tw(txt, 8) / 2
        self.cur.ops.append(
            f"{GRAY} rg BT /F1 8 Tf {x:g} 42 Td ({esc(txt)}) Tj ET"
        )

    def text(self, baseline, s, size, bold=False, color=BLACK, x=MARGIN_L):
        f = "F2" if bold else "F1"
        self.cur.ops.append(
            f"{color} rg BT /{f} {size:g} Tf {x:g} {baseline:g} Td ({esc(s)}) Tj ET"
        )

    def cent(self, baseline, s, size, bold=False, color=BLACK):
        f = "F2" if bold else "F1"
        x = PAGE_W / 2 - tw(s, size) / 2
        self.cur.ops.append(
            f"{color} rg BT /{f} {size:g} Tf {x:g} {baseline:g} Td ({esc(s)}) Tj ET"
        )

    def rect(self, x, y, w, h, fill):
        self.cur.ops.append(f"{fill} rg {x:g} {y:g} {w:g} {h:g} re f")

    def hr(self, y):
        self.cur.ops.append(f"0.85 0.89 0.95 rg {MARGIN_L:g} {y:g} {MAXW:g} 1.2 re f")

    # bloques -------------------------------------------------------------
    def title(self, s):
        self.ensure(46)
        self.cent(self.top - 14, s, 16, bold=True, color=NAVY_RGB)
        self.top -= 30
        self.hr(self.top + 8)
        self.top -= 16

    def para(self, s, size=9.5):
        lh = size * 1.45
        for line in wrap(s, size, MAXW):
            self.ensure(lh)
            self.text(self.top - size, line, size)
            self.top -= lh
        self.top -= 6

    def h1(self, s):
        lh = 18
        self.ensure(lh + 6)
        self.text(self.top - 13, s, 13, bold=True, color=NAVY_RGB)
        self.top -= lh

    def h2(self, s):
        lh = 16
        self.ensure(lh + 4)
        self.text(self.top - 12, s, 11, bold=True, color=NAVY_RGB)
        self.top -= lh

    def table(self, items, title="Requerimiento", id_title="ID"):
        size, lh = 9.5, 9.5 * 1.42
        idw = 66.0
        descw = MAXW - idw
        header_h = 15
        self.ensure(header_h + 4)
        self.rect(MARGIN_L, self.top - header_h + 3, MAXW, header_h, HEADER_FILL)
        self.text(self.top - 10.5, id_title, size, bold=True, color=NAVY_RGB, x=MARGIN_L + 5)
        self.text(self.top - 10.5, title, size, bold=True, color=NAVY_RGB, x=MARGIN_L + idw + 6)
        self.top -= header_h

        for iid, desc in items:
            lines = wrap(desc, size, descw)
            rowh = max(14.0, 5.0 + lh * len(lines))
            self.ensure(rowh + 3)
            baseline = self.top - size - 1.0
            self.text(baseline, iid, size, bold=True, x=MARGIN_L + 3)
            for n, line in enumerate(lines):
                self.text(self.top - size - 1.0 - n * lh, line, size, x=MARGIN_L + idw + 4)
            self.top -= rowh + 2


def main(out_path):
    d = Cursor()

    d.title("Requerimientos Funcionales e Historias de Usuario — Sprint 2")

    d.para(
        "Alcance: registro e inicio de sesión de clientes; recuperación de contraseña y gestión del "
        "perfil del usuario autenticado; gestión de usuarios, roles y sucursales del panel "
        "administrativo (alta del usuario administrador inicial, CRUD de usuarios con asignación de "
        "rol y CRUD de roles, incluido el rol «delivery»); CRUD de productos y categorías; catálogo "
        "de productos; carrito de compras; generación y seguimiento de pedidos (Pendiente, "
        "Confirmado, En camino, Entregado); historial de pedidos del cliente; dashboard de pedidos "
        "del panel administrativo con filtros por estado y sucursal, y estadísticas; gestión de "
        "promociones; consulta pública de sucursales y horarios de atención con su administración; "
        "y reclamos y quejas de clientes (autenticados o invitados) con seguimiento administrativo."
    )

    d.h1("Requerimientos Funcionales (RF)")

    d.h2("Usuarios")
    d.table([
        ("RF01", "Registrar cliente (se le asigna automáticamente el rol «usuario»)."),
        ("RF02", "Autenticar (iniciar sesión) cliente."),
        ("RF03", "Generar usuario administrador inicial (seed)."),
        ("RF04", "Registrar un usuario asignándole un rol."),
        ("RF05", "Consultar usuarios (listado con paginación, búsqueda y filtro por rol)."),
        ("RF06", "Actualizar usuario (datos personales, rol y contraseña)."),
        ("RF07", "Eliminar usuario respetando las restricciones del sistema (no eliminarse a sí mismo, no eliminar al último administrador ni a usuarios con pedidos)."),
    ])

    d.h2("Productos")
    d.table([
        ("RF08", "Registrar producto."),
        ("RF09", "Consultar productos."),
        ("RF10", "Actualizar producto."),
        ("RF11", "Eliminar producto."),
        ("RF12", "Consultar catálogo de productos (cliente)."),
    ])

    d.h2("Categorías")
    d.table([
        ("RF13", "Registrar categoría."),
        ("RF14", "Consultar categorías."),
        ("RF15", "Actualizar categoría."),
        ("RF16", "Eliminar categoría."),
    ])

    d.h2("Carrito")
    d.table([
        ("RF17", "Agregar producto al carrito."),
        ("RF18", "Actualizar cantidad de producto en el carrito."),
        ("RF19", "Eliminar producto del carrito."),
        ("RF20", "Calcular importe total del carrito."),
    ])

    d.h2("Pedido")
    d.table([
        ("RF21", "Generar pedido."),
        ("RF22", "Consultar estado del pedido."),
        ("RF23", "Actualizar estado del pedido (Pendiente — Confirmado)."),
    ])

    d.h2("Historial")
    d.table([
        ("RF24", "Consultar historial de pedidos."),
    ])

    d.h2("Roles (panel administrativo)")
    d.table([
        ("RF25", "Crear rol."),
        ("RF26", "Consultar roles."),
        ("RF27", "Actualizar rol (renombrar)."),
        ("RF28", "Eliminar rol respetando las restricciones del sistema (no eliminar roles de sistema como «usuario» y «administrador», ni roles que estén en uso)."),
    ])

    d.h2("Acceso y permisos (panel administrativo)")
    d.table([
        ("RF29", "Restringir el acceso al panel administrativo según el rol: solo el rol «administrador» puede usar la gestión de usuarios y roles."),
    ])

    d.h2("Promociones")
    d.table([
        ("RF30", "Registrar promoción indicando nombre, tipo, días y horario de validez, descripción, imagen (URL o base64), productos incluidos y estado activo/inactivo."),
        ("RF31", "Consultar promociones (listado paginado con búsqueda por nombre y filtro por estado)."),
        ("RF32", "Consultar el detalle de una promoción con sus productos asociados."),
        ("RF33", "Actualizar promoción (datos generales y productos asociados)."),
        ("RF34", "Eliminar promoción (baja física)."),
        ("RF35", "Activar o desactivar una promoción."),
    ])

    d.h2("Reclamos y quejas")
    d.table([
        ("RF36", "Registrar un reclamo o queja como cliente autenticado, asociándolo a su cuenta."),
        ("RF37", "Registrar un reclamo o queja como invitado indicando nombre, email y teléfono de contacto."),
        ("RF38", "Consultar los reclamos del propio cliente (listado con detalle y estado)."),
        ("RF39", "Consultar los reclamos en el panel administrativo (listado con búsqueda y filtros por estado y tipo)."),
        ("RF40", "Actualizar el estado de un reclamo en el panel administrativo (Pendiente, En revisión, Resuelto, Desestimado) y registrar notas internas."),
    ])

    d.h2("Sucursales y horarios")
    d.table([
        ("RF41", "Consultar las sucursales con su ubicación, imágenes y datos de contacto."),
        ("RF42", "Consultar los horarios de atención de cada sucursal."),
        ("RF43", "Registrar una sucursal en el panel administrativo."),
        ("RF44", "Actualizar una sucursal y sus horarios de atención."),
        ("RF45", "Eliminar una sucursal respetando las restricciones del sistema (pedidos asociados)."),
    ])

    d.h2("Recuperación de contraseña")
    d.table([
        ("RF46", "Solicitar la recuperación de contraseña indicando el email de la cuenta (se genera un token con vencimiento)."),
        ("RF47", "Restablecer la contraseña mediante el token recibido por correo."),
    ])

    d.h2("Perfil de usuario")
    d.table([
        ("RF48", "Consultar el perfil del usuario autenticado (datos personales, información adicional y avatar)."),
        ("RF49", "Actualizar el perfil del usuario autenticado (datos personales, información adicional y avatar)."),
        ("RF50", "Cambiar la contraseña del usuario autenticado."),
    ])

    d.h2("Pedidos (panel administrativo y delivery)")
    d.table([
        ("RF51", "Consultar el listado de pedidos en el panel administrativo con filtros por estado y sucursal."),
        ("RF52", "Consultar el detalle de un pedido con sus líneas, total y datos de entrega."),
        ("RF53", "Actualizar el estado de un pedido (Pendiente, Confirmado, En camino, Entregado)."),
        ("RF54", "Consultar estadísticas de pedidos en el panel administrativo (cantidad por estado e importes)."),
        ("RF55", "Consultar los pedidos asignados al rol «delivery»."),
        ("RF56", "Actualizar el estado de entrega de un pedido por parte del rol «delivery» (En camino, Entregado)."),
    ])

    d.h1("Historias de Usuario (HU)")
    d.h2("Rol: Cliente")
    d.table([
        ("HU01", "Como cliente, quiero registrarme en la plataforma, para poder acceder a la aplicación y realizar pedidos."),
        ("HU02", "Como cliente, quiero iniciar sesión, para acceder a mi cuenta y a las funcionalidades personalizadas."),
        ("HU03", "Como cliente, quiero ver el catálogo de productos, para elegir qué productos quiero comprar."),
        ("HU04", "Como cliente, quiero agregar productos a mi carrito, para ir armando mi pedido."),
        ("HU05", "Como cliente, quiero modificar la cantidad de un producto en mi carrito, para ajustar mi pedido antes de confirmarlo."),
        ("HU06", "Como cliente, quiero quitar productos de mi carrito, para eliminar los que ya no deseo comprar."),
        ("HU07", "Como cliente, quiero ver el importe total del carrito actualizado en tiempo real, para saber cuánto voy a pagar antes de confirmar."),
        ("HU08", "Como cliente, quiero confirmar mi pedido, para que se genere y quede registrado en el sistema."),
        ("HU09", "Como cliente, quiero consultar el estado actual de mi pedido, para saber en qué instancia se encuentra."),
        ("HU10", "Como cliente, quiero consultar el historial de mis pedidos, para ver mis compras anteriores."),
        ("HU32", "Como cliente, quiero registrar un reclamo o queja sobre mi compra, para dar a conocer mi inconformidad y recibir seguimiento."),
        ("HU33", "Como invitado, quiero registrar un reclamo sin necesidad de tener cuenta, para dejar mi queja con mis datos de contacto."),
        ("HU34", "Como cliente, quiero consultar el estado de mis reclamos, para saber cómo avanza su resolución."),
        ("HU35", "Como cliente, quiero consultar las sucursales con sus horarios de atención, para saber dónde retirar o ir a comprar."),
        ("HU36", "Como cliente, quiero solicitar la recuperación de mi contraseña, para volver a acceder a mi cuenta si la olvido."),
        ("HU37", "Como cliente, quiero restablecer mi contraseña desde el correo que recibo, para recuperar el acceso a mi cuenta."),
        ("HU38", "Como cliente, quiero ver y actualizar mi perfil, para mantener mi información personal y mi avatar al día."),
        ("HU39", "Como cliente, quiero cambiar mi contraseña, para mantener segura mi cuenta."),
    ], title="Historia de Usuario")

    d.h2("Rol: Administrador")
    d.table([
        ("HU11", "Como administrador, quiero iniciar sesión en el sistema administrativo, para acceder a las funcionalidades de gestión."),
        ("HU12", "Como administrador, quiero registrar usuarios asignándoles un rol, para que accedan al sistema con los permisos correspondientes."),
        ("HU13", "Como administrador, quiero consultar el listado de usuarios, para ver quiénes tienen acceso y con qué rol."),
        ("HU14", "Como administrador, quiero actualizar los datos, el rol o la contraseña de un usuario, para mantener la información correcta."),
        ("HU15", "Como administrador, quiero dar de baja a un usuario respetando las restricciones del sistema, para revocar su acceso."),
        ("HU16", "Como administrador, quiero registrar nuevos productos, para ampliar el catálogo disponible."),
        ("HU17", "Como administrador, quiero consultar el listado de productos, para revisar el catálogo actual."),
        ("HU18", "Como administrador, quiero actualizar los datos de un producto, para mantener la información correcta."),
        ("HU19", "Como administrador, quiero dar de baja un producto, para que deje de estar disponible en el catálogo."),
        ("HU20", "Como administrador, quiero registrar nuevas categorías, para organizar los productos del catálogo."),
        ("HU21", "Como administrador, quiero consultar el listado de categorías, para revisar la organización del catálogo."),
        ("HU22", "Como administrador, quiero actualizar una categoría, para mantener la clasificación de productos correcta."),
        ("HU23", "Como administrador, quiero dar de baja una categoría, para eliminar clasificaciones que ya no se utilizan."),
        ("HU24", "Como administrador, quiero crear y renombrar roles, para adaptar los permisos del sistema a los distintos puestos."),
        ("HU25", "Como administrador, quiero eliminar roles respetando las restricciones del sistema, para quitar los que ya no se utilizan."),
        ("HU26", "Como administrador, quiero que el acceso al panel esté restringido al rol «administrador», para garantizar que ningún otro rol utilice las funcionalidades de gestión."),
        ("HU27", "Como administrador, quiero registrar una promoción con su tipo, vigencia, horario, descripción, imagen y productos incluidos, para ofrecer beneficios a los clientes."),
        ("HU28", "Como administrador, quiero consultar el listado de promociones con su estado y productos asociados, para revisar las acciones vigentes."),
        ("HU29", "Como administrador, quiero actualizar una promoción, para ajustar sus condiciones o los productos incluidos."),
        ("HU30", "Como administrador, quiero eliminar una promoción con su confirmación previa, para dar de baja las que ya no se utilizan."),
        ("HU31", "Como administrador, quiero activar o desactivar una promoción, para controlar su vigencia con un clic."),
        ("HU40", "Como administrador, quiero consultar los reclamos con filtros por estado y tipo, para revisar las quejas de los clientes."),
        ("HU41", "Como administrador, quiero actualizar el estado de un reclamo y dejar notas internas, para darle seguimiento a su resolución."),
        ("HU42", "Como administrador, quiero registrar, actualizar y eliminar sucursales con sus horarios, para mantener actualizada la información institucional."),
        ("HU43", "Como administrador, quiero consultar el listado de pedidos con filtros por estado y sucursal, para dar seguimiento a la operación."),
        ("HU44", "Como administrador, quiero ver el detalle de un pedido y actualizar su estado, para controlar la preparación y la entrega."),
        ("HU45", "Como administrador, quiero consultar estadísticas de pedidos, para analizar el desempeño de la operación."),
    ], title="Historia de Usuario")

    d.h2("Rol: Delivery")
    d.table([
        ("HU46", "Como repartidor, quiero ver los pedidos asignados, para saber qué entregas tengo pendientes."),
        ("HU47", "Como repartidor, quiero actualizar el estado de los pedidos durante la entrega, para informar a los clientes del avance."),
    ], title="Historia de Usuario")

    d.footer()

    # ---- ensamblado PDF ---------------------------------------------------
    n_pages = len(d.doc.pages)
    page_nums = [3 + i * 2 for i in range(n_pages)]          # objeto de cada pagina
    content_nums = [4 + i * 2 for i in range(n_pages)]       # objeto stream de cada pagina
    font_f1 = 3 + n_pages * 2
    font_f2 = font_f1 + 1

    objs = {}
    objs[1] = b"<< /Type /Catalog /Pages 2 0 R >>"
    kids = " ".join(f"{p} 0 R" for p in page_nums)
    objs[2] = f"<< /Type /Pages /Kids [{kids}] /Count {n_pages} >>".encode("latin-1")

    for i, p in enumerate(d.doc.pages):
        objs[page_nums[i]] = (
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {PAGE_W:g} {PAGE_H:g}] "
            f"/Resources << /Font << /F1 {font_f1} 0 R /F2 {font_f2} 0 R >> "
            f"/ProcSet [/PDF /Text] >> /Contents {content_nums[i]} 0 R >>"
        ).encode("latin-1")
        body = win_encode("\n".join(p.ops))
        objs[content_nums[i]] = (
            b"<< /Length " + str(len(body)).encode() + b" >>\nstream\n" + body + b"\nendstream"
        )

    objs[font_f1] = b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
    objs[font_f2] = b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"

    out = [b"%PDF-1.4"]
    offsets = {}
    for num in range(1, max(objs) + 1):
        offsets[num] = 0
    data = bytearray(b"%PDF-1.4\n")
    xref_at = None
    for num in range(1, max(objs) + 1):
        offsets[num] = len(data)
        data += f"{num} 0 obj\n".encode()
        data += objs[num] + b"\nendobj\n"
    xref_at = len(data)
    data += f"xref\n0 {max(objs) + 1}\n".encode()
    data += b"0000000000 65535 f \n"
    for num in range(1, max(objs) + 1):
        data += f"{offsets[num]:010d} 00000 n \n".encode()
    data += (
        f"trailer\n<< /Size {max(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_at}\n%%EOF\n"
    ).encode()

    with open(out_path, "wb") as fh:
        fh.write(bytes(data))

    print(f"OK PDF generado: {out_path}")
    print(f"Páginas: {n_pages} | Objetos: {max(objs)}\n")


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "RF y HU de Sprint 2.pdf"
    main(out)
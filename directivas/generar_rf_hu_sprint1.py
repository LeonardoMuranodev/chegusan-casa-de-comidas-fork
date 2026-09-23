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
        "Alcance: autenticación y gestión de cuenta del cliente (registro, sesión, perfil, "
        "contraseña y recuperación); consulta pública de catálogo, categorías y sucursales con "
        "horarios; generación y seguimiento de pedidos con estado Confirmado; reclamos de clientes "
        "autenticados o invitados; y panel administrativo para la gestión de usuarios, roles, "
        "productos, categorías, sucursales con horarios, promociones, reclamos y pedidos con "
        "estadísticas."
    )

    d.h1("Requerimientos Funcionales (RF)")

    d.h2("Autenticación y cuenta")
    d.table([
        ("RF01", "Registrar usuario"),
        ("RF02", "Iniciar sesión"),
        ("RF03", "Cerrar sesión"),
        ("RF04", "Renovar sesión"),
        ("RF05", "Ver mi perfil"),
        ("RF06", "Editar mi perfil"),
        ("RF07", "Cambiar mi contraseña"),
        ("RF08", "Eliminar mi cuenta"),
        ("RF09", "Solicitar recuperación de contraseña"),
        ("RF10", "Restablecer contraseña"),
    ])

    d.h2("Catálogo")
    d.table([
        ("RF11", "Ver catálogo de productos"),
        ("RF12", "Buscar y filtrar productos"),
        ("RF13", "Ver detalle de un producto"),
        ("RF14", "Ver categorías"),
        ("RF15", "Ver sucursales"),
    ])

    d.h2("Pedidos")
    d.table([
        ("RF16", "Crear pedido"),
        ("RF17", "Ver historial de pedidos"),
        ("RF18", "Ver seguimiento de pedido"),
    ])

    d.h2("Reclamos")
    d.table([
        ("RF19", "Crear reclamo"),
        ("RF20", "Listar reclamos"),
        ("RF21", "Ver detalle del reclamo"),
        ("RF22", "Cambiar estado del reclamo"),
    ])

    d.h2("Información institucional")
    d.table([
        ("RF23", "Ver página de inicio"),
        ("RF24", "Ver página «Sobre el proyecto»"),
    ])

    d.h2("Administración de productos y categorías")
    d.table([
        ("RF25", "Crear producto"),
        ("RF26", "Editar producto"),
        ("RF27", "Eliminar producto"),
        ("RF28", "Crear categoría"),
        ("RF29", "Editar categoría"),
        ("RF30", "Eliminar categoría"),
    ])

    d.h2("Administración de sucursales")
    d.table([
        ("RF31", "Crear sucursal"),
        ("RF32", "Editar sucursal"),
        ("RF33", "Eliminar sucursal"),
        ("RF34", "Ver horarios de sucursal"),
    ])

    d.h2("Administración de usuarios y roles")
    d.table([
        ("RF35", "Listar usuarios"),
        ("RF36", "Crear usuario"),
        ("RF37", "Editar usuario"),
        ("RF38", "Eliminar usuario"),
        ("RF39", "Crear rol"),
        ("RF40", "Renombrar rol"),
        ("RF41", "Eliminar rol"),
    ])

    d.h2("Administración de promociones")
    d.table([
        ("RF42", "Crear promoción"),
        ("RF43", "Editar promoción"),
        ("RF44", "Eliminar promoción"),
    ])

    d.h2("Administración de pedidos")
    d.table([
        ("RF45", "Ver listado de pedidos"),
        ("RF46", "Ver detalle de pedido"),
        ("RF47", "Ver estadísticas de pedidos"),
    ])

    d.h1("Historias de Usuario (HU)")
    d.h2("Rol: Cliente")
    d.table([
        ("HU01", "Como cliente, quiero registrarme en la plataforma, para crear mi cuenta y acceder a la aplicación."),
        ("HU02", "Como cliente, quiero iniciar sesión, para acceder a mi cuenta."),
        ("HU03", "Como cliente, quiero cerrar sesión, para salir de mi cuenta de forma segura."),
        ("HU04", "Como usuario autenticado, quiero renovar mi sesión, para no tener que volver a ingresar mis datos."),
        ("HU05", "Como cliente, quiero ver mi perfil, para consultar mis datos personales."),
        ("HU06", "Como cliente, quiero editar mi perfil, para mantener actualizados mis datos personales."),
        ("HU07", "Como cliente, quiero cambiar mi contraseña, para mantener segura mi cuenta."),
        ("HU08", "Como cliente, quiero eliminar mi cuenta, para dejar de usar la plataforma."),
        ("HU09", "Como cliente, quiero solicitar la recuperación de mi contraseña, para volver a acceder si la olvido."),
        ("HU10", "Como cliente, quiero restablecer mi contraseña con el enlace recibido, para recuperar el acceso a mi cuenta."),
        ("HU11", "Como cliente, quiero ver el catálogo de productos, para elegir qué comprar."),
        ("HU12", "Como cliente, quiero buscar y filtrar productos, para encontrar rápidamente lo que necesito."),
        ("HU13", "Como cliente, quiero ver el detalle de un producto, para conocer su información completa."),
        ("HU14", "Como cliente, quiero ver las categorías, para navegar el catálogo por rubro."),
        ("HU15", "Como cliente, quiero ver las sucursales con sus horarios, para saber dónde retirar mi pedido."),
        ("HU16", "Como cliente, quiero crear un pedido con los productos de mi carrito, para realizar mi compra."),
        ("HU17", "Como cliente, quiero ver mi historial de pedidos, para consultar mis compras anteriores."),
        ("HU18", "Como cliente, quiero ver el seguimiento de un pedido, para saber su estado actual."),
        ("HU19", "Como cliente o invitado, quiero enviar un reclamo, para dejar mi queja con mis datos de contacto."),
        ("HU23", "Como cliente, quiero ver la página de inicio, para acceder a la información principal de la aplicación."),
        ("HU24", "Como cliente, quiero ver la página «Sobre el proyecto», para conocer la información institucional."),
    ], title="Historia de Usuario")

    d.h2("Rol: Administrador")
    d.table([
        ("HU20", "Como administrador, quiero listar los reclamos, para revisar las quejas recibidas."),
        ("HU21", "Como administrador, quiero ver el detalle de un reclamo, para analizar la queja completa."),
        ("HU22", "Como administrador, quiero cambiar el estado y dejar notas de un reclamo, para darle seguimiento a su resolución."),
        ("HU25", "Como administrador, quiero crear productos, para ampliar el catálogo."),
        ("HU26", "Como administrador, quiero editar un producto, para corregir o actualizar sus datos."),
        ("HU27", "Como administrador, quiero eliminar un producto, para darlo de baja del catálogo."),
        ("HU28", "Como administrador, quiero crear categorías, para organizar el catálogo."),
        ("HU29", "Como administrador, quiero editar una categoría, para actualizar su nombre o imagen."),
        ("HU30", "Como administrador, quiero eliminar una categoría, para quitar clasificaciones en desuso."),
        ("HU31", "Como administrador, quiero crear una sucursal, para registrar un nuevo local con sus horarios."),
        ("HU32", "Como administrador, quiero editar una sucursal, para mantener actualizados sus datos y horarios."),
        ("HU33", "Como administrador, quiero eliminar una sucursal, para dar de baja un local."),
        ("HU34", "Como administrador, quiero ver los horarios de una sucursal, para consultar su atención."),
        ("HU35", "Como administrador, quiero listar los usuarios, para ver quiénes tienen acceso al sistema."),
        ("HU36", "Como administrador, quiero crear un usuario asignándole rol y sucursal, para otorgarle acceso."),
        ("HU37", "Como administrador, quiero editar un usuario, para actualizar sus datos, rol o contraseña."),
        ("HU38", "Como administrador, quiero eliminar un usuario, para revocar su acceso al sistema."),
        ("HU39", "Como administrador, quiero crear un rol, para agregar nuevos roles al sistema."),
        ("HU40", "Como administrador, quiero renombrar un rol, para ajustar su nombre."),
        ("HU41", "Como administrador, quiero eliminar un rol, para quitar los que ya no se utilizan."),
        ("HU42", "Como administrador, quiero crear una promoción con sus productos, para ofrecer beneficios a los clientes."),
        ("HU43", "Como administrador, quiero editar una promoción y su estado activo/inactivo, para controlar su vigencia."),
        ("HU44", "Como administrador, quiero eliminar una promoción, para darla de baja."),
        ("HU45", "Como administrador, quiero ver el listado de pedidos, para dar seguimiento a la operación."),
        ("HU46", "Como administrador, quiero ver el detalle de un pedido, para consultar sus líneas, total y datos de entrega."),
        ("HU47", "Como administrador, quiero ver las estadísticas de pedidos, para analizar el desempeño de la operación."),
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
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
        ("RF01", "Registrar usuario — Permite crear una cuenta de cliente con rol «usuario»."),
        ("RF02", "Iniciar sesión — Permite autenticarse con email y contraseña."),
        ("RF03", "Cerrar sesión — Permite finalizar la sesión activa del usuario."),
        ("RF04", "Renovar sesión — Permite renovar el token de acceso cuando la sesión expira."),
        ("RF05", "Ver mi perfil — Muestra los datos personales del usuario autenticado."),
        ("RF06", "Editar mi perfil — Permite actualizar los datos personales del usuario autenticado."),
        ("RF07", "Cambiar mi contraseña — Permite actualizar la contraseña del usuario autenticado."),
        ("RF08", "Eliminar mi cuenta — Permite eliminar la cuenta propia del usuario autenticado."),
        ("RF09", "Solicitar recuperación de contraseña — Envía un correo con el enlace para restablecer la contraseña."),
        ("RF10", "Restablecer contraseña — Permite definir una nueva contraseña mediante el enlace recibido por correo."),
    ])

    d.h2("Catálogo")
    d.table([
        ("RF11", "Ver catálogo de productos — Muestra los productos del catálogo con su precio."),
        ("RF12", "Buscar y filtrar productos — Filtra los productos por categoría, disponibilidad y texto de búsqueda."),
        ("RF13", "Ver detalle de un producto — Muestra la información completa de un producto."),
        ("RF14", "Ver categorías — Muestra las categorías del catálogo."),
        ("RF15", "Ver sucursales — Muestra las sucursales con sus horarios de atención."),
    ])

    d.h2("Pedidos")
    d.table([
        ("RF16", "Crear pedido — Registra un pedido con sus productos y lo deja en estado Confirmado."),
        ("RF17", "Ver historial de pedidos — Muestra los pedidos del usuario con filtros y paginación."),
        ("RF18", "Ver seguimiento de pedido — Muestra el detalle y el estado actual de un pedido."),
    ])

    d.h2("Reclamos")
    d.table([
        ("RF19", "Crear reclamo — Permite enviar un reclamo o sugerencia como usuario o invitado."),
        ("RF20", "Listar reclamos — Permite al administrador listar los reclamos con búsqueda y filtros."),
        ("RF21", "Ver detalle del reclamo — Permite al administrador consultar un reclamo completo."),
        ("RF22", "Cambiar estado del reclamo — Permite al administrador actualizar el estado y las notas internas de un reclamo."),
    ])

    d.h2("Información institucional")
    d.table([
        ("RF23", "Ver página de inicio — Muestra la página principal de la aplicación."),
        ("RF24", "Ver página «Sobre el proyecto» — Muestra la información institucional de la aplicación."),
    ])

    d.h2("Administración de productos y categorías")
    d.table([
        ("RF25", "Crear producto — Registra un producto en el catálogo."),
        ("RF26", "Editar producto — Actualiza los datos de un producto existente."),
        ("RF27", "Eliminar producto — Da de baja un producto del catálogo."),
        ("RF28", "Crear categoría — Registra una categoría para organizar el catálogo."),
        ("RF29", "Editar categoría — Actualiza los datos de una categoría existente."),
        ("RF30", "Eliminar categoría — Da de baja una categoría del catálogo."),
    ])

    d.h2("Administración de sucursales")
    d.table([
        ("RF31", "Crear sucursal — Registra una sucursal con sus horarios de atención."),
        ("RF32", "Editar sucursal — Actualiza los datos y horarios de una sucursal."),
        ("RF33", "Eliminar sucursal — Da de baja una sucursal respetando las restricciones del sistema."),
        ("RF34", "Ver horarios de sucursal — Muestra los horarios de atención de una sucursal."),
    ])

    d.h2("Administración de usuarios y roles")
    d.table([
        ("RF35", "Listar usuarios — Muestra los usuarios con paginación, búsqueda y filtros."),
        ("RF36", "Crear usuario — Permite al administrador crear un usuario asignándole rol y sucursal."),
        ("RF37", "Editar usuario — Permite al administrador actualizar los datos, el rol o la contraseña de un usuario."),
        ("RF38", "Eliminar usuario — Da de baja a un usuario respetando las restricciones del sistema."),
        ("RF39", "Crear rol — Registra un nuevo rol del sistema."),
        ("RF40", "Renombrar rol — Permite renombrar un rol existente."),
        ("RF41", "Eliminar rol — Da de baja un rol respetando las restricciones del sistema."),
    ])

    d.h2("Administración de promociones")
    d.table([
        ("RF42", "Crear promoción — Registra una promoción con sus productos incluidos."),
        ("RF43", "Editar promoción — Actualiza los datos o el estado activo/inactivo de una promoción."),
        ("RF44", "Eliminar promoción — Da de baja una promoción."),
    ])

    d.h2("Administración de pedidos")
    d.table([
        ("RF45", "Ver listado de pedidos — Muestra los pedidos con filtros por estado y sucursal."),
        ("RF46", "Ver detalle de pedido — Muestra el detalle de un pedido con sus líneas, total y datos de entrega."),
        ("RF47", "Ver estadísticas de pedidos — Muestra las estadísticas de pedidos del panel administrativo."),
    ])

    d.h1("Historias de Usuario (HU)")
    d.h2("Rol: Cliente")
    d.table([
        ("HU01", "Como cliente, quiero registrarme en la plataforma, para crear mi cuenta y acceder a la aplicación."),
        ("HU02", "Como cliente, quiero iniciar y cerrar sesión, para acceder y salir de mi cuenta de forma segura."),
        ("HU03", "Como cliente, quiero recuperar mi contraseña por correo, para volver a acceder si la olvido."),
        ("HU04", "Como cliente, quiero ver y editar mi perfil, cambiar mi contraseña y eliminar mi cuenta, para gestionar mi información personal."),
        ("HU05", "Como cliente, quiero explorar el catálogo buscando y filtrando productos, para elegir qué comprar."),
        ("HU06", "Como cliente, quiero armar mi pedido en el carrito y confirmarlo, para que quede registrado con estado Confirmado."),
        ("HU07", "Como cliente, quiero ver el historial de mis pedidos y su seguimiento, para saber cómo está mi compra."),
        ("HU08", "Como cliente o invitado, quiero enviar un reclamo o sugerencia, para dejar mi queja con mis datos de contacto."),
    ], title="Historia de Usuario")

    d.h2("Rol: Administrador")
    d.table([
        ("HU09", "Como administrador, quiero iniciar sesión en el panel, para acceder a las funcionalidades de gestión."),
        ("HU10", "Como administrador, quiero gestionar productos y categorías, para mantener actualizado el catálogo."),
        ("HU11", "Como administrador, quiero gestionar sucursales y sus horarios, para mantener actualizada la información institucional."),
        ("HU12", "Como administrador, quiero gestionar usuarios y roles, para controlar los accesos al sistema."),
        ("HU13", "Como administrador, quiero gestionar promociones, para ofrecer beneficios a los clientes."),
        ("HU14", "Como administrador, quiero revisar y actualizar el estado de los reclamos, para darle seguimiento a las quejas."),
        ("HU15", "Como administrador, quiero consultar los pedidos y sus estadísticas, para dar seguimiento a la operación."),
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
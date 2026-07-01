# Catálogo Ferretería El Tornillo

Sitio web **estático** (HTML + CSS + JavaScript puro, sin frameworks ni build) que muestra el catálogo de productos de una ferretería y permite hacer pedidos directamente por **WhatsApp**.

## Características

- 🗂️ **Catálogo por categorías** (herramientas, eléctricos, plomería, pinturas, tornillería, construcción, seguridad, jardín).
- 🔎 **Búsqueda en vivo** por nombre, marca, descripción o categoría (tolerante a tildes).
- ↕️ **Ordenar** por destacados, precio o nombre.
- 🛒 **Pedido por WhatsApp** con mensaje prellenado (producto, código y precio).
- 🪟 **Ficha de producto** en ventana modal con descripción y disponibilidad.
- 📱 **Diseño responsive** (móvil, tablet y escritorio).
- 🧩 **Datos editables** en un único archivo JSON; no requiere base de datos.

## Estructura del proyecto

```
catalogo-ferreteria/
├── index.html              # Página principal del catálogo
├── css/
│   └── styles.css          # Estilos del sitio
├── js/
│   └── app.js              # Lógica: carga de datos, búsqueda, filtros, modal, WhatsApp
├── data/
│   └── productos.json      # Datos de la tienda, categorías y productos
├── img/                    # Imágenes SVG (favicon, placeholder y una por producto)
├── scripts/
│   └── generar-imagenes.js # Genera las imágenes SVG a partir de productos.json
└── README.md
```

## Cómo ejecutarlo en local

El sitio carga `data/productos.json` mediante `fetch`, por lo que **debe servirse desde un servidor web** (abrir el `index.html` con doble clic no funcionará por las restricciones CORS del navegador).

Con cualquiera de estas opciones:

```bash
# Opción 1: Python 3
python3 -m http.server 8000

# Opción 2: Node.js (npx)
npx serve .

# Opción 3: PHP
php -S localhost:8000
```

Luego abre <http://localhost:8000> en el navegador.

## Cómo editar el catálogo

Toda la información vive en [`data/productos.json`](data/productos.json):

- **`tienda`**: nombre, eslogan, teléfono, número de WhatsApp (formato internacional sin `+`, ej. `573000000000`), correo, dirección, horario y moneda.
- **`categorias`**: lista de categorías con `id`, `nombre` e `icono`.
- **`productos`**: cada producto incluye `id`, `nombre`, `categoria`, `marca`, `precio`, `unidad`, `stock` (`true`/`false`), `destacado`, `descripcion` e `imagen`.

### Varias fotos por producto (carrusel)

Para mostrar varias imágenes del mismo producto en un carrusel deslizable, usa el campo `imagenes` (lista) en lugar de `imagen`:

```json
{
  "id": "x-001",
  "nombre": "Ejemplo con varias fotos",
  "categoria": "herramientas",
  "precio": 19900,
  "imagenes": ["img/foto1.jpg", "img/foto2.jpg", "img/foto3.jpg"]
}
```

### Tamaños / referencias con precio (variantes)

Cuando un mismo producto viene en **varios tamaños o referencias** (por ejemplo, el mismo disco en distintas medidas), usa `variantes`. Cada variante aporta su **propia foto al carrusel** y su **precio de venta** al selector de tamaños del detalle:

```json
{
  "id": "d-001",
  "nombre": "Disco de corte para metal",
  "categoria": "discos",
  "marca": "Bosch",
  "unidad": "unidad",
  "variantes": [
    { "tamano": "4 1/2\" (115 mm)", "referencia": "REF-002", "precioCosto": 2500, "precio": 4500, "imagen": "img/disco-corte-115.svg" },
    { "tamano": "7\" (180 mm)",     "referencia": "REF-037", "precioCosto": 4200, "precio": 7500, "imagen": "img/disco-corte-180.svg" }
  ]
}
```

En la tarjeta se muestra **"Desde $…"** y, al abrir el detalle, el cliente elige el tamaño y ve el precio correspondiente; el pedido por WhatsApp incluye el tamaño y la referencia.

### Precio de costo vs. precio de venta

- **`precioCosto`**: es tu **costo** (el que suele venir impreso en las fotos del catálogo mayorista). **No se muestra** al cliente; queda solo como referencia para ti en el JSON.
- **`precio`**: es el **precio de venta** que sí ve el cliente. Defínelo tú manualmente.

> Si dejas `precio` vacío, el sitio mostrará **"Precio: consultar"** en lugar de un valor.


### Regenerar las imágenes

Si agregas o cambias productos, puedes regenerar las imágenes ilustrativas:

```bash
node scripts/generar-imagenes.js
```

> También puedes reemplazar cualquier archivo de `img/` por una foto real (JPG/PNG/SVG) y apuntar el campo `imagen` del producto a ella.

## Catálogo fuente (PDF)

El repositorio incluye el catálogo mayorista original en PDF:

- `CATÁLOGO MAYORISTA 2026 2 (2)_compressed.pdf`
- `Photo to PDF_2026-05-20_12-43-08 (1).pdf`

El sitio enlaza al primero mediante el botón **"Descargar catálogo completo (PDF)"** del inicio (configurable en `tienda.catalogoPdf` dentro de `data/productos.json`).

> **Datos de productos:** los productos en `data/productos.json` son de **ejemplo** para demostrar el funcionamiento. El siguiente paso es cargar los productos reales (nombre, precio, categoría, foto y descripción) tomados del PDF mayorista.

## Publicación

Al ser un sitio estático se puede publicar gratis en **GitHub Pages**, Netlify, Vercel o cualquier hosting estático. Para GitHub Pages basta con activar Pages sobre la rama correspondiente y la carpeta raíz.

---

Hecho con HTML, CSS y JavaScript, sin dependencias.

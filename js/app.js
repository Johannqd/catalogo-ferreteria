/* =========================================================
   Ferretería · Catálogo estático
   Lógica: carga de datos, render, búsqueda, filtros, orden,
   carrusel de imágenes, variantes (tamaños) con precio de
   venta, detalle (modal) y pedido por WhatsApp.

   Modelo de datos por producto (data/productos.json):
   - imagen      : (string)  imagen única.            [opcional]
   - imagenes    : (array)   varias imágenes -> carrusel. [opcional]
   - precio      : (number)  PRECIO DE VENTA mostrado.  [opcional]
   - precioCosto : (number)  costo interno, NO se muestra. [opcional]
   - variantes   : (array)   tamaños/referencias, cada una con
                   { tamano, referencia, precioCosto, precio, imagen }
                   Si hay variantes, cada una aporta su imagen al
                   carrusel y su precio de venta al selector.
   ========================================================= */

(function () {
  "use strict";

  // ---------- Estado ----------
  const estado = {
    tienda: null,
    categorias: [],
    productos: [],
    categoriaActiva: "todos",
    busqueda: "",
    orden: "destacado",
  };

  // Estado del modal (producto y variante seleccionada)
  let modalProducto = null;
  let modalVarIndex = 0;

  // ---------- Referencias al DOM ----------
  const $ = (sel) => document.querySelector(sel);
  const el = {
    brandNombre: $("#brand-nombre"),
    brandEslogan: $("#brand-eslogan"),
    headerWhatsapp: $("#header-whatsapp"),
    heroTitulo: $("#hero-titulo"),
    heroPdf: $("#hero-pdf"),
    chips: $("#chips-categorias"),
    contador: $("#contador-resultados"),
    orden: $("#orden"),
    grid: $("#grid-productos"),
    sinResultados: $("#sin-resultados"),
    buscador: $("#buscador"),
    modal: $("#modal"),
    modalBody: $("#modal-body"),
    footerNombre: $("#footer-nombre"),
    footerNombre2: $("#footer-nombre-2"),
    footerDireccion: $("#footer-direccion"),
    footerHorario: $("#footer-horario"),
    footerTel: $("#footer-tel"),
    footerEmail: $("#footer-email"),
    footerWhatsapp: $("#footer-whatsapp"),
    anio: $("#anio"),
  };

  // ---------- Utilidades ----------
  const formatearPrecio = (valor, moneda) => {
    try {
      return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: moneda || "COP",
        maximumFractionDigits: 0,
      }).format(valor);
    } catch (e) {
      return "$" + Number(valor).toLocaleString("es-CO");
    }
  };

  const escaparHTML = (texto) =>
    String(texto == null ? "" : texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const normalizar = (texto) =>
    String(texto == null ? "" : texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const linkWhatsApp = (numero, mensaje) =>
    `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

  const nombreCategoria = (id) => {
    const c = estado.categorias.find((c) => c.id === id);
    return c ? c.nombre : id;
  };

  // ---------- Helpers de modelo (imágenes, precios, variantes) ----------
  const tieneVariantes = (p) => Array.isArray(p.variantes) && p.variantes.length > 0;

  // Lista de imágenes para el carrusel (de variantes, de imagenes[] o de imagen)
  function imagenesDe(p) {
    if (tieneVariantes(p)) {
      const imgs = p.variantes.map((v) => v.imagen).filter(Boolean);
      if (imgs.length) return imgs;
    }
    if (Array.isArray(p.imagenes) && p.imagenes.length) return p.imagenes;
    if (p.imagen) return [p.imagen];
    return ["img/placeholder.svg"];
  }

  // Precios de VENTA disponibles (de variantes o del producto)
  function preciosVenta(p) {
    if (tieneVariantes(p)) {
      return p.variantes.map((v) => v.precio).filter((n) => typeof n === "number");
    }
    return typeof p.precio === "number" ? [p.precio] : [];
  }

  const precioMinimo = (p) => {
    const ps = preciosVenta(p);
    return ps.length ? Math.min(...ps) : Infinity;
  };

  // ---------- Carga de datos ----------
  async function cargarDatos() {
    try {
      const resp = await fetch("data/productos.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const data = await resp.json();
      estado.tienda = data.tienda || {};
      estado.categorias = data.categorias || [];
      estado.productos = data.productos || [];
      iniciarUI();
    } catch (err) {
      console.error("Error cargando el catálogo:", err);
      el.contador.textContent = "";
      el.grid.innerHTML = "";
      el.sinResultados.hidden = false;
      el.sinResultados.textContent =
        "No se pudo cargar el catálogo. Si abriste el archivo directamente, usa un servidor local (ver README).";
    }
  }

  // ---------- Inicialización de la interfaz ----------
  function iniciarUI() {
    const t = estado.tienda;

    if (el.brandNombre) el.brandNombre.textContent = t.nombre || "Ferretería";
    if (el.brandEslogan) el.brandEslogan.textContent = t.eslogan || "";
    if (el.heroTitulo && t.eslogan) el.heroTitulo.textContent = t.eslogan;
    document.title = (t.nombre || "Ferretería") + " · Catálogo";

    if (el.heroPdf) {
      if (t.catalogoPdf) {
        el.heroPdf.href = encodeURI(t.catalogoPdf);
        el.heroPdf.hidden = false;
      } else {
        el.heroPdf.hidden = true;
      }
    }

    if (t.whatsapp) {
      const msj = `¡Hola ${t.nombre}! Estoy viendo su catálogo y quisiera más información.`;
      el.headerWhatsapp.href = linkWhatsApp(t.whatsapp, msj);
    }

    if (el.footerNombre) el.footerNombre.textContent = t.nombre || "Ferretería";
    if (el.footerNombre2) el.footerNombre2.textContent = t.nombre || "Ferretería";
    if (el.footerDireccion) el.footerDireccion.textContent = t.direccion ? "📍 " + t.direccion : "";
    if (el.footerHorario) el.footerHorario.textContent = t.horario ? "🕒 " + t.horario : "";
    if (el.footerTel && t.telefono) {
      el.footerTel.textContent = t.telefono;
      el.footerTel.href = "tel:" + t.telefono.replace(/\s+/g, "");
    }
    if (el.footerEmail && t.email) {
      el.footerEmail.textContent = t.email;
      el.footerEmail.href = "mailto:" + t.email;
    }
    if (el.footerWhatsapp && t.whatsapp) {
      el.footerWhatsapp.href = linkWhatsApp(t.whatsapp, `¡Hola ${t.nombre}!`);
    }
    if (el.anio) el.anio.textContent = new Date().getFullYear();

    renderChips();
    enlazarEventos();
    render();
  }

  // ---------- Chips de categoría ----------
  function renderChips() {
    const items = [{ id: "todos", nombre: "Todos", icono: "🏪" }, ...estado.categorias];
    el.chips.innerHTML = items
      .map(
        (c) =>
          `<button class="chip${c.id === estado.categoriaActiva ? " activo" : ""}" data-categoria="${c.id}">` +
          `<span aria-hidden="true">${c.icono || ""}</span> ${escaparHTML(c.nombre)}</button>`
      )
      .join("");
  }

  // ---------- Filtrado y orden ----------
  function obtenerProductosVisibles() {
    let lista = estado.productos.slice();

    if (estado.categoriaActiva !== "todos") {
      lista = lista.filter((p) => p.categoria === estado.categoriaActiva);
    }

    const q = normalizar(estado.busqueda.trim());
    if (q) {
      lista = lista.filter((p) => {
        const campos = [p.nombre, p.marca, p.descripcion, nombreCategoria(p.categoria)];
        if (tieneVariantes(p)) {
          p.variantes.forEach((v) => campos.push(v.tamano, v.referencia));
        }
        return normalizar(campos.join(" ")).includes(q);
      });
    }

    switch (estado.orden) {
      case "precio-asc":
        lista.sort((a, b) => precioMinimo(a) - precioMinimo(b));
        break;
      case "precio-desc":
        lista.sort((a, b) => precioMinimo(b) - precioMinimo(a));
        break;
      case "nombre":
        lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
        break;
      default:
        lista.sort((a, b) => (b.destacado === true) - (a.destacado === true));
    }

    return lista;
  }

  // ---------- Render del grid ----------
  function render() {
    const lista = obtenerProductosVisibles();
    const total = lista.length;
    el.contador.textContent =
      total === 0
        ? "Sin resultados"
        : `${total} producto${total === 1 ? "" : "s"}` +
          (estado.categoriaActiva !== "todos" ? ` en ${nombreCategoria(estado.categoriaActiva)}` : "");
    el.sinResultados.hidden = total !== 0;
    el.grid.innerHTML = lista.map(tarjetaProducto).join("");
  }

  // Carrusel reutilizable (tarjeta o modal)
  function carruselHTML(p, extraClase) {
    const imgs = imagenesDe(p);
    const multi = imgs.length > 1;
    const slides = imgs
      .map(
        (src, i) =>
          `<img class="slide" src="${escaparHTML(src)}" alt="${escaparHTML(p.nombre)} (${i + 1})" loading="lazy" onerror="this.src='img/placeholder.svg'" />`
      )
      .join("");
    const navs = multi
      ? `<button class="carrusel-nav prev" type="button" data-cnav="prev" aria-label="Imagen anterior">‹</button>` +
        `<button class="carrusel-nav next" type="button" data-cnav="next" aria-label="Imagen siguiente">›</button>` +
        `<span class="carrusel-contador">1/${imgs.length}</span>`
      : "";
    const dots = multi
      ? `<div class="carrusel-dots">${imgs.map((_, i) => `<span class="dot${i === 0 ? " activo" : ""}"></span>`).join("")}</div>`
      : "";
    return (
      `<div class="carrusel${extraClase ? " " + extraClase : ""}" data-carrusel data-index="0" data-total="${imgs.length}">` +
      `<div class="carrusel-track">${slides}</div>${navs}${dots}</div>`
    );
  }

  function moverCarrusel(carrusel, dir, abs) {
    const total = parseInt(carrusel.dataset.total, 10) || 1;
    let idx = parseInt(carrusel.dataset.index, 10) || 0;
    idx = typeof abs === "number" ? abs : (idx + dir + total) % total;
    carrusel.dataset.index = idx;
    const track = carrusel.querySelector(".carrusel-track");
    if (track) track.style.transform = `translateX(${-idx * 100}%)`;
    carrusel.querySelectorAll(".carrusel-dots .dot").forEach((d, i) => d.classList.toggle("activo", i === idx));
    const cont = carrusel.querySelector(".carrusel-contador");
    if (cont) cont.textContent = `${idx + 1}/${total}`;
    return idx;
  }

  function precioCardHTML(p) {
    const moneda = estado.tienda.moneda;
    const precios = preciosVenta(p);
    const unidad = escaparHTML(p.unidad || "und");
    if (!precios.length) {
      return `<div class="card-precio card-precio-consultar">Precio: consultar</div>`;
    }
    const min = Math.min(...precios);
    const max = Math.max(...precios);
    if (tieneVariantes(p) && min !== max) {
      return `<div class="card-precio">Desde ${formatearPrecio(min, moneda)} <small>/ ${unidad}</small></div>`;
    }
    return `<div class="card-precio">${formatearPrecio(min, moneda)} <small>/ ${unidad}</small></div>`;
  }

  function tarjetaProducto(p) {
    const badgeDestacado =
      p.destacado && p.stock !== false ? `<span class="badge badge-destacado">Destacado</span>` : "";
    const badgeAgotado = p.stock === false ? `<span class="badge badge-agotado">Agotado</span>` : "";
    const badgeVariantes = tieneVariantes(p)
      ? `<span class="badge badge-variantes">${p.variantes.length} tamaños</span>`
      : "";

    let botonPedir;
    if (p.stock === false) {
      botonPedir = `<button class="btn btn-outline" disabled>Agotado</button>`;
    } else if (tieneVariantes(p)) {
      // Con variantes: abrir detalle para elegir tamaño
      botonPedir = `<button class="btn btn-whatsapp" data-detalle="${p.id}">Pedir</button>`;
    } else {
      botonPedir = `<a class="btn btn-whatsapp" href="${linkPedido(p, null)}" target="_blank" rel="noopener">Pedir</a>`;
    }

    return (
      `<article class="card" data-id="${p.id}">` +
      `<div class="card-media" data-detalle="${p.id}">` +
      carruselHTML(p) +
      `${badgeDestacado}${badgeAgotado}${badgeVariantes}` +
      `</div>` +
      `<div class="card-body">` +
      `<span class="card-marca">${escaparHTML(p.marca || "")}</span>` +
      `<h3 class="card-nombre" data-detalle="${p.id}">${escaparHTML(p.nombre)}</h3>` +
      precioCardHTML(p) +
      `<div class="card-acciones">` +
      `<button class="btn btn-outline" data-detalle="${p.id}">Ver</button>` +
      botonPedir +
      `</div>` +
      `</div>` +
      `</article>`
    );
  }

  // ---------- Mensaje de pedido por WhatsApp ----------
  function linkPedido(p, varIndex) {
    const t = estado.tienda;
    const moneda = t.moneda;
    let lineas = `• ${p.nombre}${p.marca ? " (" + p.marca + ")" : ""}\n`;
    let precio;
    let refExtra = "";

    if (varIndex != null && tieneVariantes(p)) {
      const v = p.variantes[varIndex] || p.variantes[0];
      if (v.tamano || v.referencia) {
        lineas += `• Tamaño/Ref: ${[v.tamano, v.referencia].filter(Boolean).join(" · ")}\n`;
      }
      precio = v.precio;
      if (v.referencia) refExtra = " / " + v.referencia;
    } else {
      precio = p.precio;
    }

    if (typeof precio === "number") {
      lineas += `• Precio: ${formatearPrecio(precio, moneda)} / ${p.unidad || "und"}\n`;
    }
    lineas += `• Código: ${p.id}${refExtra}\n`;

    const mensaje = `¡Hola ${t.nombre}! Quiero pedir:\n` + lineas + `\n¿Tienen disponibilidad?`;
    return linkWhatsApp(t.whatsapp, mensaje);
  }

  // ---------- Modal de detalle ----------
  function abrirDetalle(id) {
    const p = estado.productos.find((x) => x.id === id);
    if (!p) return;
    modalProducto = p;
    modalVarIndex = 0;

    const disponibilidad =
      p.stock === false
        ? `<p class="modal-meta" style="color:var(--color-agotado)">● Agotado actualmente</p>`
        : `<p class="modal-meta" style="color:var(--color-exito)">● Disponible</p>`;

    let variantesHTML = "";
    if (tieneVariantes(p)) {
      const moneda = estado.tienda.moneda;
      const botones = p.variantes
        .map((v, i) => {
          const etiqueta = v.tamano || v.referencia || "Opción " + (i + 1);
          const precioTxt = typeof v.precio === "number" ? " · " + formatearPrecio(v.precio, moneda) : "";
          return `<button type="button" class="variante${i === 0 ? " activo" : ""}" data-variante="${i}">${escaparHTML(etiqueta)}${precioTxt}</button>`;
        })
        .join("");
      variantesHTML = `<p class="modal-meta" style="margin-top:0.8rem">Elige el tamaño / referencia:</p><div class="variantes" id="modal-variantes">${botones}</div>`;
    }

    el.modalBody.innerHTML =
      carruselHTML(p, "carrusel-modal") +
      `<span class="card-marca">${escaparHTML(p.marca || "")} · ${escaparHTML(nombreCategoria(p.categoria))}</span>` +
      `<h2 id="modal-titulo">${escaparHTML(p.nombre)}</h2>` +
      `<div class="modal-precio" id="modal-precio"></div>` +
      disponibilidad +
      variantesHTML +
      `<p class="modal-meta" id="modal-codigo"></p>` +
      `<p class="modal-desc">${escaparHTML(p.descripcion || "")}</p>` +
      `<div id="modal-pedir-wrap"></div>`;

    refrescarModal();
    el.modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  // Actualiza precio, código y botón de pedido según la variante elegida
  function refrescarModal() {
    const p = modalProducto;
    if (!p) return;
    const moneda = estado.tienda.moneda;
    const unidad = escaparHTML(p.unidad || "und");

    let precio;
    let refExtra = "";
    if (tieneVariantes(p)) {
      const v = p.variantes[modalVarIndex] || p.variantes[0];
      precio = v.precio;
      if (v.referencia) refExtra = " / " + escaparHTML(v.referencia);
    } else {
      precio = p.precio;
    }

    const precioEl = document.getElementById("modal-precio");
    if (precioEl) {
      precioEl.innerHTML =
        typeof precio === "number"
          ? `${formatearPrecio(precio, moneda)} <small style="font-size:0.9rem;font-weight:500;color:var(--color-texto-suave)">/ ${unidad}</small>`
          : `<span style="font-size:1.05rem;color:var(--color-texto-suave)">Precio: consultar</span>`;
    }

    const codEl = document.getElementById("modal-codigo");
    if (codEl) codEl.textContent = "Código: " + p.id + (refExtra ? refExtra.replace(/&#039;|&quot;/g, "") : "");

    const wrap = document.getElementById("modal-pedir-wrap");
    if (wrap) {
      wrap.innerHTML =
        p.stock === false
          ? `<button class="btn btn-outline" disabled>Producto agotado</button>`
          : `<a class="btn btn-whatsapp" href="${linkPedido(p, tieneVariantes(p) ? modalVarIndex : null)}" target="_blank" rel="noopener">💬 Pedir por WhatsApp</a>`;
    }
  }

  function cerrarDetalle() {
    el.modal.hidden = true;
    document.body.style.overflow = "";
    modalProducto = null;
  }

  // ---------- Eventos ----------
  function enlazarEventos() {
    el.chips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-categoria]");
      if (!btn) return;
      estado.categoriaActiva = btn.dataset.categoria;
      renderChips();
      render();
    });

    el.buscador.addEventListener("input", (e) => {
      estado.busqueda = e.target.value;
      render();
    });

    el.orden.addEventListener("change", (e) => {
      estado.orden = e.target.value;
      render();
    });

    // Grid: carrusel y apertura de detalle (delegación)
    el.grid.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-cnav]");
      if (nav) {
        const c = nav.closest("[data-carrusel]");
        if (c) moverCarrusel(c, nav.dataset.cnav === "next" ? 1 : -1);
        return;
      }
      const trigger = e.target.closest("[data-detalle]");
      if (trigger) abrirDetalle(trigger.dataset.detalle);
    });

    // Modal: carrusel, variantes y cierre (delegación)
    el.modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-cerrar-modal]")) {
        cerrarDetalle();
        return;
      }
      const nav = e.target.closest("[data-cnav]");
      if (nav) {
        const c = nav.closest("[data-carrusel]");
        if (c) {
          const idx = moverCarrusel(c, nav.dataset.cnav === "next" ? 1 : -1);
          sincronizarVarianteDesdeCarrusel(idx);
        }
        return;
      }
      const variante = e.target.closest("[data-variante]");
      if (variante) {
        modalVarIndex = parseInt(variante.dataset.variante, 10) || 0;
        const cont = el.modalBody.querySelector("[data-carrusel]");
        if (cont) moverCarrusel(cont, 0, modalVarIndex);
        el.modalBody
          .querySelectorAll("[data-variante]")
          .forEach((b) => b.classList.toggle("activo", b === variante));
        refrescarModal();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.modal.hidden) cerrarDetalle();
    });
  }

  // Al navegar el carrusel del modal, si hay variantes mantenemos sincronía
  function sincronizarVarianteDesdeCarrusel(idx) {
    const p = modalProducto;
    if (!p || !tieneVariantes(p)) return;
    if (idx < 0 || idx >= p.variantes.length) return;
    modalVarIndex = idx;
    el.modalBody
      .querySelectorAll("[data-variante]")
      .forEach((b) => b.classList.toggle("activo", parseInt(b.dataset.variante, 10) === idx));
    refrescarModal();
  }

  // ---------- Arranque ----------
  document.addEventListener("DOMContentLoaded", cargarDatos);
})();

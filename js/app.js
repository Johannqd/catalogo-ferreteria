/* =========================================================
   Ferretería El Tornillo · Catálogo estático
   Lógica: carga de datos, render, búsqueda, filtros,
   orden, detalle (modal) y pedido por WhatsApp.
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
    // footer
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
    String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  // Quita tildes y pasa a minúsculas para búsquedas tolerantes
  const normalizar = (texto) =>
    String(texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const linkWhatsApp = (numero, mensaje) =>
    `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

  const nombreCategoria = (id) => {
    const c = estado.categorias.find((c) => c.id === id);
    return c ? c.nombre : id;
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

    // Marca y hero
    if (el.brandNombre) el.brandNombre.textContent = t.nombre || "Ferretería";
    if (el.brandEslogan) el.brandEslogan.textContent = t.eslogan || "";
    if (el.heroTitulo && t.eslogan) el.heroTitulo.textContent = t.eslogan;
    document.title = (t.nombre || "Ferretería") + " · Catálogo";

    // Botón de descarga del catálogo PDF (si existe)
    if (el.heroPdf) {
      if (t.catalogoPdf) {
        el.heroPdf.href = encodeURI(t.catalogoPdf);
        el.heroPdf.hidden = false;
      } else {
        el.heroPdf.hidden = true;
      }
    }

    // WhatsApp del header
    if (t.whatsapp) {
      const msj = `¡Hola ${t.nombre}! Estoy viendo su catálogo y quisiera más información.`;
      el.headerWhatsapp.href = linkWhatsApp(t.whatsapp, msj);
    }

    // Footer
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

  // ---------- Render de chips de categoría ----------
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

    // Filtro por categoría
    if (estado.categoriaActiva !== "todos") {
      lista = lista.filter((p) => p.categoria === estado.categoriaActiva);
    }

    // Filtro por búsqueda (nombre, marca, descripción, categoría)
    const q = normalizar(estado.busqueda.trim());
    if (q) {
      lista = lista.filter((p) => {
        const campos = [p.nombre, p.marca, p.descripcion, nombreCategoria(p.categoria)];
        return normalizar(campos.join(" ")).includes(q);
      });
    }

    // Orden
    switch (estado.orden) {
      case "precio-asc":
        lista.sort((a, b) => a.precio - b.precio);
        break;
      case "precio-desc":
        lista.sort((a, b) => b.precio - a.precio);
        break;
      case "nombre":
        lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
        break;
      default: // destacado
        lista.sort((a, b) => (b.destacado === true) - (a.destacado === true));
    }

    return lista;
  }

  // ---------- Render del grid ----------
  function render() {
    const lista = obtenerProductosVisibles();

    // Contador
    const total = lista.length;
    el.contador.textContent =
      total === 0
        ? "Sin resultados"
        : `${total} producto${total === 1 ? "" : "s"}` +
          (estado.categoriaActiva !== "todos"
            ? ` en ${nombreCategoria(estado.categoriaActiva)}`
            : "");

    // Estado vacío
    el.sinResultados.hidden = total !== 0;

    el.grid.innerHTML = lista.map(tarjetaProducto).join("");
  }

  function tarjetaProducto(p) {
    const precio = formatearPrecio(p.precio, estado.tienda.moneda);
    const badgeDestacado =
      p.destacado && p.stock !== false
        ? `<span class="badge badge-destacado">Destacado</span>`
        : "";
    const badgeAgotado =
      p.stock === false ? `<span class="badge badge-agotado">Agotado</span>` : "";

    const botonPedir =
      p.stock === false
        ? `<button class="btn btn-outline" disabled>Agotado</button>`
        : `<a class="btn btn-whatsapp" href="${linkPedido(p)}" target="_blank" rel="noopener">Pedir</a>`;

    return (
      `<article class="card" data-id="${p.id}">` +
      `<div class="card-img" data-detalle="${p.id}">` +
      `<img src="${escaparHTML(p.imagen)}" alt="${escaparHTML(p.nombre)}" loading="lazy" onerror="this.src='img/placeholder.svg'" />` +
      `${badgeDestacado}${badgeAgotado}` +
      `</div>` +
      `<div class="card-body">` +
      `<span class="card-marca">${escaparHTML(p.marca || "")}</span>` +
      `<h3 class="card-nombre" data-detalle="${p.id}">${escaparHTML(p.nombre)}</h3>` +
      `<div class="card-precio">${precio} <small>/ ${escaparHTML(p.unidad || "und")}</small></div>` +
      `<div class="card-acciones">` +
      `<button class="btn btn-outline" data-detalle="${p.id}">Ver</button>` +
      botonPedir +
      `</div>` +
      `</div>` +
      `</article>`
    );
  }

  // ---------- Mensaje de pedido por WhatsApp ----------
  function linkPedido(p) {
    const t = estado.tienda;
    const precio = formatearPrecio(p.precio, t.moneda);
    const mensaje =
      `¡Hola ${t.nombre}! Quiero pedir:\n` +
      `• ${p.nombre} (${p.marca || "s/m"})\n` +
      `• Precio: ${precio} / ${p.unidad || "und"}\n` +
      `• Código: ${p.id}\n\n¿Tienen disponibilidad?`;
    return linkWhatsApp(t.whatsapp, mensaje);
  }

  // ---------- Modal de detalle ----------
  function abrirDetalle(id) {
    const p = estado.productos.find((x) => x.id === id);
    if (!p) return;
    const precio = formatearPrecio(p.precio, estado.tienda.moneda);
    const disponibilidad =
      p.stock === false
        ? `<p class="modal-meta" style="color:var(--color-agotado)">● Agotado actualmente</p>`
        : `<p class="modal-meta" style="color:var(--color-exito)">● Disponible</p>`;

    const accionPedido =
      p.stock === false
        ? `<button class="btn btn-outline" disabled>Producto agotado</button>`
        : `<a class="btn btn-whatsapp" href="${linkPedido(p)}" target="_blank" rel="noopener">💬 Pedir por WhatsApp</a>`;

    el.modalBody.innerHTML =
      `<img class="modal-img" src="${escaparHTML(p.imagen)}" alt="${escaparHTML(p.nombre)}" onerror="this.src='img/placeholder.svg'" />` +
      `<span class="card-marca">${escaparHTML(p.marca || "")} · ${escaparHTML(nombreCategoria(p.categoria))}</span>` +
      `<h2 id="modal-titulo">${escaparHTML(p.nombre)}</h2>` +
      `<div class="modal-precio">${precio} <small style="font-size:0.9rem;font-weight:500;color:var(--color-texto-suave)">/ ${escaparHTML(p.unidad || "und")}</small></div>` +
      disponibilidad +
      `<p class="modal-meta">Código: ${escaparHTML(p.id)}</p>` +
      `<p class="modal-desc">${escaparHTML(p.descripcion || "")}</p>` +
      accionPedido;

    el.modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function cerrarDetalle() {
    el.modal.hidden = true;
    document.body.style.overflow = "";
  }

  // ---------- Eventos ----------
  function enlazarEventos() {
    // Chips de categoría (delegación)
    el.chips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-categoria]");
      if (!btn) return;
      estado.categoriaActiva = btn.dataset.categoria;
      renderChips();
      render();
    });

    // Búsqueda
    el.buscador.addEventListener("input", (e) => {
      estado.busqueda = e.target.value;
      render();
    });

    // Orden
    el.orden.addEventListener("change", (e) => {
      estado.orden = e.target.value;
      render();
    });

    // Detalle (delegación en el grid)
    el.grid.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-detalle]");
      if (!trigger) return;
      abrirDetalle(trigger.dataset.detalle);
    });

    // Cerrar modal
    el.modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-cerrar-modal]")) cerrarDetalle();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.modal.hidden) cerrarDetalle();
    });
  }

  // ---------- Arranque ----------
  document.addEventListener("DOMContentLoaded", cargarDatos);
})();

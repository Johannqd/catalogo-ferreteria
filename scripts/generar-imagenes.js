/* =========================================================
   Generador de imágenes SVG ilustrativas por producto.
   Lee data/productos.json y crea un SVG en img/ por cada
   producto (usando el campo "imagen" como ruta de salida).
   Uso:  node scripts/generar-imagenes.js
   ========================================================= */

const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..");
const DATA = path.join(RAIZ, "data", "productos.json");

// Icono representativo por categoría (emoji dibujado como texto en el SVG)
const ICONO_CATEGORIA = {
  herramientas: "🛠️",
  electricos: "💡",
  plomeria: "🚰",
  pinturas: "🎨",
  tornilleria: "🔩",
  construccion: "🧱",
  seguridad: "🦺",
  jardin: "🌱",
};

// Color de fondo suave por categoría
const COLOR_CATEGORIA = {
  herramientas: "#fdebd0",
  electricos: "#fef9e7",
  plomeria: "#eaf2f8",
  pinturas: "#fdedec",
  tornilleria: "#f4f6f7",
  construccion: "#f2f3f4",
  seguridad: "#fef5e7",
  jardin: "#eafaf1",
};

function escapar(t) {
  return String(t)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Divide el nombre en líneas de máx ~18 caracteres para que quepa
function dividirTexto(texto, max = 18) {
  const palabras = String(texto).split(/\s+/);
  const lineas = [];
  let actual = "";
  for (const palabra of palabras) {
    if ((actual + " " + palabra).trim().length > max) {
      if (actual) lineas.push(actual.trim());
      actual = palabra;
    } else {
      actual = (actual + " " + palabra).trim();
    }
  }
  if (actual) lineas.push(actual.trim());
  return lineas.slice(0, 3);
}

function svgProducto(p) {
  const icono = ICONO_CATEGORIA[p.categoria] || "🔧";
  const fondo = COLOR_CATEGORIA[p.categoria] || "#eef1f4";
  const lineas = dividirTexto(p.nombre);
  const tspans = lineas
    .map(
      (l, i) =>
        `<tspan x="200" dy="${i === 0 ? 0 : 22}">${escapar(l)}</tspan>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img" aria-label="${escapar(
    p.nombre
  )}">
  <rect width="400" height="300" fill="${fondo}"/>
  <circle cx="200" cy="118" r="64" fill="#ffffff" stroke="#d35400" stroke-width="3"/>
  <text x="200" y="124" font-size="64" text-anchor="middle" dominant-baseline="middle">${icono}</text>
  <text x="200" y="220" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" fill="#2c3e50" text-anchor="middle">${tspans}</text>
</svg>
`;
}

function main() {
  const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
  const productos = data.productos || [];
  let creados = 0;

  for (const p of productos) {
    if (!p.imagen) continue;
    const destino = path.join(RAIZ, p.imagen);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, svgProducto(p), "utf8");
    creados++;
  }

  console.log(`Generadas ${creados} imágenes SVG en img/`);
}

main();

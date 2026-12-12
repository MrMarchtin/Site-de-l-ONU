// Import d'images : redimensionnement et compression dans le navigateur.
// L'image est stockée sous forme de texte (data URL) directement dans Firestore : aucun stockage de fichiers nécessaire.
import { toast } from "./common.js";

// Formats cibles (largeur x hauteur) et taille maximale du texte produit
export const IMG = {
  avatar:        { width: 256,  height: 256, maxChars: 40000 },
  banner:        { width: 1200, height: 300, maxChars: 120000 },
  logo:          { width: 256,  height: 256, maxChars: 40000 },
  factionBanner: { width: 1200, height: 300, maxChars: 120000 }
};

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Fichier image illisible.")); };
    img.src = url;
  });
}

export async function fileToDataUrl(file, { width, height, maxChars }) {
  if (!file.type.startsWith("image/")) throw new Error("Ce fichier n’est pas une image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Image trop lourde (15 Mo maximum).");
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  for (let scale = 1; scale >= 0.4; scale -= 0.15) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#150e27";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const r = Math.max(canvas.width / img.width, canvas.height / img.height); // recadrage centré
    const dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) {
      const url = canvas.toDataURL("image/jpeg", q);
      if (url.length <= maxChars) return url;
    }
  }
  throw new Error("Cette image est trop détaillée. Essayez-en une plus simple.");
}

// Branche un <input type="file"> : à chaque choix, l'image est compressée puis passée à onData(dataUrl)
export function wireImageInput(input, cfg, onData) {
  input.addEventListener("change", async () => {
    const f = input.files[0];
    input.value = "";
    if (!f) return;
    try { onData(await fileToDataUrl(f, cfg)); }
    catch (e) { toast(e.message || "Import impossible.", "error"); }
  });
}

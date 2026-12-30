import './api/setupAxios' // debe ir primero
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Tras publicar una versión nueva, una pestaña abierta pide archivos que ya no
// existen: se recarga una vez para tomar la versión actual.
window.addEventListener("vite:preloadError", (evento) => {
  const ultima = Number(sessionStorage.getItem("recarga-version")) || 0;
  if (Date.now() - ultima < 30_000) return;
  sessionStorage.setItem("recarga-version", String(Date.now()));
  evento.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);

// Copia de seguridad de Holí: todos los datos viven en el localStorage del
// iPhone. Esto los guarda en un archivo (.json) que la persona puede dejar en
// Archivos / iCloud / WhatsApp, y luego restaurarlos en este u otro celular.

const STORAGE_KEY = 'mdb_state_v1';
const BACKUP_KIND = 'holi-backup';

// Campos de la interfaz que no vale la pena restaurar (paneles abiertos, etc.).
const UI_ONLY = ['medModalOpen', 'editingMedId', 'medForm', 'settingsOpen', 'generalSubOpen', 'legalOpen'];

export function buildBackup(state) {
  const data = { ...state };
  UI_ONLY.forEach((k) => delete data[k]);
  return JSON.stringify({ kind: BACKUP_KIND, version: 1, createdAt: new Date().toISOString(), data });
}

function backupFileName() {
  return `holi-copia-${new Date().toISOString().slice(0, 10)}.json`;
}

// Comparte el archivo (iPhone: "Guardar en Archivos", AirDrop, WhatsApp…);
// si el navegador no puede compartir archivos, lo descarga.
export async function saveBackup(state) {
  const content = buildBackup(state);
  const file = new File([content], backupFileName(), { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Copia de seguridad de Holí' });
      return 'shared';
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return 'cancelled';
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

// Lee un archivo de copia y devuelve { ok, data, createdAt } o { ok:false, message }.
export async function readBackupFile(file) {
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed?.kind !== BACKUP_KIND || typeof parsed.data !== 'object' || !parsed.data) {
      return { ok: false, message: 'Ese archivo no es una copia de Holí.' };
    }
    return { ok: true, data: parsed.data, createdAt: parsed.createdAt };
  } catch {
    return { ok: false, message: 'No se pudo leer el archivo.' };
  }
}

// Reemplaza los datos actuales por los de la copia y recarga la app.
export function restoreBackup(data) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, onboardingDone: true }));
  window.location.reload();
}

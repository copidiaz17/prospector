import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const db = new Database(join(__dirname, 'prospector.db'))

db.pragma('journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS busquedas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rubro TEXT NOT NULL,
    ciudad TEXT NOT NULL,
    sistema TEXT NOT NULL,
    descripcion_sistema TEXT,
    total_encontrados INTEGER DEFAULT 0,
    estado TEXT DEFAULT 'pendiente',
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS prospectos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    busqueda_id INTEGER NOT NULL,
    nombre TEXT,
    direccion TEXT,
    telefono TEXT,
    sitio_web TEXT,
    calificacion TEXT,
    total_resenas TEXT,
    mensaje_whatsapp TEXT,
    estado TEXT DEFAULT 'pendiente',
    notas TEXT,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (busqueda_id) REFERENCES busquedas(id)
  );
`)

export default db

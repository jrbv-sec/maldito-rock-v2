# Maldito Rock 2.0 — versión de prueba

Esta carpeta contiene una versión alternativa de la web. **No reemplaza ni modifica el sitio actual**.

## Contenido
- `index.html`: estructura de la página.
- `css/styles.css`: diseño responsive Dark Rock Premium.
- `js/app.js`: buscador, filtros, novedades, carga progresiva y enlaces personalizados a WhatsApp.
- `data/catalog.json`: los 11.643 registros extraídos del catálogo original.
- `data/covers.json`: manifiesto para asociar portadas verificadas.
- `scripts/enrich_covers.py`: herramienta opcional para buscar coincidencias en MusicBrainz/Cover Art Archive y generar una planilla de revisión.

## Probar localmente
No abras `index.html` con doble clic porque el navegador puede bloquear `fetch()` de los archivos JSON. Desde esta carpeta ejecuta:

```bash
python -m http.server 8000
```

Luego visita `http://localhost:8000`.

## Publicar como prueba sin tocar la web actual
En GitHub crea una rama nueva llamada `preview-v2` (o un repositorio público separado). Sube el contenido de esta carpeta a esa rama y configura GitHub Pages para publicar desde `preview-v2` / root. Si GitHub Pages permite publicar desde una rama, la URL de proyecto seguirá siendo el mismo sitio pero con los archivos de esa rama; por eso, para conservar la web pública actual sin riesgo, **recomiendo un repositorio de prueba separado**, por ejemplo `maldito-rock-v2-preview`, y activar Pages allí. No cambies la configuración Pages del repositorio actual.

## Portadas: estrategia mixta
El catálogo muestra una carátula gráfica temporal cuando no existe una portada verificada. Para incorporar imágenes, añade entradas a `data/covers.json` con la forma:

```json
{
  "covers": {
    "CODIGO_DE_BARRAS": {
      "url": "https://servidor-autorizado/portada.jpg",
      "source": "Nombre de la fuente",
      "verified": true
    }
  }
}
```

No se debe interpretar que una imagen encontrada en Internet es automáticamente libre de derechos. Antes de publicar imágenes en una web comercial, verifica la licencia, los permisos y las condiciones de la fuente. El script de búsqueda solo prepara coincidencias candidatas; no descarga ni publica imágenes automáticamente.

## Datos y contacto
Se conservaron los datos del catálogo y el WhatsApp que aparecía en la versión original: +56 9 8247 5493. Verifica que el número siga siendo el correcto antes de publicar la prueba.

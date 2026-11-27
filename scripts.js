// ======================================================
// CONFIGURACIÓN DEL MAPA
// ======================================================

function limitesAnchoPanel() {
    var maximo = window.innerWidth <= 760 ? Math.min(600, window.innerWidth * 0.88) : Math.min(600, window.innerWidth * 0.68);
    return { minimo: Math.min(240, maximo), maximo: maximo };
}

try {
    var anchoPanelGuardado = Number(localStorage.getItem('geovisor-san-pedro-sidebar-width'));
    if (Number.isFinite(anchoPanelGuardado) && anchoPanelGuardado > 0) {
        var limitesAnchoGuardado = limitesAnchoPanel();
        var anchoInicialGuardado = Math.max(limitesAnchoGuardado.minimo, Math.min(limitesAnchoGuardado.maximo, anchoPanelGuardado));
        document.documentElement.style.setProperty('--sidebar-w', anchoInicialGuardado + 'px');
    }
} catch (error) {}

var map = L.map('map', {
    preferCanvas: true,
    zoomControl: false,
    attributionControl: true,
    maxZoom: 20,
    minZoom: 2
}).setView([6.46, -75.56], 12);

var sidebarResizer = document.getElementById('sidebar-resizer');
var workspaceElement = document.getElementById('workspace');
var sidebarResizeFrame = 0;
var sidebarPendingWidth = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')) || 350;
function aplicarAnchoPanel(ancho) {
    var limites = limitesAnchoPanel();
    sidebarPendingWidth = Math.max(limites.minimo, Math.min(limites.maximo, ancho));
    document.documentElement.style.setProperty('--sidebar-w', sidebarPendingWidth + 'px');
    sidebarResizer.setAttribute('aria-valuemax', String(Math.round(limites.maximo)));
    sidebarResizer.setAttribute('aria-valuemin', String(Math.round(limites.minimo)));
    sidebarResizer.setAttribute('aria-valuenow', String(Math.round(sidebarPendingWidth)));
    if (!sidebarResizeFrame) {
        sidebarResizeFrame = window.requestAnimationFrame(function () {
            sidebarResizeFrame = 0;
            map.invalidateSize({ pan: false });
        });
    }
}
function guardarAnchoPanel() {
    try { localStorage.setItem('geovisor-san-pedro-sidebar-width', String(Math.round(sidebarPendingWidth))); } catch (error) {}
    workspaceElement.classList.remove('sidebar-resizing');
    document.body.classList.remove('sidebar-resizing');
    map.invalidateSize({ pan: false });
}
sidebarResizer.setAttribute('aria-valuenow', String(Math.round(sidebarPendingWidth)));
sidebarResizer.addEventListener('pointerdown', function (event) {
    if (workspaceElement.classList.contains('collapsed')) return;
    event.preventDefault();
    L.DomEvent.stopPropagation(event);
    sidebarResizer.setPointerCapture(event.pointerId);
    workspaceElement.classList.add('sidebar-resizing');
    document.body.classList.add('sidebar-resizing');
});
sidebarResizer.addEventListener('pointermove', function (event) {
    if (!sidebarResizer.hasPointerCapture(event.pointerId)) return;
    var bounds = workspaceElement.getBoundingClientRect();
    aplicarAnchoPanel(event.clientX - bounds.left);
});
sidebarResizer.addEventListener('pointerup', guardarAnchoPanel);
sidebarResizer.addEventListener('pointercancel', guardarAnchoPanel);
sidebarResizer.addEventListener('keydown', function (event) {
    var anchoActual = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')) || 350;
    var limites = limitesAnchoPanel();
    if (event.key === 'ArrowLeft') {
        event.preventDefault(); aplicarAnchoPanel(anchoActual - 20);
    } else if (event.key === 'ArrowRight') {
        event.preventDefault(); aplicarAnchoPanel(anchoActual + 20);
    } else if (event.key === 'Home') {
        event.preventDefault(); aplicarAnchoPanel(limites.minimo);
    } else if (event.key === 'End') {
        event.preventDefault(); aplicarAnchoPanel(limites.maximo);
    } else {
        return;
    }
    guardarAnchoPanel();
});
window.addEventListener('resize', function () {
    var limites = limitesAnchoPanel();
    var actual = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')) || 350;
    if (actual > limites.maximo || actual < limites.minimo) aplicarAnchoPanel(actual);
});

var labelsPane = map.createPane('labelsPane');
labelsPane.style.zIndex = 450;
labelsPane.style.pointerEvents = 'none';

var controlEscala = L.control.scale({
    position: 'bottomright',
    imperial: false
}).addTo(map);
document.getElementById('sidebar-scale').appendChild(controlEscala._container);

var mapBounds = L.latLngBounds([
    [6.34, -75.72],
    [6.59, -75.39]
]);

// ======================================================
// MAPA BASE - ESRI WORLD IMAGER
// ======================================================

var Esri_WorldImagery = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
        attribution:
            'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, ' +
            'AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, ' +
            'and the GIS User Community'
    }
);

var Esri_ReferenceLabels = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Sources: Esri, Garmin, HERE, &copy; OpenStreetMap contributors, GIS user community', pane: 'labelsPane' }
);

var Esri_ImageryConEtiquetas = L.layerGroup([Esri_WorldImagery, Esri_ReferenceLabels]);

var Esri_WorldTopoMap = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, FAO, NOAA, USGS, EPA, NPS' }
);

var Esri_WorldStreetMap = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, FAO, NOAA, USGS, EPA, NPS' }
);

var Esri_WorldTerrain = L.tileLayer(
    'https://services.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles &copy; Esri &mdash; Esri, USGS, NOAA', maxNativeZoom: 13, maxZoom: 20 }
);

var Esri_WorldGrayCanvas = L.tileLayer(
    'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin', maxNativeZoom: 16, maxZoom: 20 }
);

var CartoDB_Voyager = L.tileLayer(
    'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    }
);

// Deja una base visible para que el mapa abra con contexto geográfico.
Esri_ImageryConEtiquetas.addTo(map);

// ======================================================
// GRUPO GENERAL DE CAPAS
// ======================================================

var capas = {};
var atributosCapas = {};
var archivosDescargaCapas = {};
var leyendasCapas = {};
var capasDeUsuario = L.featureGroup().addTo(map);


// ======================================================
// FUNCIÓN PARA MOSTRAR LOS ATRIBUTOS DEL SHAPEFILE
// ======================================================

function mostrarAtributos(feature, layer) {

    var contenido = document.createElement('pre');

    contenido.textContent =
        Object.entries(feature.properties || {})
            .map(function ([campo, valor]) {
                return campo + ': ' + valor;
            })
            .join('\n');

    layer.bindPopup(contenido);
}


// ======================================================
// CARGAR SHAPEFILE .ZIP
// ======================================================

function cargarShapefile(ruta, nombre, opciones) {

    opciones = opciones || {};

    var registros = [];
    var grupo = new L.Shapefile(ruta, {
        onEachFeature: function (feature, layer) {
            mostrarAtributos(feature, layer);
            var propiedades = feature.properties || {};
            if (Object.keys(propiedades).length) registros.push(propiedades);
        },
        style: opciones.style || {
            color: '#78988b',
            weight: 2,
            opacity: 0.9,
            fillOpacity: 0.18
        }
    });

    capas[nombre] = grupo;
    var estiloLeyenda = opciones.style || {};
    leyendasCapas[nombre] = { tipo: 'vector', geometria: opciones.geometria || (estiloLeyenda.fillOpacity > 0 ? 'area' : 'linea'), color: estiloLeyenda.fillColor || estiloLeyenda.color || '#78988b', fill: estiloLeyenda.fillColor || estiloLeyenda.color || '#78988b' };
    atributosCapas[nombre] = registros;
    archivosDescargaCapas[nombre] = ruta;

    grupo.on('data:loaded', function () {
        atributosCapas[nombre] = registros;
        if (opciones.ajustarVista) {
            map.fitBounds(grupo.getBounds(), { padding: [28, 28], maxZoom: 13 });
            mapBounds = grupo.getBounds();
        }
        actualizarPanelCapas();
    });

    if (opciones.visible === true) {
        grupo.addTo(map);
    }

    return grupo;
}

// Algunos ZIP contienen varios shapefiles; shpjs los devuelve como un objeto
// con una colección GeoJSON por cada nombre. Se agrupan bajo una sola casilla.
function cargarShapefileMultiple(ruta, nombre, opciones) {
    opciones = opciones || {};
    var grupo = L.featureGroup();
    var registros = [];
    var estilo = opciones.style || { color: '#78988b', weight: 2, fillOpacity: 0.18 };
    capas[nombre] = grupo;
    leyendasCapas[nombre] = { tipo: 'vector', geometria: opciones.geometria || (estilo.fillOpacity > 0 ? 'area' : 'linea'), color: estilo.fillColor || estilo.color || '#78988b', fill: estilo.fillColor || estilo.color || '#78988b' };
    atributosCapas[nombre] = registros;
    archivosDescargaCapas[nombre] = ruta;

    shp(ruta).then(function (datos) {
        var colecciones = datos && datos.type === 'FeatureCollection'
            ? [datos]
            : Object.keys(datos || {}).map(function (clave) { return datos[clave]; });
        colecciones.forEach(function (coleccion) {
            if (!coleccion || coleccion.type !== 'FeatureCollection') return;
            coleccion.features.forEach(function (feature) {
                var propiedades = feature.properties || {};
                if (Object.keys(propiedades).length) registros.push(propiedades);
                var elemento = L.geoJSON(feature, {
                    style: estilo,
                    onEachFeature: function (entidad, layer) { mostrarAtributos(entidad, layer); }
                });
                elemento.eachLayer(function (layer) { grupo.addLayer(layer); });
            });
        });
        if (opciones.visible === true) grupo.addTo(map);
        actualizarPanelCapas();
    }).catch(function (error) {
        console.error('No se pudo cargar ' + ruta + ':', error);
        setStatus('No se pudo cargar la capa ' + nombre + '. Revisa que el archivo exista.');
    });
    return grupo;
}


// ======================================================
// CARGA DE CAPAS VECTORIALES DE LA CARPETA date
// ======================================================

// Coloca aquí los nombres de tus archivos ZIP.
//
// Ejemplo:
//
// var expansion = cargarShapefile(
//     'data/AREA_EXPANSION_ROBLEDO_43262.zip',
//     'Área de expansión'
// );

cargarShapefile(
    'date/Limites_San_pedro.zip',
    'Límites San Pedro',
    {
        style: {
            color: '#78988b',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.04
        },
        ajustarVista: true
    }
);

cargarShapefile(
    'date/Limite_urbano.zip',
    'Límite urbano',
    {
        style: {
            color: '#a99bb8',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.22
        }
    }
);

cargarShapefile(
    'date/POMCA.zip',
    'POMCA',
    {
        style: {
            color: '#c58e8d',
            weight: 2,
            opacity: 0.9,
            fillOpacity: 0.18
        }
    }
);

cargarShapefile('date/100  AÑOS.zip', 'Inundación · 100 años', {
    style: { color: '#a99bb8', weight: 2, fillColor: '#d9cde2', fillOpacity: 0.35 }
});

cargarShapefile('date/2,33 AÑOS.zip', 'Inundación · 2,33 años', {
    style: { color: '#7eaab2', weight: 2, fillColor: '#c5dde0', fillOpacity: 0.38 }
});

cargarShapefile('date/COND INUNDACION GENERAL.zip', 'Condición de inundación', {
    style: { color: '#829dbb', weight: 2, fillColor: '#cbd8e5', fillOpacity: 0.36 },
    visible: false
});

cargarShapefile('date/COND TORREN GENERAL.zip', 'Condición torrencial', {
    style: { color: '#c39872', weight: 2, fillColor: '#e5d2bb', fillOpacity: 0.36 },
    visible: false
});

cargarShapefile('date/DRENAJES QUEBRADAS EOT 2000.zip', 'Drenajes y quebradas · EOT 2000', {
    style: { color: '#7daab0', weight: 2, opacity: 0.9 },
    visible: false
});

cargarShapefile(
    'date/Lotes Urbanos.zip',
    'Lotes urbanos proyectados',
    { geometria: 'area', style: { color: '#171a16', weight: 1.5, opacity: 1, fillColor: '#171a16', fillOpacity: 0 }, visible: false }
);

cargarShapefile(
    'date/Construcciones.zip',
    'Construcciones',
    { geometria: 'area', style: { color: '#c60000', weight: 1, opacity: 0.95, fillColor: '#ff1a1a', fillOpacity: 0.72 }, visible: false }
);

cargarShapefileMultiple(
    'date/Retiro Quebradas.zip',
    'Retiros de quebradas',
    { style: { color: '#468b83', weight: 2, opacity: 0.95, fillColor: '#8dc9b5', fillOpacity: 0.32 }, visible: false }
);


// ======================================================
// FUNCIÓN PARA CARGAR GEOTIFF
// ======================================================

var limitesRasters = L.latLngBounds();
var georasterFuentes = {};


function cargarGeoTiff(ruta, nombre, opciones) {

    opciones = opciones || {};

    if (window.location.protocol === 'file:') {
        console.warn('El raster "' + nombre + '" no se puede cargar desde archivo local. Sirve la carpeta con un servidor HTTP (por ejemplo: python -m http.server 8000) y vuelve a abrir la página.');
        setStatus('Abre la app desde un servidor local para ver los rasters.');
        return L.layerGroup();
    }

    var grupo = L.layerGroup();

    capas[nombre] = grupo;
    leyendasCapas[nombre] = { tipo: 'raster', clases: opciones.clases || null, etiquetasClases: opciones.etiquetasClases || null, cortes: opciones.cortes || null, rampa: opciones.rampa || null, unidad: opciones.unidad || '' };
    atributosCapas[nombre] = [];
    archivosDescargaCapas[nombre] = ruta;

    fetch(ruta)

        .then(function (response) {

            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }

            return response.arrayBuffer();
        })

        .then(function (buffer) {

            return parseGeoraster(buffer, {
                readOnDemand: true
            });

        })

        .then(function (georaster) {

            georasterFuentes[nombre] = georaster;

            var hasColorBands = georaster.numberOfRasters >= 3;
            var rasterMin = georaster.mins && georaster.mins[0];
            var rasterMax = georaster.maxs && georaster.maxs[0];
            var rasterRange = rasterMax - rasterMin;

            // Algunos GeoTIFF de una sola banda contienen elevaciones o clases,
            // no valores RGBA de 0 a 65535. Normalizar contra sus estadísticas
            // evita que se dibujen casi transparentes.
            if (!Number.isFinite(rasterRange) || rasterRange <= 0) {
                rasterMin = 0;
                rasterRange = 255;
            }

            var capa = new GeoRasterLayer({
                georaster: georaster,
                resolution: 256,
                opacity: opciones.opacity !== undefined ? opciones.opacity : 0.9,
                pixelValuesToColorFn: function (values) {
                    if (values.some(function (value) {
                        return value == null || Number.isNaN(value);
                    })) {
                        return null;
                    }

                    if (values.length > 3 && values[3] === 0) {
                        return null;
                    }

                    if (!hasColorBands) {
                        var value = values[0];

                        if (opciones.fondoNegro && value <= 5) {
                            return null;
                        }

                        if (opciones.grayscale) {
                            var gris = Math.round(Math.max(0, Math.min(1, (value - rasterMin) / rasterRange)) * 255);
                            return 'rgb(' + gris + ', ' + gris + ', ' + gris + ')';
                        }

                        if (opciones.clases) {
                            var clase = opciones.clases[Math.round(value)];
                            return clase || null;
                        }

                        if (opciones.rampa) {
                            var indice;
                            if (opciones.cortes) {
                                indice = 0;
                                while (indice < opciones.cortes.length - 1 && value >= opciones.cortes[indice + 1]) {
                                    indice++;
                                }
                            } else {
                                var intensidad = Math.max(0, Math.min(1, (value - rasterMin) / rasterRange));
                                indice = Math.min(opciones.rampa.length - 1,
                                    Math.floor(intensidad * opciones.rampa.length));
                            }
                            return opciones.rampa[indice];
                        }

                        var intensidad = Math.max(0, Math.min(1, (value - rasterMin) / rasterRange));
                        return 'rgba(15, 118, 110, ' + (0.25 + intensidad * 0.75) + ')';
                    }

                    var r = values[0];
                    var g = values[1];
                    var b = values[2];

                    if (opciones.ycbcr) {
                        var y = values[0];
                        var cb = values[1] - 128;
                        var cr = values[2] - 128;

                        r = Math.round(y + 1.402 * cr);
                        g = Math.round(y - 0.34414 * cb - 0.71414 * cr);
                        b = Math.round(y + 1.772 * cb);
                    }

                    if (opciones.fondoNegro && r <= 5 && g <= 5 && b <= 5) {
                        return null;
                    }

                    if (values.length > 3) {
                        return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + (values[3] / 255) + ')';
                    }

                    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
                }
            });

            grupo.addLayer(capa);
            limitesRasters.extend(capa.getBounds());
            if (typeof actualizarSelectoresTemporales === 'function') actualizarSelectoresTemporales();
            if (temporalActive) cargarComparacionTemporal();

            if (opciones.visible === true) {
                grupo.addTo(map);
            }
        })

        .catch(function (error) {
            console.error('No se pudo cargar ' + ruta + ':', error);
            setStatus('No se pudo cargar el raster ' + nombre + '. Revisa que la app esté en un servidor local y que el archivo exista.');
        });

    return grupo;
}


// ======================================================
// CARGAR LOS ARCHIVOS TIF DE LA CARPETA date
// ======================================================

cargarGeoTiff(
    'date/DEM_San_pedro_SRTM30m.tif',
    'Modelo Digital de Elevación',
    {
        opacity: 0.8,
        visible: false,
        unidad: 'm',
        // Clasificación hipsométrica: verde (bajo), amarillo/ocre (medio),
        // marrón (alto). Los cortes se basan en el rango 0–3029 m del DEM.
        cortes: [0, 500, 1000, 1500, 2000, 2500, 3000],
        rampa: ['#78998b', '#a9c2a2', '#d2dfb5', '#eee0ae', '#e5c69d', '#c99679', '#795d4a']
    }
);

cargarGeoTiff(
    'date/Classified_2014_WGS.tif',
    'Imagen clasificada · 2014',
    {
        opacity: 0.88,
        visible: false,
        clases: { 0: '#e60000', 1: '#267300', 2: '#4ce600', 3: '#ffff00' },
        etiquetasClases: { 0: 'CONSTRUCCIONES', 1: 'ZONA VOSCOSA', 2: 'ZONA VERDE', 3: 'ZONA ESCARPADA' }
    }
);

cargarGeoTiff(
    'date/imagen_2020_WGS.tif',
    'Imagen clasificada · 2020',
    {
        opacity: 0.88,
        visible: false,
        clases: { 0: '#e60000', 1: '#38a800', 2: '#267300', 3: '#ffff00' },
        etiquetasClases: { 0: 'CONSTRUCCIONES', 1: 'ZONA VERDE', 2: 'ZONA VOSCOSA', 3: 'ZONA ESCARPADA' }
    }
);

cargarGeoTiff(
    'date/Classifeid_2026_WGS.tif',
    'Imagen clasificada · 2026',
    {
        opacity: 0.88,
        visible: false,
        clases: { 0: '#e60000', 1: '#ffff00', 2: '#267300', 3: '#aaff00' },
        etiquetasClases: { 0: 'CONSTRUCCIONES', 1: 'ZONA ESCARPADA', 2: 'ZONA VOSCOSA', 3: 'ZONAS VERDES' }
    }
);

cargarGeoTiff(
    'date/Pendientes_Clase_IGAC_San_pedro.tif',
    'Pendientes IGAC',
    {
        opacity: 0.8,
        visible: false,
        clases: {
            1: '#006100',
            2: '#559100',
            3: '#a4c400',
            4: '#00ffc5',
            5: '#ffba00',
            6: '#ff0000',
            7: '#000000'
        },
        etiquetasClases: {
            1: 'a · Ligeramente plano (0–3 %)',
            2: 'b · Ligeramente inclinado (3–7 %)',
            3: 'c · Moderadamente inclinado (7–12 %)',
            4: 'd · Fuertemente inclinado (12–25 %)',
            5: 'e · Moderadamente escarpado (25–50 %)',
            6: 'f · Escarpado (50–75 %)',
            7: 'g · Muy escarpado (>75 %)'
        }
    }
);

// ======================================================
// CONTROL DE CAPAS
// ======================================================

var basemaps = {
    'Esri · Imágenes con nombres': Esri_ImageryConEtiquetas,
    'Esri · Topográfico': Esri_WorldTopoMap,
    'Esri · Calles': Esri_WorldStreetMap,
    'Esri · Terreno': Esri_WorldTerrain,
    'Esri · Gris claro': Esri_WorldGrayCanvas,
    'Mapa CartoDB': CartoDB_Voyager
};

// Comparación histórica directamente sobre el mapa principal.
var temporalConfigUrl = 'https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json';
var temporalVersions = [];
var temporalCatalogLoaded = false;
var temporalActive = false;
var temporalBaseLayer = null;
var temporalLeftLayer = null;
var temporalRightLayer = null;
var temporalRasterOriginales = {};
var temporalLabelsAdded = false;
var temporalSwipePosition = 50;
var temporalLoadSequence = 0;
var temporalSwipeFrame = 0;
var temporalPendingSwipePosition = temporalSwipePosition;
var temporalLeftPane = map.createPane('temporalLeftPane');
temporalLeftPane.style.zIndex = 250;
temporalLeftPane.style.pointerEvents = 'none';
var temporalRightPane = map.createPane('temporalRightPane');
temporalRightPane.style.zIndex = 350;
temporalRightPane.style.pointerEvents = 'none';

var capasClasificadasTemporal = [
    { nombre: 'Imagen clasificada · 2014', etiqueta: 'Clasificada · 2014' },
    { nombre: 'Imagen clasificada · 2020', etiqueta: 'Clasificada · 2020' },
    { nombre: 'Imagen clasificada · 2026', etiqueta: 'Clasificada · 2026' }
];

function actualizarSelectoresTemporales() {
    var selectores = [document.getElementById('temporal-date-left'), document.getElementById('temporal-date-right')];
    selectores.forEach(function (selector, lado) {
        var anterior = selector.value;
        selector.textContent = '';
        if (temporalVersions.length) {
            var grupoEsri = document.createElement('optgroup');
            grupoEsri.label = 'Imágenes satelitales Esri';
            temporalVersions.forEach(function (version, indice) {
                var opcionEsri = document.createElement('option');
                opcionEsri.value = 'esri:' + indice;
                opcionEsri.textContent = version.fecha;
                grupoEsri.appendChild(opcionEsri);
            });
            selector.appendChild(grupoEsri);
        }
        var grupoClasificadas = document.createElement('optgroup');
        grupoClasificadas.label = 'Imágenes clasificadas del proyecto';
        capasClasificadasTemporal.forEach(function (capa) {
            var opcionCapa = document.createElement('option');
            opcionCapa.value = 'layer:' + capa.nombre;
            opcionCapa.textContent = capa.etiqueta;
            grupoClasificadas.appendChild(opcionCapa);
        });
        selector.appendChild(grupoClasificadas);
        selector.disabled = false;
        var conservaSeleccion = Array.from(selector.options).some(function (opcion) { return opcion.value === anterior; });
        if (conservaSeleccion) selector.value = anterior;
        else selector.value = 'layer:Imagen clasificada · ' + (lado === 0 ? '2014' : '2026');
    });
    document.getElementById('temporal-load').disabled = false;
}

function obtenerFuenteTemporal(selector) {
    var valor = selector.value;
    if (valor.indexOf('layer:') === 0) {
        var nombre = valor.slice(6);
        var capaLocal = capasClasificadasTemporal.find(function (capa) { return capa.nombre === nombre; });
        return capaLocal ? { tipo: 'raster', nombre: nombre, etiqueta: capaLocal.etiqueta } : null;
    }
    if (valor.indexOf('esri:') === 0) {
        var version = temporalVersions[Number(valor.slice(5))];
        return version ? { tipo: 'esri', version: version, etiqueta: version.fecha } : null;
    }
    return null;
}

function crearRasterTemporal(nombre, pane) {
    var georaster = georasterFuentes[nombre];
    var grupo = capas[nombre];
    var original = grupo && grupo.getLayers && grupo.getLayers()[0];
    if (!georaster || !original) return null;
    return new GeoRasterLayer({
        georaster: georaster,
        resolution: original.options.resolution || 256,
        opacity: original.options.opacity,
        pixelValuesToColorFn: original.options.pixelValuesToColorFn,
        pane: pane
    });
}

function actualizarRastersSuprimidos(nombres) {
    Object.keys(temporalRasterOriginales).forEach(function (nombre) {
        if (temporalRasterOriginales[nombre] && capas[nombre]) capas[nombre].addTo(map);
    });
    temporalRasterOriginales = {};
    nombres.forEach(function (nombre) {
        if (capas[nombre] && map.hasLayer(capas[nombre])) {
            temporalRasterOriginales[nombre] = true;
            map.removeLayer(capas[nombre]);
        }
    });
}

function urlVersionTemporal(version) {
    return version.item.itemURL
        .replace(/\{level\}/g, '{z}')
        .replace(/\{row\}/g, '{y}')
        .replace(/\{col\}/g, '{x}');
}

function crearTeselasTemporales(version, pane) {
    return L.tileLayer(urlVersionTemporal(version), {
        pane: pane,
        maxZoom: 20,
        keepBuffer: 2,
        updateWhenIdle: false,
        attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community'
    });
}

function cargarCatalogoTemporal() {
    var estado = document.getElementById('temporal-status');
    var reintentar = document.getElementById('temporal-retry');
    reintentar.hidden = true;
    actualizarSelectoresTemporales();
    if (window.location.protocol === 'file:') {
        estado.textContent = 'El archivo histórico de Esri requiere un servidor web; puedes comparar las imágenes clasificadas locales.';
        return;
    }
    estado.textContent = 'Cargando fechas satelitales de Esri. Las imágenes clasificadas locales ya están disponibles.';
    fetch(temporalConfigUrl)
        .then(function (respuesta) {
            if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
            return respuesta.json();
        })
        .then(function (configuracion) {
            var elementos = Array.isArray(configuracion) ? configuracion : Object.keys(configuracion).map(function (clave) {
                return configuracion[clave];
            });
            temporalVersions = elementos.filter(function (item) {
                return item && item.itemURL;
            }).map(function (item) {
                var textoFecha = (item.releaseDateLabel || '') + ' ' + (item.itemTitle || '');
                var coincidencia = textoFecha.match(/(\d{4}-\d{2}-\d{2})/);
                if (!coincidencia) return null;
                var fecha = coincidencia[1];
                var anio = Number(fecha.slice(0, 4));
                return anio >= 2014 && anio <= 2026 ? { item: item, fecha: fecha } : null;
            }).filter(Boolean).sort(function (a, b) {
                return a.fecha.localeCompare(b.fecha);
            });
            if (!temporalVersions.length) throw new Error('No hay versiones entre 2014 y 2026.');
            if (temporalVersions.length < 2) throw new Error('No hay suficientes fechas para comparar.');
            actualizarSelectoresTemporales();
            temporalCatalogLoaded = true;
            estado.textContent = temporalVersions.length + ' fechas satelitales de Esri disponibles. También puedes elegir imágenes clasificadas.';
            cargarComparacionTemporal();
        })
        .catch(function (error) {
            console.error('No se pudo cargar el archivo histórico de Esri:', error);
            estado.textContent = 'No se pudieron cargar las fechas de Esri. Las imágenes clasificadas locales siguen disponibles.';
            reintentar.hidden = false;
        });
}

function posicionarDivisorTemporal(porcentaje) {
    temporalSwipePosition = Math.max(5, Math.min(95, porcentaje));
    var mapaElement = document.getElementById('map');
    var ui = document.getElementById('temporal-swipe-ui');
    var divider = document.querySelector('.temporal-divider');
    var handle = document.getElementById('temporal-handle');
    var mapaBounds = mapaElement.getBoundingClientRect();
    var size = map.getSize();
    var x = size.x * temporalSwipePosition / 100;
    temporalRightPane.style.width = size.x + 'px';
    temporalRightPane.style.height = size.y + 'px';
    divider.style.left = x + 'px';
    var paneBounds = temporalRightPane.getBoundingClientRect();
    var corte = Math.max(0, mapaBounds.left + x - paneBounds.left);
    temporalRightPane.style.clipPath = 'inset(0 0 0 ' + corte + 'px)';
    temporalRightPane.style.webkitClipPath = 'inset(0 0 0 ' + corte + 'px)';
    handle.setAttribute('aria-valuenow', Math.round(temporalSwipePosition));
    handle.setAttribute('aria-valuetext', Math.round(temporalSwipePosition) + '% de la imagen anterior visible');
}

function solicitarDivisorTemporal(porcentaje) {
    temporalPendingSwipePosition = porcentaje;
    if (temporalSwipeFrame) return;
    temporalSwipeFrame = window.requestAnimationFrame(function () {
        temporalSwipeFrame = 0;
        posicionarDivisorTemporal(temporalPendingSwipePosition);
    });
}

function cargarComparacionTemporal() {
    if (!temporalActive) return;
    var izquierda = obtenerFuenteTemporal(document.getElementById('temporal-date-left'));
    var derecha = obtenerFuenteTemporal(document.getElementById('temporal-date-right'));
    if (!izquierda || !derecha) return;
    var estado = document.getElementById('temporal-status');
    var capasLocales = [izquierda, derecha].filter(function (fuente) { return fuente.tipo === 'raster'; });
    var sinCargar = capasLocales.find(function (fuente) { return !georasterFuentes[fuente.nombre]; });
    if (sinCargar) {
        estado.textContent = 'Preparando ' + sinCargar.etiqueta + '… espera un momento.';
        return;
    }
    estado.textContent = 'Cargando ' + izquierda.etiqueta + ' (izquierda) y ' + derecha.etiqueta + ' (derecha)…';
    temporalSwipePosition = 50;
    var secuencia = ++temporalLoadSequence;
    var listaIzquierda = false;
    var listaDerecha = false;
    if (temporalLeftLayer && map.hasLayer(temporalLeftLayer)) map.removeLayer(temporalLeftLayer);
    if (temporalRightLayer && map.hasLayer(temporalRightLayer)) map.removeLayer(temporalRightLayer);
    actualizarRastersSuprimidos(capasLocales.map(function (fuente) { return fuente.nombre; }));
    if (capasLocales.length) {
        if (temporalBaseLayer && !map.hasLayer(temporalBaseLayer)) temporalBaseLayer.addTo(map);
    } else if (temporalBaseLayer && map.hasLayer(temporalBaseLayer)) {
        map.removeLayer(temporalBaseLayer);
    }
    temporalLeftLayer = izquierda.tipo === 'esri'
        ? crearTeselasTemporales(izquierda.version, 'temporalLeftPane')
        : crearRasterTemporal(izquierda.nombre, 'temporalLeftPane');
    temporalRightLayer = derecha.tipo === 'esri'
        ? crearTeselasTemporales(derecha.version, 'temporalRightPane')
        : crearRasterTemporal(derecha.nombre, 'temporalRightPane');
    if (!temporalLeftLayer || !temporalRightLayer) {
        estado.textContent = 'No se pudo preparar una de las imágenes seleccionadas.';
        return;
    }
    temporalLeftLayer.addTo(map);
    temporalRightLayer.addTo(map);
    if (capasLocales.length) {
        var boundsClasificados = L.latLngBounds();
        if (izquierda.tipo === 'raster') boundsClasificados.extend(temporalLeftLayer.getBounds());
        if (derecha.tipo === 'raster') boundsClasificados.extend(temporalRightLayer.getBounds());
        if (boundsClasificados.isValid()) {
            map.fitBounds(boundsClasificados, { padding: [42, 42], maxZoom: 15 });
        }
    } else if (mapBounds && mapBounds.isValid()) {
        map.fitBounds(mapBounds, { padding: [42, 42], maxZoom: 13 });
    }
    function actualizarEstado() {
        if (secuencia !== temporalLoadSequence) return;
        if (listaIzquierda && listaDerecha) estado.textContent = 'Comparando ' + izquierda.etiqueta + ' (izquierda) con ' + derecha.etiqueta + ' (derecha).';
        else if (listaIzquierda) estado.textContent = 'Imagen izquierda lista; cargando la derecha…';
        else if (listaDerecha) estado.textContent = 'Imagen derecha lista; cargando la izquierda…';
    }
    temporalLeftLayer.once('load', function () { listaIzquierda = true; actualizarEstado(); });
    temporalRightLayer.once('load', function () { listaDerecha = true; actualizarEstado(); });
    temporalLeftLayer.once('tileerror', function () {
        if (secuencia === temporalLoadSequence) estado.textContent = 'No se pudo cargar la imagen izquierda. Comprueba que el raster esté disponible.';
    });
    temporalRightLayer.once('tileerror', function () {
        if (secuencia === temporalLoadSequence) estado.textContent = 'No se pudo cargar la imagen derecha. Comprueba que el raster esté disponible.';
    });
    document.getElementById('temporal-label-left').textContent = 'Izquierda · ' + izquierda.etiqueta;
    document.getElementById('temporal-label-right').textContent = 'Derecha · ' + derecha.etiqueta;
    document.getElementById('temporal-swipe-ui').hidden = false;
    posicionarDivisorTemporal(temporalSwipePosition);
}

function activarComparacionTemporal() {
    if (streetViewActive) salirModoStreetView();
    if (temporalActive) return;
    temporalActive = true;
    temporalBaseLayer = Object.keys(basemaps).map(function (nombre) { return basemaps[nombre]; }).find(function (layer) {
        return map.hasLayer(layer);
    }) || Esri_ImageryConEtiquetas;
    Object.keys(basemaps).forEach(function (nombre) { map.removeLayer(basemaps[nombre]); });
    Esri_ReferenceLabels.addTo(map);
    temporalLabelsAdded = true;
    actualizarPanelCapas();
    document.getElementById('temporal-panel').hidden = false;
    document.getElementById('temporal-swipe-ui').hidden = true;
    document.getElementById('tool-temporal').setAttribute('aria-pressed', 'true');
    actualizarSelectoresTemporales();
    map.invalidateSize();
    if (!temporalCatalogLoaded) cargarCatalogoTemporal();
    cargarComparacionTemporal();
}

function desactivarComparacionTemporal() {
    if (!temporalActive) return;
    temporalActive = false;
    temporalLoadSequence++;
    if (temporalLeftLayer && map.hasLayer(temporalLeftLayer)) map.removeLayer(temporalLeftLayer);
    if (temporalRightLayer && map.hasLayer(temporalRightLayer)) map.removeLayer(temporalRightLayer);
    temporalLeftLayer = null;
    temporalRightLayer = null;
    actualizarRastersSuprimidos([]);
    temporalRightPane.style.clipPath = '';
    temporalRightPane.style.webkitClipPath = '';
    Object.keys(basemaps).forEach(function (nombre) { map.removeLayer(basemaps[nombre]); });
    if (temporalLabelsAdded && map.hasLayer(Esri_ReferenceLabels)) map.removeLayer(Esri_ReferenceLabels);
    temporalLabelsAdded = false;
    map.addLayer(temporalBaseLayer || Esri_ImageryConEtiquetas);
    actualizarPanelCapas();
    document.getElementById('temporal-swipe-ui').hidden = true;
    document.getElementById('temporal-panel').hidden = true;
    document.getElementById('tool-temporal').setAttribute('aria-pressed', 'false');
    map.invalidateSize();
}

document.getElementById('tool-temporal').addEventListener('click', activarComparacionTemporal);
document.getElementById('temporal-close').addEventListener('click', desactivarComparacionTemporal);
document.getElementById('temporal-load').addEventListener('click', cargarComparacionTemporal);
document.getElementById('temporal-center').addEventListener('click', function () {
    solicitarDivisorTemporal(50);
});
document.getElementById('temporal-retry').addEventListener('click', cargarCatalogoTemporal);
document.getElementById('temporal-date-left').addEventListener('change', cargarComparacionTemporal);
document.getElementById('temporal-date-right').addEventListener('change', cargarComparacionTemporal);
L.DomEvent.disableClickPropagation(document.getElementById('temporal-panel'));
L.DomEvent.disableScrollPropagation(document.getElementById('temporal-panel'));
var temporalHandle = document.getElementById('temporal-handle');
temporalHandle.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    L.DomEvent.stopPropagation(event);
    temporalHandle.setPointerCapture(event.pointerId);
});
temporalHandle.addEventListener('pointermove', function (event) {
    if (!temporalHandle.hasPointerCapture(event.pointerId)) return;
    var bounds = document.getElementById('map').getBoundingClientRect();
    solicitarDivisorTemporal((event.clientX - bounds.left) / bounds.width * 100);
});
temporalHandle.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        event.preventDefault(); solicitarDivisorTemporal(temporalSwipePosition - 3);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        event.preventDefault(); solicitarDivisorTemporal(temporalSwipePosition + 3);
    } else if (event.key === 'Home') {
        event.preventDefault(); solicitarDivisorTemporal(5);
    } else if (event.key === 'End') {
        event.preventDefault(); solicitarDivisorTemporal(95);
    }
});
map.on('move zoom resize viewreset', function () {
    if (temporalActive && temporalLeftLayer && temporalRightLayer) solicitarDivisorTemporal(temporalSwipePosition);
});

var streetViewActive = false;
var streetViewLoadSequence = 0;
var streetViewStatus = document.getElementById('street-view-status');
var streetViewFrame = document.getElementById('street-view-frame');
L.DomEvent.disableClickPropagation(document.getElementById('street-view-panel'));
L.DomEvent.disableScrollPropagation(document.getElementById('street-view-panel'));

function cargarStreetView(latlng, origen) {
    if (!latlng) return;
    var lat = Number(latlng.lat);
    var lng = Number(latlng.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    var coordenadas = lat.toFixed(6) + ',' + lng.toFixed(6);
    var parametros = new URLSearchParams();
    parametros.set('layer', 'c');
    parametros.set('cbll', coordenadas);
    parametros.set('cbp', '12,0,0,0,0');
    parametros.set('output', 'svembed');
    var secuencia = ++streetViewLoadSequence;
    streetViewStatus.textContent = (origen || 'Ubicación seleccionada') + ': ' + coordenadas + '. Cargando panorama cercano…';
    streetViewFrame.hidden = false;
    streetViewFrame.src = 'https://maps.google.com/maps?' + parametros.toString();
    window.setTimeout(function () {
        if (secuencia === streetViewLoadSequence && streetViewActive) {
            streetViewStatus.textContent = 'Ubicación: ' + coordenadas + '. Si no aparece el panorama, Google puede bloquear esta inserción o no tener cobertura en el punto.';
        }
    }, 8000);
}

function salirModoStreetView() {
    streetViewActive = false;
    streetViewLoadSequence++;
    document.getElementById('street-view-panel').hidden = true;
    document.getElementById('tool-street-view').setAttribute('aria-pressed', 'false');
    streetViewFrame.removeAttribute('src');
    streetViewFrame.hidden = true;
    map.getContainer().style.cursor = '';
}

function abrirStreetView() {
    if (temporalActive) desactivarComparacionTemporal();
    apagarHerramientas(null);
    streetViewActive = true;
    document.getElementById('street-view-panel').hidden = false;
    document.getElementById('tool-street-view').setAttribute('aria-pressed', 'true');
    map.getContainer().style.cursor = 'crosshair';
    cargarStreetView(map.getCenter(), 'Centro actual del mapa');
    setStatus('Street View abierto dentro del geovisor. Haz clic en el mapa para cambiar la ubicación.');
}

document.getElementById('tool-street-view').addEventListener('click', function () {
    if (streetViewActive) {
        salirModoStreetView();
        setStatus('Street View cerrado.');
        return;
    }
    abrirStreetView();
});

document.getElementById('street-view-center').addEventListener('click', function () {
    cargarStreetView(map.getCenter(), 'Centro actual del mapa');
});
document.getElementById('street-view-close').addEventListener('click', function () {
    salirModoStreetView();
    setStatus('Street View cerrado.');
});

map.on('click', function (event) {
    if (!streetViewActive) return;
    cargarStreetView(event.latlng, 'Ubicación seleccionada');
});

function cambiarCapa(layer, visible) {
    if (visible) map.addLayer(layer);
    else map.removeLayer(layer);
}

function crearOpcionLista(contenedor, nombre, layer, tipo, visible) {
    var fila = document.createElement('div');
    fila.className = 'sidebar-layer-row';
    var etiqueta = document.createElement('label');
    etiqueta.className = 'sidebar-layer-label';
    var check = document.createElement('input');
    check.type = tipo === 'base' ? 'radio' : 'checkbox';
    check.name = tipo === 'base' ? 'mapa-base' : '';
    check.checked = visible;
    check.setAttribute('aria-label', nombre);
    var texto = document.createElement('span');
    texto.className = 'sidebar-layer-name';
    texto.textContent = nombre;
    etiqueta.append(check, texto);
    fila.appendChild(etiqueta);

    if (tipo === 'base') {
        check.addEventListener('change', function () {
            if (!check.checked) return;
            Object.keys(basemaps).forEach(function (clave) {
                map.removeLayer(basemaps[clave]);
            });
            if (temporalActive) temporalBaseLayer = layer;
            map.addLayer(layer);
            actualizarPanelCapas();
            setStatus('Mapa base seleccionado: ' + nombre + '.');
        });
    } else {
        check.addEventListener('change', function () {
            cambiarCapa(layer, check.checked);
            actualizarPanelCapas();
            setStatus((check.checked ? 'Capa activada: ' : 'Capa apagada: ') + nombre + '.');
        });
        var registros = atributosCapas[nombre] || [];
        var campos = registros.reduce(function (acumulado, registro) {
            return acumulado.concat(Object.keys(registro));
        }, []);
        var acciones = [];
        if (campos.length) {
            var boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'attribute-open';
            boton.textContent = 'Ver atributos';
            boton.setAttribute('role', 'menuitem');
            boton.addEventListener('click', function () {
                mostrarTablaAtributos(nombre, 0);
                setStatus('Tabla de atributos abierta: ' + nombre + '.');
            });
            acciones.push(boton);
        }
        var rutaDescarga = archivosDescargaCapas[nombre];
        if (rutaDescarga) {
            var enlaceDescarga = document.createElement('a');
            enlaceDescarga.className = 'layer-download';
            enlaceDescarga.href = rutaDescarga;
            enlaceDescarga.download = rutaDescarga.split('/').pop();
            enlaceDescarga.setAttribute('role', 'menuitem');
            enlaceDescarga.textContent = 'Descargar archivo fuente';
            acciones.push(enlaceDescarga);
        }
        if (acciones.length) {
            var menuAcciones = document.createElement('div');
            menuAcciones.className = 'layer-actions';
            var botonAcciones = document.createElement('button');
            botonAcciones.type = 'button';
            botonAcciones.className = 'layer-actions-toggle';
            botonAcciones.textContent = '⋮';
            botonAcciones.title = 'Más opciones para ' + nombre;
            botonAcciones.setAttribute('aria-label', 'Más opciones para ' + nombre);
            botonAcciones.setAttribute('aria-haspopup', 'menu');
            botonAcciones.setAttribute('aria-expanded', 'false');
            var menu = document.createElement('div');
            menu.className = 'layer-actions-menu';
            menu.setAttribute('role', 'menu');
            menu.hidden = true;
            acciones.forEach(function (accion) { menu.appendChild(accion); });
            botonAcciones.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                document.querySelectorAll('.layer-actions-menu').forEach(function (otroMenu) {
                    if (otroMenu !== menu) {
                        otroMenu.hidden = true;
                        otroMenu.parentNode.querySelector('.layer-actions-toggle').setAttribute('aria-expanded', 'false');
                    }
                });
                menu.hidden = !menu.hidden;
                botonAcciones.setAttribute('aria-expanded', String(!menu.hidden));
            });
            acciones.forEach(function (accion) {
                accion.addEventListener('click', function () {
                    menu.hidden = true;
                    botonAcciones.setAttribute('aria-expanded', 'false');
                });
            });
            menuAcciones.append(botonAcciones, menu);
            fila.appendChild(menuAcciones);
        }
        var datosLeyenda = leyendasCapas[nombre] || {};
        if (check.checked && (datosLeyenda.clases || datosLeyenda.rampa)) {
            var leyenda = document.createElement('div');
            leyenda.className = 'sidebar-legend';
            var tituloLeyenda = document.createElement('strong');
            tituloLeyenda.textContent = datosLeyenda.clases ? 'Clases' : 'Tonos del raster';
            leyenda.appendChild(tituloLeyenda);
            var muestras = datosLeyenda.clases
                ? Object.keys(datosLeyenda.clases).sort(function (a, b) { return Number(a) - Number(b); }).map(function (clase) {
                    return { color: datosLeyenda.clases[clase], etiqueta: datosLeyenda.etiquetasClases && datosLeyenda.etiquetasClases[clase] || 'Clase ' + clase };
                })
                : datosLeyenda.rampa.map(function (color, indice) {
                    return { color: color, etiqueta: datosLeyenda.cortes && datosLeyenda.cortes[indice] !== undefined ? 'Desde ' + datosLeyenda.cortes[indice] + (datosLeyenda.unidad ? ' ' + datosLeyenda.unidad : '') : 'Rango ' + (indice + 1) };
                });
            muestras.forEach(function (muestra) {
                var item = document.createElement('span');
                var color = document.createElement('i');
                color.style.setProperty('--swatch', muestra.color);
                item.append(color, document.createTextNode(muestra.etiqueta));
                leyenda.appendChild(item);
            });
            fila.appendChild(leyenda);
        }
    }
    contenedor.appendChild(fila);
}

document.addEventListener('click', function (event) {
    if (event.target.closest('.layer-actions')) return;
    document.querySelectorAll('.layer-actions-menu:not([hidden])').forEach(function (menu) {
        menu.hidden = true;
        menu.parentNode.querySelector('.layer-actions-toggle').setAttribute('aria-expanded', 'false');
    });
});
document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('.layer-actions-menu:not([hidden])').forEach(function (menu) {
        menu.hidden = true;
        var boton = menu.parentNode.querySelector('.layer-actions-toggle');
        boton.setAttribute('aria-expanded', 'false');
        boton.focus();
    });
});

function actualizarPanelCapas() {
    var listaBases = document.getElementById('basemap-list');
    var listaCapas = document.getElementById('layer-list');
    if (!listaBases || !listaCapas) return;
    listaBases.textContent = '';
    listaCapas.textContent = '';
    Object.keys(basemaps).forEach(function (nombre) {
        crearOpcionLista(listaBases, nombre, basemaps[nombre], 'base', map.hasLayer(basemaps[nombre]));
    });
    Object.keys(capas).forEach(function (nombre) {
        crearOpcionLista(listaCapas, nombre, capas[nombre], 'overlay', map.hasLayer(capas[nombre]));
    });
    crearOpcionLista(listaCapas, 'Elementos creados', capasDeUsuario, 'overlay', map.hasLayer(capasDeUsuario));
    document.getElementById('layer-count').textContent = Object.keys(capas).length + ' capas';
}

// Composición de impresión inspirada en el modelo horizontal Carta Medellín.
function crearMapaImprimible() {
    var elementos = document.getElementById('print-map-legend-items');
    var composicion = document.getElementById('print-map-layout');
    if (!elementos || !composicion) return;
    vistaAntesImpresion = { centro: map.getCenter(), zoom: map.getZoom() };
    encuadreImpresion = obtenerEncuadreCapasActivas();
    elementos.textContent = '';
    var activas = Object.keys(capas).filter(function (nombre) { return map.hasLayer(capas[nombre]); });
    elementos.classList.toggle('print-legend-columns', activas.length >= 4);
    activas.forEach(function (nombre) {
        var leyenda = leyendasCapas[nombre] || {};
        var boundsCapa = obtenerBoundsCapa(capas[nombre]);
        var bloque = document.createElement('section');
        bloque.className = 'print-legend-layer';
        var titulo = document.createElement('h3');
        titulo.textContent = nombre;
        bloque.appendChild(titulo);
        if (leyenda.clases) {
            Object.keys(leyenda.clases).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (clase) {
                agregarItemLeyenda(bloque, leyenda.clases[clase], leyenda.etiquetasClases && leyenda.etiquetasClases[clase] || 'Clase ' + clase);
            });
        } else if (leyenda.rampa && leyenda.rampa.length) {
            leyenda.rampa.forEach(function (color, indice) {
                var etiqueta = leyenda.cortes && leyenda.cortes[indice] !== undefined
                    ? (indice === leyenda.rampa.length - 1 ? '≥ ' : '') + leyenda.cortes[indice] + (indice < leyenda.rampa.length - 1 && leyenda.cortes[indice + 1] !== undefined ? '–' + leyenda.cortes[indice + 1] : '')
                    : 'Rango ' + (indice + 1);
                if (leyenda.unidad) etiqueta += ' ' + leyenda.unidad;
                agregarItemLeyenda(bloque, color, etiqueta);
            });
        } else {
            agregarItemLeyenda(bloque, leyenda.fill || leyenda.color || '#78988b', leyenda.geometria === 'linea' ? 'Drenaje o elemento lineal' : 'Área representada', leyenda.geometria);
        }
        var extension = document.createElement('p');
        extension.className = 'print-layer-extent';
        if (boundsCapa) {
            var suroeste = boundsCapa.getSouthWest();
            var noreste = boundsCapa.getNorthEast();
            extension.textContent = 'Extensión WGS 84: ' + Math.abs(suroeste.lat).toFixed(3) + '° N, ' + Math.abs(suroeste.lng).toFixed(3) + '° O — ' + Math.abs(noreste.lat).toFixed(3) + '° N, ' + Math.abs(noreste.lng).toFixed(3) + '° O';
            if (atributosCapas[nombre] && atributosCapas[nombre].length) extension.textContent += ' · ' + atributosCapas[nombre].length + ' elementos';
        } else {
            extension.textContent = 'Extensión no disponible';
        }
        bloque.appendChild(extension);
        elementos.appendChild(bloque);
    });
    if (!activas.length) {
        var vacio = document.createElement('p'); vacio.textContent = 'No hay capas temáticas encendidas.'; elementos.appendChild(vacio);
    }
    var baseActiva = Object.keys(basemaps).find(function (nombre) { return map.hasLayer(basemaps[nombre]); }) || 'Mapa base';
    var fecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long' }).format(new Date());
    document.getElementById('print-map-subtitle').textContent = activas.length ? activas.join(' · ') : 'Mapa de referencia';
    document.getElementById('print-map-details').textContent = 'Base: ' + baseActiva + ' · Zoom ' + map.getZoom() + ' · Centro ' + map.getCenter().lat.toFixed(4) + ', ' + map.getCenter().lng.toFixed(4) + ' · ' + fecha;
    composicion.hidden = false;
    document.getElementById('map').appendChild(controlEscala._container);
    map.invalidateSize({ pan: false });
    window.setTimeout(function () { window.print(); }, 250);
}

function agregarItemLeyenda(contenedor, color, etiqueta) {
    var fila = document.createElement('div'); fila.className = 'print-legend-item';
    var muestra = document.createElement('i'); muestra.style.setProperty('--legend-color', color);
    if (arguments.length > 3 && arguments[3] === 'linea') muestra.classList.add('print-line-sample');
    var texto = document.createElement('span'); texto.textContent = etiqueta;
    fila.append(muestra, texto); contenedor.appendChild(fila);
}

var printGrid = L.layerGroup();
var printGridPane = map.createPane('printGridPane');
printGridPane.style.zIndex = 650;
printGridPane.style.pointerEvents = 'none';
var printGridLabelsPane = map.createPane('printGridLabelsPane');
printGridLabelsPane.style.zIndex = 660;
printGridLabelsPane.style.pointerEvents = 'none';
var overviewMap = null;
var overviewView = null;

var encuadreImpresion = null;
var vistaAntesImpresion = null;

function pasoGrilla(bounds) {
    var objetivo = Math.max(bounds.getEast() - bounds.getWest(), bounds.getNorth() - bounds.getSouth()) / 5;
    return [0.00001, 0.00002, 0.00005, 0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].find(function (paso) { return paso >= objetivo; }) || 10;
}

function agregarEtiquetaCoordenada(latlng, texto) {
    var icono = L.divIcon({ className: 'print-coord-icon', html: '<span class="print-coord-label">' + texto + '</span>', iconSize: null, iconAnchor: [0, 0] });
    printGrid.addLayer(L.marker(latlng, { pane: 'printGridLabelsPane', icon: icono, interactive: false, keyboard: false }));
}

function actualizarGrillaImpresion() {
    printGrid.clearLayers();
    var bounds = map.getBounds();
    var paso = pasoGrilla(bounds);
    var decimales = Math.max(0, (String(paso).split('.')[1] || '').length);
    document.getElementById('print-grid-interval').textContent = paso + '°';
    var inicioLng = Math.ceil(bounds.getWest() / paso) * paso;
    var inicioLat = Math.ceil(bounds.getSouth() / paso) * paso;
    for (var lng = inicioLng; lng <= bounds.getEast(); lng += paso) {
        printGrid.addLayer(L.polyline([[bounds.getSouth(), lng], [bounds.getNorth(), lng]], { pane: 'printGridPane', color: '#263b36', weight: 0.6, opacity: 0.4, dashArray: '2 4', interactive: false }));
        agregarEtiquetaCoordenada([bounds.getSouth() + paso * 0.06, lng], Math.abs(lng).toFixed(decimales) + '° O');
    }
    for (var lat = inicioLat; lat <= bounds.getNorth(); lat += paso) {
        printGrid.addLayer(L.polyline([[lat, bounds.getWest()], [lat, bounds.getEast()]], { pane: 'printGridPane', color: '#263b36', weight: 0.6, opacity: 0.4, dashArray: '2 4', interactive: false }));
        agregarEtiquetaCoordenada([lat, bounds.getWest() + paso * 0.06], Math.abs(lat).toFixed(decimales) + '° N');
    }
    printGrid.addTo(map);
}

function obtenerBoundsCapa(layer) {
    var boundsCapa = L.latLngBounds();
    var hayElementos = false;
    function acumular(elemento) {
        if (elemento.getBounds) {
            try {
                var bounds = elemento.getBounds();
                if (bounds && bounds.isValid()) { boundsCapa.extend(bounds); hayElementos = true; }
            } catch (error) {}
        } else if (elemento.getLatLng) {
            boundsCapa.extend(elemento.getLatLng()); hayElementos = true;
        }
        if (elemento.eachLayer) elemento.eachLayer(acumular);
    }
    acumular(layer);
    return hayElementos && boundsCapa.isValid() ? boundsCapa : null;
}

function obtenerEncuadreCapasActivas() {
    var union = L.latLngBounds();
    var hayElementos = false;
    Object.keys(capas).forEach(function (nombre) {
        if (!map.hasLayer(capas[nombre])) return;
        var bounds = obtenerBoundsCapa(capas[nombre]);
        if (bounds) { union.extend(bounds); hayElementos = true; }
    });
    if (map.hasLayer(capasDeUsuario)) {
        var boundsUsuario = obtenerBoundsCapa(capasDeUsuario);
        if (boundsUsuario) { union.extend(boundsUsuario); hayElementos = true; }
    }
    return hayElementos && union.isValid() ? union : null;
}

function inicializarMapaUbicacion() {
    if (!overviewMap) {
        overviewMap = L.map('print-overview-map', { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false });
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19, attribution: '&copy; OpenStreetMap contributors &copy; CARTO' }).addTo(overviewMap);
        overviewView = L.rectangle(mapBounds, { color: '#a13b35', weight: 2, fillColor: '#d36b59', fillOpacity: 0.25 });
        overviewView.addTo(overviewMap);
    }
    overviewMap.invalidateSize({ pan: false });
    overviewView.setBounds(map.getBounds());
    overviewMap.setView([6.46, -75.56], 8, { animate: false });
}

function agregarDetalleImpresion(nombre, valor) {
    var fila = document.createElement('div');
    var etiqueta = document.createElement('dt'); etiqueta.textContent = nombre + ': ';
    var dato = document.createElement('dd'); dato.textContent = valor;
    fila.append(etiqueta, dato);
    document.getElementById('print-map-details').appendChild(fila);
}

function actualizarEscalaImpresion() {
    var centro = map.getSize().divideBy(2);
    var punto = map.containerPointToLayerPoint([centro.x - 50, centro.y]);
    var metros = map.distance(map.layerPointToLatLng(punto), map.layerPointToLatLng(L.point(punto.x + 100, punto.y)));
    var escalaCruda = metros / (100 * 0.0254 / 96);
    var escala = Math.round(escalaCruda / (escalaCruda < 10000 ? 100 : 500)) * (escalaCruda < 10000 ? 100 : 500);
    return '1:' + new Intl.NumberFormat('es-CO').format(escala) + ' (impresión al 100 %)';
}

document.getElementById('create-map-button').addEventListener('click', crearMapaImprimible);
window.addEventListener('beforeprint', function () {
    map.invalidateSize({ pan: false });
    if (encuadreImpresion && encuadreImpresion.isValid()) {
        map.fitBounds(encuadreImpresion, { padding: [34, 34], maxZoom: 18, animate: false });
    }
    map.invalidateSize({ pan: false });
    actualizarGrillaImpresion();
    inicializarMapaUbicacion();
    document.getElementById('print-map-details').textContent = '';
    var ahora = new Date();
    var fechaId = ahora.getFullYear() + String(ahora.getMonth() + 1).padStart(2, '0') + String(ahora.getDate()).padStart(2, '0');
    var horaId = String(ahora.getHours()).padStart(2, '0') + String(ahora.getMinutes()).padStart(2, '0');
    var baseActiva = Object.keys(basemaps).find(function (nombre) { return map.hasLayer(basemaps[nombre]); }) || 'Mapa base';
    var fuentes = [baseActiva].concat(Object.keys(capas).filter(function (nombre) { return map.hasLayer(capas[nombre]); })).join(', ');
    agregarDetalleImpresion('Mapa', 'SP-' + fechaId + '-' + horaId);
    agregarDetalleImpresion('Fecha', new Intl.DateTimeFormat('es-CO', { dateStyle: 'short' }).format(ahora));
    agregarDetalleImpresion('Escala', actualizarEscalaImpresion());
    agregarDetalleImpresion('Centro', map.getCenter().lat.toFixed(5) + ', ' + map.getCenter().lng.toFixed(5));
    agregarDetalleImpresion('Procesó', 'Geovisor San Pedro');
    agregarDetalleImpresion('Elaboró', 'Usuario del geovisor');
    agregarDetalleImpresion('Fuente', fuentes);
});
window.addEventListener('afterprint', function () {
    document.getElementById('print-map-layout').hidden = true;
    map.removeLayer(printGrid);
    document.getElementById('sidebar-scale').appendChild(controlEscala._container);
    if (vistaAntesImpresion) map.setView(vistaAntesImpresion.centro, vistaAntesImpresion.zoom, { animate: false });
    vistaAntesImpresion = null;
    encuadreImpresion = null;
    map.invalidateSize({ pan: false });
});

function mostrarTablaAtributos(nombre, pagina, tamanoElegido) {
    var seccionAtributos = document.getElementById('attribute-details');
    if (seccionAtributos) seccionAtributos.open = true;
    var registros = atributosCapas[nombre] || [];
    var columnas = Array.from(new Set(registros.reduce(function (todos, registro) {
        return todos.concat(Object.keys(registro));
    }, [])));
    tamanoElegido = tamanoElegido || '50';
    var paginaTamano = tamanoElegido === 'all' ? Math.max(registros.length, 1) : Math.max(1, Number(tamanoElegido) || 50);
    var totalPaginas = Math.max(1, Math.ceil(registros.length / paginaTamano));
    var paginaActual = Math.max(0, Math.min(totalPaginas - 1, Number(pagina) || 0));
    var inicio = paginaActual * paginaTamano;
    var panel = document.getElementById('attribute-table');
    panel.textContent = '';
    var titulo = document.createElement('div');
    titulo.className = 'attribute-heading';
    var encabezado = document.createElement('div');
    var h = document.createElement('h2');
    h.textContent = 'Atributos';
    var nombreCapa = document.createElement('p');
    nombreCapa.className = 'attribute-layer-name';
    nombreCapa.textContent = nombre + ' · ' + registros.length + ' registros · ' + columnas.length + ' campos';
    encabezado.append(h, nombreCapa);
    var cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'attribute-close';
    cerrar.textContent = '×';
    cerrar.setAttribute('aria-label', 'Cerrar tabla');
    cerrar.addEventListener('click', function () {
        panel.innerHTML = '<p class="hint">La tabla muestra una fila por elemento geográfico y una columna por dato (atributo). Para abrirla, pulsa ⋮ en una capa y selecciona «Ver atributos». Desliza la tabla horizontalmente para ver más campos.</p>';
    });
    titulo.append(encabezado, cerrar);
    panel.appendChild(titulo);

    var tablaWrap = document.createElement('div');
    tablaWrap.className = 'attribute-table-wrap';
    var tabla = document.createElement('table');
    tabla.className = 'attribute-table';
    var thead = document.createElement('thead');
    var filaTitulos = document.createElement('tr');
    columnas.forEach(function (columna) {
        var th = document.createElement('th');
        th.textContent = columna;
        th.title = columna;
        filaTitulos.appendChild(th);
    });
    thead.appendChild(filaTitulos);
    tabla.appendChild(thead);
    var tbody = document.createElement('tbody');
    registros.slice(inicio, inicio + paginaTamano).forEach(function (registro) {
        var tr = document.createElement('tr');
        columnas.forEach(function (columna) {
            var td = document.createElement('td');
            var valor = registro[columna];
            td.textContent = valor == null ? '' : String(valor);
            if (valor != null) td.title = String(valor);
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    tablaWrap.appendChild(tabla);
    panel.appendChild(tablaWrap);

    var pie = document.createElement('div');
    pie.className = 'attribute-pagination';
    var selectorTamano = document.createElement('label');
    selectorTamano.className = 'attribute-page-size';
    selectorTamano.appendChild(document.createTextNode('Filas '));
    var selectorFilas = document.createElement('select');
    selectorFilas.setAttribute('aria-label', 'Registros mostrados por página');
    [['50', '50'], ['100', '100'], ['250', '250'], ['all', 'Todos']].forEach(function (opcionDatos) {
        var opcion = document.createElement('option');
        opcion.value = opcionDatos[0];
        opcion.textContent = opcionDatos[1];
        selectorFilas.appendChild(opcion);
    });
    selectorFilas.value = tamanoElegido;
    selectorFilas.addEventListener('change', function () { mostrarTablaAtributos(nombre, 0, selectorFilas.value); });
    selectorTamano.appendChild(selectorFilas);
    var anterior = document.createElement('button');
    anterior.type = 'button'; anterior.textContent = 'Anterior'; anterior.disabled = paginaActual === 0;
    anterior.addEventListener('click', function () { mostrarTablaAtributos(nombre, paginaActual - 1, tamanoElegido); });
    var cuenta = document.createElement('span');
    cuenta.textContent = registros.length ? (inicio + 1) + '–' + Math.min(inicio + paginaTamano, registros.length) + ' de ' + registros.length : '0 registros';
    var siguiente = document.createElement('button');
    siguiente.type = 'button'; siguiente.textContent = 'Siguiente';
    siguiente.disabled = inicio + paginaTamano >= registros.length;
    siguiente.addEventListener('click', function () { mostrarTablaAtributos(nombre, paginaActual + 1, tamanoElegido); });
    pie.append(selectorTamano, anterior, cuenta, siguiente);
    panel.appendChild(pie);
}

actualizarPanelCapas();


// ======================================================
// Herramientas de dibujo con botones propios para que siempre sean visibles en la barra.
var estiloPoligono = {
    color: '#89a99c', weight: 2, opacity: 0.95,
    fillColor: '#b9d0c3', fillOpacity: 0.25
};
var estiloLinea = { color: '#c6a978', weight: 4, opacity: 0.9 };
var herramientaPunto = new L.Draw.Marker(map, {
    icon: new L.DivIcon({ className: 'custom-marker', html: '<span></span>', iconSize: [16, 16] })
});
var herramientaLinea = new L.Draw.Polyline(map, { metric: true, shapeOptions: estiloLinea });
var herramientaPoligono = new L.Draw.Polygon(map, {
    allowIntersection: false, showArea: true, metric: true, shapeOptions: estiloPoligono
});
var herramientaEdicion = new L.EditToolbar.Edit(map, { featureGroup: capasDeUsuario });
var herramientaBorrado = new L.EditToolbar.Delete(map, { featureGroup: capasDeUsuario });
var controlesAnalisis = {
    punto: { handler: herramientaPunto, button: document.getElementById('tool-point') },
    linea: { handler: herramientaLinea, button: document.getElementById('tool-line') },
    poligono: { handler: herramientaPoligono, button: document.getElementById('tool-polygon') }
};

function limpiarEstadoHerramientas() {
    Object.keys(controlesAnalisis).forEach(function (clave) {
        controlesAnalisis[clave].button.setAttribute('aria-pressed', 'false');
    });
    var botonEdicion = document.getElementById('tool-edit');
    var botonBorrado = document.getElementById('tool-delete');
    botonEdicion.setAttribute('aria-pressed', 'false');
    botonBorrado.setAttribute('aria-pressed', 'false');
    botonEdicion.querySelector('strong').textContent = 'Editar dibujos';
    botonBorrado.querySelector('strong').textContent = 'Borrar dibujos';
}

function apagarHerramientas(excepto) {
    if (streetViewActive) salirModoStreetView();
    Object.keys(controlesAnalisis).forEach(function (clave) {
        var item = controlesAnalisis[clave];
        if (item.handler !== excepto && item.handler.enabled()) item.handler.disable();
    });
    if (herramientaEdicion !== excepto && herramientaEdicion.enabled()) herramientaEdicion.disable();
    if (herramientaBorrado !== excepto && herramientaBorrado.enabled()) herramientaBorrado.disable();
    limpiarEstadoHerramientas();
}

Object.keys(controlesAnalisis).forEach(function (clave) {
    var item = controlesAnalisis[clave];
    item.button.addEventListener('click', function () {
        var activar = !item.handler.enabled();
        apagarHerramientas(item.handler);
        if (activar) {
            item.handler.enable();
            item.button.setAttribute('aria-pressed', 'true');
            setStatus('Herramienta activa: ' + item.button.querySelector('strong').textContent + '. Dibuja sobre el mapa.');
        } else {
            item.handler.disable();
        }
    });
});

function alternarEdicion(handler, idBoton, textoActivo, mensajeActivo) {
    var boton = document.getElementById(idBoton);
    var etiqueta = boton.querySelector('strong');
    if (handler.enabled()) {
        handler.save();
        handler.disable();
        etiqueta.textContent = idBoton === 'tool-edit' ? 'Editar dibujos' : 'Borrar dibujos';
        boton.setAttribute('aria-pressed', 'false');
        setStatus('Cambios guardados.');
        return;
    }
    apagarHerramientas(handler);
    handler.enable();
    etiqueta.textContent = textoActivo;
    boton.setAttribute('aria-pressed', 'true');
    setStatus(mensajeActivo);
}

document.getElementById('tool-edit').addEventListener('click', function () {
    alternarEdicion(herramientaEdicion, 'tool-edit', 'Guardar edición', 'Edición activa: arrastra los vértices y guarda al terminar.');
});
document.getElementById('tool-delete').addEventListener('click', function () {
    alternarEdicion(herramientaBorrado, 'tool-delete', 'Terminar borrado', 'Borrado activo: selecciona en el mapa los dibujos que quieres quitar.');
});
map.on(L.Draw.Event.DRAWSTOP, limpiarEstadoHerramientas);
map.on(L.Draw.Event.EDITSTOP, limpiarEstadoHerramientas);
map.on(L.Draw.Event.DELETESTOP, limpiarEstadoHerramientas);

function calcularDistancia(latlngs) {
    var distancia = 0;

    for (var i = 1; i < latlngs.length; i++) {
        distancia += map.distance(latlngs[i - 1], latlngs[i]);
    }

    return distancia;
}

function calcularArea(latlngs) {
    if (!latlngs || latlngs.length < 3) {
        return 0;
    }

    if (L.GeometryUtil && L.GeometryUtil.geodesicArea) {
        return L.GeometryUtil.geodesicArea(latlngs);
    }
    var area = 0;
    var radio = 6378137;
    for (var i = 0; i < latlngs.length; i++) {
        var puntoActual = latlngs[i];
        var puntoSiguiente = latlngs[(i + 1) % latlngs.length];
        area += (puntoSiguiente.lng - puntoActual.lng) * Math.PI / 180 *
            (2 + Math.sin(puntoActual.lat * Math.PI / 180) + Math.sin(puntoSiguiente.lat * Math.PI / 180));
    }
    return Math.abs(area * radio * radio / 2);
}

function formatoLongitud(metros) {
    return metros >= 1000 ? (metros / 1000).toFixed(2) + ' km' : metros.toFixed(1) + ' m';
}

function formatoArea(metrosCuadrados) {
    return metrosCuadrados >= 1000000
        ? (metrosCuadrados / 1000000).toFixed(2) + ' km²'
        : metrosCuadrados.toFixed(0) + ' m²';
}

function obtenerMedida(layer) {
    if (layer instanceof L.Polygon && !(layer instanceof L.Rectangle)) {
        return { tipo: 'Polígono', texto: formatoArea(calcularArea(layer.getLatLngs()[0])) };
    }
    if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) {
        return { tipo: 'Línea', texto: formatoLongitud(calcularDistancia(layer.getLatLngs())) };
    }
    return null;
}

var panelMediciones = L.control({ position: 'topleft' });
panelMediciones.onAdd = function () {
    this._container = L.DomUtil.create('section', 'measurement-panel');
    this._container.setAttribute('aria-label', 'Mediciones creadas');
    L.DomEvent.disableClickPropagation(this._container);
    L.DomEvent.disableScrollPropagation(this._container);
    return this._container;
};
panelMediciones.addTo(map);
document.getElementById('sidebar-measurements').appendChild(panelMediciones._container);

function actualizarPanelMediciones() {
    if (!panelMediciones._container) return;
    var elementos = [];
    capasDeUsuario.eachLayer(function (layer) {
        var medida = obtenerMedida(layer);
        if (medida) elementos.push({ layer: layer, medida: medida });
    });
    var html = '<div class="measurement-heading"><div><strong>Mediciones</strong>' +
        '<small>' + elementos.length + ' geometría' + (elementos.length === 1 ? '' : 's') + '</small></div>' +
        '<button type="button" class="clear-measurements" ' + (elementos.length ? '' : 'disabled') + '>Borrar todo</button></div>';
    if (!elementos.length) {
        html += '<p class="measurement-empty">Dibuja una línea o un polígono para ver aquí su longitud o área.</p>';
    } else {
        html += '<ul class="measurement-list">' + elementos.map(function (item, index) {
            return '<li><button type="button" class="measurement-focus" data-index="' + index + '">' +
                '<span>' + item.medida.tipo + ' ' + (index + 1) + '</span><strong>' + item.medida.texto + '</strong></button>' +
                '<button type="button" class="measurement-delete" data-index="' + index + '" aria-label="Borrar ' + item.medida.tipo + ' ' + (index + 1) + '" title="Borrar">×</button></li>';
        }).join('') + '</ul>';
    }
    panelMediciones._container.innerHTML = html;
    panelMediciones._container.querySelector('.clear-measurements').addEventListener('click', function () {
        capasDeUsuario.clearLayers();
        actualizarPanelMediciones();
        setStatus('Se borraron las geometrías creadas.');
    });
    panelMediciones._container.querySelectorAll('.measurement-delete').forEach(function (button) {
        button.addEventListener('click', function () {
            capasDeUsuario.removeLayer(elementos[Number(button.dataset.index)].layer);
            actualizarPanelMediciones();
        });
    });
    panelMediciones._container.querySelectorAll('.measurement-focus').forEach(function (button) {
        button.addEventListener('click', function () {
            var layer = elementos[Number(button.dataset.index)].layer;
            map.fitBounds(layer.getBounds ? layer.getBounds() : L.latLngBounds([layer.getLatLng()]));
            if (layer.openPopup) layer.openPopup();
        });
    });
}

map.on(L.Draw.Event.CREATED, function (event) {
    var layer = event.layer;
    capasDeUsuario.addLayer(layer);

    if (layer instanceof L.Marker) {
        layer.bindPopup('Punto creado');
    }
    var medida = obtenerMedida(layer);
    if (medida) {
        layer.bindPopup('<strong>' + medida.tipo + '</strong><br>' +
            (medida.tipo === 'Polígono' ? 'Área: ' : 'Longitud: ') + medida.texto);
    }
    actualizarPanelMediciones();
});

map.on(L.Draw.Event.EDITED, function (event) {
    event.layers.eachLayer(function (layer) {
        var medida = obtenerMedida(layer);
        if (medida && layer.getPopup()) {
            layer.setPopupContent('<strong>' + medida.tipo + '</strong><br>' +
                (medida.tipo === 'Polígono' ? 'Área: ' : 'Longitud: ') + medida.texto);
        }
    });
    actualizarPanelMediciones();
    setStatus('Las geometrias fueron actualizadas.');
});

map.on(L.Draw.Event.DELETED, function () {
    actualizarPanelMediciones();
    setStatus('La geometria fue eliminada.');
});

capasDeUsuario.on('layerremove', actualizarPanelMediciones);
actualizarPanelMediciones();

function setStatus(mensaje) {
    var status = document.querySelector('.map-status-control');
    if (status) {
        status.textContent = mensaje;
        return;
    }

    status = L.DomUtil.create('div', 'map-status-control');
    status.textContent = mensaje;
    status.setAttribute('role', 'status');
    document.getElementById('sidebar-status').appendChild(status);
}

setStatus('Herramientas activas: medición, puntos y polígonos.');


// ======================================================
// CONTROL DE COORDENADAS
// ======================================================

var coordsControl = L.control({
    position: 'bottomleft'
});


coordsControl.onAdd = function (map) {

    this._div = L.DomUtil.create(
        'div',
        'leaflet-bar coordenadas-control'
    );

    this._div.innerHTML =
        'Lat: -- | Lon: --';

    return this._div;
};


coordsControl.addTo(map);
document.getElementById('sidebar-coordinates').appendChild(coordsControl._div);

document.getElementById('zoom-in').addEventListener('click', function () { map.zoomIn(); });
document.getElementById('zoom-out').addEventListener('click', function () { map.zoomOut(); });
document.getElementById('zoom-home').addEventListener('click', function () {
    map.fitBounds(mapBounds, { padding: [24, 24] });
});

document.getElementById('sidebar-toggle').addEventListener('click', function () {
    document.getElementById('workspace').classList.add('collapsed');
    map.invalidateSize();
});
document.getElementById('sidebar-reopen').addEventListener('click', function () {
    document.getElementById('workspace').classList.remove('collapsed');
    map.invalidateSize();
});

function cerrarGuia() {
    document.getElementById('welcome-guide').hidden = true;
    document.getElementById('guide-toggle').setAttribute('aria-expanded', 'false');
    document.getElementById('guide-toggle').focus();
}

document.getElementById('guide-close').addEventListener('click', cerrarGuia);
var pasosRecorrido = [
    { selector: '.sidebar-nav', titulo: '1. Buscar y volver al municipio', texto: 'Escribe una dirección, un municipio o coordenadas en formato latitud, longitud y pulsa «Buscar». «San Pedro» vuelve al municipio. «Mi ubicación» pide permiso para mostrar tu posición; el botón de pantalla completa amplía el mapa.' },
    { selector: '.panel-section', indice: 0, titulo: '2. Elegir el mapa de fondo', texto: 'Estas opciones cambian el fondo (por ejemplo, calles o satélite). Selecciona una sola opción: el fondo da contexto y no representa una capa temática.' },
    { selector: '.panel-section', indice: 1, titulo: '3. Encender capas de información', texto: 'Cada casilla controla una capa. Márcala para dibujar sus datos sobre el mapa y desmárcala para ocultarlos. Puedes combinar varias capas. Si aparece una leyenda, úsala para entender sus colores o símbolos.' },
    { selector: '.sidebar-layer-row .layer-actions-toggle', titulo: '4. Abrir los atributos de una capa', texto: 'Pulsa este botón ⋮ en la fila de una capa y elige «Ver atributos». La tabla contiene una fila por elemento y una columna por dato. Puedes desplazarte horizontalmente, cambiar cuántas filas se muestran y pasar de página.' },
    { selector: '.sidebar-zoom-controls', titulo: '5. Acercar, alejar y centrar', texto: '«Acercar» muestra más detalle y «Alejar» amplía el área visible. «Centro» vuelve a la vista del municipio. También puedes arrastrar el mapa y usar la rueda del ratón.' },
    { selector: '.tools-section', titulo: '6. Explorar, dibujar y medir', texto: '«Crear mapa temático» prepara una hoja para imprimir o guardar como PDF. «Comparar imágenes» permite elegir fechas satelitales o clasificaciones de 2014, 2020 y 2026, y mover el divisor. Street View abre una panorámica al elegir un punto. Punto marca un sitio; Línea mide distancia; Polígono mide área; Editar y Borrar permiten ajustar o quitar tus dibujos.' },
    { selector: '#map', titulo: '7. El mapa y sus controles', texto: 'Aquí aparecen el municipio y las capas activas. Haz clic en un elemento para ver su ventana de información si está disponible. La escala y las coordenadas ayudan a orientarte.' },
    { selector: '.sidebar-heading', titulo: '8. Mostrar u ocultar el panel', texto: 'La flecha oculta el panel para dar más espacio al mapa; vuelve a pulsar la pestaña que aparece al borde para recuperarlo. El signo de interrogación abre esta explicación otra vez.' },
    { selector: '#theme-toggle', titulo: '9. Cambiar la apariencia', texto: 'Este botón alterna entre modo claro y oscuro. El cambio solo modifica la apariencia de la interfaz.' },
    { selector: '#sidebar-resizer', titulo: '10. Ajustar el ancho del panel', texto: 'Arrastra esta barra divisoria hacia un lado u otro para dar más espacio al panel o al mapa. En dispositivos táctiles también puedes arrastrarla con el dedo.' }
];
var pasoRecorridoActual = 0;
function mostrarPasoRecorrido(indice) {
    pasoRecorridoActual = Math.max(0, Math.min(pasosRecorrido.length - 1, indice));
    var paso = pasosRecorrido[pasoRecorridoActual];
    var destino = document.querySelectorAll(paso.selector)[paso.indice || 0];
    if (!destino && pasoRecorridoActual === 3) destino = document.getElementById('layer-list');
    if (!destino) return;
    var detalle = destino.closest('details');
    while (detalle) {
        detalle.open = true;
        detalle = detalle.parentElement.closest('details');
    }
    if (destino.closest('#sidebar')) destino.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    document.getElementById('tour-progress').textContent = 'PASO ' + (pasoRecorridoActual + 1) + ' DE ' + pasosRecorrido.length;
    document.getElementById('tour-title').textContent = paso.titulo;
    document.getElementById('tour-description').textContent = paso.texto;
    document.getElementById('tour-back').disabled = pasoRecorridoActual === 0;
    document.getElementById('tour-next').innerHTML = pasoRecorridoActual === pasosRecorrido.length - 1 ? 'Terminar <span aria-hidden="true">✓</span>' : 'Siguiente <span aria-hidden="true">→</span>';
    window.requestAnimationFrame(function () {
        var caja = destino.getBoundingClientRect();
        var foco = document.getElementById('tour-spotlight');
        foco.style.left = Math.max(4, caja.left - 5) + 'px';
        foco.style.top = Math.max(4, caja.top - 5) + 'px';
        foco.style.width = Math.min(caja.width + 10, window.innerWidth - Math.max(4, caja.left - 5)) + 'px';
        foco.style.height = Math.min(caja.height + 10, window.innerHeight - Math.max(4, caja.top - 5)) + 'px';
    });
}
function finalizarRecorrido() {
    document.getElementById('guided-tour').hidden = true;
    document.getElementById('guide-toggle').focus();
}
function iniciarRecorrido() {
    cerrarGuia();
    document.getElementById('guided-tour').hidden = false;
    mostrarPasoRecorrido(0);
    document.getElementById('tour-next').focus();
}
document.getElementById('guide-start').addEventListener('click', iniciarRecorrido);
document.getElementById('guide-skip').addEventListener('click', cerrarGuia);
document.getElementById('tour-skip').addEventListener('click', finalizarRecorrido);
document.getElementById('tour-back').addEventListener('click', function () { mostrarPasoRecorrido(pasoRecorridoActual - 1); });
document.getElementById('tour-next').addEventListener('click', function () {
    if (pasoRecorridoActual === pasosRecorrido.length - 1) finalizarRecorrido();
    else mostrarPasoRecorrido(pasoRecorridoActual + 1);
});
document.getElementById('guide-toggle').addEventListener('click', function () {
    var guia = document.getElementById('welcome-guide');
    guia.hidden = !guia.hidden;
    this.setAttribute('aria-expanded', String(!guia.hidden));
    if (!guia.hidden) document.getElementById('guide-start').focus();
});
document.getElementById('welcome-guide').addEventListener('click', function (event) {
    if (event.target === this) cerrarGuia();
});
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !document.getElementById('guided-tour').hidden) {
        finalizarRecorrido();
        return;
    }
    if (event.key === 'Escape' && !document.getElementById('welcome-guide').hidden) {
        cerrarGuia();
    }
});
document.getElementById('guide-start').focus();

// Búsqueda de coordenadas o lugares (municipio/dirección) en Colombia.
var cacheBusquedaLugares = Object.create(null);
var ultimaSolicitudLugar = 0;
var numeroSolicitudLugar = 0;
var marcadorBusqueda = null;

function mostrarResultadosBusqueda(resultados) {
    var panel = document.getElementById('search-results');
    panel.textContent = '';
    if (!resultados.length) {
        var vacio = document.createElement('p');
        vacio.className = 'search-results-empty';
        vacio.textContent = 'No encontramos coincidencias. Prueba con el municipio y departamento.';
        panel.appendChild(vacio);
        panel.hidden = false;
        return;
    }
    resultados.forEach(function (resultado) {
        var opcion = document.createElement('button');
        opcion.type = 'button';
        opcion.className = 'search-result';
        opcion.setAttribute('role', 'option');
        opcion.textContent = resultado.display_name;
        opcion.addEventListener('click', function () {
            var punto = [Number(resultado.lat), Number(resultado.lon)];
            if (!punto.every(Number.isFinite)) return;
            if (marcadorBusqueda) capasDeUsuario.removeLayer(marcadorBusqueda);
            marcadorBusqueda = L.marker(punto).addTo(capasDeUsuario);
            var popup = document.createElement('div');
            popup.textContent = resultado.display_name;
            marcadorBusqueda.bindPopup(popup).openPopup();
            var caja = resultado.boundingbox;
            if (caja && caja.length === 4) {
                var bounds = L.latLngBounds(
                    [Number(caja[0]), Number(caja[2])],
                    [Number(caja[1]), Number(caja[3])]
                );
                map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
            } else {
                map.setView(punto, 16);
            }
            panel.hidden = true;
            setStatus('Ubicación encontrada: ' + resultado.display_name + '.');
        });
        panel.appendChild(opcion);
    });
    panel.hidden = false;
}

function buscarLugar(query) {
    var normalizada = query.trim().toLocaleLowerCase('es');
    var idSolicitud = ++numeroSolicitudLugar;
    if (cacheBusquedaLugares[normalizada]) {
        mostrarResultadosBusqueda(cacheBusquedaLugares[normalizada]);
        return;
    }

    setStatus('Buscando municipio o dirección…');
    var espera = Math.max(0, 1100 - (Date.now() - ultimaSolicitudLugar));
    window.setTimeout(function () {
        if (idSolicitud !== numeroSolicitudLugar) return;
        ultimaSolicitudLugar = Date.now();
        var parametros = new URLSearchParams({
            q: query + ', Colombia',
            countrycodes: 'co',
            format: 'jsonv2',
            addressdetails: '1',
            limit: '5',
            'accept-language': 'es'
        });
        fetch('https://nominatim.openstreetmap.org/search?' + parametros.toString(), {
            headers: { 'Accept': 'application/json' }
        })
            .then(function (respuesta) {
                if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
                return respuesta.json();
            })
            .then(function (resultados) {
                if (idSolicitud !== numeroSolicitudLugar) return;
                cacheBusquedaLugares[normalizada] = resultados;
                mostrarResultadosBusqueda(resultados);
                if (resultados.length) setStatus('Selecciona un resultado para centrar el mapa.');
            })
            .catch(function (error) {
                if (idSolicitud !== numeroSolicitudLugar) return;
                console.error('Falló la búsqueda geográfica:', error);
                mostrarResultadosBusqueda([]);
                setStatus('No se pudo completar la búsqueda. Revisa la conexión a Internet.');
            });
    }, espera);
}

document.getElementById('coordinate-search').addEventListener('submit', function (event) {
    event.preventDefault();
    var texto = document.getElementById('coordinate-input').value.trim();
    if (!texto) {
        setStatus('Escribe unas coordenadas, un municipio o una dirección.');
        return;
    }
    var partes = texto.split(/[;,\s]+/).filter(Boolean).map(Number);
    var sonCoordenadas = partes.length === 2 && partes.every(Number.isFinite) &&
        Math.abs(partes[0]) <= 90 && Math.abs(partes[1]) <= 180;
    if (!sonCoordenadas) {
        buscarLugar(texto);
        return;
    }
    numeroSolicitudLugar++;
    if (marcadorBusqueda) capasDeUsuario.removeLayer(marcadorBusqueda);
    map.setView([partes[0], partes[1]], 16);
    marcadorBusqueda = L.marker([partes[0], partes[1]]).addTo(capasDeUsuario)
        .bindPopup('Coordenadas: ' + partes[0].toFixed(6) + ', ' + partes[1].toFixed(6))
        .openPopup();
    document.getElementById('search-results').hidden = true;
    setStatus('Coordenadas encontradas.');
});

document.addEventListener('click', function (event) {
    var resultados = document.getElementById('search-results');
    if (!resultados.contains(event.target) && !document.getElementById('coordinate-search').contains(event.target)) {
        resultados.hidden = true;
    }
});

document.getElementById('home-button').addEventListener('click', function () {
    map.fitBounds(mapBounds, { padding: [24, 24] });
});

document.getElementById('locate-button').addEventListener('click', function () {
    if (!navigator.geolocation) {
        setStatus('Este navegador no permite obtener la ubicación.');
        return;
    }
    setStatus('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(function (position) {
        var point = [position.coords.latitude, position.coords.longitude];
        map.setView(point, 16);
        L.circleMarker(point, {
            radius: 9, color: '#fff', weight: 3, fillColor: '#83aebb', fillOpacity: 1
        }).addTo(capasDeUsuario).bindPopup('Estás aquí').openPopup();
        setStatus('Ubicación actual encontrada.');
    }, function () {
        setStatus('No se pudo obtener la ubicación. Revisa los permisos del navegador.');
    }, { enableHighAccuracy: true, timeout: 10000 });
});

document.getElementById('fullscreen-button').addEventListener('click', function () {
    var contenedor = document.documentElement;
    if (!document.fullscreenElement) {
        contenedor.requestFullscreen().catch(function () {
            setStatus('No se pudo activar pantalla completa.');
        });
    } else {
        document.exitFullscreen();
    }
});


// ======================================================
// ACTUALIZAR COORDENADAS AL MOVER EL CURSOR
// ======================================================

map.on('mousemove', function (e) {

    coordsControl._div.innerHTML =
        'Lat: ' +
        e.latlng.lat.toFixed(6) +
        ' | Lon: ' +
        e.latlng.lng.toFixed(6);

});

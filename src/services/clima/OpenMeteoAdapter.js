const config = require('../../config/env');
const { sumarDias, hoyColombia } = require('../../utils/validaciones');

const DIAS_PERIODO = 30;
// Los datos históricos de Open-Meteo (ERA5) llegan con ~5 días de retraso.
const DIAS_RETRASO_DATOS = 5;

/**
 * PATRÓN ADAPTER
 * Problema: Open-Meteo responde con su propio formato (results[], daily.time[],
 * daily.temperature_2m_mean[], daily.precipitation_sum[]...). El negocio solo
 * necesita "la temperatura promedio y la lluvia del periodo de la lectura".
 * Solución: este adaptador hace las dos llamadas (geocodificación + clima) y
 * convierte la respuesta en un objeto propio del dominio (DatoClima):
 *   { ciudad, latitud, longitud, desde, hasta, temperaturaPromedio, precipitacionTotal, fuente }
 * Si mañana se cambia de proveedor de clima, solo cambia este archivo.
 */
class OpenMeteoAdapter {
  #urlClima;
  #urlGeocodificacion;
  #pais;
  #timeoutMs;
  #cacheCoordenadas = new Map(); // ciudad -> coordenadas (solo es caché; no guarda estado de negocio)

  constructor({
    urlClima = config.clima.urlBase,
    urlGeocodificacion = config.clima.urlGeocodificacion,
    pais = config.clima.pais,
    timeoutMs = config.clima.timeoutMs,
  } = {}) {
    this.#urlClima = urlClima;
    this.#urlGeocodificacion = urlGeocodificacion;
    this.#pais = pais;
    this.#timeoutMs = timeoutMs;
  }

  async obtenerDatoClima(ciudad, fechaLectura) {
    const coordenadas = await this.#obtenerCoordenadas(ciudad);
    const { desde, hasta } = this.#calcularVentana(fechaLectura);

    const parametros = new URLSearchParams({
      latitude: coordenadas.latitud,
      longitude: coordenadas.longitud,
      start_date: desde,
      end_date: hasta,
      daily: 'temperature_2m_mean,precipitation_sum',
      timezone: 'auto',
    });
    const datos = await this.#pedirJson(`${this.#urlClima}/archive?${parametros}`);
    return this.#adaptar(datos, coordenadas, desde, hasta);
  }

  /** Los 30 días que terminan en la fecha de lectura, sin pasar la fecha disponible. */
  #calcularVentana(fechaLectura) {
    const ultimoDisponible = sumarDias(hoyColombia(), -DIAS_RETRASO_DATOS);
    const hasta = fechaLectura < ultimoDisponible ? fechaLectura : ultimoDisponible;
    const desde = sumarDias(fechaLectura, -(DIAS_PERIODO - 1));
    return { desde: desde < hasta ? desde : sumarDias(hasta, -(DIAS_PERIODO - 1)), hasta };
  }

  async #obtenerCoordenadas(ciudad) {
    const clave = ciudad.toLowerCase();
    if (this.#cacheCoordenadas.has(clave)) return this.#cacheCoordenadas.get(clave);

    const parametros = new URLSearchParams({ name: ciudad, count: '1', language: 'es', format: 'json' });
    if (this.#pais) parametros.set('countryCode', this.#pais);
    const datos = await this.#pedirJson(`${this.#urlGeocodificacion}/search?${parametros}`);

    const lugar = Array.isArray(datos.results) ? datos.results[0] : null;
    if (!lugar) {
      throw new Error(`Open-Meteo no encontró la ciudad "${ciudad}"`);
    }
    const coordenadas = { ciudad: lugar.name, latitud: lugar.latitude, longitud: lugar.longitude };
    this.#cacheCoordenadas.set(clave, coordenadas);
    return coordenadas;
  }

  async #pedirJson(url) {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(this.#timeoutMs) });
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok || datos.error) {
      // 429 = cuota agotada; 4xx/5xx = error de la API
      throw new Error(`Open-Meteo respondió ${respuesta.status}: ${datos.reason || 'sin detalle'}`);
    }
    return datos;
  }

  #adaptar(datos, coordenadas, desde, hasta) {
    const diario = datos.daily || {};
    const temperaturas = (diario.temperature_2m_mean || []).filter((v) => typeof v === 'number');
    const lluvias = (diario.precipitation_sum || []).filter((v) => typeof v === 'number');

    if (temperaturas.length === 0 && lluvias.length === 0) {
      throw new Error('Open-Meteo no devolvió datos para el periodo');
    }
    const promedio = temperaturas.length
      ? temperaturas.reduce((a, b) => a + b, 0) / temperaturas.length
      : null;
    const total = lluvias.length ? lluvias.reduce((a, b) => a + b, 0) : null;

    return {
      ciudad: coordenadas.ciudad,
      latitud: coordenadas.latitud,
      longitud: coordenadas.longitud,
      desde,
      hasta,
      temperaturaPromedio: promedio === null ? null : Math.round(promedio * 100) / 100,
      precipitacionTotal: total === null ? null : Math.round(total * 100) / 100,
      fuente: 'Open-Meteo',
    };
  }
}

module.exports = OpenMeteoAdapter;

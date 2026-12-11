const { nombrePeriodo, fechaCorta, numero } = require('../utils/formato');

/**
 * Instrucciones (prompts) que se envían a la IA.
 * Cada función devuelve { sistema, usuario }:
 *   - sistema: el papel que cumple la IA y las reglas que no puede romper.
 *   - usuario: los datos REALES del cliente o de la PQRS, ya ordenados.
 * Solo se envía lo necesario: no viajan documento, teléfono ni dirección.
 */

const SISTEMA_CONSUMOS = `Trabajas en el área de eficiencia energética e hídrica de una empresa colombiana que presta acueducto, energía y gas domiciliario.
Vas a leer el historial de lecturas de un suscriptor junto con el clima de cada periodo (temperatura media en °C y lluvia acumulada en mm, medidos en su ciudad).

Qué debes escribir:
1. Un párrafo que diga, servicio por servicio, si el consumo subió, bajó o se mantuvo entre el primer y el último periodo, con las cifras y la unidad.
2. Si el clima ayuda a entender un cambio, dilo con prudencia (por ejemplo: más calor suele aumentar la energía por ventiladores o neveras; menos lluvia suele aumentar el agua para riego o aseo). Si los datos no muestran relación, dilo también.
3. Una sola recomendación práctica, pensada para el servicio que más subió o que más pesa en la factura.

Reglas:
- Usa únicamente los números que aparecen en los datos. No inventes valores, causas, visitas ni personas en el hogar.
- Si falta el clima de un periodo, menciónalo y no lo supongas.
- Escribe en español de Colombia, trato de usted, frases cortas.
- Texto plano: sin markdown, sin asteriscos, sin viñetas, sin emojis.
- Usa exactamente dos encabezados, cada uno en su propia línea: "Tendencia observada:" (máximo 100 palabras) y "Recomendación de ahorro:" (máximo 60 palabras).`;

const SISTEMA_PQRS = `Eres redactor de la oficina de atención al usuario de una empresa colombiana de servicios públicos domiciliarios (acueducto, energía y gas).
Vas a preparar un BORRADOR de respuesta para una PQRS. Un funcionario lo revisará y corregirá antes de enviarlo; tú no lo envías.

El borrador debe:
- Saludar al usuario por su nombre.
- Demostrar que se leyó el caso, retomando con tus palabras el hecho concreto que describe.
- Indicar el siguiente paso razonable según el tipo: en un reclamo o queja, revisión del caso o visita técnica; en una petición, el trámite o la información solicitada; en una sugerencia, agradecerla e indicar que se trasladará al área correspondiente.
- Mencionar que la respuesta definitiva se dará dentro de los términos legales, solo si es petición, queja o reclamo.

Reglas:
- No prometas fechas exactas, devoluciones, descuentos, indemnizaciones ni resultados que no estén en los datos.
- No inventes números de radicado, nombres de funcionarios ni teléfonos.
- Español de Colombia, trato de usted, tono respetuoso y empático, entre 70 y 130 palabras.
- Texto plano: sin markdown, sin asteriscos, sin emojis.
- Termina con "Cordialmente," y, en la línea siguiente, "Equipo de Atención al Usuario".`;

/**
 * @param {object} cliente   { nombre, ciudad }
 * @param {Array}  servicios [{ tipo, unidad, consumos: [{ periodo, cantidad, clima }] }]
 */
function promptConsumos(cliente, servicios) {
  const lineas = [];
  for (const servicio of servicios) {
    lineas.push(`Servicio: ${servicio.tipo} (unidad: ${servicio.unidad})`);
    for (const c of servicio.consumos) {
      const temp = c.clima?.temperaturaPromedio ?? null;
      const lluvia = c.clima?.precipitacionTotal ?? null;
      lineas.push(
        `- ${nombrePeriodo(c.periodo)}: ${numero(c.cantidad)} ${servicio.unidad}; ` +
        `temperatura media ${temp === null ? 'sin dato' : `${numero(temp)} °C`}; ` +
        `lluvia ${lluvia === null ? 'sin dato' : `${numero(lluvia)} mm`}`
      );
    }
    lineas.push('');
  }

  return {
    sistema: SISTEMA_CONSUMOS,
    usuario: `Suscriptor: ${cliente.nombre}\nCiudad: ${cliente.ciudad}\n\nHistorial de lecturas (de la más antigua a la más reciente):\n${lineas.join('\n').trim()}`,
  };
}

/** @param {object} pqrs { id, tipo, asunto, descripcion, fechaCreacion, clienteNombre } */
function promptBorradorPqrs(pqrs) {
  return {
    sistema: SISTEMA_PQRS,
    usuario: [
      `Tipo de PQRS: ${pqrs.tipo}`,
      `Radicada el: ${fechaCorta(pqrs.fechaCreacion)}`,
      `Nombre del usuario: ${pqrs.clienteNombre}`,
      `Asunto: ${pqrs.asunto}`,
      'Lo que escribió el usuario:',
      `"""${pqrs.descripcion}"""`,
    ].join('\n'),
  };
}

module.exports = { promptConsumos, promptBorradorPqrs };

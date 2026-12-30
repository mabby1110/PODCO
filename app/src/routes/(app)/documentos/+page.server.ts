import { obtenerInvolucrados, registrarEventoSAM } from '$lib/server/sam';
import { procesarDocumentos } from '$lib/server/supabase/util';
import { fail, type Actions } from '@sveltejs/kit';
import crypto from 'crypto';
function generateId(prefix = 'BMS') {
	const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
	const hash = crypto.randomBytes(4).toString('hex');
	return `${prefix}-${date}-${hash}`;
}
export const actions: Actions = {
	subirAdjunto: async ({ request, locals: { user, supabase } }) => {
		const formData = await request.formData();
		const tipo = formData.get('tipo') as string;

		try {
			const documentos = await procesarDocumentos(formData);

			if (!documentos || documentos.length === 0) {
				return { success: true, message: 'Sin documentos procesados' };
			}

			const { data: result, error } = await supabase.from(tipo).insert(documentos);

			if (error) {
				return fail(500, { error: error.message });
			}
			console.log(result, error);
			return { success: true };
		} catch (error) {
			console.error('Error en acción subirAdjunto:', error);
			return fail(500, { error: 'Fallo al procesar la subida de documentos' });
		}
	},
	crearPotencial: async ({ request, locals: { supabase, user } }) => {
		const formData = await request.formData();
		const pedidosACrear = JSON.parse((formData.get('pedidosACrear') as string) || '[]');
		const idOportunidad = formData.get('idOportunidad') as string;
		console.log('Crear Potencial: \n', formData);
		try {
			let resultActualizacion: any[] = [];

			// PEDIDOS A CREAR
			if (pedidosACrear.length > 0) {
				console.log('pedidos a crear: ', pedidosACrear);
				const id_agrupacion = generateId('BMS-P');

				const pedidosParaCrear = pedidosACrear.map((pedido: any) => ({
					id_producto: pedido.id_producto,
					cantidad: pedido.cantidad,
					moneda: pedido.moneda ?? 'USD',
					precio_unitario: pedido.precio_unitario ?? 0,
					id_oportunidad: idOportunidad,
					fase: 2,
					id_agrupacion,
					id_agente: user.id
				}));

				const { data: result, error: errorCreacion } = await supabase
					.from('pedidos')
					.insert(pedidosParaCrear)
					.select();

				if (errorCreacion) {
					console.log(errorCreacion);
					return fail(500, { error: errorCreacion.message });
				}

				await Promise.all(
					result.map((pedido) =>
						registrarEventoSAM(supabase, {
							idAgente: user.id,
							idAutorObjeto: pedido.id_agente,
							tipoObjeto: 'pedidos',
							idObjeto: pedido.id,
							accion: 'create',
							cambios: pedido,
							destinatarios: obtenerInvolucrados(pedido)
						})
					)
				);
			}
			return { success: true };
		} catch (error) {
			console.error('Error en acción subirAdjunto:', error);
			return fail(500, { error: 'Fallo al procesar la subida de documentos' });
		}
	},
	crearCotizacion: async ({ request, locals: { supabase, user } }) => {
		console.log('Subir cotizacion: \n');
		const formData = await request.formData();
		const cliente_final = formData.get('cliente_final') as string;
		const atencion = formData.get('atencion') as string;
		const pedidosACrear = JSON.parse((formData.get('pedidosACrear') as string) || '[]');
		const promesa_entrega = formData.get('promesa_entrega') as string;
		const condiciones_pago = formData.get('condiciones_pago') as string;
		const forma_embarque = formData.get('forma_embarque') as string;
		try {
			// PEDIDOS A CREAR
			if (pedidosACrear.length > 0) {
				const id_agrupacion = generateId('BMS-P');

				const pedidosParaCrear = pedidosACrear.map((pedido: any) => ({
					id_producto: pedido.id_producto,
					cantidad: pedido.cantidad,
					moneda: pedido.moneda ?? 'USD',
					precio_unitario: pedido.precio_unitario ?? 0,
					id_oportunidad: pedido.id_oportunidad,
					fase: 3,
					ref: pedido.ref,
					promesa_entrega: promesa_entrega,
					condiciones_pago: condiciones_pago,
					forma_embarque: forma_embarque,
					id_agrupacion,
					cliente_final: cliente_final || '',
					atencion: atencion || '',
					id_agente: user.id,
					observaciones: pedido.observaciones || null
				}));

				console.log('pedidos a crear: ', pedidosParaCrear);
				const { data: result, error: errorCreacion } = await supabase
					.from('pedidos')
					.insert(pedidosParaCrear)
					.select();

				if (errorCreacion) {
					console.log(errorCreacion);
					return fail(500, { error: errorCreacion.message });
				}

				await Promise.all(
					result.map((pedido) =>
						registrarEventoSAM(supabase, {
							idAgente: user.id,
							idAutorObjeto: pedido.id_agente,
							tipoObjeto: 'oportunidades',
							idObjeto: pedido.id_oportunidad,
							accion: 'create',
							cambios: pedido,
							destinatarios: obtenerInvolucrados(pedido)
						})
					)
				);
			}

			return { success: true };
		} catch (error) {
			console.error('Error en acción subirAdjunto:', error);
			return fail(500, { error: 'Fallo al procesar la subida de documentos' });
		}
	},
	subirOcc: async ({ request, locals: { supabase } }) => {
		const formData = await request.formData();
		const tipo = formData.get('tipo') as string;
		const pedidosACrear = JSON.parse((formData.get('pedidosACrear') as string) || '[]');
		console.log('Subir occ: \n', pedidosACrear);
		try {
			const documentos = await procesarDocumentos(formData);

			if (!documentos || documentos.length === 0 || pedidosACrear.length === 0) {
				return { success: true, message: 'Sin documentos procesados' };
			}

			const { data: doc_cotizacion, error } = await supabase
				.from(tipo)
				.insert(documentos)
				.select()
				.single();

			if (error) {
				return fail(500, { error: error.message });
			}
			// console.log('resultado: ', doc_cotizacion, error);

			let resultActualizacion: any[] = [];
			// PEDIDOS A CREAR
			if (pedidosACrear.length > 0) {
				const id_agrupacion = generateId('BMS-P');
				const pedidosParaCrear = pedidosACrear.map((pedido: any) => ({
					id_producto: pedido.id_producto,
					cantidad: pedido.cantidad,
					moneda: pedido.moneda ?? 'USD',
					precio_unitario: pedido.precio_unitario,
					id_agrupacion: id_agrupacion,
					id_oportunidad: pedido.id_oportunidad,
					fase: 4,
					stock: pedido.stock
				}));

				console.log('pedidos a crear: ', pedidosParaCrear);
				const { data: resultCreacion, error: errorCreacion } = await supabase
					.from('pedidos')
					.insert(pedidosParaCrear)
					.select();

				if (errorCreacion) {
					console.log(errorCreacion);
					return fail(500, { error: errorCreacion.message });
				}
			}

			return { success: true };
		} catch (error) {
			console.error('Error en acción subirAdjunto:', error);
			return fail(500, { error: 'Fallo al procesar la subida de documentos' });
		}
	}
	// addCotizacion: async ({ request, locals: { supabase } }) => {
	// 	const formData = await request.formData();
	// 	const id_nodo = formData.get('id_nodo') as string;
	// 	console.log('agregar doc cotizacion\n', formData);
	// 	if (!id_nodo) return fail(400, { error: 'id_nodo requerido' });

	// 	const docs = await procesarDocumentos(formData, id_nodo, 'docs_cotizaciones');
	// 	console.log('docs', docs);
	// 	if (!docs || docs.length === 0) return fail(400, { error: 'Documento no procesado' });

	// 	const total = formData.get('totales');

	// 	const documento = {
	// 		...docs[0],
	// 		total: total,
	// 		id_oportunidad: id_nodo
	// 	};

	// 	const { data: result, error } = await supabase
	// 		.from('docs_cotizaciones')
	// 		.insert(documento)
	// 		.select('id')
	// 		.single();

	// 	if (error) return fail(500, { error: error.message });
	// 	if (!result) return fail(500, { error: 'Error al recuperar ID de cotización' });

	// 	return {
	// 		success: true,
	// 		id: result.id
	// 	};
	// },
	// addOcc: async ({ request, locals: { supabase } }) => {
	// 	const formData = await request.formData();
	// 	const id_nodo = formData.get('id_nodo') as string;
	// 	console.log('agregar doc orden de compra cliente (occ)\n', formData);
	// 	if (!id_nodo) return fail(400, { error: 'id_nodo requerido' });

	// 	const docs = await procesarDocumentos(formData, id_nodo, 'docs_occ');
	// 	console.log('docs', docs);
	// 	if (!docs || docs.length === 0) return fail(400, { error: 'Documento no procesado' });

	// 	const total = formData.get('totales');

	// 	const documento = {
	// 		...docs[0],
	// 		total: total,
	// 		id_oportunidad: id_nodo
	// 	};

	// 	const { data: result, error } = await supabase
	// 		.from('docs_occ')
	// 		.insert(documento)
	// 		.select('id')
	// 		.single();

	// 	if (error) return fail(500, { error: error.message });
	// 	if (!result) return fail(500, { error: 'Error al recuperar ID de cotización' });

	// 	return {
	// 		success: true,
	// 		id: result.id
	// 	};
	// },
	// reload: async () => {
	// 	return { success: true };
	// },

	// delete: async ({ request, locals: { supabase } }) => {
	// 	const formData = await request.formData();
	// 	const id = formData.get('id') as string;

	// 	if (!id) {
	// 		return fail(400, { error: 'ID requerido' });
	// 	}

	// 	const { error } = await supabase.from('actividades').delete().eq('id', id);

	// 	if (error) {
	// 		return fail(500, { error: error.message });
	// 	}

	// 	return { success: true };
	// }
};

import { generateId } from '$lib/server/google/sheets';
import { obtenerInvolucrados, registrarEventoSAM } from '$lib/server/sam';
import { fail, type Actions } from '@sveltejs/kit';
export const actions: Actions = {
	add: async ({ request, locals: { supabase, user } }) => {
		if (!user) return fail(401, { error: 'No autorizado' });

		const formData = await request.formData();
		const data = Object.fromEntries(formData.entries());

		console.log('\nCrear actividad:\n');
		console.log(data);

		data.id = generateId('BMS-ACT');
		if (typeof data.requisito_gasto === 'string') {
			try {
				data.requisito_gasto = JSON.parse(data.requisito_gasto);
				console.log('\ndata.requisito_gasto:\n', data.requisito_gasto);
			} catch (e) {
				console.error('Error al parsear la requisito_gasto', e);
			}
		}

		console.log('\ndata:\n', data);

		const { data: result, error } = await supabase
			.from('actividades')
			.insert(data)
			.select('id')
			.single();

		console.log('\nObjeto creado:\n', result, error);
		if (error) {
			return fail(500, { error: error.message });
		}

		// Registro centralizado en SAM
		await registrarEventoSAM(supabase, {
			idAgente: user.id,
			tipoObjeto: 'actividades',
			idObjeto: result.id,
			accion: 'add',
			cambios: data,
			destinatarios: obtenerInvolucrados(result),
			notificarAlAutor: true
		});

		return { success: true, id: result.id };
	},

	update: async ({ request, locals: { user, supabase } }) => {
		if (!user) return fail(401, { error: 'No autorizado' });

		console.log('\nActualizar actividad:\n');

		const formData = await request.formData();

		const data = Object.fromEntries(formData.entries());
		console.log(data);

		if (typeof data.requisito_gasto === 'string') {
			try {
				data.requisito_gasto = JSON.parse(data.requisito_gasto);

				console.log('\ndata.requisito_gasto:\n', data.requisito_gasto);
			} catch (e) {
				console.error('Error al parsear la requisito_gasto', e);
			}
		}

		if (typeof data.historia === 'string') {
			try {
				data.historia = JSON.parse(data.historia);
			} catch (e) {
				console.error('Error al parsear la historia', e);
			}
		}

		const id = data['id'] as string;

		if (!id) return fail(400, { error: 'ID requerido' });

		const { data: result, error: err } = await supabase
			.from('actividades')
			.update(data)
			.eq('id', id)
			.select()
			.single();
		if (err) {
			return fail(500, { error: err.message });
		}

		console.log('result', result, 'error', err);

		// Registro centralizado en SAM
		await registrarEventoSAM(supabase, {
			idAgente: user.id,
			tipoObjeto: 'actividades',
			idObjeto: result.id,
			accion: 'update',
			cambios: data,
			destinatarios: obtenerInvolucrados(result),
			notificarAlAutor: true
		});

		return { success: true };
	},

	reload: async () => {
		return { success: true };
	},

	delete: async ({ request, locals: { supabase } }) => {
		const formData = await request.formData();
		const id = formData.get('id') as string;

		if (!id) {
			return fail(400, { error: 'ID requerido' });
		}

		const { error } = await supabase.from('actividades').delete().eq('id', id);

		if (error) {
			return fail(500, { error: error.message });
		}

		return { success: true };
	}
};

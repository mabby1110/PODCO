// page.server.ts
import { obtenerInvolucrados, registrarEventoSAM } from '$lib/server/sam';
import { construirDatosCliente, construirDatosOportunidad } from '$lib/server/supabase/util';
import { fail, type Actions } from '@sveltejs/kit';

export const actions: Actions = {
	add: async ({ request, locals: { supabase, user } }) => {
		console.log('\nOportunidad nueva\n');
		if (!user) return 0;
		const formData = await request.formData();
		const data = Object.fromEntries(formData.entries());
		console.log(data);

		// ¿Necesitamos crear un cliente nuevo primero?
		if (data['nombre_comercial']) {
			console.log('Creando cliente nuevo enlazado...');

			const clienteData = construirDatosCliente(data);
			console.log('objeto cliente creado: ', clienteData);
			const { data: clienteResult, error: clienteError } = await supabase
				.from('clientes')
				.insert([clienteData])
				.select('id')
				.single();

			console.log('\n', clienteError, clienteResult, '\n');
			if (clienteError) {
				return fail(500, { error: `Error al crear cliente: ${clienteError.message}` });
			}

			data['id_cliente'] = clienteResult.id;
			delete data['razon_social'];
		}

		// Crear la oportunidad
		const oportunidad = construirDatosOportunidad(data);
		const { data: result, error } = await supabase
			.from('oportunidades')
			.insert([oportunidad])
			.select('id')
			.single();
		if (error) {
			return fail(500, { error: error.message });
		}
		console.log('result', result);

		// Registro centralizado en SAM
		await registrarEventoSAM(supabase, {
			idAgente: user.id,
			tipoObjeto: 'oportunidades',
			idObjeto: result.id,
			accion: 'add',
			cambios: data,
			destinatarios: obtenerInvolucrados(result),
			notificarAlAutor: true
		});

		return { success: true, id: result.id };
	},
	update: async ({ request, locals: { supabase, user } }) => {
		if (!user) return 0;
		const formData = await request.formData();
		const data = Object.fromEntries(formData.entries());
		console.log(data);

		if (typeof data.historia === 'string') {
			try {
				data.historia = JSON.parse(data.historia);
			} catch (e) {
				console.error('Error al parsear la historia', e);
			}
		}

		console.log('actualizar oportunidad\n', data);

		const { data: result, error } = await supabase
			.from('oportunidades')
			.update(data)
			.eq('id', data.id)
			.select()
			.single();

		if (error) {
			throw new Error(error.message);
		}
		console.log(result);

		// Registro centralizado en SAM (notificarAlAutor ya es true por defecto)
		await registrarEventoSAM(supabase, {
			idAgente: user.id,
			idAutorObjeto: result.id_agente,
			tipoObjeto: 'oportunidades',
			idObjeto: result.id,
			accion: 'update',
			cambios: data,
			destinatarios: obtenerInvolucrados(result)
		});

		return {
			success: true
		};
	},
	delete: async ({ request, locals: { supabase } }) => {
		const formData = await request.formData();
		const id = formData.get('id') as string;

		if (!id) {
			return fail(400, { error: 'ID requerido' });
		}
		const { error } = await supabase.from('oportunidades').delete().eq('id', id);

		if (error) {
			return fail(500, { error: error.message });
		}

		return { success: true };
	}
};

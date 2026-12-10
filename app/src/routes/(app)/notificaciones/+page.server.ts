// src/routes/notificaciones/+page.server.ts
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	marcarVisto: async ({ request, locals: { supabase, user } }) => {
		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		// Permite marcar como vista (true por defecto) o revertirla si se envía 'false'
		const visto = formData.get('visto');

		if (!id) {
			return fail(400, { error: 'El ID de la notificación es requerido.' });
		}

		const { data, error } = await supabase
			.from('notificaciones')
			.update({
				visto,
				fecha_lectura: visto ? new Date().toISOString() : null
			})
			.eq('id', id)
			.eq('id_agente', user?.id) // Seguridad: solo actualiza notificaciones del agente actual
			.select()
			.single();

		if (error) {
			console.error('Error al actualizar notificación:', error);
			return fail(500, { error: error.message });
		}

		return {
			success: true,
			notificacion: data
		};
	}
};
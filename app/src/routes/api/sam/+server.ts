import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ request, locals: { supabase, user } }) => {
	if (!user) {
		return json({ error: 'No autorizado.' }, { status: 401 });
	}

	const { id, visto = true } = await request.json();

	if (!id) {
		return json({ error: 'El ID de la notificación es requerido.' }, { status: 400 });
	}

	const estadoVisto = Boolean(visto);

	const { data, error } = await supabase
		.from('notificaciones')
		.update({
			visto: estadoVisto,
			fecha_lectura: estadoVisto ? new Date().toISOString() : null
		})
		.eq('id', id)
		.eq('id_agente', user.id)
		.select()
		.single();

	if (error) {
		console.error('Error al actualizar notificación:', error);
		return json({ error: error.message }, { status: 500 });
	}

	return json({ success: true, notificacion: data });
};

export const DELETE: RequestHandler = async ({ request, locals: { supabase, user } }) => {
	if (!user) {
		return json({ error: 'No autorizado.' }, { status: 401 });
	}

	const { id } = await request.json();

	if (!id) {
		return json({ error: 'El ID de la notificación es requerido.' }, { status: 400 });
	}

	const { error } = await supabase
		.from('notificaciones')
		.delete()
		.eq('id', id)
		.eq('id_agente', user.id);

	if (error) {
		console.error('Error al eliminar notificación:', error);
		return json({ error: error.message }, { status: 500 });
	}

	return json({ success: true });
};
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { supabaseAdmin } from '$lib/server/supabase/supabaseAdmin';

export const PATCH: RequestHandler = async ({ request, locals: { supabase, user } }) => {
	if (!user) {
		return json({ error: 'No autorizado.' }, { status: 401 });
	}

	const { id, visto = true } = await request.json();
	if (!id) {
		return json({ error: 'El ID de la notificación es requerido.' }, { status: 400 });
	}

	const { data: profile } = await supabase
		.from('agentes')
		.select('isAdmin')
		.eq('id', user.id)
		.single();

	const estadoVisto = Boolean(visto);
	const client = profile?.isAdmin ? supabaseAdmin : supabase;

	let query = client
		.from('notificaciones')
		.update({
			visto: estadoVisto,
			fecha_lectura: estadoVisto ? new Date().toISOString() : null
		})
		.eq('id', id);

	if (!profile?.isAdmin) {
		query = query.eq('id_agente', user.id);
	}

	const { data, error } = await query.select().maybeSingle();

	if (error) {
		console.error('Error al actualizar notificación:', error);
		return json({ error: error.message }, { status: 500 });
	}

	if (!data) {
		return json({ error: 'Notificación no encontrada o sin permisos.' }, { status: 404 });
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

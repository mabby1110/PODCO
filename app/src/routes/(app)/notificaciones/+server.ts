// src/routes/api/notificaciones/+server.ts
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, locals: { supabase, user } }) => {
	if (!user) {
		throw error(401, { message: 'No autorizado' });
	}

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 20));

	const from = (page - 1) * limit;
	const to = from + limit - 1;

	const {
		data,
		error: err,
		count
	} = await supabase
		.from('notificaciones')
		.select(
			`
			*,
			agentes ( nombre ),
			historial_acciones ( * )
		`,
			{ count: 'exact' }
		)
		.eq('id_agente', user.id)
		.order('fecha_creacion', { ascending: false })
		.range(from, to);

	if (err) {
		throw error(500, { message: err.message });
	}

	const total = count ?? 0;

	return json({
		notificaciones: data ?? [],
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
			hasMore: to + 1 < total
		}
	});
};

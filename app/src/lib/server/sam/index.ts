import type { SupabaseClient } from '@supabase/supabase-js';
import { generateId } from '../google/sheets';

export type AccionSAM = 'add' | 'update' | 'delete';

export interface RegistroSAMParams {
	idAgente: string;
	tipoObjeto: string;
	idObjeto: string;
	accion: AccionSAM;
	cambios: Record<string, unknown>;
	destinatarios?: string[];
	notificarAlAutor?: boolean;
}

/**
 * Calcula únicamente los campos que cambiaron entre dos estados (para acciones 'update').
 */
export function calcularDiff(
	antes: Record<string, unknown>,
	despues: Record<string, unknown>
): Record<string, { antes: unknown; despues: unknown }> {
	const diff: Record<string, { antes: unknown; despues: unknown }> = {};
	const keys = new Set([...Object.keys(antes), ...Object.keys(despues)]);

	for (const key of keys) {
		if (JSON.stringify(antes[key]) !== JSON.stringify(despues[key])) {
			diff[key] = { antes: antes[key] ?? null, despues: despues[key] ?? null };
		}
	}

	return diff;
}

/**
 * Registra la acción en el historial y genera notificaciones para los destinatarios.
 * Nunca lanza excepciones para no interrumpir la operación principal del ERP.
 */
export async function registrarEventoSAM(
	supabase: SupabaseClient,
	{
		idAgente,
		tipoObjeto,
		idObjeto,
		accion,
		cambios,
		destinatarios = [],
		notificarAlAutor = false
	}: RegistroSAMParams
) {
	console.log(idAgente, tipoObjeto, idObjeto, accion, cambios, destinatarios, notificarAlAutor);
	try {
		// Si es un update sin cambios reales, evitamos ensuciar la BD
		if (accion === 'update' && Object.keys(cambios).length === 0) {
			return { ok: true, omitido: true };
		}

		// 1. Insertar en historial_acciones
		const idHistorial = generateId('BMS-H');
		const { error: errorHistorial } = await supabase.from('historial_acciones').insert({
			id: idHistorial,
			id_agente: idAgente,
			tipo_objeto: tipoObjeto,
			id_objeto: idObjeto,
			accion,
			cambios
		});

		if (errorHistorial) {
			console.error('[SAM] Error al registrar historial:', errorHistorial);
			return { ok: false, error: errorHistorial };
		}

		// 2. Preparar destinatarios (únicos y filtrando al autor si corresponde)
		const receptores = [...new Set(destinatarios)].filter(
			(id) => notificarAlAutor || id !== idAgente
		);

		if (receptores.length === 0) {
			return { ok: true, idHistorial };
		}

		// 3. Insertar notificaciones en un solo viaje a la BD
		const filasNotificaciones = receptores.map((idDestino) => ({
			id: generateId('BMS-N'),
			id_agente: idDestino,
			id_historial: idHistorial
		}));

		const { error: errorNotif } = await supabase.from('notificaciones').insert(filasNotificaciones);

		if (errorNotif) {
			console.error('[SAM] Error al registrar notificaciones:', errorNotif);
			return { ok: false, idHistorial, error: errorNotif };
		}

		return { ok: true, idHistorial };
	} catch (err) {
		console.error('[SAM] Error inesperado:', err);
		return { ok: false, error: err };
	}
}

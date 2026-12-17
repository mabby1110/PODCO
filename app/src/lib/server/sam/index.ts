import type { SupabaseClient } from '@supabase/supabase-js';
import { generateId } from '../google/sheets';

export type AccionSAM = 'add' | 'update' | 'delete';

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

export interface ObjetoConInvolucrados {
	id_agente?: string | null;
	cc?: string[] | null;
}

/**
 * Extrae una lista limpia de IDs involucrados (asignado + cc),
 * ignorando valores null, undefined o vacíos.
 */
export function obtenerInvolucrados(objeto: ObjetoConInvolucrados): string[] {
	const lista = [objeto.id_agente, ...(objeto.cc ?? [])];
	return [...new Set(lista.filter((id): id is string => Boolean(id?.trim())))];
}

export interface RegistroSAMParams {
	/** ID del agente actor (quien ejecuta la acción). */
	idAgente: string;
	/** ID del agente autor (dueño o creador del objeto en contexto). */
	idAutorObjeto?: string;
	tipoObjeto: string;
	idObjeto: string | number;
	accion: string;
	cambios?: Record<string, any>;
	destinatarios?: string[];
	/** Si es true (por defecto), notifica al autor del objeto cuando el actor es distinto. */
	notificarAlAutor?: boolean;
}

/**
 * Registra la acción en el historial y genera notificaciones para los destinatarios
 * y, por defecto, para el autor del objeto cuando otro agente actúa sobre él.
 * Nunca lanza excepciones para no interrumpir la operación principal del ERP.
 */
export async function registrarEventoSAM(
	supabase: SupabaseClient,
	{
		idAgente,
		idAutorObjeto,
		tipoObjeto,
		idObjeto,
		accion,
		cambios,
		destinatarios = [],
		notificarAlAutor = true
	}: RegistroSAMParams
) {
	console.log(
		idAgente,
		idAutorObjeto,
		tipoObjeto,
		idObjeto,
		accion,
		cambios,
		notificarAlAutor,
		destinatarios
	);

	try {
		// Evita registrar actualizaciones sin cambios reales
		if (accion === 'update' && (!cambios || Object.keys(cambios).length === 0)) {
			return { ok: true, omitido: true };
		}

		// 1. Insertar registro en historial_acciones (id_agente = actor)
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

		// 2. Construir receptores: destinatarios + admins + autor (si notificarAlAutor es true)
		const { data: admins } = await supabase.from('agentes').select('id').eq('isAdmin', true);
		const idsAdmins = (admins ?? []).map((a) => a.id);

		const candidatos = [
			...destinatarios,
			...idsAdmins,
			...(notificarAlAutor && idAutorObjeto ? [idAutorObjeto] : [])
		];

		// Excluye IDs vacíos, duplicados y al propio actor si él es el autor del objeto
		// (y excluye al autor si notificarAlAutor está desactivado)
		const receptores = [
			...new Set(candidatos.filter((id): id is string => Boolean(id?.trim())))
		].filter((id) => {
			if (!notificarAlAutor && idAutorObjeto && id === idAutorObjeto) return false;
			if (id === idAgente && (!idAutorObjeto || id === idAutorObjeto)) return false;
			return true;
		});

		// 3. Insertar notificaciones en un solo viaje a la BD si hay receptores
		if (receptores.length > 0) {
			const filasNotificaciones = receptores.map((idDestino) => ({
				id: generateId('BMS-N'),
				id_agente: idDestino,
				id_historial: idHistorial
			}));

			const { error: errorNotif } = await supabase
				.from('notificaciones')
				.insert(filasNotificaciones);

			if (errorNotif) {
				console.error('[SAM] Error al registrar notificaciones:', errorNotif);
				return { ok: false, idHistorial, error: errorNotif };
			}
		}

		return { ok: true, idHistorial };
	} catch (err) {
		console.error('[SAM] Error inesperado:', err);
		return { ok: false, error: err };
	}
}

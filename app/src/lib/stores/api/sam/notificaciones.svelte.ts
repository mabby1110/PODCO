export interface Notificacion {
	id: string | number;
	id_agente: string;
	visto: boolean;
	fecha_creacion: string;
	fecha_lectura?: string | null;
	agentes?: { nombre: string };
	historial_acciones?: {
		accion: string;
		tipo_objeto: string;
		id_objeto: string | number;
		cambios?: Record<string, any>;
		agentes?: Record<string, any>;
	};
}

class NotificacionesStore {
	items = $state<Notificacion[]>([]);

	noVistas = $derived(this.items.filter((n) => !n.visto).length);

	/** Hidrata el store con los datos iniciales del layout */
	init(data: Notificacion[]) {
		this.items = data ?? [];
	}

	/** Inserta una notificación nueva al inicio (listo para Realtime) */
	agregar(nueva: Notificacion) {
		if (this.items.some((n) => n.id === nueva.id)) return;
		this.items = [nueva, ...this.items];
	}

	/** Actualización optimista para marcar visto / no visto */
	async marcarVisto(id: string | number) {
		const item = this.items.find((n) => n.id === id);
		if (!item) return;

		const estadoAnterior = item.visto;
		const nuevoEstado = !estadoAnterior;

		item.visto = nuevoEstado;

		try {
			const res = await fetch('/api/sam', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id, visto: nuevoEstado })
			});

			const data = await res.json();
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				throw new Error(data.error || 'No se pudo actualizar.');
			}
		} catch (err) {
			item.visto = estadoAnterior;
			alert(err instanceof Error ? err.message : 'Error de conexión.');
		}
	}

	/** Actualización optimista para eliminar */
	async eliminar(id: string | number) {
		const index = this.items.findIndex((n) => n.id === id);
		if (index === -1) return;

		const [eliminada] = this.items.splice(index, 1);

		try {
			const res = await fetch('/api/sam', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id })
			});

			const data = await res.json();
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				throw new Error(data.error || 'No se pudo actualizar.');
			}
		} catch (err) {
			this.items.splice(index, 0, eliminada);
			alert(err instanceof Error ? err.message : 'Error de conexión.');
		}
	}
}

export const notificacionesStore = new NotificacionesStore();

export interface Oportunidad {
	id: string;
	[key: string]: any; // Reemplaza o extiende con tus columnas y relaciones reales
}

class EstadoOportunidades {
	#lista = $state<Oportunidad[]>([]);

	// Getter y Setter para soportar bind:lista={StoreOportunidades.lista}
	get lista() {
		return this.#lista;
	}

	set lista(nuevaLista: Oportunidad[]) {
		this.#lista = nuevaLista;
	}

	init(oportunidades: Oportunidad[] = []) {
		this.#lista = [...oportunidades];
	}

	obtenerPorId(id: string) {
		return this.#lista.find((o) => o.id === id);
	}

	agregar(oportunidad: Oportunidad) {
		const existe = this.#lista.some((o) => o.id === oportunidad.id);
		if (existe) {
			this.actualizar(oportunidad);
			return;
		}
		this.#lista = [oportunidad, ...this.#lista];
	}

	actualizar(oportunidad: Partial<Oportunidad> & { id: string }) {
		const index = this.#lista.findIndex((o) => o.id === oportunidad.id);
		if (index !== -1) {
			this.#lista[index] = { ...this.#lista[index], ...oportunidad };
		}
	}

	eliminar(id: string) {
		this.#lista = this.#lista.filter((o) => o.id !== id);
	}

	reset() {
		this.#lista = [];
	}
}

export const StoreOportunidades = new EstadoOportunidades();
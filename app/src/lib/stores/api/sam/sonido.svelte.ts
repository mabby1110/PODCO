// src/lib/stores/sonido.svelte.ts
import { browser } from '$app/environment';
import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';

let audio: HTMLAudioElement | null = null;

export const sonido = {
	get activado() {
		return StoreAplicacion.value.sonido;
	},

	get audio() {
		return audio;
	},

	inicializar() {
		if (!browser || audio) return;

		audio = new Audio('/sonidos/notificacion.mp3');
		audio.volume = 0.7;
	},

	async toggle() {
		this.inicializar();

		if (!audio) return;

		if (this.activado) {
			audio.pause();
			StoreAplicacion.set('sonido', false);
			return;
		}

		try {
			audio.currentTime = 0;
			await audio.play();

			audio.currentTime = 0;

			StoreAplicacion.set('sonido', true);
			await audio.play();
		} catch (error) {
			console.error('Error activando sonido:', error);
		}
	},

	async reproducir() {
		if (!browser || !audio || !this.activado) return;

		try {
			audio.currentTime = 0;
			await audio.play();
		} catch (error) {
			console.error('Error reproduciendo sonido:', error);
		}
	}
};

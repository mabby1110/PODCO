<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import TarjetaPrevista from '$lib/components/Tarjetas/TarjetaPrevista.svelte';
	import { formatDateToReadable } from '$lib/utils/util';

	let { notificacion }: { notificacion: any } = $props();
	console.log(notificacion);
	let visto = $state(Boolean(notificacion?.visto));

	$effect(() => {
		visto = Boolean(notificacion?.visto);
	});

	const accionesTexto: Record<string, string> = {
		add: 'Agregó en',
		update: 'Actualizó en',
		delete: 'Eliminó en'
	};

	let historial = $derived(notificacion?.historial_acciones);
	let accionLabel = $derived(accionesTexto[historial?.accion] ?? historial?.accion ?? 'Cambio en');

	let detallesCambios = $derived(
		historial?.cambios
			? Object.entries(historial.cambios).filter(([key, val]) => key !== 'id' && val != null)
			: []
	);

	let estiloTarjeta = $derived(visto ? '' : 'border-left: 4px solid var(--accent, #3b82f6);');

	const handleMarcarVisto: SubmitFunction = () => {
		const estadoAnterior = visto;
		visto = !visto;

		return async ({ result, update }) => {
			if (result.type === 'failure' || result.type === 'error') {
				visto = estadoAnterior;
				const mensaje =
					result.type === 'failure' && result.data?.error
						? String(result.data.error)
						: 'No se pudo actualizar el estado de la notificación.';
				alert(mensaje);
				return;
			}
		};
	};
</script>

<TarjetaPrevista style={estiloTarjeta}>
	{#snippet titulo()}
		<h3>{accionLabel} {historial?.tipo_objeto}</h3>
		<p>{historial?.id_objeto} {!visto ? '• Nuevo' : ''}</p>
	{/snippet}

	{#snippet contenido()}
		{#if detallesCambios.length > 0}
			<div class="brief">
				<b>Detalles</b>
				<div class="entradas">
					{#each detallesCambios as [campo, valor]}
						<div class="entrada">
							<p class="profile">{campo}:</p>
							<p>{typeof valor === 'object' ? JSON.stringify(valor) : valor}</p>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/snippet}

	{#snippet metaAcciones()}
		<form method="POST" action="?/marcarVisto" use:enhance={handleMarcarVisto}>
			<input type="hidden" name="id" value={notificacion.id} />
			<input type="hidden" name="visto" value={String(!visto)} />
			<button type="submit" class="butter accion">{visto ? 'no visto' : 'visto'}</button>
		</form>
	{/snippet}

	{#snippet meta()}
		<p>{notificacion?.agentes?.nombre}</p>
		<p>{formatDateToReadable(notificacion?.fecha_creacion)}</p>
	{/snippet}
</TarjetaPrevista>

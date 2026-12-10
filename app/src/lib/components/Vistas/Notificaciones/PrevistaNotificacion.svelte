<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import TarjetaPrevista from '$lib/components/Tarjetas/TarjetaPrevista.svelte';
	import { formatDateToReadable } from '$lib/utils/util';

	let { notificacion }: { notificacion: any } = $props();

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

	let estiloTarjeta = $derived(
		notificacion?.visto ? '' : 'border-left: 4px solid var(--accent, #3b82f6);'
	);
</script>

<TarjetaPrevista style={estiloTarjeta}>
	{#snippet titulo()}
		<h3>{accionLabel} {historial?.tipo_objeto}</h3>
		<p>{historial?.id_objeto} {!notificacion?.visto ? '• Nuevo' : ''}</p>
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
		<form method="POST" action="?/marcarVisto" use:enhance>
			<input type="hidden" name="id" value={notificacion.id} />
			<input type="hidden" name="visto" value={!notificacion.visto} />
			<button type="submit" class="butter accion">{notificacion?.visto?"no visto":"visto"}</button>
		</form>
	{/snippet}

	{#snippet meta()}
		<p>{notificacion?.agentes?.nombre}</p>
		<p>{formatDateToReadable(notificacion?.fecha_creacion)}</p>
	{/snippet}
</TarjetaPrevista>

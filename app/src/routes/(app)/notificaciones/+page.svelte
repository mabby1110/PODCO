<!-- +page.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import ExportarCSV from '$lib/components/Acciones/ExportarCSV.svelte';
	import Grupo from '$lib/components/Tarjetas/Grupo.svelte';
	import Vista from '$lib/components/Tarjetas/Vista.svelte';
	import { sortData, filterData, groupData, extraerColumnas } from '$lib/utils/ModList';
	import { StoreModList } from '$lib/stores/StoreModList.svelte';
	import Searchbar from '$lib/components/Acciones/Searchbar.svelte';
	import ModList from '$lib/components/Acciones/ModList.svelte';
	import Controles from '$lib/components/Acciones/Controles.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import Lista from '$lib/components/Tarjetas/Lista.svelte';
	import PrevistaNotificacion from '$lib/components/Vistas/Notificaciones/PrevistaNotificacion.svelte';

	let { notificaciones } = $derived(page.data);
	let currentRoute = $derived(page.url.pathname);

	let lista = $state(notificaciones);
	let columnasDinamicas = $derived(extraerColumnas(notificaciones));
	let isGrouped = $derived(StoreModList.get(currentRoute).groupBy !== null);

	let lista_ordenada = $derived.by(() => sortData(lista, currentRoute));
	let lista_filtrada = $derived.by(() => filterData(lista_ordenada, currentRoute));
	let lista_agrupada = $derived.by(() => {
		if (!isGrouped) return [];
		return groupData(lista_filtrada, currentRoute);
	});

	$effect(() => {
		lista = notificaciones;
	});
</script>

<Vista>
	{#snippet acciones()}
		<Controles>
			{#snippet header()}
				<ExportarCSV lista_ordenada={lista_filtrada} />
				<button class="link" onclick={() => StoreAplicacion.toggle('retraer')}>
					{StoreAplicacion.value.retraer ? 'retraer' : 'expandir'}
				</button>
			{/snippet}
			{#snippet acciones()}
				<Searchbar
					data={notificaciones}
					keyColumns={['id', 'agentes', 'historial_acciones']}
					bind:lista
				/>
				<ModList {columnasDinamicas} route={currentRoute} ordenar agrupar />
			{/snippet}
		</Controles>
	{/snippet}

	{#snippet contenido()}
		{#if isGrouped}
			{#each lista_agrupada as agrupacion (agrupacion.columna)}
				<Grupo {agrupacion}>
					{#snippet children(elemento: any)}
						<PrevistaNotificacion notificacion={elemento} />
					{/snippet}
				</Grupo>
			{:else}
				<div class="no-results">
					<p>No se encontraron datos.</p>
				</div>
			{/each}
		{:else}
			<Lista items={lista_filtrada}>
				{#snippet children(elemento)}
					<PrevistaNotificacion notificacion={elemento} />
				{/snippet}
			</Lista>
		{/if}
	{/snippet}
</Vista>
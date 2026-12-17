<script lang="ts">
	import { page } from '$app/state';
	import Controles from '$lib/components/Acciones/Controles.svelte';
	import ExportarCSV from '$lib/components/Acciones/ExportarCSV.svelte';
	import ModList from '$lib/components/Acciones/ModList.svelte';
	import Searchbar from '$lib/components/Acciones/Searchbar.svelte';
	import Grupo from '$lib/components/Tarjetas/Grupo.svelte';
	import Lista from '$lib/components/Tarjetas/Lista.svelte';
	import Vista from '$lib/components/Tarjetas/Vista.svelte';
	import PreviewCliente from '$lib/components/Vistas/Cliente/PreviewCliente.svelte';
	import CalidadCarteraXAgente from '$lib/components/Vistas/Estadisticas/clientes/CalidadCarteraXAgente.svelte';
	import CrecimientoCarteraXTiempo from '$lib/components/Vistas/Estadisticas/clientes/CrecimientoCarteraXTiempo.svelte';
	import ParticipacionXSector from '$lib/components/Vistas/Estadisticas/clientes/ParticipacionXSector.svelte';
	import RecuentoOportunidadesXClienteXAgente from '$lib/components/Vistas/Estadisticas/clientes/RecuentoOportunidadesXClienteXAgente.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import { StoreModList } from '$lib/stores/StoreModList.svelte';
	import { extraerColumnas, filterData, groupData, sortData } from '$lib/utils/ModList';

	let { cartera } = $derived(page.data);
	let currentRoute = $derived(page.url.pathname);
	let lista = $state(cartera);
	let columnasDinamicas = $derived(extraerColumnas(cartera));
	let lista_ordenada = $derived(sortData(lista, currentRoute));
	let lista_filtrada = $derived(filterData(lista_ordenada, currentRoute));
	let lista_agrupada = $derived(groupData(lista_filtrada, currentRoute));
	let isGrouped = $derived(StoreModList.get(currentRoute).groupBy !== null);

	$effect(() => {
		lista = cartera;
	});
</script>

<Vista>
	{#snippet estadisticas()}
		<RecuentoOportunidadesXClienteXAgente clientes={lista_filtrada} />
		<ParticipacionXSector clientes={lista_filtrada} />
		<CalidadCarteraXAgente clientes={lista_filtrada} />
		<CrecimientoCarteraXTiempo clientes={lista_filtrada} />
	{/snippet}
	{#snippet acciones()}
		<Controles>
			{#snippet header()}
				<ExportarCSV lista_ordenada={lista_filtrada} />
				<button onclick={() => StoreAplicacion.toggle('modal_nuevo_cliente')} class="link"
					>+Cliente</button
				>
				<button onclick={() => StoreAplicacion.toggle('retraer')} class="link"
					>{StoreAplicacion.value.retraer ? 'retraer' : 'expandir'}</button
				>
			{/snippet}
			{#snippet acciones()}
				<ModList {columnasDinamicas} route={currentRoute} ordenar agrupar />
				<Searchbar data={cartera} keyColumns={columnasDinamicas.map((a) => a.key)} bind:lista />
			{/snippet}
		</Controles>
	{/snippet}

	{#snippet contenido()}
		{#if !isGrouped}
			<Lista items={lista_filtrada}>
				{#snippet children(elemento)}
					<PreviewCliente client={elemento} />
				{/snippet}
			</Lista>
		{:else}
			{#each lista_agrupada as agrupacion (agrupacion.columna)}
				<Grupo {agrupacion}>
					{#snippet children(elemento: any)}
						<PreviewCliente client={elemento} />
					{/snippet}
				</Grupo>
			{:else}
				<div class="no-results">
					<p>No se encontraron datos.</p>
				</div>
			{/each}
		{/if}
	{/snippet}
</Vista>

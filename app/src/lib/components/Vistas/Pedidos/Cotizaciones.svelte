<!-- Cotizaciones.svelte -->
<script lang="ts">
	import Cotizacion, { type Oportunidad, type Pedido, type Props as CotizacionProps } from './Cotizacion.svelte';

	interface Grupo {
		nombre_grupo: string;
		grupo: Pedido[];
	}

	type Props = Omit<CotizacionProps, 'pedidos' | 'nombreGrupo'> & {
		oportunidad: Oportunidad;
		fase?: number;
	};

	let { oportunidad, fase = 3, ...rest }: Props = $props();

	const pedidosCotizables = $derived(
		oportunidad.pedidos.filter((p) => p.fase == fase)
	);

	const grupos = $derived.by<Grupo[]>(() => {
		const mapa = new Map<string, Grupo>();
		for (const pedido of pedidosCotizables) {
			const nombre_grupo = pedido.id_agrupacion || 'Sin grupo';
			const existente = mapa.get(nombre_grupo);
			if (existente) existente.grupo.push(pedido);
			else mapa.set(nombre_grupo, { nombre_grupo, grupo: [pedido] });
		}
		return [...mapa.values()];
	});
</script>

<svelte:head>
	<title>Cotizaciones {oportunidad.id}</title>
	<meta name="viewport" content="width=device-width, initial-scale=1" />
</svelte:head>

<div class="lista-cotizaciones">
	{#each grupos as agrupacion (agrupacion.nombre_grupo)}
		<Cotizacion
			{oportunidad}
			pedidos={agrupacion.grupo}
			nombreGrupo={agrupacion.nombre_grupo}
			{...rest}
		/>
	{:else}
		<p class="estado-vacio">No hay pedidos agrupados para cotizar en esta oportunidad.</p>
	{/each}
</div>

<style>
	.lista-cotizaciones {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.estado-vacio {
		text-align: center;
		padding: 24px;
		font-family: system-ui, sans-serif;
		color: #555;
	}
</style>
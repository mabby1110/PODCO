<script
	lang="ts"
	generics="
		TPedido extends {
			id: string;
			fase: number | null;
			id_agrupacion: string | null;
			id_cotizacion: string | null;
			precio_unitario: number | null;
			cantidad: number;
			moneda: string | null;
			ref?: string | null;
			catalogo?: {
				codigo?: string | null;
				descripcion?: string | null;
			} | null;
			observaciones?: string | null;
		},
		TOportunidad extends {
			id: string;
			pedidos?: TPedido[] | null;
			clientes?: {
				nombre_comercial?: string | null;
				razon_social?: string | null;
				contactos?: Array<{ nombre: string }> | null;
			} | null;
		}
	"
>
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { fasesPedido } from '$lib';
	import { StoreCotizado } from '$lib/stores/pedidos/StorePedidoOportunidad.svelte';
	import { StorePedidoEditar } from '$lib/stores/pedidos/StorePedidoEditar.svelte';
	import { StorePedidoNuevo } from '$lib/stores/pedidos/StorePedidoNuevo.svelte';
	import { StoreContextoRelacion } from '$lib/stores/pedidos/StoreContextoRelacion.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import CrearCotizacion from '../Documentos/CrearCotizacion.svelte';
	import ItemLista from '$lib/components/Tarjetas/ItemLista.svelte';

	interface Grupo<T> {
		nombre_grupo: string;
		grupo: T[];
	}

	// --- Props ---
	let { oportunidad }: { oportunidad: TOportunidad } = $props();

	// --- Estado local para ediciones sin mutar la prop `oportunidad` ---
	let observacionesLocales = $state<Record<string, string>>({});

	// --- Derivados de negocio ---
	// 1. Filtra pedidos únicos en fase 2 (Potencial de Venta) sin cotización previa
	const potencialVenta = $derived.by<TPedido[]>(() => {
		const vistos = new Set<string>();
		return (oportunidad.pedidos ?? []).filter((p) => {
			if (p.fase !== 2 || p.id_cotizacion != null || vistos.has(p.id)) return false;
			vistos.add(p.id);
			return true;
		});
	});

	// 2. Agrupa los pedidos elegibles por `id_agrupacion`
	const grupos = $derived.by<Grupo<TPedido>[]>(() => {
		const mapa = new Map<string, Grupo<TPedido>>();
		for (const pedido of potencialVenta) {
			const nombre_grupo = pedido.id_agrupacion || 'Sin grupo';
			const existente = mapa.get(nombre_grupo);
			if (existente) existente.grupo.push(pedido);
			else mapa.set(nombre_grupo, { nombre_grupo, grupo: [pedido] });
		}
		return [...mapa.values()];
	});

	// 3. Estado de selección sincronizado con StoreCotizado
	const idsSeleccionados = $derived(
		new Set<string>(StoreCotizado.carrito.map((item: { id: string }) => item.id))
	);

	const gruposConSeleccion = $derived(
		grupos.filter((g) => g.grupo.some((p) => idsSeleccionados.has(p.id))).length
	);

	// --- Sincronización de efectos ---
	// Limpia selección y borradores locales al cambiar de oportunidad
	$effect(() => {
		oportunidad.id;
		untrack(() => {
			StoreCotizado.limpiar();
			observacionesLocales = {};
		});
	});

	// Retira del carrito pedidos que dejaron de ser cotizables tras una recarga
	$effect(() => {
		const vigentes = new Set(potencialVenta.map((p) => p.id));
		untrack(() => {
			for (const item of StoreCotizado.carrito) {
				if (!vigentes.has(item.id)) StoreCotizado.pop(item.id);
			}
		});
	});

	// --- Helpers de lectura y formato ---
	function obtenerObservacion(pedido: TPedido): string {
		return observacionesLocales[pedido.id] ?? pedido.observaciones ?? '';
	}

	function actualizarObservacion(id: string, valor: string) {
		observacionesLocales[id] = valor;
	}

	function conObservacionesActualizadas(pedidos: TPedido[]): TPedido[] {
		return pedidos.map((p) => ({
			...p,
			observaciones: obtenerObservacion(p) || null
		}));
	}

	function normalizarMoneda(moneda: string | null | undefined): string {
		if (!moneda) return 'USD';
		const m = moneda.toUpperCase();
		return m === 'MX' ? 'MXN' : m;
	}

	function subtotal(pedido: TPedido): number | null {
		if (pedido.precio_unitario == null) return null;
		return pedido.precio_unitario * pedido.cantidad;
	}

	function formatMoneda(val: number | null | undefined, moneda: string | null = 'USD'): string {
		if (val == null) return 'Sin precio';
		return new Intl.NumberFormat('es-MX', {
			style: 'currency',
			currency: normalizarMoneda(moneda),
			currencyDisplay: 'narrowSymbol'
		}).format(val);
	}

	// --- Acciones de usuario ---
	// Nota: `push` recibe el objeto `pedido` completo para mantener consistencia con `pushLista`.
	// Si tu `StoreCotizado.push` espera solo un ID, cámbialo en el store para guardar objetos o usa `pushLista([pedido])`.
	function togglePedido(pedido: TPedido) {
		if (idsSeleccionados.has(pedido.id)) StoreCotizado.pop(pedido.id);
		else StoreCotizado.pushLista([pedido]);
	}

	function toggleGrupo(grupo: TPedido[]) {
		const pendientes = grupo.filter((p) => !idsSeleccionados.has(p.id));
		if (pendientes.length === 0) grupo.forEach((p) => StoreCotizado.pop(p.id));
		else StoreCotizado.pushLista(pendientes);
	}

	async function editarPedido(grupo: TPedido[]) {
		StorePedidoEditar.limpiar();
		StorePedidoNuevo.limpiar();
		StorePedidoEditar.pushLista(conObservacionesActualizadas(grupo));
		StoreContextoRelacion.setOportunidad(oportunidad.id);
		await goto('/pedidos');
		StoreAplicacion.set('modal_editar_pedido', true);
	}
</script>

{#each grupos as agrupacion (agrupacion.nombre_grupo)}
	{@const seleccionadosGrupo = agrupacion.grupo.filter((p) => idsSeleccionados.has(p.id))}
	{@const algunSeleccionado = seleccionadosGrupo.length > 0}
	{@const monedas = new Set(agrupacion.grupo.map((p) => normalizarMoneda(p.moneda)))}
	{@const monedaMixta = monedas.size > 1}
	{@const monedaGrupo = [...monedas][0] ?? 'USD'}
	{@const sinPrecio = seleccionadosGrupo.some(
		(p) => p.precio_unitario == null || p.precio_unitario <= 0
	)}
	{@const sinRef = seleccionadosGrupo.some((p) => !p.ref)}
	{@const totalGrupo = agrupacion.grupo.reduce((acc, p) => acc + (subtotal(p) ?? 0), 0)}

	<div class="pan honey pedido">
		<button
			class="badge"
			type="button"
			style={fasesPedido[2]?.estilo}
			onclick={() => editarPedido(agrupacion.grupo)}
		>
			<span>Potencial de Venta</span>
		</button>

		<div class="lista">
			{#each agrupacion.grupo as pedido (pedido.id)}
				{@const seleccionado = idsSeleccionados.has(pedido.id)}

				<ItemLista onclick={() => togglePedido(pedido)}>
					{#snippet acciones()}
						<input
							class="checkbox"
							type="checkbox"
							checked={seleccionado}
							aria-label="Seleccionar {pedido.catalogo?.codigo || 'pedido'}"
							onclick={(e) => e.stopPropagation()}
							onchange={() => togglePedido(pedido)}
						/>
						<b class="subtotal">
							{formatMoneda(subtotal(pedido), pedido.moneda)}
						</b>
					{/snippet}

					{#snippet titulo()}
						<strong class="codigo">{pedido.catalogo?.codigo || 'Sin código'}</strong>
						<span>{pedido.catalogo?.descripcion || 'Sin descripción'}</span>
					{/snippet}

					{#snippet contenido()}
						<span class="ref" class:text-danger={!pedido.ref}>
							{pedido.ref || 'Sin ref'}
						</span>
						<span class="precio" class:text-danger={pedido.precio_unitario == null}>
							{pedido.cantidad}
						</span>
						<span>x</span>
						<span>{formatMoneda(pedido.precio_unitario, pedido.moneda)}</span>

						<!-- Evita mutar la prop y detiene burbujeo hacia ItemLista -->
						<input
							type="text"
							title="Observaciones"
							class="observaciones"
							placeholder="Observaciones (opcional)"
							value={obtenerObservacion(pedido)}
							onclick={(e) => e.stopPropagation()}
							onkeydown={(e) => e.stopPropagation()}
							oninput={(e) => actualizarObservacion(pedido.id, e.currentTarget.value)}
						/>
					{/snippet}
				</ItemLista>
			{/each}
		</div>

		<div class="acciones-panel">
			{#if algunSeleccionado && !monedaMixta}
				{#if gruposConSeleccion > 1}
					<p class="text-danger">Solo se puede cotizar un grupo a la vez.</p>
				{:else if sinPrecio || sinRef}
					<button
						class="alerta-error"
						type="button"
						onclick={() => editarPedido(agrupacion.grupo)}
					>
						<strong>Atención:</strong>
						<u>Uno o más pedidos seleccionados necesitan más información. Presiona para editar.</u>
					</button>
				{:else}
					<CrearCotizacion
						{oportunidad}
						pedidosACrear={conObservacionesActualizadas(seleccionadosGrupo)}
						required
					/>
				{/if}
			{/if}
		</div>

		{#if monedaMixta}
			<p class="text-danger">No se pueden mezclar monedas en un mismo grupo.</p>
		{:else}
			<h1 class="total">
				<button class="link" type="button" onclick={() => toggleGrupo(agrupacion.grupo)}>
					{formatMoneda(totalGrupo, monedaGrupo)}
					{monedaGrupo}
				</button>
			</h1>
		{/if}
	</div>
{:else}
	<p class="estado-vacio">No hay pedidos pendientes por cotizar en esta oportunidad.</p>
{/each}

<style>
	.lista {
		display: flex;
		flex-direction: column;
	}
	.total {
		text-align: end;
	}
	.checkbox {
		height: fit-content;
	}
</style>
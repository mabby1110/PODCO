<script lang="ts">
	import { StorePedidoEditar } from '$lib/stores/pedidos/StorePedidoEditar.svelte';
	import { fasesPedido } from '$lib';
	import { StoreContextoRelacion } from '$lib/stores/pedidos/StoreContextoRelacion.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import ItemLista from '$lib/components/Tarjetas/ItemLista.svelte';
	import { formatMoneda } from '$lib/utils/util';

	let { pedidos, disable }: { pedidos: any; disable?: boolean } = $props();

	// Datos derivados
	let pedidosAgrupados = $derived.by(() => {
		const grupos = pedidos.reduce(
			(acc, pedido) => {
				const clave = pedido.id_agrupacion || 'sin_agrupar';

				if (!acc[clave]) {
					acc[clave] = {
						clave,
						id_agrupacion: new Set<string>(),
						oportunidades: new Map<string, any>(),
						pedidos: [],
						totalGrupo: 0
					};
				}

				// Agregar id_agrupacion solo si existe
				if (pedido.id_agrupacion) {
					acc[clave].id_agrupacion.add(pedido.id_agrupacion);
				}

				// Agregar objeto oportunidad sin duplicados (usando su id como llave)
				if (pedido.oportunidades?.id) {
					acc[clave].oportunidades.set(pedido.oportunidades.id, pedido.oportunidades);
				}

				acc[clave].pedidos.push(pedido);
				acc[clave].totalGrupo += (pedido.precio_unitario || 0) * (pedido.cantidad || 0);

				return acc;
			},
			{} as Record<
				string,
				{
					clave: string;
					id_agrupacion: Set<string>;
					oportunidades: Map<string, any>;
					pedidos: any[];
					totalGrupo: number;
				}
			>
		);

		// Convertir Set y Map a Arrays para usarlos fácil en el template
		return Object.values(grupos).map((grupo) => ({
			...grupo,
			id_agrupacion: Array.from(grupo.id_agrupacion),
			oportunidad: Array.from(grupo.oportunidades.values())
		}));
	});
	let oportunidades = $derived(
		Array.from(
			new Set(
				pedidos
					.filter((p) => StorePedidoEditar.carrito.find((s) => s.id == p.id))
					.map((p) => p.id_oportunidad)
					.filter((id): id is string => id != null)
			)
		)
	);

	// ACCIONES
	function editarPedido(id: string, id_oportunidad: string) {
		if (disable) return;
		StorePedidoEditar.push(id);
		StorePedidoEditar.toggleModal(true);
		StoreAplicacion.set('modal_editar_pedido', true);
		if (id_oportunidad) {
			StoreContextoRelacion.setOportunidad(id_oportunidad);
		}
	}
	function editarPedidoCompleto(grupo: any) {
		StoreAplicacion.set('modal_editar_pedido', true);
		StorePedidoEditar.limpiar();
		if (grupo.some((p) => p.id_oportunidad)) {
			StoreContextoRelacion.limpiar();
		}
		StoreContextoRelacion.limpiar();
		StorePedidoEditar.pushLista(grupo);
		if (oportunidades.length === 1) {
			StoreContextoRelacion.setOportunidad(oportunidades[0]);
		}
	}

	// estados del componente
	let actualizando = $state(false);

	// para pedidos grandes
	const LIMITE = 7;
	let expandidos = $state<Record<string, boolean>>({});

	function toggleExpandir(clave: string) {
		expandidos[clave] = !expandidos[clave];
	}
</script>

{#each pedidosAgrupados as grupo}{@const estaExpandido = !!expandidos[grupo.clave]}
	{@const pedidosVisibles = estaExpandido ? grupo.pedidos : grupo.pedidos.slice(0, LIMITE)}
	{@const restantes = grupo.pedidos.length - LIMITE}
	<div class="contenedor-lista">
		<div class="contenido-lista milk">
			<div class="meta-lista">
				{#if grupo.id_agrupacion.length > 0}
					<p class="agrupacion-titulo">
						Grupo: {grupo.id_agrupacion.join(', ')}
					</p>
				{/if}

				{#if grupo.oportunidad.length > 0}
					<div class="oportunidades-lista">
						{#each grupo.oportunidad as op (op.id)}
							<span>
								{op.id} - {op.clientes?.nombre_comercial || op.clientes?.razon_social}
							</span>
						{/each}
					</div>
				{/if}
			</div>
			<div class="lista">
				{#each pedidosVisibles as pedido (pedido.id)}
					<ItemLista>
						{#snippet acciones()}
							<button
								class="badge"
								style={fasesPedido[pedido.fase]?.estilo}
								onclick={() => editarPedido(pedido.id, pedido.id_oportunidad)}
							>
								<span>{fasesPedido[pedido.fase]?.actual}</span>
							</button>
							<b class="subtotal">
								{formatMoneda(
									(pedido.precio_unitario || 0) * (pedido.cantidad || 0),
									pedido.moneda
								)}
							</b>
						{/snippet}
						{#snippet meta()}
							{#if pedido.id_oportunidad}
								<a
									href="/oportunidades/{pedido.id_oportunidad}"
									onclick={(e) => e.stopPropagation()}
								>
									Op {pedido.oportunidades?.clientes?.razon_social ||
										pedido.oportunidades?.clientes?.nombre_comercial}
								</a>
							{/if}
						{/snippet}
						{#snippet titulo()}
							<strong class="codigo">{pedido.catalogo?.codigo || 'Sin código'}</strong>
							<span>{pedido.catalogo.descripcion}</span>
						{/snippet}
						{#snippet contenido()}
							<span
								class:text-danger={pedido.precio_unitario == 0 || pedido.precio_unitario == null}
							>
								{pedido.cantidad}x
								{formatMoneda(pedido.precio_unitario, pedido.moneda)}
							</span>
						{/snippet}
					</ItemLista>
				{/each}

				{#if restantes > 0}
					<button type="button" class="link" onclick={() => toggleExpandir(grupo.clave)}>
						{estaExpandido ? 'Ver menos' : `Ver más (${restantes})`}
					</button>
				{/if}
				<button class="total link" onclick={() => editarPedidoCompleto(grupo.pedidos)}>
					<h2>
						{formatMoneda(grupo.totalGrupo)}
					</h2>
				</button>
			</div>
		</div>
	</div>
{/each}

<style>
	.contenido-lista {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 16px;
	}

	.lista {
		display: flex;
		flex-direction: column;
	}
	.meta-lista {
		display: flex;
		gap: var(--a);
		flex-wrap: wrap;
		align-items: baseline;
		font-size: small;
	}

	.total {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}

	.text-danger {
		color: #ef4444;
	}

	button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}
</style>

<!-- TarjetaAjusteStock.svelte -->
<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { fasesPedido } from '$lib';
	import BindableSelect from '$lib/components/Formularios/BindableSelect.svelte';
	import ItemLista from '$lib/components/Tarjetas/ItemLista.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import { StoreContextoRelacion } from '$lib/stores/pedidos/StoreContextoRelacion.svelte';
	import { StorePedidoEditar } from '$lib/stores/pedidos/StorePedidoEditar.svelte';
	import { StorePedidoNuevo } from '$lib/stores/pedidos/StorePedidoNuevo.svelte';
	import { formatMoneda, obtenerUnicos } from '$lib/utils/util';

	// DATOS DERIVADOS
	let listaPedidos = $state(page.data.pedidos);
	let pedidos = $derived(
		listaPedidos.filter((p) => StorePedidoEditar.carrito.some((item) => item.id === p.id))
	);
	let moneda = $state(pedidos.find((p) => p.moneda != null)?.moneda);
	console.log('moneda', moneda);

	// ESTADOS
	let actualizando = $state(false);

	/* CONDICIONES PARA EDITAR */
	// no se puede editar un pedido fase > 2
	let pedidosNoEditables = $derived(
		pedidos.filter((p) => Number(p.fase) > 2 && Number(p.fase) != 0)
	);
	let puedeEditar = $derived(pedidosNoEditables.length == 0);

	/* ACCIONES */
	async function limpiarCarritoCompleto() {
		StorePedidoEditar.limpiar();
		StorePedidoNuevo.limpiar();
		StoreContextoRelacion.limpiar();
	}
	async function solicitarStock() {
		if (!puedeEditar) return;
		actualizando = true;
		alert('solicitarStock');
		// hay pedidos seleccionados para actualizar
		try {
			/* PREPARACION DE LOS DATOS */
			const formData = new FormData();
			let accion = '/pedidos?/AjusteStock';

			formData.append('pedidosAActualizar', JSON.stringify(pedidos));
			if (StoreContextoRelacion.id_oportunidad) {
				formData.append('idOportunidad', StoreContextoRelacion.id_oportunidad);
				if (StorePedidoNuevo.carrito.length == 0) {
					// se crea clon para relacionar a op
					accion = '/documentos?/crearPotencial';
				}
			}
			// if (StorePedidoNuevo.carrito.length > 0) {
			// 	// hay productos para agregar al grupo actual
			// 	formData.append('pedidosACrear', JSON.stringify(productos));
			// }

			const response = await fetch(accion, {
				method: 'POST',
				body: formData
			});
			const result = await response.json();

			if (!response.ok || result?.type === 'failure') {
				throw new Error(result?.data?.error || result?.error || 'Error al actualizar el pedido');
			}

			const idOportunidad = StoreContextoRelacion.id_oportunidad;

			if (idOportunidad) {
				await goto(`/oportunidades/${idOportunidad}`);
			}
			limpiarCarritoCompleto();
			StoreAplicacion.reset();
			invalidateAll();
		} catch (error) {
			console.error('Error al actualizar pedido:', error);
		} finally {
			actualizando = false;
			await goto(`/pedidos`);
		}
	}
</script>

<!-- Mensajes -->

<!-- pedidos a editar -->
{#if StorePedidoEditar.carrito.length > 0}
	<div class="contenedor-grupo">
		{#each pedidos as pedido (pedido.id)}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<ItemLista>
				{#snippet acciones()}
					<button
						class="badge rojo"
						style={fasesPedido[pedido.fase]?.estilo}
						onclick={() => StorePedidoEditar.pop(pedido.id)}
					>
						✕ {fasesPedido[pedido.fase]?.actual}
					</button>
				{/snippet}
				{#snippet meta()}
					{#if pedido.id_oportunidad}
						<a href="/oportunidades/{pedido.id_oportunidad}" onclick={(e) => e.stopPropagation()}>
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
					{#if pedido.fase <= 2}
						<input
							type="number"
							min="0"
							step="1"
							title="Cantidad"
							class="cantidad"
							placeholder="Cantidad"
							bind:value={pedido.cantidad}
						/>
					{/if}
				{/snippet}
			</ItemLista>
		{/each}
	</div>
{/if}

<!-- ACCIONES GLOBALES -->
<div class="contenedor-acciones">
	{#if StorePedidoEditar.carrito.length > 0 || StorePedidoNuevo.carrito.length > 0}
		{#if puedeEditar}
			<div class="edicion">
				{#if StorePedidoEditar.carrito.length > 0 && StorePedidoNuevo.carrito.length == 0}
					<button
						class="butter accion"
						type="button"
						aria-label="Limpiar"
						title="Limpiar"
						onclick={limpiarCarritoCompleto}
					>
						<img src="/clean.svg" alt="Limpiar carrito" />
					</button>
				{/if}
				<button class="butter submit" onclick={solicitarStock} disabled={actualizando}>
					{actualizando ? 'Actualizando...' : 'Solicitar Stock'}
				</button>
			</div>
		{/if}
	{/if}
</div>

<style>
	.contenedor-grupo {
		padding: var(--a);
		display: flex;
		flex-direction: column;
		gap: var(--a);
	}

	/* tarjeta pedido */
	.total {
		display: flex;
		justify-content: flex-end;
	}

	/* inputs */
	/* Acciones inferiores */
	.contenedor-acciones {
		position: sticky;
		bottom: var(--a);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		justify-content: flex-end;
		gap: 0 var(--a);
	}
	.contenedor-acciones .edicion {
		display: flex;
	}
	.resumen-grupo {
		flex-grow: 1;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--a);
		margin: var(--b) 0;
	}
	.cantidad {
		width: var(--f);
	}
</style>

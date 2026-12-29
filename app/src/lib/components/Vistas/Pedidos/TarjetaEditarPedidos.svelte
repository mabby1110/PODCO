<!-- VistaEditorPedidos.svelte -->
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
	let productos = $derived(
		StorePedidoNuevo.carrito.map((item) => ({
			...item,
			catalogo: page.data.catalogo.find((p) => p.id === item.id)
		}))
	);
	let total = $derived(
		pedidos.reduce(
			(acc, pedido) => acc + (pedido.id_cotizacion ? 0 : pedido.precio_unitario * pedido.cantidad),
			0
		)
	);
	let moneda = $state(pedidos.find((p) => p.moneda != null)?.moneda);
	console.log('moneda', moneda);

	// ESTADOS
	let actualizando = $state(false);

	/* CONDICIONES PARA EDITAR */

	// recuento agrupaciones
	let recuentoAgrupaciones = $derived(obtenerUnicos(pedidos, 'id_agrupacion'));
	let recuentoOportunidades = $derived(obtenerUnicos(pedidos, 'id_oportunidad'));
	// no se combina tipo de moneda
	let invalidoPorMoneda = $derived(
		pedidos.some((p) => p.moneda == 'USD') && pedidos.some((p) => p.moneda == 'MXN')
	);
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
	async function actualizarPedido() {
		if (!puedeEditar) return;
		actualizando = true;

		if (StorePedidoEditar.carrito.length == 0) {
			// solo hay productos seleccionados para crear borrador
			try {
				const formData = new FormData();

				if (StoreContextoRelacion.id_oportunidad) {
					formData.append('idOportunidad', StoreContextoRelacion.id_oportunidad);
				}
				if (StorePedidoNuevo.carrito) {
					formData.append('carrito', JSON.stringify(StorePedidoNuevo.carrito));
				}

				const response = await fetch('/pedidos?/nuevoPedido', {
					method: 'POST',
					body: formData
				});
				const result = await response.json();

				if (!response.ok || result?.type === 'failure') {
					throw new Error(result?.data?.error || result?.error || 'Error al crear pedido');
				}

				const idOportunidad = StoreContextoRelacion.id_oportunidad;

				if (idOportunidad) {
					await goto(`/oportunidades/${idOportunidad}`);
				} else {
					await goto(`/pedidos`);
				}
				limpiarCarritoCompleto();
				StoreAplicacion.reset();
				invalidateAll();
			} catch (error) {
				console.error('Error al crear pedido:', error);
			} finally {
				actualizando = false;
				await goto(`/pedidos`);
			}
		} else {
			// hay pedidos seleccionados para actualizar
			try {
				/* CONDICIONES */
				// si un pedido ya tiene una op relacionada arroja un warning para evitar reescribir
				if (recuentoOportunidades.length > 1) {
					const confirmar = window.confirm(
						'Más de una oportunidad relacionada. ¿Estás seguro de que deseas continuar? Esto podría eliminar las relaciones con oportunidades.'
					);
					if (!confirmar) {
						actualizando = false;
						return;
					}
				}

				// borradores a clonar
				const borradores = pedidos.filter((p) => p.fase == 1);
				const pedidosFase2 = pedidos.filter((p) => p.fase == 2);

				const pedidosAActualizar = [...pedidosFase2];
				const pedidosACrear = [...productos];

				if (borradores.length > 0) {
					if (StoreContextoRelacion.id_oportunidad) {
						const borradoresSinId = borradores.map(({ id, ...resto }) => resto);
						pedidosACrear.push(...borradoresSinId);
					} else {
						pedidosAActualizar.push(...borradores);
					}
				}

				/* PREPARACION DE LOS DATOS */
				const formData = new FormData();
				const accion = '/pedidos?/actualizarPedido';

				formData.append('pedidosAActualizar', JSON.stringify(pedidosAActualizar));

				if (StoreContextoRelacion.id_oportunidad) {
					formData.append('idOportunidad', StoreContextoRelacion.id_oportunidad);
				}

				if (pedidosACrear.length > 0) {
					formData.append('pedidosACrear', JSON.stringify(pedidosACrear));
				}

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
	}
	async function agruparPedidos() {
		if (!puedeEditar) return;
		actualizando = true;

		try {
			const tieneOportunidadRelacionada = pedidos.some(
				(pedido) =>
					pedido.id_oportunidad !== null &&
					pedido.id_oportunidad !== StoreContextoRelacion.id_oportunidad
			);

			if (tieneOportunidadRelacionada) {
				const confirmar = window.confirm(
					'Uno o más pedidos tienen una oportunidad relacionada. ¿Estás seguro de que deseas continuar? Esto podría eliminar o modificar las relaciones con oportunidades.'
				);
				if (!confirmar) {
					actualizando = false;
					return;
				}
			}

			const formData = new FormData();
			formData.append('pedidosAActualizar', JSON.stringify(pedidos));

			const response = await fetch('/pedidos?/agruparPedido', {
				method: 'POST',
				body: formData
			});
			const result = await response.json();

			if (!response.ok || result?.type === 'failure') {
				throw new Error(result?.data?.error || result?.error || 'Error al agrupar el pedido');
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
	async function eliminarRelacion() {
		const confirmar = window.confirm(
			'¿Estás seguro de que deseas continuar? Esto podría eliminar las relaciones con oportunidades.'
		);
		if (!confirmar) return;

		try {
			const formData = new FormData();
			formData.append('pedidosAActualizar', JSON.stringify(pedidos));

			const response = await fetch('/pedidos?/eliminarRelacion', {
				method: 'POST',
				body: formData
			});
			const result = await response.json();

			if (!response.ok || result?.type === 'failure') {
				throw new Error(result?.data?.error || result?.error || 'Error al actualizar el pedido');
			}

			StoreContextoRelacion.limpiar();
			StoreAplicacion.reset();
			invalidateAll();
		} catch (error) {
			console.error('Error al eliminar relación:', error);
		}
	}
	async function eliminarPedido() {
		const pedidosNoBorrables = pedidos.some((p) => p.fase > 2);
		const mensaje = pedidosNoBorrables
			? '¿Estás seguro de que deseas continuar? Los pedidos activos se marcarán como descartados (fase 0).'
			: '¿Estás seguro de que deseas continuar? Esto va a eliminar definitivamente.';

		const confirmar = window.confirm(mensaje);
		if (!confirmar) return;

		try {
			const formData = new FormData();
			let accion = '/pedidos?/eliminarLista';

			if (pedidosNoBorrables) {
				accion = '/pedidos?/descartar';
				// Si solo quieres descartar los que no son borrador, filtra aquí:
				// const objetivos = pedidos.filter((p) => p.fase > 1);
				formData.append('pedidosAActualizar', JSON.stringify(pedidos));
			} else {
				formData.append('pedidosAEliminar', JSON.stringify(pedidos));
			}

			const response = await fetch(accion, { method: 'POST', body: formData });
			const result = await response.json();
			StoreAplicacion.reset();
			invalidateAll();
			return result;
		} catch (error) {
			console.error(error);
		}
	}
</script>

<!-- Mensajes -->
{#if pedidosNoEditables.length > 0}
	<p class="estado-vacio">El pedido no se puede editar</p>
{/if}
<!-- pedidos nuevos -->
{#if StorePedidoNuevo.carrito.length > 0}
	<div class="contenedor-grupo milk">
		<div class="encabezado">
			<button
				class="butter jelly rojo"
				type="button"
				aria-label="Limpiar"
				title="Limpiar"
				onclick={StorePedidoNuevo.limpiar}
			>
				✕
			</button>
			<h4 class="titulo">
				{recuentoAgrupaciones.length == 0 ? 'Crear pedido' : 'Agregar a Pedido'}
			</h4>
			<div class="acciones"></div>
		</div>
		{#each productos as producto}
			<ItemLista>
				{#snippet titulo()}
					<span>{producto.catalogo.codigo}</span>
				{/snippet}

				{#snippet contenido()}
					<span>{producto.catalogo.descripcion}</span>
					<input
						type="number"
						class="cantidad"
						value={producto.cantidad}
						onchange={(e) => StorePedidoNuevo.pop(producto.id, Number(e.target.value))}
					/>
				{/snippet}
			</ItemLista>
		{/each}
	</div>
{/if}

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
					<div class="resumen-pedido">
						<b class="subtotal">${pedido.precio_unitario * pedido.cantidad}</b>
					</div>
				{/snippet}
				{#snippet meta()}
					{#if pedido.id_oportunidad && recuentoAgrupaciones.length != 1}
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
						<div class="input-moneda span-2">
							<span class="simbolo">$</span>
							<input
								id="pu"
								type="number"
								min="0"
								step="1"
								title="Precio Unitario"
								class="milk"
								placeholder="0.00"
								bind:value={pedido.precio_unitario}
							/>
						</div>
						<BindableSelect
							bind:value={pedido.ref}
							list={['FASTRAQ', 'Lista de precios']}
							name="ref"
							placeholder="De donde se obtiene precio"
						/>
					{/if}
				{/snippet}
			</ItemLista>
		{/each}
	</div>
	<div class="resumen-grupo">
		{#if invalidoPorMoneda}
			<p>no se pueden mezclar USD con MX</p>
		{:else}
			<select class="input-s" title="Moneda" bind:value={moneda}>
				<option value="USD">USD</option>
				<option value="MXN">MXN</option>
			</select>
			<h1 class="total"><b>{formatMoneda(total)}</b></h1>
		{/if}
	</div>
{/if}

<!-- ACCIONES GLOBALES -->
<div class="contenedor-acciones">
	{#if StorePedidoEditar.carrito.length > 0 || StorePedidoNuevo.carrito.length > 0}
		{#if puedeEditar}
			<div class="edicion">
				{#if StorePedidoEditar.carrito.length > 0 && StorePedidoNuevo.carrito.length == 0}
					<button
						class="butter accion rojo"
						type="button"
						aria-label="Eliminar"
						title="Eliminar"
						onclick={eliminarPedido}
					>
						<img src="/remove.svg" alt="Eliminar carrito" />
					</button>
					{#if recuentoOportunidades.length > 0}
						<button
							class="butter accion rojo"
							onclick={eliminarRelacion}
							aria-label="Eliminar relación"
							title="Eliminar relación"
						>
							<img src="/eliminar-relacion.svg" alt="Elimininar relacion" />
						</button>
					{/if}
					{#if recuentoAgrupaciones.length > 1}
						<button
							class="butter accion"
							onclick={agruparPedidos}
							aria-label="Agrupar"
							title="Agrupar"
						>
							<img src="/merge.svg" alt="Agrupar" />
						</button>
					{/if}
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
			</div>
			<button
				class="butter submit"
				onclick={actualizarPedido}
				disabled={actualizando || !puedeEditar || invalidoPorMoneda}
			>
				{actualizando ? 'Actualizando...' : 'Guardar Cambios'}
			</button>
		{/if}
	{/if}
</div>

<style>
	.encabezado {
		display: flex;
		align-items: center;
		gap: var(--y);
		margin-bottom: var(--b);
	}
	.encabezado .acciones {
		flex-grow: 1;
		display: flex;
		justify-content: flex-end;
		gap: var(--y);
	}
	.encabezado .titulo {
		flex-grow: 1;
	}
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
	.input-moneda {
		position: relative;
		display: flex;
		align-items: center;
	}
	.input-moneda .simbolo {
		position: absolute;
		left: 10px;
		pointer-events: none;
		z-index: 1;
	}
	.input-moneda input {
		padding-left: 24px;
		width: 100%;
	}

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
	.estado-vacio {
		text-align: center;
		color: #94a3b8;
		font-style: italic;
		margin-bottom: 1rem;
	}
	.cantidad {
		width: var(--f);
	}
</style>

<script lang="ts">
	import { StorePedidoEditar } from '$lib/stores/pedidos/StorePedidoEditar.svelte';
	import TarjetaPedidoEditar from './TarjetaEditarPedidos.svelte';
	import TarjetaContextoOportunidad from './TarjetaContextoOportunidad.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import { goto } from '$app/navigation';
	import FormSelectMotivo from '$lib/components/Formularios/FormSelectMotivo.svelte';
	import TarjetaAjusteStock from './TarjetaAjusteStock.svelte';
	import { StorePanelPedidos } from '$lib/stores/pedidos/StorePanelPedidos.svelte';

	let isMaximized = $state(false);

	// Posición
	let x = $state(0);
	let y = $state(0);
	let isDragging = $state(false);

	// Tamaño (Redimensionamiento)
	let w: number | undefined = $state();
	let h: number | undefined = $state();
	let isResizing = $state(false);

	let startX = 0;
	let startY = 0;
	let initialX = 0;
	let initialY = 0;
	let startW = 0;
	let startH = 0;

	let panel: HTMLDivElement | undefined = $state();
	let quadrantY = $state('top');
	let quadrantX = $state('left');

	let panelStyle = $derived(
		isMaximized
			? ''
			: `transform: translate(${x}px, ${y}px);` +
					(w ? ` width: ${w}px; max-width: none;` : '') +
					(h ? ` height: ${h}px; max-height: none;` : '')
	);

	function calculateQuadrant() {
		if (!panel) return;
		const rect = panel.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;

		quadrantX = centerX > window.innerWidth / 2 ? 'right' : 'left';
		quadrantY = centerY > window.innerHeight / 2 ? 'bottom' : 'top';
	}
	function handleKeyDown(event: KeyboardEvent) {
		if (event.altKey && event.key === '3') {
			event.preventDefault();
			StorePedidoEditar.toggleModal(true);
		}
		if (event.key === 'Escape') StorePedidoEditar.toggleModal(false);
	}
	function onMouseDown(event: MouseEvent) {
		if (isMaximized) return;
		isDragging = true;
		startX = event.clientX;
		startY = event.clientY;
		initialX = x;
		initialY = y;
	}
	function onResizeMouseDown(event: MouseEvent) {
		if (isMaximized) return;
		event.stopPropagation();
		isResizing = true;
		startX = event.clientX;
		startY = event.clientY;
		initialX = x; // <-- nuevo
		if (panel) {
			const rect = panel.getBoundingClientRect();
			startW = rect.width;
			startH = rect.height;
		}
	}
	function onMouseMove(event: MouseEvent) {
		if (isDragging) {
			x = initialX + (event.clientX - startX);
			y = initialY + (event.clientY - startY);
			calculateQuadrant();
		} else if (isResizing) {
			// Esquina inferior izquierda: arrastrar a la izquierda aumenta el ancho,
			// arrastrar hacia abajo aumenta el alto. El borde derecho y el superior quedan fijos.
			const newW = Math.max(300, startW + (startX - event.clientX));
			const newH = Math.max(200, startH + (event.clientY - startY));

			w = newW;
			h = newH;

			// Compensa el centrado automático (margin-inline: auto) para fijar el borde derecho
			x = initialX + (startW - newW) / 2;
		}
	}
	function onMouseUp() {
		if (isDragging || isResizing) {
			isDragging = false;
			isResizing = false;
			calculateQuadrant();
		}
	}
	function resetPosition(event: MouseEvent) {
		event.stopPropagation();
		x = 0;
		y = 0;
		isMaximized = false;
		setTimeout(calculateQuadrant, 0);
	}
	async function solicitarStock() {}
	$effect(() => {
		if (StorePedidoEditar.modal) {
			// Resetea las medidas originales al abrir
			w = undefined;
			h = undefined;

			// Opcional: si también quieres que la posición vuelva al origen
			x = 0;
			y = 0;

			isMaximized = false;
			setTimeout(calculateQuadrant, 0);
		}
	});
</script>

<svelte:window onkeydown={handleKeyDown} onmousemove={onMouseMove} onmouseup={onMouseUp} />
<svelte:body class:resizing={isResizing} class:dragging={isDragging} />

{#if StoreAplicacion.value.modal_editar_pedido}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={panel}
		class="honey panel-controls {isMaximized ? 'maximized' : ''}"
		style={panelStyle}
	>
		<div class="header-actions" onmousedown={onMouseDown}>
			<div class="custom">
				<button class="link" onclick={() => goto('/pedidos')}>Pedidos</button>
				<button class="link" onclick={() => goto('/catalogo')}>Catálogo</button>
				<button class="link" onclick={() => StorePanelPedidos.toggle('formulario_ajuste_stock')}
					>+Stock {StorePanelPedidos.value.formulario_ajuste_stock}</button
				>
			</div>
			<div class="default">
				<button
					class="jelly accion"
					type="button"
					onclick={(e) => {
						e.stopPropagation();
						isMaximized = !isMaximized;
					}}
				>
					<img src="/max-win.svg" alt="max-win" />
				</button>
				<button class="jelly" type="button" onclick={resetPosition}>◥</button>
				<button
					class="jelly rojo"
					type="button"
					onclick={() => StoreAplicacion.set('modal_editar_pedido', false)}
				>
					✕
				</button>
			</div>
		</div>

		<div class="contenido">
			{#if StorePanelPedidos.value.formulario_ajuste_stock}
				<TarjetaAjusteStock />
			{:else}
				<TarjetaContextoOportunidad />
				<TarjetaPedidoEditar />
			{/if}
		</div>

		{#if !isMaximized}
			<!-- Esquina invisible para reajustar -->
			<div class="resize-handle" onmousedown={onResizeMouseDown}></div>
		{/if}
	</div>
{/if}

<style>
	.resize-handle {
		position: absolute;
		bottom: 0;
		width: var(--a);
		height: var(--a);
		z-index: 100;
		cursor: sw-resize;
		user-select: none;
	}

	:global(body.resizing) {
		cursor: sw-resize !important;
	}

	.header-actions:active {
		cursor: grabbing;
	}

	.header-actions {
		width: 100%;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		flex-flow: row;
		gap: var(--a);
		padding: var(--a) var(--a) 4px;
	}

	.header-actions .custom {
		flex-grow: 1;
		display: flex;
		gap: var(--a);
		align-self: center;
	}

	.header-actions .default {
		display: flex;
		gap: var(--a);
	}
	.contenido {
		position: relative;
		flex-grow: 1;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: var(--a);
		padding: 0 var(--a);
	}
	.maximized {
		position: fixed !important;
		top: 0 !important;
		right: 0 !important;
		width: 100% !important;
		height: 100% !important;
		max-height: 100dvh !important;
		max-width: 100dvw !important;
		z-index: 9999;
		min-height: var(--g);
		padding: 0;
	}
	.maximized .header-actions {
		cursor: default;
	}
	.maximized .header-actions:active {
		cursor: default;
	}
</style>

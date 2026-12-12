<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { profile } from '$lib/stores/profileStore.svelte.js';
	import ModalActividad from '$lib/components/Vistas/Actividad/ModalActividad.svelte';
	import ModalOportunidad from '$lib/components/Vistas/Oportunidad/ModalOportunidad.svelte';
	import ModalNuevoCliente from '$lib/components/Vistas/Cliente/ModalNuevoCliente.svelte';
	import ModalInventario from '$lib/components/Vistas/Inventario/ModalInventario.svelte';
	import ModalProducto from '$lib/components/Vistas/Catalogo/ModalProducto.svelte';
	import ModalEditarPedido from '$lib/components/Vistas/Pedidos/ModalEditarPedido.svelte';
	import Hotkeys from '$lib/components/Acciones/Hotkeys.svelte';
	import Logout from '$lib/components/Acciones/Logout.svelte';
	import ModalTipoProductoNuevo from '$lib/components/Vistas/Catalogo/ModalTipoProductoNuevo.svelte';
	import PanelNotificaciones from '$lib/components/Vistas/Notificaciones/PanelNotificaciones.svelte';

	let { children, data } = $props();

	onNavigate((navigation) => {
		if (!document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	$effect(() => {
		profile.set(data.profile);
	});
</script>

<div class="layout">
	<Hotkeys />
	<PanelNotificaciones />

	<Logout />
	{@render children()}

	<ModalOportunidad />
	<ModalEditarPedido />
	<ModalActividad />
	<ModalNuevoCliente />
	<ModalInventario />
	<ModalProducto />
	<ModalTipoProductoNuevo />
</div>

<style>
	.layout {
		height: 100vh;
		display: flex;
		flex-direction: column;
	}
</style>

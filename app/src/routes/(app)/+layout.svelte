<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { profile } from '$lib/stores/profileStore.svelte.js';
	import { onMount } from 'svelte';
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
	import { notificacionesStore } from '$lib/stores/api/sam/notificaciones.svelte';
	import { supabase } from '$lib/supabase.js';
	import { sonido } from '$lib/stores/api/sam/sonido.svelte.js';
	import { page } from '$app/state';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte.js';

	let { data, children } = $props();

	onMount(async () => {
		// Inicializar sonido una sola vez
		sonido.inicializar();

		// Inicializar store
		notificacionesStore.init(data.notificaciones);

		const perfil = data.profile;
		if (!perfil) return;

		const {
			data: { session }
		} = await supabase.auth.getSession();

		if (session?.access_token) {
			supabase.realtime.setAuth(session.access_token);
		}

		const channel = supabase
			.channel(`notificaciones:${perfil.id}`)
			.on(
				'postgres_changes',
				{
					event: 'INSERT',
					schema: 'public',
					table: 'notificaciones',
					filter: `id_agente=eq.${perfil.id}`
				},
				async (payload) => {
					console.log('Nueva notificación recibida:', payload);

					const { data: completa, error } = await supabase
						.from('notificaciones')
						.select('*, historial_acciones!inner(*, agentes(nombre))')
						.eq('id', payload.new.id)
						.single();

					if (error || !completa) {
						console.error('Error obteniendo notificación:', error);
						return;
					}

					notificacionesStore.agregar(completa);

					// Reproducir sonido compartido
					await sonido.reproducir();
				}
			)
			.subscribe((status, err) => {
				console.log('Estado canal:', status, err);
			});

		return () => {
			supabase.removeChannel(channel);
		};
	});
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		console.log(page.url.pathname);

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

	$effect(() => {
		if (page.url.pathname != '/catalogo' && page.url.pathname != '/pedidos') {
			StoreAplicacion.set('modal_editar_pedido', false);
		}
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

<script lang="ts">
	import { onMount } from 'svelte';
	import { StoreOportunidades } from '$lib/stores/oportunidades/StoreOportunidades.svelte';
	import { supabase } from '$lib/supabase.js';

	let { data, children } = $props();

	// Mantiene el store sincronizado si el load del layout vuelve a correr
	$effect(() => {
		if (data.oportunidades) {
			StoreOportunidades.init(data.oportunidades);
		}
	});

	onMount(async () => {
		const {
			data: { session }
		} = await supabase.auth.getSession();
		if (session?.access_token) {
			supabase.realtime.setAuth(session.access_token);
		}
		const channel = supabase
			.channel('oportunidades:realtime')
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'oportunidades'
				},
				async (payload) => {
					if (payload.eventType === 'DELETE') {
						StoreOportunidades.eliminar(payload.old.id);
						return;
					}

					// Para INSERT y UPDATE traemos el registro completo con sus relaciones
					// Ajusta el select(...) para que coincida con tu +layout.server.ts
					const { data: completa, error } = await supabase
						.from('oportunidades')
						.select('*')
						.eq('id', payload.new.id)
						.single();

					if (error || !completa) {
						console.error('Error obteniendo oportunidad:', error);
						return;
					}

					if (payload.eventType === 'INSERT') {
						StoreOportunidades.agregar(completa);
					} else if (payload.eventType === 'UPDATE') {
						StoreOportunidades.actualizar(completa);
					}
				}
			)
			.subscribe((status, err) => {
				console.log('Estado canal oportunidades:', status, err);
			});

		return () => {
			supabase.removeChannel(channel);
		};
	});
</script>

{@render children()}

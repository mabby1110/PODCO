<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import FormSelectMotivo from '$lib/components/Formularios/FormSelectMotivo.svelte';
	import { StoreCotizado } from '$lib/stores/pedidos/StorePedidoOportunidad.svelte';
	import { profile } from '$lib/stores/profileStore.svelte';

	type Item = {
		file: File;
		titulo: string;
	};

	let {
		oportunidad,
		submitLabel = 'Guardar'
	}: {
		tipo: string;
		oportunidad: any;
		required?: boolean;
		disabled?: boolean;
		submitLabel?: string;
	} = $props();
	let formEl: HTMLFormElement;
	let isSubmitting = $state(false);
	let pedidosACrear = $derived(
		page.data.pedidos.filter((p) => StoreCotizado.carrito.some((item) => item.id === p.id))
	);
	let id = $derived(oportunidad.id);
	let cliente = $derived(
		oportunidad.clientes?.nombre_comercial || oportunidad.clientes?.razon_social
	);
	let contactos = $derived(oportunidad.clientes.contactos.map((p) => p.nombre));

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();

		if (isSubmitting) return;

		isSubmitting = true;

		try {
			const formData = new FormData(formEl);
			formData.append('pedidosACrear', JSON.stringify(pedidosACrear));
			const response = await fetch('/documentos?/crearCotizacion', {
				method: 'POST',
				body: formData
			});

			if (!response.ok) {
				const result = await response.text();
				console.error(result);
				return;
			}
			await invalidateAll();
		} catch (error) {
			console.error(error);
		} finally {
			isSubmitting = false;
		}
	}
</script>

<form
	bind:this={formEl}
	method="POST"
	enctype="multipart/form-data"
	onsubmit={handleSubmit}
>
	<input type="hidden" name="id_oportunidad" value={id} />
	<input type="hidden" name="nombre_agente" value={$profile?.nombre} />
	<input type="hidden" name="nombre_cliente" value={cliente} />

	<div class="upload-container">
		<FormSelectMotivo
			title="Cliente final:"
			list={['Es cliente final']}
			placeholder="Cliente Final"
			name="cliente_final"
		/>
		<FormSelectMotivo
			title="Atención a:"
			list={contactos}
			placeholder="Atención"
			name="atencion"
			disableCustom
		/>
		<button type="submit" class="butter accion" disabled={isSubmitting}>
			{#if isSubmitting}
				Guardando...
			{:else}
				{submitLabel}
			{/if}
		</button>
	</div>
</form>

<style>
	form {
		width: 100%;
	}
	.upload-container {
		display: flex;
		flex-direction: column;
		gap: var(--a);
		width: 100%;
	}
	.accion {
		align-self: flex-end;
	}
</style>

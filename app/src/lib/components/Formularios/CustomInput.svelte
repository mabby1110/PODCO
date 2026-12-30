<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { Snippet } from 'svelte';

	let {
		id,
		action = '/clientes?/updateClient',
		editando = false,
		label,
		formulario,
		contenido
	}: {
		id: string;
		action?: string;
		editando?: boolean;
		label?: string;
		formulario?: Snippet;
		contenido?: Snippet;
	} = $props();

	let isSubmitting = $state(false);

	function handleSubmit() {
		isSubmitting = true;
		return async ({ result }: any) => {
			if (result.type === 'success') {
				await invalidateAll();
			}
			isSubmitting = false;
		};
	}
	function startEditing() {
		editando = true;
	}
</script>

{#if editando}
	<form method="POST" {action} use:enhance={handleSubmit}>
		<input type="hidden" name="id" value={id} />
		<section>
			{#if label}
				<div class="section-header">
					<h3>{label}:</h3>
				</div>
			{/if}
			<div class="section-content">
				<button class="jelly rojo accion" type="button" onclick={() => (editando = !editando)}
					>✕</button
				>
				{@render formulario?.()}

				<button
					type="submit"
					class="butter"
					disabled={isSubmitting}
					style:opacity={isSubmitting ? 0.5 : 1}
					style:cursor={isSubmitting ? 'not-allowed' : 'pointer'}
				>
					Guardar
				</button>
			</div>
		</section>
	</form>
{:else}
	<section>
		{#if label}
			<div class="section-header">
				<h3>{label}:</h3>
			</div>
		{/if}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="section-content editable" ondblclick={startEditing} title="Doble clic para editar">
			{@render contenido?.()}
		</div>
	</section>
{/if}

<style>
	.editable {
		cursor: pointer;
		border-radius: 4px;
		padding: 4px;
	}
	.editable:hover {
		background: rgba(255, 255, 255, 0.08);
	}
</style>

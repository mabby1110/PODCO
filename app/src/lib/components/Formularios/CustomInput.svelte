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
		<div class="section-content">
			{@render contenido?.()}
		</div>
	</section>
{/if}
<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Snippet } from 'svelte';

	let {
		titulo,
		contenido,
		meta,
		acciones,
		style = ''
	}: {
		titulo?: Snippet;
		contenido?: Snippet;
		meta?: Snippet;
		acciones?: Snippet;
		href?: string;
		style?: string;
		ocultarAcciones?: boolean;
		onclick?: (e: MouseEvent | KeyboardEvent) => void;
	} = $props();
</script>

<div class="contenedor-item">
	{#if acciones}
		<div class="acciones">
			{@render acciones()}
		</div>
	{/if}
	<div {style} class="item">
		<div class="header">
			{#if titulo}
				<div class="titulo">
					{@render titulo()}
				</div>
			{/if}
			{#if meta}
				<div class="meta">
					{@render meta()}
				</div>
			{/if}
		</div>
		{#if contenido}
			<div class="contenido">
				{@render contenido()}
			</div>
		{/if}
	</div>
</div>

<style>
	.titulo {
		display: flex;
		gap: var(--a);
	}
	.acciones {
		display: flex;
		justify-content: space-between;
	}
	.contenido {
		display: flex;
		gap: var(--a);
		align-items: baseline;
	}
</style>

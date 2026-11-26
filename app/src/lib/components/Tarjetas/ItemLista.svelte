<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Snippet } from 'svelte';

	let {
		titulo,
		contenido,
		meta,
		acciones,
		href = '/',
		style = '',
		ocultarAcciones,
		onclick
	}: {
		titulo: Snippet;
		contenido?: Snippet;
		meta?: Snippet;
		acciones?: Snippet;
		href?: string;
		style?: string;
		ocultarAcciones?: boolean;
		onclick?: (e: MouseEvent | KeyboardEvent) => void;
	} = $props();

	let show = $state(false);

	function handleNavigationClick(e: MouseEvent) {
		e.stopPropagation();
		goto(href);
	}

	// Actualizamos la función para recibir el evento
	function handleClick(e: MouseEvent | KeyboardEvent) {
		const manejado = onclick?.(e);
		if (manejado === false || !onclick) {
			show = !show;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			handleClick(e);
		}
	}
</script>

<div class="contenedor-item">
	{#if acciones}
		<div class="meta-acciones">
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
		</div>
		<div class="meta">
			{#if meta}
				{@render meta()}
			{/if}
		</div>
		<div class="contenido">
			{#if contenido}
				{@render contenido()}
			{/if}
		</div>
	</div>
</div>

<style>
	.contenedor-item {
		display: flex;
		gap: var(--a);
		cursor: pointer;
		align-items: baseline;
	}
	.item {
		flex-grow: 1;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--f), 1fr));
		gap: var(--y);
	}

	.header {
		display: flex;
		flex-wrap: wrap;
		gap: var(--y);
	}
	.titulo {
		display: flex;
		gap: var(--y);
		align-items: baseline;
	}
	.meta {
		display: flex;
	}
	.contenido {
		grid-column: span 3;
		align-items: baseline;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--g), 1fr));
		gap: var(--y);
	}
	.contenido > :global(:first-child) {
		grid-column: 1 / end;
	}
	.contenido > :global(:last-child) {
		text-align: end;
		grid-column: -1 / -2;
	}
</style>

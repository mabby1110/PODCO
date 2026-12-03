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
				{#if meta}
					<div class="meta">
						{@render meta()}
					</div>
				{/if}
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
	.contenedor-item {
		display: flex;
		gap: var(--a);
		align-items: baseline;
	}
	.meta-acciones {
		display: flex;
		flex-direction: column;
		justify-content: baseline;
		gap: var(--y);
	}
	.item {
		flex-grow: 1;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--h), 1fr));
		gap: var(--y);
	}
	.item > :last-child {
		grid-column: span 2;
	}
	.meta {
		width: 100%;
	}
	.titulo {
	}
	.contenido {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--f), 1fr));
		grid-auto-flow: dense;
		gap: var(--y);
	}
	/* Evita que inputs o textos largos fuercen la columna más allá de 1fr */
	.contenido > :global(*) {
		min-width: 0;
	}

	/* 1. Primer hijo: de inicio a fin de la fila */
	.contenido > :global(:first-child) {
		grid-column: 1 / -1;
	}

	/* 2. Resto según su clase */
	.contenido > :global(.span-2) {
		grid-column: span 2;
	}

	.contenido > :global(.span-3) {
		grid-column: span 3;
	}

	/* 3. Último hijo: última columna de la derecha (mayor especificidad que .span-*) */
	.contenido > :global(:last-child) {
		grid-column: -2 / -1;
		text-align: end;
		align-self: center;
	}
</style>

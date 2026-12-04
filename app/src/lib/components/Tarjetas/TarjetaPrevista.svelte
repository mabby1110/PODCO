<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		titulo,
		contenido,
		meta,
		acciones,
		metaAcciones,
		mas,
		style = ''
	}: {
		titulo: Snippet;
		contenido?: Snippet;
		meta?: Snippet;
		acciones?: Snippet;
		metaAcciones?: Snippet;
		mas?: Snippet;
		style?: string;
	} = $props();

	let show = $state(false);
	function handleClick() {
		show = !show;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			handleClick();
		}
	}
</script>

<div class="contenedor-prevista">
	<div class="meta-acciones">
		{#if metaAcciones}
			{@render metaAcciones()}
		{/if}
		{#if acciones && show}
			{@render acciones()}
		{/if}
	</div>
	<div
		role="button"
		tabindex="0"
		onclick={handleClick}
		onkeydown={handleKeydown}
		{style}
		class="butter tarjeta-prevista"
	>
		{#if meta}
			<div class="meta" class:show>
				{@render meta()}
			</div>
		{/if}
		{#if titulo}
			<div class="titulo" class:show>
				{@render titulo()}
			</div>
		{/if}
		{#if contenido}
			<div class="contenido" class:show>
				{@render contenido()}
				{#if mas && show}
					{@render mas()}
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.contenedor-prevista {
		display: flex;
		gap: var(--a);
		align-items: baseline;
	}
	.tarjeta-prevista {
		position: relative;
		width: 100%;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--j), 1fr));
		padding: var(--a);
		gap: 0 var(--a);
	}
	.meta {
		grid-column: span 2;
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--y);
		height: fit-content;
	}
	.titulo {
		grid-column: span 2;
	}
	.contenido {
		grid-column: span 2;
		display: grid;
		gap: 0 var(--a);
		grid-template-columns: repeat(auto-fit, minmax(var(--f), 1fr));
		grid-column: span 2;
		max-height: var(--f);
		overflow: hidden;
	}
	.show {
		padding: var(--a);
		grid-column: 1 / -1;
		max-height: 70vh;
	}
	.meta-acciones {
		display: flex;
		flex-direction: column;
		justify-content: baseline;
		gap: var(--y);
	}
	.tarjeta-prevista {
		flex-grow: 1;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--h), 1fr));
		gap: var(--y);
	}
</style>

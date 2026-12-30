<script lang="ts">
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import { tick } from 'svelte';

	const LOTE = 20;

	let { agrupacion, children } = $props();

	let show = $derived(StoreAplicacion.value.retraer);
	let groupTitle = $derived(agrupacion.columna);
	let listRef = $state<HTMLElement>();
	let sentinelRef = $state<HTMLElement>();
	let visibles = $state(LOTE);
	let total = $derived(agrupacion.items.length);

	let itemsVisibles = $derived(agrupacion.items.slice(0, visibles));
	let hayMas = $derived(visibles < total);

	async function handleToggle() {
		show = !show;

		if (show) {
			visibles = LOTE;
			await tick();
			listRef?.scrollIntoView({
				behavior: 'smooth',
				block: 'start'
			});
		}
	}

	function cargarMas() {
		if (!show || !hayMas) return;

		visibles = Math.min(visibles + LOTE, total);
	}

	$effect(() => {
		if (!show || !hayMas || !sentinelRef) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting) {
					cargarMas();
				}
			},
			{ rootMargin: '200px' }
		);

		observer.observe(sentinelRef);

		return () => observer.disconnect();
	});
</script>

<div class="grupo" bind:this={listRef}>
	<button class="honey titulo" onclick={handleToggle}>
		<span>({total})</span>
		<h2>{groupTitle}</h2>
	</button>

	{#if show}
		<div class="group-list">
			{#each itemsVisibles as elemento (elemento.id)}
				{@render children(elemento)}
			{/each}

			{#if hayMas}
				<div bind:this={sentinelRef} class="sentinel"></div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.grupo {
		display: flex;
		flex-direction: column;
		gap: var(--a);
	}

	.titulo {
		padding: var(--b);
		width: 100%;
		min-height: fit-content;
		position: sticky;
		top: 0;
		text-align: start;
		display: flex;
		gap: var(--a);
		scroll-margin-top: 30px;
		margin-bottom: var(--a);
		z-index: 1;
	}

	.group-list {
		display: flex;
		flex-direction: column;
		gap: var(--a);
		min-height: var(--h);
		height: 100%;
		max-height: 76vh;
		overflow: auto;
	}

	.sentinel {
		flex-shrink: 0;
		height: 20px;
	}
</style>

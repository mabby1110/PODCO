<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { goto, invalidateAll } from '$app/navigation';
	import { SvelteSet } from 'svelte/reactivity';

	let {
		header,
		absolute = false,
		tituloBoton = 'Notificaciones',
		show = $bindable(false)
	}: {
		header?: Snippet;
		absolute?: boolean;
		tituloBoton?: string;
		show?: boolean;
	} = $props();

	let notificaciones = $derived(page.data?.notificaciones ?? []);
	let vistosLocales = $state<Record<string | number, boolean>>({});
	let detallesAbiertos = $state<Record<string | number, boolean>>({});
	let eliminadasLocales = new SvelteSet<string | number>();

	let notificacionesVisibles = $derived(
		notificaciones.filter((n: any) => !eliminadasLocales.has(n.id))
	);
	let noVistas = $derived(notificacionesVisibles.filter((n: any) => !esVisto(n)).length);
	function esVisto(notificacion: any): boolean {
		return notificacion.id in vistosLocales
			? vistosLocales[notificacion.id]
			: Boolean(notificacion.visto);
	}

	const actionMap: Record<string, string> = {
		add: 'creó',
		update: 'actualizó',
		delete: 'eliminó',
		comment: 'comentó en'
	};

	function formatDate(dateString: string) {
		if (!dateString) return '';
		return new Date(dateString).toLocaleString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	let isMaximized = $state(false);
	let x = $state(0);
	let y = $state(0);
	let isDragging = false;

	let startX = 0;
	let startY = 0;
	let initialX = 0;
	let initialY = 0;

	let panel: HTMLDivElement | undefined = $state();
	let quadrantY = $state('top');
	let quadrantX = $state('left');

	function calculateQuadrant() {
		if (!panel) return;
		const rect = panel.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;

		quadrantX = centerX > window.innerWidth / 2 ? 'right' : 'left';
		quadrantY = centerY > window.innerHeight / 2 ? 'bottom' : 'top';
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.altKey && event.key === '3') {
			event.preventDefault();
			show = !show;
		}
		if (event.key === 'Escape') show = false;
	}

	function onMouseDown(event: MouseEvent) {
		if (isMaximized) return;
		isDragging = true;
		startX = event.clientX;
		startY = event.clientY;
		initialX = x;
		initialY = y;
	}

	function onMouseMove(event: MouseEvent) {
		if (!isDragging) return;
		x = initialX + (event.clientX - startX);
		y = initialY + (event.clientY - startY);
		calculateQuadrant();
	}

	function onMouseUp() {
		if (isDragging) {
			isDragging = false;
			calculateQuadrant();
		}
	}

	function resetPosition(event: MouseEvent) {
		event.stopPropagation();
		x = 0;
		y = 0;
		isMaximized = false;
		setTimeout(calculateQuadrant, 0);
	}

	async function handleMarcarVisto(notificacion: any) {
		const estadoAnterior = esVisto(notificacion);
		const nuevoEstado = !estadoAnterior;

		vistosLocales[notificacion.id] = nuevoEstado;

		try {
			const res = await fetch('/api/sam', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id: notificacion.id, visto: nuevoEstado })
			});

			const data = await res.json();

			if (!res.ok) {
				throw new Error(data.error || 'No se pudo actualizar el estado de la notificación.');
			}
		} catch (err) {
			vistosLocales[notificacion.id] = estadoAnterior;
			alert(err instanceof Error ? err.message : 'Error de conexión.');
		}
	}

async function handleEliminar(notificacion: any) {
	eliminadasLocales.add(notificacion.id);

	try {
		const res = await fetch('/api/sam', {
			method: 'DELETE',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ id: notificacion.id })
		});

		const data = await res.json();

		if (!res.ok) {
			throw new Error(data.error || 'No se pudo eliminar la notificación.');
		}

	} catch (err) {
		eliminadasLocales.delete(notificacion.id);
		alert(err instanceof Error ? err.message : 'Error de conexión.');
	}
}
	$effect(() => {
		if (show) {
			setTimeout(calculateQuadrant, 0);
		}
	});

	onMount(() => {
		window.addEventListener('resize', calculateQuadrant);
		return () => window.removeEventListener('resize', calculateQuadrant);
	});
</script>

<svelte:window onkeydown={handleKeyDown} onmousemove={onMouseMove} onmouseup={onMouseUp} />

{#if show}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={panel}
		class="panel honey {absolute ? 'panel-controls-local' : 'panel-controls'} {isMaximized
			? 'maximized'
			: ''}"
		style={isMaximized ? '' : `transform: translate(${x}px, ${y}px);`}
	>
		<div class="header-actions" onmousedown={onMouseDown}>
			{#if header}
				{@render header()}
			{/if}
			<p class="panel-title">{tituloBoton}</p>
			<button
				class="jelly accion"
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					isMaximized = !isMaximized;
				}}
			>
				<img src="/max-win.svg" alt="max-win" />
			</button>
			<button class="jelly" type="button" onclick={resetPosition}>◥</button>
			<button class="jelly rojo" type="button" onclick={() => (show = false)}>✕</button>
		</div>

		<div class="contenido">
			{#each notificacionesVisibles as notificacion (notificacion.id)}
				{@const historial = notificacion.historial_acciones}
				{@const visto = esVisto(notificacion)}
				{@const abierto = Boolean(detallesAbiertos[notificacion.id])}

				<div class="notif-card {visto ? 'read' : 'unread'}">
					<div class="notif-header">
						<strong>{notificacion.agentes?.nombre ?? 'Sistema'}</strong>
						<span>{actionMap[historial?.accion] || historial?.accion || 'modificó'}</span>
						<button
							class="link"
							onclick={() => {
								if (historial?.tipo_objeto && historial?.id_objeto) {
									goto(`/${historial.tipo_objeto}/${historial.id_objeto}`);
								}
							}}
						>
							{historial?.tipo_objeto ?? 'registro'}
						</button>
					</div>

					<div class="notif-meta">
						<small>{formatDate(notificacion.fecha_creacion)}</small>

						<div class="notif-actions">
							{#if visto}
								<button
									type="button"
									class="link rojo"
									onclick={() => handleEliminar(notificacion)}
								>
									Eliminar
								</button>
							{/if}
							{#if historial?.cambios}
								<button
									type="button"
									class="link"
									onclick={() => (detallesAbiertos[notificacion.id] = !abierto)}
								>
									{abierto ? 'Ocultar datos' : 'Ver más datos'}
								</button>
							{/if}
							<button type="button" class="badge" onclick={() => handleMarcarVisto(notificacion)}>
								{visto ? 'Visto' : 'Nueva'}
							</button>
						</div>
					</div>
					{#if historial?.cambios && abierto}
						<div class="notif-details">
							<pre><code>{JSON.stringify(historial.cambios, null, 2)}</code></pre>
						</div>
					{/if}
				</div>
			{:else}
				<div class="empty-state">No hay notificaciones.</div>
			{/each}
		</div>
	</div>
{/if}
<button
	type="button"
	class="honey accion notif-toggle-btn {show ? 'active' : ''}"
	onclick={() => (show = !show)}
>
	<img src="/notificacion.svg" alt="options" />
	{#if noVistas > 0}
		<span class="notif-count">{noVistas > 99 ? '99+' : noVistas}</span>
	{/if}
</button>

<style>
	.notif-toggle-btn {
		position: fixed;
		top: var(--a);
		right: var(--a);
		z-index: 9999;
	}

	.panel-controls-local {
		position: sticky;
		top: 0;
		right: 0;
		max-width: 40vw;
		display: flex;
		flex-wrap: wrap;
		gap: var(--a);
	}

	.header-actions {
		width: 100%;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		flex-flow: row;
		gap: var(--a);
		cursor: grab;
		user-select: none;
		padding: var(--a) var(--a) 4px;
	}

	.header-actions:active {
		cursor: grabbing;
	}

	.panel-title {
		flex-grow: 1;
	}

	.contenido {
		flex-grow: 1;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: var(--a);
	}

	.maximized {
		position: fixed !important;
		top: 0 !important;
		width: 100% !important;
		height: 100% !important;
		max-height: 88dvh !important;
		max-width: 100dvw !important;
		z-index: 9999;
		min-height: var(--g);
	}

	.maximized .header-actions,
	.maximized .header-actions:active {
		cursor: default;
	}

	.notif-card {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.75rem;
	}

	.notif-card.read {
		opacity: 0.5;
	}

	.notif-card.unread {
		opacity: 1;
	}

	.notif-header {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		line-height: 1.3;
	}

	.notif-meta {
		display: flex;
		justify-content: space-between;
		opacity: 0.8;
	}

	.notif-actions {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.25rem;
	}

	.badge {
		border: 1px solid;
		border-radius: 12px;
		padding: 0 0.4rem;
		font-size: 0.7em;
		text-transform: uppercase;
		letter-spacing: 0.5px;
		cursor: pointer;
	}

	.notif-details pre {
		margin: 0.5rem 0 0 0;
		font-size: 0.75em;
		overflow-x: auto;
		padding: 0.5rem;
		border: 1px solid;
		opacity: 0.8;
	}

	.empty-state {
		padding: 1rem;
		text-align: center;
		opacity: 0.5;
	}

	.notif-count {
		position: absolute;
		top: -6px;
		right: -6px;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		border-radius: 999px;
		background-color: #ef4444;
		color: #fff;
		font-size: 0.7rem;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
		pointer-events: none;
	}
</style>

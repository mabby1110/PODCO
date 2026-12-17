<script lang="ts">
	import { page } from '$app/state';
	import NavButton from '$lib/components/Acciones/NavButton.svelte';
	import EditableInput from '$lib/components/Formularios/EditableInput.svelte';
	import Card from '$lib/components/Tarjetas/Card.svelte';
	import EditableSelect from '$lib/components/Vistas/Cliente/EditableSelect.svelte';
	import FormEditableContact from '$lib/components/Vistas/Cliente/FormEditableContact.svelte';
	import PrevistaOportunidad from '$lib/components/Vistas/Oportunidad/PrevistaOportunidad.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import { appState } from '$lib/stores/appState.svelte';
	import { profile } from '$lib/stores/profileStore.svelte';

	let { cliente, agentes } = $derived(page.data);

	let editando = $state(false);
	const formatDate = (date: string | null) => {
		if (!date) return 'N/A';
		return new Date(date).toLocaleDateString('es-MX', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			...(date.includes('T') || date.includes(':') ? { hour: '2-digit', minute: '2-digit' } : {})
		});
	};
</script>

<Card>
	{#snippet header()}
		<a href="/clientes" class="close" aria-label="Cerrar">✕</a>
		<h1>{cliente.razon_social || cliente.nombre_comercial}</h1>
		<div class="meta">
			<p>
				<span style="color:{cliente.id_contpaqi ? 'green' : 'red'}">
					{cliente.id_contpaqi ? 'Sincronizado' : 'Sin sincronizar'}
				</span> con Contpaqi
			</p>
			<p>ID: <strong>{cliente.id}</strong></p>
		</div>
	{/snippet}

	{#snippet contenido()}
		<EditableInput
			{editando}
			label="Razón Social"
			name="razon_social"
			value={cliente.razon_social}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Razon social"
		/>
		<EditableInput
			{editando}
			label="Nombre Comercial"
			name="nombre_comercial"
			value={cliente.nombre_comercial}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Nombre de la empresa"
		/>
		<EditableInput
			{editando}
			label="Clasificación"
			name="clasificacion"
			value={cliente.clasificacion}
			id={cliente.id}
			type="select"
			options={[
				{ id: 'A', nombre: 'A' },
				{ id: 'B', nombre: 'B' },
				{ id: 'C', nombre: 'C' }
			]}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Clasificación"
		/>
		{#if $profile?.isAdmin}
			<EditableSelect
				{editando}
				label="Agente"
				name="id_agente"
				id_cliente={cliente.id}
				value={cliente.id_agente}
				options={agentes}
				action="/clientes?/update"
			/>
		{:else}
			<section>
				<div class="section-header">
					<h3 class="label">Agente:</h3>
				</div>
				<div class="section-content">
					<h3 class="value">{$profile?.nombre}</h3>
				</div>
			</section>
		{/if}
		<FormEditableContact
			{editando}
			lista={cliente.contactos}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
		/>
		<EditableInput
			{editando}
			label="Sector"
			name="sector"
			value={cliente.sector}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Sector económico"
		/>
		<EditableInput
			{editando}
			label="Giro comercial"
			name="giro_comercial"
			value={cliente.giro_comercial}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="El giro describe el tipo de producto o servicio exacto"
		/>
		<EditableInput
			{editando}
			label="Estado"
			name="estado"
			value={cliente.estado}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Estado"
		/>
		<EditableInput
			{editando}
			label="Ciudad"
			name="ciudad"
			value={cliente.ciudad}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Ciudad"
		/>
		<EditableInput
			{editando}
			label="Ubicación"
			name="ubicacion"
			value={cliente.ubicacion}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Ubicacion en mapa"
		/>
		<EditableInput
			{editando}
			label="Código postal"
			name="cp"
			value={cliente.cp}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Código postal"
		/>
		<EditableInput
			{editando}
			label="Página web"
			name="pagina_web"
			value={cliente.pagina_web}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="www.bmscomponentes.com"
		/>
		<EditableInput
			{editando}
			label="Observaciones"
			name="observaciones"
			type="textarea"
			value={cliente.observaciones}
			id={cliente.id}
			id_agente={$profile?.isAdmin ? cliente.id_agente : $profile?.id}
			action="/clientes?/update"
			placeholder="Observaciones"
		/>
		<div class="op-list">
			{#if cliente.oportunidades.length > 0}
				{#each cliente.oportunidades as oportunidad}
					<PrevistaOportunidad {oportunidad} />
				{/each}
			{/if}
		</div>
		<div class="system">
			<div class="detail-block">
				<span class="label">Tipo de Prospección:</span>
				<p class="value">{cliente.tipo_prospeccion || 'Cartera de clientes original'}</p>
			</div>
			<div class="detail-block">
				<span class="label">Fecha de creación:</span>
				<p class="value">{formatDate(cliente.fecha_creacion)}</p>
			</div>
			<div class="detail-block">
				<span class="label">Última actualización:</span>
				<p class="value">{formatDate(cliente.ultima_actualizacion)}</p>
			</div>
			{#if cliente.fecha_sync}
				<div class="detail-block">
					<span class="label">Última sincronización:</span>
					<p class="value">{formatDate(cliente.fecha_sync)}</p>
				</div>
			{/if}
		</div>
	{/snippet}

	{#snippet acciones()}
		<div class="submit panel">
			<button onclick={() => (editando = !editando)} class="honey {editando}">Editar</button>
			<button onclick={() => StoreAplicacion.set('modal_nueva_oportunidad', true)} class="honey">+Oportunidad</button>
			<NavButton />
		</div>
	{/snippet}
</Card>

<style>
	.true {
		background-color: var(--color-highlight);
	}
	.meta {
		display: flex;
		gap: var(--a);
	}
	.close {
		position: absolute;
		top: 0;
		right: 0;
		padding: 0 var(--a);
		opacity: 0.6;
		text-decoration: none;
		color: inherit;
	}
	.system {
		display: flex;
		gap: var(--b);
		flex-wrap: wrap;
		border-top: 1px solid var(--color-secondary);
		padding: var(--c) var(--a);
		margin-top: var(--c);
	}
	.op-list {
		display: flex;
		flex-direction: column;
		gap: var(--a);
		width: 100%;
		padding: 0 var(--a);
		margin-bottom: var(--e);
	}
	.submit {
		position: fixed;
		bottom: 0;
		right: var(--a);
		display: flex;
		flex-wrap: wrap-reverse;
		justify-content: flex-end;
		gap: var(--a);
		margin: 0 var(--a) var(--a) var(--e);
		padding: var(--a);
	}
</style>

<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { StoreContextoRelacion } from '$lib/stores/pedidos/StoreContextoRelacion.svelte.js';
	import { StorePedidoEditar } from '$lib/stores/pedidos/StorePedidoEditar.svelte.js';
	import { profile } from '$lib/stores/profileStore.svelte';
	import { fasesOportunidad } from '$lib';
	import { StorePedidoNuevo } from '$lib/stores/pedidos/StorePedidoNuevo.svelte';
	import { formatDateToReadable } from '$lib/utils/util';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import Card from '$lib/components/Tarjetas/Card.svelte';
	import CustomInput from '$lib/components/Formularios/CustomInput.svelte';
	import DatePicker from '$lib/components/Formularios/DatePicker.svelte';
	import EditableInput from '$lib/components/Formularios/EditableInput.svelte';
	import FormEditableContact from '$lib/components/Vistas/Cliente/FormEditableContact.svelte';
	import AgentActions from '$lib/components/Vistas/Oportunidad/AgentActions.svelte';
	import FormOptionalInput from '$lib/components/Formularios/FormOptionalInput.svelte';
	import SubirAdjunto from '$lib/components/Vistas/Documentos/SubirAdjunto.svelte';
	import Entradas from '$lib/components/Acciones/Entradas.svelte';
	import TarjetaPotencialDeVenta from '$lib/components/Vistas/Pedidos/TarjetaPotencialDeVenta.svelte';
	import TarjetaPedidoVenta from '$lib/components/Vistas/Pedidos/TarjetaPedidoVenta.svelte';
	import RequisitoDeGastos from '$lib/components/Formularios/RequisitoDeGastos.svelte';
	import Cotizacion from '$lib/components/Vistas/Pedidos/Cotizacion.svelte';
	import Cotizaciones from '$lib/components/Vistas/Pedidos/Cotizaciones.svelte';
	import TarjetaListaDocumentos from '$lib/components/Vistas/Documentos/TarjetaListaDocumentos.svelte';
	import { StoreOportunidades } from '$lib/stores/oportunidades/StoreOportunidades.svelte';
	// ESTADO
	const oportunidad = $derived(
		StoreOportunidades.obtenerPorId(page.params.op) ?? page.data.oportunidad
	);

	const potencial_venta = $derived(oportunidad?.pedidos?.some((p) => p.fase == 2) ?? false);
	const cotizaciones = $derived(oportunidad?.pedidos?.some((p) => p.fase == 3) ?? false);
	const ventas = $derived(oportunidad?.pedidos?.filter((p) => p.fase == 4) ?? []);
	const fecha_compromiso = $derived(oportunidad?.inicio);
	let fase = $derived(oportunidad ? fasesOportunidad[oportunidad.fase] : undefined);
	let editando = $state(false);

	// CRUD
	async function relacionarPedido() {
		StorePedidoEditar.limpiar();
		StorePedidoNuevo.limpiar();
		StoreContextoRelacion.setOportunidad(oportunidad.id);
		StorePedidoEditar.pushLista(oportunidad.pedidos.filter((p) => p.fase == 2));
		await goto('/pedidos');
		StoreAplicacion.set('modal_editar_pedido', true);
	}
	async function editarPedido() {
		StorePedidoEditar.limpiar();
		StorePedidoNuevo.limpiar();
		StorePedidoEditar.pushLista(oportunidad.pedidos.filter((p) => p.id_cotizacion == null));
		StoreContextoRelacion.setOportunidad(oportunidad.id);
		await goto('/pedidos');
		StoreAplicacion.set('modal_editar_pedido', true);
	}
	onMount(() => StorePedidoEditar.toggleModal(false));
</script>

<Card headerStyle={fase.estilo}>
	{#snippet header()}
		<div class="card-title">
			<div class="card-content">
				<h1>{oportunidad?.motivo}</h1>
				<a href="/clientes/{oportunidad?.clientes.id}"
					><h3>
						{oportunidad?.clientes.razon_social || oportunidad?.clientes.nombre_comercial}
					</h3></a
				>
			</div>
			<div class="card-meta">
				<p class="date">
					Creado el <strong>{formatDateToReadable(oportunidad?.fecha_creacion)}</strong>
				</p>
				<p class="date">por <strong>{oportunidad?.agentes?.nombre}</strong></p>
				<p class="date">|</p>
				<p>{fase.actual}</p>
			</div>
		</div>
	{/snippet}

	{#snippet contenido()}
		<EditableInput
			{editando}
			id={oportunidad?.id}
			label="Objetivo"
			name="objetivo"
			type="textarea"
			value={oportunidad?.objetivo}
			action="/oportunidades?/update"
			placeholder="Acciones concretas a realizar"
		>
			{#snippet header()}
				<input type="hidden" name="id" value={oportunidad?.id} />
			{/snippet}
		</EditableInput>

		<CustomInput
			label={editando ? 'Postergar' : 'Fecha de compromiso'}
			action="/oportunidades?/update"
			id={oportunidad?.id}
			{editando}
		>
			{#snippet formulario()}
				<DatePicker />
			{/snippet}
			{#snippet contenido()}
				{formatDateToReadable(fecha_compromiso)}
			{/snippet}
		</CustomInput>

		<FormEditableContact
			lista={oportunidad?.clientes.contactos}
			id={oportunidad?.clientes.id}
			id_agente={$profile?.isAdmin ? oportunidad?.clientes.id_agente : $profile?.id}
			action="/clientes?/update"
			{editando}
		/>
		<EditableInput
			{editando}
			id={oportunidad?.id}
			label="Necesidades"
			name="necesidades"
			type="text"
			value={oportunidad?.necesidades}
			action="/oportunidades?/update"
			placeholder="Necesidades"
		/>
		<EditableInput
			{editando}
			id={oportunidad?.id}
			label="Análisis"
			name="analisis"
			type="text"
			value={oportunidad?.analisis}
			action="/oportunidades?/update"
			placeholder="[contexto][analisis][accion][seleccion][siguiente(s) accion(es)]"
		/>

		<!-- <EditableInput
			{editando}
			id={oportunidad?.id}
			label="Observaciones"
			name="observaciones"
			type="text"
			value={oportunidad?.observaciones}
			action="/oportunidades?/update"
			placeholder="Observaciones"
		/> -->

		<CustomInput
			label="Requisito de gasto"
			action="/oportunidades?/update"
			id={oportunidad?.id}
			{editando}
		>
			{#snippet formulario()}
				<RequisitoDeGastos
					llaves={['hospedaje', 'alimentos', 'casetas', 'gasolina', 'otro']}
					name="requisito_gasto"
					requisito_gasto={oportunidad.requisito_gasto}
				/>
			{/snippet}
			{#snippet contenido()}
				<p>Sin requisitos registrados.</p>
			{/snippet}
		</CustomInput>

		<!-- Potencia de venta & cotizado -->
		{#if fase.id_fase == 2}
			<section>
				<div class="section-header">
					<h3>Potencial de Venta:</h3>
				</div>

				<div class="section-content">
					{#if potencial_venta}
						<TarjetaPotencialDeVenta {oportunidad} />
					{/if}
					<button class="butter" onclick={relacionarPedido}>+Potencial de venta</button>
				</div>
			</section>
			{#if cotizaciones}
				<section>
					<div class="section-header">
						<h3>Cotizado:</h3>
					</div>

					<div class="section-content">
						<Cotizaciones {oportunidad} />
					</div>
				</section>
			{/if}
		{/if}

		<!-- Cotizado y vendido -->
		{#if fase.id_fase >= 3}
			<section>
				<div class="section-header">
					<h3>Potencial de Venta:</h3>
				</div>

				<div class="section-content">
					{#if potencial_venta}
						<TarjetaPotencialDeVenta {oportunidad} />
					{/if}
					<button class="butter" onclick={relacionarPedido}>+Potencial de venta</button>
				</div>
			</section>
			<section>
				<div class="section-header">
					<h3>Cotizado:</h3>
				</div>

				<div class="section-content">
					<Cotizaciones {oportunidad} />
				</div>
			</section>
			<section class="occ">
				<div class="section-header">
					<h3>Orden de compra:</h3>
				</div>
				<div class="section-content">
					{#if ventas.length > 0}
						<TarjetaPedidoVenta {oportunidad} />
					{/if}
				</div>
			</section>
		{/if}

		<!-- {#if faseActual >= 2 && faseActual <= 3}
			<section>
				<div class="section-header">
					<h3>Potencial de venta:</h3>
				</div>
				<div class="section-content">
					{#if oportunidad?.pedidos.length > 0}
						<PedidoRelacionado
							pedidos={oportunidad?.pedidos ?? []}
							oportunidad={oportunidad}
							{editando}
							currentFase={faseActual}
						/>
					{/if}
				</div>
			</section>
			<section>
				<div class="section-header">
					<h3>Cotizacion(es):</h3>
				</div>
				<div class="section-content">
					{#if oportunidad?.cotizaciones.length > 0}
						{#each oportunidad?.cotizaciones as documento}
							{#if documento.pedidos.some((p) => p.fase == 3) || editando}{/if}
						{/each}
					{/if}
				</div>
			</section>
		{/if}-->

		<section>
			<div class="section-header">
				<h3>Observaciones:</h3>
			</div>
			<div class="section-content">
				<Entradas
					{editando}
					historia={oportunidad?.historia}
					id_oportunidad={oportunidad?.id}
					action={'/oportunidades?/update'}
				/>
			</div>
		</section>

		<section class="adjunto">
			<div class="section-header">
				<h3>Adjuntos:</h3>
			</div>
			<div class="section-content">
				<FormOptionalInput title="+Adjuntos">
					<SubirAdjunto
						tipo="docs_adjuntos"
						oportunidad={{
							id: oportunidad?.id,
							cliente: oportunidad?.clientes.nombre_comercial || oportunidad?.clientes.razon_social
						}}
						required
					/>
				</FormOptionalInput>
				{#each oportunidad?.adjuntos as documento}
					<TarjetaListaDocumentos {documento} />
				{/each}
			</div>
		</section>
	{/snippet}

	{#snippet acciones()}
		<AgentActions {oportunidad} bind:editando />
	{/snippet}
</Card>

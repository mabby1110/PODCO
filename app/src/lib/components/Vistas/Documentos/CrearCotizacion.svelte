<script
	lang="ts"
	generics="
		TOportunidad extends {
			id: string;
			clientes?: {
				nombre_comercial?: string | null;
				razon_social?: string | null;
				contactos?: Array<{ nombre: string }> | null;
			} | null;
		},
		TPedido = unknown
	"
>
	import { invalidateAll } from '$app/navigation';
	import FormInput from '$lib/components/Formularios/FormInput.svelte';
	import FormSelectMotivo from '$lib/components/Formularios/FormSelectMotivo.svelte';
	import { profile } from '$lib/stores/profileStore.svelte';

	// --- Constantes estáticas (sin $state innecesario) ---
	const FORMAS_DE_EMBARQUE = [
		'LAB - Libre a bordo (entrega en planta o almacén)',
		'FAB - Franco a bordo (puesto en transporte designado)',
		'DOM - Entrega a domicilio (transporte propio o fletera)',
		'OCU - Ocurre en sucursal (recolección en fletera/paquetería)',
		'PAQ - Paquetería (DHL, FedEx, Estafeta, etc.)',
		'FLE - Fletera / Consolidado (Castores, Tresguerras, Paquetexpress)',
		'DED - Flete dedicado (unidad completa exclusiva)'
	];

	const PROMESAS_ENTREGA = ['2 semanas', '4 semanas', '6 semanas', '8 semanas', '12 semanas'];

	// --- Props tipadas con genéricos ---
	interface Props {
		oportunidad: TOportunidad;
		pedidosACrear: TPedido[];
		submitLabel?: string;
		disabled?: boolean;
		required?: boolean;
	}

	let {
		oportunidad,
		pedidosACrear,
		submitLabel = 'Guardar',
		disabled = false,
		required = true
	}: Props = $props();

	// --- Estado local ---
	let isSubmitting = $state(false);
	let errorMsg = $state<string | null>(null);

	// --- Estado derivado seguro ---
	const idOportunidad = $derived(oportunidad.id);
	const cliente = $derived(
		oportunidad.clientes?.nombre_comercial || oportunidad.clientes?.razon_social || ''
	);
	const contactos = $derived(
		oportunidad.clientes?.contactos?.map((c) => c.nombre).filter(Boolean) ?? []
	);
	// Si `profile` en profileStore.svelte.ts es un objeto con $state, usa `profile?.nombre`.
	// Si sigue siendo un Writable store clásico de Svelte 4, cámbialo a `$profile?.nombre`.
	const nombreAgente = $derived((profile as { nombre?: string })?.nombre ?? '');

	// --- Manejadores ---
	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (isSubmitting || disabled) return;

		const form = event.currentTarget as HTMLFormElement;
		isSubmitting = true;
		errorMsg = null;

		try {
			const formData = new FormData(form);
			formData.append('pedidosACrear', JSON.stringify(pedidosACrear));
			console.log(pedidosACrear);
			const response = await fetch('/documentos?/crearCotizacion', {
				method: 'POST',
				body: formData
			});

			// if (!response.ok) {
			// 	errorMsg = await response.text();
			// 	console.error('Error al crear cotización:', errorMsg);
			// 	return;
			// }

			// await invalidateAll();
		} catch (error) {
			console.error('Error de red al crear cotización:', error);
			errorMsg = 'No se pudo guardar la cotización. Intenta de nuevo.';
		} finally {
			isSubmitting = false;
		}
	}
</script>

<form method="POST" enctype="multipart/form-data" onsubmit={handleSubmit}>
	<input type="hidden" name="id_oportunidad" value={idOportunidad} />
	<input type="hidden" name="nombre_agente" value={nombreAgente} />
	<input type="hidden" name="nombre_cliente" value={cliente} />

	<fieldset class="upload-container" disabled={isSubmitting || disabled}>
		<FormSelectMotivo
			title="Cliente final:"
			list={['Es cliente final']}
			placeholder="Cliente Final"
			name="cliente_final"
		/>
		<FormSelectMotivo
			title="Atención a:"
			list={contactos}
			placeholder="Atención"
			name="atencion"
			disableCustom
		/>
		<FormSelectMotivo
			title="Forma de embarque:"
			list={FORMAS_DE_EMBARQUE}
			placeholder="Forma de embarque"
			name="forma_embarque"
			disableCustom
		/>
		<FormSelectMotivo
			title="Tiempo de entrega:"
			list={PROMESAS_ENTREGA}
			placeholder="Tiempo de entrega"
			name="promesa_entrega"
		/>
		<FormInput
			label="Condiciones de pago:"
			name="condiciones_pago"
			placeholder="Días de crédito o condiciones de pago"
			type="text"
			{required}
		/>

		{#if errorMsg}
			<p class="text-danger">{errorMsg}</p>
		{/if}

		<button type="submit" class="butter accion" disabled={isSubmitting || disabled}>
			{isSubmitting ? 'Guardando...' : submitLabel}
		</button>
	</fieldset>
</form>

<style>
	form {
		width: 100%;
	}
	.upload-container {
		display: flex;
		flex-direction: column;
		gap: var(--a);
		width: 100%;
		border: 0;
		padding: 0;
		margin: 0;
	}
	.accion {
		align-self: flex-end;
	}
</style>

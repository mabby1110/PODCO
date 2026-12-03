<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { motivosActividades } from '$lib';
	import DatePicker from '$lib/components/Formularios/DatePicker.svelte';
	import FormInput from '$lib/components/Formularios/FormInput.svelte';
	import FormOptionalInput from '$lib/components/Formularios/FormOptionalInput.svelte';
	import FormSelectAgente from '$lib/components/Formularios/FormSelectAgente.svelte';
	import FormSelectMotivo from '$lib/components/Formularios/FormSelectMotivo.svelte';
	import RequisitoDeGastos from '$lib/components/Formularios/RequisitoDeGastos.svelte';
	import { StoreAplicacion } from '$lib/stores/app/StoreAplicacion.svelte';
	import { StoreEntradas } from '$lib/stores/StoreEntradas.svelte';

	let objetivo = $state('');
	let observaciones = $state('');
	let agenteSeleccionado = $state<string>('');

	function closeAndClear() {
		StoreAplicacion.set('modal_nueva_actividad', false);
		StoreEntradas.clearStore();
	}
</script>

{#if StoreAplicacion.value.modal_nueva_actividad}
	<div
		class="overlay honey"
		role="button"
		tabindex="0"
		onkeydown={(e) => e.key === 'Escape' && closeAndClear()}
	>
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<div class="modal" onclick={(e) => e.stopPropagation()} role="dialog" tabindex="-1">
			<div class="modal-header">
				<h2>Nueva Actividad</h2>
				<button class="close" onclick={() => StoreAplicacion.set('modal_nueva_actividad', false)}>✕</button>
			</div>
			<form
				method="POST"
				action="/actividades?/add"
				use:enhance={() => {
					return async ({ result, update }) => {
						if (result.type === 'success' && result.data?.id) {
							StoreEntradas.onSuccess?.(result.data.id as string);
							closeAndClear();
							invalidateAll();
							await update({ reset: true });
						}
					};
				}}
			>
				{#if StoreEntradas.origen?.tipo === 'oportunidad'}
					<input type="hidden" name="id_oportunidad" value={StoreEntradas.origen.id} />
					{StoreEntradas.origen?.tipo} > {StoreEntradas.destino} id: {StoreEntradas.origen?.id}
				{/if}
				<div class="contenido-formulario">
					<!-- si es admin queda el input oculto -->
					<FormSelectAgente bind:selected={agenteSeleccionado} />

					<FormSelectMotivo list={motivosActividades} />

					<FormInput
						label="Objetivo"
						name="objetivo"
						bind:value={objetivo}
						placeholder="Define objetivos clave para crear una Oportunidad de venta y/o completar la actividad"
						type="textarea"
						required
					/>
					<DatePicker />
					<div class="form-group">
						<FormOptionalInput title="+Requisitos">
							<RequisitoDeGastos
								llaves={['hospedaje', 'alimentos', 'casetas', 'gasolina', 'otro']}
								name="requisito_gasto"
							/>
						</FormOptionalInput>
						<FormOptionalInput title="+Observaciones">
							<FormInput
								label="Observaciones"
								name="observaciones"
								bind:value={observaciones}
								placeholder="Detalles importantes y pautas a seguir"
								type="textarea"
								required
							/>
						</FormOptionalInput>
					</div>

					<input type="hidden" name="fase" value={1} />
				</div>
				<div class="actions">
					<button class="butter success" type="submit">Agregar</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<style>
	.close {
		background: none;
		border: none;
		cursor: pointer;
		width: 2rem;
		height: 2rem;
		border-radius: 4px;
	}

	input {
		padding: 0.5rem;
		border: 1px solid #d1d5db;
		border-radius: 4px;
	}
	.actions {
		display: flex;
		gap: var(--a);
		justify-content: flex-end;
		padding-top: 1rem;
	}
</style>

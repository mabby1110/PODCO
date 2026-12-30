<!-- Cotizacion.svelte -->
<script lang="ts">
	import { formatDateToReadable } from '$lib/utils/util';

	export type Partida = {
		descripcion?: string | null;
		cantidad: number;
		precio_unitario: number | null;
		observaciones?: string | null;
	};

	export type DatoContacto = {
		type: string;
		value: string;
	};

	export type ContactoCliente = {
		nombre: string;
		puesto?: string;
		contactos?: DatoContacto[];
	};

	export type Cliente = {
		nombre_comercial?: string | null;
		razon_social?: string | null;
		ubicacion?: string | null;
		contactos?: ContactoCliente[] | null;
	};

	export type Pedido = Partida & {
		id?: string;
		fase: number;
		id_agrupacion?: string | null;
		id_cotizacion?: string | null;
		moneda?: string | null;
		catalogo?: { descripcion?: string | null; codigo?: string | null } | null;
		observaciones?: string | null;
		atencion?: string | null;
		forma_embarque?: string | null;
		promesa_entrega?: string | null;
		condiciones_pago?: string | number | null;
		fecha_creacion?: string | Date | null;
	};

	export type Oportunidad = {
		id: string;
		pedidos: Pedido[];
		clientes: Cliente;
		necesidades: string;
		motivo: string;
	};

	export type Props = {
		oportunidad: Oportunidad;
		pedidos?: Pedido[];
		nombreGrupo?: string;
		empresa?: string;
		contacto?: string;
		direccion?: string;
		folio?: string;
		lugar?: string;
		fecha?: string;
		atencion?: string;
		tiempoEntrega?: string;
		formaEmbarque?: string;
		vigencia?: string;
		condicionesPago?: string;
	};

	let {
		oportunidad,
		pedidos,
		nombreGrupo,
		empresa,
		contacto: contactoProp,
		direccion: direccionProp,
		folio: folioProp,
		lugar = 'Guadalajara, Jalisco, México',
		fecha = formatDateToReadable(new Date()),
		atencion: atencionProp,
		tiempoEntrega: tiempoEntregaProp,
		formaEmbarque: formaEmbarqueProp,
		vigencia: vigenciaProp,
		condicionesPago: condicionesPagoProp
	}: Props = $props();

	const partidas = $derived(pedidos ?? oportunidad.pedidos.filter((p) => p.fase == 3));
	const primeraPartida = $derived(partidas[0]);
	const cliente = $derived(
		oportunidad.clientes?.nombre_comercial || oportunidad.clientes?.razon_social || ''
	);
	console.log(oportunidad.clientes.contactos);
	const contacto = $derived(contactoProp ?? cliente);
	const atencion = $derived(atencionProp ?? primeraPartida?.atencion ?? '');
	const datosAtencion = $derived.by(() => {
		if (!atencion || !oportunidad.clientes?.contactos?.length) return '';
		const encontrado = oportunidad.clientes.contactos.find(
			(c) => c.nombre?.trim().toLowerCase() === atencion.trim().toLowerCase()
		);
		if (!encontrado?.contactos?.length) return '';
		return encontrado.contactos
			.map((d) => d.value?.trim())
			.filter(Boolean)
			.join(' · ');
	});
	const tiempoEntrega = $derived(tiempoEntregaProp ?? primeraPartida?.promesa_entrega ?? '');
	const formaEmbarque = $derived(formaEmbarqueProp ?? primeraPartida?.forma_embarque ?? '');
	const condicionesPago = $derived(
		condicionesPagoProp ??
			(primeraPartida?.condiciones_pago != null ? String(primeraPartida.condiciones_pago) : '')
	);

	// Calcula vigencia a +30 días de fecha_creacion (ajusta el 30 si manejas otros días)
	const vigencia = $derived.by(() => {
		if (vigenciaProp) return vigenciaProp;
		const base = primeraPartida?.fecha_creacion
			? new Date(primeraPartida.fecha_creacion)
			: new Date();
		const limite = new Date(base);
		limite.setDate(limite.getDate() + 30);
		return formatDateToReadable(limite);
	});
	const direccion = $derived(direccionProp ?? oportunidad.clientes?.ubicacion ?? '');
	const necesidades = $derived(oportunidad.necesidades);
	const folio = $derived(folioProp ?? oportunidad.id);
	const referencia = $derived(oportunidad.motivo);

	const IVA = 0.16;
	let loading = $state(false);

	function normalizarMoneda(m: string | null | undefined): string {
		if (!m) return 'USD';
		const code = m.toUpperCase();
		return code === 'MX' ? 'MXN' : code;
	}

	const monedaGrupo = $derived(normalizarMoneda(partidas[0]?.moneda));

	const partidasNormalizadas = $derived(
		partidas.map((p) => ({
			descripcion: String(
				p.descripcion || p.catalogo?.descripcion || p.catalogo?.codigo || p.observaciones || ''
			),
			observaciones: p.observaciones,
			cantidad: Number(p.cantidad) || 0,
			precio_unitario: Number(p.precio_unitario) || 0
		}))
	);

	const subtotal = $derived(
		partidasNormalizadas.reduce((total, p) => total + p.cantidad * p.precio_unitario, 0)
	);
	const iva = $derived(subtotal * IVA);
	const total = $derived(subtotal + iva);

	const moneda = (valor: number) =>
		new Intl.NumberFormat('es-MX', {
			style: 'currency',
			currency: monedaGrupo,
			currencyDisplay: 'narrowSymbol'
		}).format(valor);

	async function descargarPDF() {
		if (loading) return;
		loading = true;
		const atencionCompuesta = datosAtencion ? `${atencion}\n${datosAtencion}` : atencion;
		try {
			const response = await fetch('/api/pdf', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					folio,
					nombreGrupo,
					cliente,
					contacto,
					direccion,
					necesidades,
					lugar,
					fecha,
					atencion: atencionCompuesta,
					referencia,
					tiempoEntrega,
					formaEmbarque,
					vigencia,
					condicionesPago,
					moneda: monedaGrupo,
					partidas: partidasNormalizadas,
					subtotal,
					iva,
					total
				})
			});

			if (!response.ok) {
				throw new Error('No se pudo generar el PDF');
			}

			const sufijoGrupo = nombreGrupo && nombreGrupo !== 'Sin grupo' ? `-${nombreGrupo}` : '';
			const blob = await response.blob();
			const url = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;
			link.download = `Cotizacion-${folio}${sufijoGrupo}.pdf`;
			link.style.display = 'none';
			document.body.appendChild(link);
			link.click();
			link.remove();
			URL.revokeObjectURL(url);
		} catch (error) {
			console.error(error);
		} finally {
			loading = false;
		}
	}
</script>

<div class="cotizador">
	<div class="toolbar no-print">
		<div>
			<strong>
				Vista previa de cotización
				{#if nombreGrupo}
					· {nombreGrupo}
				{/if}
			</strong>
			<span>Formato carta · PDF · {monedaGrupo}</span>
		</div>
		<button type="button" onclick={descargarPDF} disabled={loading}>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				width="18"
				height="18"
			>
				<path
					d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"
				/>
				<path d="M7 14h10v7H7z" />
			</svg>
			{loading ? 'Generando…' : 'Guardar PDF'}
		</button>
	</div>

	<div class="documento-contenedor">
		<table class="tabla-maestra">
			<thead>
				<tr>
					<td>
						<header class="encabezado">
							<div class="encabezado-izq">
								<div class="logo">
									<img src="/BMS-LOGO-LOW.png" alt="LOGO BMS" />
								</div>
							</div>

							<div class="documento">
								<h2>Cotización</h2>
								<table class="meta-tabla">
									<tbody>
										<tr>
											<td class="etiqueta">Serie:</td>
											<td><strong>{folio}</strong></td>
										</tr>
										<tr>
											<td class="etiqueta">Lugar:</td>
											<td class="borde-inferior">{lugar}</td>
										</tr>
										<tr>
											<td class="etiqueta">Fecha:</td>
											<td>{fecha}</td>
										</tr>
									</tbody>
								</table>

								<div class="atencion-bloque">
									<span class="etiqueta"
										>AT´N:
										<strong>{atencion}</strong>
										{#if datosAtencion}
											<div class="atencion-contacto">{datosAtencion}</div>
										{/if}</span
									>
								</div>
							</div>
						</header>
					</td>
				</tr>
			</thead>

			<tbody>
				<tr>
					<td>
						<div class="contenido-principal">
							<section class="info-general">
								<div class="cliente-info">
									<p><span class="etiqueta">CLIENTE:</span> <strong>{cliente}</strong></p>
									<p><span class="etiqueta">DIRECCION:</span> {direccion}</p>
									<br />
									<p><span class="etiqueta">REF:</span> <strong>{referencia}</strong></p>
								</div>
							</section>

							<table>
								<thead>
									<tr>
										<th>Requisito</th>
										<th>Observaciones</th>
									</tr>
								</thead>
								<tbody>
									<tr>
										<td><p>informacion tecnica, datos de operacion o solicitud especifica</p></td>
										<td><p>notas generales que aplican a todo el documento</p></td>
									</tr>
								</tbody>
							</table>

							<div class="partidas">
								<table class="tabla-partidas">
									<thead>
										<tr>
											<th class="col-no">no.</th>
											<th class="col-cant">cant.</th>
											<th class="col-desc">DESCRIPCION</th>
											<th class="col-precio">UNITARIO</th>
											<th class="col-total">TOTAL</th>
										</tr>
									</thead>
									<tbody>
										{#each partidasNormalizadas as partida, i}
											<tr>
												<td class="col-no text-center">{i + 1}</td>
												<td class="col-cant text-center">{partida.cantidad}</td>
												<td class="col-desc text-center">{partida.descripcion} @ {partida.observaciones}</td>
												<td class="col-precio text-center">{moneda(partida.precio_unitario)}</td>
												<td class="col-total text-center">
													{moneda(partida.cantidad * partida.precio_unitario)}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>

								<table class="tabla-totales">
									<tbody>
										<tr>
											<td class="etiqueta-total">SUBTOTAL</td>
											<td class="valor-total">{moneda(subtotal)}</td>
										</tr>
										<tr>
											<td class="etiqueta-total">MAS 16% I.V.A.</td>
											<td class="valor-total">{moneda(iva)}</td>
										</tr>
										<tr>
											<td class="etiqueta-gran-total">TOTAL</td>
											<td class="valor-gran-total"><strong>{moneda(total)}</strong></td>
										</tr>
									</tbody>
								</table>
							</div>

							<table class="tabla-condiciones">
								<tbody>
									<tr>
										<td class="etiqueta-cond">Tiempo de entrega:</td>
										<td class="valor-cond"><strong>{tiempoEntrega}</strong></td>
										<td class="extra-cond">
											SEMANAS DE TIEMPO DE ENTREGA A PARTIR DE LA CONFIRMACION DE PEDIDO
										</td>
									</tr>
									<tr>
										<td class="etiqueta-cond">Forma de embarque:</td>
										<td class="valor-cond" colspan="2"><strong>{formaEmbarque}</strong></td>
									</tr>
									<tr>
										<td class="etiqueta-cond">Vigencia:</td>
										<td class="valor-cond" colspan="2"><strong>{vigencia}</strong></td>
									</tr>
									<tr>
										<td class="etiqueta-cond">Condiciones de pago:</td>
										<td class="valor-cond"><strong>{condicionesPago}</strong></td>
										<td class="extra-cond">DIAS DE CREDITO</td>
									</tr>
								</tbody>
							</table>
						</div>
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</div>

<style>
	* {
		box-sizing: border-box;
	}

	.cotizador {
		width: 100%;
		font-family: Arial, sans-serif;
		color: #000;
	}

	.toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		max-width: 900px;
		margin: 0 auto 18px;
		font-family: system-ui, sans-serif;
	}
	.toolbar > div {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.toolbar button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 10px 16px;
		border: 0;
		border-radius: 7px;
		background: #173b63;
		color: white;
		font-weight: 600;
		cursor: pointer;
	}
	.toolbar button:disabled {
		opacity: 0.65;
		cursor: wait;
	}

	.documento-contenedor {
		position: relative;
		width: 100%;
		max-width: 216mm;
		margin: 0 auto;
		background: #fff;
		box-shadow: 0 4px 25px #172b451c;
		padding: 15px;
		font-size: 11px;
	}

	.tabla-maestra {
		width: 100%;
		border-collapse: collapse;
		border: none !important;
		position: relative;
		z-index: 1;
	}
	.tabla-maestra > thead > tr > td,
	.tabla-maestra > tbody > tr > td {
		border: none !important;
		padding: 0;
		background: transparent;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	td,
	th {
		border: 1px solid #000;
		padding: 3px 5px;
	}

	.encabezado {
		display: grid;
		grid-template-columns: 3fr 2fr;
		gap: 20px;
	}
	.encabezado-izq {
		display: flex;
		align-items: baseline;
		padding-top: 1px;
		gap: 10px;
	}
	.logo img {
		width: 80%;
	}
	.documento {
		width: 100%;
	}
	.documento h2 {
		font-size: 22px;
		font-weight: normal;
		margin: 0 0 10px 0;
	}
	.meta-tabla td {
		padding: 2px 0;
		vertical-align: bottom;
		border: none;
	}
	.meta-tabla .etiqueta {
		width: 50px;
	}

	.atencion-bloque {
		margin-top: var(--y);
		border-top: 1px solid #000;
		padding-top: var(--y);
		display: flex;
		gap: 10px;
	}

	.info-general {
		margin-bottom: 15px;
	}
	.cliente-info p {
		margin: 2px 0;
		display: flex;
	}
	.cliente-info .etiqueta {
		width: 80px;
		display: inline-block;
	}

	.partidas {
		margin: 15px 0;
	}
	th {
		border: none;
	}
	.tabla-partidas th {
		background-color: transparent;
		font-weight: bold;
		text-transform: uppercase;
	}
	.tabla-partidas .col-no {
		width: 5%;
	}
	.tabla-partidas .col-cant {
		width: 8%;
	}
	.tabla-partidas .col-desc {
		width: 55%;
	}
	.tabla-partidas .col-precio {
		width: 16%;
	}
	.tabla-partidas .col-total {
		width: 16%;
	}
	.text-center {
		text-align: center;
	}

	.tabla-totales {
		margin-left: auto;
		width: 32%;
		border: 1px solid #000;
		margin-top: var(--b);
	}
	.tabla-totales td {
		border: 1px solid #000;
	}
	.etiqueta-total,
	.etiqueta-gran-total {
		text-align: right;
	}
	.etiqueta-gran-total {
		font-size: 16px;
		font-weight: bold;
	}
	.valor-total,
	.valor-gran-total {
		text-align: center;
	}

	.tabla-condiciones {
		margin-top: 15px;
	}
	.tabla-condiciones .etiqueta-cond {
		border: none;
		width: 15%;
	}
	.tabla-condiciones .valor-cond {
		width: 25%;
	}
	.tabla-condiciones .extra-cond {
		width: 60%;
	}

	@page {
		size: letter portrait;
		margin: 10mm;
	}

	@media print {
		:global(html),
		:global(body) {
			background: white !important;
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
			margin: 0 !important;
			padding: 0 !important;
			overflow: visible !important;
		}

		.no-print {
			display: none !important;
		}

		.cotizador {
			break-after: page;
			page-break-after: always;
		}
		.cotizador:last-child {
			break-after: auto;
			page-break-after: auto;
		}

		.documento-contenedor {
			width: 100%;
			max-width: none;
			min-height: 0;
			margin: 0;
			box-shadow: none;
			padding: 0;
			position: static;
		}

		thead {
			display: table-header-group;
		}

		.tabla-partidas tr,
		.tabla-totales,
		.tabla-condiciones {
			page-break-inside: avoid;
			break-inside: avoid;
		}
	}
</style>

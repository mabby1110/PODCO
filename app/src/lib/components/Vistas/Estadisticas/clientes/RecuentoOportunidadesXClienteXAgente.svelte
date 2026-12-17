<script lang="ts">
	import * as echarts from 'echarts';

	interface Cliente {
		id?: string;
		nombre_comercial?: string | null;
		razon_social?: string | null;
		agentes?: {
			id?: string;
			nombre?: string | null;
		} | null;
		oportunidades?: any[] | null;
	}

	interface Props {
		clientes?: Cliente[];
		limiteInicial?: number | 'todos';
	}

	let { clientes = [], limiteInicial = 15 }: Props = $props();

	let chartContainer = $state<HTMLDivElement>();
	let chart = $state<echarts.ECharts>();
	let containerWidth = $state(800);

	// Controles de vista
	let orden = $state<'desc' | 'asc'>('desc'); // desc = Top Mejores, asc = Top Peores
	let incluirCeros = $state(true); // Incluir clientes con 0 oportunidades por defecto
	let limite = $state<number | 'todos'>(limiteInicial);

	const OPCIONES_LIMITE: Array<{ label: string; value: number | 'todos' }> = [
		{ label: 'Top 5', value: 5 },
		{ label: 'Top 10', value: 10 },
		{ label: 'Top 15', value: 15 },
		{ label: 'Top 25', value: 25 },
		{ label: 'Todos', value: 'todos' }
	];

	const PALETA_AGENTES = [
		'#3b82f6',
		'#10b981',
		'#f59e0b',
		'#8b5cf6',
		'#ef4444',
		'#06b6d4',
		'#ec4899',
		'#84cc16',
		'#f97316',
		'#6366f1'
	];

	let isMobile = $derived(containerWidth < 640);

	// 1. Filtrar clientes válidos (excluyendo agente 'pruebas')
	let clientesValidos = $derived(
		clientes.filter((c) => c.agentes?.nombre?.toLowerCase() !== 'pruebas')
	);

	// 2. Preparar datos ordenados y agrupados por agente
	let chartData = $derived.by(() => {
		const lista = clientesValidos
			.map((c) => {
				const nombre = (c.nombre_comercial || c.razon_social || 'Sin nombre').trim();
				const agente = (c.agentes?.nombre || 'Sin agente').trim();
				const totalOps = Array.isArray(c.oportunidades) ? c.oportunidades.length : 0;

				return {
					id: c.id ?? nombre,
					nombre,
					agente,
					totalOps
				};
			})
			.filter((c) => (incluirCeros ? true : c.totalOps > 0));

		// Ordenar según selección (desc = mejores, asc = peores)
		lista.sort((a, b) => {
			if (orden === 'desc') {
				return b.totalOps - a.totalOps || a.nombre.localeCompare(b.nombre);
			}
			return a.totalOps - b.totalOps || a.nombre.localeCompare(b.nombre);
		});

		const topLista = limite === 'todos' ? lista : lista.slice(0, limite);

		// ECharts dibuja el eje Y de abajo hacia arriba, invertimos para que el #1 quede arriba
		const ordenVisual = [...topLista].reverse();

		const agentesUnicos = Array.from(new Set(ordenVisual.map((c) => c.agente)));
		const nombresClientes = ordenVisual.map((c) => c.nombre);

		const series = agentesUnicos.map((agente, idx) => ({
			name: agente,
			type: 'bar',
			stack: 'total',
			barMaxWidth: 26,
			itemStyle: {
				color: PALETA_AGENTES[idx % PALETA_AGENTES.length],
				borderRadius: [0, 4, 4, 0]
			},
			label: {
				show: true,
				position: 'right',
				fontSize: 12,
				fontWeight: 'bold',
				color: '#334155',
				formatter: (params: any) =>
					params.value !== null && params.value !== undefined ? String(params.value) : ''
			},
			data: ordenVisual.map((c) => (c.agente === agente ? c.totalOps : null))
		}));

		const totalOportunidades = clientesValidos.reduce(
			(acc, c) => acc + (Array.isArray(c.oportunidades) ? c.oportunidades.length : 0),
			0
		);

		return {
			nombresClientes,
			agentesUnicos,
			series,
			totalClientes: clientesValidos.length,
			totalOportunidades,
			mostrando: topLista.length
		};
	});

	// Altura dinámica para que al seleccionar "Todos" las barras no se amontonen
	let chartHeight = $derived(
		Math.max(360, chartData.mostrando * (isMobile ? 28 : 34) + 120)
	);

	// 3. Inicializar instancia y ResizeObserver
	$effect(() => {
		if (!chartContainer) return;

		chart = echarts.init(chartContainer);
		containerWidth = chartContainer.clientWidth;

		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				containerWidth = entry.contentRect.width;
			}
			chart?.resize();
		});

		observer.observe(chartContainer);

		return () => {
			observer.disconnect();
			chart?.dispose();
		};
	});

	// 4. Actualizar opciones de ECharts reactivamente
	$effect(() => {
		if (!chart) return;

		const maxChars = isMobile ? 16 : 28;
		const prefijo = limite === 'todos' ? `Todos (${chartData.mostrando})` : `Top ${chartData.mostrando}`;
		const titulo =
			orden === 'desc'
				? `${prefijo} - Clientes mas atendidos`
				: `${prefijo} - Clientes menos atendidos`;

		const option: echarts.EChartsCoreOption = {
			title: {
				text: titulo,
				subtext: 'Oportunidades por cliente comparadas por agente',
				left: 'center',
				textStyle: {
					fontSize: isMobile ? 14 : 16
				},
				subtextStyle: {
					fontSize: isMobile ? 11 : 12
				}
			},
			tooltip: {
				trigger: 'axis',
				axisPointer: { type: 'shadow' },
				formatter: (params: any) => {
					const valido = Array.isArray(params)
						? params.find((p: any) => p.value !== null && p.value !== undefined)
						: params;
					if (!valido) return '';
					return `
						<div style="font-size:13px;">
							<strong>${valido.name}</strong><br/>
							<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${valido.color};margin-right:6px;"></span>
							Agente: <b>${valido.seriesName}</b><br/>
							Oportunidades: <b>${valido.value}</b>
						</div>
					`;
				}
			},
			legend: {
				type: 'scroll',
				bottom: 0,
				data: chartData.agentesUnicos,
				textStyle: { fontSize: isMobile ? 11 : 12 }
			},
			grid: {
				left: isMobile ? 8 : 16,
				right: isMobile ? 28 : 40,
				top: 64,
				bottom: 44,
				containLabel: true
			},
			xAxis: {
				type: 'value',
				minInterval: 1,
				splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } },
				axisLabel: { fontSize: isMobile ? 10 : 12 }
			},
			yAxis: {
				type: 'category',
				data: chartData.nombresClientes,
				axisTick: { show: false },
				axisLabel: {
					fontSize: isMobile ? 10 : 12,
					color: '#334155',
					formatter: (value: string) =>
						value.length > maxChars ? `${value.slice(0, maxChars)}…` : value
				}
			},
			series: chartData.series
		};

		chart.setOption(option, true);
	});
</script>

<div class="pan honey grafica admin-border">
	<div class="header">
		<div class="metricas">
			<div class="total-container">
				<span class="total-label">Clientes activos</span>
				<strong class="total-number">{chartData.totalClientes}</strong>
			</div>

			<div class="total-container">
				<span class="total-label">Total oportunidades</span>
				<strong class="total-number">{chartData.totalOportunidades}</strong>
			</div>
		</div>

		<div class="controles">
			<div class="toggle-group" role="group" aria-label="Ordenar clientes">
				<button
					type="button"
					class:active={orden === 'desc'}
					onclick={() => (orden = 'desc')}
				>
					Top Mejores
				</button>
				<button
					type="button"
					class:active={orden === 'asc'}
					onclick={() => (orden = 'asc')}
				>
					Top Peores
				</button>
			</div>

			<select class="select-limite" bind:value={limite} aria-label="Cantidad a mostrar">
				{#each OPCIONES_LIMITE as op}
					<option value={op.value}>{op.label}</option>
				{/each}
			</select>

			<label class="checkbox-ceros">
				<input type="checkbox" bind:checked={incluirCeros} />
				<span>Incluir con 0</span>
			</label>
		</div>
	</div>

	<div class="chart-scroll">
		<div
			class="chart-wrapper"
			bind:this={chartContainer}
			style="height: {chartHeight}px;"
		></div>
	</div>
</div>

<style>
	.grafica {
		display: flex;
		flex-direction: column;
		width: 100%;
		min-height: 420px;
		max-height: 60vh;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 12px;
		margin-bottom: 12px;
	}

	.metricas {
		display: flex;
		gap: 20px;
		flex-wrap: wrap;
	}

	.total-container {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.total-label {
		font-size: 12px;
		color: #64748b;
	}

	.total-number {
		font-size: 24px;
		font-weight: 700;
		color: #1e293b;
		line-height: 1.1;
	}

	.controles {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}

	.toggle-group {
		display: inline-flex;
		background: #f1f5f9;
		padding: 3px;
		border-radius: 8px;
		gap: 4px;
	}

	.toggle-group button {
		border: none;
		background: transparent;
		padding: 6px 12px;
		font-size: 13px;
		font-weight: 600;
		color: #475569;
		border-radius: 6px;
		cursor: pointer;
		transition: all 0.15s ease;
	}

	.toggle-group button.active {
		background: #ffffff;
		color: #0f172a;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
	}

	.select-limite {
		padding: 6px 10px;
		font-size: 13px;
		font-weight: 600;
		color: #334155;
		background: #ffffff;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		cursor: pointer;
	}

	.checkbox-ceros {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: #475569;
		cursor: pointer;
		user-select: none;
	}

	.chart-scroll {
		width: 100%;
		max-height: 600px;
		overflow-y: auto;
	}

	.chart-wrapper {
		width: 100%;
	}

	@media (max-width: 640px) {
		.total-number {
			font-size: 20px;
		}

		.toggle-group button,
		.select-limite {
			padding: 5px 10px;
			font-size: 12px;
		}

		.chart-scroll {
			max-height: 480px;
		}
	}
</style>
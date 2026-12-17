<!--
  RESUMEN IA:
  Componente Svelte 5 + ECharts (Gráfico de Barras Apiladas).
  Función: Compara la cantidad o proporción (%) de clientes por `clasificacion` (A, B, C, etc.) asignados a cada agente.
  Características: Excluye agente "pruebas", alterna entre conteo absoluto y porcentaje (100% apilado), ordena agentes por volumen total y adapta etiquetas en móvil vía ResizeObserver.
  Props: `clientes` (array de objetos cliente con `clasificacion` y `agentes.nombre`).
-->
<script lang="ts">
	import * as echarts from 'echarts';

	interface Cliente {
		clasificacion?: string | null;
		agentes?: { nombre?: string | null } | null;
	}

	interface Props {
		clientes?: Cliente[];
	}

	let { clientes = [] }: Props = $props();

	let chartContainer = $state<HTMLDivElement>();
	let chart = $state<echarts.ECharts>();
	let containerWidth = $state(800);
	let vistaPorcentaje = $state(false);

	let isMobile = $derived(containerWidth < 640);

	const COLORES_CLASIFICACION: Record<string, string> = {
		A: '#10b981',
		B: '#3b82f6',
		C: '#f59e0b',
		D: '#ef4444',
		'Sin clasificar': '#94a3b8'
	};

	let clientesValidos = $derived(
		clientes.filter((c) => c.agentes?.nombre?.toLowerCase() !== 'pruebas')
	);

	let chartData = $derived.by(() => {
		const mapa = new Map<string, Map<string, number>>();
		const clasificacionesSet = new Set<string>();

		for (const c of clientesValidos) {
			const agente = (c.agentes?.nombre || 'Sin agente').trim();
			const clasif = (c.clasificacion || 'Sin clasificar').trim().toUpperCase();
			const clasifLabel = clasif === 'SIN CLASIFICAR' ? 'Sin clasificar' : clasif;

			clasificacionesSet.add(clasifLabel);
			if (!mapa.has(agente)) mapa.set(agente, new Map());
			const conteoAgente = mapa.get(agente)!;
			conteoAgente.set(clasifLabel, (conteoAgente.get(clasifLabel) || 0) + 1);
		}

		// Ordenar agentes de mayor a menor total de clientes
		const agentesOrdenados = Array.from(mapa.entries())
			.map(([agente, conteos]) => {
				const total = Array.from(conteos.values()).reduce((a, b) => a + b, 0);
				return { agente, conteos, total };
			})
			.sort((a, b) => b.total - a.total);

		const clasificaciones = Array.from(clasificacionesSet).sort((a, b) => {
			if (a === 'Sin clasificar') return 1;
			if (b === 'Sin clasificar') return -1;
			return a.localeCompare(b);
		});

		const series = clasificaciones.map((clasif) => ({
			name: clasif,
			type: 'bar',
			stack: 'cartera',
			barMaxWidth: 42,
			itemStyle: {
				color: COLORES_CLASIFICACION[clasif] ?? '#6366f1'
			},
			label: {
				show: true,
				fontSize: 11,
				color: '#fff',
				formatter: (params: any) => {
					if (!params.value) return '';
					return vistaPorcentaje ? `${params.value}%` : params.value;
				}
			},
			data: agentesOrdenados.map((item) => {
				const val = item.conteos.get(clasif) || 0;
				if (!vistaPorcentaje) return val;
				return item.total > 0 ? Number(((val / item.total) * 100).toFixed(1)) : 0;
			})
		}));

		return {
			agentes: agentesOrdenados.map((a) => a.agente),
			clasificaciones,
			series,
			totalClientes: clientesValidos.length,
			totalAgentes: agentesOrdenados.length
		};
	});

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

	$effect(() => {
		if (!chart) return;

		const option: echarts.EChartsCoreOption = {
			title: {
				text: 'Clasificación de clientes por agente',
				subtext: vistaPorcentaje ? 'Distribución porcentual (%)' : 'Cantidad de clientes',
				left: 'center',
				textStyle: { fontSize: isMobile ? 14 : 16 }
			},
			tooltip: {
				trigger: 'axis',
				axisPointer: { type: 'shadow' }
			},
			legend: {
				type: 'scroll',
				bottom: 0,
				data: chartData.clasificaciones
			},
			grid: {
				left: isMobile ? 8 : 16,
				right: 16,
				top: 64,
				bottom: 48,
				containLabel: true
			},
			xAxis: {
				type: 'category',
				data: chartData.agentes,
				axisLabel: {
					interval: 0,
					rotate: isMobile || chartData.agentes.length > 6 ? 30 : 0,
					fontSize: isMobile ? 10 : 12
				}
			},
			yAxis: {
				type: 'value',
				max: vistaPorcentaje ? 100 : undefined,
				axisLabel: {
					formatter: vistaPorcentaje ? '{value}%' : '{value}',
					fontSize: isMobile ? 10 : 12
				},
				splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } }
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
				<span class="total-label">Clientes evaluados</span>
				<strong class="total-number">{chartData.totalClientes}</strong>
			</div>
			<div class="total-container">
				<span class="total-label">Agentes</span>
				<strong class="total-number">{chartData.totalAgentes}</strong>
			</div>
		</div>

		<div class="toggle-group" role="group" aria-label="Tipo de escala">
			<button
				type="button"
				class:active={!vistaPorcentaje}
				onclick={() => (vistaPorcentaje = false)}
			>
				Cantidad
			</button>
			<button
				type="button"
				class:active={vistaPorcentaje}
				onclick={() => (vistaPorcentaje = true)}
			>
				Porcentaje %
			</button>
		</div>
	</div>

	<div class="chart-wrapper" bind:this={chartContainer}></div>
</div>

<style>
	.grafica {
		display: flex;
		flex-direction: column;
		width: 100%;
		min-height: 430px;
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
	}
	.toggle-group button.active {
		background: #ffffff;
		color: #0f172a;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
	}
	.chart-wrapper {
		width: 100%;
		flex: 1;
		min-height: 350px;
	}
	@media (max-width: 640px) {
		.total-number {
			font-size: 20px;
		}
		.toggle-group button {
			padding: 5px 10px;
			font-size: 12px;
		}
	}
</style>
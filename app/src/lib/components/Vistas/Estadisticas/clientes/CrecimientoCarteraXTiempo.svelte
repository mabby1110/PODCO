<!--
  RESUMEN IA:
  Componente Svelte 5 + ECharts (Gráfico Mixto: Barras + Línea de Área).
  Función: Muestra el alta mensual de clientes nuevos (`fecha_creacion`) en barras y el total acumulado histórico en una línea secundaria.
  Características: Excluye agente "pruebas", ordena cronológicamente por YYYY-MM, incluye filtro por agente y doble eje Y responsivo mediante ResizeObserver.
  Props: `clientes` (array de objetos cliente con `fecha_creacion` ISO y `agentes.nombre`).
-->
<script lang="ts">
	import * as echarts from 'echarts';

	interface Cliente {
		fecha_creacion?: string | null;
		agentes?: { nombre?: string | null } | null;
	}

	interface Props {
		clientes?: Cliente[];
	}

	let { clientes = [] }: Props = $props();

	let chartContainer = $state<HTMLDivElement>();
	let chart = $state<echarts.ECharts>();
	let containerWidth = $state(800);
	let agenteFiltro = $state<string>('todos');

	let isMobile = $derived(containerWidth < 640);

	const MESES_CORTOS = [
		'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
		'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
	];

	let clientesValidos = $derived(
		clientes.filter((c) => c.agentes?.nombre?.toLowerCase() !== 'pruebas')
	);

	let listaAgentes = $derived(
		Array.from(
			new Set(clientesValidos.map((c) => (c.agentes?.nombre || 'Sin agente').trim()))
		).sort((a, b) => a.localeCompare(b))
	);

	let chartData = $derived.by(() => {
		const filtrados =
			agenteFiltro === 'todos'
				? clientesValidos
				: clientesValidos.filter(
						(c) => (c.agentes?.nombre || 'Sin agente').trim() === agenteFiltro
					);

		const porMes = new Map<string, number>();

		for (const c of filtrados) {
			if (!c.fecha_creacion) continue;
			const fecha = new Date(c.fecha_creacion);
			if (Number.isNaN(fecha.getTime())) continue;

			const key = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
			porMes.set(key, (porMes.get(key) || 0) + 1);
		}

		const keysOrdenadas = Array.from(porMes.keys()).sort();

		const etiquetas = keysOrdenadas.map((key) => {
			const [anio, mes] = key.split('-');
			return `${MESES_CORTOS[Number(mes) - 1]} ${anio.slice(2)}`;
		});

		const nuevosPorMes = keysOrdenadas.map((key) => porMes.get(key) || 0);

		let suma = 0;
		const acumulado = nuevosPorMes.map((n) => {
			suma += n;
			return suma;
		});

		const promedioMensual =
			nuevosPorMes.length > 0 ? (suma / nuevosPorMes.length).toFixed(1) : '0';

		return {
			etiquetas,
			nuevosPorMes,
			acumulado,
			total: suma,
			promedioMensual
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
				text: 'Crecimiento de cartera',
				subtext:
					agenteFiltro === 'todos' ? 'Todos los agentes' : `Agente: ${agenteFiltro}`,
				left: 'center',
				textStyle: { fontSize: isMobile ? 14 : 16 }
			},
			tooltip: {
				trigger: 'axis',
				axisPointer: { type: 'cross' }
			},
			legend: {
				bottom: 0,
				data: ['Nuevos en el mes', 'Acumulado']
			},
			grid: {
				left: isMobile ? 10 : 16,
				right: isMobile ? 10 : 16,
				top: 64,
				bottom: 44,
				containLabel: true
			},
			xAxis: {
				type: 'category',
				data: chartData.etiquetas,
				axisLabel: {
					fontSize: isMobile ? 10 : 12,
					rotate: isMobile && chartData.etiquetas.length > 6 ? 35 : 0
				}
			},
			yAxis: [
				{
					type: 'value',
					name: isMobile ? '' : 'Nuevos',
					minInterval: 1,
					splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } },
					axisLabel: { fontSize: isMobile ? 10 : 12 }
				},
				{
					type: 'value',
					name: isMobile ? '' : 'Acumulado',
					minInterval: 1,
					splitLine: { show: false },
					axisLabel: { fontSize: isMobile ? 10 : 12 }
				}
			],
			series: [
				{
					name: 'Nuevos en el mes',
					type: 'bar',
					yAxisIndex: 0,
					barMaxWidth: 32,
					itemStyle: {
						color: '#3b82f6',
						borderRadius: [4, 4, 0, 0]
					},
					data: chartData.nuevosPorMes
				},
				{
					name: 'Acumulado',
					type: 'line',
					yAxisIndex: 1,
					smooth: true,
					symbolSize: 6,
					itemStyle: { color: '#10b981' },
					areaStyle: {
						color: 'rgba(16, 185, 129, 0.12)'
					},
					data: chartData.acumulado
				}
			]
		};

		chart.setOption(option, true);
	});
</script>

<div class="pan honey grafica admin-border">
	<div class="header">
		<div class="metricas">
			<div class="total-container">
				<span class="total-label">Total registrados</span>
				<strong class="total-number">{chartData.total}</strong>
			</div>
			<div class="total-container">
				<span class="total-label">Promedio / mes</span>
				<strong class="total-number">{chartData.promedioMensual}</strong>
			</div>
		</div>

		<select class="select-agente" bind:value={agenteFiltro} aria-label="Filtrar por agente">
			<option value="todos">Todos los agentes</option>
			{#each listaAgentes as ag}
				<option value={ag}>{ag}</option>
			{/each}
		</select>
	</div>

	<div class="chart-wrapper" bind:this={chartContainer}></div>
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
	.select-agente {
		padding: 6px 10px;
		font-size: 13px;
		font-weight: 600;
		color: #334155;
		background: #ffffff;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		cursor: pointer;
	}
	.chart-wrapper {
		width: 100%;
		flex: 1;
		min-height: 340px;
	}
	@media (max-width: 640px) {
		.total-number {
			font-size: 20px;
		}
		.select-agente {
			padding: 5px 10px;
			font-size: 12px;
		}
	}
</style>
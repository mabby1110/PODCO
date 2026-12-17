<!--
  RESUMEN IA:
  Componente Svelte 5 + ECharts (Gráfico de Embudo / Funnel).
  Función: Muestra el conteo de oportunidades activas por fase del pipeline (`fasesOportunidad`, fases >= 1) y destaca en cabecera las oportunidades perdidas (fase 0).
  Características: Excluye agente "pruebas", usa ResizeObserver + isMobile para ajustar ancho, márgenes, fuentes y leyenda desplazable en móvil y PC.
  Props: `oportunidades` (array de oportunidades con `fase` y `agentes.nombre`).
-->
<script lang="ts">
	import * as echarts from 'echarts';
	import { fasesOportunidad } from '$lib';

	interface Oportunidad {
		id?: string;
		fase: number;
		agentes?: {
			nombre?: string;
		};
	}

	interface Props {
		oportunidades?: Oportunidad[];
	}

	let { oportunidades = [] }: Props = $props();

	let chartContainer = $state<HTMLDivElement>();
	let chart = $state<echarts.ECharts>();
	let containerWidth = $state(800);

	let isMobile = $derived(containerWidth < 640);

	const COLORES_FASE: Record<number, string> = {
		0: '#ff4444',
		1: '#c7d2fe',
		2: '#6699ff',
		3: '#eab308',
		4: '#34d76a',
		5: '#5ca8ff',
		6: '#eab308',
		7: '#34d76a',
		8: '#111827'
	};

	let oportunidadesValidas = $derived(
		oportunidades.filter((op) => op.agentes?.nombre?.toLowerCase() !== 'pruebas')
	);

	let total = $derived(oportunidadesValidas.length);

	let chartData = $derived.by(() => {
		const conteo = new Map<number, number>();

		oportunidadesValidas.forEach((op) => {
			const fase = Number(op.fase);
			if (!Number.isFinite(fase)) return;
			conteo.set(fase, (conteo.get(fase) || 0) + 1);
		});

		const pipeline = fasesOportunidad
			.filter((fase) => fase.id_fase >= 1)
			.map((fase) => ({
				value: conteo.get(fase.id_fase) || 0,
				name: `${fase.id_fase}. ${fase.actual}`,
				itemStyle: { color: COLORES_FASE[fase.id_fase] ?? '#94a3b8' },
				label: {
					color: fase.id_fase === 8 ? '#f8fafc' : '#0f172a'
				}
			}));

		return {
			pipeline,
			perdidas: conteo.get(0) || 0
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

		const maxValue = Math.max(...chartData.pipeline.map((d) => d.value), 1);

		const option: echarts.EChartsCoreOption = {
			title: {
				text: 'Embudo de ventas',
				subtext: 'Oportunidades por fase',
				left: 'center',
				textStyle: { fontSize: isMobile ? 14 : 16 },
				subtextStyle: { fontSize: isMobile ? 11 : 12 }
			},
			tooltip: {
				trigger: 'item',
				formatter: '{b}<br/><b>{c}</b> ({d}%)'
			},
			legend: {
				type: 'scroll',
				bottom: 0,
				data: chartData.pipeline.map((d) => d.name),
				textStyle: { fontSize: isMobile ? 11 : 12 }
			},
			series: [
				{
					name: 'Oportunidades',
					type: 'funnel',
					left: isMobile ? '4%' : '8%',
					top: 64,
					bottom: 48,
					width: isMobile ? '92%' : '84%',
					min: 0,
					max: maxValue,
					minSize: '10%',
					maxSize: '100%',
					sort: 'none',
					gap: 2,
					label: {
						show: true,
						position: 'inside',
						formatter: '{c}',
						fontSize: isMobile ? 12 : 14,
						fontWeight: 'bold'
					},
					itemStyle: {
						borderColor: '#fff',
						borderWidth: 2
					},
					emphasis: {
						label: {
							fontSize: isMobile ? 14 : 18
						}
					},
					data: chartData.pipeline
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
				<span class="total-label">Total de oportunidades</span>
				<strong class="total-number">{total}</strong>
			</div>

			{#if chartData.perdidas > 0}
				<div class="total-container perdidas">
					<span class="total-label">Perdidas</span>
					<strong class="total-number">{chartData.perdidas}</strong>
				</div>
			{/if}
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
	.perdidas .total-number {
		color: #dc2626;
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
	}
</style>
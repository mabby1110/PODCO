
// src/lib/stores/app/StoreAplicacion.svelte.ts
import { browser } from '$app/environment';
import { getCookieJSON, setCookieJSON } from '$lib/utils/cookies';

export interface AppState {
    nav: boolean;
    stats: boolean;
    controles: boolean;
    retraer: boolean;
    leyenda: boolean;
    sonido: boolean;
    modal_nueva_actividad: boolean;
    modal_nueva_oportunidad: boolean;
    modal_editar_pedido: boolean;
    modal_nuevo_cliente: boolean;
    formulario_ajuste_stock: boolean;
    nuevo_cliente: boolean;
}

const COOKIE_NAME = 'appState';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const defaultState: AppState = {
    nav: false,
    stats: true,
    controles: false,
    retraer: false,
    leyenda: false,
    sonido: false,
    modal_editar_pedido: false,
    modal_nueva_actividad: false,
    modal_nueva_oportunidad: false,
    modal_nuevo_cliente: false,
    formulario_ajuste_stock: false,
    nuevo_cliente: false
};

function getInitialState(): AppState {
    if (!browser) return { ...defaultState };

    return {
        ...defaultState,
        ...(getCookieJSON<Partial<AppState>>(COOKIE_NAME) ?? {})
    };
}

class EstadoAplicacion {
    #state = $state<AppState>(getInitialState());

    constructor() {
        if (browser) {
            $effect.root(() => {
                $effect(() => {
                    setCookieJSON(
                        COOKIE_NAME,
                        $state.snapshot(this.#state),
                        { maxAge: COOKIE_MAX_AGE }
                    );
                });
            });
        }
    }

    get value() {
        return this.#state;
    }

    toggle(key: keyof AppState) {
        this.#state[key] = !this.#state[key];
    }

    set(key: keyof AppState, valor: boolean) {
        this.#state[key] = valor;
    }

    reset() {
        Object.assign(this.#state, defaultState);
    }
}

export const StoreAplicacion = new EstadoAplicacion();

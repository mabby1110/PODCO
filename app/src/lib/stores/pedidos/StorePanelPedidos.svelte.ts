
// src/lib/stores/app/StorePanelPedidos.svelte.ts
import { browser } from '$app/environment';
import { getCookieJSON, setCookieJSON } from '$lib/utils/cookies';

export interface AppState {
    formulario_ajuste_stock: boolean;
}

const COOKIE_NAME = 'panelPedidos';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const defaultState: AppState = {
    formulario_ajuste_stock: false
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

export const StorePanelPedidos = new EstadoAplicacion();

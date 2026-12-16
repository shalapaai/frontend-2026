import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

export type ToastType = 'success' | 'error' | 'info';
export type ToastState = { id: string; message: string; type: ToastType };

type UiState = { toast: ToastState | null };

const initialState: UiState = { toast: null };

const uiSlice = createSlice({
    name: 'ui',
    initialState,
    reducers: {
        setToast: {
            reducer: (state, action: PayloadAction<ToastState>) => {
                state.toast = action.payload;
            },
            prepare: (toast: { message: string; type: ToastType }) => ({
                payload: { ...toast, id: nanoid() },
            }),
        },
        clearToast: (state, action: PayloadAction<string>) => {
            if (state.toast?.id === action.payload) state.toast = null;
        },
    },
});

export const { setToast, clearToast } = uiSlice.actions;
export default uiSlice.reducer;
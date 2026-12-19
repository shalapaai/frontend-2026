import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
    ApiError,
    getPresentations,
    getPresentation,
    savePresentation,
    createPresentationOnServer,
    deletePresentation,
    type PresentationSummary,
} from '../../services/presentation';
import { createPresentation } from '../../functions/presentation';
import type { Presentation } from '../../types/presentation';
import { openPresentation, closePresentation } from './presentationSlice';

export const fetchPresentations = createAsyncThunk(
    'server/fetchPresentations',
    () => getPresentations(),
);

export const fetchPresentation = createAsyncThunk(
    'server/fetchPresentation',
    async (id: string, { dispatch, signal }) => {
        let presentation: Presentation;
        try {
            presentation = await getPresentation(id);
        } catch (e) {
            // status у ошибки после thunk не сохранится, поэтому понятный текст делаем здесь
            if (e instanceof ApiError && e.status === 404) {
                throw new ApiError(404, 'Презентация не найдена — возможно, она удалена');
            }
            throw e;
        }
        if (!signal.aborted) dispatch(openPresentation(presentation));
        return presentation.id;
    },
);

export const savePresentationAsync = createAsyncThunk(
    'server/savePresentation',
    async (presentation: Presentation) => {
        await savePresentation(presentation);
        return presentation.id;
    },
);

export const createPresentationAsync = createAsyncThunk(
    'server/createPresentation',
    async (source: Presentation | void, { dispatch, signal }) => {
        const presentation = source ?? createPresentation();
        await createPresentationOnServer(presentation);   // новая → POST
        if (!signal.aborted) dispatch(openPresentation(presentation));
        return presentation.id;
    },
);

export const removePresentationAsync = createAsyncThunk(
    'server/removePresentation',
    async (id: string, { dispatch, getState }) => {
        await deletePresentation(id);
        // Удалённая презентация ещё может лежать в редакторе — убираем, иначе «Назад» откроет её из памяти
        const { presentation } = getState() as { presentation: Presentation | null };
        if (presentation?.id === id) dispatch(closePresentation());
        return id;
    },
);

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface ServerState {
    presentations: PresentationSummary[];
    listStatus: RequestStatus;
    listError: string | null;
    saveStatus: RequestStatus;
    saveError: string | null;
}

const initialState: ServerState = {
    presentations: [],
    listStatus: 'idle',
    listError: null,
    saveStatus: 'idle',
    saveError: null,
};

const serverSlice = createSlice({
    name: 'server',
    initialState,
    reducers: {
        resetServerState: () => initialState,
    },
    extraReducers: builder => {
        builder
            .addCase(fetchPresentations.pending, state => {
                state.listStatus = 'loading';
                state.listError = null;
            })
            .addCase(fetchPresentations.fulfilled, (state, action) => {
                state.listStatus = 'succeeded';
                state.presentations = action.payload;
            })
            .addCase(fetchPresentations.rejected, (state, action) => {
                state.listStatus = 'failed';
                state.listError = action.error.message ?? 'Не удалось загрузить список';
            })
            .addCase(savePresentationAsync.pending, state => {
                state.saveStatus = 'loading';
                state.saveError = null;
            })
            .addCase(savePresentationAsync.fulfilled, state => {
                state.saveStatus = 'succeeded';
            })
            .addCase(savePresentationAsync.rejected, (state, action) => {
                state.saveStatus = 'failed';
                state.saveError = action.error.message ?? 'Ошибка сохранения';
            })
            .addCase(removePresentationAsync.fulfilled, (state, action) => {
                state.presentations = state.presentations.filter(p => p.id !== action.payload);
            });
    },
});

export const { resetServerState } = serverSlice.actions;
export default serverSlice.reducer;
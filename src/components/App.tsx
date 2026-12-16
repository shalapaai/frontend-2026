import { Toolbar } from "./ToolBar/Toolbar";
import { EditorContainer } from "./layout/EditorContainer/EditorContainer";
import { useAppSelector } from "../store/hooks";
import { useUndoRedoHotkeys } from "./hooks/useUndoRedoHotkeys";

export function App() {
    const presentation = useAppSelector(
        state => state.presentation
    );

    useUndoRedoHotkeys(true);

    if (!presentation) return;

    return (
        <>
            <Toolbar />
            <EditorContainer />
        </>
    );
}

export default App
